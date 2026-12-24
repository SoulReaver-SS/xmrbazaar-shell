package app.bazaarshell

import android.annotation.SuppressLint
import android.app.ActivityManager
import android.app.DownloadManager
import android.content.ComponentCallbacks2
import android.content.ActivityNotFoundException
import android.content.Intent
import android.graphics.Bitmap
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
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.activity.addCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.core.graphics.drawable.toDrawable
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.lifecycle.lifecycleScope
import androidx.webkit.JavaScriptReplyProxy
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import kotlinx.coroutines.launch
import org.json.JSONArray
import org.json.JSONObject
import kotlin.math.roundToInt

class MainActivity : AppCompatActivity() {
    private lateinit var root: LinearLayout
    private lateinit var noteBar: TextView
    private lateinit var pull: PullLayout
    private lateinit var pages: FrameLayout
    private lateinit var tabs: Tabs
    private lateinit var prefs: Prefs
    private val web: WebView get() = tabs.current.web!!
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

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        prefs = Prefs(this)
        Alerts.createChannels(this)

        pages = FrameLayout(this)
        // Pages you came through wait in memory, fewer of them on small phones.
        val keep = if (getSystemService(ActivityManager::class.java).isLowRamDevice) 1 else 2
        tabs = Tabs(pages, keep, ::createWeb, { CookieManager.getInstance().getCookie(Alerts.SITE).orEmpty() }, ::onShown)
        pull = PullLayout(this).apply {
            addView(pages, ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
            setOnChildScrollUpCallback { _, _ -> !canPull() }
            setOnRefreshListener { refresh() }
        }
        noteBar = TextView(this).apply {
            val pad = (12 * resources.displayMetrics.density).toInt()
            setPadding(pad, pad, pad, pad)
            textSize = 14f
            maxLines = 4
            ellipsize = TextUtils.TruncateAt.END
            visibility = View.GONE
            setOnClickListener { editNote(tabs.current.person) }
        }
        root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            addView(noteBar, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT))
            addView(pull, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f))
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

        onBackPressedDispatcher.addCallback(this) { goBack() }

        colorScreen()
        Alerts.applyMode(this)
        lifecycleScope.launch { Watchdog.look(applicationContext) }
        lifecycleScope.launch { Updates.look(applicationContext) }
        val target = ownLink(intent)
        tabs.start(savedInstanceState?.getStringArrayList(TRAIL).orEmpty()) { first ->
            when {
                target != null -> first.loadUrl(target)
                savedInstanceState == null || first.restoreState(savedInstanceState) == null -> first.loadUrl(Alerts.SITE)
            }
        }
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
            toast("Update Android System WebView to get themes and the app's other features")
        }
        openSettingsIfAsked(intent)
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun createWeb(tab: Tab) = WebView(this).apply {
        settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true // the messenger keeps its keys in page storage
            allowFileAccess = false
            allowContentAccess = false
        }
        prefs.userAgent = settings.userAgentString
        webViewClient = Client(tab)
        webChromeClient = Chrome()
        setDownloadListener { url, _, disposition, mime, _ ->
            tabs.discard(tab)
            download(url, disposition, mime)
        }
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            WebViewCompat.addWebMessageListener(this, "bazaarShell", setOf(Alerts.SITE)) { _, message, _, isMainFrame, line ->
                if (isMainFrame) heard(tab, message.data.orEmpty(), line)
            }
        }
        setBackgroundColor(prefs.theme.bg)
        installScripts(tab, this)
    }

    /** Something from the app's own code in a page. The page itself has no way to send these. */
    private fun heard(tab: Tab, data: String, line: JavaScriptReplyProxy) {
        tab.line = line
        val name = data.substringAfter(':').takeIf { it.matches(NAME) }.orEmpty()
        when (data.substringBefore(':')) {
            "menu" -> showMenu()
            "replies" -> Replies(this, prefs).pick(::insertReply)
            "forum" -> startActivity(Intent(this, ForumSearchActivity::class.java))
            "about" -> {
                tab.person = name
                showNoteBar()
            }
            "pull" -> tab.pulls = data.endsWith("1")
            "full" -> tab.full = data.endsWith("1")
            "cleared" -> cleared(data.removePrefix("cleared:"))
            "save" -> saveFile(data.removePrefix("save:"))
        }
        if (name.isNotEmpty()) when (data.substringBefore(':')) {
            "who" -> tell(tab, name)
            "person" -> askAbout(name)
            "follow" -> setFollowed(name, !prefs.isFollowed(name))
            "show" -> setHidden(name, false)
            "listings" -> if (prefs.isHidden(name)) setHidden(name, true, !prefs.keepsListings(name))
            "hide" -> if (prefs.isHidden(name)) setHidden(name, false) else askToHide(name)
            "edit" -> editNote(name)
            "note" -> Notes.read(this, prefs, name, ::peopleChanged)
        }
    }

    /** Another page is on screen now: a new one, or one you went back to. */
    private fun onShown(tab: Tab) {
        trackMessenger(tab.web?.url)
        showNoteBar()
        uncover()
        if (tab.installed != null && tab.installed != pageScripts()) refreshPeople(tab)
    }

    private fun goBack() {
        val tab = tabs.current
        when {
            tab.full -> web.evaluateJavascript("window.__bazaarShellTrollbox && __bazaarShellTrollbox(false)", null)
            tab.fromSearch && !web.canGoBack() -> {
                tabs.back()
                startActivity(Intent(this, ForumSearchActivity::class.java))
            }
            !tabs.back() -> moveTaskToBack(true)
        }
    }

    /** Opens a link that came from outside the page, for example an alert. */
    private fun openLink(url: String, fromSearch: Boolean = false) {
        if (fromSearch || prefs.keepPages && Tabs.canKeep(web.url)) tabs.open(url, null, fromSearch) else web.loadUrl(url)
    }

    // ---- refreshing --------------------------------------------------------------------------------

    /** The page is there. */
    private fun uncover() {
        pages.foreground = null
        pull.isRefreshing = false
    }

    private fun canPull() = prefs.pullRefresh && !tabs.isEmpty && tabs.current.run { pulls && !full } && web.scrollY == 0 &&
        !web.url.orEmpty().startsWith("${Alerts.SITE}/messenger")

    private fun refresh() = web.evaluateJavascript("!!window.__bazaarShellTyped && __bazaarShellTyped()") { typed ->
        if (typed != "true") return@evaluateJavascript web.reload()
        pull.isRefreshing = false
        AlertDialog.Builder(this)
            .setTitle("Refresh this page?")
            .setMessage(
                if (prefs.keepDrafts) "You have typed something here. Forum posts and listings come back as a draft, anything else is lost."
                else "You have typed something here, and it will be lost."
            )
            .setPositiveButton("Refresh") { _, _ -> web.reload() }
            .setNegativeButton("Cancel", null)
            .show()
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        ownLink(intent)?.let { openLink(it, intent.getBooleanExtra(FROM_SEARCH, false)) }
        openSettingsIfAsked(intent)
    }

    override fun onResume() {
        super.onResume()
        web.onResume()
        val scripts = pageScripts()
        if (tabs.current.installed != null && tabs.current.installed != scripts || textZoom() != web.settings.textZoom) {
            colorScreen()
            tabs.dropKept()
            installScripts(tabs.current, web)
            // The old look goes away at once, not only when the page has loaded again.
            pages.foreground = prefs.theme.bg.toDrawable()
            pull.isRefreshing = true
            web.reload()
        }
        resumed = true
        trackMessenger(web.url)
        showNoteBar() // it may have changed in the settings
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
        outState.putStringArrayList(TRAIL, ArrayList(tabs.trail.takeLast(20)))
    }

    override fun onDestroy() {
        if (isFinishing) FastCheckService.messengerOnScreen = false
        tabs.close()
        super.onDestroy()
    }

    override fun onTrimMemory(level: Int) {
        super.onTrimMemory(level)
        @Suppress("DEPRECATION")
        if (level == ComponentCallbacks2.TRIM_MEMORY_RUNNING_LOW || level == ComponentCallbacks2.TRIM_MEMORY_RUNNING_CRITICAL ||
            level >= ComponentCallbacks2.TRIM_MEMORY_BACKGROUND
        ) tabs.dropKept()
    }

    /** Everything around the page follows the theme too. */
    private fun colorScreen() {
        val theme = prefs.theme
        root.setBackgroundColor(theme.bg)
        noteBar.setBackgroundColor(theme.surface)
        noteBar.setTextColor(theme.text)
        pull.setColorSchemeColors(theme.accent)
        pull.setProgressBackgroundColorSchemeColor(theme.surface)
        StatusWidget.update(this)
        WindowCompat.getInsetsController(window, root).apply {
            isAppearanceLightStatusBars = !theme.isDark
            isAppearanceLightNavigationBars = !theme.isDark
        }
        // The site picks its light or dark stylesheet, and matching icons, from this cookie.
        val mode = if (theme.isDark) "dark" else "light"
        CookieManager.getInstance().setCookie(Alerts.SITE, "dark_mode=$mode; path=/; max-age=31536000; secure")
    }

    private fun textZoom() = (100 * resources.configuration.fontScale * prefs.theme.textSize / 100).roundToInt()

    /** Puts the app's code into a page. Takes effect from its next load. */
    private fun installScripts(tab: Tab, web: WebView) {
        web.settings.textZoom = textZoom()
        web.setBackgroundColor(prefs.theme.bg)
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) return
        val source = pageScripts()
        tab.scripts?.remove()
        tab.scripts = WebViewCompat.addDocumentStartJavaScript(web, source, setOf(Alerts.SITE))
        tab.installed = source
    }

    /**
     * One closure around all of the app's code. The channel to the app and everything it knows, like who
     * you hide or wrote a note about, exist only in there and are gone from the page before its own code runs.
     */
    private fun pageScripts(): String {
        val theme = prefs.theme
        val values = JSONObject()
            .put("hidden", JSONArray(prefs.hidden))
            .put("keep", JSONArray(prefs.listingsShown))
            .put("notes", marks())
            .put("paint", theme.paint())
            .put("people", prefs.showPeople)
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
            .put("drafts", prefs.keepDrafts)
            .put("trollboxFull", prefs.trollboxFull)
            .put("access", prefs.access)
            .put("screenReader", getSystemService(AccessibilityManager::class.java).isTouchExplorationEnabled)
            .put("season", theme.season ?: JSONObject.NULL)
            .put("look", theme.look())
            .put("light", !theme.isDark)
            .put("picture", if (theme.season == "lich") OwnPicture.address(this) else null)
        val files = listOfNotNull(
            "theme.js".takeIf { theme.recolor }, "shell.js", "reconnect.js", "browse.js", "people.js", "trollbox.js", "drafts.js", "listing.js", "access.js",
            theme.season?.let { "art-$it.js" }?.takeIf { it in assets.list("").orEmpty() }, "season.js".takeIf { theme.season != null },
        )
        return "(function (app, prefs, theme) { delete window.bazaarShell;\n" + files.joinToString("\n") { ShellTheme.asset(this, it) } +
            "\n})(window.bazaarShell, $values, ${theme.values() ?: "null"});"
    }

    /** Names you wrote a note about, for the small icons. The page's own code sees that there is one, not what it says. */
    private fun marks() = JSONObject().also { all -> if (prefs.showNotes) prefs.notes.forEach { (name, note) -> all.put(name, note.kind.key) } }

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
        val followed = prefs.isFollowed(name)
        val forumToo = if (prefs.followForum) " or write on the forum" else ""
        val choices = mutableListOf<Triple<String, String, () -> Unit>>(
            Triple(if (followed) "Unfollow" else "Follow", if (followed) "No more alerts about what they post." else "Alerts you when they post a new listing$forumToo.") {
                setFollowed(name, !followed)
            },
            Triple("Private note", prefs.noteOn(name)?.text ?: "Only you can read it. Shows on their profile, listings and chat.") { editNote(name) },
        )
        if (prefs.isHidden(name)) {
            val keeps = prefs.keepsListings(name)
            choices += Triple(if (keeps) "Hide their listings too" else "Show their listings", if (keeps) "You see them now." else "The rest stays hidden.") { setHidden(name, true, !keeps) }
            choices += Triple("Stop hiding", "Show them again everywhere.") { setHidden(name, false) }
        } else {
            choices += waysToHide(name)
        }
        AlertDialog.Builder(this)
            .setTitle(name)
            .setItems(choices.map { (title, detail) -> withDetail(title, detail) }.toTypedArray()) { _, i -> choices[i].third() }
            .setNegativeButton("Cancel", null)
            .show()
    }

    private fun withDetail(title: String, detail: String): CharSequence =
        SpannableStringBuilder(title).append("\n").append(detail.take(120), RelativeSizeSpan(0.8f), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)

    private fun askToHide(name: String) {
        AlertDialog.Builder(this)
            .setTitle("Hide $name?")
            .setItems(waysToHide(name).map { (title, detail) -> withDetail(title, detail) }.toTypedArray()) { _, i -> waysToHide(name)[i].third() }
            .setNegativeButton("Cancel", null)
            .show()
    }

    /** Some only spam the trollbox and still sell useful things. */
    private fun waysToHide(name: String) = listOf<Triple<String, String, () -> Unit>>(
        Triple("Hide everything", HIDING) { setHidden(name, true) },
        Triple("Hide, but keep their listings", "Their messages, posts, comments and chat disappear. You still see what they sell.") { setHidden(name, true, true) },
    )

    /** Profiles and listings show the note in the page. In a chat it goes above the messages. */
    private fun showNoteBar() {
        val name = tabs.current.person
        val inPage = prefs.showPeople && !web.url.orEmpty().startsWith("${Alerts.SITE}/messenger")
        val note = if (prefs.showNotes && !inPage) prefs.noteOn(name) else null
        noteBar.text = note?.let { "Your note on $name: ${it.text}" }
        noteBar.visibility = if (note == null) View.GONE else View.VISIBLE
    }

    private fun editNote(name: String) = Notes.edit(this, prefs, name, ::peopleChanged)

    private fun setFollowed(name: String, follow: Boolean) {
        prefs.setFollowed(name, follow)
        peopleChanged()
        toast(
            when {
                !follow -> "You no longer follow $name"
                !prefs.alertsOn -> "Following $name. Turn on alerts in the app settings to hear from them."
                prefs.followForum -> "Following $name. You get an alert when they post a new listing or write on the forum."
                else -> "Following $name. You get an alert when they post a new listing."
            }
        )
    }

    private fun setHidden(name: String, hide: Boolean, keepListings: Boolean = false) {
        prefs.setHidden(name, hide, keepListings)
        peopleChanged()
        toast(
            when {
                !hide -> "$name is visible again"
                keepListings -> "$name is hidden, except their listings. Change it on their profile or in the app settings."
                else -> "$name is hidden. Undo it on their profile or in the app settings."
            }
        )
    }

    private fun peopleChanged() {
        refreshPeople(tabs.current)
        showNoteBar()
    }

    /** Brings an open page up to date with who you hide, follow or wrote about, without loading it again. */
    private fun refreshPeople(tab: Tab) {
        val web = tab.web ?: return
        web.evaluateJavascript("window.__bazaarShellHide && __bazaarShellHide(${JSONArray(prefs.hidden)}, ${JSONArray(prefs.listingsShown)})", null)
        installScripts(tab, web)
        send(tab, JSONObject().put("marks", marks()))
        if (tab.person.isNotEmpty()) tell(tab, tab.person)
    }

    /** What the page may show about someone, for the box on their profile. */
    private fun tell(tab: Tab, name: String) {
        val note = if (prefs.showNotes) prefs.noteOn(name) else null
        send(
            tab,
            JSONObject().put("name", name).put("followed", prefs.isFollowed(name)).put("hidden", prefs.isHidden(name)).put("keeps", prefs.keepsListings(name)).put("notes", prefs.showNotes)
                .put("note", note?.text).put("kind", note?.kind?.key).put("changed", note?.let(Notes::date)),
        )
    }

    private fun send(tab: Tab, message: JSONObject) {
        // The page may be gone by now.
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) runCatching { tab.line?.postMessage(message.toString()) }
    }

    private fun showMenu() {
        // These three are buttons on the profile itself, unless you turned that off.
        val person = if (prefs.showPeople) null else web.url?.let { PROFILE.find(it) }?.groupValues?.get(1)
        val actions = listOfNotNull<Pair<String, () -> Unit>>(
            getString(R.string.settings) to { startActivity(Intent(this, SettingsActivity::class.java)) },
            person?.let { (if (prefs.isFollowed(it)) "Unfollow $it" else "Follow $it") to { setFollowed(it, !prefs.isFollowed(it)) } },
            person?.let { (if (prefs.isHidden(it)) "Stop hiding $it" else "Hide $it") to { setHidden(it, !prefs.isHidden(it)) } },
            person?.let { (if (prefs.noteOn(it) == null) "Write a private note on $it" else "Change your note on $it") to { editNote(it) } },
            "Trollbox" to ::openTrollbox,
            getString(R.string.forum_search) to { startActivity(Intent(this, ForumSearchActivity::class.java)) },
            "Clear notifications" to { web.evaluateJavascript("window.__bazaarShellClear && __bazaarShellClear()", null) },
            "Reload page" to { web.reload() },
            "Share link" to {
                val share = Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, web.url)
                startActivity(Intent.createChooser(share, null))
            },
            (Updates.waiting(this, prefs)?.let { "Update to version $it" } ?: "Check for updates") to { startActivity(Intent(this, UpdateActivity::class.java)) },
        )
        AlertDialog.Builder(this)
            .setItems(actions.map { it.first }.toTypedArray()) { _, i -> actions[i].second() }
            .show()
    }

    /** Over the whole screen, from any page that has it. */
    private fun openTrollbox() = web.evaluateJavascript("!!window.__bazaarShellTrollbox && __bazaarShellTrollbox(true)") {
        if (it != "true") toast("There is no trollbox here, or it is not connected. Try it from the homepage.")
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

    private inner class Client(private val tab: Tab) : WebViewClient() {
        override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? =
            if (isOwn(request.url)) OwnPicture.answer(this@MainActivity, request.url) else null

        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
            val uri = request.url
            return when {
                !request.isForMainFrame -> false
                isOwn(uri) -> {
                    val apart = prefs.keepPages && !tabs.isEmpty && tab === tabs.current && request.hasGesture() && !request.isRedirect &&
                        Tabs.canKeep(view.url) && Tabs.canOpen(uri.toString())
                    if (apart) tabs.open(uri.toString(), view.url)
                    apart
                }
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

        override fun doUpdateVisitedHistory(view: WebView, url: String?, isReload: Boolean) {
            if (!tabs.isEmpty && tab === tabs.current) trackMessenger(url)
        }

        override fun onPageStarted(view: WebView, url: String?, favicon: Bitmap?) {
            tab.person = ""
            tab.pulls = true
            tab.full = false
            if (!tabs.isEmpty && tab === tabs.current) showNoteBar()
        }

        override fun onPageCommitVisible(view: WebView, url: String?) = visible()

        override fun onPageFinished(view: WebView, url: String?) = visible()

        override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
            if (request.isForMainFrame) visible()
        }

        private fun visible() {
            tabs.arrived(tab)
            if (!tabs.isEmpty && tab === tabs.current) uncover()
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

    companion object {
        /** The link comes from the forum search, and Back should lead there again. */
        const val FROM_SEARCH = "from_search"
        private const val TRAIL = "trail"
        private const val HIDING = "Everything from them disappears from this app. They are not told, and they can still see and message you."
        private val NAME = Regex("[A-Za-z0-9_]{1,40}")
        private val PROFILE = Regex("^https://xmrbazaar\\.com/user/([A-Za-z0-9_]{1,40})/?(?:[?#].*)?$")
        private val BLOCKED = setOf("intent", "file", "content", "javascript", "data", "blob")
    }
}
