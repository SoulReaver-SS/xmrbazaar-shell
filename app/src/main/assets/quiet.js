// Keeps the site's red lines about a closed connection away, like "Websocket connection closed", while the chats come back by
// themselves anyway, see reconnect.js. When that has not worked after a while, the line shows after all.
//
// It works with the site's own functions, so in a browser it has to run among the page's own scripts.
//
// Expects prefs = {quietSocket: boolean, reconnect: boolean}. The extension only adds this file when both are on.
(function () {
  'use strict';
  if (window.top !== window || window.__bazaarShellQuiet || prefs.quietSocket === false || prefs.reconnect === false) return;
  window.__bazaarShellQuiet = true;
  var LINE = /web ?socket|no connection|connection closed/i, WAIT = 20000, held = {};
  /** Shows it later, unless the connection is back by then. Time in which you don't look at the page does not count. */
  function hold(id, show) {
    if (held[id]) { held[id].show = show; return; }
    document.dispatchEvent(new Event('bazaarshell-quiet')); // for the line on the screen, see tell.js
    var one = held[id] = { show: show, seconds: 0 };
    one.timer = setInterval(function () {
      if (document.hidden || !navigator.onLine || (one.seconds += 1000) < WAIT) return;
      clearInterval(one.timer);
      delete held[id];
      one.show();
    }, 1000);
  }
  function drop() { Object.keys(held).forEach(function (id) { clearInterval(held[id].timer); delete held[id]; }); }
  document.addEventListener('bazaarshell-reconnected', drop);

  document.addEventListener('DOMContentLoaded', function () { // the site's functions are there now
    var messenger = window.show_error, trollbox = window.trollbox_show_error;
    if (typeof messenger === 'function') window.show_error = function (how, id, text) {
      var self = this, all = arguments;
      if (how === 'show' && LINE.test(String(text))) hold(id, function () { messenger.apply(self, all); });
      else return messenger.apply(self, all);
    };
    if (typeof trollbox === 'function') window.trollbox_show_error = function (text) {
      if (LINE.test(String(text))) hold('trollbox', function () { trollbox(text); });
      else return trollbox(text);
    };
  });
})();
