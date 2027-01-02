// The forum, wherever you are: an icon in the top bar that turns red when there is something new for you, red dots at the
// topics it is about, and buttons to follow a section. New for you are threads in the sections you follow and posts by
// the people you follow. The bell stays as the site made it.
//
// Expects app, the channel to the app, and prefs = {forum: {icon, link, dots, follow: booleans, sections: what you follow, as
// in the site's addresses (* is all, and then -name takes one out), news: [{topic, title, section, who, page, post, thread}],
// newest: the highest topic number known by now, 0 marks nothing, opened: topics you have opened}, isHidden: from browse.js}.
(function () {
  'use strict';
  if (window.top !== window || window.__bazaarShellForum) return;
  var now = prefs.forum || {};
  var ICON = '<svg class="header-nav-link-img" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">' +
    '<path d="M15.500 2H3.500A1.500 1.500 0 0 0 2 3.500v13l3.500-3.200h10A1.500 1.500 0 0 0 17 11.800V3.500A1.500 1.500 0 0 0 15.500 2z"/><path d="M20.500 8A1.500 1.500 0 0 1 22 9.500V22l-3.500-3.200H10a1.500 1.500 0 0 1-1.400-1"/></svg>';
  var path = location.pathname, onForum = /^\/forum(\/|$)/.test(path);
  var paint = prefs.paint || {}, item = null, box = null, buttons = [];
  var sheet = new CSSStyleSheet();
  sheet.replaceSync(
    '.bazaar-shell-forum-icon{position:relative}.bazaar-shell-forum-icon svg{display:inline-block}' +
    '.bazaar-shell-forum-icon.bazaar-shell-new a::after{content:"";position:absolute;top:0;right:-3px;width:9px;height:9px;border-radius:50%;background:#ff2d46}' +
    // The logo and the icons share one line on a phone, and the smallest ones get smaller gaps.
    '@media(max-width:799px){.header{grid-template-columns:auto 1fr!important}}@media(max-width:350px){.header .header-nav-link{margin-right:6px}}' +
    '.bazaar-shell-dot{display:inline-block;width:9px;height:9px;margin:0 7px 2px 0;border-radius:50%;background:#ff2d46;vertical-align:middle}' +
    // These have the class of the site's own buttons, so the site and the theme draw them like New Topic next to them, also where
    // that one changes. Ours are only the outline while it is off, and a width that is the same for both words.
    '.bazaar-shell-follow{white-space:nowrap}.bazaar-shell-follow::before{content:attr(data-on);display:block;height:0;overflow:hidden;visibility:hidden}' +
    'html body .main .bazaar-shell-follow[aria-pressed=false]{background:none!important;border-color:currentColor!important;color:inherit!important}' +
    '.forum-new-topic-button.bazaar-shell-follow{margin-right:10px}.bazaar-shell-follow:focus-visible{outline:2px solid currentColor;outline-offset:2px}' +
    // Next to a title there is no button of the site, so there they are small and no row gets higher.
    '.bazaar-shell-follow.bazaar-shell-small{vertical-align:middle;margin:0 0 0 10px;padding:5px 11px;font-size:12.5px}' +
    '.bazaar-shell-news{margin:0 0 18px;padding:12px 14px;border:1px solid ' + (paint.border || '#aaa') + ';border-radius:10px}' +
    '.bazaar-shell-news div{display:flex;align-items:center;justify-content:space-between;gap:10px}.bazaar-shell-news h3{margin:0;font-size:16px}.bazaar-shell-news ul{margin:6px 0 0;padding:0;list-style:none}' +
    '.bazaar-shell-news li{padding:5px 0;overflow-wrap:anywhere}.bazaar-shell-news small{display:block;margin-left:16px;font-size:13px;opacity:.75}' +
    '.bazaar-shell-news button{all:unset;padding:6px 10px;border:1px solid;border-radius:6px;font-size:13px;opacity:.8;cursor:pointer}.bazaar-shell-news button:hover{opacity:1}');
  document.adoptedStyleSheets = document.adoptedStyleSheets.concat(sheet);

  function follows(id) { var list = now.sections || []; return list.indexOf('*') !== -1 ? list.indexOf('-' + id) === -1 : list.indexOf(id) !== -1; }
  function followsAll() { return (now.sections || []).join() === '*'; }
  function news() {
    return !now.dots ? [] : (now.news || []).filter(function (n) { return !prefs.isHidden('forum', String(n.who)); });
  }
  function numberOf(link) { return +((link && link.pathname.match(/^\/forum\/topic\/(\d+)/)) || [0, 0])[1]; }
  /** Where the new part of a topic starts. */
  function addressOf(n) { return '/forum/topic/' + n.topic + '/' + (n.post ? 'page/' + (n.page || 1) + '/#post_' + n.post : ''); }

  // ---- the top bar ------------------------------------------------------------------------------
  function addIcon() {
    var row = document.querySelector('.header .header-nav-links');
    if (!row) return;
    var bell = row.querySelector('.header-nav-link-notifications'), signup = row.querySelector('.header-nav-link-signup');
    item = document.createElement('li');
    item.className = 'header-nav-link bazaar-shell-forum-icon';
    item.innerHTML = '<a href="/forum/" title="Forum" aria-label="Forum">' + ICON + '</a>';
    // The site's own items have a space between them.
    if (bell) bell.after(' ', item); else if (signup) signup.before(item, ' '); else row.append(' ', item);
  }
  function addLink() {
    var row = document.querySelector('.listings-search-sub'), links = row && row.querySelectorAll('.listings-search-sub-link');
    if (!links || !links.length || row.querySelector('a[href$="/forum/"]')) return;
    var part = document.createElement('div'), a = document.createElement('a');
    part.className = 'listings-search-sub-link';
    a.href = '/forum/';
    a.textContent = 'Forum';
    part.append(a);
    links[links.length - 1].after(' ', part);
  }

  // ---- what is new ------------------------------------------------------------------------------
  /** Every topic listed on this page: {id, link, title, section}. */
  function listed() {
    var here = (path.match(/^\/forum\/([a-z][a-z-]*)\/?$/) || [])[1], found = [];
    document.querySelectorAll('.main .forum-topic .forum-topic-title a').forEach(function (link) {
      var id = numberOf(link);
      if (!id) return;
      // On the front page each section has its name right above its topics. Boosted topics have none.
      var group = link.closest('.forum-topics'), above = group && group.previousElementSibling;
      var name = above && above.matches('.forum-category') && above.querySelector('.forum-category-title a[href*="/forum/"]');
      found.push({ id: id, link: link, title: link.textContent.trim(), section: name ? (name.pathname.match(/^\/forum\/([a-z][a-z-]*)/) || [])[1] : here || '' });
    });
    return found;
  }
  /** Threads that were started since the last check, so you don't have to wait for the next one. */
  function findThreads() {
    var known = news().map(function (n) { return n.topic; }).concat(now.opened || []), found = {};
    if (!now.newest || !now.dots) return;
    listed().forEach(function (t) {
      var by = t.link.closest('.forum-topic').querySelector('.forum-topic-publisher a[href*="/user/"]');
      var who = by ? (by.pathname.match(/^\/user\/([A-Za-z0-9_]+)/) || ['', ''])[1] : '';
      if (t.id <= now.newest || !t.section || !follows(t.section) || known.indexOf(t.id) !== -1 || prefs.isHidden('forum', who)) return;
      found[t.id] = { topic: t.id, title: t.title, section: t.section, who: '', page: 1, post: 0, thread: true };
    });
    var list = Object.keys(found).map(function (id) { return found[id]; });
    if (!list.length) return;
    now.news = list.concat(now.news || []);
    app.postMessage('threads:' + JSON.stringify(list));
  }
  function highest() { return listed().reduce(function (top, t) { return Math.max(top, t.id); }, now.newest || 0); }

  /** The icon, the dots on this page, and a list of what is not on it. */
  function draw() {
    var all = news();
    if (item) {
      item.classList.toggle('bazaar-shell-new', all.length > 0);
      item.firstChild.title = all.length ? 'Forum, something new for you' : 'Forum';
      item.firstChild.setAttribute('aria-label', item.firstChild.title);
    }
    if (!onForum) return;
    document.querySelectorAll('.bazaar-shell-dot').forEach(function (dot) { dot.remove(); });
    var shown = {};
    listed().forEach(function (t) {
      var n = all.filter(function (one) { return one.topic === t.id; })[0];
      if (t.link.dataset.bazaarShellWas) { t.link.setAttribute('href', t.link.dataset.bazaarShellWas); delete t.link.dataset.bazaarShellWas; }
      if (!n) return;
      shown[t.id] = 1;
      t.link.prepend(newDot());
      t.link.dataset.bazaarShellWas = t.link.getAttribute('href');
      t.link.setAttribute('href', addressOf(n));
    });
    if (box) { box.remove(); box = null; }
    var rest = all.filter(function (n) { return !shown[n.topic]; }), top = document.querySelector('.forum-main .forum-heading');
    if (!/^\/forum\/?$/.test(path) || !top || !all.length) return;
    box = document.createElement('div');
    box.className = 'bazaar-shell-news';
    var head = document.createElement('div'), title = document.createElement('h3'), clear = document.createElement('button'), list = document.createElement('ul');
    title.textContent = rest.length ? 'New for you' : 'New for you, marked with a red dot below';
    clear.type = 'button';
    clear.textContent = 'Clear';
    clear.title = 'Take all red dots away';
    clear.addEventListener('click', function () { app.postMessage('forumclear:' + highest()); now.newest = highest(); now.news = []; draw(); });
    head.append(title, clear);
    rest.slice(0, 20).forEach(function (n) {
      var li = document.createElement('li'), a = document.createElement('a'), by = document.createElement('small');
      a.href = addressOf(n);
      a.append(newDot(), n.title);
      by.textContent = n.thread ? 'New thread' + (n.who ? ' by ' + n.who : '') : 'New post by ' + n.who;
      li.append(a, by);
      list.append(li);
    });
    box.append(head);
    if (rest.length) box.append(list);
    top.after(box);
  }
  function newDot() {
    var dot = document.createElement('span');
    dot.className = 'bazaar-shell-dot';
    dot.setAttribute('role', 'img');
    dot.setAttribute('aria-label', 'New');
    return dot;
  }

  // ---- following a section ------------------------------------------------------------------------
  function addFollow() {
    function add(place, id, name) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'button bazaar-shell-follow ' + (place.matches('a') ? 'forum-new-topic-button' : 'bazaar-shell-small');
      b.addEventListener('click', function (e) {
        e.preventDefault();
        var on = b.getAttribute('aria-pressed') !== 'true', list = now.sections || [], all = list.indexOf('*') !== -1;
        // The app keeps the list. This only draws it at once.
        if (id === '*') now.sections = on ? ['*'] : [];
        else if (all) now.sections = on ? list.filter(function (x) { return x !== '-' + id; }) : list.concat('-' + id);
        else now.sections = on ? list.concat(id) : list.filter(function (x) { return x !== id; });
        var from = highest();
        if (on) now.newest = Math.max(now.newest || 0, from); // counts from now on
        app.postMessage('section:' + id + ',' + (on ? 1 : 0) + ',' + from);
        drawFollow();
      });
      buttons.push({ b: b, id: id, name: name });
      if (place.matches('a')) place.before(b); // New Topic, so both stand together and wrap together
      else place.append(b);
    }
    var section = (path.match(/^\/forum\/([a-z][a-z-]*)\/?$/) || [])[1], heading = document.querySelector('.forum-main .forum-heading h2'), fresh = document.querySelector('a.forum-new-topic-button');
    if (/^\/forum\/?$/.test(path) && heading) {
      add(heading, '*', 'the whole forum');
      document.querySelectorAll('.forum-category .forum-category-title').forEach(function (title) {
        var a = title.querySelector('a[href*="/forum/"]'), id = a && (a.pathname.match(/^\/forum\/([a-z][a-z-]*)\/?$/) || [])[1];
        if (id) add(title, id, a.textContent.trim());
      });
    } else if (section && heading && (fresh || document.querySelector('.forum-main .forum-topic'))) add(fresh || heading, section, heading.textContent.trim());
    drawFollow();
  }
  function drawFollow() {
    buttons.forEach(function (one) {
      var on = one.id === '*' ? followsAll() : follows(one.id);
      one.b.textContent = one.id === '*' ? (on ? 'Following all' : 'Follow all') : on ? 'Following' : 'Follow';
      one.b.dataset.on = one.id === '*' ? 'Following all' : 'Following';
      one.b.setAttribute('aria-pressed', on);
      one.b.title = (on ? 'Stop following ' : 'Follow ') + one.name + (on ? '' : ' for new threads');
    });
  }

  /** From the app, when a check found something or you changed what you follow. */
  window.__bazaarShellForum = function (state) { Object.assign(now, state); drawFollow(); draw(); };
  document.addEventListener('DOMContentLoaded', function () {
    if (now.icon) addIcon();
    if (now.link) addLink();
    if (!app) return;
    var topic = numberOf(location);
    if (topic && document.querySelector('.forum-post')) { // you are reading it
      now.news = (now.news || []).filter(function (n) { return n.topic !== topic; });
      // With the newest post on this page, so no check alerts you about one you had in front of you.
      app.postMessage('topic:' + topic + ',' + Math.max.apply(null, [0].concat(Array.prototype.map.call(document.querySelectorAll('.forum-post[id^=post_]'), function (p) { return +p.id.slice(5) || 0; }))));
    }
    if (onForum && now.follow) addFollow();
    if (onForum) findThreads();
    draw();
  });
})();
