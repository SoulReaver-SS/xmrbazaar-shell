// Which scripts a page of the site gets, for each theme and each switch, and how big they are together. Needs Node and nothing else:
//
//   python3 extension/build.py
//   node tests/loading.mjs
//
// The extension's real background part runs here, and a stand-in plays the browser. So this shows what gets registered and when, not
// what a browser does with it. tests/brave/additions.py loading and jsfree look at that in Brave and Firefox.
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { fileURLToPath } from 'url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = { brave: path.join(ROOT, 'build/extension'), firefox: path.join(ROOT, 'build/firefox') };
const read = (file) => fs.readFileSync(file, 'utf8');

/** The most that may load on a page, in KB of 1024 bytes. What doesn't fit has to load only where it is needed, or this number goes up on purpose. */
const LIMIT = { usual: 320, all: 370, scene: 256 };

let good = 0, bad = 0;
function ok(name, fine, more) {
  if (fine) good++; else { bad++; console.log('FAIL', name, more === undefined ? '' : JSON.stringify(more).slice(0, 700)); }
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** What outlasts the browser, and what it has open. */
const computer = (stored = {}) => ({ stored, registered: new Map(), tabs: [], session: {}, injected: [], styles: [], site: null });

/** Starts the background part, as a browser does after every pause. */
async function start(on, { browser = 'brave', wait = true } = {}) {
  const dir = OUT[browser], event = () => { const all = []; return { all, addListener: (f) => all.includes(f) || all.push(f), removeListener: (f) => all.includes(f) && all.splice(all.indexOf(f), 1) }; };
  const copy = (x) => JSON.parse(JSON.stringify(x)), changed = event(), installed = event(), started = event(), message = event();
  const check = (script) => { const files = [...(script.js || []), ...(script.css || [])]; for (const f of files) if (!fs.existsSync(path.join(dir, f))) throw new Error('Could not load ' + f); if (!files.length) throw new Error('no files for ' + script.id); };
  const local = {
    get: async (k) => copy(k == null ? on.stored : Object.fromEntries([].concat(k).filter((x) => x in on.stored).map((x) => [x, on.stored[x]]))),
    set: async (o) => { Object.assign(on.stored, copy(o)); const c = Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { newValue: v }])); for (const f of changed.all) await f(c, 'local'); },
    remove: async (k) => { const keys = [].concat(k); keys.forEach((x) => delete on.stored[x]); for (const f of changed.all) await f(Object.fromEntries(keys.map((x) => [x, {}])), 'local'); },
  };
  const scripting = {
    getRegisteredContentScripts: async () => copy([...on.registered.values()]),
    registerContentScripts: async (all) => { for (const s of all) { if (on.registered.has(s.id)) throw new Error(`Duplicate script ID '${s.id}'`); check(s); } all.forEach((s) => on.registered.set(s.id, copy(s))); },
    unregisterContentScripts: async ({ ids }) => { for (const id of ids) if (!on.registered.delete(id)) throw new Error(`Nonexistent script ID '${id}'`); },
    updateContentScripts: async (all) => { for (const s of all) { if (!on.registered.has(s.id)) throw new Error(`Nonexistent script ID '${s.id}'`); check({ ...on.registered.get(s.id), ...s }); } all.forEach((s) => Object.assign(on.registered.get(s.id), copy(s))); },
    executeScript: async ({ target, files, func }) => {
      const tab = on.tabs.find((t) => t.id === target.tabId);
      if (!tab) throw new Error('No tab with id');
      if (func) return [{ result: tab.has === 'ours' || (tab.has === 'old' && browser === 'brave') }];
      files.forEach((f) => { if (!fs.existsSync(path.join(dir, f))) throw new Error('Could not load ' + f); });
      on.injected.push([tab.id, files]);
      return [{}];
    },
    insertCSS: async ({ target, css }) => { on.styles.push([target.tabId, css]); },
    removeCSS: async ({ target, css }) => { const at = on.styles.findIndex(([id, there]) => id === target.tabId && there === css); if (at >= 0) on.styles.splice(at, 1); },
  };
  // Everything else of the browser takes any call and answers with nothing.
  const any = (over = {}) => new Proxy(over, { get: (t, k) => (k in t ? t[k] : k === 'then' ? undefined : /^on[A-Z]/.test(String(k)) ? (t[k] = event()) : async () => undefined) });
  const chrome = {
    storage: { local, session: { get: async (k) => copy({ [k]: on.session[k] }), set: async (o) => Object.assign(on.session, o) }, onChanged: changed },
    scripting, runtime: any({ id: 'x', getURL: (x) => 'chrome-extension://x/' + x, getManifest: () => ({ version: '0.0.2' }), onInstalled: installed, onStartup: started, onMessage: message, getContexts: async () => [] }),
    tabs: any({ query: async () => on.tabs.map(({ id }) => ({ id, url: 'https://xmrbazaar.com/' })) }), alarms: any({ getAll: async () => [] }), notifications: any({ getAll: async () => ({}) }), contextMenus: any(), action: any(), windows: any(), offscreen: any(), permissions: any(), idle: any(),
  };
  const errors = [], world = { chrome, console: { ...console, error: (...x) => errors.push(x.join(' ')) }, URL, URLSearchParams, TextEncoder, TextDecoder, AbortSignal, AbortController, setTimeout: (f, t, ...x) => setTimeout(f, t, ...x).unref(), clearTimeout, setInterval: () => 0, clearInterval() {}, atob, btoa, structuredClone,
    fetch: async (url) => {
      const page = on.site?.[url.replace('https://xmrbazaar.com', '')];
      if (page === undefined) throw new TypeError('no network in this test');
      return { ok: true, status: 200, url, headers: { get: () => (url.includes('.css') ? 'text/css' : 'text/html') }, text: async () => page };
    }, WebSocket: class { close() {} send() {} }, crypto: globalThis.crypto, indexedDB: undefined, navigator: { onLine: true, userAgent: '' }, performance, addEventListener() {}, removeEventListener() {}, registration: {}, location: { origin: 'chrome-extension://x', href: 'chrome-extension://x/background.js', pathname: '/background.js' } };
  world.self = world; vm.createContext(world);
  const run = (f) => vm.runInContext(read(path.join(dir, f)), world, { filename: f });
  if (browser === 'brave') world.importScripts = (...files) => files.forEach(run);
  else { JSON.parse(read(path.join(dir, 'manifest.json'))).background.scripts.filter((f) => !/^(parser|store|copy|messenger|music|sound|background)\.js$/.test(f)).forEach(run); }
  run('background.js');
  // The colors are worked out in a page, which only a browser has. tests/brave/additions.py colors looks at the result.
  const paint = ({ colors: { theme, sheets } }) => ({ css: `${theme.id} on ${sheets.map((s) => s.text).join('+')}` });
  if (browser === 'brave') chrome.runtime.sendMessage = async (m) => (m.colors ? paint(m) : undefined); else { world.paint = paint; vm.runInContext('Shell.work={...Shell.work,colors:paint}', world); }
  const visit = async (id, url = 'https://xmrbazaar.com/') => { on.styles = on.styles.filter(([tab]) => tab !== id); for (const f of chrome.tabs.onUpdated.all) await f(id, { status: 'loading' }, { id, url }); };
  const js = (code) => vm.runInContext(code, world);
  const settled = async () => { for (let i = 0; i < 20; i++) { await new Promise((r) => setImmediate(r)); await js('registering'); } };
  if (wait) await settled();
  return { js, settled, errors, visit, listens: () => chrome.tabs.onUpdated.all.length > 0, install: async (reason, previousVersion) => { for (const f of installed.all) await f({ reason, previousVersion }); await settled(); }, startup: async () => { for (const f of started.all) await f(); await settled(); },
    ask: (m, tabId = 1) => new Promise((done) => { if (!message.all.some((f) => f(m, { tab: { id: tabId }, frameId: 0 }, done) === true)) done(undefined); }), save: async (o) => { await js(`Shell.save(${JSON.stringify(o)})`); await settled(); } };
}
/** What a page with this address gets: our own world, and the site's. */
function gets(on, address) {
  const fits = (pattern) => new RegExp('^' + pattern.replace(/[.?+^$()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$').test('https://xmrbazaar.com' + address);
  const all = [...on.registered.values()].filter((s) => s.matches.some(fits));
  return all.flatMap((s) => s.js || []);
}
const ours = (on, address) => gets(on, address).filter((f) => f.startsWith('page/')).map((f) => f.slice(5));
const size = (files, dir = OUT.brave) => files.reduce((sum, f) => sum + fs.statSync(path.join(dir, f)).size, 0) / 1024;

// ---- what each switch brings or takes away, written down here by hand ----------------------------------------------
const ALWAYS = ['words.js', 'shell.js', 'layout.js', 'browse.js', 'forum.js', 'people.js', 'trollbox.js'];
/** As it comes, without a theme's own colors. */
const USUAL = ['names.js', 'safety.js', 'drafts.js', 'listing.js', 'photos.js'];
/** Each of these alone brings the file when everything else is off. */
const BRINGS = {
  link_addresses: 'links.js', keep_log: 'problems.js', bb_buttons: 'write.js', report_cards: 'report.js', report_page: 'report.js', look_alikes: 'names.js', chat_warnings: 'safety.js', review_check: 'safety.js', scam_report: 'safety.js',
  hide_repeats: 'repeats.js', chat_plain: 'repeats.js', keep_drafts: 'drafts.js', keep_photos: 'listing.js', fit_photos: 'listing.js', access: 'access.js', reconnect: 'reconnect.js', read_now: 'read.js', map_fix: 'map.js',
};
const PAGES = ['/', '/forum/', '/forum', '/messenger/', '/messenger/Alice/', '/map/', '/listing/AAAA/', '/user/Alice/', '/new-listing/', '/order/AAAA/', '/about/'];
const WHERE = { 'write.js': /^\/forum/, 'access.js': /^\/messenger/, 'read.js': /^\/messenger/, 'map.js': /^\/map/ };
const clean = (files) => [...files].sort();

for (const browser of ['brave', 'firefox']) {
  const more = (address) => [...(address.startsWith('/messenger/') ? ['listen.js', ...(browser === 'firefox' ? ['frame.js'] : [])] : []), ...(address.startsWith('/about/') && browser === 'brave' ? ['signup.js'] : [])];
  const own = (on, address) => gets(on, address).filter((f) => !f.startsWith('page/') && ['listen.js', 'frame.js', 'signup.js', 'reconnect.js', 'read.js', 'quiet.js', 'map.js'].includes(f));
  const expected = (names, address) => clean([...ALWAYS, ...names, ...more(address)].filter((f) => !WHERE[f] || WHERE[f].test(address)));
  const real = (on, address) => clean([...ours(on, address), ...own(on, address)]);

  // a new installation
  const on = computer(), b = await start(on, { browser });
  await b.install('install');
  ok(`${browser}: every page is covered after installing`, PAGES.every((a) => gets(on, a).includes('page.js')), [...on.registered.keys()]);
  const comes = [...USUAL, 'reconnect.js', 'quiet.js', 'read.js', 'map.js', 'write.js', 'access.js'];
  for (const a of PAGES) ok(`${browser}: as it comes, ${a}`, same(real(on, a), expected(comes, a)), [real(on, a), expected(comes, a)]);
  const order = gets(on, '/'); ok(`${browser}: page.js runs last and parts.js before the files`, order.indexOf('page.js') > Math.max(...order.map((f, i) => (f.startsWith('page/') ? i : 0))) && order.indexOf('parts.js') < order.findIndex((f) => f.startsWith('page/')), order);
  ok(`${browser}: an unseen messenger is heard, and only there`, same([...on.registered.values()].filter((s) => s.allFrames).map((s) => s.id).sort(), browser === 'brave' ? ['listen', 'signup'] : ['frame', 'listen']), [...on.registered.keys()]);
  ok(`${browser}: among the site's own scripts are only those that need it`, same([...on.registered.values()].filter((s) => s.world === 'MAIN').map((s) => s.id).sort(), ['listen', 'map', 'quiet', 'read', 'reconnect']));

  // each switch by itself, with all the others off
  const names = [...read(path.join(ROOT, 'app/src/main/assets/settings/prefs.js')).match(/const FLAGS = [\s\S]*?const NUMBERS/)[0].matchAll(/'([a-z_]+)'/g)].map((m) => m[1]).filter((k, i, all) => all.indexOf(k) === i);
  const none = Object.fromEntries([...names, 'keep_log'].map((k) => [k, false]));
  await b.save({ ...none, no_photo: 'site', theme: 'site-dark' });
  for (const a of PAGES) ok(`${browser}: all off, ${a}`, same(real(on, a), expected([], a)), real(on, a));
  for (const key of [...names, 'keep_log'].filter((k) => k !== 'js_free' && k !== 'account_off')) {
    await b.save({ [key]: true });
    const brings = key.startsWith('tell_') ? 'tell.js' : BRINGS[key], a = brings === 'write.js' ? '/forum/' : brings === 'map.js' ? '/map/' : '/messenger/';
    ok(`${browser}: ${key} alone`, same(real(on, a), expected(brings ? [brings] : [], a)), [real(on, a), expected(brings ? [brings] : [], a)]);
    await b.save({ [key]: false });
  }
  await b.save({ quiet_socket: true, reconnect: true }); ok(`${browser}: quiet needs reconnecting`, real(on, '/').includes('quiet.js')); await b.save({ quiet_socket: false, reconnect: false });
  await b.save({ trollbox_words: 'spam' }); ok(`${browser}: words to hide in the trollbox`, real(on, '/').includes('repeats.js')); await b.save({ trollbox_words: null }); ok(`${browser}: and without them`, !real(on, '/').includes('repeats.js'));
  await b.save({ searches: 'laptop', words_trollbox: 'laptop', check_every: 15 }); ok(`${browser}: words to watch for there`, real(on, '/').includes('repeats.js')); await b.save({ check_every: 0 }); ok(`${browser}: not without alerts`, !real(on, '/').includes('repeats.js')); await b.save({ searches: null, words_trollbox: null });
  await b.save({ 'music_site-dark': { at: 1, data: '' } }); ok(`${browser}: your own music`, real(on, '/').includes('player.js')); await b.save({ 'music_site-dark': null }); ok(`${browser}: and without it`, !real(on, '/').includes('player.js'));
  await b.save({ no_photo: 'black' }); ok(`${browser}: drawings`, real(on, '/').includes('photos.js')); await b.save({ no_photo: 'site' });

  // each theme
  const themes = b.js('JSON.stringify(Shell.data.themes.map(t=>({id:t.id,group:t.group})))'), seasons = JSON.parse(b.js('JSON.stringify(Shell.data.seasons)')), fonts = JSON.parse(b.js('JSON.stringify(Shell.data.fonts)'));
  const scenes = new Set();
  for (const { id, group } of JSON.parse(themes)) {
    await b.save({ theme: id });
    const season = seasons.find((s) => id.startsWith(s)), art = season && fs.existsSync(path.join(ROOT, `app/src/main/assets/art-${season}.js`)) ? [`art-${season}.js`] : [], files = ours(on, '/');
    art.forEach((a) => scenes.add(a));
    ok(`${browser}: theme ${id}`, same(clean(files), expected([...(group !== 'ORIGINAL' ? ['theme.js'] : []), ...(fonts[id] ? ['font.js'] : []), ...(season ? ['season.js'] : []), ...art], '/')), files);
    if (art.length) ok(`${browser}: ${id}, its drawings come first`, files.indexOf(art[0]) < files.indexOf('season.js'), files);
  }
  ok(`${browser}: every drawing belongs to a theme`, scenes.size === fs.readdirSync(path.join(ROOT, 'app/src/main/assets')).filter((f) => f.startsWith('art-')).length, [...scenes]);
  await b.save({ theme: 'site-dark' });
  for (const [change, file] of [[{ snow: 'light' }, 'season.js'], [{ storm: 'rain' }, 'season.js'], [{ font: 'inter' }, 'font.js']]) {
    const [key] = Object.keys(change), values = b.js(`JSON.stringify(Shell.data.choices.find(c=>c.key==='${key}').options)`), value = JSON.parse(values).map(([v]) => v).filter((v) => !['off', 'site'].includes(v))[0];
    await b.save({ theme_changes: JSON.stringify({ 'site-dark': { [key]: value } }) }); ok(`${browser}: ${key} on the site's own theme`, same(ours(on, '/').filter((f) => !ALWAYS.includes(f)), [file]), ours(on, '/')); await b.save({ theme_changes: null });
  }
  ok(`${browser}: no errors on the way`, !b.errors.length && !/ERROR/.test(JSON.stringify(on.stored.state_log || '')), b.errors);

  // JavaScript-free mode
  for (const k of Object.keys(none)) none[k] = null;
  await b.save({ ...none, no_photo: null, js_free: true });
  ok(`${browser}: JavaScript-free mode leaves nothing registered`, on.registered.size === 0, [...on.registered.keys()]);
  on.tabs = [{ id: 1, has: '' }]; on.injected = [];
  ok(`${browser}: and hands nothing to a page that asks`, (await b.ask({ parts: ['browse.js'] })) === false && !on.injected.length);
  on.session = {}; const after = await start(on, { browser }); await after.startup(); await after.install('update', '0.0.1');
  ok(`${browser}: not after a restart or an update either`, on.registered.size === 0 && !on.injected.length, on.injected);
  await after.save({ theme: 'cats', hide_repeats: true }); ok(`${browser}: and not when another setting changes`, same([...on.registered.values()].map((s) => [s.js, s.css]), [[[], ['wait-dark.css']]]), [...on.registered.values()]);
  await after.save({ js_free: null, theme: null, hide_repeats: null }); ok(`${browser}: off again brings everything back`, PAGES.every((a) => same(real(on, a), expected(comes, a))), real(on, '/'));

  // the colors stay in that mode, as a stylesheet that the browser puts in
  {
    const c = computer({ theme: 'site-dark' }), x = await start(c, { browser }); await x.install('install'); c.tabs = [{ id: 1, has: 'ours' }];
    const css = (id) => c.styles.filter(([tab]) => tab === id).map(([, text]) => text);
    ok(`${browser}: without the mode no page wakes the background part`, !x.listens() && !c.stored.state_sheets && !c.stored.state_colors);
    c.site = { '/': '<link rel="icon" href="/x.png"><link href="/css/a.css?v=1" rel=stylesheet>', '/forum/': '<link rel="stylesheet" href="/css/a.css?v=1"><link rel="stylesheet" href="https://elsewhere.example/b.css">', '/css/a.css?v=1': 'A', '/css/messenger.css': 'M' };
    await x.save({ js_free: true, theme: 'matrix' }); await x.visit(1); await x.visit(2, 'https://elsewhere.example/');
    ok(`${browser}: a page gets its colors without a script`, same(css(1), ['matrix on A+M']) && same([...c.registered.values()].map((s) => [s.js, s.css]), [[[], ['wait-dark.css']]]), [c.styles, [...c.registered.values()]]);
    ok(`${browser}: and no other site does`, !css(2).length);
    await x.save({ theme: 'snow' }); ok(`${browser}: another theme changes the open page, and the old one goes`, same(css(1), ['snow on A+M']) && same(c.registered.get('wait')?.css, ['wait-light.css']), [c.styles, c.registered.get('wait')]);
    const again = await start(c, { browser }); c.site = null; await again.visit(3); ok(`${browser}: after a pause, and with the site's stylesheets kept`, again.listens() && same(css(3), ['snow on A+M']), c.styles);
    c.stored.state_sheets.at -= 25 * 3600000; c.site = { '/': '<link rel=stylesheet href=/css/new.css>', '/forum/': '', '/css/new.css': 'B', '/css/messenger.css': 'M' }; await again.visit(4); await again.settled(); await again.visit(5);
    ok(`${browser}: a day later the next page has the colors for the new stylesheets, and the open ones too`, same(css(5), ['snow on B+M']) && same(css(1), ['snow on B+M']), c.styles);
    c.stored.state_sheets.at -= 25 * 3600000; c.site = null; await again.visit(6); await again.settled(); ok(`${browser}: and the old ones do when the site can't be read`, same(css(6), ['snow on B+M']), c.styles);
    await again.save({ theme: 'site-dark' }); ok(`${browser}: a theme without colors leaves the site's`, !css(1).length && !c.registered.size, [c.styles, [...c.registered.keys()]]);
    await again.save({ theme: 'matrix' }); await again.save({ js_free: null }); ok(`${browser}: off again leaves nothing behind`, !again.listens() && !css(1).length && !c.stored.state_sheets && !c.stored.state_colors, [again.listens(), c.styles, Object.keys(c.stored)]);
    const none = computer({ theme: 'matrix', js_free: true }), y = await start(none, { browser }); none.site = null; await y.visit(1); ok(`${browser}: without the site's stylesheets a page stays as the site made it`, !none.styles.length, none.styles);
  }

  // Nobody may be left without the page code.
  const from = (stored, registered) => { const c = computer(stored); (registered || []).forEach((s) => c.registered.set(s.id, s)); return c; };
  // from a version that had its page code in the manifest: only these four were registered, and a browser may or may not forget them
  const old = (keep) => from({ theme: 'cats', hide_repeats: true, hidden: 'Bob' }, keep && ['reconnect', 'read', 'quiet', 'map'].map((id) => ({ id, js: [id + '.js'], matches: ['https://xmrbazaar.com/*'], world: 'MAIN' })));
  for (const keep of [true, false]) {
    const c = old(keep); c.tabs = [{ id: 1, has: 'old' }, { id: 2, has: '' }, { id: 3, has: 'ours' }];
    const up = await start(c, { browser, wait: false }); await up.install('update', '0.1.108');
    ok(`${browser}: update from today's version`, ['art-cats.js', 'season.js', 'repeats.js', 'browse.js'].every((f) => ours(c, '/').includes(f)) && gets(c, '/messenger/').includes('read.js'), ours(c, '/'));
    ok(`${browser}: settings stay`, c.stored.theme === 'cats' && c.stored.hidden === 'Bob' && c.stored.hide_repeats === true);
    const late = [...new Set(c.injected.map(([id]) => id))]; ok(`${browser}: a page that opened in between gets its code, one that has it doesn't`, late.includes(2) && !late.includes(3) && late.includes(1) === (browser === 'firefox'), late);
    ok(`${browser}: and it is the whole code`, c.injected.every(([, files]) => files.includes('page/browse.js') && files.at(-1) === 'page.js'));
  }
  { const c = from({ theme: 'site-dark' }); const up = await start(c, { browser }); ok(`${browser}: the browser forgot everything: back as soon as the background part starts`, gets(c, '/').includes('page.js')); ok(`${browser}: once in a session`, c.session.begun === true); void up; }
  { const c = computer(); await (await start(c, { browser })).install('install'); c.injected = []; c.tabs = [{ id: 1, has: '' }]; const before = JSON.stringify([...c.registered]); const awake = await start(c, { browser }); ok(`${browser}: waking up changes nothing`, JSON.stringify([...c.registered]) === before && !c.injected.length);
    await awake.save({ theme: 'cats' }); ok(`${browser}: a change right after waking up arrives`, ours(c, '/').includes('art-cats.js')); }
  { const c = computer(); const x = await start(c, { browser }); await x.install('install'); await Promise.all(['cats', 'matrix', 'site-dark', 'cats'].map((theme) => x.js(`Shell.save({theme:'${theme}'})`))); await x.ask({ scripts: true }); ok(`${browser}: many changes at once end with the last one`, ours(c, '/').includes('art-cats.js'), ours(c, '/')); }
  { const c = computer(); const x = await start(c, { browser }); await x.install('install'); c.stored.theme = 'cats'; c.tabs = [{ id: 1 }]; c.injected = []; const r = await x.ask({ parts: ['theme.js', 'art-cats.js', 'season.js'] }); await x.settled();
    ok(`${browser}: a page that was quicker than the registration gets what it misses`, r === true && same(c.injected, [[1, ['page/theme.js', 'page/art-cats.js', 'page/season.js']]]), c.injected); ok(`${browser}: and the next page has it`, ours(c, '/').includes('art-cats.js'));
    c.injected = []; await x.ask({ parts: ['../background.js', 'art-nothing.js', 'toString'] }); ok(`${browser}: only files for pages`, !c.injected.length, c.injected); }
}

// ---- the settings say what JavaScript-free mode does to each of them --------------------------------------------------------
{
  // Everything there is, in the app and in both browsers, with something in every list, so that no row is missing.
  const FULL = { js_free: true, keep_log: true, state_log: ['x'], followed: 'Ann', hidden: 'Bob', searches: 'x', trollbox_words: 'y', listing_words: 'z', check_every: 15, remind_every: 60, quiet_from: 0, quiet_to: 60, chat_plain: true, native_push: true, auto_reply: true, by_schedule: true, schedule: '[{"days":"EVERY","from":0,"to":60,"speed":15}]',
    replies: '["hi"]', notes: '{"ann":{"name":"Ann","text":"x","kind":"plain","changed":1}}', state_push: { who: 'x', at: 1 } };
  const any = () => new Proxy(() => 0, { get: (t, k) => (k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : any()), apply: () => any() });
  const list = async (kind, stored) => {
    const world = { chrome: { storage: { local: { get: async () => stored } } }, URL, location: { hash: '' }, document: { documentElement: {} } };
    vm.createContext(world); world.any = any();
    if (kind === 'app') vm.runInContext('globalThis.Shell={app:true}', world);
    const run = (f) => vm.runInContext(read(path.join(kind === 'firefox' ? OUT.firefox : OUT.brave, f)), world, { filename: f });
    ['data.js', 'themes.js', 'schedule.js', 'prefs.js', 'parts.js'].forEach(run);
    vm.runInContext('Shell.el=(what,a,...kids)=>({text:kids.flat(9).map(k=>typeof k==="string"?k:k?.text||"").join("")});Shell.icon=()=>0;', world); run('list.js');
    const pages = await vm.runInContext('Shell.load().then((s)=>Shell.list(s,any,any).pages.filter((p)=>p.groups).map((p)=>[p.id,p.groups().filter(Boolean)]))', world);
    const rows = pages.flatMap(([page, groups]) => groups.flatMap((g) => (g.items || []).filter(Boolean).flatMap((i) => (i.kind === 'set' && page !== 'alerts' ? [i, ...i.items] : [i])).map((i) => ({ page, name: i.key || i.title, title: i.title, rests: i.rests, unlisted: i.unlisted, body: i.body }))));
    return { rows, made: vm.runInContext(`Shell.load().then((s)=>{const seen=new Set(),on=s.on.bind(s);s.on=(k)=>(seen.add(k),on(k));Shell.made(s);return [...seen]})`, world) };
  };
  for (const kind of ['app', 'brave', 'firefox']) {
    const { rows, made } = await list(kind, FULL), by = Object.fromEntries(rows.map((r) => [r.name, r])), nobody = rows.filter((r) => r.rests === null && !r.unlisted).map((r) => `${r.page}: ${r.name}`);
    ok(`${kind}: every setting says whether JavaScript-free mode stops it`, rows.length > 90 && !nobody.length, nobody);
    // What a page is made from can only work with our code on it. So each of those stops, or says what is left of it.
    const page = (await made).filter((k) => !['js_free', 'keep_log'].includes(k) && by[k]), wrong = page.filter((k) => !by[k].rests);
    ok(`${kind}: and every setting for the pages does`, page.length > 45 && !wrong.length, wrong);
    const text = by.js_free.body().text; ok(`${kind}: and it is right about the colors`, text.includes('Your colors') === (kind !== 'app') && text.includes('Themes, colors') === (kind === 'app'));
    const MUST = { look_alikes: 'look-alike names', chat_warnings: 'warnings above chats', review_check: 'count of reviews', scam_report: 'scam report', hide_gone: 'old, dead', report_cards: 'report flags', keep_photos: 'your photos', new_sellers: 'new sellers', forum_icon: 'forum icon', forum_dots: 'red dots', forum_follow: 'Follow buttons', quiet_votes: 'voting in place', bb_buttons: 'BBCode', tall_box: 'bigger box', keep_drafts: 'drafts', link_mentions: '@names', post_links: 'post numbers', reconnect: 'Reconnecting', show_replies: 'saved replies', read_now: 'as read', access: 'screen readers', hide_repeats: 'repeats', trollbox_full: 'fullscreen', map_fix: 'repaired map', clear_button: 'Clear notifications', hide_stats: 'parts of the homepage', show_notes: 'Your notes', 'Auto reply': 'auto reply', pull_refresh: 'Pulling down', 'Full width': 'full width' };
    const unsaid = Object.entries(MUST).filter(([k, words]) => by[k]?.rests?.stops && !text.includes(words)).map(([k]) => k); ok(`${kind}: the text under the switch names what stops`, text.length > 800 && !unsaid.length, unsaid);
  }
}

// ---- how big -----------------------------------------------------------------------------------------------------------
{
  const on = computer(), b = await start(on); await b.install('install');
  const usual = size(gets(on, '/')); ok('the homepage as it comes', usual < LIMIT.usual, usual);
  let most = 0, which = '';
  for (const { id } of JSON.parse(b.js('JSON.stringify(Shell.data.themes)'))) { await b.save({ theme: id }); const kb = size(ours(on, '/').filter((f) => /^(season|art-)/.test(f)).map((f) => 'page/' + f)); if (kb > most) { most = kb; which = id; } }
  ok(`the biggest scene, ${which}`, most < LIMIT.scene, most);
  await b.save({ theme: 'site-dark', hide_repeats: true, report_cards: true, keep_log: true, tell_checks: true, theme_changes: JSON.stringify({ 'site-dark': { font: 'inter' } }) });
  const all = Math.max(...PAGES.map((a) => size(gets(on, a)))); ok('everything on, without a scene', all < LIMIT.all, all);
  console.log(`KB on the homepage as it comes: ${usual.toFixed(0)}, with everything on but no scene at most ${all.toFixed(0)}, the biggest scene (${which}) ${most.toFixed(0)}`);
}

// ---- the app has the same rules -----------------------------------------------------------------------------------------
{
  const source = read(path.join(ROOT, 'app/src/main/java/app/bazaarshell/MainActivity.kt')), wall = read(path.join(ROOT, 'app/src/main/java/app/bazaarshell/Wall.kt')), list = source.match(/return listOfNotNull\(([\s\S]*?)\n        \)/)[1];
  const app = [...list.matchAll(/^\s*"([\w-]+\.js)"(\.takeIf)?/gm)].map((m) => [m[1], !!m[2]]), parts = read(path.join(ROOT, 'extension/parts.js')), here = [...parts.matchAll(/^    '([\w-]+\.js)': \{(.*)\},$/gm)].map((m) => [m[1], /needs/.test(m[2])]);
  const among = ['map.js', 'reconnect.js', 'quiet.js', 'read.js'], alone = 'save.js'; // a browser saves files by itself
  ok('the app loads the same files, in the same order, and the same ones only when needed', same(app.filter(([f]) => !among.includes(f) && f !== alone), here), [app, here]);
  ok('and these four only when needed', among.every((f) => app.some(([name, when]) => name === f && when)));
  // With the wall, these run among the site's scripts, as in the extension, and everything else behind it.
  const stays = [...wall.match(/val AMONG = setOf\((.*?)\)/)[1].matchAll(/"([\w-]+\.js)"/g)].map((m) => m[1]);
  ok('the same four, the one that saves files and the one that reports errors stay out there', same(stays.slice().sort(), ['among.js', alone, ...among].sort()), stays);
  const site = source.match(/private fun siteScript\(\): String \{([\s\S]*?)\n    \}/)[1];
  ok('those get no line to the app, and only their own four switches', /\}\\n\}\)\(null, \$values, null\);/.test(site) && same([...site.matchAll(/\.put\("(\w+)"/g)].map((m) => m[1]), ['reconnect', 'quietSocket', 'readNow', 'map']), site);
  for (const f of stays) ok(`${f} asks for nothing else`, [...read(path.join(ROOT, 'app/src/main/assets', f)).replace(/^\s*\/\/.*$/gm, '').matchAll(/\bprefs\.(\w+)|\b(app|theme)\./g)].every((m) => ['reconnect', 'quietSocket', 'readNow', 'map'].includes(m[1])), f);
}
console.log(good, 'ok', bad, 'bad');
process.exit(bad ? 1 : 0);
