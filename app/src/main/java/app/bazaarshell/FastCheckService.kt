package app.bazaarshell

import android.app.AlarmManager
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.BatteryManager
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
    private val wakings = Wakings()

    /** The newest start that Android has delivered. */
    @Volatile private var started = 0

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        running = this
        Alerts.createChannels(this) // without its channel, Android stops the whole app
    }

    /**
     * Runs for each start and for each ring of the alarm, and sets the next one. startForeground has to come first in any
     * case, or Android ends the app, even if the service then stops right away.
     */
    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val type = if (Build.VERSION.SDK_INT >= 34) ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE else 0
        ServiceCompat.startForeground(this, NOTIFICATION, Alerts.serviceNotification(this), type)
        started = startId
        if (unwanted || held) {
            stopSelf(startId)
            return START_NOT_STICKY
        }
        val prefs = Prefs(this)
        val speed = prefs.pace
        if (!Schedule.isFast(speed)) {
            Alerts.applyMode(this) // slower hours began, or the site sends notifications by itself now
            stopSelf(startId)
            return START_NOT_STICKY
        }

        // An alarm rather than a timer: timers stop while the phone sleeps. Instant messages wake up every
        // minute, because the messenger has to say it is still there every 50 seconds to stay connected. In JavaScript-free mode there is none.
        val alarms = getSystemService(AlarmManager::class.java)
        val at = SystemClock.elapsedRealtime() + (if (speed != Schedule.INSTANT) speed else if (prefs.jsFree) Schedule.FASTEST else 1) * 60_000L
        if (Build.VERSION.SDK_INT < 31 || alarms.canScheduleExactAlarms()) {
            alarms.setExactAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, at, tick(this))
        } else {
            alarms.setAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, at, tick(this))
        }

        val instant = speed == Schedule.INSTANT && !prefs.jsFree
        wakings.woke(SystemClock.elapsedRealtime(), instant)
        val wake = getSystemService(PowerManager::class.java)
            .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "bazaarshell:check")
        if (speed == Schedule.INSTANT && System.currentTimeMillis() - prefs.lastRun in 0 until Schedule.FASTEST * 60_000L - 30_000) {
            wake.acquire(Wakings.LONGEST) // only long enough for that, it is not time for a check yet
            stayConnected(prefs, wake)
            return START_STICKY
        }
        syncListener(prefs)
        wakings.line(SystemClock.elapsedRealtime(), SystemClock.uptimeMillis())?.let { Logbook.add(this, it + battery()) }
        wake.acquire(120_000) // looking up who wrote can take a moment
        scope.launch {
            try {
                Alerts.check(applicationContext, Alerts.By.CLOCK)
            } finally {
                if (wake.isHeld) wake.release()
            }
        }
        return START_STICKY
    }

    /** Connected only for instant messages, and not while you have the messenger open yourself, which holds a connection of its own. */
    private fun connects(prefs: Prefs) = prefs.pace == Schedule.INSTANT && !messengerOnScreen && !prefs.jsFree

    private fun syncListener(prefs: Prefs) {
        if (!connects(prefs)) listener.stop() else if (prefs.instantOld) listener.verify() else listener.ping()
    }

    /**
     * Once a minute between two checks, in one of two ways. The old one looks whether the connection is open and always keeps the phone
     * awake for 5 seconds, so that the page gets on with whatever it has to do. The new one asks the site for a sign of life, and lets the
     * phone sleep as soon as that is there. Without one, or when a message came in, it takes the same 5 seconds.
     */
    private fun stayConnected(prefs: Prefs, wake: PowerManager.WakeLock) {
        if (!connects(prefs)) {
            listener.stop()
            return wake.release()
        }
        val old = prefs.instantOld
        wakings.begin(SystemClock.elapsedRealtime(), SystemClock.uptimeMillis(), old, getSystemService(PowerManager::class.java).isDeviceIdleMode)?.let { Logbook.add(this, it + battery()) }
        if (old) return listener.verify { wakings.answered() }
        listener.ping { rest ->
            wakings.answered()
            if (!rest || !wake.isHeld) return@ping
            wakings.rest(SystemClock.elapsedRealtime())
            wake.release()
        }
    }

    private fun battery(): String = getSystemService(BatteryManager::class.java).run {
        ", battery ${getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY)} %${if (isCharging) ", charging" else ""}"
    }

    override fun onDestroy() {
        running = null
        listener.stop()
        scope.cancel()
        super.onDestroy()
    }

    companion object {
        private const val NOTIFICATION = 100
        @Volatile private var running: FastCheckService? = null

        /** Stopped on purpose, so a start that is still on its way ends right after it. */
        @Volatile private var unwanted = false

        /** Nothing starts while this is on. For the seconds in which Android forgets the old icon. */
        @Volatile var held = false

        /** While the messenger is open in the app, it holds the connection itself. */
        var messengerOnScreen = false
            set(value) {
                if (field == value) return
                field = value
                running?.let { if (!value) Prefs(it).lastMessengerUse = System.currentTimeMillis() }
                running?.let { it.syncListener(Prefs(it)) }
            }

        /** The alarm. Always the same one, so a new time replaces the old one and stop() can cancel it. */
        private fun tick(context: Context): PendingIntent = PendingIntent.getForegroundService(
            context, 0, Intent(context, FastCheckService::class.java), PendingIntent.FLAG_IMMUTABLE
        )

        /** False when Android does not let the app start it from the background right now. */
        fun start(context: Context): Boolean = try {
            unwanted = false
            if (!held) ContextCompat.startForegroundService(context, Intent(context, FastCheckService::class.java))
            true
        } catch (e: IllegalStateException) {
            Logbook.wrong(context, "the permanent service", e)
            false
        }

        /** Draws the lasting notification again, after you picked another app icon. */
        fun redraw() {
            running?.let { it.getSystemService(NotificationManager::class.java).notify(NOTIFICATION, Alerts.serviceNotification(it)) }
        }

        /** The messenger that is kept connected for instant messages, if it is. */
        fun openListener(): InstantListener? = running?.listener?.takeIf { it.open }

        /**
         * Android crashes an app whose service is stopped while a start is still on its way to it. Stopping by the number of
         * the start does nothing in that case, and the start that arrives then sees that it is unwanted.
         */
        fun stop(context: Context) {
            context.getSystemService(AlarmManager::class.java).cancel(tick(context))
            unwanted = true
            running?.let { if (it.started != 0) it.stopSelf(it.started) }
        }
    }
}

/** After a restart of the phone, an update of the app, or when the clock was changed: starts the checks again. */
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        Alerts.createChannels(context)
        val replaced = intent.action == Intent.ACTION_MY_PACKAGE_REPLACED
        if (replaced) AppIcon.keepPicked(context)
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
        /** Sets the alarm for the next change, or none without a schedule. Each ring sets the one after it, through applyMode. */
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
