package app.bazaarshell

import android.Manifest
import android.app.TimePickerDialog
import android.appwidget.AppWidgetManager
import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.text.InputFilter
import android.text.InputType
import android.text.format.DateFormat
import android.util.Base64
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.widget.EditText
import android.webkit.WebView
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.graphics.ColorUtils
import androidx.core.net.toUri
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.lifecycleScope
import androidx.lifecycle.repeatOnLifecycle
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale
import kotlin.math.roundToInt

/** Every text here says what a setting does, where you see it and how to use it. */
class SettingsActivity : Screen() {
    private val askNotifications = registerForActivityResult(ActivityResultContracts.RequestPermission()) { draw() }

    private val saveBackup = registerForActivityResult(ActivityResultContracts.CreateDocument("application/json")) { uri ->
        if (uri != null) toast(if (Backup.write(this, uri)) "Backup saved. Keep the file private, your notes are in it." else "NOT saved. Please try again.")
    }

    private val saveLog = registerForActivityResult(ActivityResultContracts.CreateDocument("text/plain")) { uri ->
        if (uri != null) toast(if (runCatching { contentResolver.openOutputStream(uri, "wt")!!.use { it.write(Logbook.export(this).toByteArray()) } }.isSuccess) "Log saved" else "NOT saved. Please try again.")
    }

    private val openBackup = registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri == null) return@registerForActivityResult
        val file = Backup.read(this, uri) ?: return@registerForActivityResult toast("This is not a backup from this app")
        ask(
            "Restore this backup?",
            "It replaces everything set up in the app now: themes, hidden people, people you follow, notes, saved replies and alerts. " +
                "Your login and messages stay as they are. Auto reply stays off until you turn it on.",
            "Restore",
        ) {
            val before = prefs.accountOff
            toast(if (Backup.restore(this, file)) "Restored" else "This file is damaged, so nothing was changed")
            if (prefs.accountOff != before) native { Alerts.leaveAccount(applicationContext, prefs.accountOff) }
            draw()
        }
    }

    /** Null is the first page, which lists the others. */
    private val page by lazy { SettingsPage.entries.find { it.name == intent.getStringExtra(PAGE) } }

    /** On the themes page: the ones with a scene, or the ones that only change colors. Starts with the kind you use. */
    private var picked: Boolean? = null
    private var signingUp = false
    private var samples: Pair<String, View>? = null
    private val scenes get() = picked ?: (prefs.theme.season != null)

    /** Which color schemes are shown. */
    private var group: Group? = null

    override fun top(): View {
        val below = if (page == SettingsPage.THEMES) LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            addView(halves(listOf(false to "Color schemes", true to "Scenes"), scenes) {
                picked = it
                draw(fromTop = true)
            })
            val schemes = prefs.themes.filter { it.season == null }.map { it.group }.distinct().sorted()
            if (!scenes) addView(tabs(schemes.map { it to it.title }, shownGroup(schemes)) {
                group = it
                draw(fromTop = true)
            })
        } else null
        return titleBar(page?.title ?: getString(R.string.settings), below)
    }

    override fun fill(list: LinearLayout) = when (page) {
        null -> drawFirst(list)
        SettingsPage.ALERTS -> drawAlerts(list)
        SettingsPage.WATCH -> drawWatch(list)
        SettingsPage.THEMES -> if (scenes) drawScenes(list) else drawSchemes(list)
        SettingsPage.ICON -> drawIcons(list)
        SettingsPage.PEOPLE -> drawPeople(list)
        SettingsPage.SITE -> drawBrowsing(list)
        SettingsPage.MESSAGES -> drawMessages(list)
        SettingsPage.BACKUP -> drawBackup(list)
        SettingsPage.DEV -> drawDev(list)
        SettingsPage.ABOUT -> drawAbout(list)
        SettingsPage.HIDDEN -> drawHidden(list)
    }

    /** The list of pages. Each line says how things are set, so you often don't have to open it. */
    private fun drawFirst(list: LinearLayout) {
        list.note("This is an alpha. Keep the site's own alerts on for what matters, and use it at your own risk. More under About.")
        SettingsPage.entries.filter { it.block > 0 }.groupBy { it.block }.values.forEach { pages ->
            pages.forEach { page -> list.row(page.title, summary(page), icon = page.icon) { open(page) } }
            list.addView(View(this), LinearLayout.LayoutParams(MATCH_PARENT, dp(8)))
        }
    }

    private fun open(page: SettingsPage) = startActivity(Intent(this, SettingsActivity::class.java).putExtra(PAGE, page.name))

    /** How things stand, so you often need not open the page at all. */
    private fun summary(page: SettingsPage): String {
        fun count(number: Int, one: String, more: String) = if (number == 0) null else "$number ${if (number == 1) one else more}"
        return when (page) {
            SettingsPage.ALERTS -> if (!prefs.alertsOn) "Off" else if (prefs.pushWorks) "Native notifications, backup check ${if (prefs.backupEvery > 0) "every ${minutes(prefs.backupEvery)}" else "off"}" else if (prefs.bySchedule) "By the hour. Now: ${speedName(prefs.speed).lowercase()}" else speedName(prefs.speed)
            SettingsPage.WATCH -> listOfNotNull(
                count(prefs.followed.size, "person", "people"), count(prefs.searches.size, "search", "searches"), "wishlist prices".takeIf { prefs.watchPrices }
            ).joinToString(", ").ifEmpty { "New listings, forum posts and lower prices" }
            SettingsPage.THEMES -> prefs.theme.run { "$name, ${if (season == null) "a color scheme" else "with a scene"}" }
            SettingsPage.ICON -> AppIcon.current(this).run { "$set, ${title.lowercase()}" }
            SettingsPage.PEOPLE -> listOfNotNull(prefs.hidden.size.takeIf { it > 0 }?.let { "$it hidden" }, count(prefs.notes.size, "note", "notes"))
                .joinToString(", ").ifEmpty { "Hide people, private notes" }
            SettingsPage.SITE -> "Old listings, pictures, homepage, drafts, forum search, trollbox"
            SettingsPage.MESSAGES -> if (prefs.autoReply) "Auto reply is on" else "Saved replies, auto reply, reconnect"
            SettingsPage.BACKUP -> "Save or restore everything you set up"
            SettingsPage.DEV -> if (prefs.accountOff) "Your account is left alone" else if (prefs.keepLog) "The log is on" else "Log, account features, see what the app does"
            SettingsPage.ABOUT -> Updates.waiting(this, prefs)?.let { "Version $it is out" } ?: "Version ${version()}, check for updates"
            SettingsPage.HIDDEN -> if (prefs.hidden.isEmpty()) "Nobody. Hide someone here or on their profile." else prefs.hidden.joinToString(", ")
        }
    }

    private fun version() = packageManager.getPackageInfo(packageName, 0).versionName

    /** See Backup.kt for what goes into the file. */
    private fun drawBackup(list: LinearLayout) {
        list.row(
            "Save a backup",
            "One file with your themes, hidden people, people you follow, notes, saved replies and alert settings, because uninstalling the app deletes them. " +
                "Your login and the messenger's recovery code are not in it.",
        ) { saveBackup.launch("xmrbazaar-shell-backup-${SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())}.json") }
        list.row("Restore a backup", "Pick a file you saved here before, for example on a new phone.") { openBackup.launch(arrayOf("*/*")) }
    }

    /** The version, looking for a new one, and what this app is and is not. */
    private fun drawAbout(list: LinearLayout) {
        list.note("${getString(R.string.app_name)} ${version()}. Unofficial, not made by or affiliated with XmrBazaar.")
        list.note(
            "This is an alpha. Most of it was tested many times by automated tests, and the basics by hand on a real phone. " +
                "Keep the site's own alerts on for what matters.\n\nCheck the code yourself and use it at your own risk. " +
                "We take no responsibility for anything that goes wrong."
        )
        list.note("Automated tests only, in front of a description, means that nobody has tried it with a real account, order or listing yet.")
        list.row("Check the code", "Opens the project on GitHub, where every feature is explained too.") {
            startActivity(Intent(Intent.ACTION_VIEW, "https://github.com/SoulReaver-SS/xmrbazaar-shell".toUri()))
        }
        list.heading("Updates")
        list.row(
            Updates.waiting(this, prefs)?.let { "Update to version $it" } ?: "Check for updates",
            "You have ${Updates.mine(this)}. New versions install over this one, right here in the app.",
        ) { startActivity(Intent(this, UpdateActivity::class.java)) }
        list.toggle(
            "Tell me when a new version is out",
            "Asks GitHub once a day, where the versions are published, and alerts you once about each new one. Nothing gets installed before you press Update. " +
                "GitHub sees your internet address then, but nothing about you or your account. Turned off, the app itself only talks to XmrBazaar, " +
                "unless you press Check for updates.",
            prefs.newVersion,
        ) { prefs.newVersion = it }
        list.heading("Artwork in the themes")
        list.note(
            "Anonymous: the emblem by Kephir and the mask by Clipart Guru, both public domain.\n\n" +
                "Mr. Robot: the logo of the show, a trademark of USA Network.\n\n" +
                "Silk Road: the camel, traced from a court exhibit of the US government.\n\n" +
                "Onion routing: the Tor onion by The Tor Project, Inc., CC BY 3.0 US, a trademark of theirs.\n\n" +
                "Lich Witch: drawn for this app, inspired by Path of Exile 2 by Grinding Gear Games. No art of the game is included.\n\n" +
                "Hacker Manifesto: the text is by The Mentor, 1986.\n\n" +
                "Cypherpunk 1993: drawn after the screens of PGP 2 by Philip Zimmermann, with a line from A Cypherpunk's Manifesto by Eric Hughes.\n\n" +
                "Sovereign Individual: drawn after Wanderer above the Sea of Fog by Caspar David Friedrich, 1818.\n\n" +
                "LocalMonero: a tribute to the site that closed in 2024, its logo drawn again.\n\n" +
                "None of them is involved in this app or endorses it."
        )
        list.heading("Pictures for listings without a photo")
        list.note("The cameras are by AilliA, who also had the idea. The other drawings were made for this app in the same spirit.")
    }

    /** For people who want to see how it works, or keep the app away from their account. */
    private fun drawDev(list: LinearLayout) {
        list.heading("Your account")
        list.toggle(
            "Keep every feature that touches my account off",
            "If you would rather not have this app do anything with your account. No alerts about messages and orders, no reconnecting chats, nothing read or sent with your login. " +
                "You can still enjoy better browsing: themes, hiding people, notes, old listings, drafts, the forum search and alerts for people and listings you follow.",
            prefs.accountOff,
        ) { off ->
            prefs.accountOff = off // at once, so the switch moves
            native { Alerts.leaveAccount(applicationContext, off) }
        }
        if (prefs.accountOff) list.note("What this turns off is dimmed in the other settings, and comes back the way you had it.")
        list.heading("Show what the app is doing")
        list.note("Each puts a short line at the bottom left of the page when it happens, so you can see what helps you. They only say how many and what, never a name or a text.")
        TELLS.forEach { (kind, title, detail) -> list.toggle(title, detail, prefs.tells(kind)) { prefs.setTells(kind, it) } }
        drawLog(list)
    }

    /** For what touches your account. While the switch under Dev keeps all of that off it is dimmed, and a tap leads there. */
    private fun LinearLayout.accountToggle(title: String, detail: String, on: Boolean, save: (Boolean) -> Unit) =
        if (prefs.accountOff) toggle(title, detail + LEFT_ALONE, false, faded = true) { open(SettingsPage.DEV) } else toggle(title, detail, on, save = save)

    private fun LinearLayout.accountRow(title: String, detail: String, onClick: () -> Unit) =
        if (prefs.accountOff) row(title, detail + LEFT_ALONE, faded = true) { open(SettingsPage.DEV) } else row(title, detail, onClick = onClick)

    // ---- alerts ----------------------------------------------------------------------------------

    /** When to check, what alerts say, and what Android needs for them to arrive. */
    private fun drawAlerts(list: LinearLayout) {
        val on = prefs.alertsOn
        if (prefs.accountOff) list.note("Your account is left alone, so alerts only come for people you follow and listings you watch for. The switch is under Dev.")
        list.row("When to check", if (prefs.bySchedule) "By the hour, with the hours below." else "The same speed all day. By the hour lets you check often at work, less in the evening and not at all while you sleep.") {
            choose("When to check", listOf(false to "Same speed all day", true to "By the hour"), prefs.bySchedule) {
                if (it && prefs.schedule.isEmpty()) prefs.schedule = Schedule.EXAMPLE
                prefs.bySchedule = it
                speedChanged()
                if (it && prefs.speeds.any(Schedule::isFast)) explain(prefs.speeds.first(Schedule::isFast)) {}
            }
        }
        if (prefs.bySchedule) drawSchedule(list) else {
            val every = prefs.allDaySpeed
            // Instant messages run next to native notifications. Any other speed waits until those stop working.
            val replaced = prefs.pushWorks && every != Schedule.INSTANT
            val detail = when {
                replaced && every == Schedule.OFF -> "Replaced by native notifications. Off, so nothing takes over if they stop working."
                replaced -> "Replaced by native notifications. Takes over again if they stop working: every ${minutes(every)}."
                prefs.accountOff && every != Schedule.OFF -> "Every ${minutes(maxOf(15, Schedule.period(every)))}, and only the public pages with what you follow and watch."
                every == Schedule.OFF -> "Off. You only see news when you open the app."
                every == Schedule.INSTANT -> "Instant messages, the rest every ${Schedule.FASTEST} minutes. Permanent notification, uses the most battery."
                Schedule.isFast(every) -> "Every ${minutes(every)}. Permanent notification, more battery, about ${dailyData(every)} MB a day."
                else -> "Every ${minutes(every)}, light on battery. Android may run a check a little late."
            }
            list.row("How fast", detail, faded = replaced) {
                choose("How fast", speeds(), every) { picked ->
                    explain(picked) {
                        prefs.allDaySpeed = picked
                        speedChanged()
                    }
                }
            }
        }
        drawNative(list)
        if (!prefs.accountOff && prefs.speeds.any(Schedule::isFast) && (!prefs.pushWorks || Schedule.INSTANT in prefs.speeds)) {
            // Android only lets you flip this one yourself, so go straight to its switch.
            val shown = Alerts.serviceNotificationShown(this)
            list.row(
                if (shown) "Hide the permanent notification" else "Show the permanent notification",
                if (shown) "It is there while the app checks more often than every 15 minutes. Turn off the switch on the next screen, and the checks keep running."
                else "It is hidden, and the checks keep running.",
            ) {
                startActivity(
                    Intent(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS)
                        .putExtra(Settings.EXTRA_APP_PACKAGE, packageName)
                        .putExtra(Settings.EXTRA_CHANNEL_ID, Alerts.CHANNEL_SERVICE)
                )
            }
        }
        if (on) {
            list.heading("What alerts say")
            val detail = prefs.messageDetail
            val blocked = detail == Prefs.WHAT && prefs.textMarksRead == true
            list.accountRow(
                "Messages",
                when {
                    blocked -> "Who wrote. The site counts a message as read when its text is fetched, so the text stays out."
                    detail == Prefs.WHAT -> "Who wrote and what. The app opens the site's messenger for a few seconds when something is new, and the text gets decrypted on this phone. Your chats stay unread."
                    detail == Prefs.WHO -> "Who wrote, not what."
                    else -> "Only that you have a new message."
                } + if (detail == Prefs.THAT) "" else " Needs your messenger to be set up in this app.",
            ) {
                choose("Message alerts say", listOf(Prefs.WHAT to "Who wrote and what", Prefs.WHO to "Only who wrote", Prefs.THAT to "Only that something is new"), detail) { prefs.messageDetail = it }
            }
            list.accountToggle(
                "Full details",
                (if (prefs.orderMarksRead == true) "Order alerts with the person, item, price and status. The site counts an order as read when its page is opened, so the payment and order note stay out."
                else "Order alerts with the person, item, price, status, payment and order note.") +
                    " Review alerts with the stars and text. Forum alerts with the post itself.",
                prefs.fullAlerts,
            ) { prefs.fullAlerts = it }
            list.note("Anyone who sees your phone can read them, also while it is locked. To change that, look for sensitive notifications on the lock screen in Android's settings.")
            list.heading("When alerts come")
            val remind = prefs.remindEvery
            list.accountRow("Remind me until I read it", if (remind == 0) "Off. Repeats the alert for messages and orders you have not read yet." else "Messages and orders you have not read alert again every ${minutes(remind)}.") {
                choose("Remind me", listOf(0, 5, 10, 15, 30, 60, 120).map { it to if (it == 0) "Off" else "Every ${minutes(it)}" }, remind) {
                    prefs.remindEvery = it
                }
            }
            val quiet = prefs.quiet
            list.row(
                "Quiet hours",
                if (quiet == null) "Off. Pick the hours when alerts still arrive, but without a sound. To not check at all in some hours, use By the hour above."
                else "${QuietHours.clock(quiet.from)} to ${QuietHours.clock(quiet.to)}. Alerts still arrive, without a sound.",
            ) { pickQuietHours() }
            list.toggle(
                "Tell me when alerts stop",
                "Some phones quietly stop apps in the background. If no check ran for several hours although one should have, you get an alert about that, with a button that fixes it.",
                prefs.watchdog,
            ) {
                prefs.watchdog = it
                Alerts.applyMode(this)
            }
            if (!Watchdog.isExempt(this)) {
                list.row("Allow background use", "Stops Android from pausing the checks to save battery. Tap, then choose Allow.") { startActivity(Watchdog.fix(this)) }
            }
            list.heading("Try it")
            list.row("Check now", prefs.lastCheck) {
                lifecycleScope.launch {
                    Alerts.check(applicationContext)
                    draw()
                }
            }
        }
        list.row("Send a test alert", "Shows whether alerts reach you, without waiting for a real one. Its button reminds you again in an hour, like on every alert.") {
            if (!askForNotifications()) Alerts.test(this)
        }
        list.heading("On your phone")
        list.row("Sounds and muting", "Opens Android's own settings, where messages, orders, forum, listings and people you follow each have a switch.") {
            startActivity(
                Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, packageName)
            )
        }
        list.accountRow("Home screen widget", "A small box for your home screen with unread messages and orders as of the last check. Uses no extra data.") { addWidget() }
        list.row("When an alert does not come", "Under Dev you can keep a log of what the app does in the background, and send it to someone who can help.") { open(SettingsPage.DEV) }
        if (on && !prefs.accountOff) list.note("Each check may make you look online on the site, and the site can hold back its own email and push alerts while you look online.")
    }

    /** XmrBazaar's own notifications, see NativePush.kt: the switch, how it goes, and what to do when it does not. */
    private fun drawNative(list: LinearLayout) {
        list.accountToggle(
            "Native notifications",
            "XmrBazaar's own notifications. A mistake in the site's code keeps them from starting, and this app gets around that. " +
                "In the browser extension that works: in Brave they arrive within seconds. On the phone it does not work yet. Only the site's test notification arrives, never one about a real message. " +
                "We are looking into it, but the site's code is closed, so it is like testing a black box. For now, leave this off and use the checks above. " +
                "Google Play services carries them: Google sees that XmrBazaar sent something to this phone and when, but not what it says.",
            prefs.nativePush,
        ) { on ->
            prefs.nativePush = on // at once, so the switch moves
            native { NativePush.set(applicationContext, on) }
            if (on) askForNotifications()
        }
        if (!prefs.nativePush) return
        val push = prefs.push
        val again = { native { NativePush.signUp(applicationContext) } }
        fun trouble(title: String, text: String) = list.row(title, "$text Until then the normal checks go on. Tap to try again.") { again() }
        when {
            signingUp -> list.row("Signing up...", "This takes about 20 seconds.") {}
            push?.trouble == null && push?.address != null -> {
                val pushes = prefs.pushes
                val since = java.text.DateFormat.getDateInstance(java.text.DateFormat.MEDIUM).format(Date(push.since))
                list.row(
                    "Signed up",
                    "Since $since: ${pushes.came.takeIf { it > 0 } ?: "nothing"} arrived from XmrBazaar${if (pushes.came > 0) ", tests included" else ""}. ${pushes.pushed} ${if (pushes.pushed == 1) "alert" else "alerts"} came this way" +
                        (if (prefs.backupEvery > 0 || pushes.missed > 0) ", and the backup check found ${pushes.missed.takeIf { it > 0 } ?: "none"} that did not." else ".") +
                        (if (pushes.pushed == 0 && pushes.missed >= 3) " So for now you hear about news sooner with this turned off." else "") +
                        " Tap to have the site send a test.",
                ) {
                    native { NativePush.signUp(applicationContext, test = true) }
                    toast("Asked the site for a test")
                }
            }
            push?.trouble == Push.Trouble.LOGIN -> trouble("You are logged out", "Log in to XmrBazaar in this app first.")
            push?.trouble == Push.Trouble.OFF -> trouble("Push is off in your XmrBazaar account", "On the site, open your settings, turn on push notifications and save.")
            push?.trouble == Push.Trouble.PHONE -> trouble("This phone gets no address for them", "They need Google Play services, which said: ${push.detail}.")
            push?.trouble == Push.Trouble.REFUSED -> trouble("XmrBazaar did not take the sign-up", "Its push server said ${push.detail}.")
            else -> trouble("XmrBazaar did not answer", "It is asked again at the next check.")
        }
        val every = prefs.backupEvery
        list.row(
            "Backup check",
            if (every == Schedule.OFF) "Off. If XmrBazaar sends nothing, you hear nothing about messages and orders. The app only opens a page every 3 hours to renew the sign-up."
            else "Every ${minutes(every)}. Looks at your account anyway, in case a notification gets lost. A check can make you look online, and then the site sends nothing about messages for 5 minutes, so more often is not better here.",
        ) {
            choose("Backup check", listOf(Schedule.OFF, 15, 30, 60, 180).map { it to if (it == Schedule.OFF) "Off" else "Every ${minutes(it)}" }, every) {
                fun save() {
                    prefs.backupEvery = it
                    Alerts.applyMode(this)
                    draw()
                }
                if (it != Schedule.OFF || every == Schedule.OFF) save()
                else ask("Turn off the backup check?", "Then only XmrBazaar's own notifications can tell you about messages and orders. If it sends none, you find out when you open the site.", "Turn off") { save() }
            }
        }
        list.toggle(
            "Check after you close the site",
            "XmrBazaar sends nothing about new messages while you use it and for 5 minutes after. So the app looks once by itself, about 6 minutes after you leave. If it finds something, it looks again 6 minutes later.",
            prefs.checkAfter,
        ) {
            prefs.checkAfter = it
            if (!it) Alerts.visiting(this)
        }
    }

    /** For finding out why an alert did not come, see Logbook. */
    private fun drawLog(list: LinearLayout) {
        list.heading("Log, for when something doesn't work")
        val lines = Logbook.lines(this)
        list.toggle(
            "Keep a log",
            "Writes down every check, everything that arrives from XmrBazaar, what its server answers and what the app does with it. " +
                "Never who wrote, what they wrote, your name or your login. It stays on this phone until you take it out.",
            prefs.keepLog,
        ) { Logbook.turn(this, it) }
        if (!prefs.keepLog && lines == 0) return
        list.row("Copy the log", "$lines ${if (lines == 1) "line" else "lines"}. Also puts your phone's model and your alert settings on top. Long logs are cut to the newest part.") {
            getSystemService(ClipboardManager::class.java).setPrimaryClip(ClipData.newPlainText("Log", Logbook.export(this, Logbook.SHORT)))
            toast("Copied")
        }
        list.row("Share the log", "The same, straight to another app.") {
            startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, Logbook.export(this, Logbook.SHORT)), "Share the log"))
        }
        list.row("Save the log as a file", "All of it.") { saveLog.launch("xmrbazaar-shell-log.txt") }
        list.row("Empty the log", null) {
            ask("Empty the log?", "What is in it now can't be brought back.", "Empty it") {
                Logbook.clear(this)
                draw()
            }
        }
    }

    /** Goes on when you leave this screen, because half a sign-up would be worse than none. */
    private fun native(work: suspend () -> Unit) {
        signingUp = true
        lifecycleScope.launch {
            try {
                withContext(NonCancellable) { work() }
                Alerts.applyMode(applicationContext)
            } finally {
                signingUp = false
                draw()
            }
        }
        draw()
    }

    /** Things nobody would tell you about otherwise. */
    private fun drawWatch(list: LinearLayout) {
        if (!prefs.alertsOn) list.note("Alerts are off, so none of this runs. Turn them on under Alerts.")
        val rhythms = listOf(15, 30, 60, 180, 360, 720, 1440)
        val searches = prefs.searches
        val followed = prefs.followed
        list.row("People you follow", if (followed.isEmpty()) "Nobody yet. Tap Follow on someone's profile, and you get an alert when they post a new listing." else followed.joinToString(", ")) {
            showPeople("People you follow", "unfollow them", "Follow", { prefs.followed }, prefs::setFollowed)
        }
        list.toggle(
            "Their forum posts too",
            "Alerts you when someone you follow starts a topic or writes in one. Tap the alert to open that post. Comments on listings are not included.",
            prefs.followForum,
        ) { prefs.followForum = it }
        list.row("Watch for new listings", if (searches.isEmpty()) "Off. Write down words like thinkpad, and you get an alert when a new listing has them." else "Alerts for: ${searches.joinToString(", ")}") { editSearches() }
        list.accountToggle("Price drops on my wishlist", "Alerts you when something on your XmrBazaar wishlist gets cheaper.", prefs.watchPrices) { prefs.watchPrices = it }

        val listings = searches.isNotEmpty() || followed.isNotEmpty()
        val posts = prefs.followForum && followed.isNotEmpty()
        if (!listings && !prefs.watchPrices) return
        list.heading("How often to look")
        if (listings) list.often("New listings", rhythms, prefs.listingsEvery, 75) { prefs.listingsEvery = it }
        if (posts) list.often("Forum posts", rhythms, prefs.forumEvery, 16) { prefs.forumEvery = it }
        if (prefs.watchPrices) list.often("Wishlist prices", listOf(60, 180, 360, 720, 1440), prefs.pricesEvery, 30) { prefs.pricesEvery = it }
    }

    /** One row for each part of the day. */
    private fun drawSchedule(list: LinearLayout) {
        val slots = prefs.schedule
        slots.forEachIndexed { i, slot ->
            list.row("${hours(slot)}, ${slot.days.title.lowercase()}", speedName(slot.speed)) { editSlot(slot, i) }
        }
        list.row("Add hours", "Where two rows overlap, the upper one counts.") { editSlot(Slot(9 * 60, 17 * 60, Days.EVERY, 15), null) }
        fun gaps(day: Int) = Schedule.gaps(slots, day).joinToString(", ") { (from, to) -> "${QuietHours.clock(from)} to ${QuietHours.clock(to)}" }
        val week = gaps(Calendar.WEDNESDAY)
        val weekend = gaps(Calendar.SUNDAY)
        val open = when {
            week.isEmpty() && weekend.isEmpty() -> ""
            week == weekend -> "No row covers $week, so nothing is checked then. "
            else -> "Nothing is checked in hours without a row" + (if (week.isEmpty()) "" else ", on weekdays $week") + (if (weekend.isEmpty()) "" else ", on weekends $weekend") + ". "
        }
        val auto = if (prefs.autoReply) "Auto reply only works during hours with Instant messages. " else ""
        list.note("Now: ${speedName(prefs.speed)}. ${open}${auto}What came in while it was off alerts you when the next hours begin.")
    }

    private fun hours(slot: Slot) = if (slot.from == slot.to) "All day" else "${QuietHours.clock(slot.from)} to ${QuietHours.clock(slot.to)}"

    /** @param index null for a new row */
    private fun editSlot(slot: Slot, index: Int?) {
        fun again(changed: Slot) = editSlot(changed, index)
        fun save(list: List<Slot>) {
            prefs.schedule = list
            speedChanged()
            draw()
        }
        val items = arrayOf("From ${QuietHours.clock(slot.from)}", "To ${QuietHours.clock(slot.to)}", slot.days.title, speedName(slot.speed))
        val dialog = Sheet(this, theme)
            .setTitle(if (index == null) "New hours" else "Change these hours")
            .setItems(items) { _, i ->
                when (i) {
                    0 -> pickTime("From", slot.from) { again(slot.copy(from = it)) }
                    1 -> pickTime("To", slot.to) { again(slot.copy(to = it)) }
                    2 -> pick("Days", Days.entries.map { it to it.title }, slot.days, { again(slot) }) { again(slot.copy(days = it)) }
                    3 -> pick("How fast", speeds(), slot.speed, { again(slot) }) { again(slot.copy(speed = it)) }
                }
            }
            .setPositiveButton("Save") { _, _ ->
                val known = index?.let { prefs.schedule[it].speed }
                val keep = { save(if (index == null) prefs.schedule + slot else prefs.schedule.toMutableList().also { it[index] = slot }) }
                if (slot.speed == known) keep() else explain(slot.speed, keep)
            }
            .setNegativeButton("Cancel", null)
        if (index != null) dialog.setNeutralButton("Delete") { _, _ -> save(prefs.schedule.filterIndexed { i, _ -> i != index }) }
        dialog.show()
    }

    /** Like choose(), for steps on the way to something else. */
    private fun <T> pick(title: String, options: List<Pair<T, String>>, current: T, cancelled: () -> Unit, done: (T) -> Unit) {
        Sheet(this, theme)
            .setTitle(title)
            .setSingleChoiceItems(options.map { it.second }.toTypedArray(), options.indexOfFirst { it.first == current }) { dialog, i ->
                dialog.dismiss()
                done(options[i].first)
            }
            .setNegativeButton("Cancel") { _, _ -> cancelled() }
            .show()
    }

    /** Starts or stops the checks to fit the new choice. */
    private fun speedChanged() {
        if (prefs.alertsOn) askForNotifications()
        Alerts.applyMode(this)
    }

    /** All speeds you can pick. Never faster than Schedule.FASTEST, to go easy on the site. */
    private fun speeds() = buildList {
        add(Schedule.OFF to speedName(Schedule.OFF))
        if (InstantListener.supported()) add(Schedule.INSTANT to "Instant messages (automated tests only)")
        listOf(Schedule.FASTEST, 10).forEach { add(it to speedName(it)) }
        add(15 to "Every 15 minutes, light on battery")
        listOf(30, 60).forEach { add(it to speedName(it)) }
    }

    private fun speedName(speed: Int) = when (speed) {
        Schedule.OFF -> "Off"
        Schedule.INSTANT -> "Instant messages"
        else -> "Every ${minutes(speed)}"
    }

    /** @param size of one look in KB, measured on the live site in December 2026 */
    private fun LinearLayout.often(title: String, options: List<Int>, every: Int, size: Int, save: (Int) -> Unit) {
        fun describe(value: Int): String {
            val daily = 1440.0 / value * size / 1024
            return "Every ${minutes(value)}, ${if (daily < 1) "under 1" else "about ${daily.roundToInt()}"} MB a day"
        }
        // It is part of the normal checks, so it cannot be faster than the fastest of them.
        val fastest = prefs.speeds.filter { it != Schedule.OFF }.minOfOrNull(Schedule::period) ?: Schedule.FASTEST
        row(title, if (every >= fastest) "${describe(every)}." else "Every ${minutes(fastest)}, because that is your alert speed. You picked every ${minutes(every)}.") {
            choose(title, options.map { it to describe(it) }, every, save)
        }
    }

    /** For behind the word every: minute, 5 minutes, hour, 3 hours, day. */
    private fun minutes(value: Int) = when {
        value == 1 -> "minute"
        value == 60 -> "hour"
        value > 60 -> "${value / 60} hours"
        else -> "$value minutes"
    }

    /** One check is about 7 KB. */
    private fun dailyData(every: Int) = maxOf(1, (24 * 60 / every * 7 + 500) / 1000)

    /** What a fast speed costs, before you turn it on. Slow ones need no question. */
    private fun explain(speed: Int, apply: () -> Unit) {
        if (!Schedule.isFast(speed)) return apply()
        val permanent = "It puts a permanent notification in your status bar, because Android only allows checks this often while one is there. " +
            (if (prefs.bySchedule) "It goes away in the slower hours. " else "") + "You can hide it with the option that appears below."
        ask(
            speedName(speed),
            if (speed == Schedule.INSTANT) {
                "Keeps the site's messenger connected in the background, so every message alerts right away. " +
                    "Orders and the rest are checked every ${Schedule.FASTEST} minutes.\n\n$permanent\n\nIt uses the " +
                    "most battery. You look online all the time, so the site will hold back its own message " +
                    "alerts. It needs your messenger to be set up in this app.\n\nOnly automated tests have tried this, never a real account."
            } else {
                "$permanent\n\nIt uses more battery, and about ${dailyData(speed)} MB of data if it runs all day.\n\n" +
                    "At 15 minutes or slower there is no permanent notification."
            },
            "Turn on",
        ) {
            apply()
            draw()
        }
    }

    private fun pickTime(title: String, start: Int, done: (Int) -> Unit) = TimePickerDialog(
        this, { _, hour, minute -> done(hour * 60 + minute) }, start / 60, start % 60, DateFormat.is24HourFormat(this)
    ).apply { setTitle(title) }.show()

    /** Asks for the start and then for the end. */
    private fun pickQuietHours() {
        val current = prefs.quiet
        fun ask() = pickTime("Quiet from", current?.from ?: (23 * 60)) { from ->
            pickTime("Quiet until", current?.to ?: (8 * 60)) { to ->
                prefs.quiet = if (from == to) null else QuietHours(from, to)
                draw()
            }
        }
        if (current == null) return ask()
        Sheet(this, theme)
            .setTitle("Quiet hours")
            .setPositiveButton("Change") { _, _ -> ask() }
            .setNegativeButton("Turn off") { _, _ ->
                prefs.quiet = null
                draw()
            }
            .show()
    }

    /** One search on each line, the way listings get matched in ListingFeed.kt. */
    private fun editSearches() {
        val input = EditText(this).apply {
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_MULTI_LINE or InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS
            minLines = 3
            hint = "thinkpad\ngift card -amazon"
            setText(prefs.searches.joinToString("\n"))
        }
        Sheet(this, theme)
            .setTitle("Watch for new listings")
            .setMessage("One search per line. All its words must appear, and a word with - in front must not.")
            .setView(padded(input))
            .setPositiveButton("Save") { _, _ ->
                prefs.searches = input.text.lines().map(String::trim).filter(String::isNotEmpty)
                draw()
            }
            .setNegativeButton("Cancel", null)
            .show()
    }

    /** Not every home screen lets an app place a widget. Then this says how to do it by hand. */
    private fun addWidget() {
        val widgets = AppWidgetManager.getInstance(this)
        if (widgets.isRequestPinAppWidgetSupported && widgets.requestPinAppWidget(StatusWidget.component(this), null, null)) return
        toast("Hold an empty spot on your home screen, tap Widgets and pick ${getString(R.string.app_name)}")
    }

    // ---- people ------------------------------------------------------------------------------------

    /** Followed people, notes, and what shows on profiles. */
    private fun drawPeople(list: LinearLayout) {
        list.toggle(
            "Follow, hide and note on profiles",
            "Puts these buttons and your private note right on people's profiles and beside the seller of a listing. In a chat they are behind the ⋯ next to the name. " +
                "Off: they are in the parrot menu and when you hold a username.",
            prefs.showPeople,
        ) { prefs.showPeople = it }
        list.toggle(
            "Private notes on people",
            "A memo about someone that only you can read, like \"paid late\". Write it on their profile. A small icon next to their name on listings, in the forum " +
                "and the trollbox reminds you: a check for good, an exclamation mark for careful, a cross for avoid, a robot for AI accounts. Tap the icon to read the note.",
            prefs.showNotes,
        ) { prefs.showNotes = it }
        if (prefs.showNotes) {
            val notes = prefs.notes.values.sortedBy { it.name.lowercase() }
            list.row("Your notes", if (notes.isEmpty()) "None yet." else notes.joinToString(", ") { it.name }) {
                if (notes.isEmpty()) return@row
                Sheet(this, theme)
                    .setTitle("Your notes")
                    .setItems(notes.map { "${it.name}: ${it.text}".take(100) }.toTypedArray()) { _, i -> Notes.edit(this, prefs, notes[i].name, ::draw) }
                    .setNegativeButton("Close", null)
                    .show()
            }
        }
        list.row("Hidden people", summary(SettingsPage.HIDDEN), icon = R.drawable.ic_person) { open(SettingsPage.HIDDEN) }
        list.toggle(
            "Link @names", "Turns @names into links to their profile, in forum posts, comments, reviews, listings and chats. Your own name is highlighted.", prefs.linkMentions
        ) { prefs.linkMentions = it }
        list.toggle("Hide comments from flagged people", "On listings: comments by people the site itself marks with a warning badge.", prefs.hideFlagged) {
            prefs.hideFlagged = it
        }
    }

    /** A list of people to remove from by tapping, or to add to by name. */
    private fun showPeople(title: String, undo: String, verb: String, names: () -> List<String>, set: (String, Boolean) -> Unit) {
        val list = names()
        val dialog = Sheet(this, theme)
            .setPositiveButton("Add someone") { _, _ -> addPerson(verb, set) }
            .setNegativeButton("Close", null)
        if (list.isEmpty()) {
            dialog.setTitle(title).setMessage("Tap $verb on someone's profile, hold a username on any page, or add a name here.")
        } else {
            dialog.setTitle("Tap a name to $undo").setItems(list.toTypedArray()) { _, i ->
                set(list[i], false)
                draw()
            }
        }
        dialog.show()
    }

    /** Everyone you hide, each with the boxes to change it. */
    private fun drawHidden(list: LinearLayout) {
        list.note(
            "People you hide disappear from this app, everywhere or only in the places you pick. They are not told, and they can still see and message you. " +
                "Someone may only bother you in the trollbox and still sell useful things."
        )
        list.row("Hide someone", "Type a username, then pick where.") { addHidden() }
        val many = prefs.hidden.size
        if (many > 1) list.row("Show everyone again", "Empties this list.") {
            ask("Show all $many people again?", "You see everything they write and sell again, and this list is empty afterwards. There is no undo, so you would have to hide each of them again.", "Show everyone") {
                prefs.unhideAll()
                draw()
            }
        }
        prefs.hidden.sortedBy { it.lowercase() }.forEach { name ->
            list.addView(LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                background = box(theme.surface, theme.surface)
                setPadding(0, dp(4), 0, 0)
                row(name, null, extra = button("Show again", "Show $name again everywhere") { showAgain(name) }) { open(name) }
                row("What is hidden", Place.summary(prefs.placesHidden(name))) { Hiding.ask(this@SettingsActivity, prefs, name, this@SettingsActivity::draw) }
            }, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT).apply { bottomMargin = dp(8) })
        }
    }

    private fun showAgain(name: String) = Hiding.set(this, prefs, name, emptySet(), ::draw)

    /** Their profile, in the app. */
    private fun open(name: String) = startActivity(
        Intent(Intent.ACTION_VIEW, "${Alerts.SITE}/user/$name/".toUri(), this, MainActivity::class.java)
    )

    private fun addHidden() = addPerson("Hide") { name, _ -> Hiding.ask(this, prefs, name, ::draw) }

    private fun addPerson(verb: String, set: (String, Boolean) -> Unit) {
        val input = EditText(this).apply {
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS
            hint = "Username"
        }
        Sheet(this, theme)
            .setTitle("$verb someone")
            .setView(padded(input))
            .setPositiveButton(verb) { _, _ ->
                val name = input.text.toString().trim().removePrefix("@")
                if (name.matches(Regex("[A-Za-z0-9_]{1,40}"))) set(name, true) else toast("That is not a username")
                draw()
            }
            .setNegativeButton("Cancel", null)
            .show()
    }

    // ---- pages -------------------------------------------------------------------------------------

    private fun drawBrowsing(list: LinearLayout) {
        list.toggle("Hide sellers gone for 30 days", "In lists and search: listings of sellers who have not been online for 30 days. Looks up each seller once while you scroll, which uses a little data.", prefs.hideGone) {
            prefs.hideGone = it
        }
        list.toggle("Hide listings older than 30 days", "In lists and search, by the date they were posted. Reads those dates once, under 1 MB. Boosted listings stay.", prefs.hideOld) {
            prefs.hideOld = it
        }
        list.toggle(
            "Instant back", "Keeps the last pages you came from ready, so going back shows them at once, right where you were. Uses more memory. Off loads them again, like the website.", prefs.keepPages
        ) { prefs.keepPages = it }
        list.toggle("Pull down to refresh", "At the top of any page, drag down and let go to load it again. Not in chats, where dragging down shows older messages.", prefs.pullRefresh) {
            prefs.pullRefresh = it
        }

        list.heading("Listings without a photo")
        list.row("Show instead of the gray picture", "${PHOTOS.getValue(prefs.noPhoto)}. A drawing for each kind of listing, another one every time a page loads. It has its own setting, so it does not change with your theme. An offer you open stays as it is.") {
            choose("Listings without a photo", PHOTOS.toList(), prefs.noPhoto) { prefs.noPhoto = it }
        }
        if (prefs.noPhoto != "site") list.addView(drawings())

        list.heading("On the homepage, hide")
        list.toggle("Banner", "The artwork and sponsor at the top.", prefs.hideBanner) { prefs.hideBanner = it }
        list.toggle(
            "Shop with Monero and the category icons", "The heading \"Shop with Monero\" and the row of icons under it.", prefs.hideCategories
        ) { prefs.hideCategories = it }
        list.toggle("Buy & Sell, Map and Forum buttons", "The row of buttons under the icons. The forum is in the parrot menu too.", prefs.hideButtons) { prefs.hideButtons = it }
        list.toggle("Ad line under the buttons", "The one line of text there, whoever advertises in it.", prefs.hideAd) { prefs.hideAd = it }
        list.toggle("Featured section", "The block with listings that sellers paid to boost. They still show in search.", prefs.hideFeatured) { prefs.hideFeatured = it }
        list.toggle("Lines under the headings", "The small lines under the headings, like \"Buy and sell products and services peer-to-peer with Monero\".", prefs.hideSubtitles) {
            prefs.hideSubtitles = it
        }

        list.heading("Writing")
        list.toggle("Bigger writing box", "The box you write in opens tall and grows with your text, for new forum posts, replies, edits and listings. Comments grow too. Off keeps the site's small box.", prefs.tallBox) {
            prefs.tallBox = it
        }
        list.toggle(
            "Keep drafts", "Half written forum posts and listings come back when you open the same form again, even after closing the app. They stay on this phone for two weeks at most.", prefs.keepDrafts
        ) { prefs.keepDrafts = it }
        list.toggle(
            "Keep listing photos", "When you create a listing: tells you what is missing before you publish, and puts your photos back if the site refuses the listing.", prefs.keepPhotos
        ) { prefs.keepPhotos = it }

        list.heading("Forum")
        list.toggle(
            "Forum search button", "At the top of forum pages. The search is also in the parrot menu. It downloads the forum once, about 8 MB, and asks before it starts.", prefs.forumSearch
        ) { prefs.forumSearch = it }
        list.toggle("Update the forum search daily", "Gets new posts once a day on wifi, so the search is ready when you open it. Off gets them when you open the search.", prefs.forumDaily) {
            prefs.forumDaily = it
            ForumWorker.planDaily(this, it)
        }
        list.accountToggle(
            "Vote and subscribe in place", "The page stays where it is, and only the numbers change. Votes on listings too. Off loads the whole page again after each press, like the website.", prefs.quietVotes
        ) { prefs.quietVotes = it }
        list.toggle("Links on post numbers", "Tap the #123 in the corner of a forum post to open that post's own address. Hold it to copy the link.", prefs.postLinks) { prefs.postLinks = it }

        list.heading("Trollbox")
        list.toggle(
            "Open the trollbox fullscreen", "As soon as you open it. Off opens it small, and the arrows in its top bar make it fill the screen. Back makes it small again.", prefs.trollboxFull
        ) { prefs.trollboxFull = it }
    }

    // ---- chats and orders --------------------------------------------------------------------------

    /**
     * A few of the pictures you picked. Android can't draw this kind of file itself, so it is a small page without any scripts.
     * Kept, because this screen is drawn again after every tap.
     */
    private fun drawings(): View {
        val wish = prefs.noPhoto
        samples?.takeIf { it.first == wish }?.second?.let { old ->
            (old.parent as? ViewGroup)?.removeView(old)
            return old
        }
        val look = if ("dark" in wish) "night" else "light"
        val names = if (wish.startsWith("cameras")) (1..5).map { "camera_${it}_$look.webp" }
        else listOf("camera_1_$look.webp") + listOf("hire", "work", "auction", "xmr").mapIndexed { i, kind -> "${kind}_${i + 1}_$look.svg" }
        val pictures = names.joinToString("") { name ->
            val type = if (name.endsWith("svg")) "svg+xml" else "webp"
            "<img alt='' src='data:image/$type;base64,${Base64.encodeToString(assets.open("photos/$name").use { it.readBytes() }, Base64.NO_WRAP)}'>"
        }
        val page = "<style>body{margin:0;display:flex;gap:6px}img{flex:1;min-width:0;height:56px;object-fit:cover;border-radius:6px}</style>$pictures"
        return WebView(this).apply {
            setBackgroundColor(Color.TRANSPARENT)
            isVerticalScrollBarEnabled = false
            importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
            loadData(Base64.encodeToString("<meta name=viewport content='width=device-width'>$page".toByteArray(), Base64.NO_WRAP), "text/html", "base64")
            layoutParams = LinearLayout.LayoutParams(MATCH_PARENT, dp(58)).apply { bottomMargin = dp(8) }
            samples = wish to this
        }
    }

    private fun drawMessages(list: LinearLayout) {
        list.accountToggle("Reconnect chats", "When the messenger or trollbox loses its connection, it comes back by itself once you use the page again. Off works like the website.", prefs.reconnect) {
            prefs.reconnect = it
        }
        list.accountToggle(
            "Clear the red dot for messages you read",
            "The website does not report messages that arrive while their chat is open, so the red dot can stay after you read them. " +
                "With this on they are reported as read, and the dot goes away once nothing is unread.",
            prefs.readNow,
        ) { prefs.readNow = it }
        list.toggle("Saved replies button", "Above the message box in a chat. Tap it to fill in a message you wrote before. You still press send yourself.", prefs.showReplies) {
            prefs.showReplies = it
        }
        if (prefs.showReplies) {
            val replies = prefs.replies.size
            list.row("Edit saved replies", if (replies == 0) "None yet. For example: Yes, still available. Ships within 2 days." else "$replies saved") { Replies(this, prefs, ::draw).manage() }
        }
        val instant = Schedule.INSTANT in prefs.speeds
        val auto = when {
            !prefs.autoReply -> "Off. Answers new messages in your name while you are away, with a text you write. Needs Instant messages."
            !instant -> "On, but it only works with Instant messages. Pick that speed under Alerts."
            else -> "On" + (if (prefs.bySchedule) ", during hours with Instant messages" else "") + ": ${prefs.autoReplyText}" + if (prefs.lastAutoReply == 0L) "" else
                "\nLast sent ${java.text.DateFormat.getDateTimeInstance(java.text.DateFormat.SHORT, java.text.DateFormat.SHORT).format(prefs.lastAutoReply)}"
        }
        list.accountRow("Auto reply", auto) { editAutoReply() }
        list.accountToggle("Clear all button", "At the top of the list that opens when you tap the bell. Marks everything in it as read on the site.", prefs.clearButton) {
            prefs.clearButton = it
        }
        list.toggle(
            "Copy part of an order note",
            "When someone leaves a note on an order, the website always copies all of it. With this on, hold a word, like a tracking number, and copy only that. " +
                "Addresses and codes that stand alone, and encrypted messages, are still copied whole.",
            prefs.partialCopy,
        ) { prefs.partialCopy = it }
        list.toggle("Names for screen readers", "If you use TalkBack: it reads out the messenger's buttons, chats and messages by name. You notice nothing otherwise.", prefs.access) {
            prefs.access = it
        }
    }

    private fun editAutoReply() {
        val input = EditText(this).apply {
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_MULTI_LINE or InputType.TYPE_TEXT_FLAG_CAP_SENTENCES
            minLines = 3
            hint = "Thanks for your message! I am away and will answer within a day."
            filters = arrayOf(InputFilter.LengthFilter(2000)) // the site's own limit
            setText(prefs.autoReplyText)
        }
        val dialog = Sheet(this, theme)
            .setTitle("Auto reply")
            .setMessage(
                "The app sends this in your name when someone messages you. Each person gets it once in ${AutoReply.AGAIN_HOURS} hours at most, " +
                    "and nobody does until ${AutoReply.AFTER_USE_MINUTES} minutes after you last used the messenger here. Groups and people whose private messages you hide " +
                    "never get it.\n\nIt needs Instant messages, and your phone has to be on and online."
            )
            .setView(padded(input))
            .setPositiveButton("Turn on") { _, _ ->
                prefs.autoReplyText = input.text.toString().trim()
                prefs.autoReply = prefs.autoReplyText.isNotEmpty()
                draw()
            }
            .setNegativeButton("Cancel", null)
        if (prefs.autoReply) dialog.setNeutralButton("Turn off") { _, _ ->
            prefs.autoReply = false
            draw()
        }
        dialog.show()
    }

    // ---- icons and themes --------------------------------------------------------------------------

    private fun shownGroup(groups: List<Group>) = group?.takeIf { it in groups } ?: prefs.theme.group.takeIf { it in groups } ?: groups.first()

    private fun drawSchemes(list: LinearLayout) {
        list.note("These only change colors. Tap one to use it. Hold it, or tap the gear on the one in use, to change its colors, text size, corners and more. A dot marks the ones you changed.")
        val schemes = prefs.themes.filter { it.season == null }.groupBy { it.group }
        schemes.getValue(shownGroup(schemes.keys.sorted())).chunked(2).forEach { list.addView(themeCards(it)) }
        drawReset(list)
    }

    private fun drawScenes(list: LinearLayout) {
        list.note("Colors plus something going on behind and around the page: the Anonymous mask, code rain, falling snow, bats and more. Tap one to use it. Hold one to choose what shows.")
        prefs.themes.filter { it.season != null }.chunked(2).forEach { list.addView(themeCards(it)) }
        drawReset(list)
    }

    private fun drawReset(list: LinearLayout) {
        if (prefs.anyThemeChanged) list.row("Reset all themes", "Puts every one back to how it came. Copies you saved stay.") {
            ask("Reset all of them?", "Everything you changed about any color scheme or scene goes away. Only the copies you saved stay.", "Reset") {
                prefs.resetAllThemes()
                draw()
            }
        }
    }

    private fun drawIcons(list: LinearLayout) {
        AppIcon.entries.groupBy { it.set }.forEach { (set, icons) ->
            list.note(set)
            icons.chunked(4).forEach { list.addView(iconRow(it)) }
        }
        if (BuiltInIcon.possible) drawBuiltIn(list) else list.note("Alerts use the shape and color of the icon you pick.")
    }

    /** Older phones only take the shape and color of the picked icon for alerts. Newer ones use the icon they have for the app. */
    private fun drawBuiltIn(list: LinearLayout) {
        val now = BuiltInIcon.current(this).run { "$set, ${title.lowercase()}" }
        list.toggle(
            "Use it on alerts too",
            "Newer phones, from about Android 16 on, put the icon that is built into the app on alerts. This changes that one too, and the one in Android's settings. " +
                "For that, Android installs a tiny piece of this app again. It is in the app already, so nothing is downloaded. " +
                "It takes a few seconds. The app may close, and open alerts may go away. A new alert tells you when it is done. Your settings and login stay.",
            prefs.iconOnAlerts,
        ) {
            prefs.iconOnAlerts = it
            if (it) builtIn()
        }
        val step = BuiltInIcon.step.value
        when {
            step is BuiltInIcon.Step.Working || step is BuiltInIcon.Step.Confirm -> list.row("Changing the icon on alerts", "The app may close. If nothing happens for a minute, tap here to start over.") { builtIn() }
            BuiltInIcon.late(this) -> list.row(
                "Alerts still use another one: $now",
                (if (step is BuiltInIcon.Step.Failed) "It did not work: ${step.why}. " else "") + "Tap to change it.",
            ) { builtIn() }
            !prefs.iconOnAlerts -> list.note("On newer phones, alerts now use: $now.")
        }
    }

    private val allowInstall = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) {
        if (packageManager.canRequestPackageInstalls()) builtIn() else notOnAlerts()
    }

    /** Said no, so it does not ask again with every icon. */
    private fun notOnAlerts() {
        prefs.iconOnAlerts = false
        draw()
    }

    /** Gives Android the picked icon, if it does not have it yet. */
    private fun builtIn() {
        if (!BuiltInIcon.late(this)) return draw()
        if (packageManager.canRequestPackageInstalls()) {
            lifecycleScope.launch { BuiltInIcon.change(applicationContext) }
            return
        }
        ask(
            "Use it on alerts too",
            "Android wants you to allow this once. On the next page turn on the switch or pick Always allow, then go back. The icon changes by itself. " +
                "It is the same permission that updates need.",
            "Go there",
            no = ::notOnAlerts,
        ) {
            try {
                allowInstall.launch(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, "package:$packageName".toUri()))
            } catch (e: ActivityNotFoundException) {
                toast("Your phone has no page to allow it")
                notOnAlerts()
            }
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (page != SettingsPage.ICON) return
        lifecycleScope.launch {
            repeatOnLifecycle(Lifecycle.State.RESUMED) {
                BuiltInIcon.step.collect { step ->
                    if (step is BuiltInIcon.Step.Confirm) {
                        BuiltInIcon.step.value = BuiltInIcon.Step.Working // asked once
                        startActivity(step.question)
                    }
                    draw()
                }
            }
        }
    }

    private fun iconRow(icons: List<AppIcon>): View {
        val current = AppIcon.current(this)
        val line = LinearLayout(this)
        icons.forEach { icon ->
            val selected = icon == current
            line.addView(LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                gravity = Gravity.CENTER_HORIZONTAL
                setPadding(dp(4), dp(10), dp(4), dp(8))
                background = box(theme.surface, if (selected) theme.accent else theme.surface)
                contentDescription = "${icon.set}, ${icon.title}" + if (selected) ", selected" else ""
                addView(ImageView(context).apply { setImageResource(icon.image) }, LinearLayout.LayoutParams(dp(52), dp(52)))
                addView(TextView(context).apply {
                    text = icon.title
                    textSize = 12f
                    gravity = Gravity.CENTER
                    maxLines = 1
                    setTextColor(theme.text)
                }, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT).apply { topMargin = dp(6) })
                setOnClickListener {
                    if (selected) return@setOnClickListener
                    icon.use(this@SettingsActivity)
                    toast("Your home screen may take a few seconds to show the new icon")
                    draw()
                    builtIn()
                }
            }, LinearLayout.LayoutParams(0, WRAP_CONTENT, 1f).apply {
                marginEnd = dp(3)
                marginStart = dp(3)
                bottomMargin = dp(6)
            })
        }
        return line
    }

    /** Up to two theme cards side by side, each drawn in its own colors. */
    private fun themeCards(items: List<ShellTheme>): View {
        val line = LinearLayout(this)
        items.forEachIndexed { i, item ->
            val selected = prefs.themeId == item.id
            val changed = item.changes.isNotEmpty() && !prefs.isCopy(item.id)
            val card = LinearLayout(this).apply {
                gravity = Gravity.CENTER_VERTICAL
                setPadding(dp(12), dp(10), if (selected) dp(2) else dp(12), dp(10))
                background = if (selected) box(item.bg, theme.text, 3)
                else box(item.bg, ColorUtils.blendARGB(item.bg, item.text, 0.25f), 1)
                contentDescription = item.name + (if (selected) ", selected" else "") + if (changed) ", changed by you" else ""
                val texts = LinearLayout(context).apply { orientation = LinearLayout.VERTICAL }
                texts.addView(TextView(context).apply {
                    text = if (changed) "${item.name}  •" else item.name
                    textSize = 15f
                    setTextColor(item.text)
                    maxLines = 1
                })
                val bar = LinearLayout(context)
                bar.addView(View(context).apply { background = box(item.surface, item.surface) },
                    LinearLayout.LayoutParams(0, dp(16), 2f))
                bar.addView(View(context).apply { background = box(item.accent, item.accent) },
                    LinearLayout.LayoutParams(0, dp(16), 1f).apply { marginStart = dp(6) })
                texts.addView(bar, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT).apply { topMargin = dp(8) })
                addView(texts, LinearLayout.LayoutParams(0, WRAP_CONTENT, 1f))
                if (selected) addView(symbol(R.drawable.ic_gear, item.text, "Change ${item.name}") { ThemeActivity.open(context, item.id) })
                setOnClickListener {
                    prefs.themeId = item.id
                    draw()
                }
                setOnLongClickListener {
                    ThemeActivity.open(context, item.id)
                    true
                }
            }
            line.addView(card, LinearLayout.LayoutParams(0, MATCH_PARENT, 1f).apply {
                bottomMargin = dp(8)
                if (i > 0) marginStart = dp(8)
            })
        }
        // As tall as the card beside it: a height of its own would decide the height of the row, and hide the card.
        if (items.size == 1) line.addView(View(this), LinearLayout.LayoutParams(0, MATCH_PARENT, 1f).apply { marginStart = dp(8) })
        return line
    }

    // ---- helpers -------------------------------------------------------------------------------------

    /** True if the permission dialog had to be shown. */
    private fun askForNotifications(): Boolean {
        if (Build.VERSION.SDK_INT < 33) return false
        if (checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED) return false
        if (shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS)) {
            // Denied before: Android may not ask again, so go to the switch itself.
            startActivity(
                Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, "package:$packageName".toUri())
            )
        } else {
            askNotifications.launch(Manifest.permission.POST_NOTIFICATIONS)
        }
        return true
    }

    companion object {
        const val PAGE = "page"

        private const val LEFT_ALONE = "\n\nOff, because you keep your account out of this. Tap to get to the switch, it is under Dev."

        /** For Prefs.noPhoto, in the order they are offered. */
        private val PHOTOS = mapOf(
            "dark" to "Our set, dark", "light" to "Our set, light", "cameras" to "AilliA's images only", "cameras_dark" to "AilliA's images only, dark",
            "site" to "The site's gray picture",
        )

        /** The lines of tell.js, each with its title and what it says. */
        private val TELLS = listOf(
            Triple("reconnect", "Chats that got reconnected", "When the site closed the connection of the messenger or the trollbox, and the app opened it again."),
            Triple("read", "Messages reported as read", "When the app told the site that you read a chat, so the red dot can go."),
            Triple("hidden", "What is hidden on a page", "How many things by people you hide, and how many stale listings."),
            Triple("votes", "Votes and subscriptions", "When one was sent without loading the page again."),
            Triple("drafts", "Drafts that came back", "When a form you left half written was filled in again."),
            Triple("photos", "Listings without a photo", "How many got a drawing."),
            Triple("checks", "Checks", "When a check for news ran, and what it found."),
        )
    }
}
