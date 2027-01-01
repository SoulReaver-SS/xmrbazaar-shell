// Makes the Monero Map show its places again. The site puts all of them into one quoted text, and that eats a layer of
// backslashes. So a single backslash in anyone's text keeps the whole map from loading. The page still has the data as it
// was sent, and this reads it from there. Once the site repairs it, this never runs.
//
// It has to run among the page's own scripts, and before them. Expects prefs = {map: boolean, on unless false}.
(function () {
  'use strict';
  if (window.top !== window || prefs.map === false || !/^\/map(\/|$)/.test(location.pathname)) return;
  var parse = JSON.parse, open = "JSON.parse('";
  JSON.parse = function (text) {
    try { return parse.apply(this, arguments); } catch (e) {
      for (var i = 0; i < document.scripts.length; i++) {
        var code = document.scripts[i].textContent, from = code.indexOf(open), to = code.indexOf("')", from);
        if (from === -1 || to === -1) continue;
        try {
          var places = parse(code.slice(from + open.length, to));
          document.dispatchEvent(new Event('bazaarshell-map')); // for the line on the screen, see tell.js
          return places;
        } catch (again) { /* not this one */ }
      }
      throw e;
    }
  };
})();
