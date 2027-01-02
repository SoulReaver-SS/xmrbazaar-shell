// Browsing helpers: hides people, stale listings and the banner, links @mentions, web addresses and post numbers, and lets you
// copy part of a note. All of that happens on this phone. Two things change something on the site, both by
// sending the site's own form: clearNotifications, and your votes and subscriptions when you press them.
//
// Expects app, the channel to the app, and prefs = {hidden: names by place, onlyHidden: whether what is unread is all from
// people whose messages you hide, gone, old, bare, flagged: booleans, true hides them, listingWords: lines of words, whose listings go, topOnly: true leaves only Top Sellers, newSellers,
// mentions, partialCopy, clearButton, forumSearch, readNow, quietVotes, postLinks, tallBox: booleans,
// on unless false, links: true links web addresses, which needs links.js}.
(function () {
  'use strict';
  if (window.top !== window || window.__bazaarShellHide) return;
  var NAME = /^[A-Za-z0-9_]{1,40}$/;
  var DAY = 86400000;

  /** A stylesheet of our own. Added this way, the site's rules against foreign styles don't apply, and nothing shows up in the page itself. */
  function sheet() {
    var s = new CSSStyleSheet();
    document.adoptedStyleSheets = document.adoptedStyleSheets.concat(s);
    return s;
  }
  /** One rule for each selector, because a browser that does not know one of them drops the whole rule. */
  function insert(s, selector) {
    try { s.insertRule(selector + '{display:none!important}', s.cssRules.length); } catch (e) { /* WebView too old for :has */ }
  }

  // ---- hidden people -------------------------------------------------------------------------
  (function () {
    // Everything the site shows about someone, with where that thing names its author, and the box that hides it.
    // Someone merely mentioned in a post does not get the post hidden.
    var PLACES = [
      ['.trollbox-message', '.trollbox-message-username', 'trollbox'],
      ['.listings-product', '.listings-product-user', 'listings'],
      ['.forum-topic', '.forum-topic-publisher', 'forum'],
      ['.forum-post', '.forum-post-username', 'forum'],
      ['.comment', '.comment-header', 'comments', true], // true: right under the box, because a comment can hold others
      ['.review', '.review-header', 'comments', true]
    ];
    // Whom you hide is nobody's business, and the site's code can read every rule and every change on its page. So no name is ever written
    // down there. What belongs to someone you hide gets a mark as it arrives, before it is drawn, and one rule hides what is marked. In the
    // app the site's code also shares the page's functions with ours and could swap them. So the names are only looked up, never handed on.
    var OFF = 'data-bazaar-shell-off', WHO = 'a[href*="/user/" i],.msg-convo[title]', CHAT = /^view ([a-z0-9_]{1,40})$/i;
    var lower = Function.prototype.call.bind(String.prototype.toLowerCase), empty = Object.create.bind(Object, null), gone = empty(), all = empty(), some = false, marked = 0, here = '';
    insert(sheet(), '[' + OFF + ']');
    /** Whether someone is hidden in a place. For the other files too. */
    prefs.isHidden = function (place, name) { return !!gone[place] && gone[place][lower(name)] === 1; };
    function mark(box) { if (box && !box.hasAttribute(OFF)) { box.setAttribute(OFF, ''); marked++; } }
    /** Hides what the person that this link leads to has written, if it is the link of an author. */
    function checkLink(el) {
      var href = el.getAttribute('href'), at = href ? lower(href).indexOf('/user/') : -1;
      if (at < 0) return;
      var end = href.indexOf('/', at + 6), name = end > 0 ? lower(href.slice(at + 6, end)) : '';
      if (all[name] !== 1) return;
      // Someone's own profile stays readable, in case you want to check on them, and nothing goes missing from an order.
      // The trollbox on those pages is not part of that.
      var stays = here.indexOf('/user/' + name + '/') === 0 || here.indexOf('/order') === 0;
      for (var i = 0; i < PLACES.length; i++) {
        var p = PLACES[i];
        if (!prefs.isHidden(p[2], name) || (stays && p[2] !== 'trollbox')) continue;
        for (var by = el.parentElement && el.parentElement.closest(p[1]); by; by = by.parentElement && by.parentElement.closest(p[1])) {
          var up = by.parentElement;
          mark(up && (p[3] ? up.matches(p[0]) && up : up.closest(p[0])));
        }
      }
    }
    /** The same for a conversation in the messenger, which names the person in its title. */
    function checkChat(el) {
      var chat = CHAT.exec(el.getAttribute('title') || '');
      if (chat && prefs.isHidden('messages', chat[1])) mark(el);
    }
    function check(el) { if (el.classList.contains('msg-convo')) checkChat(el); checkLink(el); }
    function look(root) {
      if (root.matches(WHO)) check(root);
      root.querySelectorAll(WHO).forEach(check);
    }
    /** For a box that now names someone else. */
    function again(box) { box.removeAttribute(OFF); marked--; look(box); }
    // While the page comes in, this looks once before each frame is drawn, and only goes on from the last link, because new ones come at
    // the end. Being told about everything that arrives would take longer than that. If a script put something in between, the last one
    // isn't where it was, and all are looked at.
    var links = document.getElementsByTagName('a'), chats = document.getElementsByClassName('msg-convo');
    function following(list, run) {
      var done = 0, last = null;
      return function () {
        if (done && list[done - 1] !== last) done = 0;
        for (; done < list.length; done++) { last = list[done]; run(last); }
      };
    }
    var nextLinks = null, nextChats = null, ready = document.readyState !== 'loading';
    function loading() {
      if (!some || ready) return;
      nextLinks(); nextChats();
      requestAnimationFrame(loading);
    }
    function watch() { watcher.observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['href', 'title'] }); }
    var watcher = new MutationObserver(function (changes) {
      var come = new Set(), other = new Set();
      changes.forEach(function (c) {
        if (marked && c.target.closest && (c.type === 'attributes' || c.removedNodes.length)) { var box = c.target.closest('[' + OFF + ']'); if (box) other.add(box); }
        if (c.type === 'attributes') come.add(c.target); else c.addedNodes.forEach(function (n) { if (n.nodeType === 1) come.add(n); });
      });
      other.forEach(again);
      come.forEach(function (n) { if (!come.has(n.parentNode)) look(n); }); // with its parent it was looked at already
    });
    // Takes the names for each place, like {trollbox: [...], forum: [...]}. Called by the app too, so a change shows at once. Nobody can
    // put another function in its place, which would be told the names. With null the list stays.
    function hide(hidden) {
      if (hidden) { gone = empty(); all = empty(); some = false; }
      for (var place in hidden) {
        gone[place] = empty();
        for (var i = 0; i < hidden[place].length; i++) { var name = lower(hidden[place][i]); gone[place][name] = all[name] = 1; some = true; }
      }
      here = location.pathname.toLowerCase();
      watcher.disconnect();
      if (marked && hidden) { document.querySelectorAll('[' + OFF + ']').forEach(function (box) { box.removeAttribute(OFF); }); marked = 0; }
      if (some) {
        nextLinks = following(links, checkLink); nextChats = following(chats, checkChat);
        if (!ready) loading(); else { nextLinks(); nextChats(); watch(); }
      }
      if (hidden) document.dispatchEvent(new Event('bazaarshell-people')); // for repeats.js, without saying who, because the site's code could listen
    }
    Object.defineProperty(window, '__bazaarShellHide', { value: hide });
    document.addEventListener('DOMContentLoaded', function () { ready = true; if (some) hide(null); }); // once more from the start, and from now on with the watcher
    hide(prefs.hidden || {});
    delete prefs.hidden;
  })();

  if (prefs.flagged) insert(sheet(), '.comment:has(> .comment-header img[src*="badge_warning"])');

  // ---- writing ---------------------------------------------------------------------------------
  // The site makes every box to write in 120 pixels high. This gives forum posts and listings more room, and all of them
  // grow with the text. You can still drag the corner of a box, because that sets a height of its own.
  if (prefs.tallBox !== false) {
    var room = sheet(), tall = /^\/(forum(\/|$)|new-listing|edit-listing)/.test(location.pathname);
    var BOX = 'html .main textarea.input:not(.input-textarea-single)';
    room.insertRule(BOX + '{height:auto;min-height:' + (tall ? 'min(45vh,420px)' : '120px') + ';max-height:80vh;field-sizing:content}');
    // Older browsers don't know field-sizing, so there the height is measured.
    if (!CSS.supports('field-sizing', 'content')) {
      var grow = function (box) { if (box.matches && box.matches(BOX)) { box.style.height = 'auto'; box.style.height = box.scrollHeight + 2 + 'px'; } };
      document.addEventListener('input', function (e) { grow(e.target); });
      document.addEventListener('DOMContentLoaded', function () { document.querySelectorAll(BOX).forEach(grow); });
    }
  }

  // Holding a username anywhere offers to hide or follow that person.
  document.addEventListener('contextmenu', function (e) {
    var link = e.target.closest && e.target.closest('a[href*="/user/"]');
    var name = link && (link.pathname.match(/^\/user\/([A-Za-z0-9_]+)\/?$/) || [])[1];
    if (!name || !app) return;
    e.preventDefault();
    app.postMessage('person:' + name);
  });

  // ---- copying part of a note ------------------------------------------------------------------
  // The site selects order notes as one block. Text with several words becomes normal text, while an
  // address, a code or an encrypted message still selects whole. Decided on touch, because notes can
  // be decrypted long after the page has loaded.
  if (prefs.partialCopy !== false) document.addEventListener('pointerdown', function (e) {
    for (var el = e.target; el && el !== document.body; el = el.parentElement) {
      if (getComputedStyle(el).userSelect !== 'all') continue;
      var text = el.textContent.trim();
      if (/\s/.test(text) && text.indexOf('-----BEGIN PGP') === -1) el.style.setProperty('user-select', 'text', 'important');
    }
  }, true);

  // ---- clearing notifications ------------------------------------------------------------------
  // Presses the site's own "mark as read" button on the notifications page, then checks that it
  // worked. Answers 'none', 'done', or 'open' when you have to do it yourself on that page.
  async function clearNotifications() {
    /** How many notifications a page says are unread. */
    function unread(doc) {
      var line = doc.querySelector('.header-notifications p');
      return +((line && line.textContent.match(/(\d+) unread/)) || [0, 0])[1];
    }
    /** The site's own list of notifications, which has the button that clears them. */
    async function load() {
      var r = await fetch('/notifications/', { cache: 'no-store' });
      if (!r.ok || r.url.indexOf('/notifications/') === -1) throw new Error('not available');
      return new DOMParser().parseFromString(await r.text(), 'text/html');
    }
    try {
      var doc = await load();
      if (!unread(doc)) return 'none';
      var form = doc.querySelector('.notifications-heading form');
      var button = form && form.querySelector('input[type=submit], button');
      // Never press a button that says something else, for example one that deletes.
      if (!button || !/\bread\b/i.test(button.value || button.textContent)) return 'open';
      var target = new URL(form.getAttribute('action') || '/notifications/', location.origin + '/notifications/');
      if (target.origin !== location.origin) return 'open';
      await fetch(target.href, { method: 'POST', body: new URLSearchParams(new FormData(form)) });
      return unread(await load()) ? 'open' : 'done';
    } catch (e) { return 'open'; }
  }
  var clearer = null;
  /** Only while there is something to clear. */
  function showClearer() {
    var line = document.querySelector('.header-notifications p'), some = !!line && /[1-9]\d* unread/.test(line.textContent);
    clearer.disabled = !some;
    clearer.textContent = some ? 'Clear all' : 'All read';
    clearer.style.opacity = some ? 1 : 0.55;
  }
  window.__bazaarShellClear = function () {
    if (clearer) { clearer.disabled = true; clearer.textContent = 'Clearing...'; }
    clearNotifications().then(function (result) {
      if (result !== 'open') {
        document.querySelectorAll('.header-notifications li').forEach(function (li) { li.remove(); });
        var line = document.querySelector('.header-notifications p');
        if (line) line.textContent = line.textContent.replace(/\d+ unread/, '0 unread');
        document.querySelectorAll('.header-nav-link-notifications .icon-unread').forEach(function (i) {
          i.classList.replace('icon-unread', 'icon-read');
        });
        document.querySelectorAll('.header-nav-link-notifications .unread-badge').forEach(function (i) { i.remove(); });
      }
      if (clearer) showClearer();
      app.postMessage('cleared:' + result);
    });
  };
  function addClearButton() { // beside the "3 unread" line, where you see it as soon as the list opens
    var line = document.querySelector('.header-notifications p');
    if (!app || !line || !document.querySelector('.header-nav-link-notifications')) return;
    var row = document.createElement('div');
    row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:10px';
    line.before(row);
    clearer = document.createElement('button');
    clearer.type = 'button';
    clearer.id = 'bazaar-shell-clear';
    clearer.style.cssText = 'flex:none;margin:6px 8px 6px 0;padding:9px 13px;background:none;border:1px solid;' +
      'border-radius:5px;color:inherit;font:inherit;font-size:14px;line-height:1.2;width:auto;height:auto;cursor:pointer';
    clearer.addEventListener('click', function () { window.__bazaarShellClear(); });
    row.append(line, clearer);
    showClearer();
  }

  // ---- the red dot on the messages icon --------------------------------------------------------
  // The site draws it while a page loads and never touches it again. In the messenger it follows the list of
  // chats from here on. Other open pages are told by the app.
  //
  // It also lights up for people whose messages you hide, because the site's header only knows that something is
  // unread. The app finds out who wrote, and when it is only them the dot goes. The site still counts it as unread.
  window.__bazaarShellDot = function (on) {
    var link = document.querySelector('.header-nav-link-messages a');
    if (!link) return;
    link.querySelectorAll('.icon-read, .icon-unread').forEach(function (icon) {
      icon.classList.toggle('icon-unread', on);
      icon.classList.toggle('icon-read', !on);
    });
    var badges = link.parentElement.querySelectorAll('.unread-badge');
    if (!on) badges.forEach(function (badge) { badge.remove(); });
    else if (!badges.length) link.append(Object.assign(document.createElement('span'), { className: 'unread-badge' }));
  };
  /** Reads the site's own list of chats, so it knows without asking the site. */
  function followChats() {
    var list = document.getElementById('convos_container'), last = null;
    if (!list && prefs.onlyHidden) window.__bazaarShellDot(false);
    // The app answers with the function above. The extension reads the header by itself.
    if (!list && app && document.querySelector('.header-nav-link-messages .icon-unread')) app.postMessage('dot');
    if (!list || !app) return;
    function look() {
      if (!list.querySelector('.msg-convo')) return; // still loading
      var unread = Array.prototype.slice.call(list.querySelectorAll('.msg-convo-unread'));
      // A chat the page itself put away still counts, one of someone you hide does not.
      var mine = unread.some(function (chat) { return getComputedStyle(chat).display !== 'none' || chat.style.display === 'none'; });
      if (prefs.readNow !== false || unread.length && !mine) window.__bazaarShellDot(mine);
      var now = mine ? 1 : unread.length ? 2 : 0; // 2: only from people you hide
      if (last !== now) app.postMessage('unread:' + (last = now));
    }
    new MutationObserver(look).observe(list, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    look();
  }

  // ---- voting and subscribing ------------------------------------------------------------------
  // These are plain forms, so the site loads the whole page again after each press and jumps to the post. Here the
  // same form goes out in the background, and the new numbers and buttons come out of the page the site answers with.
  var QUIET = /^[a-z_]*((up|down)vote|subscribe)[a-z_]*$/, SUBSCRIBE = /subscribe/;
  /** What a form does. The site names it in a hidden field. */
  function actionOf(form) { var a = form.querySelector('input[name=action]'); return a ? a.value : ''; }
  function subscribeForms(doc) { return Array.prototype.filter.call(doc.querySelectorAll('.main form'), function (f) { return SUBSCRIBE.test(actionOf(f)); }); }
  // Everything on this page that a vote or subscription can change, next to its new version. Without one it is null.
  function versions(doc) {
    var found = [], forms = subscribeForms(doc);
    document.querySelectorAll('.forum-post[id] .forum-post-rating').forEach(function (old) {
      var post = doc.getElementById(old.closest('.forum-post').id);
      found.push([old, post && post.querySelector('.forum-post-rating')]);
    });
    ['.view-listing-upvotes', '.view-listing-downvotes'].forEach(function (css) {
      if (document.querySelector(css)) found.push([document.querySelector(css), doc.querySelector(css)]);
    });
    subscribeForms(document).forEach(function (old, i) { found.push([old, forms[i] || null]); });
    return found;
  }
  function say(form, text) { // under the post, or beside a button that belongs to none
    document.querySelectorAll('.bazaar-shell-said').forEach(function (el) { el.remove(); });
    if (!text) return;
    var line = Object.assign(document.createElement('p'), { className: 'bazaar-shell-said', textContent: text });
    line.setAttribute('role', 'status');
    line.style.cssText = 'margin:6px 10px;font-size:14px';
    (form.closest('.forum-post') || form.parentElement).append(line);
  }
  /** Sends a form once. Whatever goes wrong, it is never sent a second time. */
  async function press(form) {
    var target = new URL(form.getAttribute('action') || location.href, location.href);
    if (target.origin !== location.origin) { form.submit(); return; }
    say(form, '');
    form.style.opacity = 0.4;
    form.inert = true;
    var answer, doc;
    try {
      answer = await fetch(target.href, { method: 'POST', body: new URLSearchParams(new FormData(form)) });
      doc = new DOMParser().parseFromString(await answer.text(), 'text/html');
    } catch (e) {
      form.style.opacity = '';
      form.inert = false;
      say(form, 'Could not reach the site. Refresh the page to see whether it went through.');
      return;
    }
    var found = versions(doc), mine = found.filter(function (v) { return v[0].contains(form); })[0];
    var refused = doc.querySelector('.main-error:not(.admin-warning)'), token = doc.querySelector('.main input[name=validation]');
    if (!answer.ok || !mine || !mine[1]) { // for example the login page, or a page that looks different than expected
      if (answer.redirected) location.href = answer.url; else location.reload();
      return;
    }
    if (refused) say(form, refused.textContent.replace(/\s+/g, ' ').trim().slice(0, 200));
    else if (window.__bazaarShellTell) window.__bazaarShellTell('votes', 'Sent without loading the page again.');
    found.forEach(function (v) { if (v[1]) v[0].replaceWith(document.importNode(v[1], true)); });
    // Every form carries the same code, and the answer may bring a new one. A reply you are writing needs it too.
    if (token) document.querySelectorAll('.main input[name=validation]').forEach(function (input) { input.value = token.value; });
  }
  if (prefs.quietVotes !== false) document.addEventListener('submit', function (e) {
    var form = e.target;
    if (e.defaultPrevented || !form.matches('.main form[method=post]') || !QUIET.test(actionOf(form))) return;
    e.preventDefault();
    press(form);
  });

  // ---- post numbers ------------------------------------------------------------------------------
  // The #123 on a forum post leads to that post. Holding it copies the link.
  function linkPosts() {
    var topic = (location.pathname.match(/^\/forum\/topic\/(\d+)(?:\/|$)/) || [])[1];
    if (topic) document.querySelectorAll('.forum-post[id^=post_] .forum-post-id').forEach(function (box) {
      var id = box.closest('.forum-post').id.slice(5), a = document.createElement('a'), timer = 0, copied = false;
      if (box.textContent.trim() !== '#' + id) return;
      a.href = '/forum/topic/' + topic + '/post/' + id + '/#post_' + id;
      a.textContent = '#' + id;
      a.title = 'Link to this post. Hold to copy it.';
      a.draggable = false;
      // The site's box is 50 pixels wide and its links may not be wider than that, padding included. That broke #1000 and up in two.
      a.style.cssText = 'color:inherit;display:inline-block;max-width:none;white-space:nowrap;padding:8px;margin:-8px;-webkit-touch-callout:none;user-select:none';
      function copy() { copied = true; if (app) app.postMessage('copy:' + topic + '/' + id); }
      // A finger that rests on a link asks for its menu. With a mouse that would be the right button, which keeps its own.
      a.addEventListener('contextmenu', function (e) { if (e.pointerType === 'mouse') return; e.preventDefault(); copy(); });
      a.addEventListener('pointerdown', function (e) { copied = false; if (e.pointerType === 'mouse' && !e.button) timer = setTimeout(copy, 600); });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (type) { a.addEventListener(type, function () { clearTimeout(timer); }); });
      a.addEventListener('click', function (e) { if (copied) e.preventDefault(); copied = false; });
      box.textContent = '';
      box.append(a);
    });
  }

  // ---- who the page is about -------------------------------------------------------------------
  // The app shows your private note about that person above the page. The note itself never gets in
  // here, or the site could read it.
  function watchPerson() {
    if (!app) return;
    var chat = document.getElementById('messages_convo_profile_link'), box = document.getElementById('messenger_main'), last = null;
    /** Whose page this is, for the note, follow and hide buttons. */
    function tell() {
      var link = chat ? (box && box.offsetParent ? chat : null) : document.querySelector('.view-listing-publisher-username a');
      var path = link ? link.pathname || '' : location.pathname;
      var name = chat && !link ? '' : (path.match(/^\/user\/([A-Za-z0-9_]+)\/?$/) || [])[1] || '';
      if (name !== last) app.postMessage('about:' + (last = name));
    }
    if (chat) new MutationObserver(tell).observe(chat, { attributes: true, attributeFilter: ['href'] });
    if (chat && box) new MutationObserver(tell).observe(box, { attributes: true, attributeFilter: ['class', 'style'] });
    window.addEventListener('pageshow', function (e) { if (e.persisted) { last = null; tell(); } });
    tell();
  }

  // ---- forum search ----------------------------------------------------------------------------
  function addForumSearch() {
    var main = document.querySelector('.main');
    if (!main || !app || !/^\/forum(\/|$)/.test(location.pathname)) return;
    var button = document.createElement('button');
    button.type = 'button';
    button.id = 'bazaar-shell-forum';
    button.className = 'button forum-new-topic-button'; // so the site draws it as large as New Topic below it, and only the outline is ours
    button.textContent = 'Search the forum';
    button.style.cssText = 'display:block;margin:10px 10px 10px auto;background:none!important;border-color:currentColor!important;color:inherit!important';
    button.addEventListener('click', function () { app.postMessage('forum'); });
    main.insertBefore(button, main.firstChild);
  }

  // ---- @mentions and web addresses -----------------------------------------------------------------------------
  // The site marks some names itself, without making them links. Others are just typed text.
  var POSTS = '.forum-post-message-content, .comment-content, .review-content';
  // Here an @name is often someone's Telegram or X handle. Those stay plain, or the link would lead
  // to a stranger who happens to have the same name on this site.
  var CHATS = '.msg-message-content, .trollbox-message-content', TEXTS = '.view-listing-description, .view-profile-bio, ' + CHATS;
  var ELSEWHERE = /telegram|\btg\b|t\.me|twitter|\bx\b|x\.com|signal|session|insta|nostr|discord|simplex|matrix|e-?mail|reddit|github|youtube|tiktok|threema|wickr|mastodon|facebook|whatsapp|handle|channel/i;
  /** Your own name, from the link to your profile in the header. */
  function me() {
    var a = document.querySelector('.header-my-account a[href*="/user/"]');
    return a ? (a.pathname.match(/^\/user\/([A-Za-z0-9_]+)/) || ['', ''])[1].toLowerCase() : '';
  }
  /** A link to someone's profile, marked when it is you. */
  function profileLink(name, content) {
    var a = document.createElement('a');
    a.href = '/user/' + name + '/';
    a.className = 'bazaar-shell-mention' + (name.toLowerCase() === mine ? ' bazaar-shell-me' : '');
    a.append(content);
    return a;
  }
  var mine = '';
  /** The pieces of text in a box that may turn into links. Links, code and what you are typing are left alone. */
  function texts(box, sign) {
    var walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT), nodes = [];
    while (walker.nextNode()) {
      var node = walker.currentNode;
      if (node.data.indexOf(sign) !== -1 && !node.parentElement.closest('a, pre, code, script, style')) nodes.push(node);
    }
    return nodes;
  }
  /** Turns every @name in a box into a link. */
  function linkNames(box) {
    var strict = box.matches(TEXTS);
    texts(box, '@').forEach(function (node) {
      if (strict && ELSEWHERE.test(node.data)) return;
      var parts = node.data.split(/(^|[^\w@./=&#])@([A-Za-z0-9_]{3,20})(?![\w@]|\.\w)/), out = document.createDocumentFragment();
      if (parts.length < 4) return;
      for (var i = 0; i < parts.length; i += 3) {
        out.append(parts[i]);
        if (i + 2 >= parts.length) break;
        out.append(parts[i + 1], profileLink(parts[i + 2], '@' + parts[i + 2]));
      }
      node.replaceWith(out);
    });
  }
  /** Turns every web address in a box into a link, see links.js. Other sites open beside this one, and don't learn where you came from. */
  function linkAddresses(box) {
    texts(box, '.').forEach(function (node) {
      var found = prefs.addresses(node.data), out = document.createDocumentFragment(), at = 0;
      if (!found.length) return;
      found.forEach(function (one) {
        var a = document.createElement('a');
        a.href = one[2];
        a.className = 'bazaar-shell-web';
        if (a.hostname !== 'xmrbazaar.com') { a.target = '_blank'; a.rel = 'noopener noreferrer nofollow'; a.referrerPolicy = 'no-referrer'; }
        a.append(node.data.slice(one[0], one[1]));
        out.append(node.data.slice(at, one[0]), a);
        at = one[1];
      });
      out.append(node.data.slice(at));
      node.replaceWith(out);
    });
  }
  function linkMentions(root) {
    root.querySelectorAll('.forum-mention, .comment-mention, .review-mention').forEach(function (span) {
      var name = span.textContent.trim().replace(/^@/, '');
      if (NAME.test(name) && !span.closest('a')) { var after = document.createComment(''); span.replaceWith(after); after.replaceWith(profileLink(name, span)); }
    });
    root.querySelectorAll(POSTS + ', ' + TEXTS).forEach(linkNames);
  }
  var done = new WeakMap();
  /** Chats and the trollbox, each message once. Addresses come first, because an @name inside of one belongs to it. */
  function linkChat(el) {
    (el.matches(CHATS) ? [el] : el.querySelectorAll(CHATS)).forEach(function (box) {
      var text = box.textContent;
      if (done.get(box) === text) return;
      done.set(box, text);
      if (prefs.links) linkAddresses(box);
      if (prefs.mentions !== false) linkNames(box);
    });
  }
  /** The color comes from the theme. In the trollbox it is the one of the text, because the site colors your own messages there. */
  function startLinks() {
    mine = me();
    var tone = (prefs.paint || {}).link || 'inherit';
    sheet().replaceSync('.bazaar-shell-mention,.bazaar-shell-web{color:' + tone + '!important;text-decoration:underline!important}.bazaar-shell-mention{font-weight:600}.bazaar-shell-web{overflow-wrap:anywhere}' +
      '.trollbox-message-content :is(.bazaar-shell-mention,.bazaar-shell-web){color:inherit!important}' +
      '.bazaar-shell-mention.bazaar-shell-me.bazaar-shell-me{background:' + tone + '!important;color:' + ((prefs.paint || {}).onLink || '#000') + '!important;border-radius:4px;padding:0 4px;text-decoration:none!important}');
    var chats = [document.getElementById('messages_container'), document.getElementById('trollbox_messages')].filter(Boolean);
    chats.forEach(linkChat);
    if (prefs.mentions !== false) linkMentions(document);
    // Messages arrive later, one by one.
    chats.forEach(function (chat) {
      new MutationObserver(function (changes) {
        changes.forEach(function (c) { c.addedNodes.forEach(function (n) { var el = n.nodeType === 1 ? n : n.parentElement; if (el) linkChat(el.closest(CHATS) || el); }); });
      }).observe(chat, { childList: true, subtree: true });
    });
  }

  // ---- stale listings ------------------------------------------------------------------------
  // Only where you browse: a seller's own page, your wishlist and your own listings stay complete.
  var browsing = /^\/($|home|search|category)/.test(location.pathname);
  /** In the site's storage, because it is only about public pages and may go when you clear the site's data. */
  function read(key) { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } }
  function write(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { document.dispatchEvent(new CustomEvent('bazaarshell-problem', { detail: 'storing what was learned about listings|' + (e && e.message) })); } }
  /** Days since 1970, which is all these lists need. */
  function today() { return Math.floor(Date.now() / DAY); }
  // As a guest, so these lookups never count as you visiting someone.
  async function page(path) {
    var r = await fetch(path, { credentials: 'omit' });
    if (!r.ok) throw new Error(r.status);
    return r.text();
  }
  /** Every listing on the page. */
  function cards() { return Array.prototype.slice.call(document.querySelectorAll('.listings-product')); }
  /** The code in a listing's address. */
  function idOf(card) {
    var a = card.querySelector('a[href*="/listing/"]');
    return a ? (a.pathname.match(/\/listing\/(\w+)/) || [])[1] : null;
  }

  var filters = null, note = null;
  /** Hides a listing and says so above the list, where one press shows them all again. */
  function hide(card) {
    if (card.classList.contains('bazaar-shell-stale')) return;
    if (!filters) {
      filters = sheet();
      insert(filters, 'html:not(.bazaar-shell-all) .bazaar-shell-stale');
    }
    card.classList.add('bazaar-shell-stale');
    if (!note) {
      var list = document.querySelector('.listings-gallery-listings');
      if (!list) return;
      note = document.createElement('button');
      note.id = 'bazaar-shell-note';
      note.type = 'button';
      note.style.cssText = 'display:block;margin:8px auto;padding:8px 14px;background:none;border:0;color:inherit;' +
        'font:inherit;font-size:14px;text-decoration:underline;opacity:.85';
      note.addEventListener('click', function () { document.documentElement.classList.toggle('bazaar-shell-all'); label(); });
      list.before(note);
    }
    label();
  }
  function show(card) { card.classList.remove('bazaar-shell-stale'); label(); }
  /** The line above the list. */
  function label() {
    if (!note) return;
    var n = document.querySelectorAll('.bazaar-shell-stale').length;
    note.style.display = n ? 'block' : 'none';
    var all = document.documentElement.classList.contains('bazaar-shell-all');
    note.textContent = all ? 'Hide ' + n + (n === 1 ? ' listing' : ' listings') + ' again' : n + (n === 1 ? ' listing' : ' listings') + ' hidden. Show';
  }

  // Listings older than 30 days. Cards carry no date, but the newest first search is in date order, so
  // its first pages say which listings are recent. That takes a few requests once. Afterwards the RSS
  // feed (the newest 100, with dates) says what is new, and is only read when a page shows a listing
  // that is not known yet.
  // state: {days: {id: day posted}, old: {id: 1}, next: page to read, last: day the page before ended,
  // complete: when all pages were read, fed: when the feed was read}
  var AGES = '__bazaarShellAges', KEEP = 30, AT_ONCE = 3;
  /** What was recent and is too old by now moves to the old ones. */
  function sortOut(state) {
    Object.keys(state.days).forEach(function (id) {
      if (state.days[id] < today() - KEEP) { delete state.days[id]; state.old[id] = 1; }
    });
    write(AGES, state);
  }
  /** The newest 100 listings with their dates. */
  async function readFeed(state) {
    var feed = await page('/rss'), known = false, item = /<pubDate>(\d{4}-\d\d-\d\d)[^<]*<\/pubDate>\s*<link>[^<]*\/listing\/(\w+)\//g, m;
    while ((m = item.exec(feed))) {
      known = known || m[2] in state.days;
      state.days[m[2]] = Math.floor(Date.parse(m[1]) / DAY);
    }
    // Away for so long that the feed no longer reaches back: read the pages again.
    if (state.complete && !known) { state.complete = 0; state.next = 1; state.last = today(); }
    state.fed = Date.now();
    if (window.__bazaarShellTell) window.__bazaarShellTell('looked', 'Read the list of the newest listings, without your login.');
    sortOut(state);
  }
  /** One page of the newest first search: {ids, boosted, end: the day its last listing was posted}. Null after the last page. */
  async function readPage(number) {
    var doc = new DOMParser().parseFromString(await page('/search/?action=search_listings&sort_by_form=new&per_page=250&page_num=' + number), 'text/html');
    var ids = [], boosted = [];
    doc.querySelectorAll('.listings-product').forEach(function (card) {
      var id = idOf(card);
      if (id) (card.classList.contains('listings-boosted') ? boosted : ids).push(id);
    });
    if (!ids.length) { if (number === 1) throw new Error('search layout'); return null; }
    var text = (await page('/listing/' + ids[ids.length - 1] + '/')).replace(/\s+/g, ' ');
    var date = Date.parse(((text.match(/Published on:\s*([A-Z][a-z]+ \d+, \d{4})/) || [])[1] || '') + ' UTC');
    if (isNaN(date)) throw new Error('listing layout');
    return { ids: ids, boosted: boosted, end: Math.floor(date / DAY) };
  }
  /** Reads on until the listings are older than 30 days. Goes on where it stopped if you leave. */
  async function readPages(state) {
    while (!state.complete && !document.hidden) {
      var numbers = [];
      for (var n = 0; n < AT_ONCE; n++) numbers.push(state.next + n);
      (await Promise.all(numbers.map(readPage))).forEach(function (found) {
        if (state.complete) return;
        if (!found) { state.complete = Date.now(); return; }
        found.ids.forEach(function (id, i) {
          if (!(id in state.days)) state.days[id] = Math.round(state.last + (found.end - state.last) * (i + 1) / found.ids.length);
        });
        // These are out of order, so their age is not known. They stay for now.
        found.boosted.forEach(function (id) { if (!(id in state.days) && !(id in state.old)) state.days[id] = today(); });
        state.last = found.end;
        state.next++;
        if (found.end < today() - KEEP) state.complete = Date.now();
      });
      sortOut(state);
    }
    if (window.__bazaarShellTell) window.__bazaarShellTell('looked', 'Read the search to learn how old listings are, without your login.');
  }
  /**
   * Hides the old ones on this page. A listing nobody knows is almost always old, so it goes at once,
   * and comes back should the feed say that it was just posted.
   * @param sure whether the feed was read after this page was made
   * @return whether there are listings that the feed has to confirm
   */
  var guessed = [];
  function hideOld(state, sure) {
    if (!state.complete) return true; // half a list would hide recent listings
    var open = false, learned = false;
    guessed.forEach(show);
    guessed = [];
    cards().forEach(function (card) {
      var id = idOf(card);
      // Boosted ones are paid for now, and the "new" group is new by definition.
      if (!id || card.classList.contains('listings-boosted') || card.closest('.homepage-listings-group-new')) return;
      if (state.days[id] >= today() - KEEP || card.classList.contains('bazaar-shell-stale')) return;
      hide(card);
      if (id in state.days || id in state.old) return;
      if (sure) { state.old[id] = 1; learned = true; } else { guessed.push(card); open = true; }
    });
    if (learned) write(AGES, state);
    return open;
  }
  /** First what is known already, so most of them are gone at once, then what the site says is new. */
  async function hideOldListings() {
    var state = Object.assign({ days: {}, old: {}, next: 1, last: today(), complete: 0, fed: 0 }, read(AGES));
    if (!hideOld(state, false) || (state.complete && Date.now() - state.fed < 60000)) return;
    await readFeed(state);
    await readPages(state);
    hideOld(state, true);
  }

  // Listings without a photo, which show the site's gray picture. Your own stay, and so do your wishlist and the pages of sellers.
  function hideBare() {
    var own = me();
    document.querySelectorAll('.listings-product .listings-product-photo img[src$="/default_thumb.jpeg"]').forEach(function (img) {
      var card = img.closest('.listings-product'), a = card.querySelector('.listings-product-user a[href*="/user/"]');
      if (!own || !a || a.pathname.toLowerCase().indexOf('/user/' + own + '/') !== 0) hide(card);
    });
  }

  // Listings with words you don't want to read, in the title. Your own stay here as well.
  var rules = globalThis.__bazaarShellWords;
  function hideWords() {
    var own = me();
    cards().forEach(function (card) {
      var title = card.querySelector('.listings-product-title'), a = card.querySelector('.listings-product-user a[href*="/user/"]');
      if (!title || own && a && a.pathname.toLowerCase().indexOf('/user/' + own + '/') === 0) return;
      if (prefs.listingWords.some(function (line) { return rules.fits(title.textContent, line); })) hide(card);
    });
  }

  // Only the ones with the Top Seller badge. It goes by the image, because the words on it can change. Your own stay here as well.
  function hideOthers() {
    var own = me();
    cards().forEach(function (card) {
      var a = card.querySelector('.listings-product-user a[href*="/user/"]');
      if (own && a && a.pathname.toLowerCase().indexOf('/user/' + own + '/') === 0) return;
      if (!card.querySelector('.user-badge[src*="badge_verified_seller"]')) hide(card);
    });
  }

  // Two things need a look at a seller's profile: whether they were online in the last 30 days, and when they joined.
  // So both share their looks and what is known already.
  //
  // Sellers who have not been online for 30 days. Cards show a badge for today and this week, so only
  // the rest need a look at their profile, a few at a time, before their listing comes on the screen.
  //
  // New sellers get a small sprout behind their name. The site only says the month they joined, so new is this month and
  // the last one. That never changes, so each seller is looked up once. Top Sellers and mediators need none.
  var SEEN = '__bazaarShellGone', LOOKUPS = 4, MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  /** See above for how few profiles this needs. */
  function lookAtSellers() {
    var seen = read(SEEN) || {}, asked = {}, queue = [], running = 0, looked = 0;
    function nameOf(card) {
      var a = card.querySelector('.listings-product-user a[href*="/user/"]');
      return a ? (a.pathname.match(/\/user\/(\w+)/) || [])[1] : null;
    }
    // seen: {name: [gone, day looked up, month joined: 2026 * 12 + 11 for December 2026, 0 if the site does not say]}. An older answer still counts until the new one is there.
    function due(name, card) {
      var a = seen[name];
      return prefs.gone && !online(card) && (!a || today() - a[1] >= (a[0] ? 14 : 5)) || prefs.newSellers !== false && !vetted(card) && (!a || a.length < 3);
    }
    function vetted(card) { return !!card.querySelector('.user-badge[src*="badge_verified"]'); }
    var date = new Date(), thisMonth = date.getFullYear() * 12 + date.getMonth();
    /** The sprout. A press says when they joined. */
    function greet(card) {
      var a = card.querySelector('.listings-product-user a[href*="/user/"]'), joined = a && (seen[nameOf(card)] || [])[2];
      if (prefs.newSellers === false || !joined || thisMonth - joined > 1 || vetted(card) || card.querySelector('.bazaar-shell-new')) return false;
      var said = 'Joined ' + MONTHS[joined % 12].slice(0, 3) + ' ' + Math.floor(joined / 12), sprout = document.createElement('span'), tone = (prefs.paint || {}).good || '#4caf50';
      sprout.className = 'bazaar-shell-new';
      sprout.title = said;
      sprout.tabIndex = 0;
      sprout.setAttribute('role', 'button');
      sprout.setAttribute('aria-label', 'New seller. ' + said);
      sprout.style.cssText = 'display:inline-flex;align-items:center;gap:4px;vertical-align:middle;margin:0 2px 0 4px;cursor:pointer;font-size:12px;white-space:nowrap;color:' + tone;
      sprout.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" fill="currentColor"><path d="M11 22v-8.300C10.700 9.800 7.600 7 2.500 7c0 5 3 8 8.500 8zM13 22v-9.800c0-5 3.300-8.200 8.500-8.200 0 5.300-3 8.700-8.500 8.700z"/></svg><b style="font-weight:600"></b>';
      var toggle = function (e) { e.preventDefault(); e.stopPropagation(); var b = sprout.querySelector('b'); b.textContent = b.textContent ? '' : said; };
      sprout.addEventListener('click', toggle);
      sprout.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') toggle(e); });
      a.after(sprout);
      return true;
    }
    function greetAll(name) {
      var n = cards().filter(function (c) { return (!name || nameOf(c) === name) && greet(c); }).length;
      if (n && window.__bazaarShellTell) window.__bazaarShellTell('sellers', n + (n === 1 ? ' listing is' : ' listings are') + ' by a new seller.');
    }
    function apply(name) { if (prefs.gone) cards().forEach(function (c) { if (nameOf(c) === name && !online(c)) hide(c); }); }
    function online(card) { return !!card.querySelector('.user-badge[alt^="Online"]'); }
    /** One look at a public profile, as a guest. */
    async function lookUp(name) {
      var text = '';
      looked++;
      try { text = (await page('/user/' + name + '/')).replace(/\s+/g, ' '); } catch (e) { if (e.message !== '404') throw e; }
      // Some people don't show when they were online. They stay, and are not looked up each time.
      var last = (text.match(/Last online: ([^<]{1,60})/) || [])[1] || '';
      seen = Object.assign(read(SEEN) || {}, seen); // other tabs look people up too
      var since = /Member since ([A-Z][a-z]+) (\d{4})/.exec(text), joined = since ? MONTHS.findIndex(function (m) { return m.slice(0, 3) === since[1].slice(0, 3); }) : -1;
      seen[name] = [/over 1 month|months ago|year/i.test(last) ? 1 : 0, today(), joined < 0 ? 0 : since[2] * 12 + joined];
      write(SEEN, seen);
      if (seen[name][0]) apply(name);
      greetAll(name);
    }
    /** One of a few that work through the queue side by side. */
    async function work() {
      running++;
      while (queue.length && !document.hidden) {
        try { await lookUp(queue.shift()); } catch (e) { queue = []; if (app && prefs.log) app.postMessage('safety:ERROR looking at a seller: ' + e.message); } // the site has enough for now
      }
      if (--running || !looked) return;
      if (app && prefs.log) app.postMessage('safety:looked at ' + looked + ' sellers, ' + Object.keys(seen).length + ' known');
      if (window.__bazaarShellTell) window.__bazaarShellTell('looked', 'Looked at ' + looked + (looked === 1 ? ' profile' : ' profiles') + ' of sellers, without your login.');
      looked = 0;
    }
    function start() { for (var n = Math.min(LOOKUPS - running, queue.length); n > 0; n--) work(); }
    var near = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        near.unobserve(e.target);
        var name = nameOf(e.target);
        if (name && !asked[name]) { asked[name] = 1; queue.push(name); }
      });
      start();
    }, { rootMargin: prefs.gone ? '3000px 0px' : '400px 0px' });
    cards().forEach(function (card) {
      var name = nameOf(card);
      if (prefs.gone && !online(card) && seen[name] && seen[name][0]) hide(card);
      if (name && due(name, card)) near.observe(card);
    });
    greetAll();
    document.addEventListener('visibilitychange', function () { if (!document.hidden) start(); });
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (prefs.mentions !== false || prefs.links) startLinks();
    if (prefs.clearButton !== false) addClearButton();
    if (prefs.postLinks !== false) linkPosts();
    followChats();
    if (prefs.forumSearch !== false) addForumSearch();
    watchPerson();
    if (!browsing) return;
    [prefs.bare && hideBare, (prefs.listingWords || []).length > 0 && hideWords, prefs.topOnly && hideOthers].filter(Boolean).forEach(function (run) {
      run();
      new MutationObserver(run).observe(document.querySelector('.main') || document.body, { childList: true, subtree: true });
    });
    if (prefs.old) hideOldListings().catch(function (e) { document.dispatchEvent(new CustomEvent('bazaarshell-problem', { detail: 'learning how old listings are|' + (e && e.message) })); });
    if (prefs.gone || prefs.newSellers !== false) lookAtSellers();
  });
})();
