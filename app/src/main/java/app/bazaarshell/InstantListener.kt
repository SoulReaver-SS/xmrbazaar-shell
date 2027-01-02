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
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeoutOrNull
import org.json.JSONObject

/**
 * The site's messenger in a page nobody sees. FastCheckService keeps one connected for instant messages,
 * so every message can alert at once. The slower checks open one for a few seconds, only to see who wrote.
 * Lives on the main thread, and only while the messenger is not on screen.
 *
 * @param brief for one question only: no alerts of its own and no auto reply
 */
class InstantListener(private val context: Context, private val brief: Boolean = false) {
    private var web: WebView? = null
    private var failures = 0
    private var retryAt = 0L
    private var here = CompletableDeferred<Unit>()
    private val waiting = mutableMapOf<Int, CompletableDeferred<JSONObject>>()
    private var questions = 0

    /** For ping(): how many there were, so that an answer that comes only at the next waking isn't taken for that one's, and what to do with it. */
    private var pings = 0
    private var onPong: (() -> Unit)? = null

    /** How many messages came in. */
    private var came = 0

    val open get() = web != null

    /** Opens the site's messenger, on the list of chats. Without a chat open, nothing gets marked as read. */
    fun start() {
        if (web != null || !possible(context)) return
        retryAt = SystemClock.elapsedRealtime() + 60_000
        if (!brief) Logbook.add(context, "instant messages: connecting")
        web = create().also { it.loadUrl("${Alerts.SITE}/messenger/") }
    }

    /** Closing the page also hangs up. */
    fun stop() {
        web?.destroy()
        web = null
        here = CompletableDeferred()
        failures = 0
        onPong = null
    }

    /**
     * The old way, with every check: reloads a page that lost its connection, waiting longer each time it fails.
     * @param open hears that the connection is open, for the log
     */
    fun verify(open: () -> Unit = {}) {
        val page = web ?: return start()
        page.evaluateJavascript(ALIVE) { alive ->
            when {
                web !== page -> Unit
                alive == "true" -> {
                    failures = 0
                    open()
                }
                else -> lost(page)
            }
        }
    }

    /**
     * The new way, with every check. The site's page says every 50 seconds that it is still there, but by a clock that most likely stands
     * still while the phone sleeps. So this has the page say it right now. Once the site answered, the phone can sleep again.
     * Whether the connection is lost goes by the same signs as in verify(). Without an answer nothing happens before those say so too.
     * @param answered hears that the site did. rest: nothing came in meanwhile, so there is nothing left to do.
     */
    fun ping(answered: (rest: Boolean) -> Unit = {}) {
        val page = web ?: return start()
        val before = came
        page.evaluateJavascript(ALIVE) { alive ->
            when {
                web !== page -> Unit
                alive != "true" -> lost(page)
                else -> {
                    onPong = {
                        failures = 0
                        answered(came == before)
                    }
                    page.evaluateJavascript("__bazaarShellPing(${++pings})", null)
                }
            }
        }
    }

    private fun pong() {
        val then = onPong ?: return
        onPong = null
        then()
    }

    /** Loads the page again, unless it is too early for that after the last time. */
    private fun lost(page: WebView) {
        val now = SystemClock.elapsedRealtime()
        if (now < retryAt) return
        failures++
        Logbook.add(context, "instant messages: the connection was lost, connecting again (try $failures)")
        retryAt = now + minOf(1 shl minOf(failures, 5), 30) * 60_000L
        here = CompletableDeferred()
        page.loadUrl("${Alerts.SITE}/messenger/")
    }

    /** Runs one of the page's own functions, which answers with a message. Null when it takes too long. */
    private suspend fun ask(function: String, vararg values: Any): JSONObject? {
        val id = ++questions
        val answer = CompletableDeferred<JSONObject>()
        waiting[id] = answer
        return try {
            withTimeoutOrNull(LONGEST) {
                here.await()
                val list = values.joinToString("") { ", " + if (it is String) JSONObject.quote(it) else it.toString() }
                web?.evaluateJavascript("$function($id$list)", null)
                answer.await()
            }
        } finally {
            waiting -= id
        }
    }

    /** A message came in. Alerts first, and then the auto reply, if you wrote one and turned it on. */
    private fun arrived(message: JSONObject) {
        came++
        val name = message.optString("name")
        val chat = message.optString("chat") // empty for groups
        Logbook.add(context, "instant messages: one arrived")
        Alerts.instantMessage(context, name, chat, message.optString("text"))
        val prefs = Prefs(context)
        if (!prefs.autoReply || prefs.autoReplyText.isBlank() || chat.isEmpty() || prefs.isHiddenIn(name, Place.MESSAGES)) return
        val now = System.currentTimeMillis()
        if (!AutoReply.due(now, prefs.autoReplied[chat], prefs.lastMessengerUse)) return
        prefs.autoReplied += chat to now // before sending, so two quick messages get one answer
        web?.evaluateJavascript(
            "window.__bazaarShellAutoReply && __bazaarShellAutoReply(${JSONObject.quote(chat)}, ${JSONObject.quote(prefs.autoReplyText)})", null
        )
    }

    // Never on the screen. Like the normal pages it can't read files, only the site itself gets the line to the app, and it
    // does not follow links to anywhere else.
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
                data == "here" -> here.complete(Unit)
                data.startsWith("answer:") -> JSONObject(data.removePrefix("answer:")).let { waiting[it.optInt("id")]?.complete(it) }
                brief -> Unit
                data == "pong:$pings" -> pong()
                data.startsWith("message:") -> arrived(JSONObject(data.removePrefix("message:")))
                data.startsWith("replied:") -> Prefs(context).run {
                    lastAutoReply = System.currentTimeMillis()
                    tell("reply", "Sent your auto reply to someone.")
                }
                // Nothing was sent, so the next message may try again.
                data.startsWith("notreplied:") -> Prefs(context).run { autoReplied = autoReplied - data.removePrefix("notreplied:") }
            }
        }
        WebViewCompat.addDocumentStartJavaScript(this, ShellTheme.asset(context, "listen.js"), setOf(Alerts.SITE))
        webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest) =
                request.url.host != "xmrbazaar.com"

            override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
                Logbook.wrong(context, "the unseen messenger ${if (detail.didCrash()) "crashed" else "was closed by Android for its memory"}")
                if (web === view) stop() // the next check starts a new one
                else view.destroy()
                return true
            }
        }
    }

    /** What a look into the messenger found. */
    class Look(
        /** Null when it could not be read. */
        val chats: List<Chat>?,
        /** How much is unread in chats without a name, like groups. */
        val others: Int,
        /** The messenger wants the recovery code first. */
        val needsSetup: Boolean,
        /** Whether fetching the text made the site count it as read. Null when that was not checked. */
        val marks: Boolean?,
    )

    companion object {
        private const val LONGEST = 50_000L
        private const val ALIVE = "!!window.__bazaarShellAlive && __bazaarShellAlive()"

        /** Older web views have no safe line between a page and the app. Then alerts only say that there is a message. */
        fun supported() = WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER) &&
            WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)

        /** Also not in JavaScript-free mode, because listen.js is a script on a page of the site like the others. */
        fun possible(context: Context) = supported() && !Prefs(context).jsFree

        /** Over the open connection if there is one, or a new page that is gone again right after. */
        private suspend fun <T> use(context: Context, action: suspend InstantListener.() -> T): T = withContext(Dispatchers.Main) {
            FastCheckService.openListener()?.let { return@withContext it.action() }
            val page = InstantListener(context.applicationContext, brief = true)
            try {
                page.start()
                page.action()
            } finally {
                page.stop()
            }
        }

        /**
         * Who has written, and with texts also what.
         * @param check whether that made the site count it as read
         * @param skip people whose texts are left alone. Their names stay in the app, because the site's code could read what is asked in
         * the page: it is asked who wrote, and then only for the texts of the others.
         */
        suspend fun look(context: Context, texts: Boolean, check: Boolean, skip: List<String>): Look? = if (!possible(context)) null else use(context) {
            val first = ask("__bazaarShellLook", false, false, "")?.let(::read)
            val only = if (texts || check) first?.chats.orEmpty().filter { chat -> skip.none { it.equals(chat.name, ignoreCase = true) } } else emptyList()
            if (only.isEmpty()) first else ask("__bazaarShellLook", texts, check, only.joinToString(",") { it.id })?.let(::read) ?: first
        }

        private fun read(answer: JSONObject): Look {
            val chats = answer.optJSONArray("chats")?.let { all ->
                (0 until all.length()).map(all::getJSONObject).map { chat ->
                    val lines = chat.getJSONArray("texts")
                    Chat(chat.getString("name"), chat.getString("chat"), chat.getInt("count"), chat.getLong("at"), (0 until lines.length()).map(lines::getString))
                }
            }
            return Look(chats, answer.optInt("others"), answer.optString("state") == "setup", if (answer.isNull("marks")) null else answer.optBoolean("marks"))
        }

        /** Tells the site that you have seen a chat. False if it still counts it as unread. */
        suspend fun markRead(context: Context, chat: String): Boolean = possible(context) && use(context) { ask("__bazaarShellMarkRead", chat)?.optBoolean("ok") == true }
    }
}
