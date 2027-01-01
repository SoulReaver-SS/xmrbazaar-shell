// Tells the site what you have read. Its messenger only reports a chat that had something unread when you
// opened it. A message that arrives while you are looking at that chat is shown, but never reported, so the
// server goes on counting it as unread and the red dot stays. This reports it as well, with the same command
// the site sends when you open a chat.
//
// It works with the site's own functions, so in a browser it has to run among the page's own scripts.
//
// Expects prefs = {readNow: boolean, on unless false}.
(function () {
  'use strict';
  if (window.top !== window || window.__bazaarShellRead || prefs.readNow === false || location.pathname.indexOf('/messenger') !== 0) return;
  window.__bazaarShellRead = true;
  var told = {}; // for each chat, the time of the newest message the site knows you have read
  var busy = false, soon = 0;

  // The site's own globals, once its scripts have run.
  function messenger() { return typeof messenger_globals === 'undefined' || typeof message_store === 'undefined' ? null : messenger_globals; }

  // When they last wrote, as far as this page knows. 0 if they never did.
  function newest(chat) {
    return (message_store[chat].messages || []).reduce(function (top, m) { return m.sender === chat ? Math.max(top, parseInt(m.date, 10) || 0) : top; }, 0);
  }

  function look() {
    var me = messenger(), chat = me && String(me.active_convo || '');
    if (busy || !chat || document.hidden || !me.prepared_private_key || chat.indexOf('group') !== -1 || !message_store[chat]) return;
    var last = newest(chat);
    if (last <= (told[chat] || 0)) return;
    var messages = document.getElementById('messages_container');
    if (messages && messages.offsetParent) { report(me, chat, last); return; }
    // On a phone you went back to the list. The site still takes the chat for open and shows it as read there.
    if (told[chat] && !parseInt(message_store[chat].unread, 10)) {
      message_store[chat].unread = 1; // opening the chat reports it, and sets this back
      chatbox_display_convos_list();
    }
  }

  /** The server wants its commands signed with your key, which the site's function does. */
  async function report(me, chat, last) {
    busy = true;
    var ok = false;
    try {
      var packed = await pgp_prepare_server_message({ sender: me.user_guid, recipient: 'server', content: 'mark_as_read ' + chat }, { sender_prv: me.prepared_private_key });
      var answer = packed && await websocket_send_message(packed);
      ok = !!answer && answer.status !== 'error';
    } catch (e) { document.dispatchEvent(new CustomEvent('bazaarshell-problem', { detail: 'telling the site what you read|' + (e && e.message) })); }
    busy = false;
    if (!ok) return; // tried again when you come back or tap something
    told[chat] = last;
    document.dispatchEvent(new Event('bazaarshell-read')); // for the line on the screen, see tell.js
    later(); // something may have come in meanwhile
  }

  // A few things change at once when a message arrives or a chat opens.
  function later() { clearTimeout(soon); soon = setTimeout(look, 400); }
  document.addEventListener('DOMContentLoaded', function () {
    ['messages_container', 'messenger_main'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) new MutationObserver(later).observe(el, { childList: true, attributes: true, attributeFilter: ['class', 'style'] });
    });
  });
  document.addEventListener('visibilitychange', later);
  window.addEventListener('online', later);
  document.addEventListener('pointerdown', later, true);
})();
