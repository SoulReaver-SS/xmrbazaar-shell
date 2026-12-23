// Browsing helpers: hides people, stale listings and the banner, links @mentions, and lets you copy
// part of a note. All of it happens on this phone. Only clearNotifications changes something on the
// site, by pressing the site's own button.
//
// Expects app, the channel to the app, and prefs = {hidden: [names], gone, old, flagged, banner, featured: booleans,
// mentions, partialCopy, clearButton, forumSearch: booleans, on unless false}.
(function () {
  'use strict';
  if (window.top !== window || window.__bazaarShellHide) return;
  var NAME = /^[A-Za-z0-9_]{1,40}$/;
  var DAY = 86400000;

  function sheet() {
    var s = new CSSStyleSheet();
    document.adoptedStyleSheets = document.adoptedStyleSheets.concat(s);
    return s;
  }
  function insert(s, selector) {
    try { s.insertRule(selector + '{display:none!important}', s.cssRules.length); } catch (e) { /* WebView too old for :has */ }
  }

  // ---- hidden people -------------------------------------------------------------------------
  // Everything the site shows about someone, paired with where that thing names its author. Someone
  // merely mentioned in a post does not get the post hidden.
  var PLACES = [
    ['.trollbox-message', '.trollbox-message-username'],
    ['.listings-product', '.listings-product-user'],
    ['.forum-topic', '.forum-topic-publisher'],
    ['.forum-post', '.forum-post-username'],
    ['.comment', '> .comment-header'],
    ['.review', '> .review-header']
  ];
  var people = sheet();
  // Called by the app too, so a change shows at once.
  window.__bazaarShellHide = function (names) {
    people.replaceSync('');
    names.filter(function (n) { return NAME.test(n); }).forEach(function (n) {
      // Someone's own profile stays readable, in case you want to check on them.
      if (location.pathname.toLowerCase().indexOf('/user/' + n.toLowerCase() + '/') === 0) return;
      PLACES.forEach(function (p) { insert(people, p[0] + ':has(' + p[1] + ' a[href*="/user/' + n + '/" i])'); });
      insert(people, '.msg-convo[title="View ' + n + '" i]');
    });
  };
  window.__bazaarShellHide(prefs.hidden || []);

  if (prefs.flagged) insert(sheet(), '.comment:has(> .comment-header img[src*="badge_warning"])');

  if (prefs.banner) insert(sheet(), '.home-banner');
  if (prefs.featured) insert(sheet(), '.homepage-listings-group-boosted');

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
    function unread(doc) {
      var line = doc.querySelector('.header-notifications p');
      return +((line && line.textContent.match(/(\d+) unread/)) || [0, 0])[1];
    }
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
      'border-radius:5px;color:inherit;font:inherit;font-size:14px;line-height:1.2;width:auto;height:auto';
    clearer.addEventListener('click', function () { window.__bazaarShellClear(); });
    row.append(line, clearer);
    showClearer();
  }

  // ---- who the page is about -------------------------------------------------------------------
  // The app shows your private note about that person above the page. The note itself never gets in
  // here, or the site could read it.
  function watchPerson() {
    if (!app) return;
    var chat = document.getElementById('messages_convo_profile_link'), box = document.getElementById('messenger_main'), last = null;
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
    if (!main || !app || location.pathname.indexOf('/forum/') !== 0) return;
    var button = document.createElement('button');
    button.type = 'button';
    button.id = 'bazaar-shell-forum';
    button.textContent = 'Search the forum';
    button.style.cssText = 'display:block;margin:10px 10px 10px auto;padding:9px 14px;background:none;border:1px solid;' +
      'border-radius:5px;color:inherit;font:inherit;font-size:14px';
    button.addEventListener('click', function () { app.postMessage('forum'); });
    main.insertBefore(button, main.firstChild);
  }

  // ---- @mentions -----------------------------------------------------------------------------
  // The site marks some names itself, without making them links. Others are just typed text.
  var POSTS = '.forum-post-message-content, .comment-content, .review-content';
  // Here an @name is often someone's Telegram or X handle. Those stay plain, or the link would lead
  // to a stranger who happens to have the same name on this site.
  var TEXTS = '.view-listing-description, .view-profile-bio, .msg-message-content';
  var ELSEWHERE = /telegram|\btg\b|t\.me|twitter|\bx\b|x\.com|signal|session|insta|nostr|discord|simplex|matrix|e-?mail|reddit|github|youtube|tiktok|threema|wickr|mastodon|facebook|whatsapp|handle|channel/i;
  function me() {
    var a = document.querySelector('.header-my-account a[href*="/user/"]');
    return a ? (a.pathname.match(/^\/user\/([A-Za-z0-9_]+)/) || ['', ''])[1].toLowerCase() : '';
  }
  function profileLink(name, content) {
    var a = document.createElement('a');
    a.href = '/user/' + name + '/';
    a.className = 'bazaar-shell-mention' + (name.toLowerCase() === mine ? ' bazaar-shell-me' : '');
    a.append(content);
    return a;
  }
  var mine = '';
  function linkMentions(root) {
    root.querySelectorAll('.forum-mention, .comment-mention, .review-mention').forEach(function (span) {
      var name = span.textContent.trim().replace(/^@/, '');
      if (NAME.test(name) && !span.closest('a')) { var after = document.createComment(''); span.replaceWith(after); after.replaceWith(profileLink(name, span)); }
    });
    root.querySelectorAll(POSTS + ', ' + TEXTS).forEach(function (box) {
      var strict = box.matches(TEXTS), walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT), nodes = [];
      while (walker.nextNode()) {
        var node = walker.currentNode;
        if (node.data.indexOf('@') !== -1 && !node.parentElement.closest('a, pre, code, script, style')) nodes.push(node);
      }
      nodes.forEach(function (node) {
        if (strict && ELSEWHERE.test(node.data)) return;
        var parts = node.data.split(/(^|[^\w@./])@([A-Za-z0-9_]{3,20})(?![\w@]|\.\w)/), out = document.createDocumentFragment();
        if (parts.length < 4) return;
        for (var i = 0; i < parts.length; i += 3) {
          out.append(parts[i]);
          if (i + 2 >= parts.length) break;
          out.append(parts[i + 1], profileLink(parts[i + 2], '@' + parts[i + 2]));
        }
        node.replaceWith(out);
      });
    });
  }
  function startMentions() {
    mine = me();
    var tone = (prefs.paint || {}).link || 'inherit';
    sheet().replaceSync('.bazaar-shell-mention{color:' + tone + '!important;text-decoration:underline!important;font-weight:600}' +
      '.bazaar-shell-me{background:' + tone + '!important;color:' + ((prefs.paint || {}).onLink || '#000') + '!important;border-radius:4px;padding:0 4px;text-decoration:none!important}');
    linkMentions(document);
    // Chat messages arrive later.
    var chat = document.getElementById('messages_container');
    if (chat) new MutationObserver(function () { linkMentions(chat); }).observe(chat, { childList: true, subtree: true });
  }

  // ---- stale listings ------------------------------------------------------------------------
  // Only where you browse: a seller's own page, your wishlist and your own listings stay complete.
  var browsing = /^\/($|home|search|category)/.test(location.pathname);
  function read(key) { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } }
  function write(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* full */ } }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function today() { return Math.floor(Date.now() / DAY); }
  // As a guest, so these lookups never count as you visiting someone.
  async function page(path) {
    var r = await fetch(path, { credentials: 'omit' });
    if (!r.ok) throw new Error(r.status);
    return r.text();
  }
  function cards() { return Array.prototype.slice.call(document.querySelectorAll('.listings-product')); }
  function idOf(card) {
    var a = card.querySelector('a[href*="/listing/"]');
    return a ? (a.pathname.match(/\/listing\/(\w+)/) || [])[1] : null;
  }

  var filters = null, note = null;
  function hide(card) {
    if (card.classList.contains('bazaar-shell-stale')) return;
    if (!filters) {
      filters = sheet();
      insert(filters, 'html:not(.bazaar-shell-all) .bazaar-shell-stale');
    }
    card.classList.add('bazaar-shell-stale');
    var count = document.querySelectorAll('.bazaar-shell-stale').length;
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
    label(count);
  }
  function label() {
    var n = document.querySelectorAll('.bazaar-shell-stale').length;
    var all = document.documentElement.classList.contains('bazaar-shell-all');
    note.textContent = all ? 'Hide ' + n + ' stale listings again' : n + (n === 1 ? ' stale listing' : ' stale listings') + ' hidden. Show';
  }

  // Listings older than 30 days. Cards carry no date, but the newest first search is in date order,
  // so its first pages say which listings are recent. That takes some requests once, spread out;
  // afterwards the RSS feed (the newest 100, with dates) keeps the list current.
  var AGES = '__bazaarShellAges', KEEP = 30;
  async function learnAges() {
    var state = read(AGES) || { days: {}, next: 1, last: today(), complete: 0, fed: 0 };
    if (Date.now() - state.fed > 30 * 60000) {
      var feed = await page('/rss'), known = false, item = /<pubDate>(\d{4}-\d\d-\d\d)[^<]*<\/pubDate>\s*<link>[^<]*\/listing\/(\w+)\//g, m;
      while ((m = item.exec(feed))) {
        known = known || m[2] in state.days;
        state.days[m[2]] = Math.floor(Date.parse(m[1]) / DAY);
      }
      // Away for so long that the feed no longer reaches back: read the pages again.
      if (state.complete && !known) { state.complete = 0; state.next = 1; state.last = today(); }
      state.fed = Date.now();
      Object.keys(state.days).forEach(function (id) { if (state.days[id] < today() - KEEP) delete state.days[id]; });
      write(AGES, state);
    }
    while (!state.complete && state.next <= 60) {
      if (state.next > 1) await wait(1500);
      if (document.hidden) return state;
      var html = await page('/search/?action=search_listings&sort_by_form=new&per_page=250&page_num=' + state.next);
      var ids = html.split('class="listings-product').slice(1).filter(function (c) {
        return /^[ "]/.test(c) && c.slice(0, c.indexOf('>')).indexOf('listings-boosted') === -1;
      }).map(function (c) { return (c.match(/\/listing\/(\w+)\//) || [])[1]; }).filter(Boolean);
      if (!ids.length) throw new Error('search layout');
      var text = (await page('/listing/' + ids[ids.length - 1] + '/')).replace(/\s+/g, ' ');
      var date = Date.parse(((text.match(/Published on:\s*([A-Z][a-z]+ \d+, \d{4})/) || [])[1] || '') + ' UTC');
      if (isNaN(date)) throw new Error('listing layout');
      var end = Math.floor(date / DAY), start = state.last;
      ids.forEach(function (id, i) {
        if (!(id in state.days)) state.days[id] = Math.round(start + (end - start) * (i + 1) / ids.length);
      });
      state.last = end;
      state.next++;
      if (end < today() - KEEP) state.complete = Date.now();
      write(AGES, state);
    }
    return state;
  }
  function hideOld(state) {
    if (!state || !state.complete) return; // half a list would hide recent listings
    cards().forEach(function (card) {
      var id = idOf(card);
      // Boosted ones are paid for now, and the "new" group is new by definition.
      if (!id || card.classList.contains('listings-boosted') || card.closest('.homepage-listings-group-new')) return;
      if (!(id in state.days) || state.days[id] < today() - KEEP) hide(card);
    });
  }

  // Sellers who have not been online for 30 days. Cards show a badge for today and this week, so only
  // the rest need a look at their profile, once, when their listing comes near the screen.
  var SEEN = '__bazaarShellGone';
  function hideGone() {
    var seen = read(SEEN) || {}, queue = [], running = false;
    function nameOf(card) {
      var a = card.querySelector('.listings-product-user a[href*="/user/"]');
      return a ? (a.pathname.match(/\/user\/(\w+)/) || [])[1] : null;
    }
    function answer(name) { // [gone, day looked up]
      var s = seen[name];
      return s && today() - s[1] < (s[0] ? 14 : 5) ? s : null;
    }
    function apply(name) { cards().forEach(function (c) { if (nameOf(c) === name && !online(c)) hide(c); }); }
    function online(card) { return !!card.querySelector('.user-badge[alt^="Online"]'); }
    async function work() {
      if (running) return;
      running = true;
      while (queue.length && !document.hidden) {
        var name = queue.shift();
        if (!answer(name)) {
          try {
            var text = (await page('/user/' + name + '/')).replace(/\s+/g, ' ');
            var last = (text.match(/Last online: ([^<]{1,60})/) || [])[1];
            if (last) { seen[name] = [/over 1 month|months ago|year/i.test(last) ? 1 : 0, today()]; write(SEEN, seen); }
          } catch (e) { queue = []; break; }
          await wait(1000);
        }
        var a = answer(name);
        if (a && a[0]) apply(name);
      }
      running = false;
    }
    var near = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        near.unobserve(e.target);
        var name = nameOf(e.target);
        if (name && queue.indexOf(name) === -1) { queue.push(name); work(); }
      });
    }, { rootMargin: '1200px 0px' });
    cards().forEach(function (card) {
      if (online(card)) return;
      var a = answer(nameOf(card));
      if (a) { if (a[0]) hide(card); } else near.observe(card);
    });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) work(); });
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (prefs.mentions !== false) startMentions();
    if (prefs.clearButton !== false) addClearButton();
    if (prefs.forumSearch !== false) addForumSearch();
    watchPerson();
    if (!browsing) return;
    if (prefs.old) {
      hideOld(read(AGES));
      learnAges().then(hideOld).catch(function (e) { console.warn('Listing ages: ' + e.message); });
    }
    if (prefs.gone) hideGone();
  });
})();
