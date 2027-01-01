package app.bazaarshell

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInstaller
import android.os.Build
import androidx.core.content.IntentCompat
import androidx.work.CoroutineWorker
import androidx.work.ExistingWorkPolicy
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.util.concurrent.TimeUnit
import java.util.zip.ZipInputStream

/**
 * The icon Android itself has for the app. Newer phones put it on alerts, and it only changes when Android installs something.
 * So the app carries a tiny piece of itself for every icon and hands Android the one you picked. Nothing is downloaded for it.
 * How the pieces are made: buildSrc/src/main/java/IconPieces.java
 */
object BuiltInIcon {
    /** Older phones would ask you every time, and do not use it for alerts. */
    val possible = Build.VERSION.SDK_INT >= 31

    /** What you should see on the settings page. */
    sealed interface Step {
        /** Nothing going on. */
        object None : Step
        /** Android is at it. */
        object Working : Step
        /** Android wants to ask you first. */
        class Confirm(val question: Intent) : Step
        /** With the reason, in words for people. */
        class Failed(val why: String) : Step
    }
    val step = MutableStateFlow<Step>(Step.None)
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)

    /** The one Android has now. */
    fun current(context: Context): AppIcon {
        val image = context.packageManager.getApplicationInfo(context.packageName, 0).icon
        return AppIcon.entries.firstOrNull { it.image == image } ?: AppIcon.Pirate
    }

    /** It should be the icon you picked, but is not yet. */
    fun late(context: Context) = possible && Prefs(context).iconOnAlerts && current(context) != AppIcon.current(context)

    /** The build names each piece after the picture it switches to, see IconPieces.java. */
    private fun file(context: Context, icon: AppIcon) = "icons/${context.resources.getResourceEntryName(icon.image).removePrefix("ic_launcher_")}.apk"

    /** Hands Android the piece with your icon. The first time the app stays open. Later Android closes it for that. */
    suspend fun change(context: Context) = withContext(Dispatchers.IO) {
        if (Updates.busy) return@withContext
        step.value = Step.Working
        val installer = context.packageManager.packageInstaller
        try {
            installer.mySessions.forEach { runCatching { installer.abandonSession(it.sessionId) } } // from a try that was cut off
            val id = installer.createSession(PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_INHERIT_EXISTING).apply {
                setAppPackageName(context.packageName)
                if (Build.VERSION.SDK_INT >= 31) setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED)
                if (Build.VERSION.SDK_INT >= 34) setDontKillApp(true)
            })
            installer.openSession(id).use { session ->
                session.openWrite("icon.apk", 0, -1).use { out ->
                    context.assets.open(file(context, AppIcon.current(context))).use { it.copyTo(out) }
                    session.fsync(out)
                }
                Prefs(context).changingIcon = true
                session.commit(Updates.answerTo(context, id, IconReceiver::class.java).intentSender)
            }
        } catch (e: Exception) { // no space, or Android refuses
            Logbook.wrong(context, "when changing the icon on alerts", e)
            Prefs(context).changingIcon = false
            step.value = Step.Failed(e.message ?: e.javaClass.simpleName)
        }
    }

    /** A new version replaces the whole app, so its piece with your icon goes along. */
    fun addTo(session: PackageInstaller.Session, app: String, context: Context) {
        val icon = if (possible && Prefs(context).iconOnAlerts) AppIcon.current(context) else current(context)
        if (icon == AppIcon.Pirate) return // that one needs no piece
        val name = "assets/" + file(context, icon)
        ZipInputStream(session.openRead(app).buffered()).use { zip ->
            while (true) {
                val entry = zip.nextEntry ?: return
                if (entry.name != name) continue
                session.openWrite("icon.apk", 0, -1).use { out ->
                    zip.copyTo(out)
                    session.fsync(out)
                }
                return
            }
        }
    }

    /**
     * For when the app was installed again without the piece, by hand or by a version that did not know about it.
     * Android only takes one such change without a question every 30 seconds.
     */
    fun follow(context: Context) {
        if (!late(context) || !context.packageManager.canRequestPackageInstalls()) return
        val work = OneTimeWorkRequestBuilder<IconWorker>().setInitialDelay(40, TimeUnit.SECONDS).build()
        WorkManager.getInstance(context).enqueueUniqueWork("icon", ExistingWorkPolicy.REPLACE, work)
    }

    /** Android changed it. This runs in the app that is left open, or in the one Android starts after it closed it. */
    fun changed(context: Context, receiver: BroadcastReceiver) {
        val prefs = Prefs(context)
        if (!prefs.changingIcon) return // told about it twice
        prefs.changingIcon = false
        step.value = Step.None
        val pending = receiver.goAsync() // keeps the app alive until it is done
        scope.launch {
            try {
                Alerts.iconChanged(context.applicationContext)
            } finally {
                pending.finish()
            }
        }
    }
}

/** A little after an update, see follow(). */
class IconWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result {
        if (BuiltInIcon.late(applicationContext)) BuiltInIcon.change(applicationContext)
        return Result.success()
    }
}

/** Android says how it went. */
class IconReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        when (val status = intent.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE)) {
            PackageInstaller.STATUS_SUCCESS -> BuiltInIcon.changed(context, this)
            PackageInstaller.STATUS_PENDING_USER_ACTION ->
                IntentCompat.getParcelableExtra(intent, Intent.EXTRA_INTENT, Intent::class.java)?.let { BuiltInIcon.step.value = BuiltInIcon.Step.Confirm(it) }
            else -> {
                Prefs(context).changingIcon = false
                BuiltInIcon.step.value = BuiltInIcon.Step.Failed(Updates.why(status, intent))
            }
        }
    }
}
