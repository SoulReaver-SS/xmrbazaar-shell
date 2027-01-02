package app.bazaarshell

import android.annotation.SuppressLint
import android.app.ActivityManager
import android.app.DownloadManager
import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.ClipboardManager
import android.content.ComponentCallbacks2
import android.content.DialogInterface
import android.content.Intent
import android.graphics.Bitmap
import android.net.ConnectivityManager
import android.net.Network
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
import android.widget.Button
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
import java.time.LocalTime
import kotlin.math.roundToInt

/**
 * The site itself, with the app's code added to every page. Start reading here: pageScripts() is everything that goes into
 * a page, heard() is everything a page can ask for, and Client decides which links open where. DESIGN.md has the big picture.
 */
class MainActivity : AppCompatActivity() {
    private lateinit var root: LinearLayout
    private lateinit var noteBar: TextView
    private lateinit var modeBar: TextView
    private lateinit var pull: PullLayout
    private lateinit var pages: FrameLayout
    private lateinit var tabs: Tabs
    private lateinit var prefs: Prefs
    private val web: WebView get() = tabs.current.web!!
    private var resumed = false
    private val music by lazy { Music(applicationContext) }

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
        tabs = Tabs(pages, keep, ::createWeb, { CookieManager.getInstance().getCookie(Alerts.SITE).orEmpty() }, ::onShown) {
            inPage("window.__bazaarShellTell && __bazaarShellTell('back', 'This page was still there, nothing was loaded.')", it)
        }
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
        // Without our code no page has the button for the menu.
        modeBar = TextView(this).apply {
            val pad = (12 * resources.displayMetrics.density).toInt()
            setPadding(pad, pad, pad, pad)
            textSize = 14f
            text = "JavaScript-free mode is on. Tap here for the menu and the settings."
            visibility = View.GONE
            setOnClickListener { showMenu() }
        }
        root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            addView(modeBar, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT))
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
        tab.way = Tab.Way.NONE
        setBackgroundColor(prefs.theme.bg)
        installScripts(tab, this)
    }

    /** Something from the app's own code in a page. The page itself has no way to send these. */
    private fun heard(tab: Tab, data: String, line: JavaScriptReplyProxy) {
        tab.line = line
        val name = data.substringAfter(':').takeIf { it.matches(NAME) }.orEmpty()
        when (data.substringBefore(':')) {
            "menu" -> showMenu()
            "safety" -> data.removePrefix("safety:").let { if (it.startsWith("ERROR ")) Logbook.wrong(this, Faults.words(it.removePrefix("ERROR "))) else Logbook.add(this, "page: ${Faults.words(it)}") }
            "problem" -> pageProblem(tab, data.removePrefix("problem:"))
            "missing" -> Logbook.wrong(this, "on a page (${Logbook.page(tab.web?.url.orEmpty())}): a part of the site's page is not there, ${data.removePrefix("missing:").filter { it.isLetterOrDigit() || it in ".#-_ " }.take(300)}")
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
            "dot" -> lifecycleScope.launch { if (Alerts.onlyHidden(applicationContext)) inPage("window.__bazaarShellDot && __bazaarShellDot(false)", tab) }
            "copy" -> copyPostLink(data.removePrefix("copy:"))
            "section" -> followSection(data.removePrefix("section:"))
            "topic" -> data.removePrefix("topic:").substringBefore(',').toIntOrNull()?.let { id ->
                data.substringAfter(',', "").toIntOrNull()?.let { prefs.readPosts(id, it) }
                val before = prefs.forumNew.size + prefs.forumOpened.size
                prefs.openedTopic(id)
                if (prefs.forumNew.size + prefs.forumOpened.size != before) forumChanged()
            }
            "forumclear" -> data.removePrefix("forumclear:").toIntOrNull()?.let { highest ->
                prefs.forumNew = emptyList()
                prefs.forumFrom = highest
                forumChanged()
            }
            "threads" -> {
                prefs.forumNew = ForumNew.fromPage(data.removePrefix("threads:"), System.currentTimeMillis()) + prefs.forumNew
                forumChanged()
            }
            "said" -> lifecycleScope.launch { Trollbox.heard(applicationContext, data.removePrefix("said:"))?.let { send(tab, JSONObject().put("said", it)) } }
            "music" -> {
                prefs.musicOff = data.endsWith("0")
                music.play(prefs, resumed)
            }
        }
        if (name.isNotEmpty()) when (data.substringBefore(':')) {
            "who" -> tell(tab, name)
            "person" -> askAbout(name)
            "follow" -> askWhatToFollow(name)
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
        if (tab.leftAt > 0) forumChanged()
        // You came back to a page from before you read your messages, or before a new one came.
        val (at, unread) = chats ?: return
        if (tab.leftAt in 1 until at) inPage("window.__bazaarShellDot && __bazaarShellDot($unread)", tab)
    }

    /** What is on top closes first: the full trollbox, then this page, then the app goes to the background instead of closing. */
    private fun goBack() {
        val tab = tabs.current
        when {
            tab.full -> inPage("window.__bazaarShellTrollbox && __bazaarShellTrollbox(false)")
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

    /** Chats scroll by themselves, and pulling down there would throw away an unsent message. Without our code nobody knows about either. */
    private fun canPull() = prefs.pullRefresh && !prefs.jsFree && !tabs.isEmpty && tabs.current.run { pulls && !full } && web.scrollY == 0 &&
        !web.url.orEmpty().startsWith("${Alerts.SITE}/messenger")

    /** Never at the cost of something you typed. */
    private fun refresh() = inPage("!!window.__bazaarShellTyped && __bazaarShellTyped()") { typed ->
        if (typed != "true") return@inPage web.reload()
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
        val turned = prefs.tookTurns(worn)
        val theme = if (turned) prefs.themeOf(worn) else prefs.theme
        if (tabs.current.installed != null && tabs.current.installed != pageScripts(theme = theme) || textZoom(theme) != web.settings.textZoom) {
            colorScreen()
            tabs.dropKept()
            installScripts(tabs.current, web)
            // The old look goes away at once, not only when the page has loaded again.
            pages.foreground = prefs.theme.bg.toDrawable()
            pull.isRefreshing = true
            web.reload()
        } else if (turned) turn()
        root.postDelayed(hourly, untilNextHour())
        resumed = true
        Alerts.onTell = { kind, text ->
            runOnUiThread { inPage("window.__bazaarShellTell && __bazaarShellTell('$kind', ${JSONObject.quote(text)})") }
        }
        Alerts.onChecked = { found ->
            prefs.tell("checks", "Checked at $found")
            forumChanged()
        }
        music.play(prefs, true)
        Logbook.add(this, "you are on the site, on ${Logbook.page(web.url.orEmpty())}")
        trackMessenger(web.url)
        showNoteBar() // it may have changed in the settings
        modeBar.visibility = if (prefs.jsFree) View.VISIBLE else View.GONE
    }

    override fun onStart() {
        super.onStart()
        Alerts.visiting(this)
        getSystemService(ConnectivityManager::class.java).registerDefaultNetworkCallback(online)
    }

    /** A page that didn't load for want of internet loads by itself once that is back. */
    private val online = object : ConnectivityManager.NetworkCallback() {
        override fun onAvailable(network: Network) {
            runOnUiThread { if (!tabs.isEmpty && tabs.current.failure?.offline == true) retry(tabs.current) }
        }
    }

    /** Asks for the page itself. A form is never sent a second time. */
    private fun retry(tab: Tab) {
        val failure = tab.failure ?: return
        tab.failure = null
        tab.web?.loadUrl(failure.url)
    }

    override fun onStop() {
        super.onStop()
        getSystemService(ConnectivityManager::class.java).unregisterNetworkCallback(online)
        if (isChangingConfigurations) return
        Logbook.add(this, "you left the site, on ${Logbook.page(web.url.orEmpty())}")
        Alerts.afterVisit(this)
    }

    override fun onPause() {
        root.removeCallbacks(hourly)
        resumed = false
        Alerts.onChecked = null
        Alerts.onTell = null
        music.play(prefs, false)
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
        music.stop()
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

    /** The theme this screen has on. */
    private var worn = ""

    /** Dusk or dawn, for a theme that changes then. The open page stays as it is, and the next one comes in the other theme. */
    private fun turn() {
        tabs.dropKept()
        pickMode()
        installScripts(tabs.current, web)
    }

    private val hourly: Runnable = object : Runnable {
        override fun run() {
            if (prefs.tookTurns(worn)) turn()
            root.postDelayed(this, untilNextHour())
        }
    }

    private fun untilNextHour() = LocalTime.now().let { now -> 3_600_000L - (now.minute * 60 + now.second) * 1000L }

    /** The site picks its light or dark stylesheet, and matching icons, from this cookie. */
    private fun pickMode() =
        CookieManager.getInstance().setCookie(Alerts.SITE, "dark_mode=${if (prefs.theme.isDark) "dark" else "light"}; path=/; max-age=31536000; secure")

    /** Everything around the page follows the theme too. */
    private fun colorScreen() {
        val theme = prefs.theme
        worn = theme.id
        root.setBackgroundColor(theme.bg)
        noteBar.setBackgroundColor(theme.surface)
        noteBar.setTextColor(theme.text)
        modeBar.setBackgroundColor(theme.surface)
        modeBar.setTextColor(theme.text)
        pull.setColorSchemeColors(theme.accent)
        pull.setProgressBackgroundColorSchemeColor(theme.surface)
        StatusWidget.update(this)
        WindowCompat.getInsetsController(window, root).apply {
            isAppearanceLightStatusBars = !theme.isDark
            isAppearanceLightNavigationBars = !theme.isDark
        }
        pickMode()
    }

    /** Your phone's own text size counts, and what you picked for the theme comes on top. */
    private fun textZoom(theme: ShellTheme = prefs.theme) = (100 * resources.configuration.fontScale * theme.textSize / 100).roundToInt()

    /**
     * Runs something of ours on a page, the open one if none is named. Every call into a page of the site goes through here, so that
     * JavaScript-free mode really leaves the pages alone. The answer is null then. Only ErrorPage has its own way: it writes on Android's page.
     */
    private fun inPage(code: String, tab: Tab = tabs.current, done: (String?) -> Unit = {}) {
        val page = tab.web
        val line = tab.line
        when {
            prefs.jsFree -> done(null)
            page == null -> Unit
            tab.way != Tab.Way.WALL -> page.evaluateJavascript(code) { done(it) }
            // Nothing of ours is there: Android's error page, or a page that only begins.
            line == null || tab.failure != null -> done(null)
            else -> Wall.run(page, line, code, done)
        }
    }

    /**
     * The line our code talks to the app over, in the world our code runs in. Not there in JavaScript-free mode, where the site's own code
     * would be the only one to find it.
     */
    private fun connect(tab: Tab, web: WebView) {
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) return
        val way = if (prefs.jsFree) Tab.Way.NONE else if (Wall.isUp(prefs)) Tab.Way.WALL else Tab.Way.AMONG
        if (tab.way == way) return
        when (tab.way) {
            Tab.Way.AMONG -> WebViewCompat.removeWebMessageListener(web, LINE)
            Tab.Way.WALL -> WebViewCompat.removeWebMessageListener(web, Wall.world(web), LINE)
            Tab.Way.NONE -> Unit
        }
        tab.line = null
        tab.expects = false
        val listener = WebViewCompat.WebMessageListener { _, message, _, isMainFrame, line -> if (isMainFrame) heard(tab, message.data.orEmpty(), line) }
        when (way) {
            Tab.Way.AMONG -> WebViewCompat.addWebMessageListener(web, LINE, setOf(Alerts.SITE), listener)
            Tab.Way.WALL -> WebViewCompat.addWebMessageListener(web, LINE, setOf(Alerts.SITE), Wall.world(web), listener)
            Tab.Way.NONE -> Unit
        }
        tab.way = way
    }

    /** Puts the app's code into a page, or in JavaScript-free mode takes it out. Takes effect from its next load. */
    private fun installScripts(tab: Tab, web: WebView) {
        web.settings.textZoom = textZoom()
        web.setBackgroundColor(prefs.theme.bg)
        connect(tab, web)
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) return
        tab.scripts.forEach { it.remove() }
        val site = setOf(Alerts.SITE)
        tab.scripts = when {
            prefs.jsFree -> emptyList()
            tab.way == Tab.Way.WALL -> {
                val start = WebViewCompat.INJECTION_EVENT_DOCUMENT_START
                listOf(
                    WebViewCompat.addJavaScriptOnEvent(web, pageScripts(live = true), start, site, Wall.world(web)),
                    WebViewCompat.addDocumentStartJavaScript(web, siteScript(), site),
                )
            }
            else -> listOf(WebViewCompat.addDocumentStartJavaScript(web, pageScripts(live = true), site))
        }
        tab.installed = pageScripts()
    }

    /** A page is there, and not a word came from behind the wall. Our code must not go missing over this, least of all the way to the settings, so it goes on without the wall. */
    private fun withoutWall(tab: Tab, web: WebView) {
        Wall.failed = true
        Logbook.wrong(this, "nothing of ours ran behind the wall, so until the app starts again it runs among the scripts of the site")
        tabs.dropKept()
        installScripts(tab, web)
        web.reload()
    }

    /** An error in our own code on a page, see problems.js. */
    private fun pageProblem(tab: Tab, said: String) {
        val problem = runCatching { JSONObject(said) }.getOrNull() ?: return
        Logbook.wrong(
            this, "${Faults.words(problem.optString("what"))} on a page of the site (${Logbook.page(tab.web?.url.orEmpty())}): ${Faults.clean(problem.optString("name"))}: " +
                Faults.words(problem.optString("text")) + problem.optInt("line").let { if (it > 0) ", " + Faults.place(starts(if (problem.optBoolean("site")) siteFiles() else ourFiles()), it, problem.optInt("column")) else "" }
        )
    }

    /** Our files for a page in one text, by which ones those are. Reading them takes much longer than the rest, and they only change with your settings. */
    private val codes = object : LinkedHashMap<List<String>, String>() {
        override fun removeEldestEntry(eldest: MutableMap.MutableEntry<List<String>, String>) = size > 2 // with the wall there are two scripts
    }

    private fun code(files: List<String>) = codes.getOrPut(files) { files.joinToString("\n") { ShellTheme.asset(this, it) } }

    /** Where each of these files begins in the script that goes into a page, for the log. */
    private fun starts(files: List<String>): List<Pair<String, Int>> = files.zip(files.runningFold(2) { line, file -> line + ShellTheme.asset(this, file).count { it == '\n' } + 1 })

    /**
     * One closure around all of the app's code. The channel to the app and everything it knows, like who
     * you hide or wrote a note about, exist only in there and are gone from the page before its own code runs.
     * @param live the script itself, with what is new on the forum. Without it only what it is made from, to compare: that changes with your settings, which is when a page loads again.
     */
    private fun pageScripts(live: Boolean = false, theme: ShellTheme = prefs.theme): String {
        if (prefs.jsFree) return ""
        val values = JSONObject()
            .put("hidden", hiddenByPlace())
            .put("notes", marks())
            .put("paint", theme.paint())
            .put("people", prefs.showPeople)
            .put("gone", prefs.hideGone)
            .put("old", prefs.hideOld)
            .put("listingWords", JSONArray(prefs.listingWords))
            .put("chat", JSONObject().put("repeats", prefs.hideRepeats).put("words", JSONArray(prefs.trollboxWords)).put("save", prefs.keepChat)
                .put("watch", JSONArray(if (prefs.alertsOn) prefs.searchesFor(Prefs.Where.TROLLBOX) else emptyList<String>()))
                .put("follows", prefs.alertsOn && prefs.followedFor(Prefs.Follow.TROLLBOX).isNotEmpty()))
            .put("bare", prefs.hideNoPhoto)
            .put("flagged", prefs.hideFlagged)
            .put("newListing", prefs.hideNewListing)
            .put("stats", prefs.hideStats)
            .put("banner", prefs.hideBanner)
            .put("featured", prefs.hideFeatured)
            .put("categories", prefs.hideCategories)
            .put("subtitles", prefs.hideSubtitles)
            .put("buttons", prefs.hideButtons)
            .put("ad", prefs.hideAd)
            .put("browse", prefs.hideBrowse)
            .put("headings", prefs.headingLinks)
            .put("map", prefs.mapFix)
            .put("bbButtons", prefs.bbButtons)
            .put("report", JSONObject().put("cards", prefs.reportCards).put("page", prefs.reportPage).put("wait", prefs.reportWait).put("black", prefs.reportBlack))
            .put("quietSocket", prefs.quietSocket)
            .put("forum", JSONObject().put("icon", prefs.forumIcon).put("link", prefs.forumLink).put("dots", prefs.forumDots).put("follow", prefs.forumFollow).also { if (live) forumState(it) })
            .put("noPhoto", prefs.noPhoto)
            .put("tells", JSONObject().also { all -> Prefs.TELLS.forEach { all.put(it, prefs.tells(it)) } })
            .put("replies", prefs.showReplies)
            .put("reconnect", prefs.reconnect)
            .put("mentions", prefs.linkMentions)
            .put("links", prefs.linkAddresses)
            .put("partialCopy", prefs.partialCopy)
            .put("clearButton", prefs.clearButton)
            .put("readNow", prefs.readNow)
            .put("newSellers", prefs.newSellers)
            .put("topOnly", prefs.topOnly)
            .put("lookAlikes", prefs.lookAlikes)
            .put("chatWarnings", prefs.chatWarnings)
            .put("reviewCheck", prefs.reviewCheck)
            .put("scamReport", prefs.scamReport)
            .put("fitPhotos", prefs.fitPhotos)
            .also { if (live) it.put("friends", JSONArray(prefs.followed + prefs.notes.keys)) }
            .put("log", prefs.keepLog)
            .put("quietVotes", prefs.quietVotes)
            .put("postLinks", prefs.postLinks)
            .put("tallBox", prefs.tallBox)
            .put("forumSearch", prefs.forumSearch)
            .put("keepPhotos", prefs.keepPhotos)
            .put("drafts", prefs.keepDrafts)
            .put("trollboxFull", prefs.trollboxFull)
            .put("trollboxPlace", prefs.trollboxPlace)
            .put("trollboxClear", prefs.trollboxClear)
            .put("access", prefs.access)
            .put("screenReader", getSystemService(AccessibilityManager::class.java).isTouchExplorationEnabled)
            .put("season", theme.season ?: JSONObject.NULL)
            .put("look", theme.look())
            .put("light", !theme.isDark)
            .put("picture", theme.pictureKeys.firstNotNullOfOrNull { OwnFiles.address(this, it) })
            .put("font", theme.chosen(Choice.FONT))
            .put("music", JSONObject().put("on", !prefs.musicOff).takeIf { theme.musicKeys.any { OwnFiles.file(this, it) != null } })
        val rest = "$values, ${theme.values() ?: "null"}"
        if (!live) return "${ourFiles(theme)}, ${siteFiles(theme)}, $rest"
        // The first word tells the app which page it talks to. With the wall it has no other way to reach one.
        return "(function (app, prefs, theme) { delete window.bazaarShell; ${if (Wall.isUp(prefs)) "app.postMessage('here');" else ""}\n${code(ourFiles(theme))}\n})(window.bazaarShell, $rest);\n//# sourceURL=bazaar-shell.js"
    }

    private fun ourFiles(theme: ShellTheme = prefs.theme) = if (Wall.isUp(prefs)) files(theme) - Wall.AMONG else files(theme)

    /** The ones that run among the site's scripts although our other code is behind the wall. */
    private fun siteFiles(theme: ShellTheme = prefs.theme) = if (Wall.isUp(prefs)) listOf("among.js") + files(theme).filter { it in Wall.AMONG } else emptyList()

    /** Those in one script. The site's code could look into this one, so it gets no line to the app and knows nothing but its own four switches. */
    private fun siteScript(): String {
        val values = JSONObject().put("reconnect", prefs.reconnect).put("quietSocket", prefs.quietSocket).put("readNow", prefs.readNow).put("map", prefs.mapFix)
        return "(function (app, prefs, theme) {\n${code(siteFiles())}\n})(null, $values, null);\n//# sourceURL=bazaar-shell-site.js"
    }

    /**
     * Only what your settings need, by the same rules as parts.js in the extension. Each file also looks at its own settings, so one
     * too many does no harm, and one too few would take a feature away.
     */
    private fun files(theme: ShellTheme): List<String> {
        return listOfNotNull(
            "problems.js".takeIf { prefs.keepLog },
            "words.js",
            "map.js".takeIf { prefs.mapFix },
            "theme.js".takeIf { theme.recolor },
            "font.js".takeIf { theme.chosen(Choice.FONT) != "site" },
            "tell.js".takeIf { Prefs.TELLS.any { prefs.tells(it) } },
            "shell.js",
            "save.js",
            "reconnect.js".takeIf { prefs.reconnect },
            "quiet.js".takeIf { prefs.quietSocket && prefs.reconnect },
            "read.js".takeIf { prefs.readNow },
            "layout.js",
            "links.js".takeIf { prefs.linkAddresses },
            "browse.js",
            "forum.js",
            "write.js".takeIf { prefs.bbButtons },
            "report.js".takeIf { prefs.reportCards || prefs.reportPage },
            "people.js",
            "names.js".takeIf { prefs.lookAlikes },
            "safety.js".takeIf { prefs.chatWarnings || prefs.reviewCheck || prefs.scamReport },
            "trollbox.js",
            "repeats.js".takeIf { prefs.hideRepeats || prefs.keepChat || prefs.trollboxWords.isNotEmpty() || prefs.alertsOn && (prefs.searchesFor(Prefs.Where.TROLLBOX).isNotEmpty() || prefs.followedFor(Prefs.Follow.TROLLBOX).isNotEmpty()) },
            "drafts.js".takeIf { prefs.keepDrafts },
            "listing.js".takeIf { prefs.keepPhotos || prefs.fitPhotos },
            "photos.js".takeIf { prefs.noPhoto != "site" },
            "access.js".takeIf { prefs.access },
            "player.js".takeIf { theme.musicKeys.any { OwnFiles.file(this, it) != null } },
            theme.season?.let { "art-$it.js" }?.takeIf { it in assets.list("").orEmpty() },
            "season.js".takeIf { theme.busy },
        )
    }

    /** What forum.js needs to know about what is new. */
    private fun forumState(into: JSONObject = JSONObject()) = into
        .put("sections", JSONArray(prefs.sections))
        .put("news", JSONArray(ForumNew.save(prefs.forumNew)))
        .put("newest", maxOf(prefs.forumFrom, prefs.forumSeen?.newest ?: 0))
        .put("opened", JSONArray(prefs.forumOpened))

    /** Brings the red dots and the Follow buttons up to date, on this page and on the next one you open. */
    private fun forumChanged() {
        if (tabs.isEmpty) return
        inPage("window.__bazaarShellForum && __bazaarShellForum(${forumState()})")
        installScripts(tabs.current, web)
    }

    /** @param data the section, 1 or 0, and the highest topic number on the page, like questions,1,353 */
    private fun followSection(data: String) {
        val (id, on, highest) = Regex("(\\*|[a-z][a-z-]{0,60}),([01]),(\\d{1,9})").matchEntire(data)?.destructured ?: return
        prefs.setSection(id, on == "1")
        if (on == "1") prefs.forumFrom = highest.toInt()
        forumChanged()
        Alerts.applyMode(this)
        val name = if (id == "*") "the whole forum" else prefs.forumNames[id] ?: id.replace('-', ' ').replaceFirstChar { it.uppercase() }
        toast(
            when {
                on == "0" -> "You no longer follow $name"
                !prefs.threadAlerts || !prefs.alertsOn -> "Following $name. New threads get a red dot."
                else -> "Following $name. New threads get a red dot and an alert."
            }
        )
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
        inPage("window.__bazaarShellReply && __bazaarShellReply(${JSONObject.quote(text)})")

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
        val follows = prefs.followsFor(name)
        val choices = mutableListOf(
            if (follows.isEmpty()) Sheet.Item("Follow", "Alerts you when they post a new listing, write on the forum or write in the trollbox. You pick which.", R.drawable.ic_star) to { askWhatToFollow(name) }
            else Sheet.Item("Unfollow", "No more alerts about what they post.", R.drawable.ic_star) to { setFollows(name, emptySet()) },
            Sheet.Item("Private note", prefs.noteOn(name)?.text.orEmpty().take(120).ifEmpty { "Only you can read it. Shows on their profile, listings and chat." }, R.drawable.ic_page) to { editNote(name) },
        )
        if (follows.isNotEmpty()) choices.add(1, Sheet.Item("Change what you follow", Prefs.Follow.entries.filter { it in follows }.joinToString { it.inText }.replaceFirstChar { it.uppercase() } + ".", R.drawable.ic_bell) to { askWhatToFollow(name) })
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

    private fun askWhatToFollow(name: String) {
        val all = Prefs.Follow.entries
        val before = prefs.followsFor(name)
        val picked = before.ifEmpty { Prefs.Follow.FIRST }.toMutableSet()
        var main: Button? = null
        val space = (18 * resources.displayMetrics.density).toInt()
        val boxes = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(space, 0, space, 0)
            all.forEach { one ->
                addView(Hiding.box(this@MainActivity, prefs.theme, one.title, one.detail).apply {
                    isChecked = one in picked
                    setOnCheckedChangeListener { _, on ->
                        if (on) picked += one else picked -= one
                        main?.isEnabled = picked.isNotEmpty()
                    }
                })
            }
        }
        val sheet = Sheet(this).setTitle(if (before.isEmpty()) "Follow $name?" else "Following $name")
            .setMessage("Tick what you want to hear about. They are not told.")
            .setView(boxes)
            .setPositiveButton(if (before.isEmpty()) "Follow" else "Save") { _, _ -> setFollows(name, picked) }
            .setNegativeButton("Cancel", null)
        if (before.isNotEmpty()) sheet.setNeutralButton("Unfollow") { _, _ -> setFollows(name, emptySet()) }
        main = sheet.show().getButton(DialogInterface.BUTTON_POSITIVE)
    }

    /** Says what will happen now, because alerts may be off or part of this person hidden. @param what none stops following them */
    private fun setFollows(name: String, what: Set<Prefs.Follow>) {
        prefs.setFollows(name, what)
        peopleChanged()
        Alerts.applyMode(this)
        toast(
            when {
                what.isEmpty() -> "You no longer follow $name"
                !prefs.alertsOn -> "Following $name. Turn on alerts in the app settings to hear from them."
                else -> "Following $name. You get an alert when they ${Prefs.Follow.does(what)}."
            } + if (what.isNotEmpty() && prefs.isHidden(name)) " What you hide of them stays hidden, without alerts." else ""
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
        inPage("window.__bazaarShellHide && __bazaarShellHide(${hiddenByPlace()})", tab)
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

    /** Behind the coin. */
    private fun showMenu() {
        // These three are buttons on the profile itself, unless you turned that off or no code of ours is there.
        val person = if (prefs.showPeople && !prefs.jsFree) null else web.url?.let { PROFILE.find(it) }?.groupValues?.get(1)
        val actions = listOfNotNull<Pair<Sheet.Item, () -> Unit>>(
            Sheet.Item(getString(R.string.settings), "Alerts, people, listings, backup", R.drawable.ic_gear) to { SettingsActivity.open(this) },
            Sheet.Item("Themes", prefs.theme.name, R.drawable.ic_drop) to {
                SettingsActivity.open(this, "themes")
            },
            person?.let { Sheet.Item(if (prefs.isFollowed(it)) "Unfollow $it" else "Follow $it", icon = R.drawable.ic_star) to { if (prefs.isFollowed(it)) setFollows(it, emptySet()) else askWhatToFollow(it) } },
            person?.let { Sheet.Item(if (prefs.isHidden(it)) "Change what is hidden of $it" else "Hide $it", icon = R.drawable.ic_eye) to { askToHide(it) } },
            person?.let { Sheet.Item(if (prefs.noteOn(it) == null) "Write a private note on $it" else "Change your note on $it", icon = R.drawable.ic_page) to { editNote(it) } },
            Sheet.Item("Forum", "The forum of the site", R.drawable.ic_page) to { openLink("${Alerts.SITE}/forum/") },
            if (prefs.jsFree) null else Sheet.Item("Trollbox", "Over the whole screen", R.drawable.ic_chat) to ::openTrollbox,
            Sheet.Item(getString(R.string.forum_search), "Every topic and post", R.drawable.ic_search) to { startActivity(Intent(this, ForumSearchActivity::class.java)) },
            if (prefs.jsFree) null else Sheet.Item("Clear notifications", "Marks all of them as read", R.drawable.ic_bell) to { inPage("window.__bazaarShellClear && __bazaarShellClear()") },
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
    private fun openTrollbox() = inPage("!!window.__bazaarShellTrollbox && __bazaarShellTrollbox(true)") {
        if (it != "true") toast("There is no trollbox here, or it is not connected. Try it from the homepage.")
    }

    /** The shortcut you get by holding the app's icon. */
    private fun openSettingsIfAsked(intent: Intent) {
        if (intent.action == "app.bazaarshell.SETTINGS") SettingsActivity.open(this)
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
            if (isOwn(request.url)) OwnFiles.answer(this@MainActivity, request.url) else null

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
                    if (request.hasGesture()) if (uri.toString() == ErrorPage.RETRY) retry(tab) else showMenu()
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
            tab.failure = null
            tab.expects = tab.way == Tab.Way.WALL && isOwn(Uri.parse(url.orEmpty()))
            if (!tabs.isEmpty && tab === tabs.current) showNoteBar()
        }

        override fun onPageCommitVisible(view: WebView, url: String?) {
            if (tab.failure == null) visible()
        }

        override fun onPageFinished(view: WebView, url: String?) {
            val failure = tab.failure
            if (failure == null) visible() else explain(view, failure)
            if (failure == null && tab.expects && tab.line == null) withoutWall(tab, view)
        }

        /** Writes our page over Android's. That one counts as finished before anything is in it, so this waits for it, two seconds at most. */
        private fun explain(view: WebView, failure: Failure, tries: Int = 40) {
            view.evaluateJavascript(ErrorPage.script(prefs.theme, failure)) { done ->
                if (tab.failure !== failure) return@evaluateJavascript
                if (done == "true" || tries == 0) visible() else view.postDelayed({ if (tab.failure === failure) explain(view, failure, tries - 1) }, 50)
            }
        }

        /** What stands there instead gets written once Android's own error page is there, see onPageFinished. */
        override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
            if (!request.isForMainFrame) return
            val url = request.url.toString()
            val why = error.description?.toString().orEmpty()
            Logbook.wrong(this@MainActivity, "a page didn't load: ${Logbook.page(url)}, ${Faults.words(why)}")
            // Going back to the answer to a form, which Android didn't keep. The page itself is still there to be asked for, and
            // the form must never go out twice.
            if ("ERR_CACHE_MISS" in why && tab.again != url) {
                tab.again = url
                view.post { view.loadUrl(url) }
                return
            }
            tab.failure = Failure(url, why, ErrorPage.isOffline(this@MainActivity), request.method == "POST")
        }

        /** There is something to see, so the page before it can go. */
        private fun visible() {
            tabs.arrived(tab)
            if (prefs.tookTurns(worn)) colorScreen()
            if (!tabs.isEmpty && tab === tabs.current) uncover()
        }

        /** Android ended the part that draws pages, usually for memory. Without this the whole app would crash. */
        override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
            Logbook.wrong(this@MainActivity, "the page ${if (detail.didCrash()) "crashed" else "was closed by Android for its memory"}")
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
        /** What the line to the app is called on a page, until our code has taken it away from there. */
        private const val LINE = "bazaarShell"
        /** What the site allows as a username. Anything else a page sends is dropped. */
        private val NAME = Regex("[A-Za-z0-9_]{1,40}")
        private val PROFILE = Regex("^https://xmrbazaar\\.com/user/([A-Za-z0-9_]{1,40})/?(?:[?#].*)?$")
        /** Links that could start something inside this or another app, instead of opening a page. */
        private val BLOCKED = setOf("intent", "file", "content", "javascript", "data", "blob")
    }
}
