package app.bazaarshell

import android.content.Context
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONException
import org.json.JSONObject
import java.io.IOException

/** What repeats.js on a page asks for, and the look at the trollbox during a check. The extension has the same rules in background.js and chat.js. */
object Trollbox {
    private const val MOST = 1000 // numbers or messages from a page in one go
    private val lock = Mutex()

    /**
     * Something from repeats.js. Names and texts come from the page, so they only ever end up in the saved chat or an alert.
     * @return what the page wants to know, if anything
     */
    suspend fun heard(context: Context, data: String): JSONObject? = lock.withLock {
        val prefs = Prefs(context)
        withContext(Dispatchers.IO) {
            try {
                val from = JSONObject(data)
                from.optJSONArray("hits")?.let { hits ->
                    val found = hits.rows().map { Hit(ChatStore.Said(it.getLong(0), it.optLong(4), it.getString(1).take(40), it.getString(2).take(500)), it.getLong(3)) }
                    alert(context, prefs, found, seen = from.optBoolean("front"), newest = from.optLong("newest"))
                }
                if (prefs.keepChat) from.optJSONArray("save")?.let { all ->
                    ChatStore.of(context).save(all.rows().map { ChatStore.Said(it.getLong(0), it.getLong(1), it.getString(2).take(40), it.getString(3).take(1000)) })
                }
                val look = from.optJSONArray("look")
                val have = from.optJSONArray("have")
                when {
                    look != null -> {
                        val shown = look.rows().map { it.getLong(0) to it.getLong(1) }
                        val from = System.nanoTime()
                        val repeats = ChatStore.of(context).repeats(shown, prefs.chatDays)
                        prefs.log("trollbox on a page: ${shown.size} messages, ${repeats.size} repeats, looked up in ${(System.nanoTime() - from) / 1_000_000} ms")
                        JSONObject().put("asked", JSONArray(shown.map { it.first })).put("repeats", JSONArray(repeats))
                    }
                    have != null && prefs.keepChat -> JSONObject().put("need", JSONArray(ChatStore.of(context).missing(List(minOf(have.length(), MOST)) { have.getLong(it) })))
                    else -> null
                }
            } catch (e: JSONException) {
                prefs.wrong("what a page said about the trollbox", e)
                null // not from our page
            }
        }
    }

    private fun JSONArray.rows() = List(minOf(length(), MOST)) { getJSONArray(it) }

    private class Hit(val said: ChatStore.Said, val print: Long)

    enum class Why { PERSON, WORD }

    /**
     * Why a message is worth an alert, the strongest reason first: who wrote it, then a word in it. whyTold() in the extension is the same.
     * @param first the first look. Then only what someone said after you ticked the trollbox for them counts
     * @param people who you follow there, by their names in small letters, with the time in seconds you ticked it, 0 when that is not known
     * @param not words you hide there
     */
    fun why(said: ChatStore.Said, first: Boolean, people: Map<String, Long>, words: List<String>, not: List<String>): Why? {
        fun any(lines: List<String>) = lines.any { WordList.fits(said.text, it, whole = true) }
        val since = people[said.name.lowercase()]
        return when {
            since == null && words.isEmpty() || any(not) -> null
            since != null && said.at >= since && (!first || since > 0) -> Why.PERSON
            !first && any(words) -> Why.WORD
            else -> null
        }
    }

    /** Reads what is new in the trollbox, saves it if you want that, and alerts about people you follow and words you watch for. Returns how many there were. */
    suspend fun check(context: Context, prefs: Prefs): Int {
        if (prefs.searchesFor(Prefs.Where.TROLLBOX).isEmpty() && prefs.followedFor(Prefs.Follow.TROLLBOX).isEmpty()) {
            prefs.chatNewest = null // start fresh next time, instead of alerting about everything since
            prefs.lastChat = 0
            return 0
        }
        val now = System.currentTimeMillis()
        if (!Schedule.isDue(now, prefs.lastChat, prefs.chatEvery, prefs.pace)) return 0
        prefs.lastChat = now // first, so a trollbox that fails is not asked again at every check
        val known = prefs.chatNewest
        val fresh = withContext(Dispatchers.IO) {
            try {
                TrollboxFeed.connected(prefs.userAgent) { ask -> TrollboxFeed.since(known, ask) }
            } catch (e: JSONException) {
                throw IOException("the trollbox answered something else")
            }
        }
        val read = System.currentTimeMillis()
        return lock.withLock {
            withContext(Dispatchers.IO) { if (prefs.keepChat) ChatStore.of(context).save(fresh) }
            prefs.log("trollbox as a guest: ${fresh.size} new messages, read in ${read - now} ms${if (prefs.keepChat) ", saved in ${System.currentTimeMillis() - read} ms" else ""}")
            val told = alert(context, prefs, fresh.filter { it.name != prefs.username }.map { Hit(it, WordList.print(it.name, it.text)) }, seen = false, newest = fresh.lastOrNull()?.id ?: 0)
            fresh.lastOrNull()?.let { prefs.chatNewest = maxOf(it.id, prefs.chatNewest ?: 0) }
            told
        }
    }

    /**
     * @param all what is new, whether it is worth an alert or not
     * @param seen you had the box open in front of you, so there is nothing to tell
     * @param newest the newest message anyone knows of now, for when this is the first look
     */
    private fun alert(context: Context, prefs: Prefs, all: List<Hit>, seen: Boolean, newest: Long): Int {
        if (!prefs.alertsOn) return 0
        val known = prefs.chatNewest
        if (known == null && newest > 0) prefs.chatNewest = newest
        val since = prefs.chatSince
        val people = prefs.followedFor(Prefs.Follow.TROLLBOX).associate { name -> name.lowercase().let { it to (since[it] ?: 0L) } }
        val words = prefs.searchesFor(Prefs.Where.TROLLBOX)
        val not = prefs.trollboxWords
        val byPerson = LinkedHashMap<String, MutableList<String>>()
        val told = prefs.chatTold.toMutableList()
        val repeats = prefs.hideRepeats
        var count = 0
        var old = 0
        var hides = 0
        var twice = 0
        var onScreen = 0
        var over = 0
        for (hit in all.sortedBy { it.said.id }) {
            val said = hit.said
            val print = hit.print
            val at = if (seen) said.at + 59 else said.at // a page only knows the minute, and what you saw is never news
            val reason = why(said.copy(at = at), first = known == null, people, words, not) ?: continue
            if (known != null && said.id <= known || told.any { it.first == said.id }) {
                old++
                continue
            }
            if (prefs.isHiddenIn(said.name, Place.TROLLBOX)) {
                hides++
                continue
            }
            val again = repeats && print != 0L && (told.any { it.second == print } || ChatStore.of(context).isRepeat(said.id, print, prefs.chatDays))
            told += said.id to print
            if (seen) onScreen++ else if (again) twice++
            if (seen || again) continue
            val more = byPerson[said.name].takeIf { reason == Why.PERSON }
            when {
                more != null -> more += said.text
                count >= 5 -> over++
                else -> {
                    if (reason == Why.PERSON) byPerson[said.name] = mutableListOf(said.text) else Alerts.fromTrollbox(context, said)
                    count++
                }
            }
        }
        byPerson.forEach { (name, texts) -> Alerts.fromTrollbox(context, name, texts) }
        prefs.chatTold = told
        prefs.held(
            "in the trollbox", "told already" to old, "by people you hide there" to hides, "on your screen" to onScreen, "a repeat" to twice,
            "more than fit in one go" to over,
        )
        return count
    }

    /** Once a day, what is over goes. */
    suspend fun sweep(context: Context, prefs: Prefs) {
        val now = System.currentTimeMillis()
        if (!prefs.hideRepeats && !prefs.keepChat || now - prefs.lastSweep < 86_400_000) return
        prefs.lastSweep = now
        withContext(Dispatchers.IO) { ChatStore.of(context).sweep(prefs.chatDays) }
        prefs.log("trollbox: took out what is over, ${System.currentTimeMillis() - now} ms")
    }
}
