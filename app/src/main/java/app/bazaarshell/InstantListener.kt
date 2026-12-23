package app.bazaarshell

import android.annotation.SuppressLint
import android.content.Context
import android.os.SystemClock
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import org.json.JSONObject

/**
 * Keeps the site's messenger connected in a page nobody sees, so every message can alert at once.
 * Lives in FastCheckService, on the main thread, and only while the messenger is not on screen.
 */
class InstantListener(private val context: Context) {
    private var web: WebView? = null
    private var failures = 0
    private var retryAt = 0L

    fun start() {
        if (web != null || !supported()) return
        retryAt = SystemClock.elapsedRealtime() + 60_000
        web = create().also { it.loadUrl("${Alerts.SITE}/messenger/") }
    }

    fun stop() {
        web?.destroy()
        web = null
        failures = 0
    }

    /** Called with every check: reloads a page that lost its connection, waiting longer each time it fails. */
    fun verify() {
        val page = web ?: return start()
        page.evaluateJavascript("!!window.__bazaarShellAlive && __bazaarShellAlive()") { alive ->
            val now = SystemClock.elapsedRealtime()
            when {
                web !== page -> Unit
                alive == "true" -> failures = 0
                now >= retryAt -> {
                    failures++
                    retryAt = now + minOf(1 shl minOf(failures, 5), 30) * 60_000L
                    page.loadUrl("${Alerts.SITE}/messenger/")
                }
            }
        }
    }

    /** For the button on an alert. Whether it worked shows with the next check. */
    fun markRead(chat: String): Boolean {
        val page = web ?: return false
        page.evaluateJavascript("window.__bazaarShellMarkRead && __bazaarShellMarkRead(${JSONObject.quote(chat)})", null)
        return true
    }

    private fun arrived(message: JSONObject) {
        val name = message.optString("name")
        val chat = message.optString("chat") // empty for groups
        Alerts.instantMessage(context, name, chat)
        val prefs = Prefs(context)
        if (!prefs.autoReply || prefs.autoReplyText.isBlank() || chat.isEmpty() || prefs.isHidden(name)) return
        val now = System.currentTimeMillis()
        if (!AutoReply.due(now, prefs.autoReplied[chat], prefs.lastMessengerUse)) return
        prefs.autoReplied += chat to now // before sending, so two quick messages get one answer
        web?.evaluateJavascript(
            "window.__bazaarShellAutoReply && __bazaarShellAutoReply(${JSONObject.quote(chat)}, ${JSONObject.quote(prefs.autoReplyText)})", null
        )
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun create() = WebView(context).apply {
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.allowFileAccess = false
        settings.allowContentAccess = false
        settings.blockNetworkImage = true // nobody sees them
        WebViewCompat.addWebMessageListener(this, "bazaarShell", setOf(Alerts.SITE)) { _, message, _, isMainFrame, _ ->
            val data = message.data.orEmpty()
            when {
                !isMainFrame -> Unit
                data.startsWith("message:") -> arrived(JSONObject(data.removePrefix("message:")))
                data.startsWith("replied:") -> Prefs(context).lastAutoReply = System.currentTimeMillis()
                // Nothing was sent, so the next message may try again.
                data.startsWith("notreplied:") -> Prefs(context).run { autoReplied = autoReplied - data.removePrefix("notreplied:") }
            }
        }
        WebViewCompat.addDocumentStartJavaScript(this, ShellTheme.asset(context, "listen.js"), setOf(Alerts.SITE))
        webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest) =
                request.url.host != "xmrbazaar.com"

            override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
                if (web === view) web = null // the next check starts a new one
                view.destroy()
                return true
            }
        }
    }

    companion object {
        fun supported() = WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER) &&
            WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)
    }
}
