// What the settings ask the Android app for, see SettingsActivity.kt. The extension has its own version of this file, extension/host.js.
// The storage has the same shape as a browser's, so prefs.js works with both. Only this page of the app's own can reach window.bazaarSettings.
(function () {
  'use strict';
  const app = window.bazaarSettings, act = async (what, more = '') => app.act(what, String(more));
  let page = null;
  const all = () => JSON.parse(app.load());
  const save = async (values) => { app.save(JSON.stringify(values)); page?.again(); };
  globalThis.chrome = {
    storage: { local: {
      get: async (keys) => { const now = all(); return keys === null || keys === undefined ? now : Object.fromEntries([keys].flat().filter((k) => k in now).map((k) => [k, now[k]])); },
      set: save, remove: (keys) => save(Object.fromEntries([keys].flat().map((k) => [k, null]))),
    } },
    runtime: { getManifest: () => ({ version: app.version() }), getURL: (path) => path },
  };
  Shell.host = {
    version: app.version(), releases: '', act,
    allow: () => act('allow'),
    /** The app draws the bars at the top and bottom of the phone. */
    colors(s) { const look = getComputedStyle(document.documentElement), color = (name) => look.getPropertyValue('--' + name).trim(); act('colors', JSON.stringify({ top: s.look === 'office' ? '#000080' : color(s.look === 'handheld' ? 'fill' : 'surface'), page: s.look === 'desktop' ? '#FFFFFF' : color('bg') })); },
    native: (on) => act('native', on), push: (what) => act('push', what), check: () => act('check'), test: () => act('test'), forum: () => act('forum'),
    /** The saved trollbox chat, see ChatStore.kt. */
    chat: async (what, more = '') => (what === 'export' ? act('save_chat') : JSON.parse(app.chat(what, String(more)))), saveForum: () => act('save_forum'), open: (address) => act('open', address), copy: (text) => act('copy', text),
    backup: () => act('backup'), restore: () => act('restore'), accountOff: (on) => save({ account_off: on || null }), keepLog: (on) => save({ keep_log: on || null }), log: (what) => act('log', what), update: () => act('update'),
    removeMusic: (id) => act('remove_music', id),
    start(from) { page = from; },
    /** These the app calls. */
    changed: () => page?.again(),
    said: (text) => page?.toast(text),
    restored(text) { try { const values = Shell.readBackup(text); page.restore(() => act('restored', JSON.stringify(values))); } catch (e) { page.toast(e.message); } },
    /** The phone's back button. True when there was something to close on this page. */
    back() {
      const box = [...document.querySelectorAll('dialog[open]')].pop(), find = document.getElementById('find');
      if (box) { box.close(); return true; }
      if (!find.value) return false;
      find.value = '';
      find.dispatchEvent(new Event('input'));
      return true;
    },
  };
})();
