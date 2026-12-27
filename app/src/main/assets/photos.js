// Listings without a photo get a drawing instead of the site's gray picture: one for each kind of listing, and
// AilliA's cameras for things on sale. A new one is drawn by lot every time a page loads, and nothing is remembered.
// An offer you open stays as the site shows it.
//
// Expects app and prefs = {noPhoto: 'dark', 'light', 'cameras', 'cameras_dark' or 'site' for the gray picture}. In the
// app the pictures have an address on the site that never leaves the phone. In a browser app.picture gets them.
(function () {
  'use strict';
  var wish = prefs.noPhoto || 'site';
  if (window.top !== window || window.__bazaarShellPhotos || wish === 'site') return;
  window.__bazaarShellPhotos = true;
  var GRAY = '.listings-product-photo img[src$="/default_thumb.jpeg"]';
  var night = /dark/.test(wish), onlyCameras = /cameras/.test(wish);
  // What the label on a card says, in the site's two languages, and which drawings go with it.
  var KINDS = {
    'buy': 'camera', 'comprar': 'camera', 'sell': 'sell', 'vender': 'sell', 'hire': 'hire', 'contratar': 'hire', 'work': 'work', 'trabajo': 'work',
    'business': 'business', 'empresa': 'business', 'auction': 'auction', 'subasta': 'auction', 'rent': 'rent', 'alquilar': 'rent', 'rent out': 'rent',
    'sell xmr': 'xmr', 'buy xmr': 'xmr', 'vender xmr': 'xmr', 'comprar xmr': 'xmr'
  };
  var HOW_MANY = { camera: 7 }, last = {}, count = 0;

  // The gray picture never shows, not even for a moment.
  var cover = new CSSStyleSheet();
  cover.insertRule(GRAY + '{visibility:hidden}');
  document.adoptedStyleSheets = document.adoptedStyleSheets.concat(cover);

  /** One of the drawings, but not the same one twice in a row. */
  function drawOne(kind) {
    var many = HOW_MANY[kind] || 4, n;
    do { n = 1 + Math.floor(Math.random() * many); } while (n === last[kind]);
    last[kind] = n;
    return kind + '_' + n + '_' + (night ? 'night' : 'light') + (kind === 'camera' ? '.webp' : '.svg');
  }
  /** Where the page finds a picture. */
  function addressOf(name) { return app && app.picture ? app.picture(name) : Promise.resolve('/__bazaar-shell/photo/' + name); }

  function fill() {
    document.querySelectorAll(GRAY).forEach(function (img) {
      var card = img.closest('.listings-product'), label = card && card.querySelector('.listings-product-category');
      var gray = img.src, kind = onlyCameras ? 'camera' : KINDS[label ? label.textContent.replace(/\s+/g, ' ').trim().toLowerCase() : ''] || 'camera';
      img.addEventListener('error', function () { cover.replaceSync(''); img.src = gray; }, { once: true });
      img.removeAttribute('src'); // so it is not found again
      count++;
      addressOf(drawOne(kind)).then(function (address) { img.src = address || gray; if (!address) cover.replaceSync(''); });
    });
    if (count && window.__bazaarShellTell) window.__bazaarShellTell('photos', count + (count === 1 ? ' listing' : ' listings') + ' without a photo got a drawing.');
  }
  document.addEventListener('DOMContentLoaded', function () {
    fill();
    var main = document.querySelector('.main') || document.body; // the site may add more cards later
    new MutationObserver(function () { if (document.querySelector(GRAY)) fill(); }).observe(main, { childList: true, subtree: true });
  });
})();
