// Page side helpers for the app: a button that opens the app menu, and messenger reconnect.
(function () {
  'use strict';
  if (window.top !== window || window.__bazaarShell) return;
  window.__bazaarShell = true;

  // ---- app menu button in the site's bottom bar --------------------------------------------
  var ICON = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" ' +
    'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-1 2-2 0-1.3-1-1.7-1-2.8 0-.9.7-1.7 1.8-1.7H17a4 4 0 0 0 4-4C21 6.3 17 3 12 3z"/>' +
    '<circle cx="7.5" cy="11.5" r=".6"/><circle cx="10.5" cy="7.5" r=".6"/><circle cx="15" cy="7.5" r=".6"/></svg>';

  function addButton() {
    if (document.getElementById('bazaar-shell-button')) return;
    var link = document.createElement('a');
    link.id = 'bazaar-shell-button';
    link.href = 'bazaarshell://menu';
    link.setAttribute('aria-label', 'App menu');
    link.innerHTML = ICON;
    // Message the app rather than navigate: the site closes its sockets on any navigation attempt.
    link.addEventListener('click', function (e) {
      if (!window.bazaarShell) return;
      e.preventDefault();
      window.bazaarShell.postMessage('menu');
    });
    var bar = document.querySelector('.secondary-header .header-nav-links');
    if (bar && bar.offsetParent !== null) {
      var item = document.createElement('li');
      item.className = 'header-nav-link';
      link.style.cssText = 'display:inline-block;color:inherit;line-height:0';
      item.appendChild(link);
      bar.appendChild(item);
      // The site sizes these for its own item count; share the row evenly instead.
      Array.prototype.forEach.call(bar.children, function (li) {
        li.style.setProperty('width', 'calc(' + 100 / bar.children.length + '% - 4px)', 'important');
      });
    } else {
      // No bottom bar on this page or layout: float it instead of losing the menu.
      link.style.cssText = 'position:fixed;left:10px;bottom:10px;z-index:9999;padding:9px;border-radius:50%;' +
        'line-height:0;background:rgba(40,40,48,.85);color:#fff';
      document.body.appendChild(link);
    }
  }
  document.addEventListener('DOMContentLoaded', addButton);

  // ---- messenger reconnect -------------------------------------------------------------------
  // The site closes the messenger socket when the page is hidden or idle and never reopens it.
  // Watch that socket, and when you come back to a dead one load the same chat again, with any draft.
  var Native = window.WebSocket, live = null, dead = false;
  function Tracked(url, protocols) {
    var ws = protocols === undefined ? new Native(url) : new Native(url, protocols);
    if (String(url).indexOf('/ws/msg/') !== -1) {
      live = ws;
      dead = false;
      ws.addEventListener('close', function () { if (live === ws) dead = true; });
    }
    return ws;
  }
  Tracked.prototype = Native.prototype;
  ['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED'].forEach(function (k) { Tracked[k] = Native[k]; });
  window.WebSocket = Tracked;

  var DRAFT = '__bazaarShellDraft', LAST = '__bazaarShellReload';

  // Username of the chat on screen, or '' for the chat list, group chats and "Note to self".
  function openChat() {
    var title = document.getElementById('messages_convo_username');
    var state = window.messenger_globals;
    if (!title || title.offsetParent === null || !state || !state.active_convo) return '';
    var name = title.textContent.trim();
    return /^[A-Za-z0-9_]{3,20}$/.test(name) && String(state.active_convo).indexOf('group') === -1 ? name : '';
  }

  function revive() {
    if (!dead || document.hidden || !navigator.onLine) return;
    var now = Date.now();
    if (now - (+sessionStorage.getItem(LAST) || 0) < 20000) return; // never loop on a refusing server
    sessionStorage.setItem(LAST, now);
    var chat = openChat(), box = document.getElementById('message_content');
    if (chat && box && box.value) sessionStorage.setItem(DRAFT, JSON.stringify({ chat: chat, text: box.value }));
    // The site opens this chat by itself when it is in the address.
    if (chat) location.replace('/messenger/' + chat + '/');
    else location.reload();
  }

  function restoreDraft() {
    var saved = null;
    try { saved = JSON.parse(sessionStorage.getItem(DRAFT)); } catch (e) { /* nothing usable */ }
    sessionStorage.removeItem(DRAFT);
    if (!saved) return;
    var tries = 0;
    (function attempt() { // chats open a moment after load, once the keys are ready
      var box = document.getElementById('message_content');
      // Only ever into the chat it was written for.
      if (box && !box.value && openChat() === saved.chat) {
        box.value = saved.text;
        box.dispatchEvent(new Event('input', { bubbles: true }));
      } else if (++tries < 240) setTimeout(attempt, 500);
    })();
  }

  document.addEventListener('visibilitychange', function () {
    // Short wait in case the site starts reconnecting by itself one day.
    if (!document.hidden) setTimeout(revive, 1500);
  });
  window.addEventListener('online', function () { setTimeout(revive, 1500); });
  document.addEventListener('pointerdown', revive, true); // closed for being idle: next tap revives
  window.addEventListener('load', restoreDraft);
})();
