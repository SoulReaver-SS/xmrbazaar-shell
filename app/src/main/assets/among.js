// Only where our code runs in a world of its own, see pageScripts() in MainActivity.kt. Then a few files still have to run among the
// site's scripts, and an error in them stays there. This passes it on to problems.js, with the event bazaarshell-error, detail: 'line|column|message'.
(function () {
  'use strict';
  if (window.top !== window || window.__bazaarShellAmong) return;
  window.__bazaarShellAmong = true;
  var OURS = /bazaar-shell-site\.js:(\d+):(\d+)/;
  function tell(line, column, text) { document.dispatchEvent(new CustomEvent('bazaarshell-error', { detail: [line || 0, column || 0, String(text).slice(0, 300)].join('|') })); }
  window.addEventListener('error', function (e) { if (/bazaar-shell-site\.js/.test(e.filename || '')) tell(e.lineno, e.colno, e.message); });
  window.addEventListener('unhandledrejection', function (e) {
    var at = e.reason && OURS.exec(String(e.reason.stack || ''));
    if (at) tell(at[1], at[2], e.reason.message);
  });
})();
