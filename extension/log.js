// What the extension does in the background, line by line, to find out why an alert came late or not at all. Off until you
// turn it on under Alerts, and it stays in this browser until you take it out yourself. The same as Logbook.kt in the app.
//
// It must be safe to show to a stranger. So nothing in it says who wrote, what they wrote, your name, what an order is about
// or how to log in as you. Callers only pass on what kind of thing it was, and Shell.clean is for text that others wrote.
//
// What went wrong has the word ERROR in its line, with the place in our code. The same one again only counts up in that line.
//
// state_log: the lines
(function () {
  'use strict';
  const MOST = 5000, get = async (key) => (await chrome.storage.local.get(key))[key];
  const two = (n, length = 2) => String(n).padStart(length, '0');
  const time = (at) => { const d = new Date(at); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}.${two(d.getMilliseconds(), 3)}`; };
  const WRONG = 'ERROR', NEAR = 300, AGAIN = / \((\d+) times, last .*\)$/;
  let waiting = [], writing = Promise.resolve();

  /** Puts a line in, or counts it up when it is about something wrong that was there a moment ago. */
  function put(all, line) {
    const text = line.slice(25);
    if (text.startsWith(WRONG)) for (let i = all.length - 1; i >= Math.max(0, all.length - NEAR); i--) {
      const was = all[i].slice(25), many = AGAIN.exec(was);
      if (was.replace(AGAIN, '') !== text) continue;
      all[i] = `${all[i].slice(0, 25)}${text} (${many ? +many[1] + 1 : 2} times, last ${line.slice(0, 19)})`;
      return;
    }
    all.push(line);
  }
  /** Only the background part writes, because two at once would lose lines. The others hand theirs over. */
  Shell.log = async (text) => {
    if (!Shell.background) return void (await globalThis.chrome?.runtime?.sendMessage?.({ log: String(text).slice(0, 600) })?.catch(() => {}));
    const line = `${time(Date.now())}  ${text}`;
    if ((await get('keep_log')) !== true) return;
    waiting.push(line);
    writing = writing.then(async () => {
      const lines = waiting;
      waiting = [];
      if (!lines.length) return;
      const all = [...((await get('state_log')) || [])];
      lines.forEach((one) => put(all, one));
      await chrome.storage.local.set({ state_log: all.length > MOST ? all.slice(-MOST / 2) : all });
    }).catch(() => {});
    await writing;
  };
  /** Something the site or the browser said. Anything long enough to be a key or an id is cut out. */
  Shell.clean = (text) => String(text ?? '').replace(/\s+/g, ' ').replace(/[\w+/=\-.:%]{16,}/g, '[...]').trim().slice(0, 160);
  /** Which page, without what comes after its kind: that can be a name or an order. */
  Shell.pageOf = (link) => { try { const [, first] = new URL(link, 'https://xmrbazaar.com').pathname.split('/'); return first ? `/${first}/` : '/'; } catch { return 'no page'; } };

  /** What kind of error, and where. Someone's words can be in its text, mostly in quotes, so those go, except for names of things in our own code. */
  Shell.why = (e) => {
    const name = String(e?.name || 'Error'), text = String(e?.message ?? e ?? '').replace(/(reading|setting) '(\w+)'/g, '$1 $2').replace(/"[^"]*"?|'[^']*'?|`[^`]*`?|[“„][^”“]*[”“]?/g, '[...]').replace(/https?:\S+/g, '[...]');
    const at = [...String(e?.stack || '').matchAll(/([\w-]+\.js):(\d+):(\d+)/g)].find((m) => m[1] !== 'log.js');
    return `${name}: ${Shell.clean(text)}${at ? ', ' + Shell.place(at[1], +at[2], +at[3]) : ''}`;
  };
  /** site.js is many of the app's files in one, so this says which of them it is, see build.py. */
  Shell.place = (file, line, column) => {
    const from = file === 'site.js' && (Shell.starts || []).findLast(([, start]) => start <= line);
    return from ? `${from[0]} line ${line - from[1] + 1}:${column}` : `${file} line ${line}:${column}`;
  };
  /** Something that went wrong. @param where what we were doing */
  Shell.problem = (where, e) => Shell.log(`${WRONG} ${where}: ${Shell.why(e)}`);
  const here = () => (!globalThis.document || Shell.background ? 'in the background' : location.origin === 'https://xmrbazaar.com' ? `on a page of the site (${Shell.pageOf(location.href)})` : `in ${location.pathname.slice(1)}`);
  /** Errors nobody caught. The site's own are not ours to write down. */
  function caught(e, error, file) {
    if (!globalThis.chrome?.runtime?.id || !(String(file) + (error?.stack || '')).includes(chrome.runtime.getURL(''))) return;
    Shell.problem(here(), error || { message: e.message, stack: `${String(file).split('/').pop()}:${e.lineno}:${e.colno}` });
  }
  const listen = globalThis.addEventListener;
  listen.call(globalThis, 'error', (e) => caught(e, e.error, e.filename || ''));
  listen.call(globalThis, 'unhandledrejection', (e) => caught(e, e.reason, ''));

  /** Whether alerts may show. Firefox can't be asked. */
  Shell.alertsAllowed = async () => (chrome.notifications.getPermissionLevel ? (await chrome.notifications.getPermissionLevel()) === 'granted' : null);

  /** All of it, after how the browser and the alerts are set up right now, which is often the answer. */
  Shell.exportLog = async () => {
    const s = await Shell.load(), now = Date.now(), { state_push: push, state_pushes: pushes, state_log: log = [], state_push_test: test } = s.raw;
    const yes = (v) => (v ? 'yes' : 'no'), every = (v) => (v ? `every ${v} min` : 'off'), ago = (at) => (at ? `${time(at).slice(5, 19)} (${Math.round((now - at) / 60000)} min ago)` : 'never');
    const tabs = await chrome.tabs.query({ url: 'https://xmrbazaar.com/*' }), messengers = tabs.filter((t) => Shell.pageOf(t.url) === '/messenger/').length;
    const allowed = await Shell.alertsAllowed(), clock = await chrome.alarms.get('check'), after = await chrome.alarms.get('after'), extension = chrome.runtime.getManifest();
    const wrong = log.filter((l) => l.slice(25).startsWith(WRONG)), often = wrong.reduce((sum, l) => sum + (+(AGAIN.exec(l) || [0, 1])[1]), 0);
    return [
      `XmrBazaar Shell++ ${extension.version}, log taken out ${time(now)}, times are this computer's`,
      `browser: ${navigator.userAgent}${'brave' in navigator ? ' (Brave)' : ''}`,
      `went wrong: ${wrong.length ? `${wrong.length} different things, ${often} times in all. Look for the word ${WRONG}` : 'nothing'}`,
      `alerts allowed: ${allowed === null ? 'unknown' : yes(allowed)}, open tabs of the site: ${tabs.length}, with the messenger: ${messengers}`,
      `own checks: ${s.on('by_schedule') ? 'by the hour, now ' : ''}${every(s.speedAt(now))}, next one ${clock ? time(clock.scheduledTime).slice(5, 19) : 'not planned'}, last check ${ago(s.raw.state_run)}, last look at the account ${ago(s.raw.state_full)}`,
      ...(s.native ? [
        `native notifications: ${!push ? 'signing up' : push.trouble ? `not working, ${push.trouble} ${Shell.clean(push.detail)}` : 'signed up'} since ${ago(push?.since)}, last talked to the site's push server ${ago(push?.asked)}`,
        `arrived from the site: ${pushes?.came || 0}, last ${ago(pushes?.last)}, alerts this way: ${pushes?.pushed || 0}, only found by the backup check: ${pushes?.missed || 0}, last test asked for ${ago(test)}`,
        `backup check: ${every(s.number('backup_every'))}, check after closing the site: ${yes(s.on('check_after'))}${after ? ', planned for ' + time(after.scheduledTime).slice(5, 19) : ''}`,
      ] : ['native notifications: off']),
      `following ${s.followed.length}, watching for ${s.searches.length}, wishlist prices: ${yes(s.on('watch_prices'))}, reminders: ${every(s.number('remind_every'))}, quiet hours: ${yes(s.quiet)}, message alerts say: ${['that', 'who', 'who and what'][s.number('message_detail')]}`,
      '',
      ...(log.length ? log : ['(nothing written down yet)']),
      '',
    ].join('\n');
  };
})();
