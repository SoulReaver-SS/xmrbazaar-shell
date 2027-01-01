package app.bazaarshell

import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInstaller
import android.os.Build
import androidx.core.content.IntentCompat
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL

/**
 * Finds newer versions of the app and installs them. They are published on GitHub, which it asks once a day, unless you turn
 * that off, and when you press Check for updates. Nothing gets installed before you press Update.
 */
object Updates {
    private const val RELEASES = "SoulReaver-SS/xmrbazaar-shell/releases/latest"
    const val PAGE = "https://github.com/$RELEASES"
    private const val ANSWER = PAGE
    const val FILE = "$PAGE/download/xmrbazaar-shell.apk"
    private const val DAY = 24 * 3_600_000L
    private val NUMBER = Regex("\\d+(\\.\\d+)+")

    /** How far an update is. */
    sealed interface Step {
        object None : Step
        class Loading(val percent: Int) : Step
        /** Android wants to ask you first. */
        class Confirm(val question: Intent) : Step
        object Installing : Step
        class Failed(val why: String) : Step
    }
    val step = MutableStateFlow<Step>(Step.None)

    // Goes on when you leave the screen.
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private var job: Job? = null
    val busy get() = job?.isActive == true || step.value is Step.Installing

    /** The number in a version's name, as in v0.1.46-alpha. */
    fun number(name: String): String? = NUMBER.find(name)?.value

    fun isNewer(latest: String, mine: String): Boolean {
        val a = latest.split('.').map(String::toInt)
        val b = mine.split('.').map(String::toInt)
        val at = a.indices.firstOrNull { a[it] != b.getOrElse(it) { 0 } } ?: return false
        return a[at] > b.getOrElse(at) { 0 }
    }

    fun mine(context: Context): String = number(context.packageManager.getPackageInfo(context.packageName, 0).versionName.orEmpty()) ?: "0"

    /** The version that is out, or null while you have the newest one. */
    fun waiting(context: Context, prefs: Prefs): String? = prefs.versionOut?.takeIf { isNewer(it, mine(context)) }

    /**
     * Alerts once about each version.
     * @param now you pressed the button, so it asks in any case and needs no alert
     * @return what it found, or null when it did not ask
     */
    suspend fun look(context: Context, now: Boolean = false): String? {
        val prefs = Prefs(context)
        val time = System.currentTimeMillis()
        if (!now && (!prefs.newVersion || time - prefs.versionAsked in 0 until DAY)) return null
        prefs.versionAsked = time // first, so a failure is not repeated at every check
        val mine = mine(context)
        val latest = try {
            withContext(Dispatchers.IO) { ask() }
        } catch (e: IOException) {
            Logbook.wrong(context, "when asking GitHub for a new version", e)
            return "Could not ask GitHub (${e.message ?: e.javaClass.simpleName})."
        }
        prefs.versionOut = latest
        if (!isNewer(latest, mine)) return "You have the newest version, $mine."
        if (prefs.versionTold != latest) {
            if (!now) Alerts.newVersion(context, latest, mine)
            prefs.versionTold = latest
        }
        return "Version $latest is out. You have $mine."
    }

    /** A request that says nothing about you. */
    private fun open(address: String) = (URL(address).openConnection() as HttpURLConnection).apply {
        connectTimeout = 20_000
        readTimeout = 20_000
        // Android would send the model of your phone here.
        setRequestProperty("User-Agent", "xmrbazaar-shell")
    }

    /**
     * The address of the newest release leads on to the one with its number. GitHub also has an answer made for programs, but
     * only 60 an hour for one internet address, which people behind a VPN or Tor share with many others.
     */
    private fun ask(): String {
        var address = ANSWER
        repeat(4) { // more than one step when the project got another name
            val connection = open(address).apply { instanceFollowRedirects = false }
            try {
                val next = connection.getHeaderField("Location") ?: throw IOException("HTTP ${connection.responseCode}")
                number(next.substringAfterLast("/tag/", ""))?.let { return it }
                address = URL(URL(address), next).toString()
            } finally {
                connection.disconnect()
            }
        }
        throw IOException("no version in the answer")
    }

    // ---- installing ------------------------------------------------------------------------------

    /** Downloads the newest version and hands it to Android, which only takes it with the same signature as this one. */
    fun install(context: Context) {
        if (job?.isActive == true) return
        val app = context.applicationContext
        step.value = Step.Loading(0)
        job = scope.launch {
            try {
                download(app)
            } catch (e: Exception) { // no connection, no space, or Android refuses
                Logbook.wrong(app, "when updating", e)
                Prefs(app).updating = false
                val why = e.message ?: e.javaClass.simpleName
                step.value = Step.Failed(if (e is IOException) "the download stopped ($why)" else why)
            }
        }
    }

    /** Goes straight into Android's installer. Android only installs it when it is signed with the same key as this app. */
    private fun download(context: Context) {
        val installer = context.packageManager.packageInstaller
        installer.mySessions.forEach { runCatching { installer.abandonSession(it.sessionId) } } // from a try that was cut off
        val connection = open(FILE).apply { setRequestProperty("Accept-Encoding", "identity") }
        try {
            if (connection.responseCode != 200) throw IOException("HTTP ${connection.responseCode}")
            val size = connection.contentLengthLong
            val id = installer.createSession(PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL).apply {
                setAppPackageName(context.packageName)
                // An app may update itself without another question from Android 12 on. Older ones ask.
                if (Build.VERSION.SDK_INT >= 31) setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED)
            })
            try {
                installer.openSession(id).use { session ->
                    session.openWrite("app.apk", 0, size).use { out ->
                        connection.inputStream.use { from ->
                            val some = ByteArray(64 * 1024)
                            var done = 0L
                            while (true) {
                                val count = from.read(some)
                                if (count < 0) break
                                out.write(some, 0, count)
                                done += count
                                val percent = if (size > 0) (done * 100 / size).toInt() else 0
                                if ((step.value as? Step.Loading)?.percent != percent) step.value = Step.Loading(percent)
                            }
                            if (size > 0 && done != size) throw IOException("the download was cut off")
                        }
                        session.fsync(out)
                    }
                    BuiltInIcon.addTo(session, "app.apk", context)
                    step.value = Step.Installing
                    Prefs(context).updating = true
                    session.commit(answerTo(context, id, UpdateReceiver::class.java).intentSender)
                }
            } catch (e: Exception) {
                runCatching { installer.abandonSession(id) }
                throw e
            }
        } finally {
            connection.disconnect()
        }
    }

    // Android fills in how it went, so it has to be allowed to change this one.
    fun answerTo(context: Context, id: Int, receiver: Class<out BroadcastReceiver>) = PendingIntent.getBroadcast(
        context, id, Intent(context, receiver),
        PendingIntent.FLAG_UPDATE_CURRENT or if (Build.VERSION.SDK_INT >= 31) PendingIntent.FLAG_MUTABLE else 0
    )

    /** Android's reasons in plain words. */
    fun why(status: Int, answer: Intent) = when (status) {
        PackageInstaller.STATUS_FAILURE_ABORTED -> "it was canceled"
        PackageInstaller.STATUS_FAILURE_STORAGE -> "your phone has no space left"
        PackageInstaller.STATUS_FAILURE_BLOCKED -> "your phone blocked it"
        else -> answer.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE) ?: "Android did not say why"
    }
}

/** Android says how the installation goes. When it works, the app is closed before this could tell. */
class UpdateReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val status = intent.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE)
        if (status == PackageInstaller.STATUS_SUCCESS) return
        if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
            IntentCompat.getParcelableExtra(intent, Intent.EXTRA_INTENT, Intent::class.java)?.let { Updates.step.value = Updates.Step.Confirm(it) }
            return
        }
        Prefs(context).updating = false
        Updates.step.value = Updates.Step.Failed(
            when (status) {
                PackageInstaller.STATUS_FAILURE_CONFLICT, PackageInstaller.STATUS_FAILURE_INCOMPATIBLE ->
                    "the new version does not fit this one. That happens when you built the app yourself"
                else -> Updates.why(status, intent)
            }
        )
    }
}
