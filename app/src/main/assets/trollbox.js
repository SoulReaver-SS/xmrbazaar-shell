// The trollbox over the whole screen: a button in its header, back shrinks it again. Also which side of the page it is on, and
// how much of the page shines through it.
//
// Expects app, the channel to the app, and prefs = {trollboxFull: opens large by itself, trollboxPlace: 'left', 'middle' or
// 'right', trollboxClear: 0 is solid, 100 has no background, paint: colors}.
(function () {
  'use strict';
  if (window.top !== window || window.__bazaarShellTrollbox) return;
  var FULL = 'bazaar-shell-trollbox-full', GROW = 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', SHRINK = 'M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5';
  var sheet = new CSSStyleSheet(), box, button;
  sheet.replaceSync('.' + FULL + ' .trollbox:not(.trollbox-hide){left:0!important;top:0!important;right:0!important;bottom:0!important;width:auto!important;height:auto!important;' +
    'max-width:none!important;max-height:none!important;display:flex!important;flex-direction:column;border-radius:0!important;z-index:300!important;box-sizing:border-box}' +
    '.' + FULL + ' .trollbox:not(.trollbox-hide)>*{flex:none}' +
    '.' + FULL + ' .trollbox:not(.trollbox-hide) .trollbox-messages{flex:1 1 auto!important;height:auto!important;max-height:none!important;min-height:0}' +
    '.' + FULL + '{overflow:hidden}' +
    // The site's X is about as wide as its letter. A finger needs more, up to the edges of the bar.
    '.trollbox.trollbox-show .trollbox-close{min-width:46px;margin:-6px -6px -6px 0!important;padding:6px 0!important;text-align:center!important;font-size:16px!important;line-height:19px!important}');
  /** One more rule. */
  function rule(text) { sheet.insertRule(text, sheet.cssRules.length); }
  var SMALL = 'html:not(.' + FULL + ') .trollbox', place = prefs.trollboxPlace;
  if (place === 'left') rule(SMALL + '{left:0;right:auto!important}');
  if (place === 'middle') rule(SMALL + '{left:50%;right:auto!important;transform:translateX(-50%)}');
  // On lists of listings the site has a bar with page numbers along the bottom edge, and lifts the box above it to keep the button in
  // its right corner free. On the left and in the middle the box stays where it is on every other page, and what was under it in the
  // bar moves over. A narrow window has no room for that, so there the lift stays.
  if (place === 'left' || place === 'middle') {
    rule('@media (min-width:1000px){' + SMALL + '{bottom:0!important}}');
    rule('@media (min-width:1000px){.current-search .pagination' + (place === 'left' ? '{padding-left:215px!important}}' : ' .pagination-page-num{position:relative!important;left:-225px!important}}'));
  }
  // Only the backgrounds, also while you press it or write in it. Over the whole screen it is solid.
  var clear = Math.max(0, Math.min(100, prefs.trollboxClear || 0)), paint = prefs.paint || {};
  function glass(color, left) {
    var c = /^#(..)(..)(..)$/.exec(color) || [0, 'ff', 'ff', 'ff'];
    return 'rgba(' + [1, 2, 3].map(function (i) { return parseInt(c[i], 16); }).join(',') + ',' + left + ')';
  }
  if (clear) {
    var left = 1 - clear / 100, back = glass(paint.surface, left);
    rule(SMALL + '{background:' + back + '!important;border-color:' + glass(paint.fill, 1 - clear / 125) + '!important}');
    rule(SMALL + ' .trollbox-header{background:' + glass(paint.fill, left) + '!important}');
    // What lies on the box itself needs no background of its own.
    rule(SMALL + ' .trollbox-messages-mod,' + SMALL + ' .trollbox-messages,' + SMALL + ' .trollbox-send-content{background:transparent!important}');
    // A thin edge around the letters keeps them readable on whatever is behind.
    if (clear > 30) {
      var edge = glass(paint.surface, 1);
      rule(SMALL + ' .trollbox-messages,' + SMALL + ' .trollbox-messages-mod{text-shadow:0 0 2px ' + edge + ',0 0 2px ' + edge + ',0 0 3px ' + edge + ',0 0 4px ' + edge + '}');
      rule(SMALL + ' .trollbox-header{text-shadow:0 0 2px #000,0 0 3px #000,0 0 3px #000}');
    }
  }
  document.adoptedStyleSheets = document.adoptedStyleSheets.concat(sheet);

  function open() { return !!box && !box.classList.contains('trollbox-hide'); }
  function full() { return document.documentElement.classList.contains(FULL); }
  /** Makes it fill the screen, or small again. */
  function set(on) {
    if (on === full()) return;
    document.documentElement.classList.toggle(FULL, on);
    draw();
    if (app) app.postMessage('full:' + (on ? 1 : 0));
    // Stay at the newest message while the box changes size.
    var list = box && box.querySelector('.trollbox-messages');
    if (list) list.scrollTop = list.scrollHeight;
  }
  /** The arrows in its bar, only while it is open. */
  function draw() {
    if (!button) return;
    button.style.display = open() ? 'inline-block' : 'none';
    button.firstChild.firstChild.setAttribute('d', full() ? SHRINK : GROW);
    button.setAttribute('aria-label', full() ? 'Make the trollbox small again' : 'Trollbox over the whole screen');
  }
  // From the app: the back button, and "Trollbox" in the menu.
  window.__bazaarShellTrollbox = function (on) {
    // The site only shows it once it is connected.
    if (!box || on && getComputedStyle(box).display === 'none') return false;
    if (on && !open()) box.querySelector('.trollbox-header').click();
    if (!on) set(false); else setTimeout(function () { if (open()) set(true); }, 60);
    return true;
  };

  /** An alert about a message leads here. The box only shows once it is connected, so this waits for that, ten seconds at most. */
  function fromAlert() {
    if (location.hash !== '#trollbox') return;
    history.replaceState(history.state, '', location.pathname + location.search);
    var tries = 50;
    (function wait() {
      if (box && getComputedStyle(box).display !== 'none') { if (!open()) box.querySelector('.trollbox-header').click(); } else if (tries--) setTimeout(wait, 200);
    })();
  }
  window.addEventListener('hashchange', fromAlert);

  document.addEventListener('DOMContentLoaded', function () {
    box = document.querySelector('.trollbox');
    fromAlert();
    var close = box && box.querySelector('.trollbox-close');
    if (!close) return;
    button = document.createElement('span');
    button.id = 'bazaar-shell-full';
    button.setAttribute('role', 'button');
    button.tabIndex = 0;
    button.innerHTML = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:middle"><path/></svg>';
    button.style.cssText = 'float:right;padding:6px 14px;margin:-6px 0;cursor:pointer;line-height:1';
    button.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); set(!full()); }, true);
    close.after(button); // both float to the right, so the X keeps its corner and this one sits left of it
    // The site listens on the whole bar, not on the X. Browsers move a finger's tap to the nearest thing that
    // listens, which would be the button above, so the X has to listen too. The bar then does the closing.
    close.addEventListener('click', function () {});
    var was = open();
    new MutationObserver(function () {
      var now = open();
      if (now === was) return;
      was = now;
      if (!now) set(false); else if (prefs.trollboxFull) set(true);
      draw();
    }).observe(box, { attributes: true, attributeFilter: ['class'] });
    if (was && prefs.trollboxFull) set(true);
    draw();
  });
})();
