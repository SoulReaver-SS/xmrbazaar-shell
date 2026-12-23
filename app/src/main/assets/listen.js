// Runs in the hidden page behind "Instant messages": the site's own messenger, sitting on the chat
// list with no chat open, so nothing is ever marked as read. Reports who wrote, never what, and sends
// your auto reply when the app asks for it.
(function () {
  'use strict';
  if (window.top !== window || window.__bazaarShellAlive) return;
  var app = window.bazaarShell; // the page's own code never gets to see it
  delete window.bazaarShell;

  // The site hangs up when its page is hidden. This page has no screen, so it never counts as hidden.
  Object.defineProperty(document, 'hidden', { get: function () { return false; } });
  Object.defineProperty(document, 'visibilityState', { get: function () { return 'visible'; } });
  window.addEventListener('visibilitychange', function (e) { e.stopImmediatePropagation(); }, true);

  var Native = window.WebSocket, socket = null, heard = 0;
  function Listening(url, protocols) {
    var ws = protocols === undefined ? new Native(url) : new Native(url, protocols);
    if (String(url).indexOf('/ws/msg/') !== -1) {
      socket = ws;
      heard = Date.now();
      ws.addEventListener('message', function (e) {
        heard = Date.now();
        var data;
        try { data = JSON.parse(e.data); } catch (err) { return; }
        // 999999 marks something pushed live; everything else answers a request of the page itself.
        var message = data && data.id == 999999 && data.sender !== 'server' && data.message;
        if (message && typeof message === 'object' && message.sender) setTimeout(report, 1500, message);
      });
    }
    return ws;
  }
  Listening.prototype = Native.prototype;
  ['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED'].forEach(function (k) { Listening[k] = Native[k]; });
  window.WebSocket = Listening;

  function report(message) {
    var me = typeof messenger_globals === 'undefined' ? null : messenger_globals.user_guid;
    if (message.sender === me) return; // sent from another device of yours
    var chat = typeof message_store === 'undefined' ? null : message_store[message.sender];
    var group = String(message.recipient || '').indexOf('group') !== -1;
    var name = !group && chat && /^[A-Za-z0-9_]{1,40}$/.test(chat.username) ? chat.username : '';
    app.postMessage('message:' + JSON.stringify({ name: name, chat: group || !name ? '' : message.sender }));
  }

  // Sends one message the way the site's own send button does, minus opening the chat, which would
  // mark it as read. Encrypted here for them and for you, so it shows in your chat like any other.
  window.__bazaarShellAutoReply = async function (chat, text) {
    var sent = false;
    try {
      var partner = message_store[chat], me = messenger_globals;
      if (partner && partner.prepared_public_key && me.prepared_private_key && me.prepared_public_key) {
        var packed = await pgp_prepare_private_message(
          { sender: me.user_guid, recipient: chat, content: sanitize_utf8(text) },
          { recipient_pubs: [partner.prepared_public_key, me.prepared_public_key], sender_prv: me.prepared_private_key }
        );
        var answer = packed && await websocket_send_message(packed);
        sent = !!answer && answer.status !== 'error';
      }
    } catch (e) { console.warn('Auto reply: ' + e.message); }
    app.postMessage((sent ? 'replied:' : 'notreplied:') + chat);
  };

  // Tells the site that you have seen a chat, as opening it would.
  window.__bazaarShellMarkRead = async function (chat) {
    var me = messenger_globals, before = me.active_convo;
    if (!message_store[chat] || before) return;
    try {
      me.active_convo = chat;
      if (await action_mark_as_read()) message_store[chat].unread = 0;
    } catch (e) { console.warn('Mark as read: ' + e.message); } finally { me.active_convo = before; }
  };

  // The site pings every 50 seconds and gets an answer, so five silent minutes means a dead line.
  window.__bazaarShellAlive = function () {
    return !!socket && socket.readyState === 1 && Date.now() - heard < 300000;
  };
})();
