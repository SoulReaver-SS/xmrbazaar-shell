package app.bazaarshell

import android.Manifest
import android.annotation.SuppressLint
import android.appwidget.AppWidgetManager
import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.LinearLayout
import android.widget.Toast
import androidx.activity.addCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.core.graphics.ColorUtils
import androidx.core.net.toUri
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.lifecycleScope
import androidx.lifecycle.repeatOnLifecycle
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * The settings. What you see is a page that the browser extension uses too, in assets/settings: list.js has every setting with its
 * explanation. This class is what only an app can do: it keeps the settings, asks Android for things and changes the icon.
 *
 * The page comes from the app itself, under a made up address that never leaves the phone. It can load nothing else and go
 * nowhere else, so nobody but the app's own files ever reaches [Bridge].
 */
@SuppressLint("SetJavaScriptEnabled")
class SettingsActivity : AppCompatActivity() {
    private lateinit var prefs: Prefs
    private lateinit var web: WebView
    private lateinit var above: View
    private lateinit var below: View
    private var signingUp = false

    /** A backup you picked, until you say yes to it. */
    private var backup: JSONObject? = null
    private var musicFor = ""
    private var pickedFile: ValueCallback<Array<Uri>>? = null

    private val askNotifications = registerForActivityResult(ActivityResultContracts.RequestPermission()) { changed() }

    private val saveBackup = registerForActivityResult(ActivityResultContracts.CreateDocument("application/json")) { uri ->
        if (uri != null) toast(if (Backup.write(this, uri)) "Backup saved. Keep the file private, your notes are in it." else "NOT saved. Please try again.")
    }

    private val saveLog = registerForActivityResult(ActivityResultContracts.CreateDocument("text/plain")) { uri ->
        if (uri != null) toast(if (runCatching { contentResolver.openOutputStream(uri, "wt")!!.use { it.write(Logbook.export(this).toByteArray()) } }.isSuccess) "Log saved" else "NOT saved. Please try again.")
    }

    /** What to write into the file you pick a place for: the saved trollbox chat, or the copy of the forum. */
    private var textOf = ""
    private val saveText = registerForActivityResult(ActivityResultContracts.CreateDocument("text/plain")) { uri ->
        if (uri == null) return@registerForActivityResult
        val what = textOf
        lifecycleScope.launch {
            val saved = withContext(kotlinx.coroutines.Dispatchers.IO) {
                runCatching {
                    check(what.isNotEmpty()) // Android closed this screen while you picked
                    contentResolver.openOutputStream(uri, "wt")!!.bufferedWriter().use { if (what == "forum") ForumIndex.of(applicationContext).export(it) else ChatStore.of(applicationContext).export(it) }
                }.isSuccess
            }
            toast(if (saved) "Saved" else "NOT saved. Please try again.")
        }
    }

    private val openBackup = registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri == null) return@registerForActivityResult
        backup = Backup.read(this, uri) ?: return@registerForActivityResult toast("This is not a backup from this app")
        run("Shell.host.restored(${JSONObject.quote(backup.toString())})") // the page checks it and asks you
    }

    private val openMusic = registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri == null) return@registerForActivityResult
        val theme = musicFor
        lifecycleScope.launch {
            val name = withContext(kotlinx.coroutines.Dispatchers.IO) { OwnFiles.saveMusic(applicationContext, theme, uri) }
            if (name != null) prefs.setMusicName(theme, name)
            toast(if (name != null) "Added. It plays on XmrBazaar." else "That file could not be opened, or it is larger than 60 MB")
            changed()
        }
    }

    private val openFile = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
        pickedFile?.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result.resultCode, result.data))
        pickedFile = null
    }

    private val allowInstall = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) {
        if (packageManager.canRequestPackageInstalls()) builtIn() else notOnAlerts()
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        prefs = Prefs(this)
        web = WebView(this)
        above = View(this)
        below = View(this)
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            addView(above, LinearLayout.LayoutParams(MATCH_PARENT, 0))
            addView(web, LinearLayout.LayoutParams(MATCH_PARENT, 0, 1f))
            addView(below, LinearLayout.LayoutParams(MATCH_PARENT, 0))
        }
        setContentView(root)
        WindowCompat.setDecorFitsSystemWindows(window, false)
        ViewCompat.setOnApplyWindowInsetsListener(root) { view, insets ->
            val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout() or WindowInsetsCompat.Type.ime())
            view.setPadding(bars.left, 0, bars.right, 0)
            above.layoutParams = above.layoutParams.apply { height = bars.top }
            below.layoutParams = below.layoutParams.apply { height = bars.bottom }
            WindowInsetsCompat.CONSUMED
        }
        prefs.theme.let { colors(it.surface, it.bg) }
        web.settings.javaScriptEnabled = true
        web.settings.allowContentAccess = false
        web.settings.allowFileAccess = false
        web.webViewClient = Client()
        web.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(view: WebView, done: ValueCallback<Array<Uri>>, params: FileChooserParams): Boolean {
                pickedFile?.onReceiveValue(null)
                pickedFile = done
                return try {
                    openFile.launch(params.createIntent())
                    true
                } catch (e: ActivityNotFoundException) {
                    pickedFile = null
                    toast("Your phone has no app to pick a file")
                    false
                }
            }
        }
        web.addJavascriptInterface(Bridge(), "bazaarSettings")
        val page = intent.getStringExtra(PAGE).orEmpty().filter { it.isLetter() }
        if (savedInstanceState == null || web.restoreState(savedInstanceState) == null) web.loadUrl(HOME + "settings.html" + if (page.isEmpty()) "" else "#$page")
        onBackPressedDispatcher.addCallback(this) { back() }
        lifecycleScope.launch {
            repeatOnLifecycle(Lifecycle.State.RESUMED) {
                BuiltInIcon.step.collect { step ->
                    if (step is BuiltInIcon.Step.Confirm) {
                        BuiltInIcon.step.value = BuiltInIcon.Step.Working // asked once
                        startActivity(step.question)
                    }
                    changed()
                }
            }
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        web.saveState(outState)
    }

    override fun onDestroy() {
        pickedFile?.onReceiveValue(null)
        web.destroy()
        super.onDestroy()
    }

    /** First whatever is open on the page, then the page before, then out. */
    private fun back() = web.evaluateJavascript("!!(globalThis.Shell && Shell.host && Shell.host.back())") { closed ->
        if (closed != "true") if (web.canGoBack()) web.goBack() else finish()
    }

    private fun run(code: String) = web.evaluateJavascript(code, null)

    /** Something the page shows is different now. */
    private fun changed() = run("globalThis.Shell && Shell.host && Shell.host.changed()")

    private fun toast(text: String) = Toast.makeText(this, text, Toast.LENGTH_LONG).show()

    /** The strips behind Android's own bars belong to this window, not to the page. */
    private fun colors(top: Int, page: Int) {
        above.setBackgroundColor(top)
        below.setBackgroundColor(page)
        web.setBackgroundColor(page)
        (above.parent as View).setBackgroundColor(page)
        WindowCompat.getInsetsController(window, web).apply {
            isAppearanceLightStatusBars = ColorUtils.calculateLuminance(top) > 0.4
            isAppearanceLightNavigationBars = ColorUtils.calculateLuminance(page) > 0.4
        }
    }

    // ---- the page's files ------------------------------------------------------------------------

    /** Everything the page asks for is answered here, so not one request leaves the phone. */
    private inner class Client : WebViewClient() {
        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest) = !request.url.toString().startsWith(HOME + "settings.html")

        override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse =
            runCatching { request.url.takeIf { it.toString().startsWith(HOME) }?.path?.removePrefix("/")?.let(::file) }.getOrNull() ?: OwnFiles.nothing()
    }

    private fun file(name: String): WebResourceResponse? = when {
        ".." in name -> null
        name == "data.js" -> text("text/javascript", "var Shell = globalThis.Shell || (globalThis.Shell = {});\nShell.app = true;\nShell.data = ${ShellTheme.data()};\n")
        name in listOf("log.js", "music.js", "chat.js", "store.js") -> text("text/javascript", "") // the app has these in Kotlin
        name == "words.js" -> asset(name)
        name == "host.js" -> asset("settings/host-app.js")
        name.startsWith("icon/") -> AppIcon.entries.firstOrNull { it.name == name.removePrefix("icon/") }?.let { WebResourceResponse("image/png", null, png(it).inputStream()) }
        name.startsWith("own/") -> OwnFiles.file(this, name.split('/')[1])?.let { WebResourceResponse(if (it.name.startsWith("cursor")) "image/png" else "image/jpeg", null, it.inputStream()) }
        '/' in name -> asset(name)
        else -> asset("settings/$name")
    }

    private fun text(type: String, text: String) = WebResourceResponse(type, "utf-8", text.byteInputStream())

    private fun asset(name: String): WebResourceResponse {
        val type = when (name.substringAfterLast('.')) {
            "html" -> "text/html"; "css" -> "text/css"; "js" -> "text/javascript"; "svg" -> "image/svg+xml"; "woff2" -> "font/woff2"; "jpg" -> "image/jpeg"
            else -> "image/" + name.substringAfterLast('.')
        }
        return WebResourceResponse(type, if (type.startsWith("text")) "utf-8" else null, assets.open(name))
    }

    private fun png(icon: AppIcon): ByteArray {
        val size = (56 * resources.displayMetrics.density).toInt()
        val picture = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
        ContextCompat.getDrawable(this, icon.image)!!.apply { setBounds(0, 0, size, size) }.draw(Canvas(picture))
        return ByteArrayOutputStream().also { picture.compress(Bitmap.CompressFormat.PNG, 100, it) }.toByteArray()
    }

    // ---- what the page can do --------------------------------------------------------------------

    /** For host-app.js. These run on a thread of the web view, so whatever shows something goes to the main one. */
    private inner class Bridge {
        @JavascriptInterface fun version(): String = Updates.mine(this@SettingsActivity)
        @JavascriptInterface fun load(): String = prefs.forPage().also { state(it) }.toString()
        @JavascriptInterface fun save(text: String) {
            val values = JSONObject(text)
            val before = prefs.accountOff
            prefs.fromPage(values)
            runOnUiThread { saved(values.keys().asSequence().toSet(), before) }
        }
        /** The saved trollbox chat. Reading it here doesn't hold up the screen. */
        @JavascriptInterface fun chat(what: String, more: String): String {
            val store = ChatStore.of(applicationContext)
            return when (what) {
                "search" -> org.json.JSONArray(store.search(more, prefs.hiddenIn(Place.TROLLBOX)).map { JSONObject().put("id", it.id).put("at", it.at).put("name", it.name).put("text", it.text) }).toString()
                "count" -> store.count().let { (said, prints) -> "[$said,$prints]" }
                "clear" -> "null".also { store.clear(all = more == "all") }
                else -> "null"
            }
        }
        @JavascriptInterface fun act(what: String, more: String) = runOnUiThread { this@SettingsActivity.act(what, more) }
    }

    /** What the page wants to show but not to change. */
    private fun state(all: JSONObject) {
        val icon = AppIcon.current(this)
        all.put("state_line", prefs.lastCheck).put("state_version", Updates.waiting(this, prefs) ?: JSONObject.NULL)
        prefs.push?.let {
            all.put("state_push", JSONObject().put("who", it.who ?: "").put("since", it.since).put("detail", it.detail)
                .put("trouble", it.trouble?.name?.lowercase() ?: if (it.address == null) "site" else JSONObject.NULL))
        }
        prefs.pushes.let { all.put("state_pushes", JSONObject().put("came", it.came).put("pushed", it.pushed).put("missed", it.missed)) }
        all.put("state_info", JSONObject()
            .put("wall", prefs.wall).put("wallPossible", Wall.possible()).put("wallFailed", Wall.failed).put("webView", WebView.getCurrentWebViewPackage()?.versionName.orEmpty().substringBefore('.'))
            .put("instant", InstantListener.supported()).put("serviceShown", Alerts.serviceNotificationShown(this)).put("exempt", Watchdog.isExempt(this)).put("signingUp", signingUp)
            .put("textMarksRead", prefs.textMarksRead == true).put("orderMarksRead", prefs.orderMarksRead == true)
            .put("autoReplied", prefs.lastAutoReply).put("logLines", Logbook.lines(this)).put("icon", name(icon))
            .put("icons", org.json.JSONArray(AppIcon.entries.groupBy { it.set }.map { (set, icons) ->
                JSONObject().put("set", set).put("items", org.json.JSONArray(icons.map { JSONObject().put("id", it.name).put("title", it.title).put("on", it == icon) }))
            }))
            .put("builtIn", if (BuiltInIcon.possible) builtInState() else JSONObject.NULL))
    }

    private fun name(icon: AppIcon) = "${icon.set}, ${icon.title.lowercase()}"

    /** Older phones only take the shape and color of the picked icon for alerts. Newer ones use the icon they have for the app. */
    private fun builtInState(): JSONObject {
        val step = BuiltInIcon.step.value
        val now = name(BuiltInIcon.current(this))
        val state = JSONObject().put("on", prefs.iconOnAlerts)
        return when {
            step is BuiltInIcon.Step.Working || step is BuiltInIcon.Step.Confirm ->
                state.put("line", "Changing the icon on alerts").put("detail", "The app may close. If nothing happens for a minute, tap here to start over.")
            BuiltInIcon.late(this) -> state.put("line", "Alerts still use another one: $now")
                .put("detail", (if (step is BuiltInIcon.Step.Failed) "It did not work: ${step.why}. " else "") + "Tap to change it.")
            !prefs.iconOnAlerts -> state.put("note", "On newer phones, alerts now use: $now.")
            else -> state
        }
    }

    /** What has to happen after these settings changed, besides remembering them. */
    private fun saved(keys: Set<String>, accountWasOff: Boolean) {
        if (prefs.accountOff != accountWasOff) native { Alerts.leaveAccount(applicationContext, prefs.accountOff) }
        if (keys.any { it in RHYTHM }) Alerts.applyMode(this)
        if ("forum_daily" in keys) ForumWorker.planDaily(this, prefs.forumDaily)
        if ("check_after" in keys && !prefs.checkAfter) Alerts.visiting(this)
        if ("keep_log" in keys) Logbook.turn(this, prefs.keepLog)
        // Which setting, and what a switch or a number is now. Never words, names or anything else you typed.
        (keys - "keep_log").forEach { Logbook.add(this, "setting: $it ${prefs.plain(it)}") }
    }

    private fun act(what: String, more: String) {
        when (what) {
            "back" -> back()
            "colors" -> JSONObject(more).let { json -> runCatching { colors(Color.parseColor(json.getString("top")), Color.parseColor(json.getString("page"))) } }
            "allow" -> if (prefs.alertsOn) askForNotifications()
            "check" -> lifecycleScope.launch {
                Alerts.check(applicationContext)
                changed()
            }
            "test" -> if (!askForNotifications()) Alerts.test(this)
            "native" -> {
                prefs.nativePush = more == "true" // at once, so the switch moves
                native { NativePush.set(applicationContext, more == "true") }
                if (more == "true") askForNotifications()
            }
            "push" -> native { NativePush.signUp(applicationContext, test = more == "test") }.also { if (more == "test") toast("Asked the site for a test") }
            // Android only lets you flip this one yourself, so go straight to its switch.
            "service" -> startActivity(
                Intent(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, packageName).putExtra(Settings.EXTRA_CHANNEL_ID, Alerts.CHANNEL_SERVICE)
            )
            "sounds" -> startActivity(Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, packageName))
            "battery" -> startActivity(Watchdog.fix(this))
            "widget" -> addWidget()
            "forum" -> startActivity(Intent(this, ForumSearchActivity::class.java))
            "update" -> startActivity(Intent(this, UpdateActivity::class.java))
            "open" -> open(more)
            "copy" -> getSystemService(ClipboardManager::class.java).setPrimaryClip(ClipData.newPlainText("XmrBazaar Shell++", more))
            "backup" -> saveBackup.launch("xmrbazaar-shell-backup-${SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())}.json")
            "restore" -> openBackup.launch(arrayOf("*/*"))
            "restored" -> restore()
            "log" -> log(more)
            "save_chat", "save_forum" -> {
                textOf = what.removePrefix("save_")
                val some = if (textOf == "forum") !ForumIndex.of(this).isEmpty() else ChatStore.of(this).count().first > 0
                val day = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())
                if (some) saveText.launch("xmrbazaar-${if (textOf == "forum") "forum" else "trollbox"}-$day.txt")
                else toast(if (textOf == "forum") "There is no copy yet. Open the forum search once." else "Nothing is saved yet")
            }
            "music" -> {
                musicFor = more
                openMusic.launch(arrayOf("audio/*"))
            }
            "remove_music" -> {
                OwnFiles.remove(this, "music_$more")
                prefs.setMusicName(more, null)
                changed()
            }
            "icon" -> AppIcon.entries.firstOrNull { it.name == more }?.let {
                it.use(this)
                toast("Your home screen may take a few seconds to show the new icon")
                changed()
                builtIn()
            }
            "icon_alerts" -> {
                prefs.iconOnAlerts = more == "true"
                if (more == "true") builtIn() else changed()
            }
            "icon_again" -> builtIn()
        }
    }

    private fun open(address: String) {
        val uri = address.toUri()
        if (uri.scheme != "https") return
        val here = uri.host == Uri.parse(Alerts.SITE).host
        try {
            startActivity(if (here) Intent(Intent.ACTION_VIEW, uri, this, MainActivity::class.java) else Intent(Intent.ACTION_VIEW, uri))
        } catch (e: ActivityNotFoundException) {
            toast("Your phone has no app for that")
        }
    }

    private fun log(what: String) {
        val short by lazy { Logbook.export(this, Logbook.SHORT) }
        when (what) {
            "copy" -> {
                getSystemService(ClipboardManager::class.java).setPrimaryClip(ClipData.newPlainText("Log", short))
                toast("Copied")
            }
            "share" -> startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, short), "Share the log"))
            "save" -> saveLog.launch("xmrbazaar-shell-log.txt")
            "clear" -> {
                Logbook.clear(this)
                changed()
            }
        }
    }

    private fun restore() {
        val file = backup ?: return
        backup = null
        val before = prefs.accountOff
        toast(if (Backup.restore(this, file)) "Restored" else "This file is damaged, so nothing was changed")
        if (prefs.accountOff != before) native { Alerts.leaveAccount(applicationContext, prefs.accountOff) }
        changed()
    }

    private fun addWidget() {
        val widgets = AppWidgetManager.getInstance(this)
        if (widgets.isRequestPinAppWidgetSupported && widgets.requestPinAppWidget(StatusWidget.component(this), null, null)) return
        toast("Hold an empty spot on your home screen, tap Widgets and pick ${getString(R.string.app_name)}")
    }

    /** Goes on when you leave this screen, because half a sign-up would be worse than none. */
    private fun native(work: suspend () -> Unit) {
        signingUp = true
        changed()
        lifecycleScope.launch {
            try {
                withContext(NonCancellable) { work() }
                Alerts.applyMode(applicationContext)
            } finally {
                signingUp = false
                changed()
            }
        }
    }

    // ---- the icon Android has for the app, see BuiltInIcon ---------------------------------------

    /** Said no, so it does not ask again with every icon. */
    private fun notOnAlerts() {
        prefs.iconOnAlerts = false
        changed()
    }

    /** Gives Android the picked icon, if it does not have it yet. */
    private fun builtIn() {
        if (!BuiltInIcon.late(this)) return changed()
        if (packageManager.canRequestPackageInstalls()) {
            lifecycleScope.launch { BuiltInIcon.change(applicationContext) }
            return
        }
        var answered = false
        Sheet(this, prefs.theme)
            .setTitle("Use it on alerts too")
            .setMessage(
                "Android wants you to allow this once. On the next page turn on the switch or pick Always allow, then go back. The icon changes by itself. " +
                    "It is the same permission that updates need."
            )
            .setPositiveButton("Go there") { _, _ ->
                answered = true
                try {
                    allowInstall.launch(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, "package:$packageName".toUri()))
                } catch (e: ActivityNotFoundException) {
                    toast("Your phone has no page to allow it")
                    notOnAlerts()
                }
            }
            .setNegativeButton("Cancel", null)
            .setOnDismissListener { if (!answered) notOnAlerts() }
            .show()
    }

    /** True if the permission dialog had to be shown. */
    private fun askForNotifications(): Boolean {
        if (Build.VERSION.SDK_INT < 33) return false
        if (checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED) return false
        // Denied before: Android may not ask again, so go to the switch itself.
        if (shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS)) startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, "package:$packageName".toUri()))
        else askNotifications.launch(Manifest.permission.POST_NOTIFICATIONS)
        return true
    }

    companion object {
        private const val PAGE = "page"

        /** Google keeps this name free for pages inside of apps, so no real site can ever be there. */
        private const val HOME = "https://appassets.androidplatform.net/"

        /** Settings that decide when the next check is. */
        private val RHYTHM = setOf("check_every", "instant", "by_schedule", "schedule", "backup_every", "remind_every", "searches", "words_not_listings", "words_forum", "words_trollbox", "chat_every", "followed", "follow_trollbox", "forum_sections", "thread_alerts", "watch_prices", "watchdog", "js_free", "instant_old")

        /** @param page one of the pages in list.js, or null for the first one */
        fun open(context: Context, page: String? = null) = context.startActivity(Intent(context, SettingsActivity::class.java).putExtra(PAGE, page))
    }
}
