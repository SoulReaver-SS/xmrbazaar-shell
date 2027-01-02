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
import android.os.SystemClock
import android.webkit.CookieManager
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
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
import java.net.URLEncoder
import java.text.DateFormat
import java.util.Calendar
import java.util.Date
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.TimeUnit

/**
 * Everything about alerts: when to check, one check from start to end, and how an alert looks. The browser extension has the
 * same rules in background.js, so change both.
 */
object Alerts {
    const val SITE = "https://xmrbazaar.com"
    private const val TROLLBOX = "$SITE/#trollbox" // trollbox.js opens the box there
    private const val PAGE = "$SITE/about/" // small page, only its header matters
    private const val CHANNEL_MESSAGES = "messages"
    private const val CHANNEL_ORDERS = "orders"
    private const val CHANNEL_FORUM = "forum"
    private const val CHANNEL_LISTINGS = "listings"
    private const val CHANNEL_FOLLOWED = "followed"
    private const val CHANNEL_SAID = "said"
    private const val CHANNEL_THREADS = "threads"
    private const val CHANNEL_WORDS = "words"
    private const val CHANNEL_OTHER = "other"
    const val CHANNEL_SERVICE = "service"
    const val CHANNEL_DOWNLOAD = "download"
    private const val WORK = "alerts"
    /** Alerts with a number of their own replace each other. All others get theirs from what they are about. */
    private const val ID_MESSAGES = 1
    private const val ID_SESSION = 2
    private const val ID_TEST = 3
    private const val ID_VERSION = 4
    private const val STACK = "stack:" // marks the alert that stands for a whole stack
    private const val LONGEST = 2500 // characters, more would not fit anyway
    private const val AFTER = "after"
    private const val AFTER_MINUTES = 6L // the site says five
    private const val LOOK_AGAIN = 15 * 60_000L - 30_000 // checks are never exactly on time
    private const val WHO_AGAIN = 10 * 60_000L
    private val lock = Mutex()

    /** What arrived in each chat since its alert was last away, so a second message does not replace the first. */
    private val arrived = ConcurrentHashMap<String, List<String>>()

    /** When the messenger in the app last showed what is unread. A check that started earlier knows less. */
    @Volatile private var seenAt = 0L

    /** Hears what each check found, while the app is on the screen. */
    var onChecked: ((String) -> Unit)? = null

    /** Shows what the app is doing in the background, see Prefs.tell(). Any thread may call it. Only there while the app is on the screen. */
    @Volatile var onTell: ((String, String) -> Unit)? = null

    fun createChannels(context: Context) {
        val manager = context.getSystemService(NotificationManager::class.java)
        // Separate channels, so Android's own settings can mute one kind and keep the others.
        listOf(
            Triple(CHANNEL_MESSAGES, "Messages", NotificationManager.IMPORTANCE_HIGH),
            Triple(CHANNEL_ORDERS, "Orders", NotificationManager.IMPORTANCE_HIGH),
            Triple(CHANNEL_FORUM, "Forum", NotificationManager.IMPORTANCE_DEFAULT),
            Triple(CHANNEL_LISTINGS, "New listings and prices", NotificationManager.IMPORTANCE_DEFAULT),
            Triple(CHANNEL_FOLLOWED, "Forum posts by people you follow", NotificationManager.IMPORTANCE_DEFAULT),
            Triple(CHANNEL_THREADS, "New forum threads", NotificationManager.IMPORTANCE_DEFAULT),
            Triple(CHANNEL_SAID, "Trollbox messages by people you follow", NotificationManager.IMPORTANCE_DEFAULT),
            Triple(CHANNEL_WORDS, "Words you watch for on the forum and in the trollbox", NotificationManager.IMPORTANCE_DEFAULT),
            Triple(CHANNEL_OTHER, "Everything else", NotificationManager.IMPORTANCE_DEFAULT),
        ).forEach { (id, name, importance) -> manager.createNotificationChannel(NotificationChannel(id, name, importance)) }
        manager.createNotificationChannel(serviceChannel())
        manager.createNotificationChannel(
            NotificationChannel(CHANNEL_DOWNLOAD, "Forum search download", NotificationManager.IMPORTANCE_LOW)
        )
    }

    /** As quiet as Android allows. This one only exists because Android wants it, see FastCheckService. */
    private fun serviceChannel() = NotificationChannel(CHANNEL_SERVICE, "Fast checking status", NotificationManager.IMPORTANCE_MIN)

    /** Starts or stops background checking to match the settings and the time of day. False if Android did not allow it now. */
    fun applyMode(context: Context): Boolean {
        val work = WorkManager.getInstance(context)
        val prefs = Prefs(context)
        plug(prefs)
        val speed = prefs.pace
        Watchdog.plan(context, prefs)
        ScheduleReceiver.plan(context, prefs)
        if (speed == Schedule.OFF || !prefs.pushWorks) work.cancelUniqueWork(AFTER)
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
            Logbook.add(context, "clock: ${if (speed == Schedule.INSTANT) "instant messages and a check every ${Schedule.FASTEST} min" else "every $speed min"}, ${if (started) "by the permanent service" else "Android did not allow the service now, so every 15 min"}")
            return started
        }
        FastCheckService.stop(context)
        if (speed == Schedule.OFF) work.cancelUniqueWork(WORK) else checkEvery(speed)
        Logbook.add(context, "clock: ${if (speed == Schedule.OFF) "off" else "every $speed min, when Android lets it"}")
        return true
    }

    /**
     * Alerts are a layer on top of the site's own notifications, which you can take off and put back on. While they are off nothing
     * is compared, so once they are on again everything from that time only gets learned. Hours without alerts are not off, and
     * neither is a phone that was off: what came then still gets its alert.
     */
    private fun plug(prefs: Prefs) {
        if (prefs.alertsOn) return if (prefs.unplugged) startFresh(prefs) else Unit
        if (prefs.seen != null || prefs.seenListings != null || prefs.forumSeen != null || prefs.chatNewest != null) prefs.unplugged = true // or they never ran yet
    }

    /** @param all false when only your account was left alone meanwhile */
    private fun startFresh(prefs: Prefs, all: Boolean = true) {
        prefs.seen = null
        prefs.wishPrices = null
        prefs.lastWishlist = 0
        prefs.lastAlert = System.currentTimeMillis()
        if (!prefs.accountOff) {
            prefs.messagesUnread = true // so that it isn't news that something is unread
            prefs.lastLook = 0
            prefs.chatsSince = System.currentTimeMillis() / 1000
        }
        if (!all) return
        prefs.seenListings = null
        prefs.lastFeed = 0
        prefs.forumSeen = null
        prefs.lastForum = 0
        prefs.chatNewest = null
        prefs.lastChat = 0
        prefs.unplugged = false
    }

    /**
     * The site sends nothing about a message while you are online, which it says means that you had a page of it open in the
     * last five minutes. This app's own look at your account may count as that as well. So while native notifications are on,
     * look once more when that time is over: after you left the site, and after a check that a notification or this very look
     * brought, if it found something. A conversation is then followed until nothing new comes.
     */
    fun afterVisit(context: Context, again: Boolean = false) {
        val prefs = Prefs(context)
        if (!prefs.pushWorks || !prefs.checkAfter || prefs.pace.let { it == Schedule.OFF || it == Schedule.INSTANT }) return
        val look = OneTimeWorkRequestBuilder<AfterWorker>().setInitialDelay(AFTER_MINUTES, TimeUnit.MINUTES)
            .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()).build()
        // Replacing would stop the look that is asking for the next one.
        WorkManager.getInstance(context).enqueueUniqueWork(AFTER, if (again) ExistingWorkPolicy.APPEND_OR_REPLACE else ExistingWorkPolicy.REPLACE, look)
        Logbook.add(context, "one more look planned in $AFTER_MINUTES min, because the site may think you are online until then")
    }

    /** You are back on the site, so its time starts over when you leave. */
    fun visiting(context: Context) {
        WorkManager.getInstance(context).cancelUniqueWork(AFTER)
    }

    /** What asked for a check. PUSH: the site sent something. AFTER: see afterVisit. */
    enum class By(val said: String) { CLOCK("the clock"), YOU("you"), PUSH("a notification from the site"), AFTER("the look after a visit") }

    /** Checks once and shows whatever is new. Returns a line for the settings screen. */
    suspend fun check(context: Context, by: By = By.YOU): String = lock.withLock {
        val prefs = Prefs(context)
        plug(prefs)
        val now = System.currentTimeMillis()
        val pace = prefs.pace
        prefs.lastRun = now
        val result = try {
            // While the site sends notifications by itself, the clock only looks at the account now and then.
            val full = !prefs.accountOff && (by != By.CLOCK || prefs.waits || when {
                prefs.pushWorks -> prefs.backupEvery > 0 && Schedule.isDue(now, prefs.lastFull, prefs.backupEvery, pace)
                else -> prefs.speed != Schedule.OFF || prefs.backupEvery > 0
            })
            Logbook.add(context, "check, asked for by ${by.said}, ${if (full) "looks at the account" else if (prefs.accountOff) "features that touch your account are off" else "account not due"}${Logbook.asleep(context)}")
            val account = if (full) checkAccount(context, prefs, by) else if (prefs.accountOff) null else "waiting for notifications from the site"
            val listings = checkListings(context, prefs)
            // Your wishlist is read with your login, so together with the account rather than as a visit of its own.
            // Without one, or when its page fails, everything else still gets its look.
            val drops = try {
                if (full || !prefs.pushWorks || prefs.backupEvery == Schedule.OFF) checkWishlist(context, prefs) else 0
            } catch (e: IOException) {
                prefs.wrong("when looking at your wishlist", e)
                0
            }
            val posts = checkForum(context, prefs)
            // It is not a page of the site, so when it doesn't answer, what the others found still counts.
            val said = try {
                Trollbox.check(context, prefs)
            } catch (e: IOException) {
                prefs.wrong("the trollbox gave no answer", e)
                0
            }
            listOfNotNull(
                account,
                "$listings new listings you watch for".takeIf { listings > 0 },
                "$drops cheaper on your wishlist".takeIf { drops > 0 },
                "$posts new forum posts you watch for".takeIf { posts > 0 },
                "$said messages in the trollbox you watch for".takeIf { said > 0 },
            ).joinToString().ifEmpty { if (prefs.watching) "nothing new" else "nothing to look for" }
        } catch (e: IOException) {
            prefs.wrong("in a check", e)
            "could not reach the site (${e.message ?: e.javaClass.simpleName})"
        }
        val line = "${DateFormat.getTimeInstance(DateFormat.SHORT).format(Date())}: $result"
        prefs.lastCheck = line
        Logbook.add(context, "check done after ${System.currentTimeMillis() - now} ms: ${Logbook.clean(result)}")
        StatusWidget.update(context)
        withContext(Dispatchers.Main) { onChecked?.invoke(line) }
        if (by != By.PUSH) NativePush.renew(context)
        if (prefs.pace != pace) applyMode(context) // native notifications began or stopped to work, or something waits for you now
        Updates.look(context)
        Trollbox.sweep(context, prefs)
        line
    }

    private suspend fun checkAccount(context: Context, prefs: Prefs, by: By): String {
        val started = System.currentTimeMillis()
        val header = SiteHeader.parse(withContext(Dispatchers.IO) { fetch(prefs, PAGE) }, SITE) ?: return "page layout not recognized, alerts need an app update"
        Logbook.add(
            context, if (!header.loggedIn) "account: logged out" else "account: unread messages: ${if (header.messagesUnread) "yes" else "no"} (last time: ${if (prefs.messagesUnread) "yes" else "no"}), " +
                "notifications: ${header.notifications.groupingBy { Logbook.page(it.link) }.eachCount().entries.joinToString { "${it.value} about ${it.key}" }.ifEmpty { "none" }}"
        )
        prefs.lastSuccess = System.currentTimeMillis()
        val result = handle(context, prefs, header, by, started)
        prefs.username = header.username
        prefs.unreadLinks = header.notifications.map { it.link }.toSet()
        if (header.loggedIn) prefs.lastFull = started
        return result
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
            val from = System.currentTimeMillis()
            val code = try {
                connection.responseCode
            } catch (e: IOException) {
                prefs.wrong("when loading ${Logbook.page(page)}", e)
                throw e
            }
            val took = System.currentTimeMillis() - from
            val line = "page ${Logbook.page(page)} ${if (signedIn) "with your login" else "as a guest"}: $code${if (took > 3000) ", SLOW, ${took / 100 / 10.0} s" else ""}"
            if (code in 200..399) prefs.log(line) else prefs.wrong(line)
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

    /** Sends a form with your session, as a page of the site would. Returns the number the site answers with, and its words. */
    suspend fun post(prefs: Prefs, page: String, form: Map<String, String>): Pair<Int, String> {
        val cookies = withContext(Dispatchers.Main) { CookieManager.getInstance() }
        val connection = URL(page).openConnection() as HttpURLConnection
        try {
            connection.connectTimeout = 20_000
            connection.readTimeout = 20_000
            connection.instanceFollowRedirects = false
            connection.doOutput = true
            cookies.getCookie(SITE)?.let { connection.setRequestProperty("Cookie", it) }
            prefs.userAgent?.let { connection.setRequestProperty("User-Agent", it) }
            connection.setRequestProperty("Origin", SITE)
            connection.setRequestProperty("Referer", PAGE)
            connection.setRequestProperty("Content-Type", "application/x-www-form-urlencoded;charset=UTF-8")
            val body = form.entries.joinToString("&") { (name, value) -> "$name=${URLEncoder.encode(value, "UTF-8")}" }
            connection.outputStream.use { it.write(body.toByteArray()) }
            val code = connection.responseCode
            val answer = runCatching { (if (code < 400) connection.inputStream else connection.errorStream)?.bufferedReader()?.use { it.readText().take(2000) } }.getOrNull()
            return code to answer.orEmpty()
        } finally {
            connection.disconnect()
        }
    }

    /**
     * Compares what the page header says with last time, and alerts about what is new.
     * @param asked when that page was loaded
     * @return a line for the settings screen
     */
    private suspend fun handle(context: Context, prefs: Prefs, header: SiteHeader, by: By, asked: Long): String {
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
        val told = prefs.forumTold
        val fresh = if (seen == null) emptyList() else current.filterKeys { it !in seen }.values
            .filterNot { it.isForum && (it.mentions(prefs.hiddenIn(Place.FORUM)) || it.post in told) }
            // The same post can be in there twice, as a mention and as news in a topic you subscribed to. The first says more.
            .sortedBy { it.isForum && it.text.startsWith("New post by ") }.distinctBy { it.post ?: it.key }
        prefs.forumTold = told + header.notifications.mapNotNull { it.post }
        val news = current.filterKeys { seen != null && it !in seen }.values
        val hides = news.count { it.isForum && it.mentions(prefs.hiddenIn(Place.FORUM)) }
        val known = news.count { it.isForum && !it.mentions(prefs.hiddenIn(Place.FORUM)) && it.post in told }
        prefs.held(
            "behind the bell", "was there before alerts started" to if (seen == null) current.size else 0, "about people you hide on the forum" to hides, "about a forum post you were told about already" to known,
            "about the same forum post as another one" to news.size - hides - known - fresh.size, "more than fit in one go" to fresh.size - 8,
        )
        fresh.take(8).forEachIndexed { i, item -> showItem(context, prefs, item, header.username, full = i < 4) }
        prefs.seen = current.keys

        // The site never lists messages as notifications. All a page shows is that some are unread. Who wrote is
        // only in the messenger, so that gets asked, and again now and then in case someone else wrote as well.
        val now = System.currentTimeMillis()
        val nothingBefore = !prefs.messagesUnread
        var newMessage = false
        if (!header.messagesUnread) prefs.onlyHidden = false
        else if (nothingBefore || (prefs.messageDetail != Prefs.THAT || prefs.onlyHidden) && (by == By.PUSH || now - prefs.lastLook >= LOOK_AGAIN)) newMessage = tellChats(context, prefs, first = nothingBefore)
        // Finding out who wrote takes seconds. What the messenger in the app showed meanwhile is newer than this.
        val unread = header.messagesUnread && (seenAt <= asked || prefs.messagesUnread)
        if (!unread) clearMessages(context)
        prefs.messagesUnread = unread // only now, so a check that Android stops halfway starts over
        val waiting = unread && !prefs.onlyHidden

        val found = fresh.size + if (newMessage) 1 else 0
        if (found > 0) {
            // What came while the phone was off arrives a moment after it starts, so nothing was missed yet.
            val late = by == By.CLOCK && prefs.pushWorks && SystemClock.elapsedRealtime() > 5 * 60_000
            prefs.pushes = prefs.pushes.run {
                copy(foundAt = System.currentTimeMillis(), found = found, foundLate = late, open = if (by == By.PUSH) found - 1 else found, missed = if (late) missed + found else missed)
            }
        }

        val orders = header.notifications.filter { it.isOrder }
        prefs.status = Prefs.Status(waiting, orders.size, header.count - orders.size)
        if (newMessage || fresh.any { it.isOrder }) prefs.lastAlert = now
        else if (prefs.remindEvery > 0 && !isQuiet(prefs) && (waiting || orders.isNotEmpty()) &&
            now - prefs.lastAlert >= prefs.remindEvery * 60_000L - 15_000 // checks are never exactly on time
        ) {
            if (waiting) tellChats(context, prefs, first = true, again = true)
            orders.take(3).forEach { showItem(context, prefs, it, header.username, full = true) }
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
    /** The number of the forum post it is about. */
    private val SiteHeader.Item.post get() = if (isForum) News.post(link)?.toIntOrNull() else null

    /** @param full with everything the site has on it, which takes a page or two */
    private suspend fun showItem(context: Context, prefs: Prefs, item: SiteHeader.Item, me: String?, full: Boolean) {
        val words = try {
            withContext(Dispatchers.IO) { words(prefs, item, me, full && prefs.fullAlerts) }
        } catch (e: IOException) {
            prefs.wrong("details for an alert", e)
            words(prefs, item, me, full = false)
        }
        val channel = if (item.isOrder) CHANNEL_ORDERS else if (item.isForum) CHANNEL_FORUM else CHANNEL_OTHER
        show(context, channel, item.key.hashCode(), words.title, words.text, item.link, item.key, short = words.short)
    }

    /** What an alert will say. Public pages are read without your login wherever that is enough. */
    private suspend fun words(prefs: Prefs, item: SiteHeader.Item, me: String?, full: Boolean): Words = when {
        item.isOrder && News.reviewer(item.text) != null ->
            News.review(item.text, if (full && me != null) fetch(prefs, "$SITE/user/$me/", signedIn = false) else "")
        item.isOrder -> News.order(item.text, if (full) order(prefs, item.link) else null)
        item.isForum -> {
            // As a stranger, so the site does not count it as read.
            val post = News.post(item.link)?.takeIf { full }
            News.forum(item.text, post?.let { id -> ForumPages.posts(fetch(prefs, item.link, signedIn = false)).find { it.id == "post_$id" }?.text?.take(1200) })
        }
        else -> Words("XmrBazaar", item.text)
    }

    /**
     * The order's own page has the most, but opening it may make the site count the notification as read. So the first
     * time this looks whether it did. If so, the lists of your sales and purchases have to do from then on. With "Simple order
     * alerts" only the lists are used, and what it found out stays as it is.
     */
    private suspend fun order(prefs: Prefs, link: String): Order? {
        val marks = prefs.orderMarksRead
        prefs.log("order alert: details from " + if (prefs.simpleOrders) "your lists, as set under Dev" else if (marks == true) "your lists, because opening an order counts as reading it" else "the order's page${if (marks == null) ", and a look whether that counts as reading it" else ""}")
        if (marks != true && !prefs.simpleOrders) {
            val order = Order.page(fetch(prefs, link, redirects = 1))
            if (order != null && marks == null) {
                val after = SiteHeader.parse(fetch(prefs, PAGE), SITE)
                if (after?.loggedIn == true) prefs.orderMarksRead = after.notifications.none { it.link == link }
            }
            return order
        }
        for (list in listOf("my-sales", "my-purchases")) Order.row(fetch(prefs, "$SITE/$list/"), SITE, link)?.let { return it }
        return null
    }

    /**
     * One alert for each person who wrote.
     * @param first nothing was unread before, so there has to be an alert even if nobody can tell who it was
     * @param again also for those you were told about already
     * @return whether there was anything to tell
     */
    private suspend fun tellChats(context: Context, prefs: Prefs, first: Boolean, again: Boolean = false): Boolean {
        prefs.lastLook = System.currentTimeMillis()
        val started = prefs.lastLook
        val detail = prefs.messageDetail
        val hidden = prefs.hiddenIn(Place.MESSAGES)
        // Without the names nobody can tell whether it was someone you hide. While you have the messenger open yourself, it stays the only one.
        val possible = (detail != Prefs.THAT || hidden.isNotEmpty()) && !FastCheckService.messengerOnScreen && InstantListener.possible(context)
        if (prefs.jsFree) prefs.onlyHidden = false // nobody can tell anymore, and a message must not go missing over it
        val look = if (possible) InstantListener.look(context, detail == Prefs.WHAT && prefs.textMarksRead != true, prefs.textMarksRead == null, hidden) else null
        look?.marks?.let { prefs.textMarksRead = it }
        val chats = look?.chats
        Logbook.add(
            context, "messenger, to find out who wrote: " + when {
                !possible -> "not asked${if (prefs.jsFree) ", JavaScript-free mode is on" else if (FastCheckService.messengerOnScreen) ", you have it open" else ""}"
                look?.needsSetup == true -> "wants the recovery code first"
                chats == null -> "no answer"
                else -> "${chats.size} chats with something unread"
            } + ", ${System.currentTimeMillis() - started} ms"
        )
        if (look == null || chats == null || chats.isEmpty() && look.others == 0) {
            if (FastCheckService.messengerOnScreen && prefs.onlyHidden) return false // it shows that itself
            if (first) showUnread(context, look?.needsSetup == true)
            return first
        }
        val nothing = first || prefs.onlyHidden // nothing that counted before
        val told = prefs.toldChats
        prefs.toldChats = chats.associate { it.id to maxOf(it.at, told[it.id] ?: 0) }
        val wanted = whoWrote(prefs, look)
        val news = wanted.filter { again || it.at > maxOf(told[it.id] ?: 0, prefs.chatsSince) }
        // Without a name it has to do that there is something.
        if (wanted.isEmpty() && look.others > 0 && nothing || news.isNotEmpty() && detail == Prefs.THAT) {
            showUnread(context)
            return true
        }
        if (news.isNotEmpty()) cancel(context, ID_MESSAGES)
        news.take(8).reversed().forEach { showChat(context, it) } // the newest ends up on top
        return news.isNotEmpty()
    }

    /**
     * The site's header only says that something is unread, not from whom. So this remembers whether all of it is from people whose
     * messages you hide. Returns the chats that count.
     */
    private fun whoWrote(prefs: Prefs, look: InstantListener.Look): List<Chat> {
        val chats = look.chats.orEmpty()
        val hidden = prefs.hiddenIn(Place.MESSAGES).map { it.lowercase() }.toSet()
        val wanted = chats.filter { it.name.lowercase() !in hidden }
        if (chats.isNotEmpty() || look.others > 0) prefs.onlyHidden = wanted.isEmpty() && look.others == 0
        return wanted
    }

    /**
     * A page of the site shows the red dot. If you hide someone's messages, it may only be about them, so the messenger gets asked
     * who wrote, and now and then again. Returns whether the dot should go.
     */
    suspend fun onlyHidden(context: Context): Boolean = lock.withLock {
        val prefs = Prefs(context)
        val now = System.currentTimeMillis()
        if (prefs.accountOff || prefs.hiddenIn(Place.MESSAGES).isEmpty()) return false
        if (now - maxOf(prefs.lastWho, prefs.lastLook) < WHO_AGAIN || FastCheckService.messengerOnScreen || !InstantListener.possible(context)) return prefs.onlyHidden
        prefs.lastWho = now
        InstantListener.look(context, texts = false, check = false, skip = emptyList())?.let { whoWrote(prefs, it) }
        Logbook.add(context, "messenger, for the red dot: ${if (prefs.onlyHidden) "only from people you hide" else "also from others, or no answer"}")
        if (prefs.onlyHidden) {
            prefs.status = prefs.status?.copy(messages = false)
            StatusWidget.update(context)
        }
        prefs.onlyHidden
    }

    /** A newer message of the same person replaces the alert instead of adding one. */
    private fun showChat(context: Context, chat: Chat) {
        val words = chat.words()
        show(context, CHANNEL_MESSAGES, chatId(chat.name), words.title, words.text, "$SITE/messenger/${chat.name}/", chat.id, short = words.short)
    }

    private fun chatId(name: String) = "message:$name".hashCode()

    /** When nobody can tell who wrote: that there is something is still worth an alert. */
    private fun showUnread(context: Context, needsSetup: Boolean = false) = show(
        context, CHANNEL_MESSAGES, ID_MESSAGES, "New message",
        "You have unread messages." + if (needsSetup) " Open the messenger in this app once and enter your recovery code, then alerts can say who wrote and what." else "",
        "$SITE/messenger/",
    )

    /** Takes one alert away, and its stack when nothing else is in it. Android leaves the empty stack behind otherwise. */
    fun cancel(context: Context, id: Int) {
        val manager = context.getSystemService(NotificationManager::class.java)
        val shown = manager.activeNotifications
        manager.cancel(id)
        val channel = shown.find { it.id == id && it.tag == null }?.notification?.channelId ?: return
        // The one just taken away can still be listed for a moment.
        if (shown.none { it.notification.channelId == channel && it.notification.group != null && it.tag == null && it.id != id }) manager.cancel(STACK + channel, 0)
    }

    /** What you just read elsewhere. A test alert and news about the app are not part of that. */
    private fun clear(context: Context, vararg channels: String) {
        val manager = context.getSystemService(NotificationManager::class.java)
        manager.activeNotifications.filter { it.notification.channelId in channels && it.id != ID_TEST && it.id != ID_VERSION }
            .forEach { manager.cancel(it.tag, it.id) }
    }

    /** You read them, here or on another device. */
    private fun clearMessages(context: Context) {
        arrived.clear()
        clear(context, CHANNEL_MESSAGES)
    }

    /**
     * What the messenger in the app shows. The next check would find that too, but only then.
     * @param unread whether anything is, and @param quiet whether all of that is from people whose messages you hide
     */
    fun messengerShows(context: Context, unread: Boolean, quiet: Boolean) {
        val prefs = Prefs(context)
        if (prefs.accountOff) return
        if (prefs.onlyHidden != quiet) prefs.onlyHidden = quiet
        if (unread && !quiet) return
        seenAt = System.currentTimeMillis()
        if (prefs.messagesUnread != unread) prefs.messagesUnread = unread
        clearMessages(context)
        prefs.status = prefs.status?.copy(messages = false)
        StatusWidget.update(context)
    }

    /** You turned the switch under Dev that keeps the app away from your account. What it knew about your account goes as well. */
    suspend fun leaveAccount(context: Context, off: Boolean) {
        val prefs = Prefs(context)
        prefs.accountOff = off
        if (off) {
            arrived.clear()
            clear(context, CHANNEL_MESSAGES, CHANNEL_ORDERS, CHANNEL_FORUM, CHANNEL_OTHER)
            prefs.status = null
            prefs.messagesUnread = false
            prefs.onlyHidden = false
            prefs.unreadLinks = emptySet()
            visiting(context)
            NativePush.leave(context)
        }
        StatusWidget.update(context)
        applyMode(context)
        if (!off) {
            startFresh(prefs, all = false)
            check(context)
        }
    }

    /** After the site's own notifications were marked as read. Messages are not among them. */
    fun clearNotifications(context: Context) {
        clear(context, CHANNEL_ORDERS, CHANNEL_FORUM, CHANNEL_OTHER)
        val prefs = Prefs(context)
        prefs.status = prefs.status?.copy(orders = 0, other = 0)
        StatusWidget.update(context)
    }

    /** A message that just arrived over the open messenger connection. The name is empty for group chats. */
    fun instantMessage(context: Context, from: String, chat: String, text: String) {
        val prefs = Prefs(context)
        val hidden = prefs.isHiddenIn(from, Place.MESSAGES)
        if (!hidden || !prefs.messagesUnread) prefs.onlyHidden = hidden
        // The next check would find it unread and alert a second time.
        prefs.messagesUnread = true
        if (!hidden) prefs.status = (prefs.status ?: Prefs.Status(messages = true, orders = 0, other = 0)).copy(messages = true)
        StatusWidget.update(context)
        val now = System.currentTimeMillis()
        // A little ahead, because the site's clock may differ from this phone's.
        if (chat.isNotEmpty()) prefs.toldChats += chat to now / 1000 + 30
        if (hidden) return
        prefs.lastAlert = now
        if (from.isEmpty() || prefs.messageDetail == Prefs.THAT) return showUnread(context)
        val shown = context.getSystemService(NotificationManager::class.java).activeNotifications.any { it.id == chatId(from) }
        val all = (if (shown) arrived[chat].orEmpty() else emptyList()) + text
        arrived[chat] = all
        showChat(context, Chat(from, chat, all.size, now / 1000, if (prefs.messageDetail == Prefs.WHAT) all.takeLast(5) else emptyList()))
    }

    /** Looks for new listings that match the saved searches. Returns how many it alerted about. */
    private suspend fun checkListings(context: Context, prefs: Prefs): Int {
        val now = System.currentTimeMillis()
        val searches = prefs.searchesFor(Prefs.Where.LISTINGS)
        if (searches.isEmpty() && prefs.followedFor(Prefs.Follow.LISTINGS).isEmpty()) {
            prefs.seenListings = null // start fresh next time, instead of alerting about everything since
            prefs.lastFeed = 0
            return 0
        }
        if (!Schedule.isDue(now, prefs.lastFeed, prefs.listingsEvery, prefs.pace)) return 0
        val listings = withContext(Dispatchers.IO) { ListingFeed.parse(fetch(prefs, "$SITE/rss", signedIn = false)) }
        if (listings.isEmpty()) return 0
        val seen = prefs.seenListings
        val found = if (seen == null) emptyList() else ListingFeed.wanted(listings, seen, searches, prefs.followedFor(Prefs.Follow.LISTINGS), prefs.hiddenIn(Place.LISTINGS))
        val fits = if (seen == null) 0 else ListingFeed.wanted(listings, seen, searches, prefs.followedFor(Prefs.Follow.LISTINGS), emptyList()).size
        prefs.log("listings: ${listings.size} on the page, ${if (seen == null) "the first look, only learned" else "${listings.count { it.id !in seen }} new"}, ${found.size} to tell you about")
        prefs.held("listings", "by people whose listings you hide" to fits - found.size, "more than fit in one go" to found.size - 5)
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
    private suspend fun checkWishlist(context: Context, prefs: Prefs): Int {
        if (!prefs.watchPrices) {
            prefs.wishPrices = null // old prices would alert about changes from long ago
            prefs.lastWishlist = 0
            return 0
        }
        val now = System.currentTimeMillis()
        val username = prefs.username
        if (username == null || !Schedule.isDue(now, prefs.lastWishlist, prefs.pricesEvery, prefs.pace)) return 0
        prefs.lastWishlist = now // first, so a page that fails is not fetched again at every check
        val items = withContext(Dispatchers.IO) { Wishlist.parse(fetch(prefs, "$SITE/wishlist/$username/"), SITE) } ?: return 0
        val drops = Wishlist.drops(prefs.wishPrices.orEmpty(), items)
        drops.take(5).forEach { (item, before) ->
            show(context, CHANNEL_LISTINGS, "price:${item.id}".hashCode(), "Cheaper: ${item.title}", "Now ${item.price}, was $before.", "$SITE/listing/${item.id}/")
        }
        prefs.wishPrices = items.associate { it.id to it.price }
        return drops.size
    }

    /** A message in the trollbox with a word you watch for. A tap opens the box. */
    fun fromTrollbox(context: Context, said: ChatStore.Said) =
        show(context, CHANNEL_WORDS, "trollbox:${said.id}".hashCode(), "${said.name} in the trollbox", said.text, TROLLBOX)

    /** One alert for each person you follow there. While it is still there, what they say next goes below. */
    fun fromTrollbox(context: Context, name: String, texts: List<String>) {
        val id = "trollbox:by:$name".hashCode()
        val old = context.getSystemService(NotificationManager::class.java).activeNotifications.find { it.id == id }
            ?.notification?.extras?.getCharSequence(NotificationCompat.EXTRA_BIG_TEXT)?.lines().orEmpty()
        val all = (old + texts.map { it.replace(Regex("\\s+"), " ").trim() }).takeLast(5)
        show(context, CHANNEL_SAID, id, "$name in the trollbox", all.joinToString("\n"), TROLLBOX, short = all.last())
    }

    /** Looks for forum posts of people you follow or with words you watch for, and for new threads in the sections you follow. Returns how many there are. */
    private suspend fun checkForum(context: Context, prefs: Prefs): Int {
        val people = prefs.followedFor(Prefs.Follow.FORUM)
        val words = prefs.searchesFor(Prefs.Where.FORUM)
        if (people.isEmpty() && words.isEmpty() && prefs.sections.isEmpty()) {
            prefs.forumSeen = null // start fresh next time, instead of alerting about everything since
            prefs.lastForum = 0
            return 0
        }
        val now = System.currentTimeMillis()
        if (!Schedule.isDue(now, prefs.lastForum, prefs.forumEvery, prefs.pace)) return 0
        prefs.lastForum = now // first, so a page that fails is not fetched again at every check
        val (seen, posts, names) = withContext(Dispatchers.IO) {
            ForumFeed.look(prefs.forumSeen, people.isNotEmpty() || words.isNotEmpty(), prefs::followsSection) { path ->
                delay(350)
                fetch(prefs, "$SITE/forum/$path", signedIn = false)
            }
        } ?: return 0
        prefs.forumSeen = seen
        prefs.forumNames = names
        // One post gives one alert, whoever is first: the site's bell, or one of the reasons here. And none when you read it on the site.
        val told = prefs.forumTold + prefs.unreadLinks.filter { Uri.parse(it).pathSegments.firstOrNull() == "forum" }.mapNotNull { link -> Regex("\\d+").findAll(link).lastOrNull()?.value?.toIntOrNull() }
        val fresh = ForumNew.untold(posts.filter { !prefs.isHiddenIn(it.post.author, Place.FORUM) }, told, prefs.forumRead)
        fun follows(name: String) = people.any { it.equals(name, ignoreCase = true) }
        val shown = posts.filter { !prefs.isHiddenIn(it.post.author, Place.FORUM) }
        prefs.held(
            "on the forum", "by people you hide there" to posts.size - shown.size, "at the bell or told already" to shown.count { it.number in told },
            "you had on your screen" to shown.count { it.number !in told } - fresh.size,
        )
        // You had these on your screen already, on the forum's own pages.
        val known = prefs.forumOpened + prefs.forumNew.filter { it.thread }.map { it.topic }
        val threads = fresh.filter { it.first && prefs.followsSection(it.section) && it.topic.id !in known }
        // One alert for each person and topic, however much they write, and one for a new thread, whoever started it.
        val groups = fresh.filter { one -> follows(one.post.author) && threads.none { it.topic.id == one.topic.id && it.post.author == one.post.author } }
            .groupBy { it.post.author to it.topic.id }.values
        prefs.forumNew = (threads.map { ForumNew.of(it, now) } + groups.map { ForumNew.of(it.first(), now) }) + prefs.forumNew
        fun link(one: ForumFeed.Found) = "$SITE/forum/topic/${one.topic.id}/page/${one.page}/#${one.post.id}"
        // When several reasons fit, the alert names the strongest: the person, then the word, then the section.
        fun fits(one: ForumFeed.Found) = one.post.author != prefs.username && words.any { WordList.fits(if (one.first) "${one.topic.title} ${one.post.text}" else one.post.text, it, whole = true) }
        val alerts = threads.filter { follows(it.post.author) || prefs.threadAlerts && !fits(it) }
        alerts.take(8).forEach {
            val section = names[it.section] ?: "the forum"
            show(
                context, CHANNEL_THREADS, "forum:${it.post.id}".hashCode(), if (follows(it.post.author)) "${it.post.author} started a topic in $section" else "New in $section: ${it.topic.title}",
                if (follows(it.post.author)) "${it.topic.title}: ${it.post.text.take(300)}" else "${it.post.author}: ${it.post.text.take(300)}", link(it),
            )
        }
        groups.take(8).forEach { group ->
            val one = group.first()
            show(
                context, CHANNEL_FOLLOWED, "forum:${one.post.id}".hashCode(),
                "${one.post.author} ${if (one.first) "started a topic" else "posted on the forum"}",
                if (group.size == 1) "${one.topic.title}: ${one.post.text.take(300)}" else "${group.size} new posts in ${one.topic.title}", link(one),
            )
        }
        // What you were just told about for another reason needs no second alert, and your own posts need none at all.
        val already = (alerts + groups.flatten()).map { it.number }.toSet()
        val other = fresh.filter { it.number !in already && fits(it) }
        other.take(8).forEach {
            show(
                context, CHANNEL_WORDS, "forum:${it.post.id}".hashCode(), "${it.post.author} in ${it.topic.title}",
                WordList.around(it.post.text, words, 300), link(it),
            )
        }
        prefs.forumTold += already + other.map { it.number }
        prefs.log("forum: ${posts.size} new posts read, ${alerts.size} threads, ${groups.size} for people you follow and ${other.size} for words you watch for to tell you about")
        prefs.held(
            "on the forum", "in a new thread, and alerts for those are off or you opened it" to fresh.count { it.first && prefs.followsSection(it.section) && it.number !in already && it !in other },
            "more than fit in one go" to maxOf(0, alerts.size - 8) + maxOf(0, groups.size - 8) + maxOf(0, other.size - 8),
        )
        return alerts.size + groups.sumOf { it.size } + other.size
    }

    /** Quiet hours only take the sound away. */
    private fun isQuiet(prefs: Prefs): Boolean {
        val time = Calendar.getInstance()
        return prefs.quiet?.covers(time.get(Calendar.HOUR_OF_DAY) * 60 + time.get(Calendar.MINUTE)) == true
    }

    /** What the site's own push says, when a check could not find out more. */
    fun fromTheSite(context: Context, text: String, link: String) = show(context, CHANNEL_OTHER, "push:$text".hashCode(), "XmrBazaar", text, link)

    /** Makes a sound even in quiet hours, otherwise it would not tell you much. */
    fun test(context: Context) = show(context, CHANNEL_MESSAGES, ID_TEST, "Test alert", "Alerts can reach you.", SITE)

    /** Whether a chat, or something the site listed as unread, still is as of the last check. Listings never change that way. */
    fun stillUnread(prefs: Prefs, alert: Alert) = when {
        alert.id == ID_TEST -> true
        alert.channel == CHANNEL_MESSAGES -> prefs.messagesUnread
        alert.unread != null -> alert.unread in prefs.seen.orEmpty()
        else -> true
    }

    /** Messages are marked as read in the messenger, everything else by opening its page. */
    fun isMessage(channel: String) = channel == CHANNEL_MESSAGES

    /** For news about the alerts themselves. */
    fun tell(context: Context, id: Int, title: String, text: String, button: NotificationCompat.Action?) =
        show(context, CHANNEL_OTHER, id, title, text, SITE, own = button)

    /**
     * @param unread what can be marked as read: the key of something the site lists, or the chat of a message
     * @param own replaces the usual buttons
     * @param short for the one line that shows until you open the alert up
     */
    fun show(
        context: Context, channel: String, id: Int, title: String, text: String, link: String, unread: String? = null, own: NotificationCompat.Action? = null,
        short: String = text,
    ) {
        val allowed = ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) ==
            PackageManager.PERMISSION_GRANTED || android.os.Build.VERSION.SDK_INT < 33
        if (!allowed) return Logbook.add(context, "NO alert ($channel): this app may not show any, says Android")
        // Android drops an alert whose channel is missing. A new one is, when a check runs after an update and before you open the app.
        createChannels(context)
        val notification = builder(context, channel)
            .setContentTitle(title)
            .setContentText(short)
            .setStyle(NotificationCompat.BigTextStyle().bigText(text.take(LONGEST)))
            .setContentIntent(openIntent(context, link))
            .setAutoCancel(true)
            .setSilent(id != ID_TEST && isQuiet(Prefs(context)))
        if (channel == CHANNEL_MESSAGES || channel == CHANNEL_ORDERS) {
            // What a locked phone shows when you told Android to hide sensitive content there.
            notification.setPublicVersion(
                builder(context, channel)
                    .setContentTitle(if (channel == CHANNEL_ORDERS) "Order update" else "New message").build()
            )
        }
        // News about the app itself stays on its own. Everything else stacks up with its kind.
        val stack = stackLink(channel).takeIf { id != ID_TEST && (channel != CHANNEL_OTHER || unread != null) }
        if (stack != null) notification.setGroup(channel)
        val alert = Alert(channel, id, title, text.take(LONGEST), link, unread)
        when {
            own != null -> notification.addAction(own)
            id == ID_SESSION || channel == CHANNEL_OTHER && unread == null -> Unit
            else -> {
                if (unread != null) notification.addAction(alert.button(context, Alert.READ, "Mark as read"))
                notification.addAction(alert.button(context, Alert.LATER, "Remind me in an hour"))
            }
        }
        val manager = context.getSystemService(NotificationManager::class.java)
        manager.notify(id, notification.build())
        val off = !NotificationManagerCompat.from(context).areNotificationsEnabled() || manager.getNotificationChannel(channel)?.importance == NotificationManager.IMPORTANCE_NONE
        Logbook.add(context, "alert ($channel)${if (off) ", NOT visible: switched off in Android's settings" else if (id != ID_TEST && isQuiet(Prefs(context))) ", without a sound because of quiet hours" else ""}")
        if (stack != null) manager.notify(STACK + channel, 0, stack(context, channel, stack))
    }

    /**
     * Everything the app puts among your notifications starts here, so all of it carries the app icon you picked. Newer phones
     * show the icon Android has for the app instead, see [BuiltInIcon].
     */
    fun builder(context: Context, channel: String): NotificationCompat.Builder {
        val icon = AppIcon.current(context)
        return NotificationCompat.Builder(context, channel)
            .setSmallIcon(icon.outline)
            .setColor(icon.color)
    }

    /** Where a tap on several alerts of one kind goes: to the page that lists them all. */
    fun stackLink(channel: String) = when (channel) {
        CHANNEL_MESSAGES -> "$SITE/messenger/"
        CHANNEL_LISTINGS -> "$SITE/whats-new/"
        CHANNEL_FOLLOWED, CHANNEL_THREADS -> "$SITE/forum/"
        CHANNEL_WORDS, CHANNEL_SAID -> TROLLBOX
        else -> "$SITE/notifications/"
    }

    /** Android shows this instead of the single alerts while they are stacked. With only one alert it stays hidden. */
    private fun stack(context: Context, channel: String, link: String): Notification {
        val name = context.getSystemService(NotificationManager::class.java).getNotificationChannel(channel)?.name
        return builder(context, channel)
            .setContentTitle(name)
            .setContentText("Tap to see them all.")
            .setContentIntent(openIntent(context, link))
            .setAutoCancel(true)
            .setGroup(channel)
            .setGroupSummary(true)
            .setSilent(true) // the single alerts make the sound
            .build()
    }

    /** You can turn that notification off in Android, and the checks go on. */
    fun serviceNotificationShown(context: Context): Boolean =
        context.getSystemService(NotificationManager::class.java).getNotificationChannel(CHANNEL_SERVICE)
            ?.importance != NotificationManager.IMPORTANCE_NONE

    /** The permanent one, which Android demands for checks more often than every 15 minutes. */
    fun serviceNotification(context: Context): Notification =
        builder(context, CHANNEL_SERVICE)
            .setContentTitle(if (Prefs(context).pace == Schedule.INSTANT) "Listening for messages" else "Checking for messages and orders")
            .setContentIntent(openIntent(context, SITE))
            .setOngoing(true)
            .setSilent(true)
            .build()

    /** Opens the update screen, where nothing is installed before you press the button. */
    fun newVersion(context: Context, latest: String, mine: String) = show(
        context, CHANNEL_OTHER, ID_VERSION, "Version $latest is out", "You have $mine. Tap to update.", Updates.PAGE,
    )

    /** Android closes the app to update it, so this tells you when you can open it again. */
    fun updated(context: Context) {
        context.getSystemService(NotificationManager::class.java).cancel(ID_VERSION)
        show(context, CHANNEL_OTHER, ID_VERSION, "Updated to version ${Updates.mine(context)}", "Tap to open the app again.", SITE)
    }

    /**
     * Android has another icon for the app now, but keeps using its copy of the old one as long as the app has any alert. It
     * only forgets it when its list of alerts changes twice without one of ours, at least a second apart. So they go away for
     * a few seconds and come back without a sound. Changing a channel is what makes Android go through its list.
     */
    suspend fun iconChanged(context: Context) {
        val manager = context.getSystemService(NotificationManager::class.java)
        // Not the lasting one, which comes back with its service, and not the ones without a title that Android makes for its own stacks.
        val shown = manager.activeNotifications.filter {
            it.notification.flags and Notification.FLAG_FOREGROUND_SERVICE == 0 && !it.notification.extras.getCharSequence(Notification.EXTRA_TITLE).isNullOrEmpty()
        }
        FastCheckService.held = true
        try {
            FastCheckService.stop(context)
            manager.cancelAll()
            repeat(4) {
                delay(1_100)
                manager.createNotificationChannel(serviceChannel().apply { if (it % 2 == 0) description = "The icon is changing" })
            }
        } finally {
            FastCheckService.held = false
        }
        val icon = AppIcon.current(context)
        shown.forEach {
            val again = Notification.Builder.recoverBuilder(context, it.notification).setSmallIcon(icon.outline).setColor(icon.color)
            if (it.notification.group == null) again.setGroup("again")
            val summary = it.notification.flags and Notification.FLAG_GROUP_SUMMARY != 0
            manager.notify(it.tag, it.id, again.setGroupAlertBehavior(if (summary) Notification.GROUP_ALERT_CHILDREN else Notification.GROUP_ALERT_SUMMARY).build())
        }
        applyMode(context)
        show(context, CHANNEL_OTHER, ID_VERSION, "Your icon is on alerts now", "If the app closed, tap to open it again.", SITE)
    }

    /** Pages of the site open in the app, even if another app claims such links. */
    fun openIntent(context: Context, link: String): PendingIntent {
        val own = link == SITE || link.startsWith("$SITE/")
        val intent = Intent(Intent.ACTION_VIEW, Uri.parse(link)).apply {
            if (own) setClass(context, MainActivity::class.java)
            if (link == Updates.PAGE) setClass(context, UpdateActivity::class.java)
        } // anything else in your browser
        return PendingIntent.getActivity(
            context, link.hashCode(), intent, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
    }
}

/**
 * Checks every 15 minutes or slower. Android picks the exact moment, together with other apps, which hardly costs battery.
 * Always a success, because the next check comes anyway, and check() has written down what went wrong.
 */
class AlertWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result {
        Alerts.check(applicationContext, Alerts.By.CLOCK)
        return Result.success()
    }
}

/** The look some minutes after you were on the site, see Alerts.afterVisit. */
class AfterWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result {
        val started = System.currentTimeMillis()
        Alerts.check(applicationContext, Alerts.By.AFTER)
        if (Prefs(applicationContext).pushes.foundAt >= started) Alerts.afterVisit(applicationContext, again = true)
        return Result.success()
    }
}
