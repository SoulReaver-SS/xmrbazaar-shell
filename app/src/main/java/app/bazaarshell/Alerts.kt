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
import kotlinx.coroutines.delay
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
    private const val CHANNEL_FOLLOWED = "followed"
    private const val CHANNEL_OTHER = "other"
    const val CHANNEL_SERVICE = "service"
    const val CHANNEL_DOWNLOAD = "download"
    private const val WORK = "alerts"
    private const val ID_MESSAGES = 1
    private const val ID_SESSION = 2
    private const val ID_TEST = 3
    private val lock = Mutex()

    fun createChannels(context: Context) {
        val manager = context.getSystemService(NotificationManager::class.java)
        // Separate channels, so Android's own settings can mute one kind and keep the others.
        listOf(
            Triple(CHANNEL_MESSAGES, "Messages", NotificationManager.IMPORTANCE_HIGH),
            Triple(CHANNEL_ORDERS, "Orders", NotificationManager.IMPORTANCE_HIGH),
            Triple(CHANNEL_FORUM, "Forum", NotificationManager.IMPORTANCE_DEFAULT),
            Triple(CHANNEL_LISTINGS, "New listings and prices", NotificationManager.IMPORTANCE_DEFAULT),
            Triple(CHANNEL_FOLLOWED, "Forum posts by people you follow", NotificationManager.IMPORTANCE_DEFAULT),
            Triple(CHANNEL_OTHER, "Everything else", NotificationManager.IMPORTANCE_DEFAULT),
        ).forEach { (id, name, importance) -> manager.createNotificationChannel(NotificationChannel(id, name, importance)) }
        manager.createNotificationChannel(
            NotificationChannel(CHANNEL_SERVICE, "Fast checking status", NotificationManager.IMPORTANCE_MIN)
        )
        manager.createNotificationChannel(
            NotificationChannel(CHANNEL_DOWNLOAD, "Forum search download", NotificationManager.IMPORTANCE_LOW)
        )
    }

    /** Starts or stops background checking to match the settings and the time of day. False if Android did not allow it now. */
    fun applyMode(context: Context): Boolean {
        val work = WorkManager.getInstance(context)
        val prefs = Prefs(context)
        val speed = prefs.speed
        Watchdog.plan(context, prefs)
        ScheduleReceiver.plan(context, prefs)
        fun checkEvery(minutes: Int) = work.enqueueUniquePeriodicWork(
            WORK, ExistingPeriodicWorkPolicy.UPDATE,
            PeriodicWorkRequestBuilder<AlertWorker>(minutes.toLong(), TimeUnit.MINUTES)
                .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
                .build(),
        )
        if (Schedule.isFast(speed)) {
            val started = FastCheckService.start(context)
            // Slower is better than nothing, until the app is opened again.
            if (started) work.cancelUniqueWork(WORK) else checkEvery(15)
            return started
        }
        FastCheckService.stop(context)
        if (speed == Schedule.OFF) work.cancelUniqueWork(WORK) else checkEvery(speed)
        return true
    }

    /** Checks the account once and shows whatever is new. Returns a line for the settings screen. */
    suspend fun check(context: Context): String = lock.withLock {
        val prefs = Prefs(context)
        prefs.lastRun = System.currentTimeMillis()
        val result = try {
            val html = withContext(Dispatchers.IO) { fetch(prefs, PAGE) }
            val header = SiteHeader.parse(html, SITE)
            if (header != null) prefs.lastSuccess = System.currentTimeMillis()
            val account = if (header == null) "page layout not recognized, alerts need an app update"
            else handle(context, prefs, header)
            val listings = checkListings(context, prefs)
            val drops = checkWishlist(context, prefs, header?.username)
            val posts = checkForum(context, prefs, header)
            listOfNotNull(
                account,
                "$listings new listings you watch for".takeIf { listings > 0 },
                "$drops cheaper on your wishlist".takeIf { drops > 0 },
                "$posts new forum posts by people you follow".takeIf { posts > 0 },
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
    suspend fun fetch(prefs: Prefs, page: String, signedIn: Boolean = true, redirects: Int = 0): String {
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
            if (connection.responseCode in 301..308 && redirects > 0) {
                val target = URL(URL(page), connection.getHeaderField("Location") ?: throw IOException("Redirect to nowhere"))
                if (target.protocol != "https" || target.host != URL(SITE).host) throw IOException("Redirect to another site")
                return fetch(prefs, target.toString(), signedIn, redirects - 1)
            }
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
        item.isOrder -> show(context, CHANNEL_ORDERS, item.key.hashCode(), "Order update", item.text, item.link, item.key)
        item.isForum -> show(context, CHANNEL_FORUM, item.key.hashCode(), "Forum", item.text, item.link, item.key)
        else -> show(context, CHANNEL_OTHER, item.key.hashCode(), "XmrBazaar", item.text, item.link, item.key)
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
    fun instantMessage(context: Context, from: String, chat: String) {
        val prefs = Prefs(context)
        // The next check would find it unread and alert a second time.
        prefs.messagesUnread = true
        prefs.status = (prefs.status ?: Prefs.Status(messages = true, orders = 0, other = 0)).copy(messages = true)
        StatusWidget.update(context)
        if (prefs.isHidden(from)) return
        prefs.lastAlert = System.currentTimeMillis()
        if (from.isEmpty()) showUnread(context)
        else show(context, CHANNEL_MESSAGES, "message:$from".hashCode(), "Message from $from", "Tap to read it.", "$SITE/messenger/$from/", chat.ifEmpty { null })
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
        if (!Schedule.isDue(now, prefs.lastFeed, prefs.listingsEvery, prefs.speed)) return 0
        val listings = withContext(Dispatchers.IO) { ListingFeed.parse(fetch(prefs, "$SITE/rss")) }
        if (listings.isEmpty()) return 0
        val seen = prefs.seenListings
        val found = if (seen == null) emptyList() else ListingFeed.wanted(listings, seen, searches, prefs.followed, prefs.hidden.filterNot(prefs::keepsListings))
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

    /** Looks for lower prices on your wishlist. Returns how many things got cheaper. */
    private suspend fun checkWishlist(context: Context, prefs: Prefs, username: String?): Int {
        if (!prefs.watchPrices) {
            prefs.wishPrices = null // old prices would alert about changes from long ago
            prefs.lastWishlist = 0
            return 0
        }
        val now = System.currentTimeMillis()
        if (username == null || !Schedule.isDue(now, prefs.lastWishlist, prefs.pricesEvery, prefs.speed)) return 0
        prefs.lastWishlist = now // first, so a page that fails is not fetched again at every check
        val items = withContext(Dispatchers.IO) { Wishlist.parse(fetch(prefs, "$SITE/wishlist/$username/"), SITE) } ?: return 0
        val drops = Wishlist.drops(prefs.wishPrices.orEmpty(), items)
        drops.take(5).forEach { (item, before) ->
            show(context, CHANNEL_LISTINGS, "price:${item.id}".hashCode(), "Cheaper: ${item.title}", "Now ${item.price}, was $before.", "$SITE/listing/${item.id}/")
        }
        prefs.wishPrices = items.associate { it.id to it.price }
        return drops.size
    }

    /** Looks for forum posts of people you follow. Returns how many there are. */
    private suspend fun checkForum(context: Context, prefs: Prefs, header: SiteHeader?): Int {
        if (!prefs.followForum || prefs.followed.isEmpty()) {
            prefs.forumSeen = null // start fresh next time, instead of alerting about everything since
            prefs.lastForum = 0
            return 0
        }
        val now = System.currentTimeMillis()
        if (!Schedule.isDue(now, prefs.lastForum, prefs.forumEvery, prefs.speed)) return 0
        prefs.lastForum = now // first, so a page that fails is not fetched again at every check
        val (seen, posts) = withContext(Dispatchers.IO) {
            ForumFeed.look(prefs.forumSeen) { path ->
                delay(350)
                fetch(prefs, "$SITE/forum/$path", signedIn = false)
            }
        } ?: return 0
        prefs.forumSeen = seen
        // The site itself already told you about replies to you.
        val told = header?.notifications.orEmpty().filter { it.isForum }.mapNotNull { item -> Regex("\\d+").findAll(item.link).lastOrNull()?.value }
        val wanted = posts.filter { prefs.isFollowed(it.post.author) && it.post.id.removePrefix("post_") !in told }
        // One alert for each person and topic, however much they write.
        wanted.groupBy { it.post.author to it.topic.id }.values.take(8).forEach { group ->
            val one = group.first()
            show(
                context, CHANNEL_FOLLOWED, "forum:${one.post.id}".hashCode(),
                "${one.post.author} ${if (one.first) "started a topic" else "posted on the forum"}",
                if (group.size == 1) "${one.topic.title}: ${one.post.text.take(300)}" else "${group.size} new posts in ${one.topic.title}",
                "$SITE/forum/topic/${one.topic.id}/page/${one.page}/#${one.post.id}",
            )
        }
        return wanted.size
    }

    private fun isQuiet(prefs: Prefs): Boolean {
        val time = Calendar.getInstance()
        return prefs.quiet?.covers(time.get(Calendar.HOUR_OF_DAY) * 60 + time.get(Calendar.MINUTE)) == true
    }

    fun test(context: Context) = show(context, CHANNEL_MESSAGES, ID_TEST, "Test alert", "Alerts can reach you.", SITE)

    /** Whether a chat, or something the site listed as unread, still is as of the last check. Listings never change that way. */
    fun stillUnread(prefs: Prefs, alert: Alert) = when {
        alert.id == ID_TEST -> true
        alert.channel == CHANNEL_MESSAGES -> prefs.messagesUnread
        alert.unread != null -> alert.unread in prefs.seen.orEmpty()
        else -> true
    }

    fun isMessage(channel: String) = channel == CHANNEL_MESSAGES

    /** For news about the alerts themselves. */
    fun tell(context: Context, id: Int, title: String, text: String, button: NotificationCompat.Action?) =
        show(context, CHANNEL_OTHER, id, title, text, SITE, own = button)

    /**
     * @param unread what can be marked as read: the key of something the site lists, or the chat of a message
     * @param own replaces the usual buttons
     */
    fun show(
        context: Context, channel: String, id: Int, title: String, text: String, link: String, unread: String? = null, own: NotificationCompat.Action? = null
    ) {
        val allowed = ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) ==
            PackageManager.PERMISSION_GRANTED || android.os.Build.VERSION.SDK_INT < 33
        if (!allowed) return
        // Android drops an alert whose channel is missing. A new one is, when a check runs after an update and before you open the app.
        createChannels(context)
        val notification = NotificationCompat.Builder(context, channel)
            .setSmallIcon(R.drawable.ic_parrot)
            .setContentTitle(title)
            .setContentText(text)
            .setStyle(NotificationCompat.BigTextStyle().bigText(text))
            .setContentIntent(openIntent(context, link))
            .setAutoCancel(true)
            .setSilent(id != ID_TEST && isQuiet(Prefs(context)))
        val alert = Alert(channel, id, title, text, link, unread)
        when {
            own != null -> notification.addAction(own)
            id == ID_SESSION || channel == CHANNEL_OTHER && unread == null -> Unit
            else -> {
                if (unread != null) notification.addAction(alert.button(context, Alert.READ, "Mark as read"))
                notification.addAction(alert.button(context, Alert.LATER, "Remind me in an hour"))
            }
        }
        context.getSystemService(NotificationManager::class.java).notify(id, notification.build())
    }

    fun serviceNotificationShown(context: Context): Boolean =
        context.getSystemService(NotificationManager::class.java).getNotificationChannel(CHANNEL_SERVICE)
            ?.importance != NotificationManager.IMPORTANCE_NONE

    fun serviceNotification(context: Context): Notification =
        NotificationCompat.Builder(context, CHANNEL_SERVICE)
            .setSmallIcon(R.drawable.ic_parrot)
            .setContentTitle(if (Prefs(context).speed == Schedule.INSTANT) "Listening for messages" else "Checking for messages and orders")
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
