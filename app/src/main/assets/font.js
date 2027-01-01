// The font you picked for a theme. The files come with the app, nothing is loaded from elsewhere. Addresses, codes, keys
// and what you type keep the site's font, so that no letter can be taken for another.
//
// Expects app and prefs = {font: one of the names below, or 'site'}. In the app the files have an address on the site that
// never leaves the phone. In a browser app.file gets them.
(function () {
  'use strict';
  if (window.top !== window || window.__bazaarShellFont || !document.adoptedStyleSheets) return;
  // The same as FONTS in settings/themes.js: the file, the name, what stands in for it, its weights, and its size, because letters that are all as wide as an m need more room.
  var FONT = {
    inter: ['inter', 'Inter', 'system-ui, sans-serif', [400, 700]], literata: ['literata', 'Literata', 'Georgia, serif', [400, 700]],
    courier: ['courier-prime', 'Courier Prime', '"Courier New", monospace', [400, 700], '92%'], jetbrains: ['jetbrains-mono', 'JetBrains Mono', 'Consolas, monospace', [400, 700], '88%'],
    patrick: ['patrick-hand', 'Patrick Hand', 'cursive', [400]], comic: ['comic-neue', 'Comic Neue', '"Comic Sans MS", cursive', [400, 700]], pixel: ['pixelify-sans', 'Pixelify Sans', 'monospace', [400, 700]]
  }[prefs.font];
  if (!FONT) return;
  window.__bazaarShellFont = true;
  var family = '"Bazaar ' + FONT[1] + '", ' + FONT[2], sheet = new CSSStyleSheet();
  sheet.replaceSync('html body, html body *:not(input):not(textarea):not(select):not(code):not(pre):not(kbd):not(samp){font-family:' + family + '!important}' +
    // The bar at the bottom of a phone has only icons, set apart by spaces. A wider space breaks it into two lines.
    'html body .secondary-header,html body .secondary-header *{font-family:Helvetica,Arial,sans-serif!important}' +
    // These have a fixed width, and cut off what does not fit.
    (/courier|jetbrains|pixel|literata/.test(prefs.font) ? 'html body .homepage-subcategories-icons-name{font-size:10px!important;letter-spacing:-.4px}' : '') +
    // The site shows these as one block to copy.
    'html body code,html body code *,html body pre,html body pre *,html body [style*="user-select"],html body .bazaar-shell-exact{font-family:monospace!important}');
  document.adoptedStyleSheets = document.adoptedStyleSheets.concat(sheet);
  FONT[3].forEach(function (weight) {
    var name = 'fonts/' + FONT[0] + '-' + weight + '.woff2';
    var source = app && app.file ? app.file(name).then(function (data) { return data ? Uint8Array.from(atob(data.split(',')[1]), function (c) { return c.charCodeAt(0); }).buffer : null; }) : Promise.resolve('url(/__bazaar-shell/' + name + ')');
    source.then(function (from) { return from && new FontFace('Bazaar ' + FONT[1], from, { weight: String(weight), display: 'swap', sizeAdjust: FONT[4] || '100%' }).load(); })
      .then(function (face) { if (face) document.fonts.add(face); }).catch(function (e) { document.dispatchEvent(new CustomEvent('bazaarshell-problem', { detail: 'loading the font of a theme|' + (e && e.message) })); });
  });

  // Addresses, keys and codes in normal text: one long word without a break, or an encrypted message.
  var EXACT = /(^|[^A-Za-z0-9])(?=[A-Za-z0-9]*\d)(?=[A-Za-z0-9]*[A-Za-z])[A-Za-z0-9]{24,}|-----BEGIN PGP/;
  function mark(root) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      var box = walker.currentNode.parentElement;
      if (walker.currentNode.data.length > 23 && box && !/^(SCRIPT|STYLE|TEXTAREA)$/.test(box.tagName) && EXACT.test(walker.currentNode.data)) box.classList.add('bazaar-shell-exact');
    }
  }
  document.addEventListener('DOMContentLoaded', function () {
    mark(document.body);
    new MutationObserver(function (changes) {
      changes.forEach(function (change) { change.addedNodes.forEach(function (node) { if (node.nodeType === 1) mark(node); else if (node.parentElement) mark(node.parentElement); }); });
    }).observe(document.body, { childList: true, subtree: true });
  });
})();
