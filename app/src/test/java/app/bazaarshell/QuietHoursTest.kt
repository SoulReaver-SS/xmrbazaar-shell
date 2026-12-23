package app.bazaarshell

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class QuietHoursTest {
    @Test fun `hours past midnight`() {
        val night = QuietHours(23 * 60, 8 * 60)
        assertTrue(night.covers(23 * 60))
        assertTrue(night.covers(0))
        assertTrue(night.covers(8 * 60 - 1))
        assertFalse(night.covers(8 * 60))
        assertFalse(night.covers(12 * 60))
    }

    @Test fun `hours within a day`() {
        val lunch = QuietHours(12 * 60, 13 * 60)
        assertTrue(lunch.covers(12 * 60 + 30))
        assertFalse(lunch.covers(13 * 60))
        assertFalse(QuietHours(60, 60).covers(60))
    }

    @Test fun `clock text`() = assertEquals("08:05", QuietHours.clock(8 * 60 + 5))
}
