// The button for your own music, in the bottom corner where the trollbox is not. The app plays it, not the page, so it goes
// on from one page to the next. This only draws the button and says when you press it.
//
// Expects app, the channel to the app, and prefs = {music: {on: boolean}, or nothing without a file, trollboxPlace, paint: colors}.
(function () {
  'use strict';
  if (window.top !== window || window.__bazaarShellMusic || !app || !prefs.music) return;
  var on = prefs.music.on !== false, paint = prefs.paint || {}, button = null;
  var SPEAKER = '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"/>', WAVES = '<path d="M15 9.500a3.500 3.500 0 0 1 0 5M17.500 7a7 7 0 0 1 0 10"/>', CROSS = '<path d="M16 9.500l5 5M21 9.500l-5 5"/>';
  function draw() {
    button.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + SPEAKER + (on ? WAVES : CROSS) + '</svg>';
    button.title = on ? 'Stop the music' : 'Play your music';
    button.setAttribute('aria-label', button.title);
    button.setAttribute('aria-pressed', on);
  }
  /** From the app, when another page of the site turned it on or off. */
  window.__bazaarShellMusic = function (now) { on = !!now; if (button) draw(); };
  document.addEventListener('DOMContentLoaded', function () {
    button = document.createElement('button');
    button.type = 'button';
    button.id = 'bazaar-shell-music';
    var bar = innerWidth < 800 ? 52 : 12; // above the site's bar on a phone
    button.style.cssText = 'position:fixed;' + (prefs.trollboxPlace === 'left' ? 'right' : 'left') + ':12px;bottom:' + bar + 'px;z-index:190;box-sizing:border-box;width:38px;height:38px;margin:0;padding:8px;' +
      'border:1px solid ' + (paint.border || '#888') + ';border-radius:50%;background:' + (paint.surface || '#fff') + ';color:' + (paint.text || '#222') + ';opacity:.8;cursor:pointer;touch-action:manipulation';
    button.addEventListener('click', function () { on = !on; draw(); app.postMessage('music:' + (on ? 1 : 0)); });
    draw();
    document.body.append(button);
  });
})();
