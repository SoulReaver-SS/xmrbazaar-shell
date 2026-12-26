package app.bazaarshell

import java.text.Normalizer
import kotlin.math.ln
import kotlin.math.max

/**
 * What you typed into the forum search, and how well a post fits it. extension/search.js does the same in the browser, and
 * tests/search.json holds the examples that both have to get right, so change the two together.
 *
 * The order is BM25, the usual measure of search engines: rare words count more than common ones, a word that comes up often
 * counts more, but less each time, and long posts get no advantage from being long. On top of that a whole word beats the
 * beginning of a longer one, words in the title count extra, words close together beat words far apart, and newer posts win
 * between equals.
 *
 * @param words each has to be in the post, or be the start of a word in it
 * @param phrases words that have to follow each other exactly, from "quotes"
 * @param without words that must not be in it, from -word
 * @param by the start of the author's name, from by:name
 */
data class ForumQuery(val words: List<String>, val phrases: List<List<String>>, val without: List<String>, val by: String) {
    /** A word of a text and where it stands. */
    data class Token(val plain: String, val from: Int, val to: Int)

    /** What to mark in a text. term is the number of the word or phrase. */
    data class Spot(val from: Int, val to: Int, val term: Int, val exact: Boolean, val at: Int)

    val isEmpty get() = words.isEmpty() && phrases.isEmpty() && by.isEmpty()
    private val terms get() = words.map(::listOf) + phrases

    /** For the search table, which finds the posts to look at. Null when any post may do, for example for by:name alone. */
    fun match(): String? = (words.map { "$it*" } + phrases.map { "\"${it.joinToString(" ")}\"" }).joinToString(" ").ifEmpty { null }

    /** Every place where a word or phrase stands in the text. */
    fun spots(tokens: List<Token>): List<Spot> = buildList {
        tokens.forEachIndexed { at, token ->
            words.forEachIndexed { term, word -> if (token.plain.startsWith(word)) add(Spot(token.from, token.to, term, token.plain == word, at)) }
            phrases.forEachIndexed { i, phrase ->
                if (at + phrase.size <= tokens.size && phrase.indices.all { tokens[at + it].plain == phrase[it] }) add(Spot(token.from, tokens[at + phrase.size - 1].to, words.size + i, true, at))
            }
        }
    }

    /** Whether by:name lets this one through. Worth asking before a text is cut into words, which is the slow part. */
    fun isBy(author: String) = by.isEmpty() || plain(author).startsWith(by)

    /** Null unless the post has everything you asked for and nothing you ruled out. */
    fun find(author: String, tokens: List<Token>): List<Spot>? {
        if (!isBy(author) || tokens.any { it.plain in without }) return null
        return spots(tokens).takeIf { found -> terms.indices.all { term -> found.any { it.term == term } } }
    }

    /**
     * @param size how long the post is, average how long a post is on average
     * @param title the spots in the title of its topic
     * @param rarity see rarity(), one for each word and phrase
     * @param age 0 for the oldest post, 1 for the newest
     */
    fun score(spots: List<Spot>, size: Int, average: Double, title: List<Spot>, rarity: List<Double>, age: Double): Double {
        fun weight(spot: Spot) = if (spot.exact) 1.0 else 0.4
        val fit = terms.indices.sumOf { term ->
            val often = spots.filter { it.term == term }.sumOf { weight(it) }
            val inTitle = title.filter { it.term == term }.maxOfOrNull { weight(it) } ?: 0.0
            rarity[term] * (often * 2.2 / (often + 1.2 * (0.4 + 0.6 * size / max(average, 1.0))) + 1.5 * inTitle)
        }
        return fit * (1 + 0.5 * closeness(spots)) * (1 + 0.15 * age)
    }

    /** 1 when all words stand next to each other, close to 0 when they are far apart. 0 for a single word. */
    private fun closeness(spots: List<Spot>): Double {
        if (terms.size < 2) return 0.0
        val last = IntArray(terms.size) { -1 }
        var best = Int.MAX_VALUE
        spots.forEach { spot ->
            last[spot.term] = spot.at
            if (last.all { it >= 0 }) best = minOf(best, spot.at - last.min() + 1)
        }
        return if (best == Int.MAX_VALUE) 0.0 else minOf(1.0, terms.size.toDouble() / best)
    }

    /** The part of a text with the most different words in it, as from and to. */
    fun around(text: String, spots: List<Spot>): Pair<Int, Int> {
        if (spots.isEmpty()) return 0 to end(text, minOf(text.length, 280), 0)
        fun different(i: Int) = spots.drop(i).filter { it.to < spots[i].from + 200 }.map { it.term }.toSet().size
        val best = spots.indices.maxBy(::different) // the first of several equals
        var from = max(0, spots[best].from - 60)
        val to = minOf(text.length, from + 280)
        if (from > 0) from = minOf(spots[best].from, text.indexOf(' ', from) + 1)
        return from to end(text, to, spots[best].to)
    }

    private fun end(text: String, to: Int, atLeast: Int) = if (to < text.length) max(text.lastIndexOf(' ', to), atLeast) else to

    companion object {
        private val WORD = Regex("[\\p{L}\\p{N}\\p{M}]+")
        private val PART = Regex("(-?)(?:\"([^\"]*)\"?|(\\S+))")

        /** Café is cafe. */
        fun plain(text: String) = Normalizer.normalize(text, Normalizer.Form.NFD).replace(Regex("\\p{M}+"), "").lowercase()

        fun tokens(text: String) = WORD.findAll(text).map { Token(plain(it.value), it.range.first, it.range.last + 1) }.filter { it.plain.isNotEmpty() }.toList()

        fun parse(typed: String): ForumQuery {
            val words = linkedSetOf<String>()
            val phrases = linkedSetOf<List<String>>()
            val without = linkedSetOf<String>()
            var by = ""
            PART.findAll(typed.replace(Regex("[\u201c\u201d\u201e]"), "\"")).forEach { part ->
                val (minus, quoted, single) = part.destructured
                val found = tokens(quoted + single).map { it.plain }
                when {
                    found.isEmpty() -> Unit
                    minus.isNotEmpty() -> without += found
                    quoted.isNotEmpty() -> phrases += found
                    single.startsWith("by:", ignoreCase = true) -> by = plain(single.drop(3).removePrefix("@"))
                    else -> words += found
                }
            }
            return ForumQuery(words.toList(), phrases.toList(), without.toList(), by)
        }

        /** How much a word tells: a lot when few of all posts have it, next to nothing when all do. */
        fun rarity(all: Int, having: Int) = ln(1 + (all - having + 0.5) / (having + 0.5))

        /**
         * The word you may have meant, when nothing on the forum starts with the one you typed. One letter may be wrong, missing, extra or
         * swapped, or two in long words. Between several it takes the closest, then the most common.
         * @param known every word on the forum, with the number of posts that have it
         */
        fun meant(typed: String, known: Sequence<Pair<String, Int>>): String? {
            val allowed = if (typed.length < 4) return null else if (typed.length < 8) 1 else 2
            var best: String? = null
            var least = allowed + 1
            var most = 0
            known.forEach { (word, posts) ->
                if (word.length < 3 || word.length - typed.length !in -allowed..allowed) return@forEach
                val off = distance(typed, word, allowed)
                if (off < least || off == least && off <= allowed && (posts > most || posts == most && word < best!!)) {
                    best = word
                    least = off
                    most = posts
                }
            }
            return best
        }

        /** How many letters have to change, with two swapped neighbors as one change. Stops counting above most. */
        private fun distance(a: String, b: String, most: Int): Int {
            var two = IntArray(0)
            var one = IntArray(b.length + 1) { it }
            for (i in 1..a.length) {
                val now = IntArray(b.length + 1)
                now[0] = i
                for (j in 1..b.length) {
                    now[j] = minOf(one[j] + 1, now[j - 1] + 1, one[j - 1] + if (a[i - 1] == b[j - 1]) 0 else 1)
                    if (i > 1 && j > 1 && a[i - 1] == b[j - 2] && a[i - 2] == b[j - 1]) now[j] = minOf(now[j], two[j - 2] + 1)
                }
                if (now.min() > most) return most + 1
                two = one
                one = now
            }
            return one[b.length]
        }
    }
}
