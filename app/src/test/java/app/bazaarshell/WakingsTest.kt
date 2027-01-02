package app.bazaarshell

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class WakingsTest {
    @Test fun `the new way, with one answer that never came`() {
        val all = Wakings()
        assertNull("nothing to tell yet", all.line(0, 0))
        // Four wakings a minute apart, and the phone sleeps in between: its other clock only goes on while it is awake.
        for (at in 1..4) all.woke(at * 60_000L, instant = true)
        all.begin(60_000, 10_000, old = false)
        all.answered()
        all.rest(60_400)
        all.begin(120_000, 11_000, old = false, deep = true)
        all.answered()
        all.rest(121_200)
        all.begin(180_000, 12_000, old = false, deep = true)
        all.begin(240_000, 17_000, old = false)
        all.answered()
        all.rest(240_400)
        all.rest(299_000) // the same answer again changes nothing
        assertEquals(
            "instant messages, new way: woke up 4 times, 2 of them in deep sleep, at most 60 s apart, kept awake 1.8 s each, 5.0 s at most, site answered 3 of 4 times, phone asleep 232 of 240 s",
            all.line(300_000, 18_000),
        )
        assertNull("it starts over after each line", all.line(310_000, 19_000))
    }

    @Test fun `a message keeps it awake for the full time, and still counts as an answer`() {
        val all = Wakings()
        all.begin(0, 0, old = false)
        all.answered()
        assertEquals("instant messages, new way: woke up 1 times, 0 of them in deep sleep, at most 0 s apart, kept awake 5.0 s each, 5.0 s at most, site answered 1 of 1 times, phone asleep 0 of 60 s", all.line(60_000, 60_000))
    }

    @Test fun `the old way always takes its full time, and a change of the switch ends a line`() {
        val all = Wakings()
        assertNull(all.begin(0, 0, old = true))
        all.answered()
        assertNull(all.begin(60_000, 5_000, old = true))
        assertEquals(
            "instant messages, old way: woke up 2 times, 0 of them in deep sleep, at most 0 s apart, kept awake 5.0 s each, 5.0 s at most, connection open 1 of 2 times, phone asleep 110 of 120 s",
            all.begin(120_000, 10_000, old = false),
        )
        all.rest(120_300)
        assertEquals("instant messages, new way: woke up 1 times, 0 of them in deep sleep, at most 0 s apart, kept awake 0.3 s each, 0.3 s at most, site answered 0 of 1 times, phone asleep 0 of 1 s", all.line(121_000, 11_000))
    }

    @Test fun `when Android doesn't keep to the minute, the line says so`() {
        val all = Wakings()
        all.woke(0, instant = true)
        all.begin(0, 0, old = false)
        all.woke(540_000, instant = true) // what Android 11 and older allow in deep sleep
        all.begin(540_000, 1_000, old = false, deep = true)
        assertTrue(all.line(545_000, 6_000)!!.contains("1 of them in deep sleep, at most 540 s apart"))
        all.woke(600_000, instant = false) // a slower speed by the hour is no gap
        all.woke(4_200_000, instant = true)
        all.begin(4_200_000, 9_000, old = false)
        assertTrue(all.line(4_205_000, 14_000)!!.contains("at most 60 s apart"))
    }
}
