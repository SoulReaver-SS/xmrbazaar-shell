package app.bazaarshell

import android.annotation.SuppressLint
import android.app.DownloadManager
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.os.Environment
import android.provider.DocumentsContract
import android.text.SpannableStringBuilder
import android.text.Spanned
import android.text.TextUtils
import android.text.style.RelativeSizeSpan
import android.util.Base64
import android.view.View
import android.view.ViewGroup
import android.view.accessibility.AccessibilityManager
import android.webkit.CookieManager
import android.webkit.RenderProcessGoneDetail
import android.webkit.URLUtil
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.LinearLayout
import android.widget.TextView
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
import org.json.JSONArray
import org.json.JSONObject

class MainActivity : AppCompatActivity() {
    private lateinit var root: LinearLayout
    private lateinit var noteBar: TextView
    private lateinit var web: WebView
    private lateinit var prefs: Prefs
    private var scripts: ScriptHandler? = null
    private var installed: String? = null
    private var resumed = false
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

    /** Contents waiting for you to choose where the file goes. */
    private var fileToSave: ByteArray? = null
    private val saveTo = registerForActivityResult(ActivityResultContracts.CreateDocument("text/plain")) { uri ->
        val contents = fileToSave
        fileToSave = null
        if (uri == null) return@registerForActivityResult
        // The contents are gone if Android restarted the app meanwhile. Never leave an empty backup behind.
        val saved = runCatching { contentResolver.openOutputStream(uri)!!.use { it.write(contents!!) } }.isSuccess
        if (!saved) runCatching { DocumentsContract.deleteDocument(contentResolver, uri) }
        toast(if (saved) "Saved. Anyone with this file can read your messages, so keep it safe." else "NOT saved. Please try the download again.")
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        prefs = Prefs(this)
        Alerts.createChannels(this)

        web = WebView(this)
        noteBar = TextView(this).apply {
            val pad = (12 * resources.displayMetrics.density).toInt()
            setPadding(pad, pad, pad, pad)
            textSize = 14f
            maxLines = 4
            ellipsize = TextUtils.TruncateAt.END
            visibility = View.GONE
            setOnClickListener { editNote(person) }
        }
        root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            addView(noteBar, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT))
            addView(web, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f))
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
                val data = message.data.orEmpty()
                when {
                    !isMainFrame -> Unit
                    data == "menu" -> showMenu()
                    data == "replies" -> Replies(this, prefs).pick(::insertReply)
                    data.startsWith("person:") -> askAbout(data.removePrefix("person:"))
                    data == "forum" -> startActivity(Intent(this, ForumSearchActivity::class.java))
                    data.startsWith("about:") -> showNoteOn(data.removePrefix("about:"))
                    data.startsWith("cleared:") -> cleared(data.removePrefix("cleared:"))
                    data.startsWith("save:") -> saveFile(data.removePrefix("save:"))
                }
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
        if (pageScripts() != installed) {
            applyTheme()
            web.reload()
        }
        resumed = true
        trackMessenger(web.url)
        showNoteOn(person) // it may have changed in the settings
    }

    override fun onPause() {
        resumed = false
        trackMessenger(web.url)
        web.onPause()
        CookieManager.getInstance().flush()
        super.onPause()
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        web.saveState(outState)
    }

    override fun onDestroy() {
        if (isFinishing) FastCheckService.messengerOnScreen = false
        root.removeView(web)
        web.destroy()
        super.onDestroy()
    }

    /** Installs the page scripts for the current theme. Takes effect from the next page load. */
    private fun applyTheme() {
        val theme = prefs.theme
        root.setBackgroundColor(theme.bg)
        web.setBackgroundColor(theme.bg)
        noteBar.setBackgroundColor(theme.surface)
        noteBar.setTextColor(theme.text)
        StatusWidget.update(this)
        WindowCompat.getInsetsController(window, root).apply {
            isAppearanceLightStatusBars = !theme.isDark
            isAppearanceLightNavigationBars = !theme.isDark
        }
        // The site picks its light or dark stylesheet, and matching icons, from this cookie.
        val mode = if (theme.isDark) "dark" else "light"
        CookieManager.getInstance().setCookie(Alerts.SITE, "dark_mode=$mode; path=/; max-age=31536000; secure")

        if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
            installScripts()
        } else {
            installed = pageScripts()
            toast("Update Android System WebView to get themes and reconnect")
        }
    }

    private fun installScripts() {
        val source = pageScripts()
        scripts?.remove()
        scripts = WebViewCompat.addDocumentStartJavaScript(web, source, setOf(Alerts.SITE))
        installed = source
    }

    private fun pageScripts(): String {
        val theme = prefs.theme
        val values = JSONObject()
            .put("hidden", JSONArray(prefs.hidden))
            .put("gone", prefs.hideGone)
            .put("old", prefs.hideOld)
            .put("flagged", prefs.hideFlagged)
            .put("banner", prefs.hideBanner)
            .put("featured", prefs.hideFeatured)
            .put("replies", prefs.showReplies)
            .put("reconnect", prefs.reconnect)
            .put("mentions", prefs.linkMentions)
            .put("partialCopy", prefs.partialCopy)
            .put("clearButton", prefs.clearButton)
            .put("forumSearch", prefs.forumSearch)
            .put("keepPhotos", prefs.keepPhotos)
            .put("access", prefs.access)
            .put("screenReader", getSystemService(AccessibilityManager::class.java).isTouchExplorationEnabled)
            .put("season", theme.season ?: JSONObject.NULL)
            .put("motion", prefs.motion)
            .put("light", !theme.isDark)
        val files = listOfNotNull("shell.js", "browse.js", "listing.js", "access.js", "season.js".takeIf { theme.season != null })
        return "window.__bazaarShellPrefs=$values;\n" + theme.script(this) + "\n" +
            files.joinToString("\n") { ShellTheme.asset(this, it) }
    }

    /** Instant messages: the hidden listener steps aside while the messenger itself is open. */
    private fun trackMessenger(url: String?) {
        FastCheckService.messengerOnScreen = resumed && url.orEmpty().startsWith("${Alerts.SITE}/messenger")
    }

    // ---- messages from the page ------------------------------------------------------------------

    private fun insertReply(text: String) =
        web.evaluateJavascript("window.__bazaarShellReply && __bazaarShellReply(${JSONObject.quote(text)})", null)

    private fun cleared(result: String) {
        if (result == "open") {
            toast("The app could not clear them. Use the button on this page.")
            web.loadUrl("${Alerts.SITE}/notifications/")
            return
        }
        Alerts.clearNotifications(this)
        toast(if (result == "done") "Notifications cleared" else "Nothing to clear")
    }

    private fun saveFile(message: String) {
        val file = runCatching { JSONObject(message) }.getOrNull() ?: return
        fileToSave = runCatching { Base64.decode(file.getString("data"), Base64.DEFAULT) }.getOrNull() ?: return
        saveTo.launch(file.optString("name").replace(Regex("[^A-Za-z0-9._ -]"), "_").ifBlank { "download.txt" })
    }

    // ---- people ------------------------------------------------------------------------------------

    /** Someone's name was held. They are never told about any of this. */
    private fun askAbout(name: String) {
        if (!name.matches(NAME)) return
        val followed = prefs.isFollowed(name)
        val hidden = prefs.isHidden(name)
        val choices = listOf<Triple<String, String, () -> Unit>>(
            Triple(if (followed) "Unfollow" else "Follow", if (followed) "No more alerts about their new listings." else "Alerts you when they post a new listing.") {
                setFollowed(name, !followed)
            },
            Triple("Private note", prefs.noteOn(name) ?: "Only you see it, above their profile, listings and chat.") { editNote(name) },
            Triple(if (hidden) "Stop hiding" else "Hide", if (hidden) "Show them again everywhere." else "Everything from them disappears from this app. They can still see and message you.") {
                setHidden(name, !hidden)
            },
        )
        AlertDialog.Builder(this)
            .setTitle(name)
            .setItems(choices.map { (title, detail) -> withDetail(title, detail) }.toTypedArray()) { _, i -> choices[i].third() }
            .setNegativeButton("Cancel", null)
            .show()
    }

    private fun withDetail(title: String, detail: String): CharSequence =
        SpannableStringBuilder(title).append("\n").append(detail.take(120), RelativeSizeSpan(0.8f), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)

    /** Who the open page is about, empty for nobody. */
    private var person = ""

    private fun showNoteOn(name: String) {
        person = name.takeIf { it.matches(NAME) }.orEmpty()
        val note = if (prefs.showNotes) prefs.noteOn(person) else null
        noteBar.text = note?.let { "Your note on $person: $it" }
        noteBar.visibility = if (note == null) View.GONE else View.VISIBLE
    }

    private fun editNote(name: String) = Notes.edit(this, prefs, name) { showNoteOn(person) }

    private fun setFollowed(name: String, follow: Boolean) {
        val wasHidden = prefs.isHidden(name)
        prefs.setFollowed(name, follow)
        if (follow && wasHidden) applyHidden()
        toast(
            when {
                !follow -> "You no longer follow $name"
                prefs.checkEvery == 0 -> "Following $name. Turn on alerts in the app settings to hear about new listings."
                else -> "Following $name. You get an alert when they post a new listing."
            }
        )
    }

    private fun setHidden(name: String, hide: Boolean) {
        prefs.setHidden(name, hide)
        applyHidden()
        toast(if (hide) "$name is hidden. Undo it in the app settings." else "$name is visible again")
    }

    private fun applyHidden() {
        web.evaluateJavascript("window.__bazaarShellHide && __bazaarShellHide(${JSONArray(prefs.hidden)})", null)
        if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) installScripts()
    }

    private fun showMenu() {
        // On someone's profile, the menu also follows or hides them.
        val person = web.url?.let { PROFILE.find(it) }?.groupValues?.get(1)
        val actions = listOfNotNull<Pair<String, () -> Unit>>(
            getString(R.string.settings) to { startActivity(Intent(this, SettingsActivity::class.java)) },
            person?.let { (if (prefs.isFollowed(it)) "Unfollow $it" else "Follow $it") to { setFollowed(it, !prefs.isFollowed(it)) } },
            person?.let { (if (prefs.isHidden(it)) "Stop hiding $it" else "Hide $it") to { setHidden(it, !prefs.isHidden(it)) } },
            person?.let { (if (prefs.noteOn(it) == null) "Write a private note on $it" else "Change your note on $it") to { editNote(it) } },
            getString(R.string.forum_search) to { startActivity(Intent(this, ForumSearchActivity::class.java)) },
            "Clear notifications" to { web.evaluateJavascript("window.__bazaarShellClear && __bazaarShellClear()", null) },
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

        override fun doUpdateVisitedHistory(view: WebView, url: String?, isReload: Boolean) = trackMessenger(url)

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
        val NAME = Regex("[A-Za-z0-9_]{1,40}")
        val PROFILE = Regex("^https://xmrbazaar\\.com/user/([A-Za-z0-9_]{1,40})/?(?:[?#].*)?$")
        val BLOCKED = setOf("intent", "file", "content", "javascript", "data", "blob")
    }
}
