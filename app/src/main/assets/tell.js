// Shows what the app just did, in one short line at the bottom left. Off until you turn it on under Dev, each
// kind by itself. It only ever says how many and what, never a name or a text.
//
// Expects prefs = {tells: booleans by kind, off unless true, paint: colors}.
(function () {
  'use strict';
  if (window.top !== window || window.__bazaarShellTell) return;
  var tells = prefs.tells || {}, paint = prefs.paint || {}, waiting = [], line = null, before = {};
  /** One after the other, each long enough to read. The same line twice in a row shows once. */
  function next() {
    var text = waiting[0];
    if (!text) { if (line) line.remove(); line = null; return; }
    if (!line) {
      line = document.createElement('div');
      line.id = 'bazaar-shell-tell';
      line.setAttribute('role', 'status');
      line.style.cssText = 'position:fixed;' + (prefs.trollboxPlace === 'left' ? 'right' : 'left') + ':12px;bottom:' + (prefs.music ? 100 : 64) + 'px;z-index:9998;max-width:min(340px,80vw);padding:9px 13px;pointer-events:none;' +
        'font:13px/1.4 system-ui,sans-serif;text-align:left;border:1px solid ' + (paint.border || '#555') + ';border-left:3px solid ' + (paint.link || '#f60') + ';border-radius:8px;' +
        'background:' + (paint.surface || '#222') + ';color:' + (paint.text || '#eee') + ';box-shadow:0 3px 14px rgba(0,0,0,.35)';
      document.body.append(line);
    }
    line.textContent = text;
    setTimeout(function () { waiting.shift(); next(); }, 4200);
  }
  window.__bazaarShellTell = function (kind, text) {
    if (!tells[kind] || !document.body || before[kind] === text && waiting.length) return;
    before[kind] = text;
    if (waiting.push(text) === 1) next();
  };
  // These two work with the site's own functions. In a browser they run among its scripts, where this can't be called.
  document.addEventListener('bazaarshell-reconnected', function () { window.__bazaarShellTell('reconnect', 'The site had closed the connection. Reconnected.'); });
  document.addEventListener('bazaarshell-read', function () { window.__bazaarShellTell('read', 'Told the site that you read this chat.'); });

  /** What is put away on this page, and why. Counted again when that changes, for example when you scroll or the trollbox fills up. */
  function countHidden() {
    var people = 0, stale = 0;
    document.querySelectorAll('.trollbox-message, .listings-product, .forum-topic, .forum-post, .comment, .review, .msg-convo').forEach(function (el) {
      if (getComputedStyle(el).display !== 'none' || el.style.display === 'none') return;
      if (el.classList.contains('bazaar-shell-stale')) stale++; else people++;
    });
    var said = [people && people + (people === 1 ? ' thing' : ' things') + ' by people you hide', stale && stale + (stale === 1 ? ' listing' : ' listings')].filter(Boolean);
    if (said.length) window.__bazaarShellTell('hidden', 'Hidden on this page: ' + said.join(' and ') + '.');
  }
  if (tells.hidden) window.addEventListener('load', function () {
    var last = -1;
    setInterval(function () {
      if (document.hidden) return;
      var now = document.querySelectorAll('.bazaar-shell-stale, .trollbox-message, .msg-convo').length;
      if (now !== last) { last = now; countHidden(); }
    }, 2000);
  });
})();
