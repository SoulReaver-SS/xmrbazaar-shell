package app.bazaarshell

import android.content.Context
import android.content.SharedPreferences
import android.os.Build
import androidx.core.content.edit
import org.json.JSONArray
import org.json.JSONObject
import java.time.LocalTime
import kotlin.properties.ReadWriteProperty
import kotlin.reflect.KProperty

/**
 * Every setting, and everything else the app remembers, in one file on this phone. Cheap to create, so each screen and worker
 * makes its own. Names are never reused for something else, because installed apps still hold the old values. What a backup
 * contains is listed at the end. The extension keeps the same things in prefs.js.
 */
class Prefs private constructor(private val store: SharedPreferences) {
    constructor(context: Context) : this(context.applicationContext.getSharedPreferences("shell", Context.MODE_PRIVATE)) {
        app = context.applicationContext
    }

    private var app: Context? = null

    /** For code that has these settings at hand but no context. */
    fun log(text: String) {
        app?.let { Logbook.add(it, text) }
    }

    fun wrong(where: String, error: Throwable) {
        app?.let { Logbook.wrong(it, where, error) }
    }

    fun wrong(text: String) {
        app?.let { Logbook.wrong(it, text) }
    }

    /** Says in the log why something new got no alert. */
    fun held(what: String, vararg why: Pair<String, Int>) {
        val all = why.filter { it.second > 0 }
        if (all.isEmpty()) return
        val said = "$what: ${all.joinToString { "${it.second} ${it.first}" }}"
        log("no alert, $said")
        tell("held", "No alert $said.")
    }

    /** One of the short lines that show what the app is doing, from a part that has no page. It shows on the page in front, if there is one. */
    fun tell(kind: String, text: String) {
        if (tells(kind)) Alerts.onTell?.invoke(kind, text)
    }

    var themeId: String
        get() = store.getString("theme", null) ?: ShellTheme.DEFAULT.id
        set(value) = store.edit { putString("theme", value) }

    /** What you changed about each theme, by theme id. */
    private var changes: JSONObject
        get() = JSONObject(store.getString("theme_changes", null) ?: "{}")
        set(value) = store.edit { putString("theme_changes", value.toString()) }

    /** Only what differs from how the theme came, by the keys in Look.kt. */
    fun changesTo(id: String): Map<String, String> =
        changes.optJSONObject(id)?.let { one -> one.keys().asSequence().associateWith(one::getString) }.orEmpty()

    /** Null as the value puts that setting back to how the theme came. */
    fun change(id: String, key: String, value: String?) {
        val all = changes
        val one = all.optJSONObject(id) ?: JSONObject()
        if (value == null) one.remove(key) else one.put(key, value)
        if (one.length() == 0) all.remove(id) else all.put(id, one)
        changes = all
    }

    /** Back to how it came. */
    fun resetTheme(id: String) {
        changes = changes.apply { remove(id) }
    }

    /** Your saved copies stay. */
    fun resetAllThemes() {
        val copies = copies.map { it.id }
        changes = changes.apply { keys().asSequence().toList().filter { it !in copies }.forEach(::remove) }
    }

    val anyThemeChanged: Boolean get() = copies.map { it.id }.let { mine -> changes.keys().asSequence().any { it !in mine } }

    /** Themes you saved under your own name, before their changes. */
    private val copies: List<ShellTheme>
        get() = JSONArray(store.getString("theme_copies", null) ?: "[]").let { list -> List(list.length()) { list.getJSONObject(it) } }.map { copy ->
            val base = (ShellTheme.PRESETS + ShellTheme.BLANK).firstOrNull { it.id == copy.getString("base") } ?: ShellTheme.DEFAULT
            base.copy(id = copy.getString("id"), name = copy.getString("name"), group = Group.CUSTOM, base = base.id)
        }

    /** Your own themes. Their colors and options are saved as changes, like those of any other theme. */
    private fun saveCopies(list: List<ShellTheme>) = store.edit {
        putString("theme_copies", JSONArray(list.map { JSONObject().put("id", it.id).put("name", it.name).put("base", it.base) }).toString())
    }

    fun isCopy(id: String) = copies.any { it.id == id }

    /** Saves a theme as it looks now under its own name and selects it. */
    fun copyTheme(theme: ShellTheme, name: String) {
        val id = "copy-" + System.currentTimeMillis()
        saveCopies(copies + theme.copy(id = id, name = name))
        changes = changes.apply { put(id, JSONObject(theme.changes)) }
        themeId = id
    }

    /** If it was the one in use, the theme it was made from takes over. */
    fun deleteCopy(id: String) {
        val base = copies.firstOrNull { it.id == id }?.base
        saveCopies(copies.filter { it.id != id })
        resetTheme(id)
        if (themeId == id) themeId = base ?: ShellTheme.DEFAULT.id
    }

    /** Every theme the way it looks now, in the order of the picker. */
    val themes: List<ShellTheme>
        get() = (ShellTheme.PRESETS + copies + ShellTheme.BLANK).map { it.withChanges(changesTo(it.id)) }

    /** An id nobody knows, for example from a newer version, gives the default. */
    fun themeOf(id: String): ShellTheme = (ShellTheme.PRESETS + ShellTheme.BLANK).firstOrNull { it.id == id }.let { it ?: copies.firstOrNull { c -> c.id == id } ?: ShellTheme.DEFAULT }
        .let { it.withChanges(changesTo(it.id)) }

    /** What you see right now. That is the theme you picked, unless it takes turns with another one over the day. */
    val theme: ShellTheme get() = themeOf(themeId).let { picked -> picked.turnsInto(LocalTime.now().hour)?.let(::themeOf) ?: picked }

    /** Whether only the time of day lies between this theme and the one of now. */
    fun tookTurns(before: String): Boolean = before != theme.id && themeOf(themeId).let { picked -> (0..23).any { (picked.turnsInto(it) ?: picked.id) == before } }

    init {
        // The default is written down on the first start. Settings without a theme are from an app that came with another one.
        if (!store.contains("theme")) themeId = (if (store.all.isEmpty()) ShellTheme.DEFAULT else ShellTheme.EARLIER).id
        // Until version 0.1.16 there was one accent for all themes, and the custom theme had its own place.
        if (store.contains("accent") || store.contains("custom_bg")) {
            if (store.contains("accent") && themeId != ShellTheme.CUSTOM) change(themeId, Shade.ACCENT.key, ShellTheme.hex(store.getInt("accent", 0)))
            Shade.entries.filter { store.contains("custom_${it.key}") }.forEach { change(ShellTheme.CUSTOM, it.key, ShellTheme.hex(store.getInt("custom_${it.key}", 0))) }
            store.edit { (Shade.entries.map { "custom_${it.key}" } + "accent" + "motion").forEach(::remove) }
        }
    }

    // ---- alerts --------------------------------------------------------------------------------

    /** Minutes between checks, 0 for no alerts. */
    var checkEvery: Int
        get() = if (store.contains("check_every")) Schedule.allowed(store.getInt("check_every", 0))
        // The first version had two speeds.
        else when (store.getString("alerts", null)) {
            "NORMAL" -> 15
            "FAST" -> 5
            else -> 0
        }
        set(value) = store.edit { putInt("check_every", value) }

    /** Keep the messenger connected in the background. */
    var instant: Boolean
        get() = store.getBoolean("instant", false)
        set(value) = store.edit { putBoolean("instant", value) }

    /** The speed for the whole day: minutes between checks, Schedule.OFF or Schedule.INSTANT. */
    var allDaySpeed: Int
        get() = if (checkEvery != 0 && instant) Schedule.INSTANT else checkEvery
        set(value) {
            instant = value == Schedule.INSTANT
            checkEvery = Schedule.period(value)
        }

    /** Stay connected for that the way it was at first, see FastCheckService.stayConnected. */
    var instantOld by flag("instant_old", usual = false)

    /** Use the rows below instead of one speed for the whole day. */
    var bySchedule: Boolean
        get() = store.getBoolean("by_schedule", false)
        set(value) = store.edit { putBoolean("by_schedule", value) }

    var schedule: List<Slot>
        get() = JSONArray(store.getString("schedule", null) ?: "[]").let { list -> List(list.length()) { Slot.read(list.getJSONObject(it)) } }
        set(value) = store.edit { putString("schedule", JSONArray(value.map { it.write() }).toString()) }

    /** The speed you picked: what the schedule says for that moment, or the one for the whole day. */
    fun speedAt(time: Long): Int = if (bySchedule) Schedule.speedAt(schedule, time) else allDaySpeed

    /** How often to check right now. */
    val speed: Int get() = speedAt(System.currentTimeMillis())

    /** Every speed in use at some time of the week. */
    val speeds: Set<Int> get() = if (bySchedule) schedule.map { it.speed }.toSet() else setOf(speedAt(0))

    /**
     * You want nothing here to touch your account. What reads pages with your login, or sends something for you, then says that it
     * is off, whatever you picked. Your picks stay saved and count again afterwards. What is left are the site's public pages.
     */
    var accountOff: Boolean
        get() = store.getBoolean("account_off", false)
        set(value) = store.edit { putBoolean("account_off", value) }

    /** Native notifications, see NativePush.kt. Not in a backup, because each phone has to sign up by itself. */
    var nativePush: Boolean
        get() = !accountOff && store.getBoolean("native_push", false)
        set(value) = store.edit { putBoolean("native_push", value) }

    /** Minutes between looks at your account while the site sends notifications by itself, or Schedule.OFF. */
    var backupEvery: Int
        get() = store.getInt("backup_every", 60)
        set(value) = store.edit { putInt("backup_every", value) }

    /** Minutes until the site has to hear that this phone is still here. That opens a page with your login too, so not more often than needed. */
    val renewEvery: Int get() = if (backupEvery > 0) maxOf(60, backupEvery) else RENEW_ALONE

    /** Look once more some minutes after you left the site, see Alerts.afterVisit. */
    var checkAfter by flag("check_after", account = true)

    /** Write down what happens in the background, see Logbook. */
    var keepLog: Boolean
        get() = store.getBoolean("keep_log", false)
        set(value) = store.edit { putBoolean("keep_log", value) }

    var push: Push?
        get() = store.getString("push", null)?.let(Push::load)
        set(value) = store.edit { putString("push", value?.save()) }

    /** Whether native notifications are on and nothing is wrong, so that looking by the clock can wait. */
    val pushWorks: Boolean get() = nativePush && push?.works == true

    /**
     * How the site's push does.
     * @property came how many arrived, whatever they were about, and @property last when the last one did
     * @property pushed how many alerts that led to
     * @property missed how many only the backup check found
     * @property foundAt when a check last found something new, and @property found how much
     * @property foundLate whether that was a backup check, before anything arrived
     * @property open how many of those a push may still be on its way for
     * @property testAt when you last asked the site for a test
     */
    data class Pushes(val came: Int = 0, val last: Long = 0, val pushed: Int = 0, val missed: Int = 0, val foundAt: Long = 0, val found: Int = 0, val foundLate: Boolean = false, val open: Int = 0, val testAt: Long = 0)

    var pushes: Pushes
        get() = JSONObject(store.getString("pushes", null) ?: "{}").run {
            Pushes(optInt("came"), optLong("last"), optInt("pushed"), optInt("missed"), optLong("found_at"), optInt("found"), optBoolean("found_late"), optInt("open"), optLong("test_at"))
        }
        set(value) = store.edit {
            putString("pushes", value.run {
                JSONObject().put("came", came).put("last", last).put("pushed", pushed).put("missed", missed).put("found_at", foundAt).put("found", found).put("found_late", foundLate).put("open", open).put("test_at", testAt).toString()
            })
        }

    /** When a check last read your account. In between it can look at public pages only. */
    var lastFull: Long
        get() = store.getLong("last_full", 0)
        set(value) = store.edit { putLong("last_full", value) }

    /** From that check: the addresses of your unread notifications, and your name. */
    var unreadLinks: Set<String>
        get() = store.getStringSet("unread_links", null)?.toSet().orEmpty()
        set(value) = store.edit { putStringSet("unread_links", value) }

    var username: String?
        get() = store.getString("username", null)
        set(value) = store.edit { putString("username", value) }

    /**
     * How often this app itself has to look. While native notifications work, the account can wait for the backup check, but
     * what you follow and watch for is on public pages the site sends nothing about, and reminders need to know whether
     * something is still unread. Never so often that it takes a permanent notification.
     */
    fun paceAt(time: Long): Int {
        val speed = speedAt(time)
        if (accountOff) return if (speed != Schedule.OFF && watching) maxOf(15, Schedule.period(speed)) else Schedule.OFF
        if (speed == Schedule.INSTANT || !nativePush || bySchedule && speed == Schedule.OFF) return speed
        val account = if (backupEvery > 0) backupEvery else RENEW_ALONE // that one only renews the sign-up
        if (!pushWorks) return if (speed != Schedule.OFF) speed else minOf(60, account)
        return if (watching || waits) 15 else account // your wishlist is read together with the account
    }

    val pace: Int get() = paceAt(System.currentTimeMillis())

    /** Whether there is anything to look for on the site's public pages. */
    val watching: Boolean get() = searches.isNotEmpty() || followed.isNotEmpty() || sections.isNotEmpty()

    /** Something is unread that you want to be reminded of. */
    val waits: Boolean get() = remindEvery > 0 && status.let { it != null && (it.messages || it.orders > 0) }

    val alertsOn: Boolean get() = speeds.any { it != Schedule.OFF } || nativePush && !bySchedule

    /** You turned all alerts off after they had run, see Alerts.plug. */
    var unplugged: Boolean
        get() = store.getBoolean("unplugged", false)
        set(value) = store.edit { putBoolean("unplugged", value) }

    /** In seconds. Messages from before that get no alert, because alerts were off when they came. */
    var chatsSince: Long
        get() = store.getLong("chats_since", 0)
        set(value) = store.edit { putLong("chats_since", value) }

    /** When a check last ran, and when one last got an answer it could read. */
    var lastRun: Long
        get() = store.getLong("last_run", 0)
        set(value) = store.edit { putLong("last_run", value) }

    var lastSuccess: Long
        get() = store.getLong("last_success", 0)
        set(value) = store.edit { putLong("last_success", value) }

    /** Up to version 0.1.98 one switch for everyone's forum posts. Now each person has their own, see followedFor. */
    private var followForum by flag("follow_forum")

    /** What the forum looked like at the last look for posts of people you follow. Null starts fresh. */
    var forumSeen: ForumFeed.Seen?
        get() = store.getString("forum_seen", null)?.let(ForumFeed.Seen::load)
        set(value) = store.edit { putString("forum_seen", value?.save()) }

    /** The forum's sections, by the names in their addresses, and what they are called. */
    var forumNames: Map<String, String>
        get() = JSONArray(store.getString("forum_names", null) ?: "[]").let { all -> List(all.length()) { all.getJSONArray(it) }.associate { it.getString(0) to it.getString(1) } }
        set(value) = store.edit { putString("forum_names", JSONArray(value.map { JSONArray(listOf(it.key, it.value)) }).toString()) }

    /** What turns the forum's icon red. */
    var forumNew: List<ForumNew>
        get() = store.getString("forum_new", null)?.let(ForumNew::load).orEmpty()
        set(value) = store.edit { putString("forum_new", ForumNew.save(value)) }

    /** The topics you opened last, so nothing alerts you about them as new threads. */
    var forumOpened: List<Int>
        get() = store.getString("forum_opened", null).orEmpty().split(',').mapNotNull { it.toIntOrNull() }
        private set(value) = store.edit { putString("forum_opened", value.takeLast(100).joinToString(",")) }

    /** The posts you were told about, by the site's bell or by us. Numbers only grow, so the newest are the ones that can come again. */
    var forumTold: Set<Int>
        get() = store.getString("forum_told", null).orEmpty().split(',').mapNotNull { it.toIntOrNull() }.toSet()
        set(value) = store.edit { putString("forum_told", value.sorted().takeLast(200).joinToString(",")) }

    /** The newest post you had in front of you in each topic, for the topics you opened last. */
    val forumRead: Map<Int, Int>
        get() = store.getString("forum_read", null).orEmpty().split(',').filter { ':' in it }.associate { it.substringBefore(':').toInt() to it.substringAfter(':').toInt() }

    fun readPosts(topic: Int, last: Int) {
        val now = forumRead
        if (last <= (now[topic] ?: 0)) return
        store.edit { putString("forum_read", ((now - topic).entries.toList().takeLast(99).map { it.key to it.value } + (topic to last)).joinToString(",") { "${it.first}:${it.second}" }) }
    }

    fun openedTopic(id: Int) {
        if (id !in forumOpened) forumOpened = forumOpened + id
        if (forumNew.any { it.topic == id }) forumNew = forumNew.filter { it.topic != id }
    }

    /** Topics with a higher number were started since you last looked, or since you follow a section. */
    var forumFrom: Int
        get() = store.getInt("forum_from", 0)
        set(value) = store.edit { putInt("forum_from", maxOf(value, forumFrom)) }

    /** You stopped the music of a theme with the button on the page. */
    var musicOff: Boolean
        get() = store.getBoolean("music_off", false)
        set(value) = store.edit { putBoolean("music_off", value) }

    var lastForum: Long
        get() = store.getLong("last_forum", 0)
        set(value) = store.edit { putLong("last_forum", value) }

    /** For the watchdog: when it last spoke up, and whether the phone was online at its last look. */
    var lastWarning: Long
        get() = store.getLong("last_warning", 0)
        set(value) = store.edit { putLong("last_warning", value) }

    var wasOnline: Boolean
        get() = store.getBoolean("was_online", false)
        set(value) = store.edit { putBoolean("was_online", value) }

    /** Minutes until an unread message or order alerts again, 0 for never. */
    var remindEvery: Int
        get() = if (accountOff) 0 else store.getInt("remind_every", 0)
        set(value) = store.edit { putInt("remind_every", value) }

    /** How much a message alert says, see the constants. */
    var messageDetail: Int
        get() = store.getInt("message_detail", WHAT)
        set(value) = store.edit { putInt("message_detail", value) }

    /** Order, review and forum alerts with everything the site has on them. */
    var fullAlerts by flag("full_alerts", account = true)

    /** The people whose unread messages already alerted, and when each last wrote, by the site's clock in seconds. */
    var toldChats: Map<String, Long>
        get() = JSONObject(store.getString("told_chats", null) ?: "{}").let { all -> all.keys().asSequence().associateWith(all::getLong) }
        set(value) = store.edit { putString("told_chats", JSONObject(value).toString()) }

    /** When the messenger was last asked who wrote. */
    var lastLook: Long
        get() = store.getLong("last_look", 0)
        set(value) = store.edit { putLong("last_look", value) }

    /**
     * The site says that something is unread, and all of it is from people whose messages you hide. Then no red dot shows, here or on
     * the widget, and nothing alerts. On the site these messages stay unread.
     */
    var onlyHidden: Boolean
        get() = store.getBoolean("only_hidden", false)
        set(value) = store.edit { putBoolean("only_hidden", value) }

    /** When a page with a red dot last had the messenger asked who wrote. */
    var lastWho: Long
        get() = store.getLong("last_who", 0)
        set(value) = store.edit { putLong("last_who", value) }

    /** Whether the site counts a message as read when its text is fetched. Null until that was seen once. */
    var textMarksRead: Boolean?
        get() = if (store.contains("text_marks_read")) store.getBoolean("text_marks_read", false) else null
        set(value) = store.edit { if (value == null) remove("text_marks_read") else putBoolean("text_marks_read", value) }

    /** The same for the page of an order. */
    var orderMarksRead: Boolean?
        get() = if (store.contains("order_marks_read")) store.getBoolean("order_marks_read", false) else null
        set(value) = store.edit { if (value == null) remove("order_marks_read") else putBoolean("order_marks_read", value) }

    /** Never open an order for an alert, only read your lists. To compare, see Alerts.order. */
    var simpleOrders by flag("simple_orders", account = true, usual = false)

    /** No script of ours on any page of the site, also not on the unseen messenger. The site's own scripts are not touched by this. */
    var jsFree by flag("js_free", usual = false)

    /** Our code on the pages runs apart from the site's, where the web view can do that, see Wall. */
    var wall by flag("wall", usual = WALL)

    var lastAlert: Long
        get() = store.getLong("last_alert", 0)
        set(value) = store.edit { putLong("last_alert", value) }

    /** Alerts still arrive in these hours, without a sound. Null for none. */
    var quiet: QuietHours?
        get() = if (store.contains("quiet_from")) QuietHours(store.getInt("quiet_from", 0), store.getInt("quiet_to", 0)) else null
        set(value) = store.edit {
            if (value == null) {
                remove("quiet_from")
                remove("quiet_to")
            } else {
                putInt("quiet_from", value.from)
                putInt("quiet_to", value.to)
            }
        }

    /** Words to watch for in new listings, one search per entry. */
    var searches: List<String>
        get() = store.getString("searches", null).orEmpty().lines().filter { it.isNotBlank() }
        set(value) = store.edit { putString("searches", value.joinToString("\n")) }

    /** The ones that count there. A search from before there were places is about listings only. */
    fun searchesFor(where: Where): List<String> = when (where) {
        Where.LISTINGS -> lines("words_not_listings").let { not -> searches.filterNot { it in not } }
        Where.FORUM -> lines("words_forum").let { its -> searches.filter { it in its } }
        Where.TROLLBOX -> lines("words_trollbox").let { its -> searches.filter { it in its } }
    }

    /** Where words can be watched for. */
    enum class Where { LISTINGS, FORUM, TROLLBOX }

    /** Sellers whose new listings alert, in the order they were added. */
    var followed: List<String>
        get() = store.getString("followed", null).orEmpty().lines().filter { it.isNotBlank() }
        private set(value) = store.edit { putString("followed", value.joinToString("\n")) }

    /** Everyone whose new listings, forum posts or trollbox messages you get, see [Follow.names]. */
    fun followedFor(what: Follow): List<String> = if (what == Follow.FORUM && !followForum) emptyList() else lines(what.names).let { on -> followed.filter { name -> on.any { it.equals(name, ignoreCase = true) } == what.picked } }

    fun followsFor(name: String): Set<Follow> = Follow.entries.filter { what -> followedFor(what).any { it.equals(name, ignoreCase = true) } }.toSet()

    /** @param what none stops following them */
    fun setFollows(name: String, what: Set<Follow>) {
        setFollowed(name, what.isNotEmpty())
        if (what.isEmpty()) return
        if (Follow.TROLLBOX !in what) chatSince -= name.lowercase() else if (Follow.TROLLBOX !in followsFor(name)) chatSince += name.lowercase() to System.currentTimeMillis() / 1000
        val off = !followForum // the old switch turns into a choice for each person
        val lists = Follow.entries.associateWith { one ->
            (if (one == Follow.FORUM && off) followed else lines(one.names)).filterNot { it.equals(name, ignoreCase = true) } + listOfNotNull(name.takeIf { (one in what) == one.picked })
        }
        store.edit {
            remove("follow_forum")
            lists.forEach { (one, names) -> putString(one.names, names.joinToString("\n")) }
        }
    }

    private fun lines(key: String) = store.getString(key, null).orEmpty().lines().filter { it.isNotBlank() }

    /**
     * What following someone tells you about.
     * @param picked only for the people you ticked it for. That is for what came later, so that nobody hears more from people they follow already.
     */
    enum class Follow(val key: String, val title: String, val inText: String, val does: String, val detail: String, val picked: Boolean = false) {
        LISTINGS("listings", "New listings", "listings", "post a new listing", "When they offer something new."),
        FORUM("forum", "Forum posts", "forum posts", "write on the forum", "When they start a topic or write in one. Comments on listings are not included."),
        TROLLBOX("trollbox", "Trollbox messages", "trollbox messages", "write in the trollbox", "These come with the next check.", picked = true);

        /** The setting with the people you follow, but not for this. With [picked], the ones you do follow for it. */
        val names get() = if (picked) "follow_$key" else "follow_not_$key"

        companion object {
            /** What is ticked in the question about someone you don't follow yet. */
            val FIRST = entries.filterNot { it.picked }.toSet()

            /** For what happens now: "post a new listing, write on the forum or write in the trollbox". */
            fun does(what: Set<Follow>) = entries.filter { it in what }.map { it.does }.let { if (it.size < 2) it.joinToString() else it.dropLast(1).joinToString() + " or " + it.last() }
        }
    }

    /** When you ticked the trollbox for someone, in seconds, by their name in small letters. What they said before is not news. */
    var chatSince: Map<String, Long>
        get() = lines("chat_since").associate { it.substringBefore(' ') to it.substringAfter(' ').toLong() }
        private set(value) = store.edit { putString("chat_since", value.entries.joinToString("\n") { "${it.key} ${it.value}" }) }

    /** The forum's sections whose new threads you get, as in its addresses. A * is all of them, and then a - takes one out. */
    val sections: List<String> get() = lines("forum_sections")

    fun followsSection(id: String) = sections.let { if ("*" in it) "-$id" !in it else id in it }

    /** @param id of a section, or * for the whole forum */
    fun setSection(id: String, on: Boolean) {
        val now = sections
        val next = when {
            id == "*" -> if (on) listOf("*") else emptyList()
            "*" in now -> if (on) now - "-$id" else now + "-$id"
            else -> if (on) now - id + id else now - id
        }
        store.edit { putString("forum_sections", next.joinToString("\n")) }
    }

    fun isFollowed(name: String) = followed.any { it.equals(name, ignoreCase = true) }

    /** Following someone brings back what they post, if you were hiding it. */
    fun setFollowed(name: String, follow: Boolean) {
        val others = followed.filterNot { it.equals(name, ignoreCase = true) }
        followed = if (follow) others + name else others
        if (!follow) store.edit { Follow.entries.forEach { one -> putString(one.names, lines(one.names).filterNot { it.equals(name, ignoreCase = true) }.joinToString("\n")) } }
        if (follow && isHidden(name)) setHidden(name, Place.whenFollowed(placesHidden(name)))
    }

    /** Listings already in the feed at the last look. Null until the first one. */
    var seenListings: Set<String>?
        get() = store.getStringSet("seen_listings", null)?.toSet()
        set(value) = store.edit { putStringSet("seen_listings", value) }

    /** Minutes between two looks at each of these. They are part of a check, so they never run more often than those. */
    var listingsEvery: Int
        get() = store.getInt("listings_every", 1440)
        set(value) = store.edit { putInt("listings_every", value) }

    var forumEvery: Int
        get() = store.getInt("forum_every", 1440)
        set(value) = store.edit { putInt("forum_every", value) }

    var pricesEvery: Int
        get() = store.getInt("prices_every", 360)
        set(value) = store.edit { putInt("prices_every", value) }

    var chatEvery: Int
        get() = store.getInt("chat_every", 60)
        set(value) = store.edit { putInt("chat_every", value) }

    var lastFeed: Long
        get() = store.getLong("last_feed", 0)
        set(value) = store.edit { putLong("last_feed", value) }

    // ---- the trollbox --------------------------------------------------------------------------

    /** The same person posting the same text again, see ChatStore. */
    var hideRepeats by flag("hide_repeats", usual = false)

    // What helps to judge a deal, see names.js, safety.js, browse.js and listing.js. Only topOnly hides something.
    var lookAlikes by flag("look_alikes")
    var chatWarnings by flag("chat_warnings")
    var reviewCheck by flag("review_check")
    var scamReport by flag("scam_report")
    var newSellers by flag("new_sellers")
    var fitPhotos by flag("fit_photos")
    var topOnly by flag("top_only", usual = false)

    /** Messages with these words don't show, in the trollbox and in lists of listings. */
    val trollboxWords: List<String> get() = lines("trollbox_words")
    val listingWords: List<String> get() = lines("listing_words")

    /** Save what people write, and not only the fingerprints that find repeats. */
    var keepChat by flag("chat_plain", usual = false)

    /** Days that a text counts as a repeat, and that saved messages stay. 0 is forever. */
    val chatDays: Int get() = store.getInt("chat_keep", 7)

    /** For the checks: when they last read the trollbox, and the newest message they know. Null before the first time. */
    var lastChat: Long
        get() = store.getLong("last_chat", 0)
        set(value) = store.edit { putLong("last_chat", value) }

    var chatNewest: Long?
        get() = if (store.contains("chat_newest")) store.getLong("chat_newest", 0) else null
        set(value) = store.edit { if (value == null) remove("chat_newest") else putLong("chat_newest", value) }

    /** The messages you were told about or saw on the page, with their fingerprints, so nothing alerts twice. */
    var chatTold: List<Pair<Long, Long>>
        get() = store.getString("chat_told", null).orEmpty().lines().filter { it.isNotBlank() }.map { it.split(' ').let { (id, print) -> id.toLong() to print.toLong() } }
        set(value) = store.edit { putString("chat_told", value.takeLast(60).joinToString("\n") { "${it.first} ${it.second}" }) }

    /** When the saved chat was last cleaned up. */
    var lastSweep: Long
        get() = store.getLong("last_sweep", 0)
        set(value) = store.edit { putLong("last_sweep", value) }

    // ---- browsing ------------------------------------------------------------------------------

    /** People hidden somewhere or everywhere, in the order they were added. */
    var hidden: List<String>
        get() = store.getString("hidden", null).orEmpty().lines().filter { it.isNotBlank() }
        set(value) = store.edit { putString("hidden", value.joinToString("\n")) }

    /** Hidden in at least one place. */
    fun isHidden(name: String) = hidden.any { it.equals(name, ignoreCase = true) }

    /** Hidden people who still show there. */
    fun shownIn(place: Place): List<String> = store.getString(place.shown, null).orEmpty().lines().filter { it.isNotBlank() }

    /** Everyone who is hidden there. This is what the pages get. */
    fun hiddenIn(place: Place): List<String> = shownIn(place).let { shown -> hidden.filterNot { name -> shown.any { it.equals(name, ignoreCase = true) } } }

    /** The site treats Bob and bob as the same person, and so does everything here. */
    fun isHiddenIn(name: String, place: Place) = hiddenIn(place).any { it.equals(name, ignoreCase = true) }

    /** Empty for someone who is not hidden at all. */
    fun placesHidden(name: String): Set<Place> = Place.entries.filter { isHiddenIn(name, it) }.toSet()

    /** @param places none stops hiding them */
    fun setHidden(name: String, places: Set<Place>) {
        fun others(list: List<String>) = list.filterNot { it.equals(name, ignoreCase = true) }
        hidden = others(hidden) + listOfNotNull(name.takeIf { places.isNotEmpty() })
        store.edit {
            Place.entries.forEach { place ->
                putString(place.shown, (others(shownIn(place)) + listOfNotNull(name.takeIf { places.isNotEmpty() && place !in places })).joinToString("\n"))
            }
            askWhoAgain()
        }
        if (places.containsAll(Place.FOLLOWED) && (Place.TROLLBOX in places || Follow.TROLLBOX !in followsFor(name))) setFollowed(name, false)
    }

    fun unhideAll() {
        hidden = emptyList()
        store.edit {
            Place.entries.forEach { remove(it.shown) }
            askWhoAgain()
        }
    }

    /** Whom you hide changed, so who counts for the red dot did too. */
    private fun SharedPreferences.Editor.askWhoAgain() {
        remove("only_hidden")
        remove("last_who")
    }

    var hideGone: Boolean
        get() = store.getBoolean("hide_gone", false)
        set(value) = store.edit { putBoolean("hide_gone", value) }

    var hideOld: Boolean
        get() = store.getBoolean("hide_old", false)
        set(value) = store.edit { putBoolean("hide_old", value) }

    var hideFlagged: Boolean
        get() = store.getBoolean("hide_flagged", false)
        set(value) = store.edit { putBoolean("hide_flagged", value) }

    /** The artwork and sponsor at the top of the homepage. */
    var hideBanner: Boolean
        get() = store.getBoolean("hide_banner", false)
        set(value) = store.edit { putBoolean("hide_banner", value) }

    /** The homepage section with listings sellers paid to boost. */
    var hideFeatured: Boolean
        get() = store.getBoolean("hide_featured", false)
        set(value) = store.edit { putBoolean("hide_featured", value) }

    /** Shop with Monero and the category icons on the homepage. */
    var hideCategories: Boolean
        get() = store.getBoolean("hide_categories", false)
        set(value) = store.edit { putBoolean("hide_categories", value) }

    /** The lines under the headings on the homepage. */
    var hideSubtitles: Boolean
        get() = store.getBoolean("hide_subtitles", false)
        set(value) = store.edit { putBoolean("hide_subtitles", value) }

    /** The row of buttons on the homepage: Buy & Sell, Map and Forum. */
    var hideButtons: Boolean
        get() = store.getBoolean("hide_buttons", false)
        set(value) = store.edit { putBoolean("hide_buttons", value) }

    /** The line of advertising under them. */
    var hideAd: Boolean
        get() = store.getBoolean("hide_ad", false)
        set(value) = store.edit { putBoolean("hide_ad", value) }

    var hideNoPhoto by flag("hide_no_photo", usual = false)
    var hideNewListing by flag("hide_new_listing", usual = false)

    /** The strip with the number of users and orders. */
    var hideStats by flag("hide_stats", usual = false)

    /** The buttons like Browse 9228 listings, and the headings that can do the same. */
    var hideBrowse by flag("hide_browse", usual = false)
    var headingLinks by flag("heading_links")

    /** The parts of the site that go as wide as the window, by the names in list.js. Phones in portrait have no use for it. */
    val wide: List<String> get() = lines("wide")

    /** What a listing without a photo shows, one of NO_PHOTO. Not part of a theme on purpose. */
    var noPhoto: String
        get() = store.getString("no_photo", null)?.takeIf { it in NO_PHOTO } ?: NO_PHOTO.first()
        set(value) = store.edit { putString("no_photo", value) }

    /** Alert when something on your wishlist gets cheaper. */
    var watchPrices: Boolean
        get() = !accountOff && store.getBoolean("watch_prices", true)
        set(value) = store.edit { putBoolean("watch_prices", value) }

    /** Prices at the last look, by listing. Null before the first one. */
    var wishPrices: Map<String, String>?
        get() = store.getString("wish_prices", null)?.let(::JSONObject)?.let { all -> all.keys().asSequence().associateWith(all::getString) }
        set(value) = store.edit { putString("wish_prices", value?.let { JSONObject(it).toString() }) }

    var lastWishlist: Long
        get() = store.getLong("last_wishlist", 0)
        set(value) = store.edit { putLong("last_wishlist", value) }

    // ---- private notes -------------------------------------------------------------------------

    /** Your notes on people, by lower case name. Only ever shown by the app itself, never inside a page. */
    val notes: Map<String, Note>
        get() = JSONObject(store.getString("notes", null) ?: "{}").let { all ->
            all.keys().asSequence().associateWith { key ->
                all.getJSONObject(key).let { Note(it.getString("name"), it.getString("text"), Note.Kind.of(it.optString("kind")), it.optLong("changed")) }
            }
        }

    /** @param changed when you last wrote it, 0 for notes from before the app kept track */
    data class Note(val name: String, val text: String, val kind: Kind = Kind.PLAIN, val changed: Long = 0) {
        enum class Kind(val key: String, val title: String) {
            PLAIN("plain", "Just a note"), GOOD("good", "Good"), CAREFUL("careful", "Careful"), AVOID("avoid", "Avoid"), AI("ai", "AI account");

            /** Inside a sentence, where AI keeps its capitals. */
            val inText get() = if (this == AI) title else title.lowercase()

            companion object {
                fun of(key: String) = entries.firstOrNull { it.key == key } ?: PLAIN
            }
        }
    }

    fun noteOn(name: String): Note? = notes[name.lowercase()]

    /** Without any text or kind, the note goes away. */
    fun setNote(name: String, text: String, kind: Note.Kind) {
        val all = JSONObject(store.getString("notes", null) ?: "{}")
        val words = text.trim().ifEmpty { if (kind == Note.Kind.PLAIN) "" else kind.title }
        if (words.isEmpty()) all.remove(name.lowercase())
        else all.put(name.lowercase(), JSONObject().put("name", name).put("text", words).put("kind", kind.key).put("changed", System.currentTimeMillis()))
        store.edit { putString("notes", all.toString()) }
    }

    // ---- chats ---------------------------------------------------------------------------------

    var replies: List<String>
        get() = JSONArray(store.getString("replies", null) ?: "[]").let { list -> List(list.length()) { list.getString(it) } }
        set(value) = store.edit { putString("replies", JSONArray(value).toString()) }

    /** What to answer for you, and whether to. */
    var autoReply: Boolean
        get() = !accountOff && store.getBoolean("auto_reply", false)
        set(value) = store.edit { putBoolean("auto_reply", value) }

    var autoReplyText: String
        get() = store.getString("auto_reply_text", null).orEmpty()
        set(value) = store.edit { putString("auto_reply_text", value) }

    /** When each chat last got the auto reply. Old entries drop out, they no longer matter. */
    var autoReplied: Map<String, Long>
        get() = JSONObject(store.getString("auto_replied", null) ?: "{}").let { all -> all.keys().asSequence().associateWith(all::getLong) }
        set(value) = store.edit {
            val limit = System.currentTimeMillis() - AutoReply.AGAIN_HOURS * 3_600_000L
            putString("auto_replied", JSONObject(value.filterValues { it > limit }).toString())
        }

    var lastAutoReply: Long
        get() = store.getLong("last_auto_reply", 0)
        set(value) = store.edit { putLong("last_auto_reply", value) }

    /** When you last had the messenger open in the app. */
    var lastMessengerUse: Long
        get() = store.getLong("last_messenger_use", 0)
        set(value) = store.edit { putLong("last_messenger_use", value) }

    // ---- extras, each with its own switch ------------------------------------------------------

    var showReplies by flag("show_replies")
    var reconnect by flag("reconnect", account = true)
    var linkMentions by flag("link_mentions")

    /** In the trollbox and in private messages, see links.js. */
    var linkAddresses by flag("link_addresses", usual = false)
    var partialCopy by flag("partial_copy")
    var clearButton by flag("clear_button", account = true)
    var readNow by flag("read_now", account = true)
    var quietVotes by flag("quiet_votes", account = true)
    var postLinks by flag("post_links")
    var tallBox by flag("tall_box")
    var keepPhotos by flag("keep_photos")
    var access by flag("access")
    var forumSearch by flag("forum_search")
    var showNotes by flag("show_notes")
    var showPeople by flag("show_people")
    var keepDrafts by flag("keep_drafts")
    var keepPages by flag("keep_pages")
    var pullRefresh by flag("pull_refresh")
    var mapFix by flag("map_fix")
    var bbButtons by flag("bb_buttons")

    /** The forum: its icon in the top bar, red dots for what is new, Follow buttons, alerts for new threads, and a link next to the map's. */
    var forumIcon by flag("forum_icon")
    var forumDots by flag("forum_dots")
    var forumFollow by flag("forum_follow")
    var threadAlerts by flag("thread_alerts")
    var forumLink by flag("forum_link", usual = false)

    /** One click reports a listing, after some seconds in which you can take it back. */
    var reportCards by flag("report_cards", account = true, usual = false)
    var reportPage by flag("report_page", account = true, usual = false)
    var reportBlack by flag("report_black")
    val reportWait: Int get() = store.getInt("report_wait", 5).takeIf { it in listOf(3, 5, 10) } ?: 5

    /** Leave out the site's messages about a closed WebSocket. */
    var quietSocket by flag("quiet_socket")

    /** Where the trollbox opens, and how see-through it is, from 0 to 100. */
    val trollboxPlace: String get() = store.getString("trollbox_place", null)?.takeIf { it in listOf("left", "middle") } ?: "right"
    val trollboxClear: Int get() = store.getInt("trollbox_clear", 0).coerceIn(0, 100)
    var watchdog by flag("watchdog")

    /** The trollbox takes the whole screen as soon as it opens. */
    var trollboxFull: Boolean
        get() = store.getBoolean("trollbox_full", false)
        set(value) = store.edit { putBoolean("trollbox_full", value) }

    /** Fetch new forum posts for the search once a day, on wifi. */
    var forumDaily: Boolean
        get() = store.getBoolean("forum_daily", false)
        set(value) = store.edit { putBoolean("forum_daily", value) }

    /** Forum search results by date, not by how well they fit. */
    var forumNewest: Boolean
        get() = store.getBoolean("forum_newest", false)
        set(value) = store.edit { putBoolean("forum_newest", value) }

    /** The short lines that show what the app is doing, see tell.js. By kind, each off until you turn it on. */
    fun tells(kind: String) = store.getBoolean("tell_$kind", false)
    fun setTells(kind: String, on: Boolean) = store.edit { putBoolean("tell_$kind", on) }

    /**
     * A switch.
     * @param account it does something with your account, see accountOff
     * @param usual how it is before you touch it. The ones that start on are listed in FLAGS as well.
     */
    private fun flag(key: String, account: Boolean = false, usual: Boolean = true) = object : ReadWriteProperty<Any?, Boolean> {
        override fun getValue(thisRef: Any?, property: KProperty<*>) = !(account && accountOff) && store.getBoolean(key, usual)
        override fun setValue(thisRef: Any?, property: KProperty<*>, value: Boolean) = store.edit { putBoolean(key, value) }
    }

    /** A switch or a number as it is now, and of anything else only that it changed. For the log. */
    fun plain(key: String): String = when (val now = store.all[key]) {
        is Boolean, is Int -> "$now"
        null -> "as it comes"
        else -> "changed"
    }

    /** What the last check found, for the home screen widget. Null when unknown or logged out. */
    var status: Status?
        get() = store.getString("status", null)?.let(::JSONObject)
            ?.let { Status(it.getBoolean("messages"), it.getInt("orders"), it.getInt("other")) }
        set(value) = store.edit {
            putString("status", value?.let { JSONObject().put("messages", it.messages).put("orders", it.orders).put("other", it.other).toString() })
        }

    data class Status(val messages: Boolean, val orders: Int, val other: Int)

    // ---- state ---------------------------------------------------------------------------------

    /** The web view's own user agent, so background checks look like the same browser. */
    var userAgent: String?
        get() = store.getString("user_agent", null)
        set(value) = store.edit { putString("user_agent", value) }

    /** Hashes of notifications already shown. Null until the first successful check. */
    var seen: Set<String>?
        get() = store.getStringSet("seen", null)?.toSet()
        set(value) = store.edit { putStringSet("seen", value) }

    var messagesUnread: Boolean
        get() = store.getBoolean("messages_unread", false)
        set(value) = store.edit { putBoolean("messages_unread", value) }

    var toldLoggedOut: Boolean
        get() = store.getBoolean("told_logged_out", false)
        set(value) = store.edit { putBoolean("told_logged_out", value) }

    /** Whether to ask GitHub once a day for a newer version, when it last did, what it said, and which one you were told about. */
    var newVersion by flag("new_version")

    var versionAsked: Long
        get() = store.getLong("version_asked", 0)
        set(value) = store.edit { putLong("version_asked", value) }

    var versionOut: String?
        get() = store.getString("version_out", null)
        set(value) = store.edit { putString("version_out", value) }

    var versionTold: String?
        get() = store.getString("version_told", null)
        set(value) = store.edit { putString("version_told", value) }

    /** From handing a new version to Android until it runs. Written at once, because the app gets closed right after. */
    var updating: Boolean
        get() = store.getBoolean("updating", false)
        set(value) = store.edit(commit = true) { putBoolean("updating", value) }

    /** Phones from Android 15 on show the icon Android has for the app on alerts, or may do so. See [BuiltInIcon]. */
    var iconOnAlerts: Boolean
        get() = store.getBoolean("icon_on_alerts", Build.VERSION.SDK_INT >= 35)
        set(value) = store.edit { putBoolean("icon_on_alerts", value) }

    /** Whether the icons have the entries they have since the big coin came, see [AppIcon.keepPicked]. */
    var iconsMoved: Boolean
        get() = store.getBoolean("icons_moved", false)
        set(value) = store.edit { putBoolean("icons_moved", value) }

    /** From handing Android another icon until it has it. The app may get closed right after. */
    var changingIcon: Boolean
        get() = store.getBoolean("changing_icon", false)
        set(value) = store.edit(commit = true) { putBoolean("changing_icon", value) }

    var lastCheck: String
        get() = store.getString("last_check", null) ?: "No check yet"
        set(value) = store.edit { putString("last_check", value) }

    // ---- the settings page ---------------------------------------------------------------------

    /** Everything list.js shows, by the same names. Your own files are addresses there. */
    fun forPage() = JSONObject().also { out ->
        store.all.filterKeys { it in YOURS || it in HERE }.forEach { (key, value) -> out.put(key, value) }
        out.put("theme", themeId).put("check_every", checkEvery) // older versions wrote these down in another way
        store.getString("forum_names", null)?.let { out.put("state_sections", JSONArray(it)) }
        val app = app ?: return@also
        OwnFiles.all(app).forEach { file ->
            val at = file.lastModified()
            out.put(file.name, JSONObject().put("at", at).also {
                if (file.name.startsWith("music")) it.put("name", store.getString("${file.name}_name", "Your music")) else it.put("data", "own/${file.name}/$at")
            })
        }
    }

    /** What you changed there. Null puts a setting back to how it came. */
    fun fromPage(values: JSONObject) {
        val app = app
        store.edit {
            values.keys().forEach { key ->
                val value = values.get(key)
                when {
                    key == "state_quiet" -> askWhoAgain()
                    app != null && OwnFiles.KEY.matches(key) -> if (value is JSONObject) OwnFiles.save(app, key, value.getString("data")) else OwnFiles.remove(app, key)
                    key !in YOURS && key !in HERE -> Unit
                    value is Boolean -> putBoolean(key, value)
                    value is Int -> putInt(key, value)
                    value is String -> putString(key, value)
                    else -> remove(key)
                }
            }
        }
    }

    /** What the music for a theme is called. Null forgets it. */
    fun setMusicName(theme: String, name: String?) = store.edit { putString("music_${theme}_name", name) }

    // ---- backup --------------------------------------------------------------------------------

    /** Everything you set up yourself. Never the login, the messenger's keys or what the checks remember. */
    fun export() = JSONObject().also { out -> store.all.filterKeys { it in YOURS }.forEach { (key, value) -> out.put(key, value) } }

    /**
     * Replaces everything you set up with what a backup holds. Null if the file is not usable, and then nothing changes.
     * @param scratch an empty store to try the values in first, so a damaged file can never break the app
     */
    fun restore(from: JSONObject, scratch: SharedPreferences): Unit? {
        fun fill(store: SharedPreferences) = store.edit(commit = true) {
            YOURS.forEach(::remove)
            YOURS.filter { from.has(it) }.forEach { key ->
                when (val value = from.get(key)) {
                    is Boolean -> putBoolean(key, value)
                    is Int -> putInt(key, value)
                    is String -> putString(key, value)
                }
            }
            if (!from.has("theme")) putString("theme", ShellTheme.EARLIER.id) // a backup from before the default changed
            // It would send messages in your name, so turning it on stays up to you.
            putBoolean("auto_reply", false)
        }
        return runCatching {
            scratch.edit(commit = true) { clear() }
            fill(scratch)
            val trial = Prefs(scratch)
            listOf(trial.themes, trial.theme, trial.notes, trial.replies, trial.schedule, trial.quiet, trial.speeds, trial.hidden, trial.followed, trial.searches,
                trial.remindEvery, trial.autoReplyText, trial.hideGone, trial.hideOld, trial.hideFlagged, trial.hideBanner, trial.hideFeatured, trial.watchPrices,
                trial.hideCategories, trial.hideSubtitles, trial.hideButtons, trial.hideAd, trial.noPhoto, trial.accountOff, TELLS.map(trial::tells),
                Follow.entries.map(trial::followedFor), trial.sections, trial.wide, trial.trollboxPlace, trial.trollboxClear, trial.reportWait, OFF.map { scratch.getBoolean(it, false) },
                trial.trollboxFull, trial.forumDaily, trial.forumNewest, FLAGS.map { scratch.getBoolean(it, true) })
            check(trial.speeds.all { it in Schedule.SPEEDS } && trial.remindEvery >= 0)
            check(listOf(trial.listingsEvery, trial.forumEvery, trial.pricesEvery, trial.chatEvery).all { it in 15..1440 })
            check(trial.messageDetail in THAT..WHAT)
            check(trial.chatDays in CHAT_DAYS && (Where.entries.flatMap(trial::searchesFor) + trial.trollboxWords + trial.listingWords).none { it.length > 500 })
            check((trial.hidden + Place.entries.flatMap(trial::shownIn) + trial.followed + Follow.entries.flatMap { trial.lines(it.names) }).all { it.matches(Regex("\\w{1,40}")) })
            fill(store)
        }.also { scratch.edit { clear() } }.getOrNull()
    }

    companion object {
        private const val RENEW_ALONE = 180 // minutes, without a backup check that does it along the way

        /** For messageDetail: only that something is new, also who wrote, also what. */
        const val THAT = 0
        const val WHO = 1
        const val WHAT = 2

        /** For noPhoto. The first is how it comes, the last is the site's own gray picture. The names are the same in photos.js. */
        val NO_PHOTO = listOf("mini_dark", "mini_light", "dark", "light", "cameras", "cameras_dark", "black", "static", "site")

        /** For chatDays. */
        val CHAT_DAYS = listOf(3, 7, 14, 30, 90, 0)

        /** For tells(). */
        val TELLS = listOf(
            "reconnect", "read", "quiet", "warnings", "access", "saved", "reply", "push", "hidden", "names", "notes", "links", "looked",
            "sellers", "photos", "fitted", "kept", "votes", "drafts", "dots", "search", "parts", "map", "back", "checks", "held"
        )

        /** On until turned off, see flag(). */
        private val FLAGS = setOf(
            "show_replies", "reconnect", "link_mentions", "partial_copy", "clear_button", "keep_photos", "access", "forum_search", "show_notes",
            "show_people", "keep_drafts", "keep_pages", "pull_refresh", "watchdog", "follow_forum", "full_alerts", "new_version", "read_now", "quiet_votes",
            "post_links", "tall_box", "check_after", "forum_icon", "forum_dots", "forum_follow", "thread_alerts", "heading_links", "bb_buttons", "map_fix",
            "watch_prices", "quiet_socket", "report_black", "look_alikes", "chat_warnings", "review_check", "scam_report", "new_sellers", "fit_photos",
        )

        /** Newer ones that are off until turned on. */
        private val OFF = setOf("hide_no_photo", "hide_new_listing", "hide_stats", "hide_browse", "forum_link", "report_cards", "report_page", "hide_repeats", "chat_plain", "simple_orders", "top_only", "link_addresses", "js_free", "instant_old")

        /** How the wall starts. This is the only place that says so. It is on because the phone tests ran it without a fault. */
        private const val WALL = true

        /** The settings page can change these too, but they stay on this phone. */
        private val HERE = setOf("auto_reply", "native_push", "keep_log", "backup_every", "wall")
        private val YOURS = FLAGS + OFF + setOf(
            "theme", "theme_changes", "theme_copies", "check_every", "instant", "by_schedule", "schedule", "remind_every", "quiet_from", "quiet_to",
            "searches", "followed", "hidden", "hide_gone", "hide_old", "hide_flagged", "hide_banner", "hide_featured", "hide_categories",
            "hide_subtitles", "hide_buttons", "hide_ad", "no_photo", "account_off", "notes",
            "replies", "auto_reply_text", "trollbox_full", "forum_daily", "listings_every", "forum_every", "prices_every",
            "message_detail", "icon_on_alerts", "forum_newest", "forum_sections", "wide", "trollbox_place", "trollbox_clear", "report_wait", "settings_look", "help_clear",
            "words_not_listings", "words_forum", "words_trollbox", "trollbox_words", "listing_words", "chat_keep", "chat_every",
        ) + Follow.entries.map { it.names } + Place.entries.map { it.shown } + TELLS.map { "tell_$it" }
    }
}
