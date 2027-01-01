package app.bazaarshell

import java.text.Normalizer
import java.util.Locale

/**
 * The rule behind every list of words: what you watch for, and what you hide. And what makes two messages in the trollbox the
 * same. The pages and the browser extension have the same rules in words.js, so change both.
 */
object WordList {
    private val SPACE = Regex("\\s+")
    private val OTHER = Regex("[^\\p{L}\\p{N}]")
    private const val SHORT = 12

    /** Every word of the line has to appear, and a word with - in front must not. @param whole only as words of their own, not as part of another */
    fun fits(text: String, line: String, whole: Boolean = false): Boolean {
        val all = plain(text)
        val words = plain(line).split(SPACE).filter { it.trimStart('-').isNotEmpty() }
        val (without, with) = words.partition { it.startsWith("-") }
        fun has(word: String) = if (whole) alone(all, word) else word in all
        return with.isNotEmpty() && with.all(::has) && without.none { has(it.trimStart('-')) }
    }

    /** NFC, because an \u00f6 can also come as an o with dots after it. And a Turkish \u0130 in small letters keeps its dot as a sign of its own. */
    private fun plain(text: String) = Normalizer.normalize(text, Normalizer.Form.NFC).lowercase(Locale.ROOT).replace("i\u0307", "i").replace('\u2018', '\'').replace('\u2019', '\'')

    /** Writing without spaces between words, where a word can't be told from a part of another. */
    private val DENSE = setOf(
        Character.UnicodeScript.HAN, Character.UnicodeScript.HIRAGANA, Character.UnicodeScript.KATAKANA, Character.UnicodeScript.THAI,
        Character.UnicodeScript.LAO, Character.UnicodeScript.KHMER, Character.UnicodeScript.MYANMAR,
    )

    /** Whether nothing goes on there: beside an emoji or a $ anything may stand, beside a letter or an @ no other letter. */
    private fun ends(last: Char, next: Char?): Boolean {
        fun letter(one: Char) = one.isLetterOrDigit() || one == '_'
        fun dense(one: Char) = Character.UnicodeScript.of(one.code) in DENSE
        return next == null || !letter(last) && last != '@' || !letter(next) || dense(last) || dense(next)
    }

    /** Whether a word stands there by itself, so that "ann" is not found in "channel". An @ or a comma beside it is fine. */
    private fun alone(text: String, word: String): Boolean {
        var at = text.indexOf(word)
        while (at >= 0) {
            if (ends(word.first(), text.getOrNull(at - 1)) && ends(word.last(), text.getOrNull(at + word.length))) return true
            at = text.indexOf(word, at + 1)
        }
        return false
    }

    /** The part of a long text with the first of these words in it. */
    fun around(text: String, lines: List<String>, most: Int): String {
        if (text.length <= most) return text
        val all = plain(text)
        val first = lines.filter { fits(text, it, whole = true) }.flatMap { plain(it).split(SPACE) }.filter { it.isNotEmpty() && it[0] != '-' }.map(all::indexOf).filter { it >= 0 }.minOrNull() ?: 0
        val from = if (first < most / 2) 0 else text.lastIndexOf(' ', first - most / 4) + 1
        return (if (from > 0) "... " else "") + text.drop(from).take(most) + if (from + most < text.length) " ..." else ""
    }

    /**
     * A number that stands for who said what, without caps, spaces, punctuation and emoji. 0 for very short messages, like gm or
     * thanks, because those are no repeats.
     */
    fun print(name: String, text: String): Long {
        val bare = Normalizer.normalize(text, Normalizer.Form.NFKD).lowercase(Locale.ROOT).replace(OTHER, "")
        if (bare.length < SHORT) return 0
        var a = 0xdeadbeef.toInt()
        var b = 0x41c6ce57
        for (c in name.lowercase(Locale.ROOT) + "\n" + bare) {
            a = (a xor c.code) * 2654435761L.toInt()
            b = (b xor c.code) * 1597334677
        }
        a = ((a xor (a ushr 16)) * 2246822507L.toInt()) xor ((b xor (b ushr 13)) * 3266489909L.toInt())
        b = ((b xor (b ushr 16)) * 2246822507L.toInt()) xor ((a xor (a ushr 13)) * 3266489909L.toInt())
        return 4294967296L * (2097151 and b) + (a.toLong() and 0xffffffffL)
    }
}
