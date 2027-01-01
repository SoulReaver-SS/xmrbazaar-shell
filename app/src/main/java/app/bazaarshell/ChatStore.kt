package app.bazaarshell

import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import android.database.sqlite.SQLiteStatement
import java.io.Writer
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * What the app remembers of the trollbox, on this phone only. The extension has the same in chat.js.
 *
 * prints: a number for each text that showed (see WordList.print), to find repeats. The number is the key, so a lookup takes
 * the same few steps however many there are.
 * said: the messages themselves, only if you turned that on.
 */
class ChatStore(context: Context, name: String? = "trollbox.db") : SQLiteOpenHelper(context, name, null, 1) {
    /** @param at when it was sent, in seconds */
    data class Said(val id: Long, val at: Long, val name: String, val text: String)

    init {
        setWriteAheadLoggingEnabled(true) // a page can ask while a check writes
    }

    override fun onCreate(db: SQLiteDatabase) {
        db.execSQL("CREATE TABLE prints(print INTEGER PRIMARY KEY, id INTEGER NOT NULL, at INTEGER NOT NULL)")
        db.execSQL("CREATE INDEX prints_at ON prints(at)")
        db.execSQL("CREATE TABLE said(id INTEGER PRIMARY KEY, at INTEGER NOT NULL, name TEXT NOT NULL, text TEXT NOT NULL)")
        db.execSQL("CREATE INDEX said_at ON said(at)")
    }

    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) = Unit

    /**
     * Which of these are repeats. The first copy that showed is remembered with its number, so it also shows after the page
     * loads again. Once its time is over the next one counts as the first.
     * @param shown pairs of a message's number and its print, the oldest first
     * @param days how long a text counts, 0 for always
     */
    fun repeats(shown: List<Pair<Long, Long>>, days: Int, now: Long = System.currentTimeMillis() / 1000): List<Long> {
        val since = if (days == 0) 0 else now - days * DAY
        val first = mutableMapOf<Long, Long>()
        shown.chunked(500).forEach { some ->
            readableDatabase.rawQuery("SELECT print, id FROM prints WHERE print IN (${some.joinToString(",") { "${it.second}" }}) AND at >= $since", null).use { row ->
                while (row.moveToNext()) first[row.getLong(0)] = row.getLong(1)
            }
        }
        val added = linkedMapOf<Long, Long>()
        val repeats = shown.filter { (id, print) ->
            val known = first[print] ?: id.also {
                first[print] = id
                added[print] = id
            }
            known != id
        }.map { it.first }
        if (added.isNotEmpty()) inOneGo("INSERT OR REPLACE INTO prints(print, id, at) VALUES(?, ?, ?)", added.entries) { (print, id) ->
            bindLong(1, print)
            bindLong(2, id)
            bindLong(3, now)
        }
        return repeats
    }

    /** Whether you already saw this text, in another message. */
    fun isRepeat(id: Long, print: Long, days: Int, now: Long = System.currentTimeMillis() / 1000): Boolean =
        readableDatabase.rawQuery("SELECT 1 FROM prints WHERE print = ? AND at >= ? AND id != ?", arrayOf("$print", "${if (days == 0) 0 else now - days * DAY}", "$id")).use { it.moveToFirst() }

    /** The ones that are not saved yet. */
    fun missing(ids: List<Long>): List<Long> {
        if (ids.isEmpty()) return ids
        val there = readableDatabase.rawQuery("SELECT id FROM said WHERE id BETWEEN ? AND ?", arrayOf("${ids.min()}", "${ids.max()}")).use { row ->
            buildSet { while (row.moveToNext()) add(row.getLong(0)) }
        }
        return ids.filter { it !in there }
    }

    fun save(messages: List<Said>) {
        if (messages.isNotEmpty()) inOneGo("INSERT OR IGNORE INTO said(id, at, name, text) VALUES(?, ?, ?, ?)", messages) {
            bindLong(1, it.id)
            bindLong(2, it.at)
            bindString(3, it.name)
            bindString(4, it.text)
        }
    }

    /** Many rows for the price of one write. */
    private fun <T> inOneGo(sql: String, rows: Collection<T>, bind: SQLiteStatement.(T) -> Unit) {
        val db = writableDatabase
        db.beginTransactionNonExclusive()
        try {
            db.compileStatement(sql).use { one ->
                rows.forEach {
                    one.bind(it)
                    one.execute()
                }
            }
            db.setTransactionSuccessful()
        } finally {
            db.endTransaction()
        }
    }

    /** Takes out what is over. Once a day is enough, because what is over doesn't count anyway. */
    fun sweep(days: Int, now: Long = System.currentTimeMillis() / 1000) {
        if (days == 0) return
        val before = arrayOf("${now - days * DAY}")
        writableDatabase.delete("prints", "at < ?", before)
        writableDatabase.delete("said", "at < ?", before)
    }

    /**
     * The newest messages with these words, in the text or the name.
     * @param hidden people whose messages stay out
     */
    fun search(typed: String, hidden: List<String>, most: Int = 200): List<Said> {
        val found = mutableListOf<Said>()
        // The database finds plain letters by itself, which leaves little to read. Its LIKE knows no other alphabets, so the rest is checked here.
        val plain = typed.lowercase(Locale.ROOT).split(' ').filter { word -> word.isNotEmpty() && word[0] != '-' && word.all { it in 'a'..'z' || it in '0'..'9' } }
        val where = plain.joinToString(" AND ") { "(text LIKE ? OR name LIKE ?)" }
        readableDatabase.rawQuery("SELECT id, at, name, text FROM said" + (if (plain.isEmpty()) "" else " WHERE $where") + " ORDER BY id DESC", plain.flatMap { listOf("%$it%", "%$it%") }.toTypedArray()).use { row ->
            while (found.size < most && row.moveToNext()) {
                val one = Said(row.getLong(0), row.getLong(1), row.getString(2), row.getString(3))
                if ((typed.isBlank() || WordList.fits("${one.name} ${one.text}", typed)) && hidden.none { it.equals(one.name, ignoreCase = true) }) found += one
            }
        }
        return found
    }

    /** How many messages and how many prints there are. */
    fun count(): Pair<Int, Int> = readableDatabase.rawQuery("SELECT (SELECT count(*) FROM said), (SELECT count(*) FROM prints)", null).use { it.moveToFirst(); it.getInt(0) to it.getInt(1) }

    /** @param all also what finds the repeats */
    fun clear(all: Boolean) {
        writableDatabase.delete("said", null, null)
        if (all) writableDatabase.delete("prints", null, null)
        runCatching { writableDatabase.execSQL("VACUUM") } // or the texts would still be in the file
    }

    /** One line for each message, the oldest first. */
    fun export(to: Writer) {
        val time = SimpleDateFormat("yyyy-MM-dd HH:mm", Locale.ROOT)
        readableDatabase.rawQuery("SELECT at, name, text FROM said ORDER BY id", null).use { row ->
            while (row.moveToNext()) to.write("${time.format(Date(row.getLong(0) * 1000))} ${row.getString(1)}: ${row.getString(2).replace(BREAKS, " ")}\n")
        }
    }

    companion object {
        private const val DAY = 86_400L
        private val BREAKS = Regex("\\s*\\n\\s*")
        private var one: ChatStore? = null

        /** Pages, checks and the settings share it. */
        @Synchronized
        fun of(context: Context): ChatStore = one ?: ChatStore(context.applicationContext).also { one = it }
    }
}
