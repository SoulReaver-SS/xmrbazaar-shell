package app.bazaarshell

import android.annotation.SuppressLint
import android.app.ActivityManager
import android.app.DownloadManager
import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.ClipboardManager
import android.content.ComponentCallbacks2
import android.content.Intent
import android.graphics.Bitmap
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.os.SystemClock
import android.provider.DocumentsContract
import android.text.TextUtils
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

/**
 * The site itself, with the app's code added to every page. Start reading here: pageScripts() is everything that goes into
 * a page, heard() is everything a page can ask for, and Client decides which links open where. DESIGN.md has the big picture.
 */
class MainActivity : AppCompatActivity() {
    private lateinit var root: LinearLayout
    private lateinit var noteBar: TextView
    private lateinit var pull: PullLayout
    private lateinit var pages: FrameLayout
    private lateinit var tabs: Tabs
    private lateinit var prefs: Prefs
    private val web: WebView get() = tabs.current.web!!
    private var resumed = false

    /** When the messenger page last said something about unread chats, and whether the red dot belongs there. */
    private var chats: Pair<Long, Boolean>? = null
    private var fileCallback: ValueCallback<Array<Uri>>? = null

    /** For the photo and file buttons of the site. A web view has no file picker of its own. */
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
        // Android may have closed this screen while you were searching. Then the result arrives here and not in onNewIntent.
        if (target != null) tabs.current.fromSearch = intent.getBooleanExtra(FROM_SEARCH, false)
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
            toast("Update Android System WebView to get themes and the app's other features")
        }
        openSettingsIfAsked(intent)
    }

    // A page of the site. It can't read files or other apps' content, and only pages of the site get the line to the app
    // and our code. Both are limited by address, so another site would get neither, even if it were ever loaded here.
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
            "unread" -> chatsShown(data.removePrefix("unread:"))
            "dot" -> lifecycleScope.launch { if (Alerts.onlyHidden(applicationContext)) tab.web?.evaluateJavascript("window.__bazaarShellDot && __bazaarShellDot(false)", null) }
            "copy" -> copyPostLink(data.removePrefix("copy:"))
        }
        if (name.isNotEmpty()) when (data.substringBefore(':')) {
            "who" -> tell(tab, name)
            "person" -> askAbout(name)
            "follow" -> setFollowed(name, !prefs.isFollowed(name))
            "hide" -> askToHide(name)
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
        // You came back to a page from before you read your messages, or before a new one came.
        val (at, unread) = chats ?: return
        if (tab.leftAt in 1 until at) tab.web?.evaluateJavascript("window.__bazaarShellDot && __bazaarShellDot($unread)", null)
    }

    /** What is on top closes first: the full trollbox, then this page, then the app goes to the background instead of closing. */
    private fun goBack() {
        val tab = tabs.current
        when {
            tab.full -> web.evaluateJavascript("window.__bazaarShellTrollbox && __bazaarShellTrollbox(false)", null)
            tab.fromSearch && !web.canGoBack() -> {
                tab.fromSearch = false // this page stays when none is behind it, and Back must not lead to the search forever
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

    /** Chats scroll by themselves, and pulling down there would throw away an unsent message. */
    private fun canPull() = prefs.pullRefresh && !tabs.isEmpty && tabs.current.run { pulls && !full } && web.scrollY == 0 &&
        !web.url.orEmpty().startsWith("${Alerts.SITE}/messenger")

    /** Never at the cost of something you typed. */
    private fun refresh() = web.evaluateJavascript("!!window.__bazaarShellTyped && __bazaarShellTyped()") { typed ->
        if (typed != "true") return@evaluateJavascript web.reload()
        pull.isRefreshing = false
        Sheet(this)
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
        Alerts.onChecked = { found -> web.evaluateJavascript("window.__bazaarShellTell && __bazaarShellTell('checks', ${JSONObject.quote("Checked at $found")})", null) }
        Logbook.add(this, "you are on the site, on ${Logbook.page(web.url.orEmpty())}")
        trackMessenger(web.url)
        showNoteBar() // it may have changed in the settings
    }

    override fun onStart() {
        super.onStart()
        Alerts.visiting(this)
    }

    override fun onStop() {
        super.onStop()
        if (isChangingConfigurations) return
        Logbook.add(this, "you left the site, on ${Logbook.page(web.url.orEmpty())}")
        Alerts.afterVisit(this)
    }

    override fun onPause() {
        resumed = false
        Alerts.onChecked = null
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

    /** Your phone's own text size counts, and what you picked for the theme comes on top. */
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
            .put("hidden", hiddenByPlace())
            .put("notes", marks())
            .put("paint", theme.paint())
            .put("people", prefs.showPeople)
            .put("gone", prefs.hideGone)
            .put("old", prefs.hideOld)
            .put("flagged", prefs.hideFlagged)
            .put("banner", prefs.hideBanner)
            .put("featured", prefs.hideFeatured)
            .put("categories", prefs.hideCategories)
            .put("subtitles", prefs.hideSubtitles)
            .put("buttons", prefs.hideButtons)
            .put("ad", prefs.hideAd)
            .put("noPhoto", prefs.noPhoto)
            .put("tells", JSONObject().also { all -> Prefs.TELLS.forEach { all.put(it, prefs.tells(it)) } })
            .put("replies", prefs.showReplies)
            .put("reconnect", prefs.reconnect)
            .put("mentions", prefs.linkMentions)
            .put("partialCopy", prefs.partialCopy)
            .put("clearButton", prefs.clearButton)
            .put("readNow", prefs.readNow)
            .put("quietVotes", prefs.quietVotes)
            .put("postLinks", prefs.postLinks)
            .put("tallBox", prefs.tallBox)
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
            "theme.js".takeIf { theme.recolor }, "tell.js", "shell.js", "reconnect.js", "read.js", "browse.js", "people.js", "trollbox.js", "drafts.js", "listing.js",
            "photos.js", "access.js",
            theme.season?.let { "art-$it.js" }?.takeIf { it in assets.list("").orEmpty() }, "season.js".takeIf { theme.busy },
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

    /** Puts it into the message box. Sending is up to you. */
    private fun insertReply(text: String) =
        web.evaluateJavascript("window.__bazaarShellReply && __bazaarShellReply(${JSONObject.quote(text)})", null)

    /** @param state of the messenger page: 0 when nothing is unread, 1 when something is, 2 when all of it is from people whose messages you hide */
    private fun chatsShown(state: String) {
        chats = SystemClock.elapsedRealtime() to (state == "1")
        Alerts.messengerShows(this, unread = state != "0", quiet = state == "2")
    }

    /** @param post the numbers of the topic and the post, like 12/29. Anything else is dropped, so a page can't choose what gets copied. */
    private fun copyPostLink(post: String) {
        val (topic, id) = Regex("(\\d{1,9})/(\\d{1,9})").matchEntire(post)?.destructured ?: return
        val link = "${Alerts.SITE}/forum/topic/$topic/post/$id/#post_$id"
        getSystemService(ClipboardManager::class.java).setPrimaryClip(ClipData.newPlainText("Link to post #$id", link))
        if (Build.VERSION.SDK_INT < 33) toast("Link to post #$id copied") // newer phones say so themselves
    }

    /** 'open' means that the site's page looked different than expected, so nothing was pressed. Then you see that page yourself. */
    private fun cleared(result: String) {
        if (result == "open") {
            toast("The app could not clear them. Use the button on this page.")
            web.loadUrl("${Alerts.SITE}/notifications/")
            return
        }
        Alerts.clearNotifications(this)
        toast(if (result == "done") "Notifications cleared" else "Nothing to clear")
    }

    /**
     * A file the page made itself, like the messenger backup, which Android's download manager can't get. The name comes from the
     * page, so it only keeps harmless characters. You pick the place, and nothing is written before that.
     */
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
        val choices = mutableListOf(
            Sheet.Item(
                if (followed) "Unfollow" else "Follow", if (followed) "No more alerts about what they post." else "Alerts you when they post a new listing$forumToo.", R.drawable.ic_star
            ) to { setFollowed(name, !followed) },
            Sheet.Item("Private note", prefs.noteOn(name)?.text.orEmpty().take(120).ifEmpty { "Only you can read it. Shows on their profile, listings and chat." }, R.drawable.ic_page) to { editNote(name) },
        )
        if (prefs.isHidden(name)) {
            choices += Sheet.Item("Change what is hidden", "${Place.summary(prefs.placesHidden(name))}.", R.drawable.ic_eye) to { askToHide(name) }
            choices += Sheet.Item("Stop hiding", "Show them again everywhere.", R.drawable.ic_undo) to { stopHiding(name) }
        } else {
            choices += Sheet.Item("Hide", "Everywhere, or only in places you pick. They are not told, and they can still see and message you.", R.drawable.ic_eye) to { askToHide(name) }
        }
        Sheet(this).rows(choices.map { it.first }) { choices[it].second() }
            .setTitle(name)
            .setNegativeButton("Cancel", null)
            .show()
    }

    private fun askToHide(name: String) = Hiding.ask(this, prefs, name, ::peopleChanged)

    private fun stopHiding(name: String) = Hiding.set(this, prefs, name, emptySet(), ::peopleChanged)

    /** Profiles and listings show the note in the page. In a chat it goes above the messages. */
    private fun showNoteBar() {
        val name = tabs.current.person
        val inPage = prefs.showPeople && !web.url.orEmpty().startsWith("${Alerts.SITE}/messenger")
        val note = if (prefs.showNotes && !inPage) prefs.noteOn(name) else null
        noteBar.text = note?.let { "Your note on $name: ${it.text}" }
        noteBar.visibility = if (note == null) View.GONE else View.VISIBLE
    }

    private fun editNote(name: String) = Notes.edit(this, prefs, name, ::peopleChanged)

    /** Says what will happen now, because alerts may be off or part of this person hidden. */
    private fun setFollowed(name: String, follow: Boolean) {
        prefs.setFollowed(name, follow)
        peopleChanged()
        toast(
            when {
                !follow -> "You no longer follow $name"
                !prefs.alertsOn -> "Following $name. Turn on alerts in the app settings to hear from them."
                prefs.followForum -> "Following $name. You get an alert when they post a new listing or write on the forum."
                else -> "Following $name. You get an alert when they post a new listing."
            } + if (follow && prefs.isHidden(name)) " What you hide of them stays hidden, without alerts." else ""
        )
    }

    /** After anything about a person changed. */
    private fun peopleChanged() {
        refreshPeople(tabs.current)
        showNoteBar()
    }

    /** The names for each place, in the form browse.js takes. */
    private fun hiddenByPlace() = JSONObject(Place.entries.associate { it.key to JSONArray(prefs.hiddenIn(it)) })

    /** Brings an open page up to date with who you hide, follow or wrote about, without loading it again. */
    private fun refreshPeople(tab: Tab) {
        val web = tab.web ?: return
        web.evaluateJavascript("window.__bazaarShellHide && __bazaarShellHide(${hiddenByPlace()})", null)
        installScripts(tab, web)
        send(tab, JSONObject().put("marks", marks()))
        if (tab.person.isNotEmpty()) tell(tab, tab.person)
    }

    /** What the page may show about someone, for the box on their profile. */
    private fun tell(tab: Tab, name: String) {
        val note = if (prefs.showNotes) prefs.noteOn(name) else null
        send(
            tab,
            JSONObject().put("name", name).put("followed", prefs.isFollowed(name)).put("hidden", prefs.isHidden(name)).put("hiding", "You're hiding $name${Place.tail(prefs.placesHidden(name))}").put("notes", prefs.showNotes)
                .put("note", note?.text).put("kind", note?.kind?.key).put("changed", note?.let(Notes::date)),
        )
    }

    /** Over the private line, so the site's code never sees what a note says. */
    private fun send(tab: Tab, message: JSONObject) {
        // The page may be gone by now.
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) runCatching { tab.line?.postMessage(message.toString()) }
    }

    /** Behind the parrot. */
    private fun showMenu() {
        // These three are buttons on the profile itself, unless you turned that off.
        val person = if (prefs.showPeople) null else web.url?.let { PROFILE.find(it) }?.groupValues?.get(1)
        val actions = listOfNotNull<Pair<Sheet.Item, () -> Unit>>(
            Sheet.Item(getString(R.string.settings), "Alerts, people, listings, backup", R.drawable.ic_gear) to { startActivity(Intent(this, SettingsActivity::class.java)) },
            Sheet.Item("Themes", prefs.theme.name, R.drawable.ic_drop) to {
                startActivity(Intent(this, SettingsActivity::class.java).putExtra(SettingsActivity.PAGE, SettingsPage.THEMES.name))
            },
            person?.let { Sheet.Item(if (prefs.isFollowed(it)) "Unfollow $it" else "Follow $it", icon = R.drawable.ic_star) to { setFollowed(it, !prefs.isFollowed(it)) } },
            person?.let { Sheet.Item(if (prefs.isHidden(it)) "Change what is hidden of $it" else "Hide $it", icon = R.drawable.ic_eye) to { askToHide(it) } },
            person?.let { Sheet.Item(if (prefs.noteOn(it) == null) "Write a private note on $it" else "Change your note on $it", icon = R.drawable.ic_page) to { editNote(it) } },
            Sheet.Item("Forum", "The forum of the site", R.drawable.ic_page) to { openLink("${Alerts.SITE}/forum/") },
            Sheet.Item("Trollbox", "Over the whole screen", R.drawable.ic_chat) to ::openTrollbox,
            Sheet.Item(getString(R.string.forum_search), "Every topic and post", R.drawable.ic_search) to { startActivity(Intent(this, ForumSearchActivity::class.java)) },
            Sheet.Item("Clear notifications", "Marks all of them as read", R.drawable.ic_bell) to { web.evaluateJavascript("window.__bazaarShellClear && __bazaarShellClear()", null) },
            Sheet.Item("Reload page", icon = R.drawable.ic_reload) to { web.reload() },
            Sheet.Item("Share link", icon = R.drawable.ic_share) to {
                val share = Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, web.url)
                startActivity(Intent.createChooser(share, null))
            },
            Sheet.Item(Updates.waiting(this, prefs)?.let { "Update to version $it" } ?: "Check for updates", "You have ${Updates.mine(this)}", R.drawable.ic_download) to {
                startActivity(Intent(this, UpdateActivity::class.java))
            },
        )
        Sheet(this).rows(actions.map { it.first }) { actions[it].second() }.showInCorner()
    }

    /** Over the whole screen, from any page that has it. */
    private fun openTrollbox() = web.evaluateJavascript("!!window.__bazaarShellTrollbox && __bazaarShellTrollbox(true)") {
        if (it != "true") toast("There is no trollbox here, or it is not connected. Try it from the homepage.")
    }

    /** The shortcut you get by holding the app's icon. */
    private fun openSettingsIfAsked(intent: Intent) {
        if (intent.action == "app.bazaarshell.SETTINGS") startActivity(Intent(this, SettingsActivity::class.java))
    }

    /** Another app can send any address. Only pages of the site open here. */
    private fun ownLink(intent: Intent): String? =
        intent.data?.takeIf { intent.action == Intent.ACTION_VIEW && isOwn(it) }?.toString()

    /** The one test for "is this XmrBazaar". The login cookie, our code and our picture all depend on it, so keep it strict. */
    private fun isOwn(uri: Uri) = uri.scheme == "https" && uri.host == "xmrbazaar.com"

    /** Other sites open in your browser and payment links in your wallet, where you can see what they are. */
    private fun openElsewhere(uri: Uri) {
        try {
            startActivity(Intent(Intent.ACTION_VIEW, uri).addCategory(Intent.CATEGORY_BROWSABLE))
        } catch (e: ActivityNotFoundException) {
            toast("No app can open ${uri.scheme} links")
        }
    }

    /** The login goes along only to the site itself. */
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

    // What happens with links, and what the app has to know about loading.
    private inner class Client(private val tab: Tab) : WebViewClient() {
        /** Your own background has an address on the site, which is answered here and never asked for there. */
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

        /** Everything known about the last page is wrong for the next one. */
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

        /** There is something to see, so the page before it can go. */
        private fun visible() {
            tabs.arrived(tab)
            if (!tabs.isEmpty && tab === tabs.current) uncover()
        }

        /** Android ended the part that draws pages, usually for memory. Without this the whole app would crash. */
        override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
            recreate()
            return true
        }
    }

    // The site's file buttons.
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
        /** What the site allows as a username. Anything else a page sends is dropped. */
        private val NAME = Regex("[A-Za-z0-9_]{1,40}")
        private val PROFILE = Regex("^https://xmrbazaar\\.com/user/([A-Za-z0-9_]{1,40})/?(?:[?#].*)?$")
        /** Links that could start something inside this or another app, instead of opening a page. */
        private val BLOCKED = setOf("intent", "file", "content", "javascript", "data", "blob")
    }
}
