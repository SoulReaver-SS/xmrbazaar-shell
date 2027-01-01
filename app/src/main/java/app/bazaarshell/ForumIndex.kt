package app.bazaarshell

import android.content.ContentValues
import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.withContext

/** The forum's text on this phone, so it can be searched. The site itself has no forum search. */
class ForumIndex private constructor(context: Context) : SQLiteOpenHelper(context, "forum.db", null, 2) {
    /** @param marks what to mark in the text, as from and to */
    data class Text(val text: String, val marks: List<Pair<Int, Int>>)

    /** @param author empty when only the title of the topic matches */
    data class Hit(val title: Text, val author: String, val text: Text, val link: String)

    /** @param meant for a word that is nowhere on the forum, the one it searched for in its place */
    data class Found(val hits: List<Hit>, val total: Int, val meant: List<Pair<String, String>>)

    /** What the order of the results needs to know about the forum as a whole. @param last the newest post of each topic */
    private class Forum(val posts: Int, val length: Double, val last: Map<Int, Int>) {
        val newest = last.values.maxOrNull() ?: 0
    }

    @Volatile private var forum: Forum? = null

    init {
        setWriteAheadLoggingEnabled(true) // searching works while the download writes
    }

    override fun onCreate(db: SQLiteDatabase) {
        db.execSQL("CREATE TABLE topics(id INTEGER PRIMARY KEY, title TEXT NOT NULL, posts INTEGER NOT NULL, read INTEGER NOT NULL DEFAULT 0)")
        // The search table keeps types as given and never matches 12 to '12', so everything in it is text.
        db.execSQL(
            "CREATE VIRTUAL TABLE posts USING fts4(topic, page, post, author, body, " +
                "notindexed=topic, notindexed=page, notindexed=post, notindexed=author, tokenize=unicode61)"
        )
        listWords(db)
    }

    /** Every word on the forum with the number of posts that have it. It reads the search table itself, so it takes no space. */
    private fun listWords(db: SQLiteDatabase) {
        runCatching { db.execSQL("CREATE VIRTUAL TABLE words USING fts4aux(posts)") } // without it, only the help with typos is missing
    }

    /** Version 2 only added the list of words, so nothing has to be downloaded again. */
    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) = listWords(db)

    fun isEmpty() = count("SELECT count(*) FROM topics") == 0
    /** Topics that are known by title but were not read to the end. */
    fun unreadTopics() = count("SELECT count(*) FROM topics WHERE read < posts")
    private fun count(sql: String) = readableDatabase.rawQuery(sql, null).use { it.moveToFirst(); it.getInt(0) }

    /** What you type stays in these database queries and is never sent or saved. ForumQuery has the rules. */
    fun search(typed: String, hidden: List<String>, newest: Boolean): Found {
        var query = ForumQuery.parse(typed)
        if (query.isEmpty) return Found(emptyList(), 0, emptyList())
        val all = forum ?: readForum().also { forum = it }
        fun having(match: String) = readableDatabase.rawQuery("SELECT count(*) FROM posts WHERE posts MATCH ?", arrayOf(match)).use { it.moveToFirst(); it.getInt(0) }

        val meant = query.words.filter { having("$it*") == 0 }.mapNotNull { word -> ForumQuery.meant(word, words().asSequence())?.let { word to it } }
        if (meant.isNotEmpty()) query = query.copy(words = query.words.map { word -> meant.toMap()[word] ?: word }.distinct())
        val rarity = query.words.map { having("$it*") }.plus(query.phrases.map { having("\"${it.joinToString(" ")}\"") }).map { ForumQuery.rarity(all.posts, it) }

        class Match(val topic: Int, val page: String, val post: String, val author: String, val body: String, val title: String, val spots: List<ForumQuery.Spot>) {
            val number = post.removePrefix("post_").toIntOrNull() ?: 0
            var score = 0.0
        }
        // p.posts is the search table itself. Plain "posts" would also match the column in topics.
        val match = query.match()
        val sql = "SELECT CAST(p.topic AS INTEGER), p.page, p.post, p.author, p.body, t.title FROM posts p JOIN topics t ON t.id = CAST(p.topic AS INTEGER)" +
            if (match == null) "" else " WHERE p.posts MATCH ?"
        val found = readableDatabase.rawQuery(sql, match?.let { arrayOf(it) }).use { row ->
            buildList {
                while (row.moveToNext()) {
                    val author = row.getString(3)
                    if (!query.isBy(author) || hidden.any { it.equals(author, ignoreCase = true) }) continue
                    val spots = query.find(author, ForumQuery.tokens(row.getString(4))) ?: continue
                    add(Match(row.getInt(0), row.getString(1), row.getString(2), author, row.getString(4), row.getString(5), spots))
                }
            }
        }
        val titles = found.map { it.title }.distinct().associateWith { query.spots(ForumQuery.tokens(it)) }
        // A title on its own only helps when no post of that topic is listed. A deleted post moves the later ones up a page, so one can be on two.
        val (alone, posts) = found.partition { it.page == TITLE }
        val listed = posts.map { it.topic }.toSet()
        val hits = posts.distinctBy { it.post } + alone.filter { it.topic !in listed }
        hits.forEach {
            it.score = query.score(it.spots, it.body.length, all.length, titles.getValue(it.title), rarity, it.number.toDouble() / maxOf(all.newest, 1))
        }
        fun age(it: Match) = if (it.page == TITLE) all.last[it.topic] ?: 0 else it.number
        val best = if (newest) hits.sortedByDescending(::age) else hits.sortedWith(compareByDescending<Match> { it.score }.thenByDescending(::age))
        return Found(best.take(MOST).map {
            val title = Text(it.title, titles.getValue(it.title).map { spot -> spot.from to spot.to })
            val topic = "${Alerts.SITE}/forum/topic/${it.topic}/"
            if (it.page == TITLE) Hit(title, "", Text("", emptyList()), topic)
            else Hit(title, it.author, part(it.body, query, it.spots), "${topic}page/${it.page}/#${it.post}")
        }, hits.size, meant)
    }

    /** The words around what was found. */
    private fun part(body: String, query: ForumQuery, spots: List<ForumQuery.Spot>): Text {
        val (from, to) = query.around(body, spots)
        val before = if (from > 0) "... " else ""
        val marks = spots.filter { it.from >= from && it.to <= to }.map { it.from - from + before.length to it.to - from + before.length }
        return Text(before + body.substring(from, to) + if (to < body.length) " ..." else "", marks)
    }

    private fun readForum(): Forum {
        var posts = 0
        var length = 0L
        val last = mutableMapOf<Int, Int>()
        val sql = "SELECT CAST(topic AS INTEGER), max(CAST(substr(post, 6) AS INTEGER)), count(*), sum(length(body)) FROM posts WHERE page != ? GROUP BY topic" // post is like post_29
        readableDatabase.rawQuery(sql, arrayOf(TITLE)).use { row ->
            while (row.moveToNext()) {
                last[row.getInt(0)] = row.getInt(1)
                posts += row.getInt(2)
                length += row.getLong(3)
            }
        }
        return Forum(posts, length.toDouble() / maxOf(posts, 1), last)
    }

    private fun words(): List<Pair<String, Int>> = runCatching {
        readableDatabase.rawQuery("SELECT term, documents FROM words WHERE col = '*'", null).use { buildList { while (it.moveToNext()) add(it.getString(0) to it.getInt(1)) } }
    }.getOrDefault(emptyList())

    /** Fetches what is new, one page at a time with a pause between. Can be stopped at any point and picks up from there. */
    suspend fun update(prefs: Prefs, progress: suspend (String) -> Unit) = withContext(Dispatchers.IO) {
        /** Without your login, and with a pause before each one, to go easy on the site. */
        suspend fun page(path: String): String {
            delay(PAUSE)
            return Alerts.fetch(prefs, "${Alerts.SITE}/forum/$path", signedIn = false)
        }
        progress("Reading the list of topics...")
        val known = mutableSetOf<Int>()
        for (section in ForumPages.sections(page(""), Alerts.SITE)) {
            var number = 1
            while (true) {
                val topics = ForumPages.topics(page(if (number == 1) "$section/" else "$section/page/$number/")).filter { known.add(it.id) }
                if (topics.isEmpty()) break
                topics.forEach(::save)
                number++
            }
        }
        val waiting = readableDatabase.rawQuery("SELECT id, title, posts, read FROM topics WHERE read < posts ORDER BY id DESC", null).use {
            buildList { while (it.moveToNext()) add(ForumPages.Topic(it.getInt(0), it.getString(1), it.getInt(2)) to it.getInt(3)) }
        }
        waiting.forEachIndexed { i, (topic, read) ->
            progress("Reading topic ${i + 1} of ${waiting.size}. You can search while this runs.")
            for (number in ForumPages.pagesToRead(read, topic.posts)) {
                val posts = ForumPages.posts(page("topic/${topic.id}/page/$number/"))
                store(topic.id, number, posts)
            }
            writableDatabase.execSQL("UPDATE topics SET read = posts WHERE id = ?", arrayOf<Any>(topic.id))
        }
    }

    /** Only the title and the number of posts. How far it was read stays as it is, so the next run knows what to open. */
    private fun save(topic: ForumPages.Topic) {
        val db = writableDatabase
        val values = ContentValues().apply { put("title", topic.title); put("posts", topic.posts) }
        if (db.update("topics", values, "id = ?", arrayOf(topic.id.toString())) > 0) return
        db.insert("topics", null, values.apply { put("id", topic.id) })
        // The title is searchable right away, before the topic itself has been read.
        add(db, topic.id, TITLE.toInt(), ForumPages.Post("", "", topic.title))
    }

    /** A page replaces its older copy as a whole, because its last posts may have come since. All or nothing, if it gets stopped. */
    private fun store(topic: Int, page: Int, posts: List<ForumPages.Post>) {
        val db = writableDatabase
        db.beginTransaction()
        try {
            db.delete("posts", "topic = ? AND page = ?", arrayOf(topic.toString(), page.toString()))
            posts.forEach { add(db, topic, page, it) }
            db.setTransactionSuccessful()
        } finally {
            db.endTransaction()
        }
        forum = null // counted again by the next search
    }

    /** Everything in it as text, topic by topic. A deleted post moves the later ones up a page, so one can be in here twice. */
    fun export(to: java.io.Writer) {
        val line = "=".repeat(72)
        val topics = readableDatabase.rawQuery("SELECT id, title FROM topics ORDER BY id", null).use { buildList { while (it.moveToNext()) add(it.getInt(0) to it.getString(1)) } }
        val posts = mutableMapOf<Int, MutableList<Pair<String, Long>>>() // what to read, so not all of the text is in memory at once
        readableDatabase.rawQuery("SELECT CAST(topic AS INTEGER), post, rowid FROM posts WHERE page != ? ORDER BY CAST(page AS INTEGER), rowid", arrayOf(TITLE)).use {
            while (it.moveToNext()) posts.getOrPut(it.getInt(0)) { mutableListOf() } += it.getString(1) to it.getLong(2)
        }
        for ((id, title) in topics) {
            to.write("$line\n$title\n${Alerts.SITE}/forum/topic/$id/\n$line\n\n")
            posts[id].orEmpty().distinctBy { it.first }.chunked(200).forEach { some ->
                val texts = readableDatabase.rawQuery("SELECT rowid, author, body FROM posts WHERE rowid IN (${some.joinToString(",") { "${it.second}" }})", null).use {
                    buildMap { while (it.moveToNext()) put(it.getLong(0), it.getString(1) to it.getString(2)) }
                }
                some.forEach { (post, row) -> texts[row]?.let { (author, body) -> to.write("#${post.removePrefix("post_")} $author:\n$body\n\n") } }
            }
        }
    }

    /** As text, see onCreate. */
    private fun add(db: SQLiteDatabase, topic: Int, page: Int, post: ForumPages.Post) {
        db.insert("posts", null, ContentValues().apply {
            put("topic", topic.toString())
            put("page", page.toString())
            put("post", post.id)
            put("author", post.author)
            put("body", post.text)
        })
    }

    companion object {
        private const val PAUSE = 350L
        private const val MOST = 200 // results that are shown
        private const val TITLE = "0" // not a page of the topic, but its title
        private var one: ForumIndex? = null

        /** The search screen and the download share it. */
        @Synchronized
        fun of(context: Context): ForumIndex = one ?: ForumIndex(context.applicationContext).also { one = it }
    }
}
