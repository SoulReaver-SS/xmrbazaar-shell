package app.bazaarshell

import android.annotation.SuppressLint
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.os.PowerManager
import android.os.SystemClock
import android.provider.Settings
import androidx.core.app.NotificationCompat
import androidx.core.net.toUri
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import java.text.DateFormat
import java.util.concurrent.TimeUnit

/** Notices when alerts have quietly stopped, which some phones do to save battery, and says so. */
object Watchdog {
    private const val WORK = "watchdog"
    /** Not one of the numbers in Alerts, or one alert would replace the other. */
    private const val ID = 5
    private const val STEP = 10 // minutes
    private const val DAY = 24 * 3_600_000L

    /** Every two hours, apart from the checks themselves, so it still runs when those were stopped. */
    fun plan(context: Context, prefs: Prefs) {
        val work = WorkManager.getInstance(context)
        if (!prefs.alertsOn || !prefs.watchdog) {
            work.cancelUniqueWork(WORK)
            return
        }
        work.enqueueUniquePeriodicWork(WORK, ExistingPeriodicWorkPolicy.KEEP, PeriodicWorkRequestBuilder<WatchdogWorker>(2, TimeUnit.HOURS).build())
    }

    /**
     * Whether checks should have run between two times and did not: four hours, or longer for slow speeds.
     * Hours that your schedule switches off do not count.
     */
    fun isLate(from: Long, to: Long, speedAt: (Long) -> Int): Boolean {
        val times = maxOf(from, to - 3 * DAY)..to step STEP * 60_000L
        val speeds = times.map(speedAt).filter { it != Schedule.OFF }
        return speeds.size * STEP > maxOf(4 * 60, 8 * (speeds.maxOrNull() ?: 0))
    }

    /** Compares when a check last ran and last worked with how often one should. */
    suspend fun look(context: Context) {
        val prefs = Prefs(context)
        if (!prefs.alertsOn || !prefs.watchdog) return
        val now = System.currentTimeMillis()
        // Nothing can run while the phone is off or before the first check.
        val start = now - SystemClock.elapsedRealtime()
        if (prefs.lastRun == 0L) prefs.lastRun = now
        if (prefs.lastSuccess == 0L) prefs.lastSuccess = now
        val ran = maxOf(prefs.lastRun, start)
        val worked = maxOf(prefs.lastSuccess, start)
        val online = isOnline(context)
        val stayedOnline = online && prefs.wasOnline
        prefs.wasOnline = online
        if (!online || !isLate(worked, now, prefs::speedAt)) return

        val result = Alerts.check(context)
        if (now - prefs.lastWarning < DAY) return
        val since = DateFormat.getDateTimeInstance(DateFormat.SHORT, DateFormat.SHORT).format(worked)
        when {
            prefs.lastSuccess < now -> {
                prefs.lastWarning = now
                Alerts.tell(context, ID, "Your alerts are not working", "No check has worked since $since. The last one said: ${result.substringAfter(": ")}.", null)
            }
            stayedOnline && isLate(ran, now, prefs::speedAt) -> {
                prefs.lastWarning = now
                val free = isExempt(context)
                Alerts.tell(
                    context, ID, "Your alerts were paused",
                    "Your phone stopped the checks from $since until now, probably to save battery. " +
                        if (free) "Look for a battery setting of your phone's maker that limits this app, and set it to unrestricted."
                        else "Tap the button below to let the app run in the background.",
                    NotificationCompat.Action.Builder(
                        0, if (free) "Open the app's settings" else "Fix it",
                        PendingIntent.getActivity(context, ID, fix(context), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT),
                    ).build(),
                )
            }
        }
    }

    fun isExempt(context: Context) = context.getSystemService(PowerManager::class.java).isIgnoringBatteryOptimizations(context.packageName)

    /** Android's own question whether the app may run in the background, or its page in the settings once you said yes. */
    @SuppressLint("BatteryLife")
    fun fix(context: Context): Intent = Intent(
        if (isExempt(context)) Settings.ACTION_APPLICATION_DETAILS_SETTINGS else Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS,
        "package:${context.packageName}".toUri(),
    ).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)

    /** Without a connection it is no surprise that checks fail. */
    private fun isOnline(context: Context): Boolean {
        val network = context.getSystemService(ConnectivityManager::class.java)
        return network.getNetworkCapabilities(network.activeNetwork)?.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED) == true
    }
}

/** What Android starts every two hours. */
class WatchdogWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result {
        Watchdog.look(applicationContext)
        Alerts.applyMode(applicationContext) // brings back what was stopped, if Android allows it from here
        return Result.success()
    }
}
