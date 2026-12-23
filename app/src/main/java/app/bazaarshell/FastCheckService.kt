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

/** Checks every few minutes. Android only allows that with a permanent notification. */
class FastCheckService : Service() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val type = if (Build.VERSION.SDK_INT >= 34) ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE else 0
        ServiceCompat.startForeground(this, NOTIFICATION, Alerts.serviceNotification(this), type)

        // An alarm rather than a timer: timers stop while the phone sleeps.
        getSystemService(AlarmManager::class.java).setAndAllowWhileIdle(
            AlarmManager.ELAPSED_REALTIME_WAKEUP, SystemClock.elapsedRealtime() + INTERVAL, tick(this)
        )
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

    override fun onDestroy() {
        scope.cancel()
        super.onDestroy()
    }

    companion object {
        private const val NOTIFICATION = 100
        private const val INTERVAL = 5 * 60_000L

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
        if (Prefs(context).alertMode == AlertMode.FAST) FastCheckService.start(context)
    }
}
