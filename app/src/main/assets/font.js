// The font you picked for a theme. The files come with the app, nothing is loaded from elsewhere. Addresses, codes, keys
// and what you type keep the site's font, so that no letter can be taken for another.
//
// Expects app and prefs = {font: one of the names below, or 'site'}. In the app the files have an address on the site that
// never leaves the phone. In a browser app.file gets them.
(function () {
  'use strict';
  if (window.top !== window || window.__bazaarShellFont || !document.adoptedStyleSheets) return;
  // The same as FONTS in settings/themes.js: the file, the name, what stands in for it, and its weights.
  var FONT = {
    inter: ['inter', 'Inter', 'system-ui, sans-serif', [400, 700]], literata: ['literata', 'Literata', 'Georgia, serif', [400, 700]],
    courier: ['courier-prime', 'Courier Prime', '"Courier New", monospace', [400, 700]], dossier: ['dossier', 'Dossier', '"Courier New", monospace', [400]],
    patrick: ['patrick-hand', 'Patrick Hand', 'cursive', [400]], comic: ['comic-neue', 'Comic Neue', '"Comic Sans MS", cursive', [400, 700]],
    jetbrains: ['jetbrains-mono', 'JetBrains Mono', 'Consolas, monospace', [400, 700]], terminal: ['terminal', 'Terminal', 'monospace', [400]], tech: ['tech', 'Tech', 'monospace', [400]],
    mainframe: ['mainframe', 'Mainframe', 'Consolas, monospace', [400, 700]], space: ['space', 'Space', 'Consolas, monospace', [400, 700]],
    hardware: ['hardware', 'Hardware', 'sans-serif', [400, 700]], cyberpunk: ['cyberpunk', 'Cyberpunk', 'sans-serif', [400, 700]],
    pixel: ['pixelify-sans', 'Pixelify Sans', 'monospace', [400, 700]], computer: ['home-computer', 'Home computer', 'monospace', [400]], arcade: ['arcade', 'Arcade', 'monospace', [400, 700]], dots: ['dot-matrix', 'Dot matrix', 'monospace', [400]]
  }[prefs.font];
  // How wide the letters of SAMPLE are on average, in parts of the text size. tools/fonts.py measures them and writes this line.
  var WIDE = {'arcade': [0.5322, 0.6152], 'comic-neue': [0.4337, 0.4388], 'courier-prime': [0.5498, 0.5498], 'cyberpunk': [0.4539, 0.4793], 'dossier': [0.4912], 'dot-matrix': [0.502], 'hardware': [0.4899, 0.4941], 'home-computer': [0.6201], 'inter': [0.4797, 0.4937], 'jetbrains-mono': [0.55, 0.55], 'literata': [0.4741, 0.5032], 'mainframe': [0.55, 0.55], 'patrick-hand': [0.3605], 'pixelify-sans': [0.4865, 0.5016], 'space': [0.562, 0.562], 'tech': [0.51], 'terminal': [0.4]};
  var SAMPLE = 'Browse a selection of boosted listings. Spend 0.5 XMR, 5 (357) Comments (6) Escrow or bond insurance. Hi, is the laptop still available? I can pay today and send it tomorrow. New listing, My sales, Messages, Member since July 2024';
  if (!FONT) return;
  window.__bazaarShellFont = true;
  /**
   * What lets a font take the same room as the site's own, so that nothing wraps, gets cut off or moves: letters that are as wide on average, in
   * ordinary and in bold text, and lines that are exactly as high. The site's font is another one on each system, so this measures it.
   */
  function fit(weight) {
    var c = document.createElement('canvas').getContext('2d'), own = WIDE[FONT[0]];
    c.font = weight + ' 100px Helvetica,Arial,sans-serif';
    var site = c.measureText(SAMPLE), wide = site.width / SAMPLE.length / 100, above = site.fontBoundingBoxAscent / 100, below = site.fontBoundingBoxDescent / 100;
    if (!(wide > .4 && wide < .56)) wide = weight > 400 ? .49 : .46; // a browser that does not say, so what it mostly is
    if (!(above > .7 && above < 1.2 && below > .1 && below < .5)) { above = .905; below = .212; }
    var size = Math.min(1.15, wide / (own[weight > 400 ? 1 : 0] || own[0])), part = function (x) { return (x / size * 100).toFixed(2) + '%'; };
    return { weight: String(weight), display: 'swap', sizeAdjust: (size * 100).toFixed(2) + '%', ascentOverride: part(above), descentOverride: part(below), lineGapOverride: part(above < .91 ? .033 : 0) }; // Arial has a gap between lines, the others don't
  }
  var family = '"Bazaar ' + FONT[1] + '", ' + FONT[2], sheet = new CSSStyleSheet();
  sheet.replaceSync('html body, html body *:not(input):not(textarea):not(select):not(code):not(pre):not(kbd):not(samp){font-family:' + family + '!important}' +
    // The bar at the bottom of a phone has only icons, set apart by spaces. A wider space breaks it into two lines.
    'html body .secondary-header,html body .secondary-header *{font-family:Helvetica,Arial,sans-serif!important}' +
    // The site shows these as one block to copy.
    'html body code,html body code *,html body pre,html body pre *,html body [style*="user-select"],html body .bazaar-shell-exact{font-family:monospace!important}');
  document.adoptedStyleSheets = document.adoptedStyleSheets.concat(sheet);
  FONT[3].forEach(function (weight) {
    var name = 'fonts/' + FONT[0] + '-' + weight + '.woff2';
    var source = app && app.file ? app.file(name).then(function (data) { return data ? Uint8Array.from(atob(data.split(',')[1]), function (c) { return c.charCodeAt(0); }).buffer : null; }) : Promise.resolve('url(/__bazaar-shell/' + name + ')');
    source.then(function (from) { return from && new FontFace('Bazaar ' + FONT[1], from, fit(weight)).load(); })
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
