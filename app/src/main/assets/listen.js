// Runs in a page nobody sees: the site's own messenger, sitting on the chat list with no chat open, so
// nothing is marked as read by itself. It tells the app who wrote and what, decrypted right here with
// the key the site keeps on this phone, and sends your auto reply when the app asks for it.
(function () {
  'use strict';
  var app = window.bazaarShell; // the page's own code never gets to see it
  if (window.top !== window && !(app && app.framed) || window.__bazaarShellAlive) return; // the browser extension has it in a frame
  delete window.bazaarShell;

  // The site hangs up when its page is hidden. This page has no screen, so it never counts as hidden.
  Object.defineProperty(document, 'hidden', { get: function () { return false; } });
  Object.defineProperty(document, 'visibilityState', { get: function () { return 'visible'; } });
  window.addEventListener('visibilitychange', function (e) { e.stopImmediatePropagation(); }, true);

  var Native = window.WebSocket, socket = null, heard = 0;
  var asked = null, busy = 0; // for __bazaarShellPing: the one without an answer yet, and how many new messages are still on their way to the app
  /** Stands in for the browser's WebSocket, to hear when a message arrives. */
  function Listening(url, protocols) {
    var ws = protocols === undefined ? new Native(url) : new Native(url, protocols);
    if (String(url).indexOf('/ws/msg/') !== -1) {
      socket = ws;
      heard = Date.now();
      ws.addEventListener('message', function (e) {
        heard = Date.now();
        if (asked && asked.ws === ws) asked.answered = true;
        var data;
        try { data = JSON.parse(e.data); } catch (err) { return pong(); }
        // 999999 marks something pushed live; everything else answers a request of the page itself.
        var message = data && data.id == 999999 && data.sender !== 'server' && data.message;
        if (message && typeof message === 'object' && message.sender) {
          busy++;
          setTimeout(function () { report(message).catch(function () {}).then(function () { busy--; pong(); }); }, 1500);
        }
        pong();
      });
    }
    return ws;
  }
  /** Tells the app that the site answered its ping, but only after every message that came before, so the phone doesn't sleep on one. */
  function pong() {
    if (!asked || !asked.answered || busy) return;
    app.postMessage('pong:' + asked.number);
    asked = null;
  }
  Listening.prototype = Native.prototype;
  ['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED'].forEach(function (k) { Listening[k] = Native[k]; });
  window.WebSocket = Listening;

  var LONGEST = 600; // characters of one message, an alert has no room for more

  // Opens one encrypted message, on a copy, so the page itself does not notice. Empty when it cannot.
  async function open(message) {
    try {
      var clear = await pgp_decrypt_private_message(
        { id: message.id, sender: message.sender, recipient: message.recipient, content: message.content, date: message.date },
        { recipient_prv: messenger_globals.prepared_private_key }
      );
      return clear ? String(clear.content).trim().slice(0, LONGEST) : '';
    } catch (e) { return ''; }
  }

  /** Only a real username, since this ends up in an alert. */
  function nameOf(username) { return /^[A-Za-z0-9_]{1,40}$/.test(username) ? username : ''; }

  /** Hands a new message to the app. Groups, and people the site knows no name of, come without a text. */
  async function report(message) {
    var me = typeof messenger_globals === 'undefined' ? null : messenger_globals.user_guid;
    if (message.sender === me) return; // sent from another device of yours
    var chat = typeof message_store === 'undefined' ? null : message_store[message.sender];
    var group = String(message.recipient || '').indexOf('group') !== -1;
    var name = !group && chat ? nameOf(chat.username) : '';
    app.postMessage('message:' + JSON.stringify({ name: name, chat: group || !name ? '' : message.sender, text: name ? await open(message) : '' }));
  }

  function sleep(ms) { return new Promise(function (done) { setTimeout(done, ms); }); }

  // Waits until the page has your key and a connection. 'setup' when it asks for the recovery code instead.
  async function ready() {
    for (var i = 0; i < 100; i++) {
      var me = typeof messenger_globals === 'undefined' ? null : messenger_globals;
      if (me && me.prepared_private_key && socket && socket.readyState === 1) return 'yes';
      var asks = ['login', 'register', 'switch_login', 'switch_register'].some(function (id) {
        var page = document.getElementById(id);
        return page && page.style.display === 'block';
      });
      if (asks) return 'setup';
      await sleep(250);
    }
    return 'no';
  }

  // One signed question to the site's messenger server, as its own page asks it. Null when it fails.
  async function ask(command) {
    var me = messenger_globals;
    var packed = await pgp_prepare_server_message({ sender: me.user_guid, recipient: 'server', content: command }, { sender_prv: me.prepared_private_key });
    var answer = packed && await Promise.race([websocket_send_message(packed), sleep(15000)]);
    if (!answer || answer.status !== 'success') return null;
    var list = answer.message && answer.message.content;
    return Array.isArray(list) ? list : [];
  }

  /** The site writes this as a number, a text or true. */
  function unread(chat) { return chat.unread === true ? 1 : parseInt(chat.unread, 10) || 0; }

  // The last unread messages of one chat. Only opening a chat tells the site that you have read it, and
  // that is a separate command which is not sent here.
  async function read(chat, count) {
    var list = (await ask('fetch_messages ' + chat + ' 10 0') || []).filter(function (m) { return m && m.sender === chat; });
    list.sort(function (a, b) { return a.id - b.id; });
    var marked = list.filter(function (m) { return m.status === 'unread'; });
    var texts = [], news = (marked.length ? marked : list).slice(-Math.min(count, 5));
    for (var i = 0; i < news.length; i++) texts.push(await open(news[i]));
    return texts;
  }

  // Who wrote. With texts, also what, for the chats in only, by their numbers. The others stay unread and unopened, and who
  // you hide is not said here, where the site's code could listen: the app picks the chats after a first look. With check, whether
  // reading the text made the site count it as read. others counts what is unread in chats without a name, like groups.
  window.__bazaarShellLook = async function (id, texts, check, only) {
    var result = { id: id, state: 'no', chats: null, others: 0, marks: null };
    var wanted = String(only || '').split(',');
    try {
      result.state = await ready();
      var list = result.state === 'yes' ? await ask('fetch_convos_list') : null;
      if (list) {
        var all = list.filter(function (c) { return c && unread(c) > 0 && c.partner !== messenger_globals.user_guid; });
        var found = all.filter(function (c) { return nameOf(c.username); }).sort(function (a, b) { return b.last_updated - a.last_updated; });
        result.others = all.reduce(function (sum, c) { return nameOf(c.username) ? sum : sum + unread(c); }, 0);
        result.chats = found.map(function (c) {
          return { name: c.username, chat: c.partner, count: unread(c), at: parseInt(c.last_updated, 10) || 0, texts: [] };
        });
        var open = result.chats.filter(function (c) { return wanted.indexOf(String(c.chat)) !== -1; }).slice(0, 8);
        for (var i = 0; texts && i < open.length; i++) {
          open[i].texts = await read(open[i].chat, open[i].count);
          if (i > 0 || !check || !open[0].texts.length) continue;
          var after = await ask('fetch_convos_list');
          var same = after && after.filter(function (c) { return c.partner === open[0].chat; })[0];
          if (same) result.marks = unread(same) === 0;
          if (result.marks) texts = false; // leave the others alone
        }
      }
    } catch (e) { console.warn('Look: ' + e.message); }
    app.postMessage('answer:' + JSON.stringify(result));
  };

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

  // Tells the site that you have seen a chat, as opening it would, and looks whether that worked.
  window.__bazaarShellMarkRead = async function (id, chat) {
    var ok = false;
    try {
      if (await ready() === 'yes') {
        await ask('mark_as_read ' + chat);
        var list = await ask('fetch_convos_list');
        ok = !!list && !list.some(function (c) { return c.partner === chat && unread(c) > 0; });
        if (ok && message_store[chat]) message_store[chat].unread = 0;
      }
    } catch (e) { console.warn('Mark as read: ' + e.message); }
    app.postMessage('answer:' + JSON.stringify({ id: id, ok: ok }));
  };

  // The site pings every 50 seconds and gets an answer, so five silent minutes means a dead line.
  window.__bazaarShellAlive = function () {
    return !!socket && socket.readyState === 1 && Date.now() - heard < 300000;
  };

  // The site's own ping, sent right now instead of every 50 seconds, because that clock stands still while the phone sleeps. The server
  // answers everything, so whatever arrives after it is a sign of life. Nothing comes back when it can't be sent.
  window.__bazaarShellPing = async function (number) {
    try {
      var me = messenger_globals, ws = socket;
      if (!me.prepared_private_key) return; // the recovery code comes first
      var packed = await pgp_prepare_server_message({ sender: me.user_guid, recipient: 'server', content: 'ping' }, { sender_prv: me.prepared_private_key });
      if (!packed || ws !== socket || ws.readyState !== 1) return;
      asked = { number: number, ws: ws, answered: false };
      ws.send(JSON.stringify(packed));
    } catch (e) { console.warn('Ping: ' + e.message); }
  };

  app.postMessage('here'); // from now on the app can ask
})();
