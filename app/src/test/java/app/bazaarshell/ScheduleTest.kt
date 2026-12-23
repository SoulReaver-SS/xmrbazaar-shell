package app.bazaarshell

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.util.Calendar

class ScheduleTest {
    @Test fun `things with their own rhythm run at the check that is closest to it`() {
        fun looks(every: Int, speed: Int, hours: Int = 6): Int {
            var last = 0L
            var count = 0
            val start = 1_000_000_000_000L
            val period = Schedule.period(speed)
            for (i in 0 until hours * 60 / period) {
                val now = start + i * period * 60_000L + (if (i % 2 == 0) -9_000 else 9_000) // a little early, a little late
                if (Schedule.isDue(now, last, every, speed)) { last = now; count++ }
            }
            return count
        }
        assertEquals(12, looks(every = 30, speed = 5))
        assertEquals(12, looks(every = 30, speed = 15))
        assertEquals(72, looks(every = 5, speed = Schedule.INSTANT))
        assertEquals("never more often than the checks themselves", 24, looks(every = 5, speed = 15))
        assertEquals(1, looks(every = 360, speed = 30))
    }

    @Test fun `nothing checks more often than every 5 minutes`() {
        assertTrue(Schedule.SPEEDS.all { it == Schedule.OFF || Schedule.period(it) >= 5 })
        assertEquals(listOf(-1, 0, 5, 5, 5, 5, 10), listOf(-1, 0, 1, 2, 3, 5, 10).map(Schedule::allowed))
    }

    private val day = Schedule.EXAMPLE

    @Test
    fun `each part of the day has its speed`() {
        assertEquals(5, Schedule.speedAt(day, Calendar.MONDAY, 8 * 60))
        assertEquals(5, Schedule.speedAt(day, Calendar.MONDAY, 17 * 60 - 1))
        assertEquals(15, Schedule.speedAt(day, Calendar.MONDAY, 17 * 60))
        assertEquals(Schedule.OFF, Schedule.speedAt(day, Calendar.MONDAY, 23 * 60))
        assertEquals(Schedule.OFF, Schedule.speedAt(day, Calendar.MONDAY, 3 * 60))
    }

    @Test
    fun `hours past midnight belong to the day they start on`() {
        val friday = listOf(Slot(22 * 60, 2 * 60, Days.WEEKDAYS, 10))
        assertEquals(10, Schedule.speedAt(friday, Calendar.FRIDAY, 23 * 60))
        assertEquals(10, Schedule.speedAt(friday, Calendar.SATURDAY, 60))
        assertEquals(Schedule.OFF, Schedule.speedAt(friday, Calendar.SATURDAY, 23 * 60))
        assertEquals(Schedule.OFF, Schedule.speedAt(friday, Calendar.MONDAY, 60))
    }

    @Test
    fun `equal ends mean the whole day`() {
        val weekend = listOf(Slot(600, 600, Days.WEEKENDS, 30))
        assertEquals(30, Schedule.speedAt(weekend, Calendar.SATURDAY, 600))
        assertEquals(30, Schedule.speedAt(weekend, Calendar.SUNDAY, 0))
        assertEquals(Schedule.OFF, Schedule.speedAt(weekend, Calendar.SATURDAY, 599))
    }

    @Test
    fun `the upper row wins`() {
        val rows = listOf(Slot(720, 780, Days.EVERY, 5), Slot(0, 0, Days.EVERY, 60))
        assertEquals(5, Schedule.speedAt(rows, Calendar.TUESDAY, 730))
        assertEquals(60, Schedule.speedAt(rows, Calendar.TUESDAY, 800))
    }

    @Test
    fun `finds the next change, also days away`() {
        assertEquals(60, Schedule.untilChange(day, Calendar.MONDAY, 7 * 60))
        assertEquals(9 * 60, Schedule.untilChange(day, Calendar.MONDAY, 23 * 60))
        val work = listOf(Slot(9 * 60, 17 * 60, Days.WEEKDAYS, 5))
        assertEquals(2 * 1440 + 16 * 60, Schedule.untilChange(work, Calendar.FRIDAY, 17 * 60))
        assertNull(Schedule.untilChange(listOf(Slot(0, 0, Days.EVERY, 15)), Calendar.MONDAY, 5))
        assertNull(Schedule.untilChange(emptyList(), Calendar.MONDAY, 5))
    }

    @Test
    fun `shows hours nobody covers`() {
        assertEquals(emptyList<Pair<Int, Int>>(), Schedule.gaps(day, Calendar.WEDNESDAY))
        assertEquals(listOf(0 to 540, 1020 to 1440), Schedule.gaps(listOf(Slot(540, 1020, Days.EVERY, 5)), Calendar.WEDNESDAY))
    }

    @Test
    fun `missing checks count only while they should run`() {
        val hour = 3_600_000L
        assertFalse(Watchdog.isLate(0, 3 * hour) { 5 })
        assertTrue(Watchdog.isLate(0, 5 * hour) { 5 })
        assertFalse(Watchdog.isLate(0, 7 * hour) { 60 })
        assertTrue(Watchdog.isLate(0, 9 * hour) { 60 })
        assertFalse(Watchdog.isLate(0, 60 * hour) { Schedule.OFF })
        assertFalse(Watchdog.isLate(0, 12 * hour) { if (it > 9 * hour) 5 else Schedule.OFF })
    }
}
