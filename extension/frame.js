// Only in Firefox, in the messenger that the alerts open unseen, see messenger.js. There every installation of the extension has
// another address, which listen.js among the site's own scripts can't know. This runs in the extension's own world, so it
// can: it answers nobody else. In a messenger that another page put in a frame, listen.js only ever talks to this.
(function () {
  'use strict';
  if (window.top === window || window.parent !== window.top) return;
  const HOME = new URL(chrome.runtime.getURL('')).origin, site = window.wrappedJSObject;
  document.addEventListener('bazaar-shell', (e) => { if (typeof e.detail === 'string' && e.detail.startsWith('answer:')) window.parent.postMessage(e.detail, HOME); });
  window.addEventListener('message', (e) => {
    if (e.source === window.parent && e.origin === HOME && e.data) site.__bazaarShellLook(e.data.id, e.data.texts === true, e.data.check === true, String(e.data.only || ''));
  });
  document.addEventListener('DOMContentLoaded', () => { if (typeof site.__bazaarShellLook === 'function') window.parent.postMessage('here', HOME); });
})();
