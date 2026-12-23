package app.bazaarshell

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.webkit.CookieManager
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.text.DateFormat
import java.util.Date
import java.util.concurrent.TimeUnit

object Alerts {
    const val SITE = "https://xmrbazaar.com"
    private const val PAGE = "$SITE/about/" // small page, only its header matters
    private const val CHANNEL_ALERTS = "alerts"
    const val CHANNEL_SERVICE = "service"
    private const val WORK = "alerts"
    private const val ID_MESSAGES = 1
    private const val ID_SESSION = 2
    private const val ID_TEST = 3
    private val lock = Mutex()

    fun createChannels(context: Context) {
        val manager = context.getSystemService(NotificationManager::class.java)
        manager.createNotificationChannel(
            NotificationChannel(CHANNEL_ALERTS, "Messages, orders and updates", NotificationManager.IMPORTANCE_HIGH)
        )
        manager.createNotificationChannel(
            NotificationChannel(CHANNEL_SERVICE, "Fast checking status", NotificationManager.IMPORTANCE_MIN)
        )
    }

    /** Starts or stops background checking to match the saved mode. */
    fun applyMode(context: Context) {
        val work = WorkManager.getInstance(context)
        when (Prefs(context).alertMode) {
            AlertMode.OFF -> {
                work.cancelUniqueWork(WORK)
                FastCheckService.stop(context)
            }
            AlertMode.NORMAL -> {
                FastCheckService.stop(context)
                val request = PeriodicWorkRequestBuilder<AlertWorker>(15, TimeUnit.MINUTES)
                    .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
                    .build()
                work.enqueueUniquePeriodicWork(WORK, ExistingPeriodicWorkPolicy.UPDATE, request)
            }
            AlertMode.FAST -> {
                work.cancelUniqueWork(WORK)
                FastCheckService.start(context)
            }
        }
    }

    /** Checks the account once and shows whatever is new. Returns a line for the settings screen. */
    suspend fun check(context: Context): String = lock.withLock {
        val prefs = Prefs(context)
        val result = try {
            val html = withContext(Dispatchers.IO) { fetch(prefs) }
            val header = SiteHeader.parse(html, SITE)
            if (header == null) "page layout not recognized, alerts need an app update" else handle(context, prefs, header)
        } catch (e: IOException) {
            "could not reach the site (${e.message ?: e.javaClass.simpleName})"
        }
        val line = "${DateFormat.getTimeInstance(DateFormat.SHORT).format(Date())}: $result"
        prefs.lastCheck = line
        line
    }

    private suspend fun fetch(prefs: Prefs): String {
        val cookies = withContext(Dispatchers.Main) { CookieManager.getInstance() }
        val connection = URL(PAGE).openConnection() as HttpURLConnection
        try {
            connection.connectTimeout = 20_000
            connection.readTimeout = 20_000
            connection.useCaches = false
            // A redirect to another host must never receive the session cookie.
            connection.instanceFollowRedirects = false
            cookies.getCookie(SITE)?.let { connection.setRequestProperty("Cookie", it) }
            prefs.userAgent?.let { connection.setRequestProperty("User-Agent", it) }
            if (connection.responseCode != 200) throw IOException("HTTP ${connection.responseCode}")
            val html = connection.inputStream.bufferedReader().use { it.readText() }
            // Keep the session in step if the site renews its cookie.
            connection.headerFields.entries
                .filter { it.key.equals("Set-Cookie", ignoreCase = true) }
                .flatMap { it.value }
                .forEach { cookies.setCookie(SITE, it) }
            cookies.flush()
            return html
        } finally {
            connection.disconnect()
        }
    }

    private fun handle(context: Context, prefs: Prefs, header: SiteHeader): String {
        if (!header.loggedIn) {
            if (!prefs.toldLoggedOut) {
                show(context, ID_SESSION, "You're logged out", "Alerts are paused until you log in again.", "$SITE/login/")
                prefs.toldLoggedOut = true
            }
            return "logged out"
        }
        prefs.toldLoggedOut = false
        NotificationManagerCompat.from(context).cancel(ID_SESSION)

        val seen = prefs.seen
        val current = header.notifications.associateBy { it.key }
        // The first check only learns what is already there, so old items don't all fire at once.
        val fresh = if (seen == null) emptyList() else current.filterKeys { it !in seen }.values.toList()
        fresh.take(8).forEach { show(context, it.key.hashCode(), "XmrBazaar", it.text, it.link) }
        prefs.seen = current.keys

        val newMessage = header.messagesUnread && !prefs.messagesUnread
        // A message can also show up as a notification; one alert for it is enough.
        if (newMessage && fresh.none { it.text.contains("message", ignoreCase = true) }) {
            show(context, ID_MESSAGES, "New message", "You have unread messages.", SITE)
        }
        prefs.messagesUnread = header.messagesUnread
        if (!header.messagesUnread) NotificationManagerCompat.from(context).cancel(ID_MESSAGES)

        return when {
            fresh.isNotEmpty() -> "${fresh.size} new"
            newMessage -> "new message"
            else -> "nothing new"
        }
    }

    fun test(context: Context) = show(context, ID_TEST, "Test alert", "Alerts can reach you.", SITE)

    private fun show(context: Context, id: Int, title: String, text: String, link: String) {
        val allowed = ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) ==
            PackageManager.PERMISSION_GRANTED || android.os.Build.VERSION.SDK_INT < 33
        if (!allowed) return
        val notification = NotificationCompat.Builder(context, CHANNEL_ALERTS)
            .setSmallIcon(R.drawable.ic_stall)
            .setContentTitle(title)
            .setContentText(text)
            .setStyle(NotificationCompat.BigTextStyle().bigText(text))
            .setContentIntent(openIntent(context, link))
            .setAutoCancel(true)
            .build()
        context.getSystemService(NotificationManager::class.java).notify(id, notification)
    }

    fun serviceNotification(context: Context): Notification =
        NotificationCompat.Builder(context, CHANNEL_SERVICE)
            .setSmallIcon(R.drawable.ic_stall)
            .setContentTitle("Checking for new messages and orders")
            .setContentIntent(openIntent(context, SITE))
            .setOngoing(true)
            .setSilent(true)
            .build()

    private fun openIntent(context: Context, link: String): PendingIntent {
        val intent = Intent(Intent.ACTION_VIEW, Uri.parse(link), context, MainActivity::class.java)
        return PendingIntent.getActivity(
            context, link.hashCode(), intent, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
    }
}

class AlertWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result {
        Alerts.check(applicationContext)
        return Result.success()
    }
}
