package app.bazaarshell

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class WordListTest {
    @Test fun `whole words only, with anything but letters around them`() {
        assertTrue(WordList.fits("hey @SoulReaver, you there", "soulreaver", whole = true))
        assertFalse(WordList.fits("hey SoulReaver", "@soulreaver", whole = true))
        assertFalse(WordList.fits("the channel", "ann", whole = true))
        assertTrue(WordList.fits("the channel", "ann"))
        assertFalse(WordList.fits("soul_reaver", "soul", whole = true))
        assertTrue(WordList.fits("annual, ann", "ann", whole = true))
    }

    /** The same list as in the part chat of tests/brave/additions.py, so that a page and a check agree. */
    @Test fun `accents, other alphabets, emoji and signs`() {
        fun whole(text: String, line: String) = WordList.fits(text, line, whole = true)
        assertTrue(whole("Ko\u0308ln ruft an", "k\u00F6ln"))
        assertTrue(whole("k\u00F6ln ruft an", "Ko\u0308ln"))
        assertFalse(whole("K\u00D6LNER", "k\u00F6ln"))
        assertFalse(whole("cafe\u0301", "cafe"))
        assertTrue(whole("\u0130STANBUL", "istanbul"))
        assertTrue(whole("\u043F\u0440\u043E\u0434\u0430\u043C \u043A\u0430\u0440\u0442\u0443", "\u041A\u0410\u0420\u0422\u0423"))
        assertFalse(whole("\u043A\u0430\u0440\u0442\u0443\u0448", "\u043A\u0430\u0440\u0442\u0443"))
        assertTrue(whole("\u6211\u51FA\u552E\u624B\u673A", "\u51FA\u552E")) // no spaces between words
        assertTrue(whole("\u0E02\u0E32\u0E22\u0E1A\u0E31\u0E15\u0E23", "\u0E1A\u0E31\u0E15\u0E23"))
        assertTrue(whole("hot\uD83D\uDD25deal", "\uD83D\uDD25"))
        assertTrue(whole("US\$100 off", "\$100"))
        assertFalse(whole("mail foo@nick.com", "@nick"))
        assertTrue(whole("casino\nbonus", "bonus"))
        assertFalse(whole("casino", "-casino"))
    }

    @Test fun `every word, in any order, and none with a minus`() {
        assertTrue(WordList.fits("Gift card for sale", "card gift", whole = true))
        assertFalse(WordList.fits("Gift card, amazon", "gift -amazon", whole = true))
        assertFalse(WordList.fits("anything", "-amazon"))
        assertFalse(WordList.fits("anything", " "))
        assertTrue(WordList.fits("I don\u2019t know", "don't", whole = true))
    }

    /** The same numbers as from print() in words.js, worked out with Node. A page and a check must agree on what a repeat is. */
    @Test fun `a fingerprint is the same as on a page`() {
        assertEquals(1019115041405289, WordList.print("Alice", "Cheap gift cards, 10% off!"))
        assertEquals(1019115041405289, WordList.print("alice", "CHEAP GIFT  CARDS 10 off \uD83C\uDF81"))
        assertNotEquals(1019115041405289, WordList.print("Bob", "Cheap gift cards, 10% off!"))
        assertEquals(5963462967792113, WordList.print("Bob", "Cheap gift cards, 10% off!"))
        assertEquals(2428812726876531, WordList.print("\u015Eule", "\u00C7ok ucuz hediye kartlar\u0131"))
        assertEquals(0, WordList.print("Bob", "gm, thanks!"))
    }

    @Test fun `a long text is cut around the word`() {
        val long = "word ".repeat(200) + "nick here " + "word ".repeat(200)
        val part = WordList.around(long, listOf("other", "nick"), 300)
        assertTrue("nick here" in part && part.startsWith("... word") && part.endsWith(" ..."))
        assertEquals("short nick", WordList.around("short nick", listOf("nick"), 300))
    }
}
