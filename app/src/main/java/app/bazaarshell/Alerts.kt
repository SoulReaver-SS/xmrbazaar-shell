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
import java.util.Calendar
import java.util.Date
import java.util.concurrent.TimeUnit

object Alerts {
    const val SITE = "https://xmrbazaar.com"
    private const val PAGE = "$SITE/about/" // small page, only its header matters
    private const val CHANNEL_MESSAGES = "messages"
    private const val CHANNEL_ORDERS = "orders"
    private const val CHANNEL_FORUM = "forum"
    private const val CHANNEL_LISTINGS = "listings"
    private const val CHANNEL_OTHER = "other"
    const val CHANNEL_SERVICE = "service"
    private const val WORK = "alerts"
    private const val ID_MESSAGES = 1
    private const val ID_SESSION = 2
    private const val ID_TEST = 3
    private const val FEED_MINUTES = 30
    private const val WISHLIST_HOURS = 6
    private val lock = Mutex()

    fun createChannels(context: Context) {
        val manager = context.getSystemService(NotificationManager::class.java)
        // Separate channels, so Android's own settings can mute one kind and keep the others.
        listOf(
            Triple(CHANNEL_MESSAGES, "Messages", NotificationManager.IMPORTANCE_HIGH),
            Triple(CHANNEL_ORDERS, "Orders", NotificationManager.IMPORTANCE_HIGH),
            Triple(CHANNEL_FORUM, "Forum", NotificationManager.IMPORTANCE_DEFAULT),
            Triple(CHANNEL_LISTINGS, "New listings and prices", NotificationManager.IMPORTANCE_DEFAULT),
            Triple(CHANNEL_OTHER, "Everything else", NotificationManager.IMPORTANCE_DEFAULT),
        ).forEach { (id, name, importance) -> manager.createNotificationChannel(NotificationChannel(id, name, importance)) }
        manager.createNotificationChannel(
            NotificationChannel(CHANNEL_SERVICE, "Fast checking status", NotificationManager.IMPORTANCE_MIN)
        )
    }

    /** Starts or stops background checking to match the settings. */
    fun applyMode(context: Context) {
        val work = WorkManager.getInstance(context)
        val prefs = Prefs(context)
        when {
            prefs.checkEvery == 0 -> {
                work.cancelUniqueWork(WORK)
                FastCheckService.stop(context)
            }
            !prefs.needsService -> {
                FastCheckService.stop(context)
                val request = PeriodicWorkRequestBuilder<AlertWorker>(prefs.checkEvery.toLong(), TimeUnit.MINUTES)
                    .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
                    .build()
                work.enqueueUniquePeriodicWork(WORK, ExistingPeriodicWorkPolicy.UPDATE, request)
            }
            else -> {
                work.cancelUniqueWork(WORK)
                FastCheckService.start(context)
            }
        }
    }

    /** Checks the account once and shows whatever is new. Returns a line for the settings screen. */
    suspend fun check(context: Context): String = lock.withLock {
        val prefs = Prefs(context)
        val result = try {
            val html = withContext(Dispatchers.IO) { fetch(prefs, PAGE) }
            val header = SiteHeader.parse(html, SITE)
            val account = if (header == null) "page layout not recognized, alerts need an app update"
            else handle(context, prefs, header)
            val listings = checkListings(context, prefs)
            val drops = checkWishlist(context, prefs, header?.username)
            listOfNotNull(
                account,
                "$listings new listings you watch for".takeIf { listings > 0 },
                "$drops cheaper on your wishlist".takeIf { drops > 0 },
            ).joinToString()
        } catch (e: IOException) {
            "could not reach the site (${e.message ?: e.javaClass.simpleName})"
        }
        val line = "${DateFormat.getTimeInstance(DateFormat.SHORT).format(Date())}: $result"
        prefs.lastCheck = line
        StatusWidget.update(context)
        line
    }

    /** @param signedIn false reads a public page as a stranger, without your session */
    suspend fun fetch(prefs: Prefs, page: String, signedIn: Boolean = true): String {
        val cookies = withContext(Dispatchers.Main) { CookieManager.getInstance() }
        val connection = URL(page).openConnection() as HttpURLConnection
        try {
            connection.connectTimeout = 20_000
            connection.readTimeout = 20_000
            connection.useCaches = false
            // A redirect to another host must never receive the session cookie.
            connection.instanceFollowRedirects = false
            if (signedIn) cookies.getCookie(SITE)?.let { connection.setRequestProperty("Cookie", it) }
            prefs.userAgent?.let { connection.setRequestProperty("User-Agent", it) }
            if (connection.responseCode != 200) throw IOException("HTTP ${connection.responseCode}")
            val html = connection.inputStream.bufferedReader().use { it.readText() }
            if (!signedIn) return html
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
                show(context, CHANNEL_OTHER, ID_SESSION, "You're logged out", "Alerts are paused until you log in again.", "$SITE/login/")
                prefs.toldLoggedOut = true
            }
            prefs.status = null
            return "logged out"
        }
        prefs.toldLoggedOut = false
        NotificationManagerCompat.from(context).cancel(ID_SESSION)

        val seen = prefs.seen
        val current = header.notifications.associateBy { it.key }
        // The first check only learns what is already there, so old items don't all fire at once.
        val fresh = if (seen == null) emptyList() else current.filterKeys { it !in seen }.values
            .filterNot { it.isForum && it.mentions(prefs.hidden) }
        fresh.take(8).forEach { showItem(context, it) }
        prefs.seen = current.keys

        // The site never lists messages as notifications. All a page shows is that some are unread,
        // so this fires once and again only after they have been read.
        val newMessage = header.messagesUnread && !prefs.messagesUnread
        if (newMessage) showUnread(context)
        prefs.messagesUnread = header.messagesUnread
        if (!header.messagesUnread) clearMessages(context)

        val orders = header.notifications.filter { it.isOrder }
        prefs.status = Prefs.Status(header.messagesUnread, orders.size, header.count - orders.size)
        val now = System.currentTimeMillis()
        if (newMessage || fresh.any { it.isOrder }) prefs.lastAlert = now
        else if (prefs.remindEvery > 0 && !isQuiet(prefs) && (header.messagesUnread || orders.isNotEmpty()) &&
            now - prefs.lastAlert >= prefs.remindEvery * 60_000L - 15_000 // checks are never exactly on time
        ) {
            if (header.messagesUnread) showUnread(context)
            orders.take(3).forEach { showItem(context, it) }
            prefs.lastAlert = now
            return "reminded you of what is unread"
        }

        return when {
            fresh.isNotEmpty() -> "${fresh.size} new"
            newMessage -> "new message"
            else -> "nothing new"
        }
    }

    private val SiteHeader.Item.section get() = Uri.parse(link).pathSegments.firstOrNull()
    private val SiteHeader.Item.isOrder get() = section == "order"
    private val SiteHeader.Item.isForum get() = section == "forum"

    private fun showItem(context: Context, item: SiteHeader.Item) = when {
        item.isOrder -> show(context, CHANNEL_ORDERS, item.key.hashCode(), "Order update", item.text, item.link)
        item.isForum -> show(context, CHANNEL_FORUM, item.key.hashCode(), "Forum", item.text, item.link)
        else -> show(context, CHANNEL_OTHER, item.key.hashCode(), "XmrBazaar", item.text, item.link)
    }

    private fun showUnread(context: Context) =
        show(context, CHANNEL_MESSAGES, ID_MESSAGES, "New message", "You have unread messages.", "$SITE/messenger/")

    private fun clear(context: Context, vararg channels: String) {
        val manager = context.getSystemService(NotificationManager::class.java)
        manager.activeNotifications.filter { it.notification.channelId in channels && it.id != ID_TEST }
            .forEach { manager.cancel(it.id) }
    }

    private fun clearMessages(context: Context) = clear(context, CHANNEL_MESSAGES)

    /** After the site's own notifications were marked as read. Messages are not among them. */
    fun clearNotifications(context: Context) {
        clear(context, CHANNEL_ORDERS, CHANNEL_FORUM, CHANNEL_OTHER)
        val prefs = Prefs(context)
        prefs.status = prefs.status?.copy(orders = 0, other = 0)
        StatusWidget.update(context)
    }

    /** A message that just arrived over the open messenger connection. The name is empty for group chats. */
    fun instantMessage(context: Context, from: String) {
        val prefs = Prefs(context)
        // The next check would find it unread and alert a second time.
        prefs.messagesUnread = true
        prefs.status = (prefs.status ?: Prefs.Status(messages = true, orders = 0, other = 0)).copy(messages = true)
        StatusWidget.update(context)
        if (prefs.isHidden(from)) return
        prefs.lastAlert = System.currentTimeMillis()
        if (from.isEmpty()) showUnread(context)
        else show(context, CHANNEL_MESSAGES, "message:$from".hashCode(), "Message from $from", "Tap to read it.", "$SITE/messenger/$from/")
    }

    /** Looks for new listings that match the saved searches. Returns how many it alerted about. */
    private suspend fun checkListings(context: Context, prefs: Prefs): Int {
        val now = System.currentTimeMillis()
        val searches = prefs.searches
        if (searches.isEmpty() && prefs.followed.isEmpty()) {
            prefs.seenListings = null // start fresh next time, instead of alerting about everything since
            prefs.lastFeed = 0
            return 0
        }
        if (now - prefs.lastFeed < FEED_MINUTES * 60_000L - 15_000) return 0
        val listings = withContext(Dispatchers.IO) { ListingFeed.parse(fetch(prefs, "$SITE/rss")) }
        if (listings.isEmpty()) return 0
        val seen = prefs.seenListings
        val found = if (seen == null) emptyList() else ListingFeed.wanted(listings, seen, searches, prefs.followed, prefs.hidden)
        found.take(5).forEach {
            if (prefs.isFollowed(it.seller)) {
                show(context, CHANNEL_LISTINGS, it.id.hashCode(), "${it.seller} posted a listing", "${it.title}, ${it.price}", it.link)
            } else {
                show(context, CHANNEL_LISTINGS, it.id.hashCode(), it.title, "${it.price}, by ${it.seller}", it.link)
            }
        }
        prefs.seenListings = listings.map { it.id }.toSet()
        prefs.lastFeed = now
        return found.size
    }

    /** Looks at your wishlist a few times a day. Returns how many things got cheaper. */
    private suspend fun checkWishlist(context: Context, prefs: Prefs, username: String?): Int {
        if (!prefs.watchPrices) {
            prefs.wishPrices = null // old prices would alert about changes from long ago
            prefs.lastWishlist = 0
            return 0
        }
        val now = System.currentTimeMillis()
        if (username == null || now - prefs.lastWishlist < WISHLIST_HOURS * 3_600_000L - 15_000) return 0
        prefs.lastWishlist = now // first, so a page that fails is not fetched again at every check
        val items = withContext(Dispatchers.IO) { Wishlist.parse(fetch(prefs, "$SITE/wishlist/$username/"), SITE) } ?: return 0
        val drops = Wishlist.drops(prefs.wishPrices.orEmpty(), items)
        drops.take(5).forEach { (item, before) ->
            show(context, CHANNEL_LISTINGS, "price:${item.id}".hashCode(), "Cheaper: ${item.title}", "Now ${item.price}, was $before.", "$SITE/listing/${item.id}/")
        }
        prefs.wishPrices = items.associate { it.id to it.price }
        return drops.size
    }

    private fun isQuiet(prefs: Prefs): Boolean {
        val time = Calendar.getInstance()
        return prefs.quiet?.covers(time.get(Calendar.HOUR_OF_DAY) * 60 + time.get(Calendar.MINUTE)) == true
    }

    fun test(context: Context) = show(context, CHANNEL_MESSAGES, ID_TEST, "Test alert", "Alerts can reach you.", SITE)

    private fun show(context: Context, channel: String, id: Int, title: String, text: String, link: String) {
        val allowed = ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) ==
            PackageManager.PERMISSION_GRANTED || android.os.Build.VERSION.SDK_INT < 33
        if (!allowed) return
        val notification = NotificationCompat.Builder(context, channel)
            .setSmallIcon(R.drawable.ic_parrot)
            .setContentTitle(title)
            .setContentText(text)
            .setStyle(NotificationCompat.BigTextStyle().bigText(text))
            .setContentIntent(openIntent(context, link))
            .setAutoCancel(true)
            .setSilent(id != ID_TEST && isQuiet(Prefs(context)))
            .build()
        context.getSystemService(NotificationManager::class.java).notify(id, notification)
    }

    fun serviceNotificationShown(context: Context): Boolean =
        context.getSystemService(NotificationManager::class.java).getNotificationChannel(CHANNEL_SERVICE)
            ?.importance != NotificationManager.IMPORTANCE_NONE

    fun serviceNotification(context: Context): Notification =
        NotificationCompat.Builder(context, CHANNEL_SERVICE)
            .setSmallIcon(R.drawable.ic_parrot)
            .setContentTitle(if (Prefs(context).instant) "Listening for messages" else "Checking for messages and orders")
            .setContentIntent(openIntent(context, SITE))
            .setOngoing(true)
            .setSilent(true)
            .build()

    fun openIntent(context: Context, link: String): PendingIntent {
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
