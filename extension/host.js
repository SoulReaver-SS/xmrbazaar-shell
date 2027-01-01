// What the settings ask the browser for. The Android app has its own version of this file, app/src/main/assets/settings/host-app.js.
(function () {
  'use strict';
  const FIREFOX = Shell.firefox, SITE = { origins: ['https://xmrbazaar.com/*'] }, mine = chrome.runtime.getManifest().version, send = (message) => chrome.runtime.sendMessage(message);
  let page = null;
  /** A file for you to keep. */
  function download(text, name, type) {
    const link = Shell.el('a', { href: URL.createObjectURL(new Blob([text], { type })), download: name });
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  }
  const day = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-'); };
  /** Remembers it, so this page opens again afterwards. */
  async function restart() {
    await chrome.storage.local.set({ state_restarting: true });
    chrome.runtime.reload();
  }
  /** Loaded by hand, an extension has no way to replace its own files, but it can see that you did. */
  async function watchFiles() {
    const there = async () => { try { return (await (await fetch(chrome.runtime.getURL('manifest.json'), { cache: 'no-store' })).json()).version; } catch { return ''; } };
    if (location.hash !== '#about' || !page.settings().raw.state_version) return;
    const found = await there();
    if (!found || found === mine) return;
    await new Promise((done) => setTimeout(done, 4000)); // the other files may still be on their way
    if ((await there()) === found) await restart();
  }

  Shell.host = {
    version: mine, releases: 'https://github.com/SoulReaver-SS/xmrbazaar-shell/releases/latest', restart,
    /** Alerts need no question in a browser. */
    allow: async () => {},
    act: async () => {},
    native: async (on) => { await Shell.save({ native_push: on || null }); await send({ native: on }); page.again(); },
    push: async (what) => { page.toast('One moment...'); await send({ push: what }); page.again(); },
    check: async () => { page.toast('Looking...'); page.toast((await send({ check: true })) || 'Done'); },
    test: async () => { const said = await send({ test: true }); if (said !== true) page.toast('It did not work: ' + said); },
    forum: () => send({ forum: 'open' }),
    /** The saved trollbox chat, see chat.js. */
    async chat(what, more) {
      if (what === 'search') return Shell.chat.search(more, page.settings().hiddenIn('trollbox'));
      if (what === 'count') return Shell.chat.count();
      if (what === 'clear') return Shell.chat.clear(more === 'all');
      const text = await Shell.chat.export();
      if (text) download(text, `xmrbazaar-trollbox-${day()}.txt`, 'text/plain'); else page.toast('Nothing is saved yet');
    },
    /** What the forum search copied, as text. */
    async saveForum() {
      const [topics, pages] = await Promise.all([Shell.forum.topics(), Shell.forum.pages()]), posts = new Map();
      pages.sort((a, b) => a.number - b.number).forEach((one) => posts.set(one.topic, [...(posts.get(one.topic) || []), ...one.posts]));
      if (!posts.size) return page.toast('There is no copy yet. Open the forum search once.');
      const seen = new Set(), line = '='.repeat(72);
      download(topics.sort((a, b) => a.id - b.id).map((t) => `${line}\n${t.title}\nhttps://xmrbazaar.com/forum/topic/${t.id}/\n${line}\n\n` +
        (posts.get(t.id) || []).filter((p) => !seen.has(p.id) && seen.add(p.id)).map((p) => `#${String(p.id).replace('post_', '')} ${p.author}:\n${p.text}\n\n`).join('')).join(''), `xmrbazaar-forum-${day()}.txt`, 'text/plain');
    },
    open: (address) => chrome.tabs.create({ url: address }),
    copy: (text) => navigator.clipboard.writeText(text),
    backup: () => download(JSON.stringify(Shell.backup(page.settings()), null, 2), `xmrbazaar-shell-backup-${day()}.json`, 'application/json'),
    restore() {
      const input = Shell.el('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async () => {
        const file = input.files[0];
        input.remove();
        if (!file) return;
        try { const values = Shell.readBackup(await file.text()); page.restore(async () => { await Shell.save(values); page.toast('Restored'); }); } catch (e) { page.toast(e.message); }
      } });
      document.body.append(input);
      input.click();
    },
    accountOff: (on) => Shell.save({ account_off: on || null }),
    async keepLog(on) { if (!on) await Shell.log('log turned off'); await Shell.save({ keep_log: on || null }); await Shell.log('log turned on'); page.again(); },
    async log(what) {
      if (what === 'clear') { await Shell.save({ state_log: null }); return page.again(); }
      const text = await Shell.exportLog();
      if (what === 'copy') { await navigator.clipboard.writeText(text); page.toast('Copied'); } else download(text, `xmrbazaar-shell-log-${day()}.txt`, 'text/plain');
    },
    async update() { page.toast('Asking GitHub...'); page.toast(await send({ version: true })); },
    allowSite: () => chrome.permissions.request(SITE),
    /** The file itself goes into a database of its own, so the settings stay small. music.js plays it. */
    async saveMusic(id, file) {
      if (file.size > 60e6) throw new Error('too large');
      await Shell.music.put(id, file);
      await Shell.save({ ['music_' + id]: { name: file.name.replace(/\.\w+$/, '').slice(0, 60), at: Date.now() } });
    },
    async removeMusic(id) { await Shell.music.remove(id); await Shell.save({ ['music_' + id]: null }); },

    start(from) {
      page = from;
      const told = ['state_line', 'state_version', 'state_push', 'state_pushes', 'state_sections'];
      chrome.storage.onChanged.addListener((changes) => { if (Object.keys(changes).some((k) => !k.startsWith('state_') || told.includes(k))) page.again(); });
      if (!FIREFOX) { setInterval(watchFiles, 3000); return; }
      // In Firefox you can take the site away from an extension, on the add-ons page. Without it nothing works.
      const look = async () => page.blocked(!(await chrome.permissions.contains(SITE)));
      chrome.permissions.onAdded.addListener(look);
      chrome.permissions.onRemoved.addListener(look);
      look();
    },
  };
})();
