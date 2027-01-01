// What the extension remembers of the trollbox, in this browser only. The same as ChatStore.kt in the Android app. A database
// of the extension's own: the site can't read it, and removing the extension deletes it.
//
// prints: a number for each text that showed (see print in words.js), to find repeats. The number is the key, so a lookup takes
// the same few steps however many there are.
// said: the messages themselves, only if you turned that on.
var Shell = globalThis.Shell || (globalThis.Shell = {});
(function () {
  'use strict';
  const DAY = 86400, now = () => Math.floor(Date.now() / 1000), rules = globalThis.__bazaarShellWords;
  let db = null;
  const open = () => new Promise((done, fail) => {
    const request = indexedDB.open('trollbox', 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('prints', { keyPath: 'print' }).createIndex('at', 'at'); // {print, id: of the copy that showed, at: when, in seconds}
      request.result.createObjectStore('said', { keyPath: 'id' }).createIndex('at', 'at'); // {id, at: when it was sent, name, text}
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
      const there = new Set(await use(['said'], 'readonly', (found, said) => { said.getAllKeys(IDBKeyRange.bound(Math.min(...ids), Math.max(...ids))).onsuccess = (e) => { found.is = e.target.result; }; }));
      return ids.filter((id) => !there.has(id));
    },
    /** @param messages [{id, at, name, text}] */
    save: (messages) => (messages.length ? use(['said'], 'readwrite', (_, said) => messages.forEach((one) => said.put(one))) : undefined),
    /** Takes out what is over. Once a day is enough, because what is over doesn't count anyway. */
    sweep: (days) => (days ? use(['prints', 'said'], 'readwrite', (_, ...stores) => stores.forEach((store) => {
      store.index('at').getAllKeys(IDBKeyRange.upperBound(since(days), true)).onsuccess = (e) => e.target.result.forEach((key) => store.delete(key));
    })) : undefined),
    /** The newest messages with these words, in the text or the name. @param hidden people whose messages stay out */
    async search(typed, hidden, most = 200) {
      const found = [], not = hidden.map((n) => n.toLowerCase()), STEP = 4000;
      const keys = await use(['said'], 'readonly', (all, said) => { said.getAllKeys().onsuccess = (e) => { all.is = e.target.result; }; });
      for (let end = keys.length; end > 0 && found.length < most; end -= STEP) {
        const some = await use(['said'], 'readonly', (all, said) => { said.getAll(IDBKeyRange.bound(keys[Math.max(0, end - STEP)], keys[end - 1])).onsuccess = (e) => { all.is = e.target.result; }; });
        for (let i = some.length - 1; i >= 0 && found.length < most; i--) {
          const one = some[i];
          if ((!typed.trim() || rules.fits(one.name + ' ' + one.text, typed)) && !not.includes(one.name.toLowerCase())) found.push(one);
        }
      }
      return found;
    },
    /** How many messages and how many prints there are. */
    count: () => use(['said', 'prints'], 'readonly', (found, said, prints) => { found.is = [0, 0]; [said, prints].forEach((store, i) => { store.count().onsuccess = (e) => { found.is[i] = e.target.result; }; }); }),
    /** @param all also what finds the repeats */
    clear: (all) => use(['said', 'prints'], 'readwrite', (_, said, prints) => { said.clear(); if (all) prints.clear(); }),
    /** One line for each message, the oldest first. */
    async export() {
      const all = await use(['said'], 'readonly', (found, said) => { said.getAll().onsuccess = (e) => { found.is = e.target.result; }; }), two = (n) => String(n).padStart(2, '0');
      return all.map(({ at, name, text }) => { const d = new Date(at * 1000); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())} ${name}: ${text.replace(/\s*\n\s*/g, ' ')}\n`; }).join('');
    },
  };
})();
