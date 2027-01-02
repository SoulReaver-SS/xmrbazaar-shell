package app.bazaarshell

import android.app.ActivityManager
import android.app.NotificationManager
import android.app.usage.UsageStatsManager
import android.content.Context
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.webkit.WebView
import androidx.core.app.NotificationManagerCompat
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.concurrent.Callable
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit

/**
 * What the app does in the background, line by line, to find out why an alert came late or not at all. Off until you turn it
 * on under Alerts, and it stays on the phone until you take it out yourself.
 *
 * It must be safe to show to a stranger. So nothing in it says who wrote, what they wrote, your name, what an order is about
 * or how to log in as you. Callers only pass on what kind of thing it was, and [clean] is for text that others wrote.
 *
 * What went wrong has the word ERROR in its line, with the place in our code, see [Faults]. The same one again is only counted.
 */
object Logbook {
    private const val MOST = 800_000L // bytes, about a month of checks every 15 minutes
    const val SHORT = 60_000 // characters. Android refuses to hand over much more to another app at once.
    private val writer = Executors.newSingleThreadExecutor()
    @Volatile private var on: Boolean? = null

    private val faults = Faults.Counter()

    private fun isOn(context: Context) = on ?: Prefs(context).keepLog.also { on = it }

    private fun file(context: Context) = File(context.filesDir, "log.txt")
    private fun time(at: Long, pattern: String = "yyyy-MM-dd HH:mm:ss.SSS") = SimpleDateFormat(pattern, Locale.US).format(Date(at))

    fun add(context: Context, text: String) {
        if (!isOn(context)) return
        val app = context.applicationContext
        val line = "${time(System.currentTimeMillis())}  $text\n"
        writer.execute {
            runCatching {
                val file = file(app)
                file.appendText(line)
                if (file.length() > MOST) file.writeText(file.readText().takeLast((MOST / 2).toInt()).substringAfter('\n'))
            }
        }
    }

    /** Something that went wrong. @param where what we were doing */
    fun wrong(context: Context, where: String, error: Throwable) {
        if (isOn(context)) wrong(context, "$where: ${Faults.why(error)}")
    }

    fun wrong(context: Context, text: String) {
        if (isOn(context)) faults.line("${Faults.WRONG} $text")?.let { add(context, it) }
    }

    /** The app is about to close, so this waits until the line is in the file. */
    fun crash(context: Context, error: Throwable) {
        if (!isOn(context)) return
        add(context, "${Faults.WRONG} the app crashed: ${Faults.why(error)}")
        writer.submit(Runnable {}).get(2, TimeUnit.SECONDS)
    }

    fun turn(context: Context, to: Boolean) {
        if (!to) add(context, "log turned off")
        Prefs(context).keepLog = to
        on = to
        if (to) add(context, "log turned on")
    }

    fun clear(context: Context) {
        faults.clear()
        writer.execute { file(context.applicationContext).delete() }
    }

    /** Everything in it, after what is still being written. */
    private fun read(context: Context): String = writer.submit(Callable { file(context).takeIf { it.exists() }?.readText().orEmpty() }).get()

    fun lines(context: Context): Int = read(context).count { it == '\n' }

    /** With how the phone and the alerts are set up right now, which is often the answer. @param most characters of the log, the newest */
    fun export(context: Context, most: Int = Int.MAX_VALUE): String {
        val log = read(context)
        val part = if (log.length > most) "(older lines left out)\n" + log.takeLast(most).substringAfter('\n') else log
        val (kinds, times) = faults.count()
        val wrong = "went wrong: ${log.lineSequence().count { it.drop(25).startsWith(Faults.WRONG) }} lines in all of the log. Look for the word ${Faults.WRONG}\n" +
            (if (times > kinds) "since the app started, $times times, and more than once:\n${faults.repeated().joinToString("\n") { "  $it" }}\n" else "")
        return setup(context) + wrong + "\n" + part.ifEmpty { "(nothing written down yet)\n" }
    }

    /** Which page, without what comes after its kind: that can be a name or an order. */
    fun page(link: String): String = Uri.parse(link).pathSegments.firstOrNull()?.let { "/$it/" } ?: "/"

    /** Something the site or Google said. Anything long enough to be a key or an id is cut out. */
    fun clean(text: String): String = Faults.clean(text)

    /** Why something may be slow right now. */
    fun asleep(context: Context): String = context.getSystemService(PowerManager::class.java).run {
        (if (isDeviceIdleMode) ", the phone is asleep" else "") + (if (isPowerSaveMode) ", battery saver is on" else "")
    }

    private fun setup(context: Context): String {
        val prefs = Prefs(context)
        val power = context.getSystemService(PowerManager::class.java)
        val manager = context.getSystemService(NotificationManager::class.java)
        val now = System.currentTimeMillis()
        fun yes(value: Boolean) = if (value) "yes" else "no"
        fun minutes(value: Int) = if (value == Schedule.OFF) "off" else if (value == Schedule.INSTANT) "instant" else "every $value min"
        fun ago(at: Long) = if (at == 0L) "never" else "${time(at, "MM-dd HH:mm:ss")} (${(now - at) / 60_000} min ago)"
        fun packageVersion(name: String) = runCatching { context.packageManager.getPackageInfo(name, 0).versionName }.getOrNull() ?: "not there"
        val push = prefs.push
        val pushes = prefs.pushes
        val muted = manager.notificationChannels.filter { it.importance == NotificationManager.IMPORTANCE_NONE }.map { it.name }
        return buildString {
            appendLine("XmrBazaar Shell++ ${Updates.mine(context)}, log taken out ${time(now)}, times are this phone's")
            appendLine("phone: ${Build.MANUFACTURER} ${Build.MODEL}, Android ${Build.VERSION.RELEASE} (${Build.VERSION.SDK_INT}), web view ${WebView.getCurrentWebViewPackage()?.versionName}, Play services ${packageVersion("com.google.android.gms")}")
            appendLine("our code on the pages: ${if (prefs.jsFree) "none, JavaScript-free mode is on" else if (Wall.isUp(prefs)) "behind the wall" else "among the site's scripts, the wall is ${if (!Wall.possible()) "not possible here" else if (Wall.failed) "down because it did not work" else "off"}"}")
            appendLine("alerts allowed: ${yes(NotificationManagerCompat.from(context).areNotificationsEnabled())}, kinds switched off in Android: ${muted.ifEmpty { listOf("none") }.joinToString()}")
            append("battery: app may run in the background: ${yes(Watchdog.isExempt(context))}, battery saver: ${yes(power.isPowerSaveMode)}")
            if (Build.VERSION.SDK_INT >= 28) {
                append(", restricted: ${yes(context.getSystemService(ActivityManager::class.java).isBackgroundRestricted)}")
                append(", standby bucket: ${context.getSystemService(UsageStatsManager::class.java).appStandbyBucket}")
            }
            appendLine()
            appendLine("own checks: ${if (prefs.bySchedule) "by the hour, now ${minutes(prefs.speed)}" else minutes(prefs.allDaySpeed)}, clock right now: ${minutes(prefs.pace)}, last check ${ago(prefs.lastRun)}, last look at the account ${ago(prefs.lastFull)}")
            if (prefs.nativePush) {
                appendLine(
                    "native notifications: ${if (prefs.pushWorks) "signed up" else "not working, ${push?.trouble?.name?.lowercase() ?: "signing up"} ${clean(push?.detail.orEmpty())}"} since ${ago(push?.since ?: 0)}, " +
                        "last talked to the site's push server ${ago(push?.asked ?: 0)}, address from Google ${ago(push?.addressAt ?: 0)}"
                )
                appendLine(
                    "arrived from the site: ${pushes.came}, last ${ago(pushes.last)}, alerts this way: ${pushes.pushed}, only found by the backup check: ${pushes.missed}, " +
                        "last test asked for ${ago(pushes.testAt)}"
                )
                appendLine("backup check: ${minutes(prefs.backupEvery)}, check after closing the site: ${yes(prefs.checkAfter)}")
            } else appendLine("native notifications: off")
            appendLine(
                "following ${prefs.followed.size}, watching for ${prefs.searches.size}, wishlist prices: ${yes(prefs.watchPrices)}, reminders: ${minutes(prefs.remindEvery)}, " +
                    "quiet hours: ${yes(prefs.quiet != null)}, message alerts say: ${listOf("that", "who", "who and what")[prefs.messageDetail]}"
            )
        }
    }
}
