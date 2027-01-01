// Whether the warning about look-alike names (names.js) still finds all of them, and no others. Needs Node and nothing else:
//
//   node tests/names.mjs
//
// names.js takes shortcuts, so that a page with hundreds of names doesn't wait for it. Here it runs on a made up page, and a slow and
// simple version of the same rules says what the answers have to be.
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { fileURLToPath } from 'url';

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '../app/src/main/assets/names.js');
const code = fs.readFileSync(FILE, 'utf8'), SHIPPED = code.match(/var SELLERS = \(([\s\S]*?)\)\.split/)[1].match(/[A-Za-z0-9_]+/g);

/** Opens a page with these names, each on a listing of its own, and says who got a warning: {name: the real one}. */
function page(names, { friends = [], badge = () => false, storage = {} } = {}) {
  const found = {}, ready = [];
  const row = (name) => ({
    matches: (css) => css.includes('.listings-product-user'), closest: () => ({}), append() {},
    querySelector(css) { return css.startsWith('a[') ? { pathname: `/user/${name}/`, after(mark) { found[name] = mark.said; } } : css.includes('badge_') && badge(name) ? {} : null; },
  });
  const rows = names.map(row);
  class Element { attachShadow() { const root = new ShadowRoot(); root.host = this; return root; } setAttribute() {} addEventListener() {} get style() { return {}; } }
  class ShadowRoot { set innerHTML(html) { this.host.said = html.match(/Not (\w+)/)[1]; } get innerHTML() { return ''; } }
  const world = {
    Element, ShadowRoot, prefs: { friends }, location: { pathname: '/search/' }, MutationObserver: class { observe() {} }, setTimeout: () => 0, CustomEvent: class {},
    localStorage: { getItem: (k) => storage[k] ?? null, setItem(k, v) { storage[k] = v; } },
    document: { addEventListener: (name, f) => { if (name === 'DOMContentLoaded') ready.push(f); }, dispatchEvent() {}, createElement: () => new Element(), getElementById: () => null, querySelector: () => null, querySelectorAll: (css) => (css.startsWith('.listings-product-user') ? rows : []) },
  };
  world.window = world.top = world;
  vm.runInNewContext(code, world);
  ready.forEach((f) => f());
  return found;
}

/** The rules the long way round. */
function plain(name, real) {
  const bones = (n) => n.replace(/rn/g, 'm').replace(/vv/g, 'w').replace(/_/g, '').replace(/[0134578]/g, (c) => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b' })[c]).replace(/[lj]/g, 'i').replace(/(.)\1+/g, '$1');
  function apart(a, b) {
    const d = [];
    for (let i = 0; i <= a.length; i++) for (let j = 0; j <= b.length; j++) {
      d[i] ||= [];
      if (!i || !j) { d[i][j] = i + j; continue; }
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    return d[a.length][b.length];
  }
  const a = name.toLowerCase(), b = real.toLowerCase(), x = a.replace(/_/g, ''), y = b.replace(/_/g, ''), most = y.length > 11 ? 2 : y.length > 5 ? 1 : 0;
  if (y.length > 3 && bones(a) === bones(b)) return true;
  if (y.length > 4 && (x.replace(/\d+$/, '').replace(/(official|real|support|admin|mod|mediator|escrow|help|xmr)+$/, '') === y || x.replace(/^(the|real|official|its|im)+/, '') === y)) return true;
  return most > 0 && Math.abs(x.length - y.length) <= most && apart(x, y) <= most;
}

let bad = 0;
function ok(name, good, more = '') { console.log(good ? 'ok  ' : 'FAIL', name, good ? '' : JSON.stringify(more).slice(0, 400)); if (!good) bad++; }

const some = page(['JAn0n', 'SouIReaver', 'SuolReaver', 'SoulReaver99', 'TheSoulReaver', 'SoulReaver_Support', 'UntraceabIe', 'SimplifedPrivcy', 'BestFr1end', 'SoulReaver', 'BestFriend', 'Stranger', 'dev1', 'Somebody_Else'], { friends: ['BestFriend'], badge: (n) => n === 'SoulReaver' });
ok('each way to look like someone', JSON.stringify(some) === JSON.stringify({ JAn0n: 'JAnon', SouIReaver: 'SoulReaver', SuolReaver: 'SoulReaver', SoulReaver99: 'SoulReaver', TheSoulReaver: 'SoulReaver', SoulReaver_Support: 'SoulReaver', UntraceabIe: 'untraceable', SimplifedPrivcy: 'SimplifiedPrivacy', BestFr1end: 'BestFriend' }), some);

// The same numbers in each run, so that a failure can be repeated.
let seed = 20270101;
const dice = (n) => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }, LETTERS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_';
const names = new Set();
while (names.size < 3000) {
  const n = SHIPPED[dice(SHIPPED.length)].split('');
  for (let times = dice(4); times >= 0; times--) {
    const at = dice(n.length + 1), letter = LETTERS[dice(LETTERS.length)], what = dice(4);
    if (what === 0) n.splice(at, 1); else if (what === 1) n.splice(at, 0, letter); else if (what === 2 && at < n.length) n[at] = letter; else if (at + 1 < n.length) [n[at], n[at + 1]] = [n[at + 1], n[at]];
  }
  const name = (dice(15) ? '' : 'the') + n.join('') + (dice(15) ? '' : ['official', '_support', '99', 'xmr'][dice(4)]);
  if (/^\w{1,40}$/.test(name) && !SHIPPED.some((s) => s.toLowerCase() === name.toLowerCase())) names.add(name);
}
const marked = page([...names]), wrong = [...names].filter((n) => (n in marked ? !plain(n, marked[n]) : SHIPPED.some((s) => plain(n, s))));
ok(`${names.size} made up names, ${Object.keys(marked).length} of them look like one on the list`, !wrong.length && Object.keys(marked).length > 500, wrong);

const storage = {}, learned = page(['FreshSeller', 'FreshSe11er', 'Cryptosteel', 'Other_One'], { badge: (n) => n === 'FreshSeller', storage }), known = JSON.parse(storage.__bazaarShellNames);
ok('a badge on the page teaches a name, and one without it is forgotten', learned.FreshSe11er === 'FreshSeller' && 'FreshSeller' in known.learned && known.gone.cryptosteel === 1, [learned, known]);

process.exit(bad ? 1 : 0);
