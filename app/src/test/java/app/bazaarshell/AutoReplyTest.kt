package app.bazaarshell

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class AutoReplyTest {
    private val now = 1_800_000_000_000L
    private val minute = 60_000L

    @Test fun `each person gets it once in 12 hours`() {
        assertTrue(AutoReply.due(now, null, 0))
        assertFalse(AutoReply.due(now, now - 1 * minute, 0))
        assertFalse(AutoReply.due(now, now - 719 * minute, 0))
        assertTrue(AutoReply.due(now, now - 720 * minute, 0))
    }

    @Test fun `nobody gets it while you were just using the messenger`() {
        assertFalse(AutoReply.due(now, null, now - 29 * minute))
        assertTrue(AutoReply.due(now, null, now - 30 * minute))
    }
}
