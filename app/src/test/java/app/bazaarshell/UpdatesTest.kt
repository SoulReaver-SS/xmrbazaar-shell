package app.bazaarshell

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class UpdatesTest {
    @Test
    fun readsTheNumber() {
        assertEquals("0.1.46", Updates.number("v0.1.46-alpha"))
        assertEquals("1.0", Updates.number("1.0"))
        assertNull(Updates.number("latest"))
    }

    @Test
    fun comparesNumbersNotLetters() {
        assertTrue(Updates.isNewer("0.1.100", "0.1.46"))
        assertTrue(Updates.isNewer("0.2", "0.1.99"))
        assertTrue(Updates.isNewer("0.1.46.1", "0.1.46"))
        assertFalse(Updates.isNewer("0.1.46", "0.1.46"))
        assertFalse(Updates.isNewer("0.1.9", "0.1.46"))
        assertFalse(Updates.isNewer("0.1", "0.1.46"))
    }
}
