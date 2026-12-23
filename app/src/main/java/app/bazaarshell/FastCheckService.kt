package app.bazaarshell

import android.app.AlarmManager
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
        if (!prefs.needsService) {
            stopSelf()
            return START_NOT_STICKY
        }

        // An alarm rather than a timer: timers stop while the phone sleeps.
        val alarms = getSystemService(AlarmManager::class.java)
        val at = SystemClock.elapsedRealtime() + prefs.checkEvery * 60_000L
        if (Build.VERSION.SDK_INT < 31 || alarms.canScheduleExactAlarms()) {
            alarms.setExactAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, at, tick(this))
        } else {
            alarms.setAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, at, tick(this))
        }

        syncListener(prefs)
        val wake = getSystemService(PowerManager::class.java)
            .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "bazaarshell:check")
        wake.acquire(60_000)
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
        if (prefs.instant && !messengerOnScreen) listener.verify() else listener.stop()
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

        fun start(context: Context) =
            ContextCompat.startForegroundService(context, Intent(context, FastCheckService::class.java))

        fun stop(context: Context) {
            context.getSystemService(AlarmManager::class.java).cancel(tick(context))
            context.stopService(Intent(context, FastCheckService::class.java))
        }
    }
}

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        Alerts.createChannels(context)
        if (Prefs(context).needsService) FastCheckService.start(context)
    }
}
