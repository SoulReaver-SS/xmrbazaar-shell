// The trollbox without what you don't want to read: messages with words you hide, and the same person posting the same text
// again. And it hands on what is new: to the saved chat, and for an alert when a message has a word you
// watch for or is by someone you follow there.
//
// Nothing is thrown away. A line above the messages says how many are hidden, and one press shows them. What counts as a
// repeat is remembered outside of the page, as a number for each text (see words.js). The page asks with those numbers, in one
// go for everything that arrived together. With the box closed it does nothing, unless you save the chat or wait for an alert.
//
// Expects app, the channel to the app, and prefs = {chat: {repeats: boolean, words: lines to hide, save: whether messages are
// saved, watch: lines to alert about, follows: whether you follow someone here. Who that is
// stays out of the page, so then every new message goes to the app, which knows}, isHidden: from browse.js}.
(function () {
  'use strict';
  var want = prefs.chat || {}, hides = want.repeats || (want.words || []).length > 0, hands = want.save || want.follows || (want.watch || []).length > 0;
  if (window.top !== window || window.__bazaarShellRepeats || !app || !(hides || hands)) return;
  window.__bazaarShellRepeats = true;
  var rules = globalThis.__bazaarShellWords, HIDDEN = 'bazaar-shell-said', WAITS = 'bazaar-shell-waits', ALL = 'bazaar-shell-said-all', WAIT = 800;
  var box, list, line = null, seen = new Set(), handed = new Set(), waiting = new Map(), timer = 0;
  var sheet = new CSSStyleSheet();
  sheet.replaceSync('html:not(.' + ALL + ') .' + HIDDEN + '{display:none!important}.' + ALL + ' .' + HIDDEN + '{opacity:.55}.' + WAITS + '{visibility:hidden}' +
    '#bazaar-shell-said-line{display:block;width:100%;margin:0;padding:5px 8px;background:none;border:0;color:inherit;font:inherit;font-size:13px;text-align:center;text-decoration:underline;opacity:.85;cursor:pointer}');
  document.adoptedStyleSheets = document.adoptedStyleSheets.concat(sheet);

  /** Whether you have it in front of you. */
  function open() { return !document.hidden && !box.classList.contains('trollbox-hide') && list.offsetParent !== null; }
  function fits(text, lines) { return (lines || []).some(function (one) { return rules.fits(text, one, true); }); }
  /** The text, with its line breaks. The site makes them <br>, and without them two words would stick together. */
  function words(el) { return Array.prototype.map.call(el.childNodes, function (n) { return n.nodeName === 'BR' ? '\n' : n.textContent; }).join(''); }
  /** Whether it is by someone you hide. Those have a rule of their own in browse.js, and are neither counted nor asked about. */
  function gone(name) { return prefs.isHidden('trollbox', name); }
  /** What a message says: {el, id, name, text, mine}. */
  function read(el) {
    var id = Number(el.getAttribute('data-msg-id')), name = el.querySelector('.trollbox-message-username a'), text = el.querySelector('.trollbox-message-content');
    return id > 0 && name && text ? { el: el, id: id, name: name.textContent.trim(), text: words(text), mine: el.classList.contains('trollbox-mine') } : null;
  }
  /** When it was sent, in seconds. The box shows the day without the year, so one that would be in the future is from last year. */
  function when(el) {
    var said = ((el.querySelector('.trollbox-message-date') || {}).textContent || '').trim(), now = new Date(), at = new Date(said.replace(/,/, ' ' + now.getFullYear() + ','));
    if (isNaN(at)) return Math.floor(now / 1000);
    if (at - now > 86400000) at.setFullYear(now.getFullYear() - 1);
    return Math.floor(at / 1000);
  }
  /** The line above the messages. */
  function label() {
    var n = Array.prototype.filter.call(list.querySelectorAll('.' + HIDDEN), function (el) { var m = read(el); return m && !gone(m.name); }).length, all = document.documentElement.classList.contains(ALL);
    if (!line) {
      if (!n) return;
      line = document.createElement('button');
      line.type = 'button';
      line.id = 'bazaar-shell-said-line';
      line.addEventListener('click', function () { document.documentElement.classList.toggle(ALL); label(); });
      list.before(line);
    }
    line.style.display = n ? '' : 'none';
    line.textContent = all ? 'Hide ' + n + ' again' : n + ' hidden. Show';
  }
  function hide(el) { el.classList.add(HIDDEN); }
  /** The ones nobody answered about in time show. */
  function late(ids) {
    ids.forEach(function (id) { var el = waiting.get(id); if (el) { el.classList.remove(WAITS); waiting.delete(id); } });
  }

  /** Everything that came since the last time. */
  function look() {
    timer = 0;
    var inFront = open(), all = inFront && hides || hands ? Array.prototype.map.call(list.querySelectorAll('.trollbox-message'), read).filter(Boolean) : [];
    if (inFront && hides) {
      var asks = [];
      all.forEach(function (m) {
        if (seen.has(m.id) || gone(m.name)) return;
        seen.add(m.id);
        m.el.classList.remove(WAITS);
        if (m.mine) return;
        if (fits(m.text, want.words)) return hide(m.el);
        var print = want.repeats ? rules.print(m.name, m.text) : 0;
        if (print) { asks.push([m.id, print]); m.el.classList.add(WAITS); waiting.set(m.id, m.el); }
      });
      if (asks.length) {
        asks.sort(function (a, b) { return a[0] - b[0]; }); // the first copy is the one that stays
        app.postMessage('said:' + JSON.stringify({ look: asks }));
        setTimeout(late, WAIT, asks.map(function (one) { return one[0]; }));
      }
      label();
    }
    if (!hands) return;
    var fresh = all.filter(function (m) { return !handed.has(m.id) && handed.add(m.id); });
    if (!fresh.length) return;
    var hits = fresh.filter(function (m) { return !m.mine && (want.follows || fits(m.text, want.watch)) && !fits(m.text, want.words); }).slice(-200);
    if (hits.length) app.postMessage('said:' + JSON.stringify({ front: inFront, newest: Math.max.apply(null, fresh.map(function (m) { return m.id; })),
      hits: hits.map(function (m) { return [m.id, m.name, m.text, rules.print(m.name, m.text), when(m.el)]; }) }));
    if (!want.save) return;
    // After a page loaded, most of it is saved already. So first only the numbers go.
    if (fresh.length > 8) app.postMessage('said:' + JSON.stringify({ have: fresh.map(function (m) { return m.id; }) })); else save(fresh);
  }
  function save(messages) {
    if (window.__bazaarShellTell) window.__bazaarShellTell('saved', 'Saved ' + messages.length + (messages.length === 1 ? ' trollbox message.' : ' trollbox messages.'));
    app.postMessage('said:' + JSON.stringify({ save: messages.map(function (m) { return [m.id, when(m.el), m.name, m.text]; }) }));
  }
  app.addEventListener('message', function (e) {
    var said = JSON.parse(e.data).said;
    if (!said) return;
    if (said.repeats) {
      said.repeats.forEach(function (id) { var el = waiting.get(id); if (el) hide(el); });
      late(said.asked);
      label();
    }
    if (said.need && said.need.length) save(Array.prototype.map.call(list.querySelectorAll('.trollbox-message'), read).filter(function (m) { return m && said.need.indexOf(m.id) >= 0; }));
  });
  /** Messages come one by one, so they are looked at together. Until then the new ones don't show, or a repeat would flash up. */
  function soon() {
    if (want.repeats && open()) list.querySelectorAll('.trollbox-message:not(.trollbox-mine)').forEach(function (el) {
      if (!seen.has(Number(el.getAttribute('data-msg-id'))) && el.hasAttribute('data-msg-id')) el.classList.add(WAITS);
    });
    if (!timer) timer = setTimeout(look, 60);
  }

  // Someone you hide or show again while the page is open.
  document.addEventListener('bazaarshell-people', function () { if (list) soon(); });

  document.addEventListener('DOMContentLoaded', function () {
    box = document.querySelector('.trollbox');
    list = document.getElementById('trollbox_messages');
    if (!box || !list) return;
    new MutationObserver(soon).observe(list, { childList: true });
    new MutationObserver(soon).observe(box, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener('visibilitychange', soon);
    soon();
  });
})();
