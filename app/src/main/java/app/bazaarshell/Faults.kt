package app.bazaarshell

/** What the log says about errors: what kind and where, never someone's words. No Android in here, so that it can be tested. */
object Faults {
    /** The word to look for. */
    const val WRONG = "ERROR"

    private val quoted = Regex("\"[^\"]*\"?|'[^']*'?|`[^`]*`?|[“„][^”“]*[”“]?")
    private val long = Regex("[\\w+/=\\-.:%]{16,}")

    /** Something the site, Google or an error said. Anything long enough to be a key or an id is cut out. */
    fun clean(text: String): String = text.replace(Regex("\\s+"), " ").replace(long, "[...]").trim().take(160)

    /** Someone's words can be in the text of an error, mostly in quotes. So those go, except for names of things in our own page code. */
    fun words(text: String): String = clean(text.replace(Regex("(reading|setting) '(\\w+)'"), "$1 $2").replace(quoted, "[...]").replace(Regex("https?:\\S+"), "[...]"))

    /** With what was behind it, and the first place in our own code. */
    fun why(error: Throwable): String {
        val behind = generateSequence(error.cause) { it.cause }.take(3).lastOrNull()
        val at = (error.stackTrace + behind?.stackTrace.orEmpty()).firstOrNull { it.className.startsWith("app.bazaarshell.") && it.className.substringBefore('$') != Faults::class.java.name }
        return "${error.javaClass.simpleName}: ${words(error.message.orEmpty())}" + (behind?.let { ", because of ${it.javaClass.simpleName}: ${words(it.message.orEmpty())}" } ?: "") +
            (at?.let { ", ${it.fileName} line ${it.lineNumber}" } ?: "")
    }

    /**
     * An error on a page. All of our page code is one script there.
     * @param starts where each file begins in it, in order
     */
    fun place(starts: List<Pair<String, Int>>, line: Int, column: Int): String =
        starts.lastOrNull { it.second <= line }?.let { (name, from) -> "$name line ${line - from + 1}:$column" } ?: "line $line:$column"

    /** Counts what goes wrong again and again, so it can't fill the log. */
    class Counter(private val most: Int = 200) {
        private val times = object : LinkedHashMap<String, Int>() {
            override fun removeEldestEntry(eldest: MutableMap.MutableEntry<String, Int>) = size > most
        }

        /** What to write down: the line itself the first time, how often it was after 10, 100 and so on, and nothing in between. */
        @Synchronized fun line(text: String): String? {
            val now = (times.remove(text) ?: 0) + 1
            times[text] = now
            return if (now == 1) text else if (now >= 10 && now.toString().trimEnd('0') == "1") "$text ($now times by now)" else null
        }

        /** @return how many different things since the app started, and how often in all */
        @Synchronized fun count() = times.size to times.values.sum()
        @Synchronized fun repeated(): List<String> = times.filterValues { it > 1 }.map { (text, n) -> "$n times: $text" }
        @Synchronized fun clear() = times.clear()
    }
}
