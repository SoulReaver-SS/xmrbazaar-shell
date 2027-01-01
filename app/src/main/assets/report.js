// Reports a listing to the site as inappropriate content with one press. A flag on the cards in lists, a button on the page
// of a listing, or both. It fills in the site's own form for that, in your name, after a few seconds to undo. Nothing is
// ever reported without your press.
//
// Expects prefs = {report: {cards, page: booleans, off unless true, wait: seconds to undo, black: the flag on cards is black
// in every theme, on unless false}, paint: colors}.
(function () {
  'use strict';
  var wish = prefs.report || {}, paint = prefs.paint || {};
  if (window.top !== window || window.__bazaarShellReport || !(wish.cards || wish.page)) return;
  window.__bazaarShellReport = true;
  var FLAG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M5 22V3"/><path d="M5 4h14l-3.500 4.700L19 13.500H5z"/></svg>';
  var WAIT = Math.max(3, wish.wait || 5) * 1000, RED = '#e0243a', open = [];

  /** How bright the cards are: 0 is black, 255 is white. */
  var card = (/^#(..)(..)(..)$/.exec(paint.surface || '') || [0, 'ff', 'ff', 'ff']).slice(1).map(function (c) { return parseInt(c, 16); });
  var bright = card[0] * 0.3 + card[1] * 0.59 + card[2] * 0.11, black = wish.black !== false;
  /** Black, or a gray on the darkest cards if you turned that off. */
  var ink = black || Math.max.apply(null, card) >= 40 ? '#000' : '#5b5b5b';
  // On a dark card black needs a thin light edge to be seen. It goes away while the flag is red.
  var edge = black && bright < 110 ? '.bazaar-shell-flag:not(:hover):not(:active):not(:focus-visible) svg{filter:' +
    ['1px 0', '-1px 0', '0 1px', '0 -1px'].map(function (at) { return 'drop-shadow(' + at + ' 0 rgba(255,255,255,.5))'; }).join(' ') + '}' : '';
  var sheet = new CSSStyleSheet();
  sheet.replaceSync(
    '.bazaar-shell-flag{all:unset;box-sizing:border-box;position:absolute;z-index:6;right:6px;top:32px;width:26px;height:26px;padding:4px;color:' + ink + ';cursor:pointer;touch-action:manipulation}' +
    '.bazaar-shell-flag svg{display:block;width:18px;height:18px}' + edge +
    '.bazaar-shell-flag:hover,.bazaar-shell-flag:active,.bazaar-shell-flag:focus-visible{color:' + RED + '}.bazaar-shell-flag:focus-visible{outline:2px solid currentColor;border-radius:5px}' +
    // In the site's List view a card is a thin row.
    '.listings-compressed .bazaar-shell-flag{position:static;order:9;margin:-4px 0;align-self:center}' +
    '.bazaar-shell-reporting{position:absolute;inset:0;z-index:8;display:flex;flex-direction:column;flex-wrap:wrap;gap:10px;align-items:center;justify-content:center;border-radius:inherit;' +
      'background:rgba(8,10,20,.88);color:#fff;font:600 15px/1.2 system-ui,sans-serif;text-align:center}' +
    '.bazaar-shell-reporting i{display:block;width:120px;height:3px;border-radius:2px;background:rgba(255,255,255,.25);overflow:hidden}' +
    '.bazaar-shell-reporting i::before{content:"";display:block;height:100%;background:' + RED + ';transform-origin:left;animation:bazaar-shell-wait var(--wait) linear forwards}' +
    '@keyframes bazaar-shell-wait{to{transform:scaleX(0)}}' +
    '.bazaar-shell-reporting button{all:unset;box-sizing:border-box;padding:7px 18px;border:1px solid #fff;border-radius:6px;font-size:14px;cursor:pointer}.bazaar-shell-reporting button:hover{background:rgba(255,255,255,.18)}' +
    '.listings-compressed .bazaar-shell-reporting{flex-direction:row;font-size:13px}.listings-compressed .bazaar-shell-reporting button{padding:2px 10px}' +
    '.bazaar-shell-report{display:inline-flex;align-items:center;gap:7px;min-height:34px;margin:4px 0 8px;font-size:14px}' +
    '.bazaar-shell-report button{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;gap:7px;padding:6px 10px;border:1px solid;border-radius:6px;opacity:.8;cursor:pointer}' +
    '.bazaar-shell-report button:hover,.bazaar-shell-report button:focus-visible{opacity:1;color:' + RED + '}.bazaar-shell-report svg{width:15px;height:15px}');
  document.adoptedStyleSheets = document.adoptedStyleSheets.concat(sheet);

  function loggedIn() { return !!document.querySelector('.header-nav-link-notifications'); }
  /** Your own name, from the link to your profile in the header. */
  function me() { var a = document.querySelector('.header-my-account a[href*="/user/"]'); return a ? nameIn(a) : ''; }
  function nameIn(a) { return ((a && a.pathname.match(/^\/user\/([A-Za-z0-9_]+)/)) || ['', ''])[1].toLowerCase(); }
  function pageOf(id) { return location.origin + '/report-listing/' + id + '/'; }

  /** The site's form for this listing, filled in. Null when there is none or it looks different than expected. */
  async function prepare(id) {
    var answer = await fetch(pageOf(id), { cache: 'no-store' });
    if (!answer.ok || answer.url.indexOf('/report-listing/' + id) === -1) return null;
    var doc = new DOMParser().parseFromString(await answer.text(), 'text/html');
    var form = Array.prototype.filter.call(doc.querySelectorAll('.main form'), function (f) { var a = f.querySelector('input[name=action]'); return a && a.value === 'report_listing'; })[0];
    if (!form || !form.querySelector('[name=report_reason][value=remove_inappropriate], [name=report_reason] option[value=remove_inappropriate]')) return null;
    var values = new URLSearchParams(new FormData(form));
    values.set('report_reason', 'remove_inappropriate');
    var target = new URL(form.getAttribute('action') || pageOf(id), pageOf(id));
    return target.origin === location.origin ? { url: target.href, values: values } : null;
  }

  /**
   * One report, from the press on. show says how it goes: 'waiting', 'sending', 'done', 'undone' or 'failed'.
   * Returns what takes it back.
   */
  function report(id, show) {
    var form = null, ended = false, ready = prepare(id).then(function (f) { form = f; return f; }, function () { return null; });
    var mine = { timer: setTimeout(send, WAIT), leave: function () { // you leave the page: it goes out now, without waiting for an answer
      if (ended || !form) return;
      ended = true;
      navigator.sendBeacon(form.url, form.values);
    } };
    async function send() {
      if (ended) return;
      ended = true;
      show('sending');
      var ok = false;
      try {
        if (await ready) {
          var answer = await fetch(form.url, { method: 'POST', body: form.values });
          var doc = new DOMParser().parseFromString(await answer.text(), 'text/html');
          ok = answer.ok && !/\/login/.test(answer.url) && !doc.querySelector('.main-error:not(.admin-warning)');
        }
      } catch (e) { document.dispatchEvent(new CustomEvent('bazaarshell-problem', { detail: 'sending a report|' + (e && e.message) })); }
      open.splice(open.indexOf(mine), 1);
      show(ok ? 'done' : 'failed');
    }
    open.push(mine);
    show('waiting');
    return function () {
      if (ended) return;
      ended = true;
      clearTimeout(mine.timer);
      open.splice(open.indexOf(mine), 1);
      show('undone');
    };
  }
  window.addEventListener('pagehide', function () { open.slice().forEach(function (one) { one.leave(); }); });

  // ---- on the cards -----------------------------------------------------------------------------
  function addFlag(card) {
    var link = card.querySelector('.listings-product-title a[href*="/listing/"]'), seller = card.querySelector('.listings-product-user a[href*="/user/"]');
    var id = link && (link.pathname.match(/^\/listing\/(\w+)/) || [])[1], mine = me();
    if (!id || card.querySelector('.bazaar-shell-flag') || mine && nameIn(seller) === mine) return;
    var flag = document.createElement('button');
    flag.type = 'button';
    flag.className = 'bazaar-shell-flag';
    flag.title = 'Report as inappropriate';
    flag.setAttribute('aria-label', flag.title);
    flag.innerHTML = FLAG;
    if (!card.querySelector('.listing-badge')) flag.style.top = '10px';
    flag.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (!loggedIn()) { location.href = pageOf(id); return; }
      var over = document.createElement('div'), undo = null;
      over.className = 'bazaar-shell-reporting';
      over.style.setProperty('--wait', WAIT + 'ms');
      over.innerHTML = '<span role="status">Reporting...</span><i></i><button type="button">Undo</button>';
      over.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); if (e.target.tagName === 'BUTTON') undo(); });
      card.append(over);
      over.lastChild.focus({ preventScroll: true });
      undo = report(id, function (state) {
        if (state === 'undone') over.remove();
        if (state === 'sending') { over.children[1].remove(); over.lastChild.remove(); }
        if (state === 'done') { over.firstChild.textContent = 'Reported'; setTimeout(function () { card.remove(); }, 1200); }
        if (state === 'failed') { over.remove(); location.href = pageOf(id); }
      });
    });
    card.append(flag);
  }
  function addFlags() {
    document.querySelectorAll('.listings-product').forEach(addFlag);
    // Right under the lock, wherever that is on this card. All places are read first, so that the page is only laid out once.
    Array.prototype.map.call(document.querySelectorAll('.bazaar-shell-flag:not([data-placed])'), function (flag) {
      var card = flag.parentElement, lock = card.closest('.listings-compressed') ? null : card.querySelector('.listing-badge'), c = card.getBoundingClientRect(), l = lock && lock.getBoundingClientRect();
      return [flag, l && l.height ? { top: l.bottom - c.top - 1, right: c.right - l.right + l.height / 2 - 13 } // its picture may not be there yet, but it is as wide as high
         : null];
    }).forEach(function (one) {
      one[0].dataset.placed = '';
      if (one[1]) { one[0].style.top = one[1].top.toFixed(1) + 'px'; one[0].style.right = Math.max(-4, one[1].right).toFixed(1) + 'px'; }
    });
  }

  // ---- on a listing's own page --------------------------------------------------------------------
  function addButton() {
    var id = (location.pathname.match(/^\/listing\/(\w+)\/?$/) || [])[1], place = document.querySelector('.view-listing-sidebar .view-listing-rating') || document.querySelector('.view-listing-sidebar .view-listing-price-xmr');
    var mine = me();
    if (!id || !place || !document.querySelector('.view-listing-report') || mine && nameIn(document.querySelector('.view-listing-publisher-username a')) === mine) return;
    var row = document.createElement('div'), undo = null;
    row.className = 'bazaar-shell-report';
    function idle() {
      row.innerHTML = '<button type="button">' + FLAG + 'Report as inappropriate</button>';
      row.firstChild.addEventListener('click', function () {
        if (!loggedIn()) { location.href = pageOf(id); return; }
        undo = report(id, function (state) {
          if (state === 'waiting') {
            row.innerHTML = '<span role="status">Reporting...</span><button type="button">Undo</button>';
            row.lastChild.addEventListener('click', function () { undo(); });
          }
          if (state === 'sending') row.lastChild.remove();
          if (state === 'done') row.firstChild.textContent = 'Reported';
          if (state === 'undone') idle();
          if (state === 'failed') location.href = pageOf(id);
        });
      });
    }
    idle();
    place.after(row);
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (wish.page) addButton();
    if (!wish.cards) return;
    addFlags();
    new MutationObserver(addFlags).observe(document.querySelector('.main') || document.body, { childList: true, subtree: true }); // more cards may come later
  });
})();
