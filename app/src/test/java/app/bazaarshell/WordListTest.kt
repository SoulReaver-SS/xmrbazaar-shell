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
