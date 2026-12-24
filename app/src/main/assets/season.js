// What moves in the themes that are more than colors. Nothing here can be tapped or gets in the way:
// taps go through, corner figures step aside while you scroll, and chats, orders and forms only keep
// the still parts.
//
// Expects theme, ART from the theme's own art file, and prefs = {season: 'christmas' | 'halloween' |
// 'matrix' | 'anonymous' | 'robot' | 'silkroad' | 'onion' | null, light: boolean, look: see Look.kt, false for off}.
(function () {
  'use strict';
  var look = prefs.look || {};
  if (window.top !== window || !prefs.season || window.__bazaarShellSeason) return;
  window.__bazaarShellSeason = true;
  var calm = /^\/(messenger|order|new-|edit-|login|signup|my-|settings|dashboard)/.test(location.pathname);
  // These themes move even when Android's own animations are off. Whoever picks snow gets snow.
  var light = !!prefs.light;
  function random(a, b) { return a + Math.random() * (b - a); }
  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }

  // ---- drawings ------------------------------------------------------------------------------
  var DEER = '<g id="bz-deer" fill="none" stroke="#9a6a3f" stroke-linecap="round" stroke-linejoin="round">' +
    '<path stroke-width="10" d="M15 26Q24 23 35 25"/><path stroke-width="6.5" d="M36 24 43 14"/>' +
    '<path stroke-width="5.5" d="M43 13.5 50 16"/><path stroke-width="3.2" stroke="#e9dcc8" d="M10 22 6.5 19"/>' +
    '<path stroke-width="2.7" d="M36 29 46 32 45 39M33 30 40 37 36 42M14 29 7 35 0 35M17 30 12 38 5 42"/>' +
    '<path stroke-width="1.7" stroke="#d9bd94" d="M42 9.5Q41 4 36 0M41 5.5 45.500 .5M39.300 3 34 4.500"/></g>';
  var SANTA = '<svg viewBox="0 0 330 74" width="350" height="78">' +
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
  var SNOWMAN = '<svg viewBox="0 0 70 92" width="50" height="66"><g stroke="#b9cbdc" stroke-width="1.200">' +
    '<circle cx="35" cy="70" r="20" fill="#fdfefe"/><circle cx="35" cy="42" r="14.500" fill="#fdfefe"/><circle cx="35" cy="22" r="11" fill="#fdfefe"/></g>' +
    '<path d="M21 42 6 33M10 35.500 7 40M49 42 63 31M59 34 64 36.500" stroke="#6b4a2f" stroke-width="2.200" stroke-linecap="round" fill="none"/>' +
    '<path d="M24 31Q35 38 46 31L46.500 35.500Q35 42 23.500 35.500ZM41 36 47 50 41.500 51.500 37 38Z" fill="#d7263d"/>' +
    '<circle cx="31" cy="20" r="1.500"/><circle cx="39" cy="20" r="1.500"/><path d="M35 23 46 25.500 35 26.500Z" fill="#f28a1d"/>' +
    '<circle cx="35" cy="45" r="1.500"/><circle cx="35" cy="62" r="1.700"/><circle cx="35" cy="70" r="1.700"/>' +
    '<path d="M22 13.500H48V11H43V0H27V11H22Z" fill="#23232b" stroke="#565664" stroke-width=".8"/><path d="M27 7.500H43V11H27Z" fill="#2f8f4e"/></svg>';
  var TREE = '<svg viewBox="0 0 90 112" width="72" height="90"><path d="M40 92h10v14H40z" fill="#5b3d25"/>' +
    '<path d="M45 12 68 44H57L77 68H64L84 96H6L26 68H13L33 44H22Z" fill="#1f6b3f"/><path d="M45 12 33 44H45L26 68H45L6 96H45Z" fill="#2a8450"/>' +
    '<g fill="none" stroke="#f2d98b" stroke-width="1.400" opacity=".85"><path d="M34 40Q48 48 60 37"/><path d="M25 65Q46 75 69 60"/><path d="M16 90Q46 100 77 84"/></g>' +
    '<g fill="#f4f9ff"><path d="M45 12 53 23Q49 21 46 24Q42 21 37 23Z"/><path d="M57 44 65 53Q58 50 54 54Q56 48 52 44ZM33 44 25 53Q32 50 35 53Q34 48 38 44Z" opacity=".9"/><path d="M64 68 72 78Q64 75 60 79Q61 72 58 68ZM26 68 18 78Q26 75 30 78Q29 72 32 68Z" opacity=".9"/></g>' +
    '<g class="bz-bulbs"><circle class="bz-bulb" cx="38" cy="36" r="2.600" fill="#ff5b5b"/><circle class="bz-bulb" cx="50" cy="42" r="2.600" fill="#ffd24d" style="animation-delay:-.7s"/>' +
    '<circle class="bz-bulb" cx="33" cy="60" r="2.800" fill="#5db8ff" style="animation-delay:-1.300s"/><circle class="bz-bulb" cx="58" cy="62" r="2.800" fill="#ff8ad1" style="animation-delay:-.4s"/>' +
    '<circle class="bz-bulb" cx="24" cy="87" r="3" fill="#ffd24d" style="animation-delay:-1.900s"/><circle class="bz-bulb" cx="46" cy="82" r="3" fill="#ff5b5b" style="animation-delay:-1s"/><circle class="bz-bulb" cx="68" cy="88" r="3" fill="#6fe39a" style="animation-delay:-.2s"/></g>' +
    '<path class="bz-glow" d="M45 0 48 8.500 57 8.700 50 14 52.500 22.500 45 17.500 37.500 22.500 40 14 33 8.700 42 8.500Z" fill="#ffd84a"/>' +
    '<g><path d="M8 98h20v13H8z" fill="#c22f3d"/><path d="M16 98h4v13h-4zM8 102.500h20v3H8z" fill="#ffe08a"/><path d="M62 96h19v15H62z" fill="#2f6fc2"/><path d="M69.500 96h4v15h-4zM62 101.500h19v3H62z" fill="#fff"/><path d="M30 102h12v9H30z" fill="#e9b13b"/><path d="M34.800 102h2.500v9h-2.500z" fill="#c22f3d"/></g></svg>';
  var HAT = '<svg viewBox="0 0 40 30" width="23" height="17"><path d="M5 23Q8 5 22 3Q35 3 38 17Q32 12 29 14Q31 19 31 23Z" fill="#d7263d"/>' +
    '<path d="M22 3Q31 6 29 14Q26 9 18 9Z" fill="#a81b2e"/><circle cx="37" cy="18" r="3.600" fill="#fff"/><rect x="2" y="20" width="32" height="8" rx="4" fill="#fff"/></svg>';
  function present() {
    var c = pick([['#c22f3d', '#ffe08a'], ['#2f6fc2', '#ffffff'], ['#2a8450', '#ffd24d'], ['#e9b13b', '#c22f3d']]);
    return '<svg viewBox="0 0 30 30" width="24" height="24"><path d="M15 9Q7 0 5 5T15 9Q23 0 25 5T15 9Z" fill="none" stroke="' + c[1] + '" stroke-width="2.200"/>' +
      '<path d="M3 9h24v20H3z" fill="' + c[0] + '"/><path d="M12.500 9h5v20h-5zM3 16h24v4.500H3z" fill="' + c[1] + '"/></svg>';
  }
  // Ice ferns growing out of a corner.
  function frost() {
    var d = '';
    function branch(x, y, angle, length, depth) {
      var ex = x + Math.cos(angle) * length, ey = y + Math.sin(angle) * length;
      d += 'M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'L' + ex.toFixed(1) + ' ' + ey.toFixed(1);
      if (depth) for (var t = 0.3; t < 1; t += 0.16) [-1, 1].forEach(function (side) {
        branch(x + (ex - x) * t, y + (ey - y) * t, angle + side * 0.95, length * (1 - t) * 0.42 + 3, depth - 1);
      });
    }
    [4, 24, 45, 66, 86].forEach(function (a, i) { branch(0, 0, a * Math.PI / 180, [104, 66, 84, 60, 96][i] + random(-8, 8), 2); });
    return '<svg viewBox="0 0 120 120" width="118" height="118"><path d="' + d + '" fill="none" stroke="' + (light ? '#7fa6cc' : '#e8f5ff') + '" stroke-width=".8" stroke-linecap="round" opacity=".5"/></svg>';
  }
  var BAT = '<svg viewBox="0 0 60 26" width="100%"><path d="M30 10C28 6 27 4 26 2L25.500 7C20 5 10 3 1 9C6 10 9 13 10 17C13 14 17 14 19 18C22 15 26 17 30 24' +
    'C34 17 38 15 41 18C43 14 47 14 50 17C51 13 54 10 59 9C50 3 40 5 34.500 7L34 2C33 4 32 6 30 10Z" fill="#2b1840" stroke="#a77be0" stroke-width=".7"/>' +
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

  // One gravestone fits beside the tree on a phone, so they take turns. Wide screens show all three.
  var STONES = [[['RIP', 32, 17], ['2 XMR', 54, 13], ['sent w/o', 71, 12], ['escrow', 86, 12]],
    [['HERE LIES', 38, 12], ['a 5\u2605 seller', 60, 13], ['(1 review)', 80, 12]], [['RIP', 32, 17], ['"finalize', 56, 13], ['early pls"', 73, 13]]];
  function graves(count) {
    var first = Math.floor(Math.random() * 3), stones = '';
    for (var i = 0; i < count; i++) {
      var x = 92 + i * 92, tilt = [-3, 2, 5][i], h = 112;
      stones += '<g transform="rotate(' + tilt + ' ' + (x + 41) + ' 150)"><path d="M' + x + ' 150V' + (150 - h + 41) + 'a41 41 0 0 1 82 0V150Z" fill="#251b33" stroke="#4d3f63" stroke-width="2"/>' +
        STONES[(first + i) % 3].map(function (l) { return '<text x="' + (x + 41) + '" y="' + (150 - h + l[1]) + '" font-size="' + l[2] + '">' + l[0] + '</text>'; }).join('') + '</g>';
    }
    var w = 96 + count * 92;
    return '<svg viewBox="0 0 ' + w + ' 156" width="' + Math.round(w * 0.78) + '" height="122">' +
      '<g fill="none" stroke="#0d0714" stroke-linecap="round"><g stroke="#3a2a4d" stroke-width="1"></g><path stroke-width="11" d="M36 152C40 122 32 96 40 66"/><path stroke-width="7" d="M40 68C45 46 38 32 46 12"/>' +
      '<path stroke-width="5" d="M40 72C58 60 70 54 82 34M42 54C28 44 18 40 6 26"/><path stroke-width="2.500" d="M82 34C86 26 92 24 98 18M68 50C74 54 82 54 90 52M18 38C12 42 6 42 0 40M46 14C50 6 54 4 58 0M45 22C38 12 36 8 34 2M56 60C58 50 56 44 60 36"/></g>' +
      '<g class="bz-peek"><circle cx="35" cy="104" r="1.500" fill="#ffd84a"/><circle cx="39.500" cy="104" r="1.500" fill="#ffd84a"/></g>' +
      '<g text-anchor="middle" font-family="Georgia,serif" font-weight="bold" fill="#c3b6dc">' + stones + '</g>' +
      '<path fill="#0d0714" d="M0 156V150C40 142 70 149 110 146C150 143 200 150 ' + w + ' 145V156Z"/></svg>';
  }
  var PERCH = '<svg viewBox="0 0 300 70" width="210" height="49"><g fill="none" stroke="#1c1029" stroke-linecap="round"><path stroke-width="10" d="M310 22C240 27 170 18 100 30"/>' +
    '<path stroke-width="5" d="M100 30C76 34 54 31 30 38"/><path stroke-width="3" d="M160 22C148 10 134 5 120 3M216 24C228 35 240 41 256 44M70 33C60 44 50 49 38 54"/></g></svg>';

  // ---- styles --------------------------------------------------------------------------------
  var CSS = '.bz{position:fixed;pointer-events:none;z-index:97;line-height:0;user-select:none}' +
    '.bz-corner{transition:opacity .3s}.bz-away{opacity:0}.bz-back{z-index:-1}.bz span{display:inline-block;line-height:1}' +
    '.bz-moon{width:112px;height:112px;border-radius:50%;background:radial-gradient(circle at 64% 58%,rgba(140,130,100,.4) 0 9%,transparent 10%),' +
      'radial-gradient(circle at 34% 66%,rgba(140,130,100,.32) 0 6%,transparent 7%),radial-gradient(circle at 54% 26%,rgba(140,130,100,.28) 0 5%,transparent 6%),' +
      'radial-gradient(circle at 38% 35%,#fbf7e4,#d6cfb0 62%,#b3ab8c);box-shadow:0 0 44px 10px rgba(235,228,200,.25),0 0 130px 44px rgba(140,100,220,.22)}' +
    '.bz-hang{position:absolute;transform-origin:50% 0;width:24px}.bz-hang>div{transform:rotate(180deg)}' +
    '.bz-eyes{width:22px;height:7px}.bz-eyes::before,.bz-eyes::after{content:"";position:absolute;top:0;width:7px;height:6px;border-radius:50%;background:var(--c);box-shadow:0 0 8px 2px var(--c)}' +
    '.bz-eyes::before{left:0}.bz-eyes::after{right:0}' +
    '.bz-fog{left:-600px;right:-600px;height:130px;background:radial-gradient(ellipse 280px 46px at 50% 72%,rgba(190,175,230,.4),transparent 70%) 0 0/600px 130px repeat-x}' +
    '.bz-night{left:0;top:0;right:0;bottom:0;z-index:95;background:radial-gradient(ellipse at center,transparent 52%,rgba(45,0,70,.5) 100%)}' +
    '@keyframes bz-shine{0%,100%{opacity:1}50%{opacity:.35}}' +
    '@keyframes bz-twinkle{0%,100%{opacity:1}50%{opacity:.3}}' +
    '@keyframes bz-ride{from{transform:translate(-360px,7vh)}35%{transform:translate(18vw,0)}70%{transform:translate(62vw,4vh)}to{transform:translate(calc(100vw + 20px),-7vh)}}' +
    '@keyframes bz-bob{from{transform:translateY(-5px) rotate(-1.200deg)}to{transform:translateY(5px) rotate(1.200deg)}}' +
    '@keyframes bz-flap{0%,100%{transform:scaleY(1)}50%{transform:scaleY(.42)}}' +
    '@keyframes bz-flicker{0%,100%{opacity:1}42%{opacity:.8}47%{opacity:.55}53%{opacity:.95}80%{opacity:.7}}' +
    '@keyframes bz-storm{0%,93%,100%{opacity:1}94%{opacity:.4}95%{opacity:1}96%{opacity:.55}}' +
    '@keyframes bz-blink{0%,45%,49%,100%{transform:scaleY(1)}47%{transform:scaleY(.1)}}' +
    '@keyframes bz-sway{from{transform:rotate(-7deg)}to{transform:rotate(7deg)}}' +
    '@keyframes bz-fog{to{transform:translateX(600px)}}' +
    '@keyframes bz-drop{from{transform:translateY(-60px)}to{transform:translateY(34vh)}}' +
    '@keyframes bz-haunt{0%,100%{opacity:.12}45%,60%{opacity:1}}' +
    '@keyframes bz-caret{0%,49%{opacity:1}50%,100%{opacity:0}}' +
    '@keyframes bz-plod{from{transform:rotate(-1.300deg)}to{transform:translateY(-2px) rotate(1.300deg)}}' +
    '@keyframes bz-caravan{from{transform:translateX(100vw)}to{transform:translateX(-100%)}}' +
    '.bz-type{font:13px/19px ui-monospace,monospace;white-space:pre;overflow:hidden}.bz-type::after{content:"\\2588";animation:bz-caret 1.100s infinite}' +
    '.bz-haunt{animation:bz-haunt 15s ease-in-out infinite}.bz-haunt svg,.bz-figure svg{display:block;width:100%;height:auto}' +
    '@keyframes bz-witch{0%{transform:translate(calc(100vw + 60px),34vh)}42%,100%{transform:translate(-140px,16vh)}}' +
    '.bz-bulb{animation:bz-twinkle 2.400s infinite}.bz-glow{animation:bz-flicker 2.800s infinite}.bz-bob{animation:bz-bob 1.100s ease-in-out infinite alternate}' +
      '.bz-night{animation:bz-storm 9s infinite}.bz-hang{animation:bz-sway 2.800s ease-in-out infinite alternate}.bz-eyes,.bz-peek{animation:bz-blink 5s infinite;transform-box:fill-box;transform-origin:center}' +
      '.bz-fog{animation:bz-fog 40s linear infinite}.bz-fog.bz-slow{animation-duration:70s;animation-direction:reverse}';

  // Beside the page on a wide window there is room for more.
  CSS += '@media (min-width:1500px) and (min-height:700px){.bz-corner:not(.bz-type,.bz-graves){scale:1.7;transform-origin:100% 100%}.bz-corner.bz-left.bz-left{transform-origin:0 100%}' +
    '.bz-moon,.bz-perch{scale:1.5;transform-origin:100% 0}}';

  function add(html, css, cls) {
    var el = document.createElement('div');
    el.className = 'bz ' + (cls || '');
    el.setAttribute('aria-hidden', 'true');
    el.style.cssText = css;
    el.innerHTML = html;
    document.body.appendChild(el);
    return el;
  }
  function every(from, to, work) { // while the page is on screen
    (function again() {
      setTimeout(function () {
        if (!document.hidden) work();
        again();
      }, random(from, to) * 1000);
    })();
  }

  // ---- where things stand ----------------------------------------------------------------------
  var header, top = 0, floor = innerHeight;
  function measure() {
    header = document.querySelector('.header');
    top = header ? Math.round(header.getBoundingClientRect().bottom) : 0;
    // The floor is the top of whatever bar is fixed to the bottom, some pages stack two.
    floor = innerHeight;
    Array.prototype.forEach.call(document.querySelectorAll('.secondary-header, .main [class*="pag"], .main form'), function (el) {
      var r = el.getBoundingClientRect(), s = r.width > innerWidth * 0.8 && r.height > 8 && r.height < 90 && r.bottom > innerHeight - 90 && getComputedStyle(el);
      if (s && s.position === 'fixed') floor = Math.min(floor, Math.round(r.top));
    });
  }
  function trollbox() { // the box in the lower right corner, closed or open. Null when it fills the screen.
    var el = document.querySelector('.trollbox'), r = el && el.offsetParent !== undefined && el.getBoundingClientRect();
    return r && r.width && r.top > top + 60 ? r : null;
  }

  // ---- christmas: still parts --------------------------------------------------------------------
  function lights() {
    var COLORS = ['#ff4d4d', '#ffd24d', '#4ddb7c', '#5db8ff', '#ff8ad1'], step = 30, wire = '', bulbs = '';
    for (var x = 0, i = 0; x < innerWidth + step; x += step, i++) {
      var c = COLORS[i % COLORS.length], mid = x + step / 2;
      wire += (i ? '' : 'M0 1') + 'Q' + mid + ' 15 ' + (x + step) + ' 1';
      bulbs += '<g class="bz-bulb" style="animation-delay:-' + (i * 0.7 % 2.4).toFixed(1) + 's"><circle cx="' + mid + '" cy="16" r="13" fill="url(#bz-g' + i % COLORS.length + ')"/>' +
        '<ellipse cx="' + mid + '" cy="16" rx="4" ry="5.600" fill="' + c + '"/><ellipse cx="' + (mid - 1.2) + '" cy="14" rx="1.200" ry="1.800" fill="#fff" opacity=".8"/></g>' +
        '<rect x="' + (mid - 2) + '" y="7.500" width="4" height="4" fill="#3d4a3f"/>';
    }
    return add('<svg width="' + innerWidth + '" height="32"><defs>' + COLORS.map(function (c, i) {
      return '<radialGradient id="bz-g' + i + '"><stop offset="0" stop-color="' + c + '" stop-opacity=".6"/><stop offset="1" stop-color="' + c + '" stop-opacity="0"/></radialGradient>';
    }).join('') + '</defs><path d="' + wire + '" fill="none" stroke="' + (light ? '#4b6b52' : '#5f7a66') + '" stroke-width="1.500"/>' + bulbs + '</svg>',
    'left:0;right:0;top:' + top + 'px;overflow:hidden');
  }
  function wallpaper() { // decorated trees on snowy hills and strings of lights, behind the page. The same on every page
    var COLORS = ['#ff4d4d', '#ffd24d', '#4ddb7c', '#5db8ff', '#ff8ad1'], w = innerWidth, h = floor - top, seed = 7, count = 0, still = '', bulbs = ['', ''];
    var green = light ? ['#5f9c78', '#76b08c'] : ['#174d30', '#226b43'], hills = light ? ['#dbe6f0', '#e6eef6', '#d3e0ec'] : ['#13243a', '#182c45', '#1d3450'];
    function some(a, b) { seed = (seed * 16807) % 2147483647; return a + seed / 2147483647 * (b - a); }
    function n(v) { return v.toFixed(1); }
    function bulb(x, y, r) { // two sheets of bulbs take turns, which costs a phone next to nothing
      var c = count++ % COLORS.length;
      bulbs[count % 2] += '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="' + n(r * 3.4) + '" fill="url(#bz-w' + c + ')"/><circle cx="' + n(x) + '" cy="' + n(y) + '" r="' + n(r) + '" fill="' + COLORS[c] + '"/>';
    }
    function string(y, swags, sag) {
      var wide = w / swags, d = 'M0 ' + n(y);
      for (var s = 0; s < swags; s++) {
        d += 'q' + n(wide / 2) + ' ' + n(sag * 2) + ' ' + n(wide) + ' 0';
        for (var t = 0.08; t < 1; t += 24 / wide) bulb((s + t) * wide, y + sag * 4 * t * (1 - t) + 4, 2.7);
      }
      still += '<path d="' + d + '" fill="none" stroke="' + (light ? '#7d9a86' : '#4d6b57') + '" stroke-width="1.300"/>';
    }
    function tree(x, base, tall) {
      var k = tall / 150, left = '', chain = '';
      function X(v) { return n(x + v * k); }
      function Y(v) { return n(base - tall + v * k); }
      still += '<path fill="#4a3322" d="M' + X(-5) + ' ' + Y(130) + 'H' + X(5) + 'V' + Y(150) + 'H' + X(-5) + 'Z"/>';
      for (var i = 4; i >= 0; i--) {
        var a = 10 + i * 21, b = a + 38, e = 15 + i * 8.5;
        left += '<path fill="' + green[0] + '" d="M' + X(0) + ' ' + Y(a) + 'Q' + X(e * 0.45) + ' ' + Y(b - 14) + ' ' + X(e) + ' ' + Y(b) + 'Q' + X(0) + ' ' + Y(b + 11) + ' ' + X(-e) + ' ' + Y(b) + 'Q' + X(-e * 0.45) + ' ' + Y(b - 14) + ' ' + X(0) + ' ' + Y(a) + 'Z"/>' +
          '<path fill="' + green[1] + '" d="M' + X(0) + ' ' + Y(a) + 'Q' + X(-e * 0.45) + ' ' + Y(b - 14) + ' ' + X(-e) + ' ' + Y(b) + 'Q' + X(-e * 0.4) + ' ' + Y(b + 6) + ' ' + X(-e * 0.1) + ' ' + Y(b + 5) + 'Z"/>' +
          '<path fill="none" stroke="' + (light ? '#fff' : '#dfeaf5') + '" stroke-width="' + n(2.6 * k) + '" stroke-linecap="round" d="M' + X(e) + ' ' + Y(b) + 'Q' + X(e * 0.6) + ' ' + Y(b + 5) + ' ' + X(e * 0.3) + ' ' + Y(b + 5) + 'M' + X(-e) + ' ' + Y(b) + 'Q' + X(-e * 0.6) + ' ' + Y(b + 5) + ' ' + X(-e * 0.3) + ' ' + Y(b + 5) + '"/>';
        chain += 'M' + X(-e * 0.62) + ' ' + Y(b - 9) + 'Q' + X(0) + ' ' + Y(b + 3) + ' ' + X(e * 0.62) + ' ' + Y(b - 12);
        for (var t = 0.1, many = 2 + Math.ceil(i / 1.3); t < 1; t += 0.8 / (many - 1)) bulb(x + (t * 2 - 1) * e * 0.62 * k, base - tall + (b - 9 + 24 * t * (1 - t) * 0.95 - 3 * t * t) * k, Math.max(1.2, 2.3 * k));
      }
      still += left + '<path d="' + chain + '" fill="none" stroke="#e2c777" stroke-width="' + n(1.3 * k) + '" opacity=".8"/>';
      var star = '';
      for (var p = 0; p < 10; p++) { var r = p % 2 ? 3.4 : 8.5, q = p * Math.PI / 5 - Math.PI / 2; star += (p ? 'L' : 'M') + X(Math.cos(q) * r) + ' ' + Y(9 + Math.sin(q) * r); }
      still += '<circle cx="' + X(0) + '" cy="' + Y(9) + '" r="' + n(20 * k) + '" fill="url(#bz-w1)"/><path fill="#ffd84a" d="' + star + 'Z"/>';
    }
    function row(base, tall, gap, shift, hill) { // a hill, and trees standing on it
      still += '<path fill="' + hill + '" d="M0 ' + n(base - 6) + 'Q' + n(w * 0.25) + ' ' + n(base - 26) + ' ' + n(w * 0.5) + ' ' + n(base - 8) + 'T' + w + ' ' + n(base - 10) + 'V' + h + 'H0Z"/>';
      for (var x = shift; x < w + gap / 2; x += gap * some(0.88, 1.12)) tree(x, base + some(-4, 8), tall * some(0.82, 1.1));
    }
    string(h * 0.1, Math.max(2, Math.round(w / 210)), 26);
    string(h * 0.25, Math.max(1, Math.round(w / 330)), 40);
    string(h * 0.38, Math.max(2, Math.round(w / 240)), 24);
    row(h * 0.63, h * 0.13, 74, 22, hills[0]);
    row(h * 0.8, h * 0.19, 112, 66, hills[1]);
    row(h * 1.0, h * 0.25, 150, 18, hills[2]);
    var glow = '<defs>' + COLORS.map(function (c, i) { return '<radialGradient id="bz-w' + i + '"><stop offset="0" stop-color="' + c + '" stop-opacity=".55"/><stop offset="1" stop-color="' + c + '" stop-opacity="0"/></radialGradient>'; }).join('') + '</defs>';
    var strong = { light: [0.2, 0.4], heavy: [0.6, 1] }[look.wall] || (light ? [0.26, 0.65] : [0.4, 0.75]); // the trees, and their lights
    return add([still].concat(bulbs).map(function (part, i) {
      return '<div style="position:absolute;left:0;top:0;opacity:' + strong[i ? 1 : 0] + '"><svg width="' + w + '" height="' + h + '"' + (i ? ' style="animation:bz-shine 3.600s ease-in-out ' + (i - 1) * -1.8 + 's infinite"' : '') + '>' + (i ? '' : glow) + part + '</svg></div>';
    }).join(''), 'left:0;top:' + top + 'px;width:' + w + 'px;height:' + h + 'px;overflow:hidden', 'bz-back');
  }
  function hat() {
    var logo = document.querySelector('.header-logo-img');
    if (!logo || !header || !logo.offsetWidth) return;
    var r = logo.getBoundingClientRect(), el = add(HAT, 'position:absolute;left:' + (r.left - header.getBoundingClientRect().left - 5) + 'px;top:' + (r.top + r.height / 2 - 20) + 'px;transform:rotate(-14deg);z-index:1');
    header.appendChild(el);
  }

  // ---- christmas: snow -----------------------------------------------------------------------------
  // Flakes fall, and the closer ones settle on whatever has a top edge: cards, posts, the search box,
  // the trollbox and the floor. Snow is kept as heights in narrow columns. Sideways strokes push it
  // along, and what is pushed rolls up into a ball.
  var COL = 3, STORE = '__bazaarShellSnow';
  var LEDGES = '.listings-product, .forum-topic, .forum-post, .view-listing-main-photo-container, .view-listing-sidebar, .view-profile-sidebar, .comment, .review, ' +
    '.search-page-search-form input[type=text], .home-search input[type=text], .homepage-categories-actions a, .button';
  function snow() {
    var much = { light: 0.5, normal: 1, blizzard: 2.3 }[look.snow] || 1, piling = look.pile !== false;
    var ratio = Math.min(window.devicePixelRatio || 1, 2), white = light ? '#ffffff' : '#f6faff', edge = light ? 'rgba(110,142,180,.75)' : 'rgba(150,180,215,.55)';
    function layer(css) {
      var c = document.createElement('canvas');
      c.className = 'bz';
      c.setAttribute('aria-hidden', 'true');
      c.style.cssText = css;
      document.body.appendChild(c);
      return c;
    }
    var air = layer('left:0;top:0;z-index:96'), g = air.getContext('2d');      // moves: flakes, balls, the floor
    var still = layer('position:absolute;left:0;top:0;z-index:94'), s = still.getContext('2d'); // scrolls with the page
    var w = 0, h = 0, from = 0, tall = 0;

    // ---- settled snow
    var all = new Map(), near = [], ground = ledge(null, 32), box = ledge(null, 13);
    function ledge(el, max) { return { el: el, max: max, x: 0, y: 0, w: 0, d: new Float32Array(0), cap: new Float32Array(0), dirty: true, fixed: !el, on: false }; }
    function widen(l, width) { // keeps what already lies there
      var n = Math.ceil(width / COL) + 1;
      l.w = width;
      if (n === l.d.length) return;
      var d = new Float32Array(n), cap = new Float32Array(n), a = random(0, 9), b = random(0, 9);
      for (var i = 0; i < n; i++) {
        var x = i * COL, side = l === ground ? 1 : Math.min(1, x / 13, (width - x) / 13);
        d[i] = l.d[i] || 0;
        cap[i] = l.max * Math.sqrt(Math.max(0, side)) * (0.66 + 0.2 * Math.sin(x / 31 + a) + 0.14 * Math.sin(x / 13 + b));
      }
      l.d = d; l.cap = cap; l.dirty = true;
    }
    function fill(l, part) { for (var i = 0; i < l.d.length; i++) l.d[i] = Math.max(l.d[i], l.cap[i] * part); l.dirty = true; }
    function level(l) { var sum = 0, room = 0; for (var i = 0; i < l.d.length; i++) { sum += l.d[i]; room += l.cap[i]; } return room ? Math.min(1, sum / room) : 0; }
    function heightAt(l, x) { return l.d[Math.max(0, Math.min(l.d.length - 1, Math.round((x - l.x) / COL)))] || 0; }
    function put(l, x, amount, over) {
      var i = Math.round((x - l.x) / COL);
      [[0, 0.44], [-1, 0.2], [1, 0.2], [-2, 0.08], [2, 0.08]].forEach(function (p) {
        var k = i + p[0];
        if (k >= 0 && k < l.d.length) l.d[k] = Math.max(l.d[k], Math.min(l.cap[k] * (over || 1), l.d[k] + amount * p[1]));
      });
      l.dirty = true;
    }
    function settle(l) { // steep edges slide
      for (var i = 0; i + 1 < l.d.length; i++) {
        var diff = l.d[i] - l.d[i + 1];
        if (Math.abs(diff) > 2.2) { diff *= 0.22; l.d[i] -= diff; l.d[i + 1] += diff; }
      }
    }
    function topOf(l) { return l.fixed ? l.y : l.y - scrollY; }
    function draw(c, l, y) {
      var n = l.d.length, any = false, i;
      for (i = 0; i < n; i++) if (l.d[i] > 0.5) { any = true; break; }
      if (!any) return;
      c.beginPath();
      c.moveTo(l.x, y + 1.5);
      c.lineTo(l.x, y - l.d[0]);
      for (i = 0; i + 1 < n; i++) {
        var x = l.x + i * COL, x2 = Math.min(l.x + l.w, x + COL);
        c.quadraticCurveTo(x, y - l.d[i], (x + x2) / 2, y - (l.d[i] + l.d[i + 1]) / 2);
      }
      c.lineTo(l.x + l.w, y - l.d[n - 1]);
      c.lineTo(l.x + l.w, y + 1.5);
      c.closePath();
      var shade = c.createLinearGradient(0, y - l.max, 0, y + 1);
      shade.addColorStop(0, white);
      shade.addColorStop(1, light ? '#dbe7f3' : '#c9dcf0');
      c.fillStyle = shade;
      c.fill();
      if (light) { c.strokeStyle = edge; c.lineWidth = 0.8; c.stroke(); }
    }

    // ---- finding the edges
    function findEdges() {
      var t = trollbox();
      box.on = !!t && piling;
      if (t) { box.x = t.left; box.y = t.top; widen(box, t.width); }
      ground.on = piling; ground.x = 0; ground.y = floor; widen(ground, w);
      near = [];
      if (!piling) return;
      Array.prototype.forEach.call(document.querySelectorAll(LEDGES), function (el) {
        var r = el.getBoundingClientRect();
        if (r.bottom < -h || r.top > h * 1.6 || r.width < 60 || r.height < 20 || near.length > 26) return;
        if (el.parentElement.closest('.header, .trollbox, .secondary-header')) return;
        var l = all.get(el);
        if (!l) {
          all.set(el, l = ledge(el, r.width < 130 ? 7 : 11));
          l.fresh = true;
        }
        if (l.x !== r.left || l.y !== r.top + scrollY) { l.x = r.left; l.y = r.top + scrollY; l.dirty = true; redraw = true; }
        widen(l, r.width);
        // Pages you open while it snows already have some on them.
        if (l.fresh) { l.fresh = false; if (start > 0.02) fill(l, start * random(0.5, 0.9)); }
        near.push(l);
      });
    }
    var redraw = true;
    function drawStill() {
      var y0 = Math.max(0, scrollY - h * 0.5), end = Math.max(document.body.offsetHeight, h);
      if (redraw || scrollY < from + 1 && from > 0 || scrollY + h > from + tall - 1 && from + tall < end - 1) {
        from = y0; tall = Math.min(h * 2, end - y0);
        still.style.top = from + 'px';
        still.style.width = w + 'px'; still.style.height = tall + 'px';
        still.width = w * ratio; still.height = tall * ratio;
        s.setTransform(ratio, 0, 0, ratio, 0, 0);
        near.forEach(function (l) { l.dirty = true; });
        redraw = false;
      }
      near.forEach(function (l) {
        if (!l.dirty) return;
        l.dirty = false;
        s.clearRect(l.x - 1, l.y - from - l.max * 1.5 - 1, l.w + 2, l.max * 1.5 + 4);
        draw(s, l, l.y - from);
      });
    }

    // ---- flakes
    var flakes = [], shapes = [];
    function shape(size, crystal) { // drawn once, then stamped
      var c = document.createElement('canvas'), q = c.getContext('2d'), n = Math.ceil(size * 2 * ratio) + 4;
      c.width = c.height = n;
      q.translate(n / 2, n / 2); q.scale(ratio, ratio);
      if (crystal) {
        q.strokeStyle = light ? '#6f93bb' : '#ffffff'; q.lineWidth = Math.max(0.9, size * 0.15); q.lineCap = 'round';
        for (var a = 0; a < 6; a++) {
          q.rotate(Math.PI / 3);
          q.beginPath(); q.moveTo(0, 0); q.lineTo(0, -size * 0.95);
          [0.45, 0.72].forEach(function (t) { q.moveTo(-size * 0.26, -size * (t + 0.2)); q.lineTo(0, -size * t); q.lineTo(size * 0.26, -size * (t + 0.2)); });
          q.stroke();
        }
      } else {
        var soft = q.createRadialGradient(0, 0, 0, 0, 0, size), tone = light ? '140,168,200' : '255,255,255';
        soft.addColorStop(0, 'rgba(' + tone + ',1)'); soft.addColorStop(0.55, 'rgba(' + tone + ',.9)'); soft.addColorStop(1, 'rgba(' + tone + ',0)');
        q.fillStyle = soft; q.beginPath(); q.arc(0, 0, size, 0, 6.3); q.fill();
      }
      return c;
    }
    [1.5, 2.1, 2.9, 3.8, 5].forEach(function (r) { shapes.push({ r: r, dot: shape(r), star: r > 2.5 ? shape(r * 1.9, true) : null }); });
    function flake(f, anywhere) {
      var kind = Math.random(), i = kind < 0.42 ? Math.floor(random(0, 2)) : kind < 0.85 ? 2 + Math.floor(random(0, 2)) : 4, k = shapes[i];
      f.k = k; f.r = k.r; f.close = i > 1; f.star = k.star && Math.random() < 0.3 ? k.star : null;
      f.x = random(-40, w + 40); f.y = anywhere ? random(top, h) : random(-30, top); f.v = 22 + k.r * 13 + random(0, 14);
      f.a = random(0, 6.3); f.s = random(0.5, 1.3); f.turn = random(-1.2, 1.2); f.o = f.close ? 0.95 : 0.65;
      return f;
    }
    function count() { return Math.round(Math.min(420, w * h / 2500 * much)); }

    // ---- balls and spray
    var balls = [], bits = [];
    function radius(b) { return Math.min(30, Math.sqrt(b.snow * COL / 3.1)); }
    function spray(x, y, n, dir, force) {
      for (var i = 0; i < n && bits.length < 90; i++) bits.push({ x: x, y: y, vx: dir * random(10, 150) * force + random(-50, 50), vy: -random(30, 170) * force, r: random(0.8, 2.6), snow: random(0.4, 1.6) });
    }
    function scoop(l, a, b, part) { // takes snow out of the columns between two points
      var got = 0, i = Math.max(0, Math.floor((a - l.x) / COL)), end = Math.min(l.d.length - 1, Math.ceil((b - l.x) / COL));
      for (; i <= end; i++) { var t = l.d[i] * part; l.d[i] -= t; got += t; }
      if (got) l.dirty = true;
      return got;
    }
    var finger = null, awake = 0;
    function press(x, y) { finger = { x: x, y: y, sx: x, sy: y, t: performance.now(), v: 0, push: null, ball: null }; }
    function stroke(x, y, always) {
      if (!finger) press(x, y);
      var f = finger, dx = x - f.x, now = performance.now();
      if (f.push === null && !always) { // up and down scrolls the page, only sideways strokes touch the snow
        if (Math.abs(x - f.sx) < 7 && Math.abs(y - f.sy) < 7) return;
        f.push = Math.abs(x - f.sx) > Math.abs(y - f.sy);
      }
      if ((f.push || always) && Math.abs(dx) > 0.5) push(f, f.x, x, y, dx > 0 ? 1 : -1);
      f.v = f.v * 0.6 + 0.4 * dx / Math.max(8, now - f.t) * 1000;
      f.x = x; f.y = y; f.t = now;
    }
    function push(f, x0, x1, y, dir) {
      awake = performance.now();
      var a = Math.min(x0, x1) - 11, b = Math.max(x0, x1) + 11, held = null;
      balls.forEach(function (o) {
        var p = place(o);
        if (Math.abs(p.y - y) < o.r + 22 && p.x > a - o.r && p.x < b + o.r) held = o;
      });
      edges().forEach(function (l) {
        var t = topOf(l);
        if (y < t - l.max - 24 || y > t + 24 || b < l.x || a > l.x + l.w) return;
        var got = scoop(l, a, b, 0.94);
        if (got < 0.6) return;
        spray(x1 + dir * 10, t - 6, Math.min(7, Math.ceil(got / 5)), dir, 1);
        if (!held || held.l !== l) {
          if (balls.length > 7) balls.shift();
          balls.push(held = { l: l, x: x1 + dir * 14, y: 0, vx: 0, vy: 0, snow: 0, r: 0, turn: 0 });
        }
        held.snow += got * 0.8;
      });
      if (!held) return;
      f.ball = held;
      held.r = radius(held);
      var to = x1 + dir * (12 + held.r * 0.7);
      held.turn += (to - held.x) / Math.max(5, held.r);
      held.x = to; held.vx = 0; held.held = true;
    }
    function release() {
      if (finger && finger.ball) { finger.ball.held = false; finger.ball.vx = Math.max(-620, Math.min(620, finger.v)); }
      finger = null;
    }
    function place(b) { return { x: b.x, y: b.l ? topOf(b.l) - heightAt(b.l, b.x) * 0.4 - b.r : b.y }; }
    function burst(b) {
      var width = Math.max(10, b.r * 2.2);
      for (var x = -width; x <= width; x += COL) put(ground, b.x + x, b.snow * COL / (width * 2) * (1.4 - Math.abs(x) / width), 1.45);
      spray(b.x, floor - ground.max * 0.5, Math.min(26, 6 + Math.round(b.r)), 0, 0.8 + b.r / 40);
      balls.splice(balls.indexOf(b), 1);
    }
    function roll(b, dt) {
      if (b.held) return;
      if (b.l) {
        b.x += b.vx * dt; b.turn += b.vx * dt / Math.max(5, b.r);
        b.vx *= Math.pow(b.l === ground ? 0.28 : 0.45, dt);
        if (Math.abs(b.vx) > 12) { b.snow += scoop(b.l, b.x - b.r * 0.5, b.x + b.r * 0.5, 0.6); b.r = radius(b); }
        if (b.r < 3.5) { spray(b.x, topOf(b.l) - 4, 4, 0, 0.6); balls.splice(balls.indexOf(b), 1); return; }
        if (b.l === ground) { if (b.x < b.r || b.x > w - b.r) { b.x = Math.max(b.r, Math.min(w - b.r, b.x)); b.vx *= -0.4; } return; }
        if (!b.l.on && !b.l.el.isConnected || b.x < b.l.x - 1 || b.x > b.l.x + b.l.w + 1) { b.y = place(b).y; b.l = null; b.vy = 30; }
        return;
      }
      b.vy += 950 * dt; b.y += b.vy * dt; b.x += b.vx * dt; b.turn += dt * 4;
      if (b.y + b.r > floor - heightAt(ground, b.x)) burst(b);
    }
    function drawBall(b) {
      var p = place(b);
      if (b.r < 3.5 || p.y < top - 40 || p.y > h + 40) return;
      g.save();
      g.translate(p.x, p.y);
      var body = g.createRadialGradient(-b.r * 0.35, -b.r * 0.4, b.r * 0.1, 0, 0, b.r);
      body.addColorStop(0, '#ffffff'); body.addColorStop(0.7, light ? '#e6eef7' : '#dfeaf6'); body.addColorStop(1, light ? '#a9bfd6' : '#a7bfd8');
      g.fillStyle = body;
      g.beginPath(); g.arc(0, 0, b.r, 0, 6.3); g.fill();
      g.rotate(b.turn);
      g.fillStyle = 'rgba(120,150,185,.32)';
      [[0.45, 0.1, 0.13], [-0.3, 0.5, 0.1], [-0.45, -0.25, 0.12], [0.15, -0.55, 0.09]].forEach(function (q) { g.beginPath(); g.arc(q[0] * b.r, q[1] * b.r, q[2] * b.r, 0, 6.3); g.fill(); });
      g.restore();
    }
    function edges() { return (ground.on ? [ground] : []).concat(box.on ? [box] : [], near); }

    // A shaken phone drops everything that lies on the page.
    function shake() {
      awake = performance.now();
      edges().forEach(function (l) {
        if (l === ground) return;
        var t = topOf(l), i;
        for (i = 0; i < l.d.length; i += 3) {
          if (t > top && t < floor && l.d[i] > 1 && bits.length < 260) bits.push({ x: l.x + i * COL, y: t - l.d[i], vx: random(-40, 40), vy: random(-90, 20), r: random(1.5, 4.2), snow: l.d[i] * 2 });
        }
        l.d.fill(0);
        l.dirty = true;
      });
      balls.slice().forEach(function (b) { if (b.l && b.l !== ground) { b.y = place(b).y; b.l = null; b.held = false; } });
    }
    window.__bazaarShellShake = shake;

    // ---- keeping it from page to page
    // Not in the page's session, since pages can live in separate views. A refresh clears it.
    var entry = performance.getEntriesByType('navigation')[0], start = 0;
    function load() {
      try {
        var kept = JSON.parse(localStorage.getItem(STORE));
        if (kept && Date.now() - kept.t < 30 * 60000) {
          for (var i = 0; i < ground.d.length; i++) ground.d[i] = Math.min(ground.cap[i] * 1.2, (kept.d[Math.floor(i * kept.d.length / ground.d.length)] || 0) / 2);
          settle(ground); settle(ground);
        }
      } catch (e) { /* starts bare */ }
      start = level(ground);
    }
    function keep() {
      try { localStorage.setItem(STORE, JSON.stringify({ t: Date.now(), d: Array.prototype.map.call(ground.d, function (v) { return Math.round(v * 2); }) })); } catch (e) { /* full */ }
    }

    // ---- running
    var last = 0, before = scrollY, wind = 0, gust = 0, gustEnds = 0, looked = 0;
    function size() {
      w = document.documentElement.clientWidth || innerWidth; h = innerHeight;
      air.width = w * ratio; air.height = h * ratio;
      air.style.width = w + 'px'; air.style.height = h + 'px';
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      redraw = true;
      measure();
      while (flakes.length < count()) flakes.push(flake({}, true));
      flakes.length = Math.min(flakes.length, count());
      findEdges();
    }
    function paint() {
      g.clearRect(0, 0, w, h);
      flakes.forEach(function (f) {
        g.globalAlpha = f.o;
        if (f.star) {
          g.save(); g.translate(f.x, f.y); g.rotate(f.a * f.turn);
          g.drawImage(f.star, -f.star.width / ratio / 2, -f.star.height / ratio / 2, f.star.width / ratio, f.star.height / ratio);
          g.restore();
        } else { var n = f.k.dot.width / ratio; g.drawImage(f.k.dot, f.x - n / 2, f.y - n / 2, n, n); }
      });
      g.globalAlpha = 1;
      if (ground.on) draw(g, ground, floor);
      if (box.on) draw(g, box, box.y);
      balls.forEach(drawBall);
      g.fillStyle = light ? '#9fb8d3' : '#ffffff';
      bits.forEach(function (b) { g.beginPath(); g.arc(b.x, b.y, b.r, 0, 6.3); g.fill(); });
      drawStill();
    }
    function step(dt, t) {
      var scrolled = scrollY - before;
      before = scrollY;
      if (t > gustEnds) { gust = Math.random() < 0.35 ? random(-1, 1) * (much > 2 ? 150 : 75) : random(-9, 9) * much; gustEnds = t + random(2500, 6500); }
      wind += (gust - wind) * Math.min(1, dt * 0.9);
      var list = edges();
      flakes.forEach(function (f) {
        var y0 = f.y;
        f.a += f.s * dt;
        f.y += f.v * dt;
        f.x += (Math.sin(f.a) * 13 + wind * (0.4 + f.r * 0.2)) * dt;
        if (f.x < -50) f.x += w + 100; else if (f.x > w + 50) f.x -= w + 100;
        if (f.close) for (var i = 0; i < list.length; i++) {
          var l = list[i];
          if (f.x < l.x || f.x > l.x + l.w) continue;
          var edgeY = topOf(l) - heightAt(l, f.x);
          // Some land on the first thing below them, others fall past in front of it.
          if (y0 < edgeY + (l.fixed ? 0 : scrolled) && f.y >= edgeY && (l === ground || Math.random() < 0.3)) { put(l, f.x, f.r * 1.5); flake(f); return; }
        }
        if (f.y > floor + 6) { if (ground.on) put(ground, f.x, f.r); flake(f); }
      });
      for (var i = bits.length - 1; i >= 0; i--) {
        var b = bits[i];
        b.vy += 520 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.y > floor - heightAt(ground, b.x)) { if (ground.on) put(ground, b.x, b.snow); bits.splice(i, 1); }
      }
      balls.slice().forEach(function (b) { roll(b, dt); });
      list.forEach(function (l) { if (l.dirty) settle(l); });
    }
    function frame(t) {
      if (document.hidden) { last = 0; return; }
      requestAnimationFrame(frame);
      var busy = finger && finger.push || bits.length || balls.some(function (b) { return !b.l || Math.abs(b.vx) > 12; });
      if (!busy && t - last < 30) return; // 30 frames a second is plenty for snow, and easier on the battery
      var dt = last ? Math.min((t - last) / 1000, 0.1) : 0;
      last = t;
      if (t - looked > 700) { looked = t; findEdges(); }
      step(dt, t);
      paint();
    }

    size();
    if (entry && entry.type === 'reload') { try { localStorage.removeItem(STORE); } catch (e) { /* fine */ } } else load();
    all.clear();
    findEdges();
    paint();
    addEventListener('resize', function () { if ((document.documentElement.clientWidth || innerWidth) !== w || innerHeight !== h) { size(); paint(); } });
    // Cards inside a sideways list move without the page scrolling, hence capture.
    document.addEventListener('scroll', function (e) { if (e.target !== document) { findEdges(); paint(); } }, { passive: true, capture: true });
    requestAnimationFrame(frame);
    document.addEventListener('visibilitychange', function () { if (document.hidden) keep(); else requestAnimationFrame(frame); });
    addEventListener('pagehide', keep);
    // The next page can load while this one is still there.
    document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('a[href]')) keep(); }, true);
    setInterval(function () { if (!document.hidden) keep(); }, 5000);

    var quiet = { passive: true, capture: true };
    function at(e, work) { var p = e.touches[0]; if (e.touches.length === 1 && !(e.target.closest && e.target.closest('.trollbox, input, textarea, select'))) work(p.clientX, p.clientY); else finger = null; }
    addEventListener('touchstart', function (e) { at(e, press); }, quiet);
    addEventListener('touchmove', function (e) { if (finger) at(e, stroke); }, quiet);
    addEventListener('touchend', release, quiet);
    addEventListener('touchcancel', release, quiet);
    addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') { stroke(e.clientX, e.clientY, true); clearTimeout(resting); resting = setTimeout(release, 120); } }, quiet);
    var resting, jolts = 0, jolted = 0;
    addEventListener('devicemotion', function (e) {
      var a = e.acceleration, now = performance.now();
      if (!a || a.x === null || Math.hypot(a.x, a.y, a.z) < 15) return;
      jolts = now - jolted < 500 ? jolts + 1 : 1;
      jolted = now;
      if (jolts >= 4 && now - awake > 1500) { jolts = 0; shake(); }
    });
    return { puff: function (x) { spray(x, floor - ground.max * 0.6, 12, 0, 0.9); }, depth: function (x) { return ground.on ? heightAt(ground, x) : 0; } };
  }

  // ---- christmas: santa ---------------------------------------------------------------------------
  function ride(flying) {
    var el = add('<div class="bz-bob">' + SANTA + '</div>', 'left:0;top:' + random(13, 30).toFixed(0) + 'vh;animation:bz-ride 13s linear both');
    el.addEventListener('animationend', function (e) { if (e.target === el) el.remove(); });
    setTimeout(function () { // somewhere over the page he loses a present
      var r = el.getBoundingClientRect(), x = r.left + 30, y = r.top + 40;
      if (document.hidden || x < 10 || x > innerWidth - 40) return;
      var gift = add(present(), 'left:' + x + 'px;top:0;z-index:96'), rest = floor - 24 - (flying ? flying.depth(x) * 0.55 : 0);
      gift.animate([{ transform: 'translateY(' + y + 'px) rotate(-12deg)', easing: 'cubic-bezier(.4,0,.9,.6)' }, { transform: 'translateY(' + rest + 'px) rotate(6deg)' }],
        { duration: 900 + (rest - y) * 1.6, fill: 'forwards' }).onfinish = function () {
        if (flying) flying.puff(x + 12);
        gift.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1200, delay: 14000, fill: 'forwards' }).onfinish = function () { gift.remove(); };
      };
    }, random(4200, 7800));
  }

  // ---- halloween ------------------------------------------------------------------------------------
  function bats(n, swarm) {
    var toRight = Math.random() < 0.5, base = random(10, 55);
    for (var i = 0; i < n; i++) {
      var far = Math.random() < 0.45, size = far ? random(13, 22) : random(34, swarm ? 46 : 62), y = swarm ? base + random(-14, 14) : random(8, 62);
      var el = add('<div style="animation:bz-flap ' + (far ? random(0.18, 0.26) : random(0.28, 0.42)).toFixed(2) + 's infinite">' + BAT + '</div>',
        'left:0;top:0;width:' + size.toFixed(0) + 'px;opacity:' + (far ? 0.65 : 1) + ';filter:drop-shadow(0 0 4px rgba(170,130,255,.6))');
      if (!swarm) toRight = Math.random() < 0.5;
      var steps = [];
      for (var k = 0; k <= 7; k++) {
        var x = toRight ? k / 7 : 1 - k / 7;
        steps.push({ transform: 'translate(' + (x * 130 - 18).toFixed(1) + 'vw,' + (y + random(-9, 9)).toFixed(1) + 'vh) rotate(' + random(-12, 12).toFixed(0) + 'deg)' });
      }
      el.animate(steps, { duration: far ? random(8000, 12000) : random(4200, 7500), delay: random(0, swarm ? 1600 : 1800), fill: 'both', easing: 'linear' }).onfinish = el.remove.bind(el);
    }
  }
  function drift() { // ghosts rise, pumpkins and candy tumble down
    var what = pick(['\ud83d\udc7b', '\ud83d\udc7b', '\ud83c\udf83', '\ud83c\udf6c']), up = what === '\ud83d\udc7b', x = random(4, 88), spin = up ? random(-16, 16) : random(-540, 540);
    var el = add('<span style="font-size:' + random(22, 38).toFixed(0) + 'px">' + what + '</span>', 'left:0;top:0');
    function at(y, turn, o) { return { transform: 'translate(' + (x + (up ? Math.sin(y / 14) * 5 : 0)).toFixed(1) + 'vw,' + y + 'vh) rotate(' + turn.toFixed(0) + 'deg)', opacity: o }; }
    var steps = up ? [at(102, 0, 0), at(78, spin, 0.9), at(48, -spin, 0.9), at(20, spin, 0.8), at(-8, 0, 0)] : [at(-6, 0, 1), at(102, spin, 1)];
    el.animate(steps, { duration: random(6500, 11000), easing: up ? 'linear' : 'ease-in' }).onfinish = el.remove.bind(el);
  }
  function companion() { // the little ghost that comes to wherever you tap
    var el = add('<span class="bz-bob" style="font-size:30px;filter:drop-shadow(0 0 8px rgba(255,255,255,.5))">\ud83d\udc7b</span>', 'left:0;top:0;opacity:.85;transition:transform 1.600s cubic-bezier(.3,.1,.3,1)');
    var x = innerWidth * 0.8;
    function go(nx, ny) {
      el.style.transform = 'translate(' + Math.max(0, Math.min(innerWidth - 36, nx)) + 'px,' + Math.max(top + 4, Math.min(floor - 44, ny)) + 'px) scaleX(' + (nx < x ? -1 : 1) + ')';
      x = nx;
    }
    go(x, innerHeight * 0.4);
    addEventListener('pointerdown', function (e) { go(e.clientX + 16, e.clientY - 42); }, { passive: true, capture: true });
    every(9, 16, function () { go(random(0.05, 0.85) * innerWidth, random(0.2, 0.75) * innerHeight); });
  }
  function boozaar() {
    var logo = document.querySelector('.header-logo-img'), swap = function (s) { return s.replace(/(xmr ?b)azaar/gi, '$1oozaar'); };
    document.title = '\ud83c\udf83 ' + swap(document.title);
    if (!logo) return;
    var name = document.createElement('span');
    name.className = 'bz-logo';
    name.setAttribute('aria-hidden', 'true');
    name.style.cssText = 'display:inline-flex;align-items:center;font-weight:700;font-size:' + Math.round(Math.max(18, logo.offsetWidth / 6.2)) + 'px;line-height:1;letter-spacing:-.02em';
    name.innerHTML = '<b style="color:#f58a26">xmr</b>b<i style="font-style:normal;font-size:.78em">\ud83c\udf83\ud83c\udf83</i>zaar';
    logo.style.display = 'none';
    logo.after(name);
  }

  // ---- matrix ---------------------------------------------------------------------------------------
  function rain() { // behind the page, so it never runs over text on a card
    var c = document.createElement('canvas'), g = c.getContext('2d'), cell = 15, cols = [], last = 0, w, h;
    var SIGNS = '\uff71\uff72\uff73\uff74\uff75\uff76\uff77\uff79\uff7a\uff7b\uff7c\uff7d\uff7e\uff7f\uff80\uff82\uff83\uff85\uff86\uff87\uff88\uff8a\uff8b\uff8e\uff8f\uff90\uff91\uff92\uff93\uff94\uff95\uff97\uff98\uff9c0123456789XMR:.=*+<>';
    c.className = 'bz bz-back';
    c.setAttribute('aria-hidden', 'true');
    c.style.cssText = 'left:0;top:0;opacity:' + (look.rain === 'light' ? 0.32 : look.rain === 'heavy' ? 0.95 : 0.62);
    document.body.appendChild(c);
    function size() {
      w = c.width = innerWidth; h = c.height = innerHeight;
      cols = [];
      for (var x = 0; x < w; x += cell) cols.push({ y: random(-h, h), v: random(5, 13) });
      g.fillStyle = theme.bg || '#000'; g.fillRect(0, 0, w, h);
      g.font = cell - 1 + 'px monospace';
    }
    function draw(steps) {
      g.globalAlpha = 0.05; g.fillStyle = theme.bg || '#000'; g.fillRect(0, 0, w, h); g.globalAlpha = 1;
      cols.forEach(function (d, i) {
        d.y += d.v * steps;
        var y = Math.floor(d.y / cell) * cell;
        if (y === d.at) return;
        if (d.at !== undefined) { g.fillStyle = theme.bg || '#000'; g.fillRect(i * cell, d.at - cell + 3, cell, cell); g.fillStyle = theme.accent || '#0f0'; g.fillText(d.sign, i * cell, d.at); }
        d.at = y; d.sign = pick(SIGNS);
        g.fillStyle = theme.text || '#dfd'; g.fillText(d.sign, i * cell, y);
        if (y > h + 40) { d.y = random(-h * 0.5, 0); d.v = random(5, 13); d.at = undefined; }
      });
    }
    size();
    addEventListener('resize', function () { if (innerWidth !== w || innerHeight !== h) size(); });
    function frame(t) {
      if (document.hidden) return;
      requestAnimationFrame(frame);
      if (t - last < 55) return;
      last = t;
      draw(1);
    }
    requestAnimationFrame(frame);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) requestAnimationFrame(frame); });
  }

  // ---- typing, for anonymous and mr. robot --------------------------------------------------------
  function type(el, before, text, pace, done) { // one key at a time, and only while someone is looking
    var i = 0;
    (function key() {
      if (document.hidden) { setTimeout(key, 800); return; }
      el.textContent = before + text.slice(0, i);
      if (i++ < text.length) setTimeout(key, random(pace * 0.5, pace * 1.6)); else done();
    })();
  }
  // The picture of a theme stands behind the middle of the page. On a wide window the cards would cover
  // nearly all of it, so there it goes into the space beside them, and may be stronger.
  function hangPicture(art, wide, ratio, height, strong) {
    var all = document.documentElement.clientWidth, side = (all - Math.min(1600, innerWidth - 160)) / 2, beside = side >= 130;
    if (beside) wide = Math.min(wide, side - 20);
    var x = beside ? all - side / 2 : innerWidth / 2, y = top + Math.max(10, (floor - top - wide * ratio) * height);
    var el = add('<div class="bz-haunt">' + art + '</div>', 'left:' + (x - wide / 2) + 'px;top:' + y + 'px;width:' + wide + 'px;opacity:' + (beside ? Math.min(0.85, strong * 2) : strong), 'bz-back');
    return { el: el, under: y + wide * ratio, css: beside ? 'left:' + (all - side) + 'px;width:' + side + 'px;font-size:12px;' : 'left:0;right:0;' };
  }
  function tear(el) { // slices of a picture slip sideways for a moment
    el.animate([0, 1, 2, 3].map(function (i) {
      var a = random(0, 70), x = i === 3 ? 0 : random(-14, 14);
      return { transform: 'translateX(' + x.toFixed(0) + 'px)', clipPath: i === 3 ? 'inset(0)' : 'inset(' + a.toFixed(0) + '% 0 ' + random(0, 60 - a * 0.8).toFixed(0) + '% 0)' };
    }), { duration: 340, easing: 'steps(1,end)' });
  }

  // ---- anonymous ------------------------------------------------------------------------------------
  function anonymous() {
    var mask = hangPicture(ART.mask, Math.min(innerWidth * 0.72, 340, (floor - top) * 0.55), 769 / 556, 0.42, { light: 0.13, heavy: 0.42 }[look.mask] || 0.25);
    every(7, 15, function () { tear(mask.el); });
    if (look.slogan !== false) {
      var says = ['We are Anonymous.', 'We are Legion.', 'We do not forgive.', 'We do not forget.', 'Expect us.'], n = 0;
      var line = add('', mask.css + 'text-align:center;top:' + Math.min(floor - 30, mask.under + 14) + 'px;color:' + theme.accent, 'bz-back bz-type');
      (function next() { type(line, '', says[n++ % says.length], 85, function () { setTimeout(next, 3600); }); })();
    }
    if (look.emblem !== false) stand([onTrollbox(add(ART.emblem, 'z-index:95;width:66px', 'bz-corner bz-figure'), 34)]);
  }

  // ---- mr. robot --------------------------------------------------------------------------------------
  function robot() {
    var dim = document.querySelector('.forum-post, .listing-description') ? 0.55 : 1; // where there is a lot to read
    if (look.logo !== false) {
      var logo = hangPicture(ART.logo, Math.min(innerWidth * 0.84, 460), 0, 0.44, 0.42 * dim).el;
      every(6, 13, function () { tear(logo); });
    }
    var talk = [['whoami', 'root'], ['uname -a', 'Linux fsociety 3.10.0 x86_64 GNU/Linux'], ['ps aux | grep evil', 'e-corp   1337  99.9  evil --world-wide'],
      ['ssh root@e-corp', 'Permission denied, please try again.', 'Permission denied, please try again.', 'Welcome to E Corp.'], ['ls', 'fsociety00.dat   readme.txt'], ['cat readme.txt', 'LEAVE ME HERE'],
      ['ping -c 1 friend', '64 bytes from friend: time=0.42 ms'], ['tor --verify-config', 'Configuration was valid'], ['monero-wallet-cli balance', 'none of your business'], ['./fsociety00.dat', 'loading ...', 'decrypting ...', 'control is an illusion'],
      ['shred -u ~/.bash_history', ''], ['date', '05/09']];
    var prompt = 'root@fsociety:~# ', room = Math.floor((floor - top - 24) / 19), old = [], at = Math.floor(random(0, talk.length));
    var screen = add('', 'left:10px;right:0;top:' + (top + 12) + 'px;height:' + room * 19 + 'px;color:' + theme.text + ';opacity:' + ({ light: 0.12, heavy: 0.42 }[look.terminal] || 0.22) * dim, 'bz-back bz-type');
    function past() { old = old.slice(1 - room); return old.length ? old.join('\n') + '\n' : ''; }
    function run(quick) {
      var said = talk[at++ % talk.length];
      function answer() { old.push(prompt + said[0]); said.slice(1).forEach(function (l) { if (l) old.push(l); }); }
      if (quick) { answer(); return; }
      type(screen, past() + prompt, said[0], 95, function () {
        setTimeout(function () { answer(); screen.textContent = past() + prompt; setTimeout(run, random(1400, 4200)); }, 420);
      });
    }
    while (old.length < room * 0.7) run(true);
    run();
    if (look.glitch !== false) every(12, 26, function () {
      for (var i = 0; i < 6; i++) {
        var bar = add('', 'left:0;right:0;z-index:96;top:' + random(top, floor).toFixed(0) + 'px;height:' + random(2, 13).toFixed(0) + 'px;background:' + pick(['rgba(223,45,47,.5)', 'rgba(255,255,255,.16)', 'rgba(0,190,200,.26)']));
        bar.animate([{ transform: 'translateX(-14%)' }, { transform: 'translateX(9%)' }, { transform: 'translateX(-5%)' }], { duration: random(180, 340), easing: 'steps(3)' }).onfinish = bar.remove.bind(bar);
      }
      var name = document.querySelector('.header-logo-img');
      if (name) tear(name);
    });
    if (look.hello !== false && location.pathname === '/') {
      var hello = add('', 'z-index:96;left:10px;bottom:' + (innerHeight - floor + 12) + 'px;padding:7px 11px;background:' + theme.surface + ';color:' + theme.text + ';border:1px solid ' + theme.accent, 'bz-corner bz-type');
      setTimeout(function () {
        type(hello, '', 'hello, friend.', 120, function () { setTimeout(function () { hello.classList.add('bz-away'); setTimeout(function () { hello.remove(); }, 400); }, 5000); });
      }, 900);
    }
  }

  // ---- silk road --------------------------------------------------------------------------------------
  function silkroad() {
    if (look.dunes !== false) add('<svg viewBox="0 0 400 110" preserveAspectRatio="none" style="display:block;width:100%;height:150px"><path fill="#ece3cb" d="M0 62Q70 18 150 46T300 34T400 52V110H0Z"/>' +
      '<path fill="#e0d3b0" d="M0 88Q90 48 190 76T400 70V110H0Z"/></svg>', 'left:0;right:0;bottom:' + (innerHeight - floor) + 'px', 'bz-back');
    if (look.camel !== false) stand([onTrollbox(add(ART.camel, 'z-index:95;width:52px', 'bz-corner bz-figure'), 40)]);
    function caravan() {
      var one = function (size, i) { return '<div class="bz-figure" style="width:' + size + 'px;margin-right:' + (i < 3 ? 16 : 0) + 'px;transform-origin:50% 100%;animation:bz-plod .8s ease-in-out ' + (-i * 0.35) + 's infinite alternate">' + ART.camel + '</div>'; };
      var el = add('<div style="display:flex;align-items:flex-end">' + [34, 31, 34, 29].map(one).join('') + '</div>', 'z-index:94;left:0;bottom:' + (innerHeight - floor) + 'px;animation:bz-caravan 34s linear both');
      el.addEventListener('animationend', function (e) { if (e.target === el) el.remove(); });
    }
    if (look.caravan !== false) { setTimeout(caravan, 1500); every(55, 90, caravan); }
  }

  // ---- onion routing ------------------------------------------------------------------------------------
  function onion() {
    hangPicture(ART.onion, Math.min((floor - top) * 0.6, 400) * 2 / 3, 1.5, 0.45, { light: 0.16, heavy: 0.55 }[look.onion] || 0.32);
    if (look.circuit !== false) circuit();
  }
  function circuit() { // from you at the bottom, through three relays, out at the top
    var w = innerWidth, h = floor - top;
    var stops = [[w / 2, h - 4], [w * random(0.08, 0.38), h * random(0.64, 0.8)], [w * random(0.62, 0.92), h * random(0.4, 0.55)], [w * random(0.08, 0.38), h * random(0.16, 0.3)], [w * random(0.6, 0.9), 4]];
    var el = add('<svg width="' + w + '" height="' + h + '" fill="none" stroke="' + theme.accent + '"><polyline stroke-dasharray="2 7" stroke-width="1.5" points="' + stops.join(' ') + '"/>' +
      stops.slice(1, 4).map(function (s) { return '<circle cx="' + s[0] + '" cy="' + s[1] + '" r="7" stroke-width="1.5" fill="' + theme.bg + '"/>'; }).join('') +
      '<g stroke-width="1.5">' + [19, 14, 9, 4].map(function (r) { return '<circle r="' + r + '"' + (r === 4 ? ' fill="' + theme.accent + '"' : '') + '/>'; }).join('') + '</g></svg>',
      'left:0;top:' + top + 'px;opacity:.75', 'bz-back');
    var message = el.querySelector('g');
    function place(i) { return { transform: 'translate(' + stops[i][0] + 'px,' + stops[i][1] + 'px)' }; }
    el.animate([{ opacity: 0 }, { opacity: 0.75 }], 900);
    (function hop(i) {
      message.animate([place(i), place(i + 1)], { duration: 1900, easing: 'ease-in-out', fill: 'forwards' }).onfinish = function () {
        if (i === 3) {
          el.animate([{ opacity: 0.75 }, { opacity: 0 }], { duration: 900, fill: 'forwards' }).onfinish = function () { el.remove(); setTimeout(circuit, random(2500, 7000)); };
          return;
        }
        var layer = message.firstElementChild;
        layer.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(1.8)', opacity: 0 }], 500).onfinish = function () { layer.remove(); hop(i + 1); };
      };
    })(0);
  }

  // ---- putting it up ---------------------------------------------------------------------------
  function stand(figures) { // corner figures step aside while you scroll
    var timer;
    addEventListener('scroll', function () {
      figures.forEach(function (f) { f.classList.add('bz-away'); });
      clearTimeout(timer);
      timer = setTimeout(function () { figures.forEach(function (f) { f.classList.remove('bz-away'); }); }, 1500);
    }, { passive: true });
  }
  function onTrollbox(figure, right) { // stands on the closed trollbox, and makes room for an open one
    function move() {
      var t = trollbox(), closed = t && t.top > innerHeight * 0.75;
      figure.style.display = t && !closed || !t && document.querySelector('.trollbox-hide') === null && document.querySelector('.trollbox') ? 'none' : '';
      figure.style.bottom = innerHeight - (closed ? t.top + 1 : floor + 2) + 'px';
      figure.style.right = right + 'px';
    }
    move();
    var el = document.querySelector('.trollbox');
    if (el) new MutationObserver(move).observe(el, { attributes: true, attributeFilter: ['class', 'style'] });
    addEventListener('resize', move);
    return figure;
  }
  function start() {
    var style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);
    measure();
    var scene = { matrix: rain, anonymous: anonymous, robot: robot, silkroad: silkroad, onion: onion }[prefs.season];
    if (scene) { if (!calm) scene(); return; }
    var christmas = prefs.season === 'christmas', hung = [];
    function hang() {
      hung.forEach(function (el) { el.remove(); });
      hung = christmas ? [add(frost(), 'left:0;top:' + top + 'px'), add(frost(), 'right:0;top:' + top + 'px;transform:scaleX(-1)')].concat(look.lights === false ? [] : lights())
        : [add(web(), 'left:0;top:' + top + 'px'), add(web(), 'right:0;top:' + top + 'px;transform:scaleX(-1)')];
    }
    var paper;
    function hangPaper() {
      if (paper) paper.remove();
      if (christmas && !calm && look.wall !== false) paper = wallpaper();
    }
    hang();
    hangPaper();
    var width = innerWidth;
    addEventListener('resize', function () { measure(); if (innerWidth !== width) { width = innerWidth; hang(); hangPaper(); } });

    if (christmas) {
      hat();
      if (calm) return;
      if (look.figures !== false) stand([add(SNOWMAN, 'z-index:95;left:6px;bottom:' + (innerHeight - floor + 1) + 'px', 'bz-corner bz-left'), onTrollbox(add(TREE, 'z-index:95', 'bz-corner'), 34)]);
      var falling = snow();
      if (look.santa !== false) {
        setTimeout(function () { ride(falling); }, 2500);
        every(24, 42, function () { ride(falling); });
      }
      return;
    }

    if (look.name !== false) boozaar();
    if (calm) return;
    add('', '', 'bz-night');
    // The moon goes where the page itself is dark: below the search bar and banner.
    var sky = top;
    Array.prototype.forEach.call(document.querySelectorAll('.home-banner, .search-page-search-form'), function (el) {
      var r = el.getBoundingClientRect();
      if (r.height && r.bottom + scrollY < innerHeight * 0.6) sky = Math.max(sky, Math.round(r.bottom + scrollY));
    });
    add('', 'top:' + (sky + 14) + 'px;right:40px', 'bz-moon bz-back');
    add(PERCH + ['34%', '56%', '78%'].map(function (x, i) { return '<div class="bz-hang" style="left:' + x + ';top:' + [21, 17, 19][i] + 'px;animation-delay:-' + i + 's"><div>' + BAT + '</div></div>'; }).join(''),
      'top:' + (sky + (innerWidth < 1500 || innerHeight < 700 ? 90 : 128)) + 'px;right:0', 'bz-perch bz-back');
    [['#ffd84a', 'left:7%', 38], ['#8cff6a', 'right:9%', 55], ['#ff4d4d', 'left:58%', 71]].forEach(function (e, i) {
      add('', '--c:' + e[0] + ';' + e[1] + ';top:' + e[2] + '%;animation-duration:' + [5, 6.5, 3.8][i] + 's', 'bz-eyes bz-back');
    });
    var figures = [onTrollbox(add(PUMPKIN, 'z-index:95', 'bz-corner'), 44)];
    if (look.graves !== false) figures.push(add(graves(innerWidth > 700 ? 3 : 1), 'z-index:95;left:0;bottom:' + (innerHeight - floor) + 'px', 'bz-corner bz-graves'));
    stand(figures);
    if (look.fog !== false) { add('', 'z-index:96;bottom:' + (innerHeight - floor - 34) + 'px', 'bz-fog'); add('', 'z-index:96;bottom:' + (innerHeight - floor - 58) + 'px', 'bz-fog bz-slow'); }
    add('<span style="font-size:24px;position:relative">\ud83d\udd77\ufe0f<i style="position:absolute;left:50%;bottom:78%;width:1px;height:100vh;background:rgba(220,220,220,.6)"></i></span>',
      'z-index:95;right:128px;top:' + top + 'px;animation:bz-drop 6s ease-in-out infinite alternate;clip-path:inset(0 -60px -100vh -60px)');
    if (look.witch !== false) add('<span style="font-size:40px;position:relative;filter:brightness(0) drop-shadow(0 0 6px rgba(170,130,255,.85))">\ud83e\uddd9\u200d\u2640\ufe0f<i style="position:absolute;left:-12px;top:17px;font-style:normal">\ud83e\uddf9</i></span>',
      'left:0;top:0;transform:translate(-300px,-300px);animation:bz-witch 24s linear 4s infinite');
    if (look.ghosts !== false) { companion(); every(4, 8, drift); }
    var many = { few: [9, 16, 1, 60], normal: [2.5, 6, 3, 38], swarm: [1, 2.6, 5, 16] }[look.bats] || [2.5, 6, 3, 38];
    setTimeout(function () { bats(many[2] + 1); }, 700);
    every(many[0], many[1], function () { bats(1 + Math.floor(random(0, many[2]))); });
    every(many[3] * 0.7, many[3] * 1.4, function () { bats(many[2] > 4 ? 24 : 14, true); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
