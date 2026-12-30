// Alert speed by the hour, and quiet hours. The same rules as Schedule.kt in the Android app. Times are minutes since midnight.
var Shell = globalThis.Shell || (globalThis.Shell = {});
(function () {
  'use strict';
  const DAY = 24 * 60, OFF = 0, FASTEST = 5;
  const DAYS = { EVERY: 'Every day', WEEKDAYS: 'Weekdays', WEEKENDS: 'Weekends' };
  const has = (days, day) => days === 'EVERY' || (day === 0 || day === 6) === (days === 'WEEKENDS'); // 0 is Sunday
  const within = (from, to, minute) => (from <= to ? minute >= from && minute < to : minute >= from || minute < to);

  /** It may run past midnight and then belongs to the day it starts on. Equal ends mean the whole day. */
  function covers(slot, day, minute) {
    if (slot.from < slot.to) return has(slot.days, day) && within(slot.from, slot.to, minute);
    return (has(slot.days, day) && minute >= slot.from) || (has(slot.days, (day + 6) % 7) && minute < slot.to);
  }
  const clockOf = (time) => { const d = new Date(time); return [d.getDay(), d.getHours() * 60 + d.getMinutes()]; };
  /** Where two rows overlap, the upper one counts. Hours without a row are off. */
  const at = (slots, day, minute) => slots.find((s) => covers(s, day, minute))?.speed ?? OFF;

  Shell.schedule = {
    OFF, INSTANT: -1, FASTEST, DAYS, SPEEDS: [OFF, FASTEST, 10, 15, 30, 60],
    /** Minutes between two checks at most every 5. The app's Instant messages, -1, checks the rest just as often. */
    allowed: (speed) => (speed === OFF || (speed === -1 && Shell.app) ? speed : Math.max(speed, FASTEST)),
    /** What a new schedule starts out with: fast at work, slower in the evening, nothing at night. */
    EXAMPLE: [[8, 17, 5], [17, 23, 15], [23, 8, OFF]].map(([from, to, speed]) => ({ from: from * 60, to: to * 60, days: 'EVERY', speed })),
    covers,
    speedAt: (slots, time) => at(slots, ...clockOf(time)),
    /** When another speed begins, null if that never happens. */
    nextChange(slots, time) {
      const [day, minute] = clockOf(time), now = at(slots, day, minute);
      for (let step = 1; step <= 7 * DAY; step++) {
        const m = minute + step;
        if (at(slots, (day + Math.floor(m / DAY)) % 7, m % DAY) !== now) return time - (time % 60000) + step * 60000;
      }
      return null;
    },
    /** Hours of a day that no row covers, as pairs. */
    gaps(slots, day) {
      const gaps = [];
      let start = -1;
      for (let minute = 0; minute <= DAY; minute++) {
        const free = minute < DAY && !slots.some((s) => covers(s, day, minute));
        if (free && start < 0) start = minute;
        if (!free && start >= 0) { gaps.push([start, minute]); start = -1; }
      }
      return gaps;
    },
    /** Whether something with a rhythm of its own is due at this check. Checks are never exactly on time, so the nearest one counts. */
    isDue: (now, last, every, speed) => now - last >= every * 60000 - Math.max(speed, 1) * 30000,
    isQuiet: (quiet, time) => !!quiet && within(quiet.from, quiet.to, clockOf(time)[1]) && quiet.from !== quiet.to,
    /** When the quiet hours that are on right now end. */
    quietEnds: (quiet, time) => time - (time % 60000) + ((quiet.to - clockOf(time)[1] + DAY) % DAY) * 60000,
    clock: (minute) => String(Math.floor(minute / 60) % 24).padStart(2, '0') + ':' + String(minute % 60).padStart(2, '0'),
    minutes: (n) => (n === 60 ? 'hour' : n === DAY ? 'day' : n > 60 ? n / 60 + ' hours' : n + ' minutes'),
  };
})();
