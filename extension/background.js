// Alerts. Checks the site at the speed you picked, for as long as the browser runs, and shows what is new.
// The same rules as Alerts.kt in the Android app. It also starts and stops the copying of the forum, see copy.js.
'use strict';
importScripts('data.js', 'themes.js', 'schedule.js', 'prefs.js');
const SITE = 'https://xmrbazaar.com';
const CHECK = 'check', LATER = 'later:', FORUM = 'forum';
const PER_PAGE = 20, MOST_TOPICS = 15; // forum posts on a page, and topics opened in one go

const pause = (ms) => new Promise((done) => setTimeout(done, ms));
const state = async (key, empty = null) => (await chrome.storage.local.get('state_' + key))['state_' + key] ?? empty;
const remember = (values) => Shell.save(Object.fromEntries(Object.entries(values).map(([k, v]) => ['state_' + k, v])));

// ---- when ------------------------------------------------------------------------------------------
/** Sets the clock for the next check. */
async function plan() {
  const s = await Shell.load(), now = Date.now(), speed = s.speedAt(now), last = Math.min(now, await state('run', 0));
  const times = [];
  if (speed) times.push(Math.max(now, last + speed * 60000));
  if (s.on('by_schedule')) { const change = Shell.schedule.nextChange(s.slots, now); if (change) times.push(change + 1000); }
  if (times.length) await chrome.alarms.create(CHECK, { when: Math.max(now + 1000, Math.min(...times)) });
  else await chrome.alarms.clear(CHECK);
}
/** The clock rang: a check is due, or other hours began. */
async function rang() {
  const s = await Shell.load(), now = Date.now(), speed = s.speedAt(now);
  if (speed && now - (await state('run', 0)) >= speed * 60000 - 20000) await check();
  await plan();
}

// ---- reading the site --------------------------------------------------------------------------------
/** @param signedIn false reads a public page as a stranger, without your session */
async function load(path, signedIn = true) {
  const r = await fetch(SITE + path, { credentials: signedIn ? 'include' : 'omit', cache: 'no-store', signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  if (new URL(r.url).origin !== SITE) throw new Error('sent to another site');
  return r.text();
}
const reader = async () => (await chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'] })).length > 0;
let opening = null;
/** Asks the unseen page that can read HTML. Opens it first, and once more should it close at that very moment. */
async function askReader(message) {
  for (let i = 0; ; i++) {
    if (!(await reader())) {
      opening ||= chrome.offscreen.createDocument({ url: 'parser.html', reasons: ['DOM_PARSER'], justification: 'Reads the pages of xmrbazaar.com for alerts and the forum search' }).finally(() => { opening = null; });
      await opening;
    }
    const answer = await chrome.runtime.sendMessage(message).catch(() => null);
    if (answer || i > 1) return answer;
    await pause(200);
  }
}
/** Once neither a check nor the copying of the forum needs it. */
async function closeReader() {
  if (!running && !(await state('copy'))?.busy && (await reader())) await chrome.offscreen.closeDocument().catch(() => {});
}
async function read(what, source) {
  const answer = await askReader({ read: what, source });
  if (!answer || answer.error) throw new Error(answer?.error || 'page not read');
  return answer.found;
}

// ---- one check -----------------------------------------------------------------------------------------
let running = null;
const check = () => (running ||= look().finally(() => { running = null; return closeReader(); }));

async function look() {
  const s = await Shell.load(), now = Date.now(), speed = s.speedAt(now) || Shell.schedule.FASTEST;
  await remember({ run: now });
  let result;
  try {
    const header = await read('header', await load('/about/')); // a small page, only its header matters
    const said = [header ? await account(s, header) : 'page layout not recognized, alerts need an update'];
    // A page that fails here must not hide what the others found.
    const count = async (work, text) => {
      try { const n = await work; if (n) said.push(`${n} ${text}`); } catch (e) { said.push(`could not look for ${text} (${e.message})`); }
    };
    await count(newListings(s, now, speed), 'new listings you watch for');
    await count(lowerPrices(s, now, speed, header?.username), 'cheaper on your wishlist');
    await count(forumPosts(s, now, speed, header), 'new forum posts by people you follow');
    result = said.join(', ');
  } catch (e) {
    result = `could not reach the site (${e.message})`;
  }
  const line = `${new Date(now).toLocaleTimeString([], { timeStyle: 'short' })}: ${result}`;
  await remember({ line });
  return line;
}

const section = (item) => new URL(item.link).pathname.split('/')[1];
const mentions = (item, names) => names.some((n) => new RegExp(`\\b${n}\\b`, 'i').test(item.text));

async function account(s, header) {
  if (!header.loggedIn) {
    if (!(await state('told'))) await show(s, 'login', "You're logged out", 'Alerts are paused until you log in again.', SITE + '/login/', false);
    await remember({ told: true });
    return 'logged out';
  }
  chrome.notifications.clear('login');
  const now = Date.now(), seen = await state('seen'), wasUnread = await state('unread', false), key = (i) => i.link + '|' + i.text;
  // The first check only learns what is already there, so old items don't all alert at once.
  const fresh = seen ? header.items.filter((i) => !seen.includes(key(i)) && !(section(i) === 'forum' && mentions(i, s.hidden))) : [];
  const tell = (i) => show(s, key(i), { order: 'Order update', forum: 'Forum' }[section(i)] || 'XmrBazaar', i.text, i.link);
  // The site never lists messages as notifications. All a page shows is that some are unread, so this alerts once, and again only after they were read.
  const message = () => show(s, 'messages', 'New message', 'You have unread messages.', SITE + '/messenger/');
  for (const item of fresh.slice(0, 8)) await tell(item);
  const newMessage = header.messages && !wasUnread;
  if (newMessage) await message();
  if (!header.messages) chrome.notifications.clear('messages');
  await remember({ told: null, seen: header.items.map(key), unread: header.messages });

  const orders = header.items.filter((i) => section(i) === 'order'), again = s.number('remind_every');
  if (newMessage || fresh.some((i) => section(i) === 'order')) await remember({ alert: now });
  else if (again && !Shell.schedule.isQuiet(s.quiet, now) && (header.messages || orders.length) && now - (await state('alert', 0)) >= again * 60000 - 15000) {
    if (header.messages) await message();
    for (const item of orders.slice(0, 3)) await tell(item);
    await remember({ alert: now });
    return 'reminded you of what is unread';
  }
  return fresh.length ? `${fresh.length} new` : newMessage ? 'new message' : 'nothing new';
}

/** Every word has to appear in the title or description. A word starting with - must not. */
function matches(listing, search) {
  const words = search.toLowerCase().split(/\s+/).filter((w) => w.replace(/^-+/, '')), text = `${listing.title} ${listing.text}`.toLowerCase();
  const wanted = words.filter((w) => !w.startsWith('-'));
  return wanted.length > 0 && wanted.every((w) => text.includes(w)) && !words.some((w) => w.startsWith('-') && text.includes(w.slice(1)));
}

async function newListings(s, now, speed) {
  if (!s.searches.length && !s.followed.length) { await remember({ listings: null, feed: null }); return 0; } // starts fresh next time
  if (!Shell.schedule.isDue(now, await state('feed', 0), s.number('listings_every'), speed)) return 0;
  const listings = await read('listings', await load('/rss', false));
  if (!listings.length) return 0;
  const seen = await state('listings');
  const found = seen ? listings.filter((l) => !seen.includes(l.id) && (!s.isHidden(l.seller) || s.keepsListings(l.seller)) && (s.isFollowed(l.seller) || s.searches.some((q) => matches(l, q))))
    .sort((a, b) => s.isFollowed(b.seller) - s.isFollowed(a.seller)) : [];
  for (const l of found.slice(0, 5)) {
    if (s.isFollowed(l.seller)) await show(s, 'listing:' + l.id, `${l.seller} posted a listing`, `${l.title}, ${l.price}`, l.link);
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
  if (!s.on('follow_forum') || !s.followed.length) { await remember({ forum: null, posts: null }); return 0; }
  if (!Shell.schedule.isDue(now, await state('posts', 0), s.number('forum_every'), speed)) return 0;
  await remember({ posts: now }); // first, so a page that fails is not loaded again at every check
  const forum = async (what, path) => { await pause(350); return read(what, await load('/forum/' + path, false)); };
  const current = await forum('sections', '');
  if (!Object.keys(current).length) return 0;
  const { sections, topics } = await state('forum', { sections: {}, topics: {} }); // topics: id -> [posts, number of the newest post read there]
  const newest = Math.max(0, ...Object.keys(topics).map(Number)); // topics with a higher number were started since
  const found = [];
  let left = MOST_TOPICS;
  for (const [name, stats] of Object.entries(current)) {
    if (sections[name] === stats) continue;
    let done = true;
    for (const topic of await forum('topics', name + '/')) {
      const known = topics[topic.id];
      if (!(name in sections)) { topics[topic.id] ||= [topic.posts, 0]; continue; } // seen for the first time: only learned
      if (known?.[0] === topic.posts) continue;
      if (left-- <= 0) { done = false; break; }
      // An old topic that was never listed before came back because of its last post.
      const before = known ? known[0] : topic.id > newest ? 0 : topic.posts - 1;
      let last = known?.[1] || 0;
      const from = Math.floor(Math.min(before, topic.posts - 1) / PER_PAGE) + 1, to = Math.max(1, Math.ceil(topic.posts / PER_PAGE));
      for (let number = from; number <= to; number++) {
        (await forum('posts', `topic/${topic.id}/page/${number}/`)).forEach((post, i) => {
          if (!post.id) return;
          const place = (number - 1) * PER_PAGE + i + 1;
          // Post numbers only go up. Places shift when someone deletes a post, so they are second best.
          if (known?.[1] ? post.id > known[1] : place > before) found.push({ topic, number, post, first: place === 1 });
          last = Math.max(last, post.id);
        });
      }
      topics[topic.id] = [topic.posts, last];
    }
    if (done) sections[name] = stats;
  }
  await remember({ forum: { sections, topics } });

  // The site itself already told you about replies to you.
  const told = (header?.items || []).filter((i) => section(i) === 'forum').map((i) => +(i.link.match(/\d+/g) || [0]).pop());
  const groups = new Map(); // one alert for each person and topic, however much they write
  found.filter((f) => s.isFollowed(f.post.author) && !told.includes(f.post.id)).forEach((f) => {
    const key = f.post.author + '|' + f.topic.id;
    groups.set(key, [...(groups.get(key) || []), f]);
  });
  for (const group of [...groups.values()].slice(0, 8)) {
    const { topic, number, post, first } = group[0];
    await show(s, 'post:' + post.id, `${post.author} ${first ? 'started a topic' : 'posted on the forum'}`,
      group.length === 1 ? `${topic.title}: ${post.text}` : `${group.length} new posts in ${topic.title}`, `${SITE}/forum/topic/${topic.id}/page/${number}/#post_${post.id}`);
  }
  return [...groups.values()].flat().length;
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
async function copied(news) {
  await remember({ copy: { ...(await state('copy', {})), ...news } });
  if (news.busy !== false) return;
  await planForum();
  await closeReader();
}
async function stopCopying() {
  const there = (await reader()) && (await chrome.runtime.sendMessage({ copy: 'stop' }).catch(() => false));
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
  await chrome.notifications.create(id, {
    type: 'basic', iconUrl: 'icons/128.png', title, message, silent: id !== 'test' && Shell.schedule.isQuiet(s.quiet, Date.now()),
    ...(later ? { buttons: [{ title: 'Remind me in an hour' }] } : {}),
  });
}
/** Whether a chat, or something the site listed as unread, still is as of the last check. Listings never change that way. */
async function stillUnread(id) {
  if (id === 'messages') return state('unread', false);
  return id.startsWith('https://') ? (await state('seen', [])).includes(id) : true;
}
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
  if (name === FORUM) return copyForum();
  const id = name.slice(LATER.length), alert = (await state('alerts', {}))[id];
  if (alert && (await stillUnread(id))) await show(await Shell.load(), id, alert.title, alert.message, alert.link);
});

// ---- the rest ----------------------------------------------------------------------------------------------
const openSettings = (page) => openPage('settings.html', page);
async function openPage(file, page) {
  const home = chrome.runtime.getURL(file), url = home + (page ? '#' + page : '');
  const open = (await chrome.runtime.getContexts({ contextTypes: ['TAB'] })).find((c) => c.documentUrl.startsWith(home));
  if (!open) return chrome.tabs.create({ url });
  await chrome.tabs.update(open.tabId, { active: true, url });
  await chrome.windows.update(open.windowId, { focused: true });
}
/** Reconnecting works with the site's own functions, so that one file runs among the site's scripts. */
async function reconnecting() {
  const on = (await Shell.load()).on('reconnect'), [there] = await chrome.scripting.getRegisteredContentScripts({ ids: ['reconnect'] });
  if (on && !there) await chrome.scripting.registerContentScripts([{ id: 'reconnect', matches: [SITE + '/*'], js: ['reconnect.js'], runAt: 'document_start', world: 'MAIN' }]);
  if (!on && there) await chrome.scripting.unregisterContentScripts({ ids: ['reconnect'] });
}

chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  await chrome.contextMenus.removeAll();
  chrome.contextMenus.create({ id: 'person', title: 'Follow, hide or write a note', contexts: ['link'], documentUrlPatterns: [SITE + '/*'], targetUrlPatterns: [SITE + '/user/*'] });
  await reconnecting();
  await plan();
  await planForum();
  await goOn();
  if (reason === 'install') await openSettings('');
});
chrome.runtime.onStartup.addListener(async () => { await plan(); await planForum(); await goOn(); });
chrome.action.onClicked.addListener(() => openSettings(''));
chrome.contextMenus.onClicked.addListener((info, tab) => {
  const name = (info.linkUrl.match(/\/user\/([A-Za-z0-9_]+)\/?$/) || [])[1];
  if (name && tab) chrome.tabs.sendMessage(tab.id, { person: name }).catch(() => {});
});
chrome.storage.onChanged.addListener(async (changes) => {
  if (['check_every', 'by_schedule', 'schedule'].some((k) => k in changes)) await plan();
  if ('reconnect' in changes) await reconnecting();
  if ('forum_daily' in changes) await planForum();
});
chrome.runtime.onMessage.addListener((message, sender, answer) => {
  if (message.awake) { chrome.alarms.get(CHECK).then((alarm) => alarm || plan()); goOn(); }
  if (message.forum) { ({ open: () => openPage('forum.html'), look: searching, copy: copyForum, stop: stopCopying })[message.forum]?.(); answer(true); }
  if (message.copied) { copied(message.copied).then(() => answer(true)); return true; }
  if ('open' in message) { openSettings(message.open); answer(true); }
  if (message.check) { check().then(async (line) => { await plan(); answer(line); }); return true; }
  if (message.test) { Shell.load().then((s) => show(s, 'test', 'Test alert', 'Alerts can reach you.', SITE + '/')).then(() => answer(true), (e) => answer(String(e))); return true; }
});
