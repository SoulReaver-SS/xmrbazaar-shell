package app.bazaarshell

import android.annotation.SuppressLint
import android.app.DownloadManager
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.os.Environment
import android.view.ViewGroup
import android.webkit.CookieManager
import android.webkit.RenderProcessGoneDetail
import android.webkit.URLUtil
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.Toast
import androidx.activity.addCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.webkit.ScriptHandler
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature

class MainActivity : AppCompatActivity() {
    private lateinit var root: FrameLayout
    private lateinit var web: WebView
    private lateinit var prefs: Prefs
    private var scripts: ScriptHandler? = null
    private var shown: ShellTheme? = null
    private var fileCallback: ValueCallback<Array<Uri>>? = null

    private val pickFiles = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
        val data = result.data
        val clip = data?.clipData
        val files = when {
            result.resultCode != RESULT_OK || data == null -> null
            clip != null -> Array(clip.itemCount) { clip.getItemAt(it).uri }
            else -> data.data?.let { arrayOf(it) }
        }
        fileCallback?.onReceiveValue(files)
        fileCallback = null
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        prefs = Prefs(this)
        Alerts.createChannels(this)

        web = WebView(this)
        root = FrameLayout(this).apply {
            addView(web, ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        }
        setContentView(root)
        WindowCompat.setDecorFitsSystemWindows(window, false)
        ViewCompat.setOnApplyWindowInsetsListener(root) { view, insets ->
            val bars = insets.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout() or WindowInsetsCompat.Type.ime()
            )
            view.setPadding(bars.left, bars.top, bars.right, bars.bottom)
            WindowInsetsCompat.CONSUMED
        }

        web.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true // the messenger keeps its keys in page storage
            allowFileAccess = false
            allowContentAccess = false
        }
        prefs.userAgent = web.settings.userAgentString
        web.webViewClient = Client()
        web.webChromeClient = Chrome()
        web.setDownloadListener { url, _, disposition, mime, _ -> download(url, disposition, mime) }

        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            WebViewCompat.addWebMessageListener(web, "bazaarShell", setOf(Alerts.SITE)) { _, message, _, isMainFrame, _ ->
                if (isMainFrame && message.data == "menu") showMenu()
            }
        }

        onBackPressedDispatcher.addCallback(this) {
            if (web.canGoBack()) web.goBack() else moveTaskToBack(true)
        }

        applyTheme()
        Alerts.applyMode(this)
        val target = ownLink(intent)
        when {
            target != null -> web.loadUrl(target)
            savedInstanceState == null || web.restoreState(savedInstanceState) == null -> web.loadUrl(Alerts.SITE)
        }
        openSettingsIfAsked(intent)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        ownLink(intent)?.let(web::loadUrl)
        openSettingsIfAsked(intent)
    }

    override fun onResume() {
        super.onResume()
        web.onResume()
        if (shown != prefs.theme) {
            applyTheme()
            web.reload()
        }
    }

    override fun onPause() {
        web.onPause()
        CookieManager.getInstance().flush()
        super.onPause()
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        web.saveState(outState)
    }

    override fun onDestroy() {
        root.removeView(web)
        web.destroy()
        super.onDestroy()
    }

    /** Installs the page scripts for the current theme. Takes effect from the next page load. */
    private fun applyTheme() {
        val theme = prefs.theme
        shown = theme
        root.setBackgroundColor(theme.bg)
        web.setBackgroundColor(theme.bg)
        WindowCompat.getInsetsController(window, root).apply {
            isAppearanceLightStatusBars = !theme.isDark
            isAppearanceLightNavigationBars = !theme.isDark
        }
        // The site picks its light or dark stylesheet, and matching icons, from this cookie.
        val mode = if (theme.isDark) "dark" else "light"
        CookieManager.getInstance().setCookie(Alerts.SITE, "dark_mode=$mode; path=/; max-age=31536000; secure")

        if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
            scripts?.remove()
            val source = theme.script(this) + "\n" + ShellTheme.asset(this, "shell.js")
            scripts = WebViewCompat.addDocumentStartJavaScript(web, source, setOf(Alerts.SITE))
        } else {
            toast("Update Android System WebView to get themes and reconnect")
        }
    }

    private fun showMenu() {
        val actions = listOf<Pair<String, () -> Unit>>(
            getString(R.string.settings) to { startActivity(Intent(this, SettingsActivity::class.java)) },
            "Reload page" to { web.reload() },
            "Share link" to {
                val share = Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, web.url)
                startActivity(Intent.createChooser(share, null))
            },
        )
        AlertDialog.Builder(this)
            .setItems(actions.map { it.first }.toTypedArray()) { _, i -> actions[i].second() }
            .show()
    }

    private fun openSettingsIfAsked(intent: Intent) {
        if (intent.action == "app.bazaarshell.SETTINGS") startActivity(Intent(this, SettingsActivity::class.java))
    }

    private fun ownLink(intent: Intent): String? =
        intent.data?.takeIf { intent.action == Intent.ACTION_VIEW && isOwn(it) }?.toString()

    private fun isOwn(uri: Uri) = uri.scheme == "https" && uri.host == "xmrbazaar.com"

    private fun openElsewhere(uri: Uri) {
        try {
            startActivity(Intent(Intent.ACTION_VIEW, uri).addCategory(Intent.CATEGORY_BROWSABLE))
        } catch (e: ActivityNotFoundException) {
            toast("No app can open ${uri.scheme} links")
        }
    }

    private fun download(url: String, disposition: String?, mime: String?) {
        val uri = Uri.parse(url)
        if (uri.scheme != "https") {
            toast("This download only works in a normal browser for now")
            return
        }
        val name = URLUtil.guessFileName(url, disposition, mime)
        val request = DownloadManager.Request(uri)
            .setMimeType(mime)
            .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
            .setDestinationInExternalFilesDir(this, Environment.DIRECTORY_DOWNLOADS, name)
        if (isOwn(uri)) CookieManager.getInstance().getCookie(url)?.let { request.addRequestHeader("Cookie", it) }
        getSystemService(DownloadManager::class.java).enqueue(request)
        toast("Downloading $name")
    }

    private fun toast(text: String) = Toast.makeText(this, text, Toast.LENGTH_LONG).show()

    private inner class Client : WebViewClient() {
        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
            val uri = request.url
            return when {
                !request.isForMainFrame || isOwn(uri) -> false
                uri.scheme == "http" && uri.host == "xmrbazaar.com" -> {
                    view.loadUrl(uri.buildUpon().scheme("https").build().toString())
                    true
                }
                uri.scheme == "bazaarshell" -> {
                    if (request.hasGesture()) showMenu()
                    true
                }
                // Other sites, monero: payment links and so on go to the app that handles them.
                else -> {
                    if (request.hasGesture() && uri.scheme !in BLOCKED) openElsewhere(uri)
                    true
                }
            }
        }

        override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
            recreate()
            return true
        }
    }

    private inner class Chrome : WebChromeClient() {
        override fun onShowFileChooser(
            view: WebView, callback: ValueCallback<Array<Uri>>, params: FileChooserParams
        ): Boolean {
            fileCallback?.onReceiveValue(null)
            fileCallback = callback
            val multiple = params.mode == FileChooserParams.MODE_OPEN_MULTIPLE
            return try {
                pickFiles.launch(params.createIntent().putExtra(Intent.EXTRA_ALLOW_MULTIPLE, multiple))
                true
            } catch (e: ActivityNotFoundException) {
                fileCallback = null
                false
            }
        }
    }

    private companion object {
        val BLOCKED = setOf("intent", "file", "content", "javascript", "data", "blob")
    }
}
