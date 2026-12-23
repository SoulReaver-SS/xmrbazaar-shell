// Decorations for the Christmas and Halloween themes. Nothing here can be tapped or gets in the way:
// taps go through, corner figures step aside while you scroll, and chats, orders and forms only
// keep the still parts.
//
// Expects window.__bazaarShellPrefs = {season: 'christmas' | 'halloween' | null, motion, light: booleans}.
(function () {
  'use strict';
  var prefs = window.__bazaarShellPrefs || {};
  if (window.top !== window || !prefs.season || window.__bazaarShellSeason) return;
  window.__bazaarShellSeason = true;
  var christmas = prefs.season === 'christmas';
  var calm = /^\/(messenger|order|new-|edit-|login|signup|my-|settings|dashboard)/.test(location.pathname);
  var moving = prefs.motion && !calm && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  var light = !!prefs.light;
  function random(a, b) { return a + Math.random() * (b - a); }

  // ---- drawings ------------------------------------------------------------------------------
  var DEER = '<g id="bz-deer" fill="none" stroke="#9a6a3f" stroke-linecap="round" stroke-linejoin="round">' +
    '<path stroke-width="10" d="M15 26Q24 23 35 25"/><path stroke-width="6.5" d="M36 24 43 14"/>' +
    '<path stroke-width="5.5" d="M43 13.5 50 16"/><path stroke-width="3.2" stroke="#e9dcc8" d="M10 22 6.5 19"/>' +
    '<path stroke-width="2.7" d="M36 29 46 32 45 39M33 30 40 37 36 42M14 29 7 35 0 35M17 30 12 38 5 42"/>' +
    '<path stroke-width="1.7" stroke="#d9bd94" d="M42 9.5Q41 4 36 0M41 5.5 45.500 .5M39.300 3 34 4.500"/></g>';
  var SANTA = '<svg viewBox="0 0 330 74" width="300" height="67">' +
    '<defs>' + DEER + '</defs>' +
    // reins, then three reindeer with the red nose in front
    '<path d="M84 40Q160 26 316 27" fill="none" stroke="#c9a24b" stroke-width="1.300"/>' +
    '<use href="#bz-deer" x="124" y="14"/><use href="#bz-deer" x="194" y="8"/><use href="#bz-deer" x="266" y="3"/>' +
    '<circle cx="319.500" cy="19.500" r="3.200" fill="#ff3b30"/><circle cx="319.500" cy="19.500" r="6.500" fill="#ff3b30" opacity=".3"/>' +
    // sack, Santa, sleigh
    '<path d="M12 44Q4 22 20 15Q15 9 22 8Q29 9 25 15Q42 24 38 44Z" fill="#7a5230"/>' +
    '<path d="M38 46Q38 24 52 23Q67 24 67 46Z" fill="#d7263d"/><path d="M38 40h29v4.500H38z" fill="#20140f"/>' +
    '<path d="M60 29 78 37" stroke="#d7263d" stroke-width="6.500" stroke-linecap="round"/><circle cx="80" cy="38" r="3.400" fill="#fff"/>' +
    '<circle cx="54" cy="17" r="7" fill="#f3c9a5"/><path d="M47 18Q48 30 56 30Q63 28 61.500 18Q55 22 47 18Z" fill="#fff"/>' +
    '<path d="M46 13Q48 3 58 5Q50 0 40 6Q37 9 38 13" fill="#d7263d"/><circle cx="38" cy="14" r="3" fill="#fff"/>' +
    '<path d="M46 14.500Q54 10 62 14" stroke="#fff" stroke-width="3.600" stroke-linecap="round" fill="none"/>' +
    '<path d="M2 32Q6 30 9 36L12 42H66Q78 42 82 32Q90 36 86 46Q82 58 68 58H22Q8 56 2 32Z" fill="#8c1c2b"/>' +
    '<path d="M9 40Q14 45 24 45H66Q76 45 82 36" fill="none" stroke="#e6b94f" stroke-width="2"/>' +
    '<path d="M4 68H80Q94 66 90 55M26 58V68M62 58V68" fill="none" stroke="#e6b94f" stroke-width="2.600" stroke-linecap="round"/></svg>';
  var SNOWMAN = '<svg viewBox="0 0 70 92" width="44" height="58"><g stroke="#b9cbdc" stroke-width="1.200">' +
    '<circle cx="35" cy="70" r="20" fill="#fdfefe"/><circle cx="35" cy="42" r="14.500" fill="#fdfefe"/><circle cx="35" cy="22" r="11" fill="#fdfefe"/></g>' +
    '<path d="M21 42 6 33M10 35.500 7 40M49 42 63 31M59 34 64 36.500" stroke="#6b4a2f" stroke-width="2.200" stroke-linecap="round" fill="none"/>' +
    '<path d="M24 31Q35 38 46 31L46.500 35.500Q35 42 23.500 35.500ZM41 36 47 50 41.500 51.500 37 38Z" fill="#d7263d"/>' +
    '<circle cx="31" cy="20" r="1.500"/><circle cx="39" cy="20" r="1.500"/><path d="M35 23 46 25.500 35 26.500Z" fill="#f28a1d"/>' +
    '<circle cx="35" cy="45" r="1.500"/><circle cx="35" cy="62" r="1.700"/><circle cx="35" cy="70" r="1.700"/>' +
    '<path d="M22 13.500H48V11H43V0H27V11H22Z" fill="#23232b" stroke="#565664" stroke-width=".8"/><path d="M27 7.500H43V11H27Z" fill="#2f8f4e"/></svg>';
  var BAT = '<svg viewBox="0 0 60 26" width="100%"><path d="M30 10C28 6 27 4 26 2L25.500 7C20 5 10 3 1 9C6 10 9 13 10 17C13 14 17 14 19 18C22 15 26 17 30 24' +
    'C34 17 38 15 41 18C43 14 47 14 50 17C51 13 54 10 59 9C50 3 40 5 34.500 7L34 2C33 4 32 6 30 10Z" fill="#4a3560" stroke="#8a6bb0" stroke-width=".7"/>' +
    '<circle cx="28" cy="9.500" r=".9" fill="#ffb347"/><circle cx="32" cy="9.500" r=".9" fill="#ffb347"/></svg>';
  var PUMPKIN = '<svg viewBox="0 0 80 70" width="50" height="44"><path d="M38 14Q36 5 44 2L48 5Q43 8 44 14Z" fill="#5b7a35"/>' +
    '<ellipse cx="20" cy="41" rx="17" ry="24" fill="#c95f0c"/><ellipse cx="60" cy="41" rx="17" ry="24" fill="#c95f0c"/>' +
    '<ellipse cx="30" cy="41" rx="16" ry="27" fill="#e87413"/><ellipse cx="50" cy="41" rx="16" ry="27" fill="#e87413"/><ellipse cx="40" cy="41" rx="13" ry="28" fill="#f58a26"/>' +
    '<g class="bz-glow" fill="#ffd54a"><path d="M19 36 27 25 34 37ZM46 37 53 25 61 36ZM37 44 40 38 43 44Z"/>' +
    '<path d="M14 46Q22 51 27 49L29 54 34 50.500H45L50 55 53 49.500Q59 50 66 46Q60 63 40 63Q20 63 14 46Z"/></g></svg>';
  function web() { // a corner cobweb: spokes from the corner, joined by sagging threads
    var d = '', spokes = [0, 22, 45, 68, 90].map(function (a) { return a * Math.PI / 180; });
    spokes.forEach(function (a) { d += 'M0 0L' + (Math.cos(a) * 118).toFixed(1) + ' ' + (Math.sin(a) * 118).toFixed(1); });
    [24, 44, 66, 90, 112].forEach(function (r) {
      for (var i = 0; i < 4; i++) {
        var m = (spokes[i] + spokes[i + 1]) / 2;
        d += 'M' + [Math.cos(spokes[i]) * r, Math.sin(spokes[i]) * r].map(function (v) { return v.toFixed(1); }).join(' ') +
          'Q' + [Math.cos(m) * r * 0.86, Math.sin(m) * r * 0.86, Math.cos(spokes[i + 1]) * r, Math.sin(spokes[i + 1]) * r]
            .map(function (v) { return v.toFixed(1); }).join(' ');
      }
    });
    return '<svg viewBox="0 0 120 120" width="104" height="104"><path d="' + d + '" fill="none" stroke="#d9cfe6" stroke-width="1" opacity=".42"/></svg>';
  }

  // ---- styles --------------------------------------------------------------------------------
  var CSS = '.bz{position:fixed;pointer-events:none;z-index:97;line-height:0;user-select:none}' +
    '.bz-corner{transition:opacity .3s}.bz-away{opacity:0}' +
    '@keyframes bz-twinkle{0%,100%{opacity:1}50%{opacity:.35}}' +
    '@keyframes bz-ride{from{transform:translate(-310px,6vh)}35%{transform:translate(28vw,0)}70%{transform:translate(68vw,3vh)}to{transform:translate(calc(100vw + 20px),-7vh)}}' +
    '@keyframes bz-flap{0%,100%{transform:scaleY(1)}50%{transform:scaleY(.45)}}' +
    '@keyframes bz-flicker{0%,100%{opacity:1}42%{opacity:.8}47%{opacity:.55}53%{opacity:.95}80%{opacity:.7}}' +
    (moving ? '.bz-bulb{animation:bz-twinkle 2.400s infinite}.bz-glow{animation:bz-flicker 2.800s infinite}' : '');

  function add(html, css, cls) {
    var el = document.createElement('div');
    el.className = 'bz ' + (cls || '');
    el.setAttribute('aria-hidden', 'true');
    el.style.cssText = css;
    el.innerHTML = html;
    document.body.appendChild(el);
    return el;
  }

  // ---- still parts ---------------------------------------------------------------------------
  function lights(top) {
    var COLORS = ['#ff4d4d', '#ffd24d', '#4ddb7c', '#5db8ff', '#ff8ad1'], step = 32, wire = '', bulbs = '';
    for (var x = 0, i = 0; x < innerWidth + step; x += step, i++) {
      var c = COLORS[i % COLORS.length], mid = x + step / 2;
      wire += (i ? '' : 'M0 1') + 'Q' + mid + ' 13 ' + (x + step) + ' 1';
      bulbs += '<g class="bz-bulb" style="animation-delay:-' + (i * 0.7 % 2.4).toFixed(1) + 's"><circle cx="' + mid + '" cy="13" r="7" fill="' + c + '" opacity=".22"/>' +
        '<ellipse cx="' + mid + '" cy="13" rx="3" ry="4.200" fill="' + c + '"/></g><rect x="' + (mid - 1.6) + '" y="6.500" width="3.200" height="3.500" fill="#3d4a3f"/>';
    }
    return add('<svg width="' + innerWidth + '" height="22"><path d="' + wire + '" fill="none" stroke="' + (light ? '#4b6b52' : '#5f7a66') +
      '" stroke-width="1.300"/>' + bulbs + '</svg>', 'left:0;right:0;top:' + top + 'px;overflow:hidden');
  }
  function snowCap(bottom) { // snow lying on the bottom bar
    var d = 'M0 12', w = innerWidth;
    for (var x = 0; x < w; x += 26) d += 'Q' + (x + 13) + ' ' + (x / 26 % 3 === 1 ? -5 : 0) + ' ' + (x + 26) + ' 7';
    return add('<svg width="' + w + '" height="12"><path d="' + d + 'V12Z" fill="#f4f9ff" stroke="#b9cbdc" stroke-width="' + (light ? 1 : 0) + '"/></svg>',
      'left:0;right:0;bottom:' + (bottom - 2) + 'px;overflow:hidden');
  }

  // ---- moving parts --------------------------------------------------------------------------
  function snow() {
    var canvas = document.createElement('canvas'), g = canvas.getContext('2d'), flakes = [], w, h, last = 0;
    canvas.className = 'bz';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'left:0;top:0;width:100vw;height:100vh;z-index:96';
    document.body.appendChild(canvas);
    function size() {
      var ratio = Math.min(devicePixelRatio || 1, 2);
      w = innerWidth; h = innerHeight;
      canvas.width = w * ratio; canvas.height = h * ratio;
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      while (flakes.length < Math.min(110, w * h / 6500)) {
        var r = random(0.8, 3);
        flakes.push({ x: random(0, w), y: random(0, h), r: r, v: 14 + r * 13, a: random(0, 6.3), s: random(0.4, 1.1) });
      }
    }
    size();
    addEventListener('resize', size);
    function frame(t) {
      if (document.hidden) { last = 0; return; } // restarted by visibilitychange
      requestAnimationFrame(frame);
      if (t - last < 30) return; // about 30 frames a second is plenty and easier on the battery
      var dt = last ? Math.min((t - last) / 1000, 0.1) : 0;
      last = t;
      g.clearRect(0, 0, w, h);
      g.fillStyle = light ? 'rgba(120,150,185,.6)' : 'rgba(255,255,255,.7)';
      flakes.forEach(function (f) {
        f.a += f.s * dt;
        f.y += f.v * dt;
        f.x += Math.sin(f.a) * 11 * dt;
        if (f.y > h + 4) { f.y = -4; f.x = random(0, w); }
        g.beginPath();
        g.arc(f.x, f.y, f.r, 0, 6.3);
        g.fill();
      });
    }
    requestAnimationFrame(frame);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) requestAnimationFrame(frame); });
  }
  function ride() {
    if (!document.hidden) {
      var el = add(SANTA, 'left:0;top:' + random(14, 34).toFixed(0) + 'vh;animation:bz-ride 15s linear both');
      el.addEventListener('animationend', function () { el.remove(); });
    }
    setTimeout(ride, random(50000, 90000));
  }
  function bats() {
    if (!document.hidden) {
      for (var i = 0, n = Math.random() < 0.25 ? 6 : 2; i < n; i++) {
        var size = random(20, 42), y = random(12, 55), toRight = Math.random() < 0.5;
        var el = add('<div style="animation:bz-flap ' + random(0.24, 0.4).toFixed(2) + 's infinite">' + BAT + '</div>',
          'left:0;top:0;width:' + size.toFixed(0) + 'px');
        var steps = [];
        for (var k = 0; k <= 6; k++) {
          var x = toRight ? k / 6 : 1 - k / 6;
          steps.push({ transform: 'translate(' + (x * 120 - 12).toFixed(1) + 'vw,' + (y + random(-9, 9)).toFixed(1) + 'vh)' });
        }
        el.animate(steps, { duration: random(6500, 11000), delay: random(0, 1800), fill: 'both', easing: 'linear' })
          .onfinish = el.remove.bind(el);
      }
    }
    setTimeout(bats, random(9000, 16000));
  }

  // ---- putting it up ---------------------------------------------------------------------------
  function start() {
    var style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);
    var header = document.querySelector('.header'), bar = document.querySelector('.secondary-header');
    var top = header ? Math.round(header.getBoundingClientRect().bottom) : 0;
    var bottom = bar && bar.offsetHeight ? bar.offsetHeight : 0;
    var still = [];
    function hang() {
      still.forEach(function (el) { el.remove(); });
      still = christmas ? [lights(top)].concat(bottom ? [snowCap(bottom)] : []) : [
        add(web(), 'left:0;top:' + top + 'px'),
        add(web(), 'right:0;top:' + top + 'px;transform:scaleX(-1)')
      ];
    }
    hang();
    var width = innerWidth;
    addEventListener('resize', function () { if (innerWidth !== width) { width = innerWidth; hang(); } });
    if (calm) return;

    var figure = add(christmas ? SNOWMAN : PUMPKIN, 'left:5px;bottom:' + (bottom + (christmas ? 6 : 4)) + 'px', 'bz-corner'), timer;
    addEventListener('scroll', function () {
      figure.classList.add('bz-away');
      clearTimeout(timer);
      timer = setTimeout(function () { figure.classList.remove('bz-away'); }, 1500);
    }, { passive: true });
    if (!moving) return;
    if (christmas) { snow(); setTimeout(ride, 3500); } else setTimeout(bats, 1200);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
