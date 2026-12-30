// Listings without a photo get something nicer than the site's gray picture: a drawing for each kind of listing, in thin gray
// lines or in color, AilliA's cameras, plain black, or the static of an old TV. A new drawing is drawn by lot every time a
// page loads, and nothing is remembered.
// An offer you open stays as the site shows it.
//
// Expects app and prefs = {noPhoto: 'mini_dark', 'mini_light', 'dark', 'light', 'cameras', 'cameras_dark', 'black', 'static' or
// 'site' for the gray picture}. In the app the pictures have an address on the site that never leaves the phone. In a
// browser app.file gets them.
(function () {
  'use strict';
  var wish = prefs.noPhoto || 'site';
  if (window.top !== window || window.__bazaarShellPhotos || wish === 'site') return;
  window.__bazaarShellPhotos = true;
  var GRAY = '.listings-product-photo img[src$="/default_thumb.jpeg"]';
  var night = /dark/.test(wish), onlyCameras = /cameras/.test(wish), mini = /mini/.test(wish);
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
    if (mini) return 'mini_' + (kind === 'camera' ? 'sale' : kind) + (night ? '_night.svg' : '_light.svg'); // one for each kind
    var many = HOW_MANY[kind] || 4, n;
    do { n = 1 + Math.floor(Math.random() * many); } while (n === last[kind]);
    last[kind] = n;
    return kind + '_' + n + '_' + (night ? 'night' : 'light') + (kind === 'camera' ? '.webp' : '.svg');
  }
  /** Where the page finds a picture. */
  function addressOf(name) { return app && app.file ? app.file('photos/' + name) : Promise.resolve('/__bazaar-shell/photos/' + name); }

  /** Black, or the static of an old TV: one small picture of noise that jumps around, only where you can see it. */
  function plain(box) {
    if (!plain.ready) {
      plain.ready = true;
      var sheet = new CSSStyleSheet(), size = 180, css = '.bazaar-shell-plain{border-radius:10px;background:#000}';
      if (wish === 'static') {
        var canvas = document.createElement('canvas'), draw = canvas.getContext('2d'), noise;
        canvas.width = canvas.height = size;
        noise = draw.createImageData(size, size);
        for (var i = 0; i < noise.data.length; i += 4) {
          noise.data[i] = noise.data[i + 1] = noise.data[i + 2] = 24 + Math.floor(Math.pow(Math.random(), 1.7) * 150);
          noise.data[i + 3] = 255;
        }
        draw.putImageData(noise, 0, 0);
        css += '.bazaar-shell-plain{background:#333 url(' + canvas.toDataURL() + ');animation:bazaar-shell-static 1.2s step-end infinite}' +
          '@keyframes bazaar-shell-static{' + [0, 14, 28, 42, 57, 71, 85].map(function (at) { return at + '%{background-position:' + Math.floor(Math.random() * size) + 'px ' + Math.floor(Math.random() * size) + 'px}'; }).join('') + '}' +
          '@media(prefers-reduced-motion:reduce){.bazaar-shell-plain{animation:none}}';
      }
      sheet.replaceSync(css);
      document.adoptedStyleSheets = document.adoptedStyleSheets.concat(sheet);
    }
    if (box.classList.contains('bazaar-shell-plain')) return;
    box.classList.add('bazaar-shell-plain');
    count++;
  }

  function fill() {
    document.querySelectorAll(GRAY).forEach(function (img) {
      if (wish === 'black' || wish === 'static') { plain(img.closest('.listings-product-photo')); return; }
      var card = img.closest('.listings-product'), label = card && card.querySelector('.listings-product-category');
      var gray = img.src, kind = onlyCameras ? 'camera' : KINDS[label ? label.textContent.replace(/\s+/g, ' ').trim().toLowerCase() : ''] || 'camera';
      img.addEventListener('error', function () { cover.replaceSync(''); img.src = gray; }, { once: true });
      img.removeAttribute('src'); // so it is not found again
      count++;
      addressOf(drawOne(kind)).then(function (address) { img.src = address || gray; if (!address) cover.replaceSync(''); });
    });
    if (count && window.__bazaarShellTell) window.__bazaarShellTell('photos', count + (count === 1 ? ' listing' : ' listings') + ' without a photo got a picture.');
  }
  document.addEventListener('DOMContentLoaded', function () {
    fill();
    var main = document.querySelector('.main') || document.body; // the site may add more cards later
    new MutationObserver(function () { if (document.querySelector(GRAY)) fill(); }).observe(main, { childList: true, subtree: true });
  });
})();
