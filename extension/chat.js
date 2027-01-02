// What the extension remembers of the trollbox, in this browser only. The same as ChatStore.kt in the Android app. A database
// of the extension's own: the site can't read it, and removing the extension deletes it.
//
// prints: a number for each text that showed (see print in words.js), to find repeats. The number is the key, so a lookup takes
// the same few steps however many there are.
// said: the messages themselves, only if you turned that on. 200 numbers of messages share one entry, because a browser takes about as
// long to read a small entry as a large one, and a search for a rare word reads them all.
var Shell = globalThis.Shell || (globalThis.Shell = {});
(function () {
  'use strict';
  const DAY = 86400, now = () => Math.floor(Date.now() / 1000), rules = globalThis.__bazaarShellWords;
  let db = null;
  const open = () => new Promise((done, fail) => {
    const request = indexedDB.open('trollbox', 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('prints', { keyPath: 'print' }).createIndex('at', 'at'); // {print, id: of the copy that showed, at: when, in seconds}
      request.result.createObjectStore('said', { keyPath: 'block' }).createIndex('at', 'at'); // {block, at: of its oldest message, list: [{id, at: when it was sent, name, text}], the oldest first}
    };
    request.onsuccess = () => done(request.result);
    request.onerror = () => { db = null; fail(request.error); };
  });
  /** Runs work(...stores) in one go. What it keeps in the object it gets first is the answer. */
  async function use(names, mode, work) {
    const base = await (db ||= open());
    return new Promise((done, fail) => {
      const all = base.transaction(names, mode, { durability: 'relaxed' }), found = {};
      work(found, ...names.map((n) => all.objectStore(n)));
      all.oncomplete = () => done(found.is);
      all.onabort = () => fail(all.error);
    });
  }
  const BLOCK = 200, blockOf = (id) => Math.floor(id / BLOCK);
  /** Puts a list back, or takes its entry out when nothing is left. */
  const keep = (said, block, list) => (list.length ? said.put({ block, at: Math.min(...list.map((m) => m.at)), list: list.sort((a, b) => a.id - b.id) }) : said.delete(block));
  const all = (stores, read) => use(stores, 'readonly', (found, store) => { read(store).onsuccess = (e) => { found.is = e.target.result; }; });
  const since = (days) => (days ? now() - days * DAY : 0);

  Shell.chat = {
    /**
     * Which of these are repeats. The first copy that showed is remembered with its number, so it also shows after the page
     * loads again. Once its time is over the next one counts as the first.
     * @param shown [[number of the message, print]], the oldest first @param days how long a text counts, 0 for always
     */
    async repeats(shown, days) {
      const first = new Map(await use(['prints'], 'readonly', (found, prints) => {
        found.is = [];
        new Set(shown.map(([, print]) => print)).forEach((print) => { prints.get(print).onsuccess = (e) => { const one = e.target.result; if (one && one.at >= since(days)) found.is.push([print, one.id]); }; });
      })), added = [];
      const repeats = shown.filter(([id, print]) => {
        if (!first.has(print)) { first.set(print, id); added.push({ print, id, at: now() }); }
        return first.get(print) !== id;
      }).map(([id]) => id);
      if (added.length) await use(['prints'], 'readwrite', (_, prints) => added.forEach((one) => prints.put(one)));
      return repeats;
    },
    /** Whether you already saw this text, in another message. */
    isRepeat: (id, print, days) => use(['prints'], 'readonly', (found, prints) => { prints.get(print).onsuccess = (e) => { const one = e.target.result; found.is = !!one && one.at >= since(days) && one.id !== id; }; }),
    /** The ones that are not saved yet. */
    async missing(ids) {
      if (!ids.length) return ids;
      const there = new Set(await use(['said'], 'readonly', (found, said) => {
        found.is = [];
        new Set(ids.map(blockOf)).forEach((block) => { said.get(block).onsuccess = (e) => { if (e.target.result) found.is.push(...e.target.result.list.map((m) => m.id)); }; });
      }));
      return ids.filter((id) => !there.has(id));
    },
    /** @param messages [{id, at, name, text}] */
    save: (messages) => (messages.length ? use(['said'], 'readwrite', (_, said) => {
      const blocks = new Map();
      messages.forEach((one) => { const block = blockOf(one.id); if (!blocks.has(block)) blocks.set(block, new Map()); blocks.get(block).set(one.id, one); });
      blocks.forEach((fresh, block) => { said.get(block).onsuccess = (e) => keep(said, block, [...(e.target.result?.list || []).filter((m) => !fresh.has(m.id)), ...fresh.values()]); });
    }) : undefined),
    /** Takes out what is over. Once a day is enough, because what is over doesn't count anyway. */
    sweep: (days) => (days ? use(['prints', 'said'], 'readwrite', (_, prints, said) => {
      const over = IDBKeyRange.upperBound(since(days), true);
      prints.index('at').getAllKeys(over).onsuccess = (e) => e.target.result.forEach((key) => prints.delete(key));
      said.index('at').getAll(over).onsuccess = (e) => e.target.result.forEach(({ block, list }) => keep(said, block, list.filter((m) => m.at >= since(days))));
    }) : undefined),
    /** The newest messages with these words, in the text or the name. @param hidden people whose messages stay out */
    async search(typed, hidden, most = 200) {
      const found = [], not = hidden.map((n) => n.toLowerCase()), STEP = 20;
      const keys = await all(['said'], (said) => said.getAllKeys());
      for (let end = keys.length; end > 0 && found.length < most; end -= STEP) {
        const some = (await all(['said'], (said) => said.getAll(IDBKeyRange.bound(keys[Math.max(0, end - STEP)], keys[end - 1])))).flatMap((one) => one.list);
        for (let i = some.length - 1; i >= 0 && found.length < most; i--) {
          const one = some[i];
          if ((!typed.trim() || rules.fits(one.name + ' ' + one.text, typed)) && !not.includes(one.name.toLowerCase())) found.push(one);
        }
      }
      return found;
    },
    /** How many messages and how many prints there are. */
    count: async () => [(await all(['said'], (said) => said.getAll())).reduce((sum, one) => sum + one.list.length, 0), await all(['prints'], (prints) => prints.count())],
    /** @param all also what finds the repeats */
    clear: (all) => use(['said', 'prints'], 'readwrite', (_, said, prints) => { said.clear(); if (all) prints.clear(); }),
    /** One line for each message, the oldest first. */
    async export() {
      const said = (await all(['said'], (store) => store.getAll())).flatMap((one) => one.list), two = (n) => String(n).padStart(2, '0');
      return said.map(({ at, name, text }) => { const d = new Date(at * 1000); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())} ${name}: ${text.replace(/\s*\n\s*/g, ' ')}\n`; }).join('');
    },
  };
})();
