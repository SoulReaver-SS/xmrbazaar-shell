package app.bazaarshell

import android.app.Notification
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import androidx.work.BackoffPolicy
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.ForegroundInfo
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import androidx.work.workDataOf
import java.io.IOException
import java.util.concurrent.TimeUnit

/** Downloads the forum for the search, in the background. When something stops it, it goes on later from where it was. */
class ForumWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    private val notifications = context.getSystemService(NotificationManager::class.java)
    private val quiet = DAILY in tags

    override suspend fun getForegroundInfo() = info("Starting...")

    override suspend fun doWork(): Result {
        Alerts.createChannels(applicationContext)
        if (!quiet) try {
            setForeground(getForegroundInfo())
        } catch (e: IllegalStateException) {
            // Not allowed from the background. It still runs, only for ten minutes at a time.
        }
        return try {
            ForumIndex.of(applicationContext).update(Prefs(applicationContext)) { line ->
                setProgress(workDataOf(LINE to line))
                if (!quiet) notifications.notify(ID, notification(line))
            }
            Prefs(applicationContext).tell("search", "The forum search is up to date.")
            Result.success()
        } catch (e: IOException) {
            Logbook.wrong(applicationContext, "when copying the forum, try ${runAttemptCount + 1}", e)
            if (runAttemptCount < 8) Result.retry() else Result.failure()
        } finally {
            if (!quiet) notifications.cancel(ID)
        }
    }

    /** Lets Android keep it running for longer than ten minutes, for the price of a notification. */
    private fun info(line: String): ForegroundInfo =
        if (Build.VERSION.SDK_INT >= 29) ForegroundInfo(ID, notification(line), ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC)
        else ForegroundInfo(ID, notification(line))

    /** How far it is, with a button to stop it. */
    private fun notification(line: String): Notification {
        val open = Intent(applicationContext, ForumSearchActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        return Alerts.builder(applicationContext, Alerts.CHANNEL_DOWNLOAD)
            .setContentTitle("Getting the forum ready to search")
            .setContentText(line)
            .setContentIntent(PendingIntent.getActivity(applicationContext, 1, open, PendingIntent.FLAG_IMMUTABLE))
            .addAction(0, "Stop", WorkManager.getInstance(applicationContext).createCancelPendingIntent(id))
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setSilent(true)
            .build()
    }

    companion object {
        const val WORK = "forum"
        const val LINE = "line"
        private const val DAILY = "forum-daily"
        private const val ID = 101

        /** Does nothing when it is running already. */
        fun start(context: Context) {
            WorkManager.getInstance(context).enqueueUniqueWork(
                WORK, ExistingWorkPolicy.KEEP,
                OneTimeWorkRequestBuilder<ForumWorker>()
                    .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
                    .setBackoffCriteria(BackoffPolicy.LINEAR, 1, TimeUnit.MINUTES)
                    .build()
            )
        }

        /** What was read so far stays. */
        fun stop(context: Context) {
            WorkManager.getInstance(context).cancelUniqueWork(WORK)
        }

        /** New posts once a day, on wifi, if you turned that on. */
        fun planDaily(context: Context, on: Boolean) {
            val work = WorkManager.getInstance(context)
            if (!on) work.cancelUniqueWork(DAILY)
            else work.enqueueUniquePeriodicWork(
                DAILY, ExistingPeriodicWorkPolicy.KEEP,
                PeriodicWorkRequestBuilder<ForumWorker>(1, TimeUnit.DAYS)
                    .addTag(DAILY)
                    .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.UNMETERED).setRequiresBatteryNotLow(true).build())
                    .build()
            )
        }
    }
}
