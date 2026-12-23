// Page side helpers for the app: the settings button in the header, saved replies, saving files, and
// chats that reconnect.
//
// Expects app, the channel to the app, and prefs = {replies, reconnect: booleans, on unless false}.
(function () {
  'use strict';
  if (window.top !== window || window.__bazaarShell) return;
  window.__bazaarShell = true;

  // ---- settings button in the site's header --------------------------------------------------
  // The pirate parrot from the logo, with a gear.
  var ICON = '<svg viewBox="-3 -1 105 106" fill="currentColor" fill-rule="evenodd" aria-hidden="true"><mask id="bazaar-shell-cut"><path fill="#fff" d="M-5-5h115v115h-115z"/><circle cx="76" cy="80" r="28" fill="#000"/></mask><path mask="url(#bazaar-shell-cut)" d="M0.9 20.4C1.0 19.9 1.5 18.7 1.5 18.7C1.5 18.7 3.9 18.0 4.8 17.4C5.8 16.9 6.6 16.0 7.3 15.3C8.0 14.5 8.0 14.5 9.0 13.1C10.0 11.6 12.0 8.2 13.2 6.6C14.4 5.0 15.3 4.2 16.2 3.4C17.0 2.6 17.5 2.4 18.2 2.0C18.9 1.6 19.5 1.2 20.3 0.9C21.1 0.7 22.1 0.4 23.0 0.3C23.9 0.1 24.6 0.0 25.5 0.0C26.4 -0.0 27.3 0.1 28.2 0.2C29.0 0.4 29.5 0.4 30.5 0.8C31.5 1.1 32.8 1.6 34.0 2.3C35.2 3.1 36.1 3.5 37.8 5.3C39.6 7.1 43.1 11.3 44.7 13.0C46.3 14.7 46.6 14.8 47.5 15.5C48.4 16.2 49.1 16.5 49.8 16.9C50.6 17.3 51.4 17.6 52.2 17.9C53.0 18.1 53.5 18.3 54.5 18.4C55.5 18.5 58.3 18.5 58.3 18.5C58.3 18.5 58.7 19.1 58.8 19.5C58.9 19.8 58.9 20.2 58.9 20.6C58.9 20.9 58.9 21.4 58.8 21.7C58.7 22.0 58.3 22.6 58.3 22.6C58.3 22.6 53.4 23.9 50.3 24.5C47.3 25.1 43.3 25.8 39.8 26.2C36.4 26.5 33.0 26.7 29.5 26.7C26.0 26.6 22.4 26.4 18.8 26.0C15.3 25.6 11.1 24.8 8.2 24.3C5.3 23.7 2.7 23.0 1.5 22.6C0.3 22.1 1.2 22.1 1.1 21.7C1.0 21.4 0.9 20.9 0.9 20.4ZM13.2 32.3C12.1 32.9 11.2 33.7 10.7 34.1C10.3 34.4 10.6 34.6 10.6 34.6C10.6 34.6 10.5 34.7 11.0 34.8C11.5 35.0 12.7 35.0 13.4 35.3C14.1 35.5 14.7 35.8 15.3 36.2C15.9 36.5 16.6 37.0 17.1 37.4C17.5 37.9 17.9 38.3 18.3 39.0C18.8 39.7 19.4 40.8 19.8 41.7C20.2 42.6 20.5 43.2 20.7 44.3C21.0 45.3 21.3 46.8 21.5 48.0C21.7 49.1 21.7 49.9 21.7 51.2C21.6 52.4 21.4 54.4 21.1 55.6C20.8 56.8 20.4 57.5 20.0 58.4C19.5 59.4 19.4 59.6 18.2 61.0C17.1 62.5 14.2 65.7 13.0 67.2C11.9 68.7 11.9 69.1 11.4 70.2C10.9 71.3 10.4 72.9 10.1 73.9C9.8 75.0 9.8 75.7 9.7 76.7C9.6 77.6 9.4 78.5 9.5 79.8C9.6 81.2 9.9 83.3 10.3 84.7C10.7 86.2 11.0 87.3 11.7 88.6C12.4 89.9 13.7 91.7 14.5 92.7C15.2 93.7 15.4 93.9 16.5 94.7C17.5 95.5 19.2 96.8 20.6 97.5C21.9 98.2 23.1 98.5 24.3 98.9C25.5 99.3 26.5 99.5 27.8 99.7C29.1 99.8 29.8 100.1 32.1 99.9C34.4 99.8 39.7 99.0 41.7 98.8C43.6 98.7 43.0 98.9 43.9 99.1C44.8 99.3 46.4 99.9 47.1 100.1C47.8 100.2 48.2 100.0 48.2 100.0C48.2 100.0 48.5 100.1 48.5 99.5C48.5 98.9 48.3 97.2 48.3 96.5C48.4 95.8 48.3 95.7 48.6 95.1C48.8 94.5 49.3 93.4 49.7 92.9C50.1 92.4 50.0 92.6 50.9 92.2C51.8 91.9 54.2 91.3 55.1 91.0C56.1 90.6 56.2 90.3 56.6 90.0C56.9 89.8 57.1 89.3 57.1 89.3C57.1 89.3 57.1 88.9 56.9 88.6C56.6 88.3 56.1 88.1 55.6 87.5C55.1 87.0 54.3 85.9 54.0 85.5C53.7 85.1 54.0 85.1 54.0 85.1C54.0 85.1 56.8 85.8 58.0 85.8C59.2 85.9 60.3 85.5 61.2 85.2C62.2 85.0 62.9 84.5 63.5 84.2C64.1 83.8 64.6 83.4 65.1 83.0C65.5 82.7 65.8 82.3 66.0 82.0C66.2 81.7 66.2 81.5 66.2 81.2C66.3 81.0 66.3 80.8 66.2 80.5C66.0 80.3 66.1 80.1 65.5 79.8C64.9 79.5 63.6 79.2 62.7 78.8C61.8 78.3 61.0 77.8 60.1 77.0C59.3 76.3 58.6 75.7 57.6 74.5C56.7 73.4 55.4 71.4 54.5 70.0C53.7 68.6 53.2 67.5 52.6 66.1C51.9 64.7 51.3 63.1 50.8 61.6C50.2 60.0 49.9 59.1 49.3 56.7C48.6 54.3 47.4 49.3 46.7 47.1C46.1 44.8 45.9 44.5 45.3 43.2C44.7 41.9 43.8 40.3 43.0 39.2C42.2 38.1 41.4 37.2 40.6 36.4C39.7 35.7 39.0 35.1 38.0 34.5C37.0 33.8 35.9 33.1 34.6 32.5C33.4 31.9 32.1 31.4 30.6 30.9C29.0 30.5 27.0 30.0 25.5 29.8C24.0 29.6 22.4 29.6 21.3 29.7C20.3 29.7 20.0 29.8 19.3 30.0C18.6 30.1 18.0 30.2 16.9 30.6C15.9 31.0 14.2 31.7 13.2 32.3ZM16.6 71.7C17.1 70.7 17.8 69.7 18.5 68.9C19.1 68.2 19.6 67.7 20.3 67.1C21.0 66.5 22.0 65.9 22.9 65.4C23.8 64.9 24.6 64.5 25.6 64.3C26.6 64.0 27.7 63.8 28.7 63.7C29.7 63.6 30.8 63.6 31.7 63.7C32.6 63.7 33.2 63.8 34.1 64.1C35.0 64.3 36.2 64.7 37.1 65.2C38.1 65.7 39.1 66.3 39.9 66.9C40.7 67.6 41.5 68.3 42.1 68.9C42.7 69.6 43.0 70.1 43.5 70.9C43.9 71.6 44.4 72.3 44.8 73.4C45.2 74.5 45.7 76.1 45.8 77.3C46.0 78.6 46.0 79.8 45.8 81.0C45.7 82.2 45.2 83.7 45.0 84.3C44.7 84.9 45.0 84.6 44.3 84.7C43.7 84.7 41.8 84.7 41.2 84.7C40.6 84.6 40.7 84.3 40.7 84.3C40.7 84.3 40.7 74.1 40.7 72.0C40.6 69.9 40.5 71.6 40.5 71.6C40.5 71.6 41.4 70.3 39.6 71.9C37.9 73.6 30.1 81.4 30.1 81.4C30.1 81.4 21.9 73.4 20.2 71.8C18.5 70.2 19.7 71.6 19.7 71.6C19.7 71.6 19.4 70.0 19.3 72.2C19.3 74.3 19.3 84.3 19.3 84.3C19.3 84.3 19.5 84.6 18.8 84.7C18.2 84.7 15.6 84.6 15.6 84.6C15.6 84.6 15.0 83.2 14.8 82.5C14.6 81.9 14.6 81.4 14.5 80.7C14.5 79.9 14.4 79.1 14.5 78.2C14.6 77.2 14.8 76.2 15.1 75.1C15.4 74.0 16.0 72.7 16.6 71.7ZM36.6 80.2C37.6 79.2 37.0 79.8 37.0 79.8C37.0 79.8 37.1 78.9 37.2 80.2C37.2 81.4 37.1 85.9 37.2 87.2C37.2 88.4 37.4 87.8 37.4 87.8C37.4 87.8 37.1 88.0 38.0 88.0C38.9 88.0 42.0 88.0 42.8 88.0C43.7 88.0 43.2 88.2 43.2 88.2C43.2 88.2 42.9 88.9 42.4 89.4C41.9 89.9 41.4 90.6 40.4 91.4C39.4 92.1 37.5 93.3 36.5 93.8C35.4 94.3 35.0 94.4 34.2 94.6C33.5 94.8 32.7 94.9 32.0 95.0C31.3 95.1 30.9 95.2 29.9 95.1C28.8 95.1 27.0 94.8 25.9 94.6C24.8 94.3 24.2 94.0 23.4 93.6C22.5 93.2 21.6 92.7 20.9 92.1C20.1 91.6 19.4 91.0 18.8 90.4C18.2 89.7 17.4 88.7 17.2 88.3C16.9 88.0 17.2 88.1 17.2 88.1C17.2 88.1 16.7 88.0 17.5 88.0C18.3 88.0 21.3 88.0 22.2 88.0C23.1 87.9 22.9 87.7 22.9 87.7L23.1 79.8C23.1 79.8 28.3 85.0 29.5 86.0C30.6 87.1 30.0 86.4 30.0 86.4C30.0 86.4 29.6 87.1 30.7 86.0C31.8 85.0 35.5 81.2 36.6 80.2ZM31.1 39.9C31.3 40.4 31.4 40.8 31.3 41.3C31.3 41.9 31.0 42.7 30.8 43.2C30.7 43.6 30.6 43.7 30.2 44.0C29.9 44.3 29.2 44.7 28.8 44.9C28.3 45.1 27.9 45.1 27.4 45.1C27.0 45.1 26.5 45.0 26.0 44.8C25.6 44.6 25.0 44.1 24.6 43.7C24.3 43.3 24.1 43.0 23.9 42.6C23.8 42.1 23.7 41.7 23.7 41.2C23.7 40.6 23.9 39.8 24.2 39.3C24.4 38.8 24.7 38.5 25.1 38.3C25.4 38.0 25.8 37.7 26.3 37.6C26.7 37.4 27.2 37.4 27.6 37.4C28.1 37.4 28.5 37.5 29.0 37.7C29.4 37.9 29.9 38.2 30.2 38.6C30.6 39.0 30.9 39.5 31.1 39.9ZM8.6 37.1C8.1 37.3 7.3 37.7 6.7 38.0C6.1 38.3 5.7 38.5 5.1 39.1C4.5 39.7 3.7 40.5 3.0 41.5C2.4 42.5 1.7 43.8 1.3 44.9C0.8 46.0 0.7 47.0 0.5 48.0C0.3 49.0 0.2 49.9 0.3 51.2C0.4 52.4 0.7 54.1 1.1 55.4C1.5 56.7 2.2 58.1 2.7 59.0C3.1 59.8 3.4 60.1 3.8 60.5C4.1 60.9 4.8 61.4 4.8 61.4C4.8 61.4 5.2 61.4 5.3 61.0C5.4 60.5 5.2 59.5 5.3 58.7C5.4 57.9 5.7 56.8 5.9 56.2C6.1 55.6 6.2 55.5 6.5 55.0C6.8 54.6 7.2 54.0 7.8 53.6C8.4 53.2 8.7 52.8 9.9 52.4C11.1 52.0 13.6 51.7 14.7 51.4C15.8 51.1 15.9 51.1 16.5 50.8C17.0 50.4 17.8 49.8 18.2 49.4C18.6 49.0 18.8 48.6 19.0 48.3C19.2 48.0 19.2 48.2 19.2 47.7C19.1 47.1 19.0 46.0 18.7 45.1C18.5 44.2 18.1 43.0 17.6 42.0C17.2 41.1 16.5 40.2 16.1 39.6C15.6 39.0 15.3 38.8 14.9 38.4C14.5 38.1 14.1 37.8 13.6 37.5C13.2 37.3 12.8 37.1 12.2 36.9C11.6 36.8 10.6 36.8 10.0 36.8C9.4 36.9 9.2 36.9 8.6 37.1ZM18.0 58.2C18.4 57.6 18.8 56.4 19.0 55.5C19.2 54.7 19.3 53.8 19.3 53.2C19.4 52.5 19.1 51.6 19.1 51.6C19.1 51.6 16.6 53.2 15.6 53.6C14.6 54.0 14.2 54.0 13.4 54.2C12.5 54.4 10.9 54.4 10.3 54.6C9.6 54.8 9.5 55.2 9.5 55.2C9.5 55.2 9.5 55.8 9.6 56.2C9.8 56.6 10.1 57.1 10.5 57.5C10.8 58.0 11.4 58.5 11.8 58.8C12.3 59.1 12.7 59.3 13.1 59.4C13.5 59.5 13.8 59.6 14.3 59.7C14.8 59.7 15.6 59.6 16.1 59.6C16.5 59.5 16.7 59.4 17.0 59.2C17.3 58.9 17.7 58.8 18.0 58.2Z"/><path d="M71.8 63.0L72.6 57.3L79.4 57.3L80.2 63.0L85.1 65.1L89.7 61.5L94.5 66.3L90.9 70.9L93.0 75.8L98.7 76.6L98.7 83.4L93.0 84.2L90.9 89.1L94.5 93.7L89.7 98.5L85.1 94.9L80.2 97.0L79.4 102.7L72.6 102.7L71.8 97.0L66.9 94.9L62.3 98.5L57.5 93.7L61.1 89.1L59.0 84.2L53.3 83.4L53.3 76.6L59.0 75.8L61.1 70.9L57.5 66.3L62.3 61.5L66.9 65.1ZM68.2 80.0a7.8 7.8 0 1 0 15.6 0a7.8 7.8 0 1 0 -15.6 0Z"/></svg>';

  function addButton() {
    if (document.getElementById('bazaar-shell-button')) return;
    var link = document.createElement('a');
    link.id = 'bazaar-shell-button';
    link.href = 'bazaarshell://menu';
    link.setAttribute('aria-label', 'App settings');
    link.innerHTML = ICON;
    link.firstChild.style.cssText = 'width:26px;height:26px;display:block';
    // Message the app rather than navigate: the site closes its sockets on any navigation attempt.
    link.addEventListener('click', function (e) {
      if (!app) return;
      e.preventDefault();
      app.postMessage('menu');
    });
    var row = document.querySelector('.header .header-nav-links');
    if (row && row.offsetParent !== null) {
      var item = document.createElement('li');
      item.className = 'header-nav-link';
      item.style.cssText = 'margin:0 2px 0 -3px';
      link.style.cssText = 'display:block;color:inherit;padding:4px;margin:-6px 0';
      item.appendChild(link);
      row.appendChild(item);
      // One line on any screen: what does not fit grows into the gap beside the logo.
      row.style.cssText += ';display:flex;justify-content:flex-end;align-items:center;column-gap:2px';
    } else {
      // No header on this page: float it instead of losing the settings.
      link.style.cssText = 'position:fixed;right:10px;top:10px;z-index:9999;padding:8px;border-radius:50%;' +
        'background:rgba(40,40,48,.85);color:#fff';
      document.body.appendChild(link);
    }
  }
  document.addEventListener('DOMContentLoaded', addButton);

  // ---- saved replies ---------------------------------------------------------------------------
  // The app shows the list and calls back with the one you picked. Sending stays up to you.
  function addReplies() {
    var form = document.getElementById('send_message_form'), box = document.getElementById('message_content');
    if (!form || !box || !app) return;
    var button = document.createElement('button');
    button.type = 'button';
    button.id = 'bazaar-shell-replies';
    button.textContent = 'Saved replies';
    button.style.cssText = 'display:block;margin:0 0 4px auto;padding:8px 10px;background:none;border:0;color:inherit;' +
      'font:inherit;font-size:14px;text-decoration:underline;width:auto;height:auto';
    button.addEventListener('click', function () { app.postMessage('replies'); });
    form.parentNode.insertBefore(button, form); // not inside, the site pins its send button to the form's top
  }
  window.__bazaarShellReply = function (text) {
    var box = document.getElementById('message_content');
    if (!box) return;
    box.setRangeText(text, box.selectionStart, box.selectionEnd, 'end');
    box.dispatchEvent(new Event('input', { bubbles: true }));
    box.focus();
  };
  if (prefs.replies !== false) document.addEventListener('DOMContentLoaded', addReplies);

  // ---- pull down to refresh ------------------------------------------------------------------
  // The app does the pulling. It only has to know whether this touch belongs to something that
  // scrolls by itself, like the trollbox or an open menu.
  var pulls = true;
  if (app) document.addEventListener('touchstart', function (e) {
    var free = e.touches.length === 1;
    for (var el = e.target; free && el && el !== document.body && el.nodeType === 1; el = el.parentElement) {
      if (el.matches('.trollbox:not(.trollbox-hide), .header, textarea, select')) free = false;
      else if (el.scrollTop > 0 && /auto|scroll/.test(getComputedStyle(el).overflowY)) free = false;
    }
    if (free !== pulls) app.postMessage('pull:' + ((pulls = free) ? 1 : 0));
  }, { passive: true, capture: true });
  // Whether a refresh would lose something you typed.
  window.__bazaarShellTyped = function () {
    return Array.prototype.some.call(document.querySelectorAll('.main textarea, .main input[type=text], #message_content'), function (f) {
      return f.offsetParent && f.value.trim() && f.value !== f.defaultValue && !f.closest('.search-page-search-form');
    });
  };

  // ---- saving files ----------------------------------------------------------------------------
  // The messenger hands its key backup to saveAs(), which a web view cannot save. The app can.
  function save(blob, name) {
    var reader = new FileReader();
    reader.onload = function () {
      app.postMessage('save:' + JSON.stringify({ name: String(name || 'download.txt'), data: String(reader.result).split(',')[1] || '' }));
    };
    reader.readAsDataURL(blob);
  }
  if (app) {
    Object.defineProperty(window, 'saveAs', { configurable: true, get: function () { return save; }, set: function () { /* the site's own version */ } });
  }

  // ---- chats that reconnect ------------------------------------------------------------------
  // The site closes the messenger and trollbox sockets when the page is hidden or idle and never
  // reopens them. Watch both, and quietly reconnect when you come back.
  if (prefs.reconnect === false) return;
  var Native = window.WebSocket;
  function track(path) { return { path: path, ws: null, dead: false, sent: 0, busy: false, tried: 0 }; }
  var chat = track('/ws/msg/'), troll = track('/ws/tb/');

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

  function hideConnectionErrors() {
    ['error_websocket_connect', 'error_could_not_fetch_convos', 'error_could_not_fetch_messages'].forEach(function (id) {
      try { show_error('hide', id); } catch (e) { /* only cosmetic */ }
    });
  }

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
