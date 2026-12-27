// Chats that reconnect. The site closes the messenger and trollbox sockets when the page is hidden or
// idle and never reopens them. This watches both, and quietly reconnects when you come back.
//
// It works with the site's own functions, so in a browser it has to run among the page's own scripts.
//
// Expects prefs = {reconnect: boolean, on unless false}.
(function () {
  'use strict';
  if (window.top !== window || window.__bazaarShellReconnect || prefs.reconnect === false) return;
  window.__bazaarShellReconnect = true;
  var Native = window.WebSocket;
  /**
   * What is known about one of the two connections: its socket, whether that was closed, when something was last sent, and
   * whether and when it was last tried again.
   */
  function track(path) { return { path: path, ws: null, dead: false, sent: 0, busy: false, tried: 0 }; }
  var chat = track('/ws/msg/'), troll = track('/ws/tb/');

  /** Stands in for the browser's WebSocket, to know the sockets the site opens. They work as before. */
  function Tracked(url, protocols) {
    var ws = protocols === undefined ? new Native(url) : new Native(url, protocols);
    [chat, troll].forEach(function (link) {
      if (String(url).indexOf(link.path) === -1) return;
      link.ws = ws;
      link.dead = false;
      ws.addEventListener('close', function () { if (link.ws === ws) link.dead = true; });
      var send = ws.send;
      ws.send = function (data) { link.sent = Date.now(); return send.call(ws, data); };
    });
    return ws;
  }
  Tracked.prototype = Native.prototype;
  ['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED'].forEach(function (k) { Tracked[k] = Native[k]; });
  window.WebSocket = Tracked;

  // The site pings every 50 seconds, and stops for good once a ping fails. Restart it if it stopped.
  function keepPinging(link, ping) {
    var ws = link.ws;
    setTimeout(function () {
      if (link.ws === ws && !link.dead && Date.now() - link.sent > 55000) ping();
    }, 60000);
  }

  /** Whether to connect again now. */
  function due(link) {
    if (!link.dead || link.busy || document.hidden || !navigator.onLine) return false;
    if (Date.now() - link.tried < 5000) return false; // never hammer a refusing server
    link.tried = Date.now();
    return true;
  }

  function visible(id) { var el = document.getElementById(id); return !!el && el.offsetParent !== null; }

  // The site's own globals, whichever way it declares them.
  function messenger() { return typeof messenger_globals === 'undefined' ? null : messenger_globals; }

  // Username of the chat on screen, or '' for the chat list, group chats and "Note to self".
  function openChat() {
    var state = messenger();
    if (!visible('messages_convo_username') || !state || !state.active_convo) return '';
    var name = document.getElementById('messages_convo_username').textContent.trim();
    return /^[A-Za-z0-9_]{3,20}$/.test(name) && String(state.active_convo).indexOf('group') === -1 ? name : '';
  }

  // Reconnects with the messenger's own functions: same page, same chat, and whatever you were typing stays.
  async function reviveChat() {
    if (!due(chat)) return;
    chat.busy = true;
    var done = false;
    try {
      var state = messenger();
      if (state && !state.my_public_key) {
        // Still on the recovery code screen. A reload would wipe a code you are pasting from another app.
        await websocket_connect();
        hideConnectionErrors();
        done = true;
      } else if (state && String(state.active_convo || '').indexOf('group') === -1) {
        done = await websocket_connect() && await action_fetch_convos();
        if (done && visible('messages_convo_username') && state.active_convo) {
          // Shows the chat again with everything that arrived in the meantime.
          await action_switch_convo(state.active_convo, state.active_type === 'username' &&
            !message_store[state.active_convo] ? 'username' : 'guid');
        }
        if (done) {
          keepPinging(chat, function () { action_send_ping(); });
          hideConnectionErrors();
        }
      }
    } catch (e) { done = false; } // the site changed: fall back to a reload
    chat.busy = false;
    if (!done && navigator.onLine && !document.hidden) reloadChat();
  }

  /** For the line on the screen, see tell.js. */
  function said() { document.dispatchEvent(new Event('bazaarshell-reconnected')); }

  /** The site's red lines about a lost connection, once they are no longer true. */
  function hideConnectionErrors() {
    ['error_websocket_connect', 'error_could_not_fetch_convos', 'error_could_not_fetch_messages'].forEach(function (id) {
      try { show_error('hide', id); } catch (e) { /* only cosmetic */ }
    });
    // This one stands under the box you write in. The site leaves it there until your next message.
    var line = document.querySelector('.msg-send-message-error');
    if (line && /^No connection/.test(line.textContent.trim())) line.textContent = '';
    said();
  }

  /** The same for the trollbox. */
  async function reviveTrollbox() {
    if (typeof trollbox_websocket_connect !== 'function' || !due(troll)) return;
    troll.busy = true;
    try {
      var seen = trollbox_globals.backscroll;
      if (await trollbox_websocket_connect()) {
        trollbox_clear_errors();
        trollbox_inactivity_timer_update(); // or its idle timer hangs up again at the next ping
        await trollbox_action_fetch_messages();
        trollbox_globals.backscroll = seen; // refetching the newest ones is not scrolling back
        keepPinging(troll, function () { trollbox_action_send_ping(); });
        said();
      }
    } catch (e) { /* the next tap tries again */ }
    troll.busy = false;
  }

  // Fallback: load the same chat again, carrying a half typed message over.
  var DRAFT = '__bazaarShellDraft', LAST = '__bazaarShellReload';
  function reloadChat() {
    var now = Date.now();
    if (now - (+sessionStorage.getItem(LAST) || 0) < 20000) return;
    sessionStorage.setItem(LAST, now);
    var name = openChat(), box = document.getElementById('message_content');
    if (name && box && box.value) sessionStorage.setItem(DRAFT, JSON.stringify({ chat: name, text: box.value }));
    // The site opens this chat by itself when it is in the address.
    if (name) location.replace('/messenger/' + name + '/');
    else location.reload();
  }

  /** After that reload. */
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

  function revive() { reviveChat(); reviveTrollbox(); }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) setTimeout(revive, 300); });
  window.addEventListener('online', function () { setTimeout(revive, 1000); });
  document.addEventListener('pointerdown', revive, true); // closed for being idle: next tap revives
  window.addEventListener('load', restoreDraft);
})();
