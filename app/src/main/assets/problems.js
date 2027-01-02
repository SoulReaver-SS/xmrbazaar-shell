// Notices when something goes wrong on a page, for the log: an error in our own code, and a part of the site's page that other
// files here expect and that isn't there, which is how a change of the site shows. Nobody but the log hears of it.
//
// Expects prefs = {log: whether you keep a log}. Without one this does nothing.
// Other files say what they caught with the event bazaarshell-problem, detail: 'what|message'.
// In the app, among.js sends bazaarshell-error, detail: 'line|column|message', for the files that run among the site's scripts.
// Sends problem:{what, name, text, line, column, site: the line counts in those files} and missing:what.
(function () {
  'use strict';
  if (!app || !prefs.log || window.top !== window || window.__bazaarShellProblems) return;
  window.__bazaarShellProblems = true;
  /** In the app all of our code is one script that goes by this name. The extension hears of its own errors itself, see log.js. */
  var OURS = /bazaar-shell\.js:(\d+):(\d+)/;
  function tell(what, error, text, line, column, site) {
    var at = OURS.exec(String(error && error.stack || '')) || [0, line || 0, column || 0];
    app.postMessage('problem:' + JSON.stringify({ what: what, name: String(error && error.name || 'Error').slice(0, 40), text: String(error && error.message || text || '').slice(0, 300), line: +at[1], column: +at[2], site: !!site }));
  }
  window.addEventListener('error', function (e) {
    if (/bazaar-shell\.js/.test(e.filename || '')) tell('an error', e.error, e.message, e.lineno, e.colno);
  });
  window.addEventListener('unhandledrejection', function (e) {
    if (e.reason && OURS.test(String(e.reason.stack || ''))) tell('a promise that failed', e.reason);
  });

  // Trouble that our code caught and got over. An event, because in a browser some of it runs among the site's own scripts.
  document.addEventListener('bazaarshell-problem', function (e) {
    var said = String(e.detail).split('|');
    tell(said.shift().slice(0, 60), null, said.join('|'));
  });

  document.addEventListener('bazaarshell-error', function (e) {
    var said = String(e.detail).split('|');
    tell('an error among the scripts of the site', null, said.slice(2).join('|'), +said[0] || 0, +said[1] || 0, true);
  });

  /** Where: [what the page needs]. With a second part, only if that is there. */
  var PARTS = [
    [/./, '.header'],
    [/^\/$/, '.listings-product'],
    [/^\/listing\//, '.view-listing-publisher-username'],
    [/^\/user\/[^/]+\/?$/, '.view-profile-username'],
    [/^\/forum\/?$/, '.forum-category-title'],
    [/^\/forum\/topic\//, '.forum-post'],
    [/^\/forum\/topic\//, '.forum-post-username', '.forum-post'],
    [/^\/forum\/topic\//, '.forum-post-message-content', '.forum-post'],
    [/^\/messenger\//, '#messages_container'],
    [/./, '.listings-product-title', '.listings-product'],
    [/./, '.listings-product-user', '.listings-product'],
    [/./, '.trollbox-messages', '.trollbox'],
    [/./, '.trollbox-header', '.trollbox'],
    [/./, '.trollbox-message-username', '.trollbox-message'],
    [/./, '.trollbox-message-content', '.trollbox-message'],
  ];
  window.addEventListener('load', function () {
    setTimeout(function () {
      // Pages about a thing that is gone, and the site's own trouble, have none of it.
      if (/not found|error|maintenance/i.test(document.title) || /^\/(login|signup)/.test(location.pathname)) return;
      var gone = PARTS.filter(function (p) { return p[0].test(location.pathname) && (!p[2] || document.querySelector(p[2])) && !document.querySelector(p[1]); }).map(function (p) { return p[1]; });
      if (gone.length) app.postMessage('missing:' + gone.join(' '));
    }, 3000);
  });
})();
