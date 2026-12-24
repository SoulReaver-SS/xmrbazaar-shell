package app.bazaarshell

import android.app.AlarmManager
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import android.os.SystemClock
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch

/** Checks more often than every 15 minutes. Android only allows that with a permanent notification. */
class FastCheckService : Service() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    private val listener by lazy { InstantListener(applicationContext) }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        running = this
        Alerts.createChannels(this) // without its channel, Android stops the whole app
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val type = if (Build.VERSION.SDK_INT >= 34) ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE else 0
        ServiceCompat.startForeground(this, NOTIFICATION, Alerts.serviceNotification(this), type)
        val prefs = Prefs(this)
        val speed = prefs.speed
        if (!Schedule.isFast(speed)) {
            Alerts.applyMode(this) // slower hours began
            stopSelf()
            return START_NOT_STICKY
        }

        // An alarm rather than a timer: timers stop while the phone sleeps. Instant messages wake up every
        // minute, because the messenger has to say it is still there every 50 seconds to stay connected.
        val alarms = getSystemService(AlarmManager::class.java)
        val at = SystemClock.elapsedRealtime() + (if (speed == Schedule.INSTANT) 1 else speed) * 60_000L
        if (Build.VERSION.SDK_INT < 31 || alarms.canScheduleExactAlarms()) {
            alarms.setExactAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, at, tick(this))
        } else {
            alarms.setAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, at, tick(this))
        }

        syncListener(prefs)
        val wake = getSystemService(PowerManager::class.java)
            .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "bazaarshell:check")
        if (speed == Schedule.INSTANT && System.currentTimeMillis() - prefs.lastRun in 0 until Schedule.FASTEST * 60_000L - 30_000) {
            wake.acquire(5_000) // only long enough for that, it is not time for a check yet
            return START_STICKY
        }
        wake.acquire(120_000) // looking up who wrote can take a moment
        scope.launch {
            try {
                Alerts.check(applicationContext)
            } finally {
                if (wake.isHeld) wake.release()
            }
        }
        return START_STICKY
    }

    private fun syncListener(prefs: Prefs) {
        if (prefs.speed == Schedule.INSTANT && !messengerOnScreen) listener.verify() else listener.stop()
    }

    override fun onDestroy() {
        running = null
        listener.stop()
        scope.cancel()
        super.onDestroy()
    }

    companion object {
        private const val NOTIFICATION = 100
        private var running: FastCheckService? = null

        /** While the messenger is open in the app, it holds the connection itself. */
        var messengerOnScreen = false
            set(value) {
                if (field == value) return
                field = value
                running?.let { if (!value) Prefs(it).lastMessengerUse = System.currentTimeMillis() }
                running?.let { it.syncListener(Prefs(it)) }
            }

        private fun tick(context: Context): PendingIntent = PendingIntent.getForegroundService(
            context, 0, Intent(context, FastCheckService::class.java), PendingIntent.FLAG_IMMUTABLE
        )

        /** False when Android does not let the app start it from the background right now. */
        fun start(context: Context): Boolean = try {
            ContextCompat.startForegroundService(context, Intent(context, FastCheckService::class.java))
            true
        } catch (e: IllegalStateException) {
            false
        }

        /** Draws the lasting notification again, after you picked another app icon. */
        fun redraw() {
            running?.let { it.getSystemService(NotificationManager::class.java).notify(NOTIFICATION, Alerts.serviceNotification(it)) }
        }

        /** The messenger that is kept connected for instant messages, if it is. */
        fun openListener(): InstantListener? = running?.listener?.takeIf { it.open }

        fun stop(context: Context) {
            context.getSystemService(AlarmManager::class.java).cancel(tick(context))
            context.stopService(Intent(context, FastCheckService::class.java))
        }
    }
}

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        Alerts.createChannels(context)
        val replaced = intent.action == Intent.ACTION_MY_PACKAGE_REPLACED
        if (replaced && Prefs(context).changingIcon) return BuiltInIcon.changed(context, this)
        Alerts.applyMode(context) // alarms do not survive a restart, and a new clock moves the hours
        if (!replaced) return
        if (Prefs(context).updating) {
            Prefs(context).updating = false
            Alerts.updated(context)
        }
        BuiltInIcon.follow(context)
    }
}

/** Switches to another speed when the next hours of your schedule begin. */
class ScheduleReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        Alerts.applyMode(context)
    }

    companion object {
        fun plan(context: Context, prefs: Prefs) {
            val alarms = context.getSystemService(AlarmManager::class.java)
            val change = PendingIntent.getBroadcast(context, 0, Intent(context, ScheduleReceiver::class.java), PendingIntent.FLAG_IMMUTABLE)
            alarms.cancel(change)
            if (!prefs.bySchedule) return
            val at = Schedule.nextChange(prefs.schedule, System.currentTimeMillis()) ?: return
            if (Build.VERSION.SDK_INT < 31 || alarms.canScheduleExactAlarms()) alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, change)
            else alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, change)
        }
    }
}
