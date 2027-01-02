// Alerts. Checks the site at the speed you picked, for as long as the browser runs, and shows what is new.
// The same rules as Alerts.kt in the Android app. It also starts and stops the copying of the forum, see copy.js. With native
// notifications on, push.js starts a check whenever the site sends something, and the clock is the backup.
'use strict';
globalThis.importScripts?.('data.js', 'themes.js', 'schedule.js', 'prefs.js', 'log.js', 'news.js', 'words.js', 'chat.js', 'push.js', 'parts.js'); // in Firefox the manifest names them
Shell.background = true; // the one that writes the log
const SITE = 'https://xmrbazaar.com';
const CHECK = 'check', AFTER = 'after', LATER = 'later:', FORUM = 'forum', VERSION = 'version';
const AFTER_MINUTES = 6; // the site says five, see afterVisit
const RENEW_ALONE = 180; // minutes between sign-ups at the site's push server without a backup check that does it along the way
const LOOK_AGAIN = 15 * 60000; // for someone else who wrote while a message is still unread
const WHO_AGAIN = 10 * 60000; // the same, when a page you open needs to know it
const PER_PAGE = 20, MOST_TOPICS = 15; // forum posts on a page, and topics opened in one go

const pause = (ms) => new Promise((done) => setTimeout(done, ms));
const state = async (key, empty = null) => (await chrome.storage.local.get('state_' + key))['state_' + key] ?? empty;
const remember = (values) => Shell.save(Object.fromEntries(Object.entries(values).map(([k, v]) => ['state_' + k, v])));

// ---- when ------------------------------------------------------------------------------------------
/** Sets the clock for the next check. */
async function plan() {
  const s = await Shell.load();
  await plug(s);
  const now = Date.now(), speed = await pace(s, now), last = Math.min(now, await state('run', 0));
  const times = [];
  if (speed) times.push(Math.max(now, last + speed * 60000));
  if (s.on('by_schedule')) { const change = Shell.schedule.nextChange(s.slots, now); if (change) times.push(change + 1000); }
  if (times.length) await chrome.alarms.create(CHECK, { when: Math.max(now + 1000, Math.min(...times)) });
  else await chrome.alarms.clear(CHECK);
}
/**
 * Alerts are a layer on top of the site's own notifications, which you can take off and put back on. While they are off nothing is
 * compared, so once they are on again everything from that time only gets learned. Hours without alerts are not off, and neither is
 * a browser that was closed: what came then still gets its alert.
 */
async function plug(s) {
  const off = await state('unplugged');
  if (s.alertsOn) return void (off && (await startFresh(s)));
  if (off || !(await Promise.all(['seen', 'listings', 'forum', 'chat_newest'].map((k) => state(k)))).some((x) => x !== null)) return; // or they never ran yet
  await remember({ unplugged: true });
  for (const { name } of await chrome.alarms.getAll()) if (name.startsWith(LATER)) await chrome.alarms.clear(name); // alerts that wait for later
}
/** @param all false when only your account was left alone meanwhile */
const startFresh = (s, all = true) => remember({
  seen: null, prices: null, wishlist: null, alert: Date.now(), ...(s.accountOff ? {} : { unread: true, look: 0, chats_since: Math.floor(Date.now() / 1000) }),
  ...(all ? { unplugged: null, listings: null, feed: null, forum: null, posts: null, chat_newest: null, chat: null } : {}),
});
/** Minutes until the next look. The account can wait for the backup check while the site sends notifications by itself, but
 *  what you follow and watch for is on public pages the site sends nothing about. */
async function pace(s, now) {
  if (s.accountOff) return s.watching ? s.speedAt(now) : 0;
  const speed = s.speedAt(now), account = s.number('backup_every') || RENEW_ALONE; // that one only renews the sign-up
  if (!s.native || (s.on('by_schedule') && !speed)) return speed;
  if (!(await Shell.push.works(s))) return speed || Math.min(60, account);
  return s.watching || (await waiting(s)) ? 15 : account;
}
/**
 * The site sends nothing about a message while you are online, which it says means that you had a page of it open in the last
 * five minutes. This extension's own look at your account may count as that as well. So while native notifications are on, look
 * once more when that time is over: after you left a page, and after a check that a notification or this very look brought, if
 * it found something. A conversation is then followed until nothing new comes.
 */
async function afterVisit(s) {
  if (!s.on('check_after') || !(await Shell.push?.signedUp(s)) || !(await pace(s, Date.now()))) return;
  const planned = await chrome.alarms.get(AFTER);
  await chrome.alarms.create(AFTER, { delayInMinutes: AFTER_MINUTES });
  if (!planned) await Shell.log(`one more look planned in ${AFTER_MINUTES} min, because the site may think you are online until then`);
}
async function lookAfter() {
  const s = await Shell.load(), started = Date.now();
  if (!s.on('check_after') || !(await Shell.push?.signedUp(s)) || (s.on('by_schedule') && !s.speedAt(started))) return;
  if (await Shell.push.messengerTab()) return Shell.log('the look after a visit waits, the messenger is still open in a tab');
  await check('after');
  if ((await state('found', { at: 0 })).at >= started) await afterVisit(s);
}
/** Whether something is unread that you want to be reminded of. */
const waiting = async (s) => { const unread = s.number('remind_every') && (await state('count')); return !!unread && unread.items + unread.messages > 0; };
/** The clock rang: a check is due, or other hours began. */
async function rang() {
  const s = await Shell.load(), now = Date.now(), speed = await pace(s, now);
  if (speed && now - (await state('run', 0)) >= speed * 60000 - 20000) await check('clock');
  await plan();
}

// ---- reading the site --------------------------------------------------------------------------------
/** @param signedIn false reads a public page as a stranger, without your session */
async function load(path, signedIn = true) {
  const from = Date.now(), slow = () => (Date.now() - from > 3000 ? `, SLOW, ${Math.round((Date.now() - from) / 100) / 10} s` : '');
  const r = await fetch(SITE + path, { credentials: signedIn ? 'include' : 'omit', cache: 'no-store', signal: AbortSignal.timeout(20000) }).catch((e) => { Shell.problem(`when loading ${Shell.pageOf(SITE + path)}${slow()}`, e); throw e; });
  Shell.log(`${r.ok ? '' : 'ERROR '}page ${Shell.pageOf(SITE + path)} ${signedIn ? 'with your login' : 'as a guest'}: ${r.status}${slow()}`);
  if (!r.ok) throw new Error('HTTP ' + r.status);
  if (new URL(r.url).origin !== SITE) throw new Error('sent to another site');
  return r.text();
}
// This part has no way to read HTML in Chromium, so it asks parser.html, a page nobody sees. In Firefox it is such a page
// itself, with the same files in it. There it falls asleep after half a minute, unless it asks the browser for something.
const reader = async () => Shell.firefox || (await chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'] })).length > 0;
const tellReader = async (message) => (Shell.firefox ? Shell.work[Object.keys(message)[0]](message) : chrome.runtime.sendMessage(message).catch((e) => Shell.problem('when asking the hidden page', e).then(() => null)));
if (Shell.firefox) {
  Shell.tell = async (message) => (message.copied ? copied(message.copied) : message.silent && silent(message.silent));
  setInterval(() => { if (running || Shell.copying()) chrome.runtime.getPlatformInfo(); }, 10000);
}
let opening = null;
/** Opens the unseen page first, and once more should it close at that very moment. */
async function askReader(message) {
  for (let i = 0; ; i++) {
    if (!(await reader())) {
      opening ||= chrome.offscreen.createDocument({ url: 'parser.html', reasons: ['DOM_PARSER', 'IFRAME_SCRIPTING'], justification: 'Reads the pages of xmrbazaar.com for alerts and the forum search, and plays your own music for a theme' }).finally(() => { opening = null; });
      await opening;
    }
    const answer = await tellReader(message);
    if (answer || i > 1) return answer;
    await pause(200);
  }
}
/** Once neither a check, the copying of the forum nor your music needs it. */
async function closeReader() {
  if (!Shell.firefox && !running && !(await state('copy'))?.busy && !(await state('sounding')) && (await reader())) await chrome.offscreen.closeDocument().catch(() => {});
}
/** Lets the hidden reader page take something out of a page of the site. A service worker can't parse HTML itself. */
async function read(what, source, about) {
  const answer = await askReader({ read: what, source, about });
  if (!answer || answer.error) throw new Error(answer?.error || 'page not read');
  return answer.found;
}

// ---- one check -----------------------------------------------------------------------------------------
let running = null;
/** @param by what asked for it: the 'clock', 'you', 'push' when the site sent something, or 'after' a visit */
const check = (by = 'you') => (running ||= look(by).finally(() => { running = null; return closeReader(); }));

/** Everything that is due right now. What it found goes into the line under Alerts in the settings. */
async function look(by) {
  const s = await Shell.load();
  await plug(s);
  const now = Date.now(), speed = (await pace(s, now)) || Shell.schedule.FASTEST, backup = s.number('backup_every');
  const works = await Shell.push?.works(s);
  const full = !s.accountOff && (by !== 'clock' || (await waiting(s)) || (works ? backup > 0 && now - (await state('full', 0)) >= backup * 60000 - speed * 30000 : !s.native || s.speedAt(now) > 0 || backup > 0));
  await remember({ run: now });
  await Shell.log(`check, asked for by ${{ clock: 'the clock', you: 'you', push: 'a notification from the site', after: 'the look after a visit' }[by]}, ${full ? 'looks at the account' : s.accountOff ? 'features that touch your account are off' : 'account not due'}`);
  let result;
  try {
    const said = [];
    let header = await state('header');
    if (full) {
      const asked = Date.now();
      header = await read('header', await load('/about/')); // a small page, only its header matters
      if (header) await Shell.log(!header.loggedIn ? 'account: logged out' : `account: unread messages: ${header.messages ? 'yes' : 'no'} (last time: ${(await state('unread', false)) ? 'yes' : 'no'}), notifications: ${kinds(header.items)}`);
      said.push(header ? await account(s, header, by, asked) : 'page layout not recognized, alerts need an update');
      await remember({ full: now, header: header?.loggedIn ? { username: header.username, items: header.items } : null });
    } else if (!s.accountOff) said.push('waiting for notifications from the site');
    if (by !== 'push') await Shell.push?.renew(s);
    // A page that fails here must not hide what the others found.
    const count = async (work, text) => {
      try { const n = await work; if (n) said.push(`${n} ${text}`); } catch (e) { said.push(`could not look for ${text} (${e.message})`); await Shell.problem(`when looking for ${text}`, e); }
    };
    await count(newListings(s, now, speed), 'new listings you watch for');
    // Your wishlist is read with your login, so together with the account rather than as a visit of its own.
    if (full || (!s.accountOff && (!works || !backup))) await count(lowerPrices(s, now, speed, header?.username), 'cheaper on your wishlist');
    await count(forumPosts(s, now, speed, header), 'new forum posts you watch for');
    await count(trollboxWords(s, now, speed, header?.username), 'messages in the trollbox you watch for');
    await sweep(s).catch((e) => Shell.problem('when cleaning up the trollbox', e));
    result = said.join(', ') || (s.watching ? 'nothing new' : 'nothing to look for');
  } catch (e) {
    result = `could not reach the site (${e.message})`;
    await Shell.problem('in a check', e);
  }
  const line = `${new Date(now).toLocaleTimeString([], { timeStyle: 'short' })}: ${result}`;
  await remember({ line });
  await Shell.log(`check done after ${Date.now() - now} ms: ${Shell.clean(result)}`);
  return line;
}
/** Says in the log why something new got no alert. @param why {reason: how many} */
async function held(what, why) {
  const all = Object.entries(why).filter(([, n]) => n > 0).map(([reason, n]) => `${n} ${reason}`), said = `${what}: ${all.join(', ')}`;
  if (!all.length) return;
  await Shell.log('no alert, ' + said);
  await tell('held', `No alert ${said}.`);
}
/** One of the short lines that show what the extension is doing, from a part that has no page. The page in front shows it, see page.js. */
async function tell(kind, text) { if ((await Shell.load()).tells[kind]) await remember({ tell: { kind, text, at: Date.now() } }); }
/** How many of each kind, like "2 about /order/". */
function kinds(items) {
  const count = {};
  for (const { link } of items) count[Shell.pageOf(link)] = (count[Shell.pageOf(link)] || 0) + 1;
  return Object.entries(count).map(([page, n]) => `${n} about ${page}`).join(', ') || 'none';
}

const section = (item) => new URL(item.link).pathname.split('/')[1];
const mentions = (item, names) => names.some((n) => new RegExp(`\\b${n}\\b`, 'i').test(item.text));

/** Notifications and messages, from the header that every page of the site has when you are logged in. @param asked when that page was loaded */
async function account(s, header, by, asked) {
  if (!header.loggedIn) {
    if (!(await state('told'))) await show(s, 'login', "You're logged out", 'Alerts are paused until you log in again.', SITE + '/login/', false);
    await remember({ told: true, count: null });
    return 'logged out';
  }
  chrome.notifications.clear('login');
  const now = Date.now(), seen = await state('seen'), told = await state('forum_told', []), postOf = (i) => (section(i) === 'forum' && Shell.news.post(i.link)) || 0, wasUnread = await state('unread', false), key = (i) => i.link + '|' + i.text;
  // The first check only learns what is already there, so old items don't all alert at once.
  const fresh = seen ? header.items.filter((i) => !seen.includes(key(i)) && !(section(i) === 'forum' && (mentions(i, s.hiddenIn('forum')) || told.includes(postOf(i)))))
    // The same post can be in there twice, as a mention and as news in a topic you subscribed to. The first says more.
    .filter((i, at, all) => !postOf(i) || i === (all.find((o) => postOf(o) === postOf(i) && !/^New post by /.test(o.text)) || all.find((o) => postOf(o) === postOf(i)))) : [];
  const news = header.items.filter((i) => seen && !seen.includes(key(i))), hides = news.filter((i) => section(i) === 'forum' && mentions(i, s.hiddenIn('forum'))), known = news.filter((i) => !hides.includes(i) && told.includes(postOf(i)));
  await held('behind the bell', { 'was there before alerts started': seen ? 0 : header.items.length, 'about people you hide on the forum': hides.length, 'about a forum post you were told about already': known.length,
    'about the same forum post as another one': news.length - hides.length - known.length - fresh.length, 'more than fit in one go': fresh.length - 8 });
  /** @param full with everything the site has on it, which takes a page or two */
  const tell = async (i, full) => {
    const { title, text } = await story(s, i, header.username, full && s.on('full_alerts')).catch((e) => Shell.problem('details for an alert', e).then(() => story(s, i, header.username, false)));
    await show(s, key(i), title, text, i.link);
  };
  await toldPosts(header.items.map(postOf));
  for (const [i, item] of fresh.slice(0, 8).entries()) await tell(item, i < 4);
  // The site never lists messages as notifications. All a page shows is that some are unread. Who wrote is only in the
  // messenger, so that gets asked, and again now and then in case someone else wrote as well.
  let newMessage = false;
  if (!header.messages) await clearMessages();
  else if (!wasUnread || ((s.number('message_detail') || (await state('quiet'))?.on) && (by === 'push' || now - (await state('look', 0)) >= LOOK_AGAIN))) newMessage = await tellChats(s, !wasUnread);
  // Finding out who wrote takes seconds. What a page you opened meanwhile said is newer than this.
  const page = await state('page', { at: 0 }), last = page.at > asked && page.loggedIn ? page : header;
  if (header.messages && !last.messages) await clearMessages();
  await remember({ told: null, seen: header.items.map(key), unread: last.messages }); // only now, so a check that is cut off starts over
  await counted(last);
  if (fresh.length || newMessage) {
    // What came while the browser was closed arrives a moment after it starts, so nothing was missed yet.
    const count = fresh.length + newMessage, missed = by === 'clock' && !!(await Shell.push?.works(s)) && now - (await state('started', 0)) > 5 * 60000;
    await remember({ found: { at: Date.now(), count, missed, open: by === 'push' ? count - 1 : count } }); // open: a push for these may still be on its way
    if (missed) { const pushes = await state('pushes', { last: 0, pushed: 0, missed: 0 }); await remember({ pushes: { ...pushes, missed: pushes.missed + count } }); }
  }

  const orders = header.items.filter((i) => section(i) === 'order'), again = s.number('remind_every');
  if (newMessage || fresh.some((i) => section(i) === 'order')) await remember({ alert: now });
  else if (again && !Shell.schedule.isQuiet(s.quiet, now) && (header.messages || orders.length) && now - (await state('alert', 0)) >= again * 60000 - 15000) {
    if (header.messages) await tellChats(s, true, true);
    for (const item of orders.slice(0, 3)) await tell(item, true);
    await remember({ alert: now });
    return 'reminded you of what is unread';
  }
  return fresh.length ? `${fresh.length} new` : newMessage ? 'new message' : 'nothing new';
}

/** What happened, in full if the site says more about it on another page. */
async function story(s, item, me, full) {
  const { news } = Shell, kind = section(item), who = kind === 'order' && news.reviewer(item.text);
  if (who) return news.review(item.text, full && me ? await read('review', await load(`/user/${me}/`, false), who) : null);
  if (kind === 'order') return news.order(item.text, full ? await order(s, item.link) : null);
  if (kind !== 'forum') return { title: 'XmrBazaar', text: item.text };
  // As a stranger, so the site does not count it as read.
  const id = full && news.post(item.link), post = id && (await read('posts', await load(new URL(item.link).pathname, false), 600)).find((p) => p.id === id);
  return news.forum(item.text, post?.text);
}
/**
 * The order's own page has the most, but opening it may make the site count the notification as read. So the first time
 * this looks whether it did. If so, the lists of your sales and purchases have to do from then on. With "Simple order alerts"
 * only the lists are used, and what it found out stays as it is.
 */
async function order(s, link) {
  const marks = await state('order_marks'), simple = s.on('simple_orders');
  await Shell.log(`order alert: details from ${simple ? 'your lists, as set under Dev' : marks ? 'your lists, because opening an order counts as reading it' : `the order's page${marks === null ? ', and a look whether that counts as reading it' : ''}`}`);
  if (!marks && !simple) {
    const found = await read('order', await load(new URL(link).pathname));
    if (found && marks === null) {
      const after = await read('header', await load('/about/'));
      if (after?.loggedIn) await remember({ order_marks: !after.items.some((i) => i.link === link) });
    }
    return found;
  }
  for (const list of ['/my-sales/', '/my-purchases/']) { const found = await read('row', await load(list), link); if (found) return found; }
  return null;
}

/** Whether you have the messenger in front of you. Then it stays the only one. */
async function messengerOpen() {
  const [tab] = await chrome.tabs.query({ url: SITE + '/messenger/*', active: true, lastFocusedWindow: true });
  return !!tab && (await chrome.windows.get(tab.windowId)).focused;
}
/**
 * One alert for each person who wrote.
 * @param first nothing was unread before, so there has to be an alert even if nobody can tell who it was
 * @param again also for those you were told about already
 * @return whether there was anything to tell
 */
async function tellChats(s, first, again = false) {
  await remember({ look: Date.now() });
  const detail = s.number('message_detail'), marks = await state('text_marks'), hidden = s.hiddenIn('messages');
  // Without the names nobody can tell whether it was someone you hide.
  const found = (detail || hidden.length) && !s.on('js_free') && !(await messengerOpen()) ? await askReader({ chats: { texts: detail === 2 && !marks, check: marks === null, skip: hidden.join() } }) : null;
  await Shell.log(`messenger, to find out who wrote: ${s.on('js_free') ? 'not asked, JavaScript-free mode is on' : !detail && !hidden.length ? 'not asked' : !found ? 'not asked, you have it open, or no answer' : found.state === 'setup' ? 'wants the recovery code first' : `${(found.chats || []).length} chats with something unread`}`);
  if (typeof found?.marks === 'boolean') await remember({ text_marks: found.marks });
  const chats = (found?.chats || []).filter((c) => Shell.isName(c.name)), nothing = first || !!(await state('quiet'))?.on; // nothing that counted before
  if (!chats.length && !found?.others) {
    const setup = found?.state === 'setup' ? ' Open the messenger in this browser once and enter your recovery code, then alerts can say who wrote and what.' : '';
    if (first) await show(s, 'messages', 'New message', 'You have unread messages.' + setup, SITE + '/messenger/');
    return first;
  }
  const told = await state('told_chats', {}), since = again ? 0 : await state('chats_since', 0), wanted = await whoWrote(s, found);
  await remember({ told_chats: Object.fromEntries(chats.map((c) => [c.chat, Math.max(c.at, told[c.chat] || 0)])) });
  const news = wanted.filter((c) => again || c.at > Math.max(told[c.chat] || 0, since));
  if (news.length) chrome.notifications.clear('messages');
  // Without a name, like for a group, it has to do that there is something.
  if ((news.length && !detail) || (nothing && !wanted.length && found.others > 0)) { await show(s, 'messages', 'New message', 'You have unread messages.', SITE + '/messenger/'); return true; }
  for (const c of news.slice(0, 8).reverse()) { // the newest ends up on top
    const { title, text } = Shell.news.chat(c);
    await show(s, 'chat:' + c.name, title, text, `${SITE}/messenger/${c.name}/`);
  }
  return news.length > 0;
}
/**
 * The site's header only says that something is unread, not from whom. So this remembers what the messenger said about it: how
 * many messages are from people you want to see (state_chats), and whether all of it is from people whose messages you hide
 * (state_quiet). Then neither the number nor the red dot shows. Nothing is marked as read. Returns the chats that count.
 */
async function whoWrote(s, found) {
  const chats = (found?.chats || []).filter((c) => Shell.isName(c.name)), wanted = chats.filter((c) => !s.isHiddenIn(c.name, 'messages')), groups = found?.others || 0;
  if (chats.length || groups) await remember({ chats: wanted.reduce((sum, c) => sum + c.count, 0) + groups, quiet: { at: Date.now(), on: !wanted.length && !groups } });
  return wanted;
}
let asking = null;
/** A page says that something is unread, and you hide someone's messages. Asked again now and then, because someone else may write too. */
async function findOutWho(s) {
  if (asking || running || s.on('js_free') || !s.hiddenIn('messages').length || Date.now() - (await state('quiet', { at: 0 })).at < WHO_AGAIN || (await messengerOpen())) return;
  await remember({ quiet: { ...(await state('quiet', { on: false })), at: Date.now() } }); // so that a page opened meanwhile doesn't ask as well
  await (asking = askReader({ chats: { texts: false, check: false, skip: '' } }).then((found) => whoWrote(s, found)).finally(() => { asking = null; return closeReader(); }));
  await Shell.log(`messenger, for the red dot: ${(await state('quiet')).on ? 'only from people you hide' : 'also from others, or no answer'}`);
}
/** You read them on the site, so their alerts can go. */
async function clearMessages() {
  for (const id of Object.keys(await chrome.notifications.getAll())) if (id === 'messages' || id.startsWith('chat:')) chrome.notifications.clear(id);
  await remember({ chats: null, quiet: null });
}

// ---- the number on the coin ----------------------------------------------------------------------------
// It comes from the last page of the site that this browser saw, yours or one from a check. So after you read something on your
// phone it can be old for a while. A click on the icon looks again, and "Clear the number" takes it away until something new comes.
/** @param header what a page of the site says, from a check or from one you have open */
async function counted({ loggedIn, count, messages }) {
  const now = loggedIn ? { items: count, messages: messages ? ((await state('chats')) ?? 1) : 0 } : null, cleared = await state('cleared');
  // What you cleared and then read must not swallow what comes next.
  if (cleared) await remember({ cleared: now && { items: Math.min(cleared.items, now.items), messages: Math.min(cleared.messages, now.messages) } });
  await remember({ count: now });
}
/** Takes the number away. On the site nothing changes. */
const clearNumber = async () => remember({ cleared: await state('count') });
/** Asks the site what is unread right now, for a page that has been open for a while. */
async function countAgain() {
  const s = await Shell.load();
  if (!s.on('show_count')) return;
  try {
    const header = await read('header', await load('/about/'));
    if (header) await onPage({ loggedIn: header.loggedIn, count: header.count, messages: header.messages });
  } catch (e) { await Shell.problem('when counting again', e); /* offline, the number stays as it was */ } finally { await closeReader(); }
}
/** Redraws it from what is remembered, so it also returns after a restart. */
async function paintCount() {
  const count = (await state('count')) || { items: 0, messages: 0 }, cleared = (await state('cleared')) || { items: 0, messages: 0 };
  const items = Math.max(0, count.items - cleared.items), messages = Math.max(0, count.messages - cleared.messages), number = (await Shell.load()).on('show_count') ? items + messages : 0;
  const many = (n, word) => n && `${n} unread ${word}${n === 1 ? '' : 's'}`;
  await chrome.action.setBadgeBackgroundColor({ color: '#c62f35' });
  await chrome.action.setBadgeTextColor({ color: '#ffffff' });
  await chrome.action.setBadgeText({ text: number > 99 ? '99+' : number ? String(number) : '' });
  await chrome.action.setTitle({ title: 'XmrBazaar Shell++' + (number ? ': ' + [many(messages, 'message'), many(items, 'notification')].filter(Boolean).join(', ') : '') });
}

// The rules for words you watch for, see words.js.
const rules = globalThis.__bazaarShellWords;
/** Every word has to appear in the title or description. A word starting with - must not. */
const matches = (listing, search) => rules.fits(`${listing.title} ${listing.text}`, search);

/** New listings that fit a saved search, or are from someone you follow. One look at the site's public feed covers both. */
async function newListings(s, now, speed) {
  const followed = s.followedFor('listings').map((n) => n.toLowerCase()), follows = (l) => followed.includes(l.seller.toLowerCase()), searches = s.searchesFor('listings');
  if (!searches.length && !followed.length) { await remember({ listings: null, feed: null }); return 0; } // starts fresh next time
  if (!Shell.schedule.isDue(now, await state('feed', 0), s.number('listings_every'), speed)) return 0;
  const listings = await read('listings', await load('/rss', false));
  if (!listings.length) return 0;
  const seen = await state('listings');
  const found = seen ? listings.filter((l) => !seen.includes(l.id) && !s.isHiddenIn(l.seller, 'listings') && (follows(l) || searches.some((q) => matches(l, q))))
    .sort((a, b) => follows(b) - follows(a)) : [];
  const fits = listings.filter((l) => seen && !seen.includes(l.id) && (follows(l) || searches.some((q) => matches(l, q))));
  await Shell.log(`listings: ${listings.length} on the page, ${seen ? listings.filter((l) => !seen.includes(l.id)).length + ' new' : 'the first look, only learned'}, ${found.length} to tell you about`);
  await held('listings', { 'by people whose listings you hide': fits.length - found.length, 'more than fit in one go': found.length - 5 });
  for (const l of found.slice(0, 5)) {
    if (follows(l)) await show(s, 'listing:' + l.id, `${l.seller} posted a listing`, `${l.title}, ${l.price}`, l.link);
    else await show(s, 'listing:' + l.id, l.title, `${l.price}, by ${l.seller}`, l.link);
  }
  await remember({ listings: listings.map((l) => l.id), feed: now });
  return found.length;
}

/** The number and the currency of a price. A range has no single price. */
function amount(price) {
  const numbers = price.match(/\d[\d,]*(\.\d+)?/g) || [];
  return numbers.length === 1 ? [parseFloat(numbers[0].replaceAll(',', '')), price.replace(numbers[0], '').trim()] : null;
}

/** Needs your username, because wishlists are found under it. */
async function lowerPrices(s, now, speed, username) {
  if (!s.on('watch_prices')) { await remember({ prices: null, wishlist: null }); return 0; }
  if (!username || !Shell.schedule.isDue(now, await state('wishlist', 0), s.number('prices_every'), speed)) return 0;
  await remember({ wishlist: now }); // first, so a page that fails is not loaded again at every check
  const items = await read('wishlist', await load(`/wishlist/${username}/`));
  if (!items) return 0;
  const before = await state('prices', {});
  // Only the seller's own price counts. The amount in XMR moves with the exchange rate all day.
  const drops = items.filter((i) => {
    const old = before[i.id] && amount(before[i.id]), price = amount(i.price);
    return old && price && old[1] === price[1] && price[0] < old[0];
  });
  for (const i of drops.slice(0, 5)) await show(s, 'price:' + i.id, 'Cheaper: ' + i.title, `Now ${i.price}, was ${before[i.id]}.`, `${SITE}/listing/${i.id}/`);
  await remember({ prices: Object.fromEntries(items.map((i) => [i.id, i.price])) });
  return drops.length;
}

/** The front page of the forum says how many posts each section has, so one page is enough when nothing happened. Otherwise only the topics that grew are opened. */
async function forumPosts(s, now, speed, header) {
  const people = s.followedFor('forum').map((n) => n.toLowerCase()), words = s.searchesFor('forum'), all = people.length + words.length > 0, follows = (name) => people.includes(name.toLowerCase());
  if (!all && !s.sections.length) { await remember({ forum: null, posts: null }); return 0; } // starts fresh next time
  if (!Shell.schedule.isDue(now, await state('posts', 0), s.number('forum_every'), speed)) return 0;
  await remember({ posts: now }); // first, so a page that fails is not loaded again at every check
  const forum = async (what, path, about) => { await pause(350); return read(what, await load('/forum/' + path, false), about); };
  const front = await load('/forum/', false), current = await read('sections', front);
  if (!Object.keys(current).length) return 0;
  const names = await read('names', front);
  await remember({ sections: Object.entries(names) }); // for the settings
  const { sections, topics } = await state('forum', { sections: {}, topics: {} }); // topics: id -> [posts, number of the newest post read there]
  const newest = Math.max(0, ...Object.keys(topics).map(Number)); // topics with a higher number were started since
  const found = [];
  let left = MOST_TOPICS;
  for (const [name, stats] of Object.entries(current)) {
    if (!all && !s.followsSection(name)) { delete sections[name]; continue; } // learned again once it counts, so nothing from before alerts
    if (sections[name] === stats) continue;
    let done = true;
    for (const topic of await forum('topics', name + '/')) {
      const known = topics[topic.id];
      if (!(name in sections)) { topics[topic.id] = [topic.posts, (known?.[0] === topic.posts && known[1]) || 0]; continue; } // seen for the first time: only learned
      if (known?.[0] === topic.posts) continue;
      if (!all && topic.id <= newest) { topics[topic.id] = [topic.posts, 0]; continue; }
      if (left-- <= 0) { done = false; break; }
      // An old topic that was never listed before came back because of its last post.
      const before = known ? known[0] : topic.id > newest ? 0 : topic.posts - 1;
      let last = known?.[1] || 0;
      const from = all ? Math.floor(Math.min(before, topic.posts - 1) / PER_PAGE) + 1 : 1, to = all ? Math.max(1, Math.ceil(topic.posts / PER_PAGE)) : 1;
      for (let number = from; number <= to; number++) {
        (await forum('posts', `topic/${topic.id}/page/${number}/`, 20000)).forEach((post, i) => {
          if (!post.id) return;
          const place = (number - 1) * PER_PAGE + i + 1;
          // Post numbers only go up. Places shift when someone deletes a post, so they are second best.
          if ((known?.[1] ? post.id > known[1] : place > before) && (all || place === 1)) found.push({ section: name, topic, number, post, first: place === 1 });
          last = Math.max(last, post.id);
        });
      }
      topics[topic.id] = [topic.posts, last];
    }
    if (done) sections[name] = stats;
  }
  await remember({ forum: { sections, topics } });

  // One post gives one alert, whoever is first: the site's bell, or one of the reasons here. And none when you read it on the site.
  const told = [...(header?.items || []).filter((i) => section(i) === 'forum').map((i) => +(i.link.match(/\d+/g) || [0]).pop()), ...(await state('forum_told', []))], mine = await state('forum_read', {});
  const fresh = found.filter((f) => !s.isHiddenIn(f.post.author, 'forum') && !told.includes(f.post.id) && f.post.id > (mine[f.topic.id] || 0));
  const all2 = found.filter((f) => !s.isHiddenIn(f.post.author, 'forum')), isMine = (f) => f.post.id <= (mine[f.topic.id] || 0);
  await held('on the forum', { 'by people you hide there': found.length - all2.length, 'at the bell or told already': all2.filter((f) => told.includes(f.post.id)).length, 'you had on your screen': all2.filter((f) => !told.includes(f.post.id) && isMine(f)).length });
  // You had these on your screen already, on the forum's own pages.
  const news = await state('forum_new', []), seen = [...(await state('forum_opened', [])), ...news.filter((n) => n.thread).map((n) => n.topic)];
  const threads = fresh.filter((f) => f.first && s.followsSection(f.section) && !seen.includes(f.topic.id));
  const groups = new Map(); // one alert for each person and topic, however much they write, and one for a new thread, whoever started it
  fresh.filter((f) => follows(f.post.author) && !threads.some((t) => t.topic.id === f.topic.id && t.post.author === f.post.author)).forEach((f) => {
    const key = f.post.author + '|' + f.topic.id;
    groups.set(key, [...(groups.get(key) || []), f]);
  });
  const entry = (f) => ({ topic: f.topic.id, title: f.topic.title, section: f.section, who: f.post.author, page: f.number, post: f.post.id, thread: f.first, at: now });
  await forumNews([...threads.map(entry), ...[...groups.values()].map((g) => entry(g[0]))]);
  const link = ({ topic, number, post }) => `${SITE}/forum/topic/${topic.id}/page/${number}/#post_${post.id}`;
  // When several reasons fit, the alert names the strongest: the person, then the word, then the section.
  const fits = (f) => f.post.author !== header?.username && words.some((w) => rules.fits((f.first ? f.topic.title + ' ' : '') + f.post.text, w, true));
  const alerts = threads.filter((f) => follows(f.post.author) || (s.on('thread_alerts') && !fits(f)));
  for (const f of alerts.slice(0, 8)) {
    const where = names[f.section] || 'the forum', friend = follows(f.post.author);
    await show(s, 'post:' + f.post.id, friend ? `${f.post.author} started a topic in ${where}` : `New in ${where}: ${f.topic.title}`, `${friend ? f.topic.title : f.post.author}: ${f.post.text.slice(0, 300)}`, link(f));
  }
  for (const group of [...groups.values()].slice(0, 8)) {
    const { topic, post, first } = group[0];
    await show(s, 'post:' + post.id, `${post.author} ${first ? 'started a topic' : 'posted on the forum'}`, group.length === 1 ? `${topic.title}: ${post.text.slice(0, 300)}` : `${group.length} new posts in ${topic.title}`, link(group[0]));
  }
  // What you were just told about for another reason needs no second alert, and your own posts need none at all.
  const already = [...alerts, ...[...groups.values()].flat()], other = fresh.filter((f) => !already.includes(f) && fits(f));
  for (const f of other.slice(0, 8)) await show(s, 'post:' + f.post.id, `${f.post.author} in ${f.topic.title}`, around(f.post.text, words, 300), link(f));
  await toldPosts([...already, ...other].map((f) => f.post.id));
  const quiet = fresh.filter((f) => !already.includes(f) && !other.includes(f));
  await Shell.log(`forum: ${found.length} new posts read, ${alerts.length} threads, ${groups.size} for people you follow and ${other.length} for words you watch for to tell you about`);
  await held('on the forum', { 'in a new thread, and alerts for those are off or you opened it': quiet.filter((f) => f.first && s.followsSection(f.section)).length, 'more than fit in one go': Math.max(0, alerts.length - 8) + Math.max(0, groups.size - 8) + Math.max(0, other.length - 8) });
  return already.length + other.length;
}
/** Remembers which posts you were told about, by the bell or by us. Numbers only grow, so the newest are the ones that can come again. */
async function toldPosts(ids) {
  const told = await state('forum_told', []), more = ids.filter((id) => id && !told.includes(id));
  if (more.length) await remember({ forum_told: [...told, ...more].sort((a, b) => a - b).slice(-200) });
}
/** The part of a long text with the first of these words in it. */
function around(text, lines, most) {
  if (text.length <= most) return text;
  const all = text.toLowerCase(), places = lines.filter((l) => rules.fits(text, l, true)).flatMap((l) => l.toLowerCase().split(/\s+/)).filter((w) => w && w[0] !== '-').map((w) => all.indexOf(w)).filter((i) => i >= 0);
  const first = places.length ? Math.min(...places) : 0, from = first < most / 2 ? 0 : text.lastIndexOf(' ', first - most / 4) + 1;
  return (from ? '... ' : '') + text.slice(from, from + most) + (from + most < text.length ? ' ...' : '');
}

// ---- the trollbox ------------------------------------------------------------------------------------------
// A word you watch for can also be said there, and someone you follow can write there. So a check asks for the newest messages, the way the site's own page does as a guest:
// it says nothing about you. And repeats.js on a page hands on what it sees, so with the site open you hear of it at once.
// state_chat_newest: number of the newest message the checks know. state_chat_told: [[number, print]] you were told about or saw on the page.
// state_chat_since: {name in small letters: seconds}, when you ticked the trollbox for someone. What they said before is not news.
const TROLLBOX = SITE + '/#trollbox'; // trollbox.js opens the box there
/** The messages since the one you know, the oldest first. After a long break that can take a few more questions. @param known null asks once, to learn where things are */
async function trollbox(known) {
  const socket = new WebSocket(SITE.replace('https', 'wss') + '/ws/tb/'), asked = new Map(), found = new Map();
  try {
    await new Promise((done, fail) => { socket.onopen = done; socket.onerror = socket.onclose = () => fail(new Error('no connection')); setTimeout(() => fail(new Error('no answer')), 20000); });
    socket.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } asked.get(m.id)?.(m.message?.content ?? m.content); };
    const ask = (content) => new Promise((done, fail) => {
      const id = 100000 + Math.floor(Math.random() * 899998);
      asked.set(id, done);
      socket.onclose = () => fail(new Error('hung up'));
      setTimeout(() => fail(new Error('no answer')), 20000);
      socket.send(JSON.stringify({ id, recipient: 'server', content, user_guid: 'guest', session_token: 'guest', date: Math.round(Date.now() / 1000) }));
    });
    for (let page = 0, from = 0; page < 6; page++) {
      const count = page ? 90 : 30, some = await ask(`fetch_messages ${count} ${from}`);
      if (!Array.isArray(some)) throw new Error('another answer than expected');
      some.filter((m) => m && m.id > 0 && m.username).forEach((m) => found.set(Number(m.id), { id: Number(m.id), at: Number(m.date) || 0, name: String(m.username), text: String(m.content) }));
      from += count;
      if (known === null || some.length < count || some.some((m) => m.id <= known)) break;
    }
  } finally { socket.onclose = null; socket.close(); }
  return [...found.values()].filter((m) => known === null || m.id > known).sort((a, b) => a.id - b.id);
}
async function trollboxWords(s, now, speed, me) {
  if (!s.searchesFor('trollbox').length && !s.followedFor('trollbox').length) { await remember({ chat_newest: null, chat: null }); return 0; } // starts fresh next time
  if (!Shell.schedule.isDue(now, await state('chat', 0), s.number('chat_every'), speed)) return 0;
  await remember({ chat: now }); // first, so a trollbox that fails is not asked again at every check
  const known = await state('chat_newest'), from = Date.now(), fresh = await trollbox(known), read = Date.now();
  if (s.on('chat_plain')) await Shell.chat.save(fresh);
  await Shell.log(`trollbox as a guest: ${fresh.length} new messages, read in ${read - from} ms${s.on('chat_plain') ? `, saved in ${Date.now() - read} ms` : ''}`);
  const told = await inTurn(() => tellTrollbox(s, fresh.filter((m) => m.name !== me).map((m) => [m.id, m.name, m.text, rules.print(m.name, m.text), m.at]), false, fresh.at(-1)?.id));
  if (fresh.length) await remember({ chat_newest: Math.max(fresh.at(-1).id, await state('chat_newest', 0)) });
  return told;
}
/** Why a message is worth an alert, the strongest reason first: who wrote it, then a word in it. Trollbox.why() in the app is the same.
 *  @param known null at the first look. Then only what someone said after you ticked the trollbox for them counts. */
function whyTold(s, known, [, name, text, , at]) {
  const any = (lines) => lines.some((l) => rules.fits(text, l, true)), since = s.raw.state_chat_since?.[name.toLowerCase()] || 0;
  if (any(s.lines('trollbox_words'))) return ''; // you don't see those in the trollbox either
  if (s.followsFor(name).includes('trollbox') && at >= since && (known !== null || since)) return 'person';
  return known !== null && any(s.searchesFor('trollbox')) ? 'word' : '';
}
/** @param said [[number, name, text, print, seconds]], what is new @param seen you had the box open in front of you, so there is nothing to tell
 *  @param newest the newest message anyone knows of now, for when this is the first look */
async function tellTrollbox(s, said, seen, newest) {
  const known = await state('chat_newest');
  if (known === null && newest) await remember({ chat_newest: newest });
  const told = await state('chat_told', []), repeats = s.on('hide_repeats'), people = new Map();
  let count = 0;
  const why = { 'told already': 0, 'by people you hide there': 0, 'on your screen': 0, 'a repeat': 0, 'more than fit in one go': 0 };
  for (const one of [...said].sort((a, b) => a[0] - b[0])) {
    const [id, name, text, print, at] = one, reason = whyTold(s, known, seen ? [id, name, text, print, at + 59] : one); // a page only knows the minute, and what you saw is never news
    if (!reason) continue;
    if (id <= known || told.some((t) => t[0] === id)) { why['told already']++; continue; }
    if (s.isHiddenIn(name, 'trollbox')) { why['by people you hide there']++; continue; }
    const again = repeats && print && (told.some((t) => t[1] === print) || (await Shell.chat.isRepeat(id, print, s.chatDays)));
    told.push([id, print]);
    if (!seen && !again && reason === 'person' && people.has(name)) { people.get(name).push(text); continue; }
    if (seen || again || count >= 5) { why[seen ? 'on your screen' : again ? 'a repeat' : 'more than fit in one go']++; continue; }
    if (reason === 'person') people.set(name, [text]); else await show(s, 'trollbox:' + id, `${name} in the trollbox`, text, TROLLBOX);
    count++;
  }
  // One alert for each person. While it is still there, what they say next goes below.
  for (const [name, texts] of people) {
    const id = 'trollbox:by:' + name, there = id in (await chrome.notifications.getAll()) || (await chrome.alarms.get(LATER + id)), old = there ? (await state('alerts', {}))[id]?.message.split('\n') || [] : [];
    await show(s, id, `${name} in the trollbox`, [...old, ...texts.map((t) => t.replace(/\s+/g, ' ').trim())].slice(-5).join('\n'), TROLLBOX);
  }
  await remember({ chat_told: told.slice(-60) });
  await held('in the trollbox', why);
  return count;
}
let turn = Promise.resolve();
/** One after the other, or a page and a check could both alert about the same message. */
const inTurn = (work) => (turn = turn.then(work, work));
/** Something from repeats.js. Answers with what the page wants to know, if anything. */
async function onSaid({ look, have, save, hits, front, newest }) {
  const s = await Shell.load();
  if (Array.isArray(hits) && s.alertsOn) await tellTrollbox(s, hits.slice(0, 200).filter((h) => Number.isInteger(h[0]) && Shell.isName(h[1])).map(([id, name, text, print, at]) => [id, name, String(text).slice(0, 500), print, Number(at) || 0]), front === true, newest);
  if (Array.isArray(save) && s.on('chat_plain')) await Shell.chat.save(save.slice(0, 1000).filter((m) => Number.isInteger(m[0]) && Shell.isName(m[2])).map(([id, at, name, text]) => ({ id, at: Number(at) || 0, name, text: String(text).slice(0, 1000) })));
  if (Array.isArray(look)) return { asked: look.map(([id]) => id), repeats: await Shell.chat.repeats(look, s.chatDays) };
  return Array.isArray(have) && s.on('chat_plain') ? { need: await Shell.chat.missing(have) } : null;
}
/** Once a day, what is over goes. */
async function sweep(s) {
  if ((!s.on('hide_repeats') && !s.on('chat_plain')) || Date.now() - (await state('sweep', 0)) < 86400000) return;
  await remember({ sweep: Date.now() });
  const from = Date.now();
  await Shell.chat.sweep(s.chatDays);
  await Shell.log(`trollbox: took out what is over, ${Date.now() - from} ms`);
}
/** Adds to what turns the forum's icon red: {topic, title, section, who, page, post, thread, at}. One for each topic, the newest first. */
async function forumNews(more) {
  if (!more.length) return;
  const all = [...more, ...(await state('forum_new', []))].sort((a, b) => b.at - a.at);
  await remember({ forum_new: all.filter((n, i) => all.findIndex((o) => o.topic === n.topic) === i).slice(0, 60) });
}
/** What a page of the forum has to say, see forum.js. */
async function onForum({ opened, last, clear, threads, section, on, highest }) {
  // Topics with a higher number were started since you last looked, or since you follow a section.
  const from = async () => Number.isInteger(highest) && remember({ forum_from: Math.max(highest, await state('forum_from', 0)) });
  if (clear) { await remember({ forum_new: null }); await from(); }
  if (/^(\*|[a-z][a-z-]{0,60})$/.test(section || '')) { if (on) await from(); await Shell.setSection(section, on === true); }
  if (Number.isInteger(opened)) {
    const topics = await state('forum_opened', []), news = await state('forum_new', []);
    if (last > 0) { const { [opened]: before = 0, ...read } = await state('forum_read', {}); await remember({ forum_read: Object.fromEntries([...Object.entries(read).slice(-99), [opened, Math.max(before, last)]]) }); }
    if (!topics.includes(opened)) await remember({ forum_opened: [...topics, opened].slice(-100) });
    if (news.some((n) => n.topic === opened)) await remember({ forum_new: news.filter((n) => n.topic !== opened) });
  }
  // Threads a page has that no check has seen yet.
  if (Array.isArray(threads)) {
    await forumNews(threads.slice(0, 60).filter((t) => t && Number.isInteger(t.topic) && t.topic > 0 && /^[a-z][a-z-]{0,60}$/.test(t.section))
      .map((t) => ({ topic: t.topic, title: String(t.title).slice(0, 200), section: t.section, who: '', page: 1, post: 0, thread: true, at: Date.now() })));
  }
}

// ---- the forum, copied for the search --------------------------------------------------------------------
// state_copy: {busy, line: what it is doing or why it stopped, done: when it last had everything, tried: when it last ended}
const COPY_AGAIN = 30 * 60000, DAY = 86400000;
/** Starts, or goes on after the browser was closed. Does nothing when it is under way. */
async function copyForum() {
  const copy = await state('copy', {});
  if (!copy.busy) await remember({ copy: { ...copy, busy: true, line: 'Looking for new posts...' } });
  if (!(await askReader({ copy: 'start' }))) await copied({ busy: false, tried: Date.now(), line: 'Could not start.' });
}
/** News from the reader about its copy of the forum. busy: false means it is done or was stopped. */
async function copied(news) {
  if (news.done && !news.busy) await tell('search', 'The forum search is up to date.');
  await remember({ copy: { ...(await state('copy', {})), ...news } });
  if (news.busy !== false) return;
  await planForum();
  await closeReader();
}
/** If the reader is gone already, nobody else would say that it ended. */
async function stopCopying() {
  const there = (await reader()) && (await tellReader({ copy: 'stop' }));
  if (!there) await copied({ busy: false, tried: Date.now(), line: 'Stopped. What is here already can be searched.' });
}
/** The search was opened: gets what is new, but not each time you come back from a post. Never the first time, that is up to you. */
async function searching() {
  const copy = await state('copy', {});
  if (copy.busy || (copy.done && Date.now() - copy.done > COPY_AGAIN)) await copyForum();
}
/** Once a day, if you turned that on and have a copy. */
async function planForum() {
  const s = await Shell.load(), { tried } = await state('copy', {});
  if (s.on('forum_daily') && tried) await chrome.alarms.create(FORUM, { when: Math.max(Date.now() + 60000, tried + DAY) });
  else await chrome.alarms.clear(FORUM);
}
const goOn = async () => { if ((await state('copy'))?.busy) await copyForum(); };

// ---- alerts ----------------------------------------------------------------------------------------------
async function show(s, id, title, message, link, later = true) {
  const alerts = await state('alerts', {});
  delete alerts[id];
  await remember({ alerts: Object.fromEntries([...Object.entries(alerts).slice(-40), [id, { title, message, link }]]) });
  const quiet = id !== 'test' && Shell.schedule.isQuiet(s.quiet, Date.now());
  // Firefox has no alerts without a sound, and none with buttons. In quiet hours they wait until those are over.
  if (Shell.firefox && quiet) return chrome.alarms.create(LATER + id, { when: Shell.schedule.quietEnds(s.quiet, Date.now()) });
  await Shell.log(`alert (${/^(messages|chat|listing|price|post|trollbox|push|version|login|test)\b/.exec(id)?.[0] || Shell.pageOf(id.split('|')[0])})${(await Shell.alertsAllowed()) === false ? ', NOT visible: the browser does not allow them' : ''}${quiet ? ', without a sound because of quiet hours' : ''}`);
  await chrome.notifications.create(id, {
    type: 'basic', iconUrl: 'icons/128.png', title, message,
    ...(Shell.firefox ? {} : { silent: quiet, ...(later ? { buttons: [{ title: 'Remind me in an hour' }] } : {}) }),
  });
}
/** Whether a chat, or something the site listed as unread, still is as of the last check. Listings never change that way. */
async function stillUnread(id) {
  if (id === 'login') return state('told', false);
  if (id === 'messages' || id.startsWith('chat:')) return state('unread', false);
  return id.startsWith('https://') ? (await state('seen', [])).includes(id) : true;
}
/** Goes to a page of the site, in the tab that already shows it if there is one. */
async function visit(link) {
  const [tab] = await chrome.tabs.query({ url: link.split('#')[0] });
  const { windowId } = tab ? await chrome.tabs.update(tab.id, { active: true, ...(link.includes('#') ? { url: link } : {}) }) : await chrome.tabs.create({ url: link }).catch(() => chrome.windows.create({ url: link }).then((w) => ({ windowId: w.id })));
  await chrome.windows.update(windowId, { focused: true });
}
chrome.notifications.onClicked.addListener(async (id) => {
  chrome.notifications.clear(id);
  await visit((await state('alerts', {}))[id]?.link || SITE + '/');
});
chrome.notifications.onButtonClicked.addListener(async (id) => {
  chrome.notifications.clear(id);
  await chrome.alarms.create(LATER + id, { delayInMinutes: 60 });
});
chrome.alarms.onAlarm.addListener(async ({ name }) => {
  if (name === CHECK) return rang();
  if (name === AFTER) { await lookAfter(); return plan(); }
  if (name === FORUM) return copyForum();
  if (name === VERSION) { await askForVersion(); return planVersion(); }
  const id = name.slice(LATER.length), alert = (await state('alerts', {}))[id];
  if (alert && (await stillUnread(id))) await show(await Shell.load(), id, alert.title, alert.message, alert.link);
});

// ---- new versions ------------------------------------------------------------------------------------------
// Asks GitHub once a day, unless you turn it off, and when you press Check. Nothing else here ever talks to anyone but xmrbazaar.com.
// Firefox looks for new versions and installs them on its own, so there this only asks when you press Check, for what Mozilla has signed.
const RELEASES = 'https://api.github.com/repos/SoulReaver-SS/xmrbazaar-shell/releases/latest';
const isNewer = (a, b) => { const [x, y] = [a, b].map((v) => v.split('.').map(Number)), i = x.findIndex((n, k) => n !== (y[k] || 0)); return i >= 0 && x[i] > (y[i] || 0); };
/** Firefox updates extensions by itself, so only the others look for a new version. */
async function planVersion() {
  const out = await state('version');
  if (out && !isNewer(out, chrome.runtime.getManifest().version)) await remember({ version: null }); // you have it by now
  if (!Shell.firefox && (await Shell.load()).on('new_version')) await chrome.alarms.create(VERSION, { when: Math.max(Date.now() + 60000, (await state('version_asked', 0)) + DAY) });
  else await chrome.alarms.clear(VERSION);
}
/** Alerts once about each version. When you pressed the button it asks in any case and needs no alert. Returns a line for the settings. */
async function askForVersion(now) {
  const s = await Shell.load(), { version: mine, browser_specific_settings: firefox } = chrome.runtime.getManifest();
  if (!now && !s.on('new_version')) return '';
  await remember({ version_asked: Date.now() });
  let latest, link = null;
  try {
    const r = await fetch(firefox ? firefox.gecko.update_url : RELEASES, { credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', signal: AbortSignal.timeout(20000) });
    if (r.status === 403 || r.status === 429) return 'GitHub gets too many questions from your internet address right now. Try again in an hour.'; // 60 an hour, shared with everyone on the same VPN
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const found = await r.json();
    if (firefox) ({ version: latest, update_link: link } = found.addons[firefox.gecko.id].updates.at(-1) || { version: mine });
    else [latest] = found.tag_name.match(/\d+(\.\d+)+/);
  } catch (e) { return `Could not ask GitHub (${e.message}).`; }
  const newer = isNewer(latest, mine);
  await remember({ version: newer ? latest : null, version_link: newer ? link : null });
  if (newer && (await state('version_told')) !== latest) {
    if (!now) await show(s, 'version', `Version ${latest} is out`, `You have ${mine}. Click to update.`, chrome.runtime.getURL('settings.html#about'), false);
    await remember({ version_told: latest });
  }
  return newer ? `Version ${latest} is out. You have ${mine}.` : `You have the newest version, ${mine}.`;
}

// ---- the rest ----------------------------------------------------------------------------------------------
const openSettings = (page) => openPage('settings.html', page);
/** One tab for the settings and one for the forum search are enough. */
async function openPage(file, page) {
  const home = chrome.runtime.getURL(file), url = home + (page ? '#' + page : '');
  const open = (await chrome.runtime.getContexts({ contextTypes: ['TAB'] })).find((c) => c.documentUrl.startsWith(home));
  if (!open) return chrome.tabs.create({ url });
  await chrome.tabs.update(open.tabId, { active: true, url });
  await chrome.windows.update(open.windowId, { focused: true });
}
/** A drawing for listings without a photo, as an address that a page can show. */
async function ownFile(name) {
  const type = { svg: 'image/svg+xml', webp: 'image/webp', avif: 'image/avif', png: 'image/png', jpg: 'image/jpeg', woff2: 'font/woff2' }[(/^(photos|fonts|cursors|zone)\/[A-Za-z0-9_-]{1,60}\.(\w+)$/.exec(name) || [])[2]];
  if (!type) return null;
  const bytes = new Uint8Array(await (await fetch(chrome.runtime.getURL(name))).arrayBuffer());
  return `data:${type};base64,` + btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(''));
}

// ---- your own music ------------------------------------------------------------------------------------
/** @param what a page of the site is in 'front' or went 'away', or you pressed the button there: 'on' or 'off' */
async function music(what) {
  if (what === 'on' || what === 'off') await remember({ music_off: what === 'off' });
  if (what === 'away' || what === 'off') { if (await state('sounding')) await askReader({ sound: { [what === 'off' ? 'stop' : 'away']: true } }); return; }
  const s = await Shell.load(), theme = s.theme, id = [theme.id, theme.base].find((one) => s.raw['music_' + one]);
  if (!id || (await state('music_off'))) { if (await state('sounding')) await askReader({ sound: { stop: true } }); return; }
  const at = s.raw['music_' + id].at, was = await state('silent', {});
  await remember({ sounding: true });
  if (!(await askReader({ sound: { id, at, volume: Number(theme.changes.volume ?? 30), from: was.id === id + at ? was.from : 0 } }))) { await remember({ sounding: null }); await closeReader(); }
  else await remember({ silent: { id: id + at, from: was.id === id + at ? was.from : 0 } });
}
/** It went silent. The next time it goes on from there. */
async function silent({ from }) {
  await remember({ sounding: null, silent: { ...(await state('silent', {})), from } });
  await closeReader();
}
/** Everything that runs on pages of the site. It is registered here and not in the manifest, because the manifest can't leave anything
 *  out, and JavaScript-free mode leaves out all of it, also on the pages nobody sees. Those with MAIN work with the site's own functions, so
 *  they run among its scripts. Over there they can't read your settings, so each is only there while the settings it needs are on. */
const SCRIPTS = {
  page: { js: (now) => Shell.pageFiles(now) },
  ...Object.fromEntries(Object.entries(Shell.PARTS).filter(([, part]) => part.pages).map(([name, { pages, needs }]) => [name.slice(0, -3), { pages, js: (now) => (!needs || needs(Shell.made(now)) ? ['page/' + name] : []) }])),
  listen: { pages: '/messenger/*', world: 'MAIN', allFrames: true },
  ...(Shell.firefox ? { frame: { pages: '/messenger/*', allFrames: true } } : { signup: { pages: '/about/*', allFrames: true, runAt: 'document_end' } }),
  reconnect: { world: 'MAIN', needs: ['reconnect'] },
  read: { pages: '/messenger/*', world: 'MAIN', needs: ['read_now'] },
  quiet: { world: 'MAIN', needs: ['quiet_socket', 'reconnect'] },
  map: { pages: '/map*', world: 'MAIN', needs: ['map_fix'] },
};
const bare = (file) => file.replace(/^[\w-]+:\/\/[^/]+/, '').replace(/^\//, '');
let registering = Promise.resolve();
/** Brings them in line with the settings, one call after the other. @param anew for another version of the extension, whose files may differ */
function scripts(anew = false) {
  return (registering = registering.then(async () => {
    const now = await Shell.load(), there = new Map((await chrome.scripting.getRegisteredContentScripts()).map((script) => [script.id, [...(script.js || []), ...(script.css || [])].map(bare).join()]));
    const wanted = now.on('js_free') ? (now.theme.values() ? [{ id: 'wait', matches: [SITE + '/*'], js: [], css: [`wait-${now.theme.dark ? 'dark' : 'light'}.css`], runAt: 'document_start' }] : []) : Object.entries(SCRIPTS).map(([id, { pages = '/*', needs = [], js, ...how }]) =>
      ({ id, matches: [SITE + pages], js: js ? js(now) : needs.every((key) => now.on(key)) ? [id + '.js'] : [], css: [], runAt: 'document_start', ...how })).filter((script) => script.js.length);
    const gone = [...there.keys()].filter((id) => anew || !wanted.some((script) => script.id === id)), come = wanted.filter((script) => anew || !there.has(script.id));
    const other = wanted.filter((script) => !come.includes(script) && there.get(script.id) !== [...script.js, ...script.css].join());
    if (gone.length) await chrome.scripting.unregisterContentScripts({ ids: gone });
    if (come.length) await chrome.scripting.registerContentScripts(come);
    if (other.length) await chrome.scripting.updateContentScripts(other.map(({ id, js, css }) => ({ id, js, css })));
  }).catch((e) => Shell.problem('when putting our scripts on the site', e)));
}

// ---- your colors without a script, in JavaScript-free mode ----------------------------------------------
const SHEETS_KEEP = 24 * 3600000;
/** The site's stylesheets, as [{href, text}]. Looked up once a day, and the old ones do until the new ones are there. */
async function siteSheets() {
  const kept = await state('sheets');
  if (!kept) return readSheets();
  if (Date.now() - kept.at > SHEETS_KEEP) readSheets(); // for the next page, this one doesn't wait
  return kept;
}
let reading = null;
const readSheets = () => (reading ||= (async () => {
  try {
    const found = new Set();
    for (const path of ['/', '/forum/']) for (const [tag] of (await load(path, false)).matchAll(/<link\b[^>]*>/gi)) {
      const href = /\bstylesheet\b/i.test(tag) && /\bhref\s*=\s*["']?([^"'\s>]+)/i.exec(tag)?.[1];
      if (href && new URL(href, SITE).origin === SITE) found.add(new URL(href, SITE).href);
    }
    found.add(SITE + '/css/messenger.css'); // that page only opens with a login
    const list = [];
    for (const href of found) {
      const r = await fetch(href, { credentials: 'omit', signal: AbortSignal.timeout(20000) });
      if (r.ok && /css/.test(r.headers.get('content-type') || '')) list.push({ href, text: await r.text() });
    }
    if (!list.length) throw new Error('no stylesheets');
    const now = { at: Date.now(), list };
    if ((await Shell.load()).on('js_free')) await remember({ sheets: now });
    return now;
  } catch (e) {
    await Shell.problem('when reading the stylesheets of the site', e);
    return null;
  }
})().finally(() => { reading = null; }));
let coloring = null;
/** The stylesheet for the theme you have right now, '' if there is none. It is kept, so that a page doesn't wait for it. When it
 *  changes, the pages you have open change with it, and once the mode is off nothing stays behind. */
const colors = () => (coloring ||= (async () => {
  const s = await Shell.load(), on = s.on('js_free'), theme = on && s.theme.values(), site = theme && (await siteSheets()), kept = await state('colors');
  const stamp = site ? JSON.stringify([theme, site.at, chrome.runtime.getManifest().version]) : '';
  if ((kept?.stamp || '') === stamp) {
    if (!on && (await state('sheets'))) await remember({ sheets: null }); // the last theme had no colors of its own
    return kept?.css || '';
  }
  const css = site ? (await askReader({ colors: { theme, sheets: site.list } }))?.css || '' : '';
  if (site) await closeReader();
  await remember({ colors: css ? { stamp, css } : null, ...(on ? {} : { sheets: null }) });
  for (const { id } of await chrome.tabs.query({ url: SITE + '/*', discarded: false })) {
    if (kept) await chrome.scripting.removeCSS({ target: { tabId: id }, css: kept.css }).catch(() => {}); // a tab that closed, here and below
    if (css) await chrome.scripting.insertCSS({ target: { tabId: id }, css }).catch(() => {});
  }
  if (on) scripts(); // dusk may have made the theme a dark one
  return css;
})().finally(() => { coloring = null; }));
/** Puts them on a page that begins to load. Only the browser can do that before the page shows, so this needs no script on it. */
async function dress(id, change, tab) {
  if (change.status !== 'loading' || !tab.url?.startsWith(SITE + '/')) return;
  const css = await colors().catch((e) => Shell.problem('when making the colors', e)), there = { target: { tabId: id }, css };
  if (css) await chrome.scripting.removeCSS(there).then(() => chrome.scripting.insertCSS(there)).catch(() => {}); // never twice
}
/** When the background part starts, and after a setting changed. */
async function redress() {
  await coloring?.catch(() => {}); // for the settings from before
  if ((await Shell.load()).on('js_free')) chrome.tabs.onUpdated.addListener(dress); else chrome.tabs.onUpdated.removeListener(dress);
  await colors();
}
// A browser only starts the background part for what it listens to from its first moment on. Without the mode it stops listening again, or
// every page of every site would wake it up.
chrome.tabs.onUpdated.addListener(dress);
redress().catch((e) => Shell.problem('when making the colors', e));

/** Files that a page found missing, because a setting changed just before it opened, or a theme that goes dark at dusk did. */
async function bring(tab, names) {
  const files = names.filter((name) => name in Shell.PARTS || Shell.data.arts.some((art) => name === `art-${art}.js`)).map((name) => 'page/' + name);
  if (!files.length || (await Shell.load()).on('js_free')) return false;
  await chrome.scripting.executeScript({ target: { tabId: tab.id }, files, injectImmediately: true });
  scripts(); // for the next page
  return true;
}
/**
 * Pages that opened while nothing was registered get the code late: in the moment after an update, or when the extension was off.
 * In Firefox also pages from before an update, which then load again, see the top of page.js. In Brave and Chrome those stay as they
 * are and say so when you press something there.
 */
async function mend() {
  const now = await Shell.load();
  if (now.on('js_free')) return;
  for (const { id } of await chrome.tabs.query({ url: SITE + '/*', discarded: false })) {
    try {
      const func = (firefox) => !!globalThis.Shell?.PARTS || (!firefox && !!document.getElementById('bazaar-shell-button'));
      const [has] = await chrome.scripting.executeScript({ target: { tabId: id }, func, args: [Shell.firefox], injectImmediately: true });
      if (!has?.result) await chrome.scripting.executeScript({ target: { tabId: id }, files: Shell.pageFiles(now), injectImmediately: true });
    } catch { /* an error page of the browser, or a tab that closed */ }
  }
}
/** Once each time the browser or the extension starts, whatever started it. What is registered should still be there then, but every page depends on it. */
async function begin() {
  if ((await chrome.storage.session.get('begun')).begun) return;
  await chrome.storage.session.set({ begun: true });
  await scripts();
  await mend();
}
begin().catch((e) => Shell.problem('when starting', e));

/** The switch that keeps everything here away from your account. What the extension knew about it goes as well, and the site's push server
 *  loses this browser's address without being told. Turning it back looks again right away. */
async function leaveAccount(off) {
  if (!off) { await startFresh(await Shell.load(), false); return void (await check()); }
  await clearMessages();
  await remember({ count: null, cleared: null, page: null, unread: false, header: null });
  if (!Shell.push) return;
  while (Shell.push.signing) await Shell.push.signing.catch(() => {});
  await (await self.registration.pushManager.getSubscription())?.unsubscribe();
  await remember({ push: null });
}

/** You opened a page of the site, which says what is unread right now. */
async function onPage(header) {
  const s = await Shell.load(), at = Date.now();
  if (s.accountOff) return;
  await remember({ page: { at, loggedIn: header.loggedIn, count: header.count, messages: header.messages } });
  if (header.quiet) await remember({ quiet: { at, on: true }, chats: 0 }); // the messenger, with only hidden people in it
  else if (header.loggedIn && !header.messages && (await state('unread', false))) { await clearMessages(); await remember({ unread: false }); }
  else if (header.dot && (await state('quiet'))?.on) await remember({ quiet: null, chats: null });
  if (header.dot) await remember({ dot: { at, on: header.messages } }); // the messenger, for the other pages you have open
  await counted(header);
  if (header.loggedIn && header.messages && !header.dot) {
    findOutWho(s).then(async () => (await state('page'))?.at === at && counted(header));
  }
  if (header.loggedIn && !header.dot) await visited('you opened a page of the site');
}
/** @param what happened, for the log. Opening and leaving a page both start the five minutes again. */
async function visited(what) {
  const s = await Shell.load();
  if (!s.native) return;
  await Shell.log(what);
  await afterVisit(s);
  await plan(); // an open messenger changes who has to look
}

chrome.runtime.onInstalled.addListener(async ({ reason, previousVersion }) => {
  const { version } = chrome.runtime.getManifest();
  // The default is written down when the extension arrives. One without a theme came with another default.
  if (!(await Shell.load()).raw.theme) await Shell.save({ theme: reason === 'install' ? Shell.themes.DEFAULT : Shell.themes.EARLIER });
  if (reason === 'update' && previousVersion !== version) await remember({ updated: version });
  await chrome.contextMenus.removeAll();
  chrome.contextMenus.create({ id: 'person', title: 'Follow, hide or write a note', contexts: ['link'], documentUrlPatterns: [SITE + '/*'], targetUrlPatterns: [SITE + '/user/*'] });
  chrome.contextMenus.create({ id: 'clear', title: 'Clear the number', contexts: ['action'] });
  if (Shell.firefox) chrome.contextMenus.create({ id: 'settings', title: 'Settings', contexts: ['action'] }); // the others have a line of their own for it
  await scripts(true);
  await mend();
  await plan();
  await planForum();
  await planVersion();
  await paintCount();
  await goOn();
  if (reason === 'install') await openSettings('');
  // The restart closed the page you pressed the button on.
  if (await state('restarting')) { await remember({ restarting: false }); await openSettings('about'); }
});
chrome.runtime.onStartup.addListener(async () => { await remember({ updated: null, started: Date.now() }); await paintCount(); await plan(); await planForum(); await planVersion(); await goOn(); });
/** To the site, in the tab that has it if there is one. When you are looking at it already, the coin's menu opens there. */
async function openSite(tab) {
  if (tab?.url?.startsWith(SITE + '/')) {
    if (!(await chrome.tabs.sendMessage(tab.id, { menu: true }).catch(() => false))) await openSettings(''); // JavaScript-free mode, or a page from before an update
    return countAgain();
  }
  const open = (await chrome.tabs.query({ url: SITE + '/*' })).sort((a, b) => (b.windowId === tab?.windowId) - (a.windowId === tab?.windowId) || (b.lastAccessed || 0) - (a.lastAccessed || 0))[0];
  if (!open) return chrome.tabs.create({ url: SITE + '/' });
  await chrome.tabs.update(open.id, { active: true });
  await chrome.windows.update(open.windowId, { focused: true });
  await countAgain();
}
chrome.action.onClicked.addListener(openSite);
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'clear') return clearNumber();
  if (info.menuItemId === 'settings') return openSettings('');
  const name = (info.linkUrl.match(/\/user\/([A-Za-z0-9_]+)\/?$/) || [])[1];
  if (name && tab) chrome.tabs.sendMessage(tab.id, { person: name }).catch(() => openSettings('people'));
});
chrome.storage.onChanged.addListener(async (changes) => {
  // Which setting, and what a switch or a number is now. Never words, names or anything else you typed.
  for (const [key, { newValue: to }] of Object.entries(changes)) if (!/^state_|^keep_log$/.test(key)) Shell.log(`setting: ${/^(file|own|picture|music)/.test(key) ? 'a file of yours' : key} ${typeof to === 'boolean' || typeof to === 'number' ? to : to == null ? 'as it comes' : 'changed'}`);
  if (['check_every', 'by_schedule', 'schedule', 'backup_every', 'state_push', 'account_off', 'searches', 'words_not_listings', 'words_forum', 'words_trollbox', 'chat_every', 'followed', 'follow_trollbox', 'forum_sections', 'js_free'].some((k) => k in changes)) await plan();
  if (Object.keys(changes).some((key) => !key.startsWith('state_'))) { await scripts(); await redress().catch((e) => Shell.problem('when making the colors', e)); } // they compare, and mostly nothing changes
  if ('account_off' in changes) await leaveAccount(changes.account_off.newValue === true);
  if ('messages_shown' in changes || 'hidden' in changes) await remember({ quiet: null }); // someone else counts now
  if ('js_free' in changes) await remember({ quiet: null, chats: null }); // the messenger can't be asked who wrote anymore, and a message must not go missing over that
  if ('forum_daily' in changes) await planForum();
  if ('new_version' in changes) await planVersion();
  if (['state_count', 'state_cleared', 'show_count', 'account_off'].some((k) => k in changes)) await paintCount();
});
chrome.runtime.onMessage.addListener((message, sender, answer) => {
  if (message.log) { Shell.log(String(message.log).slice(0, 600)).then(() => answer(true)); return true; }
  if (message.scripts) { scripts().then(() => answer(true)); return true; }
  if (message.parts && sender.tab) { bring(sender.tab, message.parts).then(answer, (e) => Shell.problem('when a page asked for its code', e).then(() => answer(false))); return true; }
  if (message.awake) { chrome.alarms.get(CHECK).then((alarm) => alarm || plan()); goOn(); }
  if (message.forum) { ({ open: () => openPage('forum.html'), look: searching, copy: copyForum, stop: stopCopying })[message.forum]?.(); answer(true); }
  if (message.copied) { copied(message.copied).then(() => answer(true)); return true; }
  if (message.file) { ownFile(message.file).then(answer, (e) => Shell.problem('when a page asked for a drawing', e).then(() => answer(null))); return true; }
  if (message.forumPage) { onForum(message.forumPage).then(() => answer(true), (e) => Shell.problem('when the forum told us something', e).then(() => answer(false))); return true; }
  if (message.said) { inTurn(() => onSaid(message.said)).then(answer, (e) => Shell.problem('when a page asked about the trollbox', e).then(() => answer(null))); return true; }
  if (message.music) { music(message.music).then(() => answer(true), () => answer(false)); return true; }
  if (message.silent) silent(message.silent);
  if (message.header) onPage(message.header).then(() => answer(true), (e) => Shell.problem('when a page told us what is unread', e).then(() => answer(false)));
  if (message.left) visited(`you left a page of the site (${Shell.pageOf(SITE + message.left)})`);
  if (message.version) askForVersion(true).then(answer);
  if (message.header || message.version) return true;
  if ('open' in message) { openSettings(message.open); answer(true); }
  if ('native' in message) { Shell.push.set(message.native).then(() => answer(true)); return true; }
  if (message.push) { Shell.push.signUp(message.push === 'test').then(closeReader).then(() => answer(true)); return true; }
  if (message.check) { check().then(async (line) => { await plan(); answer(line); }); return true; }
  if (message.test) { Shell.load().then((s) => show(s, 'test', 'Test alert', 'Alerts can reach you.', SITE + '/')).then(() => answer(true), (e) => answer(String(e))); return true; }
});
