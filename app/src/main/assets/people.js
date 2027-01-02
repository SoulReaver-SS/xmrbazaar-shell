// What the app knows about a person, right where you meet them: follow, hide and your private note
// on their profile and beside the seller of a listing, a small menu in chats, a bar when you are
// hiding them, and an icon next to every name you wrote a note about.
//
// The note's text must stay out of the site's reach. It arrives over the app's own channel, which the
// page never gets to see, and is drawn inside a closed shadow root. Everything used for that is
// picked up here, before any of the site's code runs and could swap it out.
//
// Expects app, the channel to the app, and prefs = {people: on unless false, notes: {name: kind}, paint: colors}.
(function () {
  'use strict';
  if (window.top !== window || !app) return;
  var NAME = /^[A-Za-z0-9_]{1,40}$/, paint = prefs.paint || {}, notes = prefs.notes || {};
  var attach = Element.prototype.attachShadow, parse = JSON.parse, query = DocumentFragment.prototype.querySelector;
  var property = Object.getOwnPropertyDescriptor, dataOf = property(MessageEvent.prototype, 'data').get;
  var write = Object.getOwnPropertyDescriptor(Node.prototype, 'textContent').set;
  var markup = Object.getOwnPropertyDescriptor(ShadowRoot.prototype, 'innerHTML').set;

  // Each kind has its own shape, so they can be told apart in a theme with a single color too.
  var SHAPES = {
    plain: '<path d="M4 3h16v13l-5 5H4z" fill="none" stroke-width="2.200" stroke-linejoin="round"/><path d="M8 8h8M8 12h6" stroke-width="2"/>',
    good: '<circle cx="12" cy="12" r="10" class="f"/><path d="M7 12.500 10.500 16 17 8.500" class="c" fill="none" stroke-width="2.600"/>',
    careful: '<path d="M12 2 23 21H1Z" class="f" stroke-linejoin="round"/><path d="M12 9v5.500M12 17.600v.4" class="c" stroke-width="2.600"/>',
    avoid: '<path d="M8 2h8l6 6v8l-6 6H8l-6-6V8Z" class="f"/><path d="M8.500 8.500l7 7M15.500 8.500l-7 7" class="c" stroke-width="2.600"/>',
    ai: '<path d="M12 7V3M1.500 12v4M22.500 12v4" stroke-width="2.200"/><circle cx="12" cy="2.500" r="1.200" class="f"/><rect x="4" y="7" width="16" height="14" rx="3" class="f"/><path d="M9 12v1.500M15 12v1.500M9.500 17.500h5" class="c" stroke-width="2.200"/>'
  };
  function icon(kind) {
    var tone = paint[kind] || paint.text || 'currentColor';
    return '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" style="stroke:' + tone + ';stroke-linecap:round"><style>.f{fill:' + tone + '}.c{stroke:' + (paint.surface || '#000') + '}</style>' + (SHAPES[kind] || SHAPES.plain) + '</svg>';
  }
  /** An element with a closed shadow root, so the site's code can't read what is in it, like a note. */
  function closed(tag, css, html) {
    var el = document.createElement(tag), root;
    el.style.cssText = css;
    root = attach.call(el, { mode: 'closed' });
    markup.call(root, html);
    return { el: el, root: root, get: function (s) { return query.call(root, s); } };
  }
  /**
   * Gives Follow and Hide the size, text and corners of the site's own buttons. Its rules don't reach into a closed root, so this reads them off
   * one that is never shown. Once more when all has loaded, because its styles may come after this.
   */
  var LIKE = { padding: 'paddingTop', size: 'fontSize', weight: 'fontWeight', line: 'lineHeight', corner: 'borderTopLeftRadius', edge: 'borderTopWidth' };
  function asOnTheSite(el) {
    var one = document.createElement('a'), look;
    one.className = 'button';
    one.style.display = 'none';
    (document.querySelector('.main') || document.body).append(one);
    look = getComputedStyle(one);
    // Without the site's styles a link has no padding, and then the values in STYLE stay.
    if (parseFloat(look.paddingTop) > 2) Object.keys(LIKE).forEach(function (key) { el.style.setProperty('--' + key, look[LIKE[key]]); });
    one.remove();
  }
  var STYLE = '<style>*{box-sizing:border-box}.row{display:flex;gap:8px;flex-wrap:wrap}button{font:600 14px/1.2 inherit;font-family:inherit;padding:11px 14px;border-radius:' + (paint.radius || 5) + 'px;' +
    'border:1px solid ' + paint.fill + ';background:none;color:' + paint.text + ';flex:1 1 auto;min-width:96px;cursor:var(--bz-hand,pointer)}.row button{padding:var(--padding,10px) 10px;font-size:var(--size,15px);font-weight:var(--weight,700);line-height:var(--line,1);border-width:var(--edge,1px);border-radius:var(--corner,' + (paint.radius || 5) + 'px)}button.on{background:' + paint.fill + ';color:' + paint.onFill + '}' +
    '.note{display:block;width:100%;margin-top:8px;text-align:left;border-color:' + paint.border + ';font-weight:400}.head{display:flex;align-items:center;gap:6px;font-weight:600;font-size:13px;color:' + paint.muted + '}' +
    '.head time{margin-left:auto;font-weight:400}.text{display:block;margin-top:5px;font-size:15px;line-height:1.4;white-space:pre-wrap;overflow-wrap:anywhere}.none{color:' + paint.muted + '}' +
    '.bar{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:8px 8px 8px 14px;border-radius:' + (paint.radius || 5) + 'px;background:' + paint.surface + ';border:1px solid ' + paint.border + ';color:' + paint.text + ';font-size:15px}.bar span{flex:1 1 290px}.bar button{flex:none}' +
    ':host{all:initial;display:block;font-family:inherit;text-align:left}</style>';

  var box = null, bar = null, who = '', small = false;
  function send(what) { return function () { app.postMessage(what + ':' + who); }; }
  /** Puts the note and the buttons for someone on the page. compact is for the seller of a listing, put says where it goes. */
  function place(name, compact, put) {
    who = name; small = compact;
    box = closed('div', 'display:block;margin:12px 0 4px;font-family:inherit', STYLE + '<div class="row"><button class="follow"></button><button class="hide"></button></div>' +
      '<button class="note"><span class="head"><span class="icon"></span>Your private note<time></time></span><span class="text"></span></button>');
    box.el.id = 'bazaar-shell-person';
    box.get('.follow').addEventListener('click', send('follow'));
    box.get('.hide').addEventListener('click', send('hide'));
    box.get('.note').addEventListener('click', send('edit'));
    put(box.el);
    asOnTheSite(box.el);
    if (document.readyState !== 'complete') window.addEventListener('load', function () { asOnTheSite(box.el); });
    app.postMessage('who:' + name);
  }
  /** Fills them in with what the app knows about this person. */
  function show(state) {
    if (box && state.name && state.name.toLowerCase() === who.toLowerCase()) {
      var follow = box.get('.follow'), hide = box.get('.hide'), note = box.get('.note');
      write.call(follow, state.followed ? 'Following' : 'Follow');
      follow.className = state.followed ? 'follow on' : 'follow';
      follow.setAttribute('aria-pressed', !!state.followed);
      write.call(hide, state.hidden ? 'Hidden, change' : 'Hide');
      hide.className = state.hidden ? 'hide on' : 'hide';
      note.hidden = state.notes === false;
      note.style.display = state.notes === false ? 'none' : '';
      markup.call(closedIcon(), state.note ? icon(state.kind) : '');
      write.call(box.get('time'), state.changed || '');
      write.call(box.get('.text'), state.note || 'Nothing yet, tap to add a note');
      box.get('.text').className = state.note ? 'text' : 'text none';
      warn(state.hidden && state.hiding);
    }
    if (state.marks) { notes = state.marks; mark(document, true); }
  }
  function closedIcon() { // a holder of its own, since only shadow roots take the captured setter
    var span = box.get('.icon');
    return span.held || (span.held = attach.call(span, { mode: 'closed' }));
  }
  function warn(text) { // "You're hiding them", so you never deal with someone you hid and forgot about
    if (bar) { bar.el.remove(); bar = null; }
    var main = document.querySelector('.main');
    if (!text || !main) return;
    bar = closed('div', 'display:block;margin:10px;font-family:inherit', STYLE + '<div class="bar" role="status"><span></span><button class="change">Change</button></div>');
    bar.el.id = 'bazaar-shell-hidden';
    write.call(bar.get('span'), text);
    bar.get('.change').addEventListener('click', send('hide'));
    main.insertBefore(bar.el, main.firstChild);
  }
  // Android passes a plain object with the data, not a real message event.
  if (app.addEventListener) app.addEventListener('message', function (e) {
    var state = null;
    try { var data = property(e, 'data'); state = parse(data ? data.value : dataOf.call(e)); } catch (x) { return; }
    if (state && typeof state === 'object') show(state);
  });

  // ---- icons beside names ------------------------------------------------------------------------
  var NAMES = '.listings-product-user a[href*="/user/"], .forum-post-username a[href*="/user/"], .forum-topic-publisher a[href*="/user/"], .comment-username a[href*="/user/"], ' +
    '.review-username a[href*="/user/"], .trollbox-message-username a[href*="/user/"], .view-listing-publisher-username a[href*="/user/"]';
  /** The small icons next to names you wrote a note about. again replaces the ones that are there, after a note changed. */
  function mark(root, again) {
    if (again) root.querySelectorAll('.bazaar-shell-noted').forEach(function (el) { el.remove(); });
    if (!Object.keys(notes).length) return;
    root.querySelectorAll(NAMES).forEach(function (a) {
      var name = (a.pathname.match(/^\/user\/([A-Za-z0-9_]+)\/?$/) || [])[1], kind = name && notes[name.toLowerCase()];
      if (!kind || a.nextElementSibling && a.nextElementSibling.classList.contains('bazaar-shell-noted')) return;
      var spot = closed('span', 'display:inline-block;vertical-align:middle;margin:0 2px 0 4px;padding:3px;line-height:0;cursor:var(--bz-hand,pointer)', icon(kind));
      spot.el.className = 'bazaar-shell-noted';
      spot.el.setAttribute('role', 'button');
      spot.el.setAttribute('aria-label', 'Your note on ' + name);
      spot.el.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); app.postMessage('note:' + name); });
      a.after(spot.el);
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    mark(document);
    var troll = document.querySelector('.trollbox-messages');
    if (troll) new MutationObserver(function () { mark(troll); }).observe(troll, { childList: true, subtree: true });
    if (prefs.people === false) return;
    var own = document.querySelector('.header-my-account a[href*="/user/"]');
    own = own ? own.pathname.toLowerCase().replace(/\/$/, '') : '';

    var profile = (location.pathname.match(/^\/user\/([A-Za-z0-9_]+)\/?$/) || [])[1];
    var actions = document.querySelector('.view-profile-actions') || document.querySelector('.view-profile-username');
    if (profile && actions && NAME.test(profile) && '/user/' + profile.toLowerCase() !== own) {
      place(profile, false, function (el) { actions.appendChild(el); });
    }
    var seller = document.querySelector('.view-listing-publisher-username a[href*="/user/"]'), card = document.querySelector('.view-listing-publisher');
    var name = seller && (seller.pathname.match(/^\/user\/([A-Za-z0-9_]+)\/?$/) || [])[1];
    if (name && card && '/user/' + name.toLowerCase() !== own) place(name, true, function (el) { card.after(el); });

    // In a chat, behind a small button beside the name, so it takes no room from the messages.
    var partner = document.getElementById('messages_convo_username'), link = document.getElementById('messages_convo_profile_link');
    if (partner && link) {
      var more = document.createElement('button');
      more.type = 'button';
      more.id = 'bazaar-shell-more';
      more.textContent = '\u22ef';
      more.setAttribute('aria-label', 'Follow, hide or write a note');
      more.style.cssText = 'display:inline-block;width:auto;height:auto;margin:0 0 0 8px;padding:2px 10px;background:none;border:1px solid;border-radius:5px;color:inherit;font:inherit;font-size:18px;line-height:1;vertical-align:middle';
      more.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        var chat = (link.pathname || '').match(/^\/user\/([A-Za-z0-9_]+)\/?$/);
        if (chat) app.postMessage('person:' + chat[1]);
      });
      var holder = partner.closest('a') || partner;
      holder.after(more);
      var fit = function () { more.style.display = /^\/user\/[A-Za-z0-9_]+\/?$/.test(link.pathname || '') ? 'inline-block' : 'none'; };
      new MutationObserver(fit).observe(link, { attributes: true, attributeFilter: ['href'] });
      fit();
    }
  });
})();
