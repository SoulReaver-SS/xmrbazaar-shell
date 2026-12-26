package app.bazaarshell

import android.content.ContentValues
import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.withContext

/** The forum's text on this phone, so it can be searched. The site itself has no forum search. */
class ForumIndex private constructor(context: Context) : SQLiteOpenHelper(context, "forum.db", null, 1) {
    /** @param author empty when only the title of the topic matches */
    data class Hit(val title: String, val author: String, val text: String, val link: String)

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
    }

    /** It is only a copy of public pages, so starting over is simpler than converting. */
    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) {
        db.execSQL("DROP TABLE IF EXISTS topics")
        db.execSQL("DROP TABLE IF EXISTS posts")
        onCreate(db)
    }

    fun isEmpty() = count("SELECT count(*) FROM topics") == 0
    /** Topics that are known by title but were not read to the end. */
    fun unreadTopics() = count("SELECT count(*) FROM topics WHERE read < posts")
    private fun count(sql: String) = readableDatabase.rawQuery(sql, null).use { it.moveToFirst(); it.getInt(0) }

    /** Newest topics first. What you type stays in this database query and is never sent or saved. */
    fun search(typed: String, hidden: List<String>): List<Hit> {
        val query = ForumPages.query(typed) ?: return emptyList()
        // p.posts is the search table itself. Plain "posts" would also match the column in topics.
        val sql = "SELECT t.title, p.author, snippet(p.posts, '', '', '...', 4, 28), p.topic, p.page, p.post " +
            "FROM posts p JOIN topics t ON t.id = CAST(p.topic AS INTEGER) WHERE p.posts MATCH ? " +
            "ORDER BY t.id DESC, CAST(p.page AS INTEGER) DESC LIMIT 200"
        val hits = readableDatabase.rawQuery(sql, arrayOf(query)).use { row ->
            buildList {
                while (row.moveToNext()) {
                    val author = row.getString(1)
                    if (hidden.any { it.equals(author, ignoreCase = true) }) continue
                    val topic = "${Alerts.SITE}/forum/topic/${row.getString(3)}/"
                    val link = if (row.getString(4) == TITLE) topic else "${topic}page/${row.getString(4)}/#${row.getString(5)}"
                    add(Hit(row.getString(0), author, row.getString(2), link))
                }
            }
        }
        // A title on its own only helps when no post of that topic is listed.
        val listed = hits.filter { it.author.isNotEmpty() }.map { it.title }.toSet()
        return hits.filter { it.author.isNotEmpty() || it.title !in listed }
    }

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
        private const val TITLE = "0" // not a page of the topic, but its title
        private var one: ForumIndex? = null

        /** The search screen and the download share it. */
        @Synchronized
        fun of(context: Context): ForumIndex = one ?: ForumIndex(context.applicationContext).also { one = it }
    }
}
