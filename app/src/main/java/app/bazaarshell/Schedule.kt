package app.bazaarshell

import org.json.JSONObject
import java.util.Calendar

enum class Days(val title: String) {
    EVERY("Every day"), WEEKDAYS("Weekdays"), WEEKENDS("Weekends");

    /** @param day as java.util.Calendar counts them, 1 for Sunday */
    fun has(day: Int) = when (this) {
        EVERY -> true
        WEEKDAYS -> day in Calendar.MONDAY..Calendar.FRIDAY
        WEEKENDS -> day == Calendar.SATURDAY || day == Calendar.SUNDAY
    }
}

/**
 * A speed for some hours of the day, in minutes since midnight. It may run past midnight and then
 * belongs to the day it starts on. Equal ends mean the whole day.
 */
data class Slot(val from: Int, val to: Int, val days: Days, val speed: Int) {
    /** A row may go past midnight. Then the hours after it still belong to the day before. */
    fun covers(day: Int, minute: Int): Boolean {
        val before = if (day == Calendar.SUNDAY) Calendar.SATURDAY else day - 1
        return if (from < to) days.has(day) && minute in from until to
        else (days.has(day) && minute >= from) || (days.has(before) && minute < to)
    }

    fun write(): JSONObject = JSONObject().put("from", from).put("to", to).put("days", days.name).put("speed", speed)

    companion object {
        fun read(it: JSONObject) = Slot(it.getInt("from"), it.getInt("to"), Days.valueOf(it.getString("days")), Schedule.allowed(it.getInt("speed")))
    }
}

/** Alert speed by the hour. Where two rows overlap, the upper one counts. Hours without a row are off. */
object Schedule {
    const val OFF = 0
    const val INSTANT = -1
    /** Minutes between two checks at most this often, to go easy on the site's server. Instant messages keep to it as well. */
    const val FASTEST = 5
    val SPEEDS = listOf(OFF, INSTANT, FASTEST, 10, 15, 30, 60)
    private const val DAY = 24 * 60

    /** What a new schedule starts out with: fast at work, slower in the evening, nothing at night. */
    val EXAMPLE = listOf(
        Slot(8 * 60, 17 * 60, Days.EVERY, 5), Slot(17 * 60, 23 * 60, Days.EVERY, 15), Slot(23 * 60, 8 * 60, Days.EVERY, OFF),
    )

    /** Earlier versions also had every 1, 2 and 3 minutes. */
    fun allowed(speed: Int) = if (speed in 1 until FASTEST) FASTEST else speed

    /** Minutes between two checks at a speed. */
    fun period(speed: Int) = if (speed == INSTANT) FASTEST else speed

    /** Fast speeds need a permanent notification. */
    fun isFast(speed: Int) = speed == INSTANT || speed in 1..14

    /** Whether something with a rhythm of its own is due at this check. Checks are never exactly on time, so the nearest one counts. */
    fun isDue(now: Long, last: Long, every: Int, speed: Int): Boolean = now - last >= every * 60_000L - maxOf(period(speed), 1) * 30_000L

    /** The first row that covers this time counts. Hours without a row are off. */
    fun speedAt(slots: List<Slot>, day: Int, minute: Int): Int = slots.firstOrNull { it.covers(day, minute) }?.speed ?: OFF

    fun speedAt(slots: List<Slot>, time: Long): Int {
        val (day, minute) = clock(time)
        return speedAt(slots, day, minute)
    }

    /** Minutes until another speed begins, null if that never happens. */
    fun untilChange(slots: List<Slot>, day: Int, minute: Int): Int? {
        val now = speedAt(slots, day, minute)
        return (1..7 * DAY).firstOrNull { step ->
            val at = minute + step
            speedAt(slots, (day - 1 + at / DAY) % 7 + 1, at % DAY) != now
        }
    }

    /** When another speed begins, null if that never happens. */
    fun nextChange(slots: List<Slot>, time: Long): Long? {
        val (day, minute) = clock(time)
        return untilChange(slots, day, minute)?.let { time - time % 60_000 + it * 60_000L }
    }

    /** Hours of a day that no row covers, as pairs of minutes. */
    fun gaps(slots: List<Slot>, day: Int): List<Pair<Int, Int>> {
        val gaps = mutableListOf<Pair<Int, Int>>()
        var start = -1
        for (minute in 0..DAY) {
            val free = minute < DAY && slots.none { it.covers(day, minute) }
            if (free && start < 0) start = minute
            if (!free && start >= 0) {
                gaps += start to minute
                start = -1
            }
        }
        return gaps
    }

    private fun clock(time: Long): Pair<Int, Int> = Calendar.getInstance().let {
        it.timeInMillis = time
        it.get(Calendar.DAY_OF_WEEK) to it.get(Calendar.HOUR_OF_DAY) * 60 + it.get(Calendar.MINUTE)
    }
}
