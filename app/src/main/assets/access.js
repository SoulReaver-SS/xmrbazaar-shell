// Names the messenger's buttons, chats and messages for screen readers such as TalkBack, and makes
// chats open from a keyboard. Nothing looks different.
//
// Expects prefs = {access: on unless false, screenReader: whether one is running}.
(function () {
  'use strict';
  if (window.top !== window || window.__bazaarShellAccess) return;
  window.__bazaarShellAccess = true;
  var screenReader = prefs.screenReader;
  if (prefs.access === false || !/^\/messenger(\/|$)/.test(location.pathname)) return;

  /** Only when it differs, because every change wakes the observers below again. */
  function set(el, name, value) { if (el && el.getAttribute(name) !== value) el.setAttribute(name, value); }
  function label(el, text) { set(el, 'aria-label', text); }
  function text(el) { return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; }
  function $(selector, from) { return (from || document).querySelector(selector); }

  /** The list of chats: who it is, and whether something is unread. */
  function nameChats() {
    document.querySelectorAll('#convos_container > .msg-convo').forEach(function (chat) {
      set(chat, 'role', 'button');
      set(chat, 'tabindex', '0');
      label(chat, 'Chat with ' + text($('.msg-convo-username', chat)) +
        (chat.classList.contains('msg-convo-unread') ? ', unread' : '') + ', ' + text($('.msg-convo-date', chat)));
    });
  }
  /** The messages of the open chat, and the field you write in. */
  function nameMessages() {
    var partner = text($('#messages_convo_username'));
    document.querySelectorAll('#messages_container > .msg-message').forEach(function (message) {
      var mine = message.classList.contains('msg-mine');
      set(message, 'role', 'group');
      label(message, (mine ? 'You' : text($('.msg-message-username', message)) || partner) + ', ' + text($('.msg-message-meta', message)));
      label($('.msg-message-delete', message), 'Delete this message');
    });
    label($('#message_content'), partner ? 'Message to ' + partner : 'Message');
  }

  /** Moves the screen reader to where something new opened. */
  function focusOn(el) {
    if (!screenReader || !el) return; // only a screen reader needs to be taken there
    set(el, 'tabindex', '-1');
    el.focus();
  }

  document.addEventListener('DOMContentLoaded', function () {
    label($('#search_username'), 'Username to message');
    label($('#search_username_submit'), 'Find user');
    label($('.msg-back-button'), 'Back to all chats');
    label($('#messages_convo_profile_link'), 'Open their profile');
    label($('#messages_convo_delete'), 'Delete this whole chat');
    label($('#send_message_submit'), 'Send message');
    set($('#send_message_error'), 'role', 'alert');
    set($('#convos_container'), 'role', 'group');
    label($('#convos_container'), 'Your chats');
    set($('#messages_container'), 'role', 'log');
    label($('#messages_container'), 'Messages');

    // The site redraws the whole chat list for every message, which throws the reader off its place.
    var chats = $('#convos_container'), messages = $('#messages_container'), title = $('#messages_convo_username'), at = null;
    if (chats) {
      chats.addEventListener('focusin', function (e) { var c = e.target.closest('.msg-convo'); at = c && c.id; });
      chats.addEventListener('focusout', function (e) {
        // A redraw also takes the focus away. Wait for it, so only you leaving the list counts.
        setTimeout(function () { if (e.target.isConnected && !chats.contains(document.activeElement)) at = null; });
      });
      chats.addEventListener('keydown', function (e) {
        if ((e.key !== 'Enter' && e.key !== ' ') || !e.target.classList.contains('msg-convo')) return;
        e.preventDefault();
        e.target.click();
      });
      new MutationObserver(function () {
        nameChats();
        var again = at && document.getElementById(at);
        if (again && document.activeElement !== again) again.focus();
      }).observe(chats, { childList: true });
    }
    if (messages) new MutationObserver(nameMessages).observe(messages, { childList: true });
    if (title) new MutationObserver(function () { nameMessages(); focusOn(title); }).observe(title, { childList: true, characterData: true, subtree: true });

    // Login, setup, backup and the messenger itself are parts of one page that swap places in silence.
    document.querySelectorAll('.msg-page').forEach(function (page) {
      var visible = !!page.offsetParent;
      new MutationObserver(function () {
        var now = !!page.offsetParent;
        if (now && !visible) focusOn($('h1,h2,h3', page) || page);
        visible = now;
      }).observe(page, { attributes: true, attributeFilter: ['style', 'class'] });
    });
    nameChats();
    nameMessages();
  });
})();
