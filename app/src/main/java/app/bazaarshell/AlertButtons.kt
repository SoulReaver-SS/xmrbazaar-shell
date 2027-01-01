package app.bazaarshell

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.SystemClock
import android.widget.Toast
import androidx.core.app.NotificationCompat
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.Data
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import androidx.work.workDataOf
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.IOException

/** Everything needed to show an alert again. */
data class Alert(val channel: String, val id: Int, val title: String, val text: String, val link: String, val unread: String?) {
    /** The same alert once more. */
    fun show(context: Context) = Alerts.show(context, channel, id, title, text, link, unread)

    /** One of the buttons under it. */
    fun button(context: Context, action: String, label: String): NotificationCompat.Action =
        NotificationCompat.Action.Builder(0, label, pending(context, action)).build()

    /** Carries the whole alert, because the app may be long gone from memory when you press the button. */
    fun pending(context: Context, action: String): PendingIntent {
        val intent = Intent(context, AlertReceiver::class.java).setAction(action)
            .setData(Uri.parse("bazaarshell:alert/$id")) // makes each alert's button its own
            .putExtra("channel", channel).putExtra("id", id).putExtra("title", title).putExtra("text", text).putExtra("link", link).putExtra("unread", unread)
        return PendingIntent.getBroadcast(context, 0, intent, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    }

    /** The same for work that Android may start later. */
    fun data(): Data = workDataOf("channel" to channel, "id" to id, "title" to title, "text" to text, "link" to link, "unread" to unread)

    companion object {
        const val READ = "app.bazaarshell.READ"
        const val LATER = "app.bazaarshell.LATER"
        const val AGAIN = "app.bazaarshell.AGAIN"

        /** Null if something is missing, then the button does nothing. */
        fun from(intent: Intent): Alert? {
            fun value(key: String) = intent.getStringExtra(key)
            return Alert(
                value("channel") ?: return null, intent.getIntExtra("id", 0), value("title").orEmpty(), value("text").orEmpty(), value("link") ?: return null, value("unread")
            )
        }

        /** What data() packed. */
        fun from(data: Data) = Alert(
            data.getString("channel").orEmpty(), data.getInt("id", 0), data.getString("title").orEmpty(), data.getString("text").orEmpty(),
            data.getString("link").orEmpty(), data.getString("unread"),
        )
    }
}

/** The buttons on an alert. */
class AlertReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val alert = Alert.from(intent) ?: return
        when (intent.action) {
            Alert.READ -> {
                Alerts.cancel(context, alert.id)
                ReadWorker.start(context, alert)
            }
            Alert.LATER -> {
                Alerts.cancel(context, alert.id)
                val alarms = context.getSystemService(AlarmManager::class.java)
                val at = SystemClock.elapsedRealtime() + 60 * 60_000L
                val again = alert.pending(context, Alert.AGAIN)
                if (Build.VERSION.SDK_INT < 31 || alarms.canScheduleExactAlarms()) alarms.setExactAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, at, again)
                else alarms.setAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, at, again)
                Toast.makeText(context, "You'll be reminded in an hour", Toast.LENGTH_SHORT).show()
            }
            // Not needed anymore if you have read it in the meantime.
            Alert.AGAIN -> if (Prefs(context).run { alertsOn && Alerts.stillUnread(this, alert) }) alert.show(context)
        }
    }
}

/**
 * Marks something as read. For a message the site's messenger has a command. Anything else gets opened without
 * showing it, which is what makes the site count it as read. Then looks whether that worked.
 */
class ReadWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result {
        val alert = Alert.from(inputData)
        val prefs = Prefs(applicationContext)
        if (Alerts.isMessage(alert.channel)) {
            if (InstantListener.markRead(applicationContext, alert.unread.orEmpty())) Alerts.check(applicationContext)
            else alert.copy(text = "${alert.text}\n\nCould not mark it as read. Tap to open the chat.", unread = null).show(applicationContext)
            return Result.success()
        }
        try {
            withContext(Dispatchers.IO) { Alerts.fetch(prefs, alert.link, redirects = 3) }
        } catch (e: IOException) {
            prefs.wrong("marking as read from an alert", e) // the check below tells whether it matters
        }
        Alerts.check(applicationContext)
        if (Alerts.stillUnread(prefs, alert)) {
            alert.copy(text = "${alert.text}\n\nThe site still lists it as unread. Tap to open it, or use Clear notifications in the app.", unread = null).show(applicationContext)
        }
        return Result.success()
    }

    companion object {
        /** Waits for a connection if there is none right now. */
        fun start(context: Context, alert: Alert) = WorkManager.getInstance(context).enqueue(
            OneTimeWorkRequestBuilder<ReadWorker>()
                .setInputData(alert.data())
                .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
                .build()
        )
    }
}
