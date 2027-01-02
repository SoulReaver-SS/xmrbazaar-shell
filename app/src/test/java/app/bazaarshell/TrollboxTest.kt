package app.bazaarshell

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

/** Why a message in the trollbox is worth an alert. The same cases for the extension are in chat.py people. */
class TrollboxTest {
    private val bob = mapOf("bob" to 1000L)

    private fun why(name: String, text: String, at: Long = 2000, first: Boolean = false, people: Map<String, Long> = bob, words: List<String> = listOf("nick_me")) =
        Trollbox.why(ChatStore.Said(1, at, name, text), first, people, words, not = listOf("casino"))

    @Test fun `the person comes before the word`() {
        assertEquals(Trollbox.Why.PERSON, why("Bob", "hi nick_me"))
        assertEquals(Trollbox.Why.PERSON, why("BOB", "anything"))
        assertEquals(Trollbox.Why.WORD, why("Ann", "hi nick_me"))
        assertNull(why("Ann", "anything"))
    }

    @Test fun `what someone said before you ticked it is not news, unless a word is in it`() {
        assertNull(why("Bob", "anything", at = 999))
        assertEquals(Trollbox.Why.PERSON, why("Bob", "anything", at = 1000))
        assertEquals(Trollbox.Why.WORD, why("Bob", "hi nick_me", at = 999))
    }

    @Test fun `the first look only tells what came after the tick`() {
        assertEquals(Trollbox.Why.PERSON, why("Bob", "hi nick_me", first = true))
        assertNull(why("Bob", "anything", first = true, people = mapOf("bob" to 0L)))
        assertNull(why("Ann", "hi nick_me", first = true))
    }

    @Test fun `words you hide in the trollbox stay out`() {
        assertNull(why("Bob", "casino, nick_me"))
        assertNull(why("Bob", "anything", people = emptyMap(), words = emptyList()))
    }

    @Test fun `it says what happens now`() {
        assertEquals("post a new listing", Prefs.Follow.does(setOf(Prefs.Follow.LISTINGS)))
        assertEquals("post a new listing or write on the forum", Prefs.Follow.does(Prefs.Follow.FIRST))
        assertEquals("post a new listing, write on the forum or write in the trollbox", Prefs.Follow.does(Prefs.Follow.entries.toSet()))
    }
}
