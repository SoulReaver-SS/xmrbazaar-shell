package app.bazaarshell

import app.bazaarshell.Place.COMMENTS
import app.bazaarshell.Place.FORUM
import app.bazaarshell.Place.LISTINGS
import app.bazaarshell.Place.MESSAGES
import app.bazaarshell.Place.TROLLBOX
import org.junit.Assert.assertEquals
import org.junit.Test

class PlaceTest {
    @Test fun `the settings keep the name that older versions gave the listings`() {
        assertEquals("listings_shown", LISTINGS.shown)
        assertEquals(5, Place.entries.map { it.shown }.toSet().size)
    }

    @Test fun `says what is hidden the short way round`() {
        fun both(vararg hidden: Place) = Place.tail(hidden.toSet()) to Place.summary(hidden.toSet())
        assertEquals("" to "Everything", both(*Place.entries.toTypedArray()))
        assertEquals(", except their listings" to "Everything except their listings", both(TROLLBOX, FORUM, COMMENTS, MESSAGES))
        assertEquals(", except the forum and private messages" to "Everything except the forum and private messages", both(LISTINGS, COMMENTS, TROLLBOX))
        assertEquals(" only here: the trollbox" to "Only the trollbox", both(TROLLBOX))
        assertEquals(" only here: the trollbox, the forum" to "Only the trollbox, the forum", both(FORUM, TROLLBOX))
    }

    @Test fun `following someone brings back what they post`() {
        assertEquals(emptySet<Place>(), Place.whenFollowed(Place.ALL))
        assertEquals(setOf(TROLLBOX), Place.whenFollowed(setOf(TROLLBOX, FORUM, LISTINGS)))
        assertEquals(setOf(TROLLBOX, FORUM), Place.whenFollowed(setOf(TROLLBOX, FORUM)))
    }
}
