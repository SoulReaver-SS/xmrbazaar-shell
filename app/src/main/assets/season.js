// What moves in the themes that are more than colors. Nothing here can be tapped or gets in the way:
// taps go through, corner figures step aside while you scroll, and orders and forms only keep the
// still parts. In your messages the scene shows through the chat, behind the bubbles.
//
// Snow and rain are here as well. Every theme can have them, also one that only changes colors, and the site's own.
//
// And your own picture behind any theme, and the cursor that goes with a theme, for a mouse.
//
// Expects app, theme, or null for the site's own colors, ART from the theme's own art file, and prefs = {season: 'christmas' |
// 'halloween' | 'matrix' | 'anonymous' | 'robot' | 'silkroad' | 'onion' | 'lich' | 'zone', the name of a drawn scene (see drawn below)
// or null, base: name of the theme, light: boolean, look: see Look.kt, false for off, paint: colors, picture: address of the background
// someone picked, or null, cursor and hand: the same for the arrow and for the hand over links, trollboxPlace: where trollbox.js puts the trollbox}.
(function () {
  'use strict';
  var look = prefs.look || {};
  var yours = !!(look.picture && prefs.picture); // the Lich Witch and The Zone have an option of their own for it
  if (window.top !== window || !prefs.season && !look.snow && !look.storm && !yours || window.__bazaarShellSeason) return;
  window.__bazaarShellSeason = true;
  var calm = /^\/(order|new-|edit-|login|signup|my-|settings|dashboard)/.test(location.pathname);
  var chat = /^\/messenger\b/.test(location.pathname), typing = false;
  // These themes move even when Android's own animations are off. Whoever picks snow gets snow.
  var light = !!prefs.light;
  var colors = theme || prefs.paint || {}; // the site's own colors have no theme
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
  var WRAPS = [['#c22f3d', '#ffe08a'], ['#2f6fc2', '#8fc7ff'], ['#2a8450', '#ffd24d'], ['#e9b13b', '#c22f3d']];
  function present() { // the lid is a part of its own, so it can come off
    var c = pick(WRAPS);
    return '<svg viewBox="0 0 30 30" width="30" height="30" style="display:block;overflow:visible"><path d="M4 14h22v15H4z" fill="' + c[0] + '"/><path d="M12.500 14h5v15h-5z" fill="' + c[1] + '"/>' +
      '<path d="M4 14h22v2.500H4z" opacity=".22"/><g style="transform-box:fill-box;transform-origin:50% 100%"><path d="M15 9Q7 0 5 5T15 9Q23 0 25 5T15 9Z" fill="none" stroke="' + c[1] + '" stroke-width="2.200"/>' +
      '<path d="M2 8.500h26v6H2z" fill="' + c[0] + '"/><path d="M12.500 8.500h5v6h-5z" fill="' + c[1] + '"/></g></svg>';
  }
  // The Monero symbol from cryptocurrency-icons (CC0), on a coin with a rim.
  var COIN = '<svg viewBox="-2 -2 36 36" width="34" height="34" style="display:block"><circle cx="16" cy="16" r="17.500" fill="#b84700"/><circle cx="16" cy="16" r="16" fill="#f60"/>' +
    '<path fill="#fff" d="M15.970 5.235c5.985 0 10.825 4.840 10.825 10.824a11.070 11.070 0 01-.558 3.432h-3.226v-9.094l-7.040 7.040-7.040-7.040v9.094H5.704a11.070 11.070 0 01-.557-3.432c0-5.984 4.840-10.824 10.824-10.824z' +
    'M14.358 19.020L16 20.635l1.613-1.614 3.051-3.080v5.720h4.547a10.806 10.806 0 01-9.240 5.192c-3.902 0-7.334-2.082-9.240-5.192h4.546v-5.720l3.080 3.080z"/></svg>';
  var BAT = '<svg viewBox="0 0 60 26" width="100%"><path d="M30 10C28 6 27 4 26 2L25.500 7C20 5 10 3 1 9C6 10 9 13 10 17C13 14 17 14 19 18C22 15 26 17 30 24' +
    'C34 17 38 15 41 18C43 14 47 14 50 17C51 13 54 10 59 9C50 3 40 5 34.500 7L34 2C33 4 32 6 30 10Z" fill="#2b1840" stroke="#a77be0" stroke-width=".7"/>' +
    '<circle cx="28" cy="9.500" r=".9" fill="#ffb347"/><circle cx="32" cy="9.500" r=".9" fill="#ffb347"/></svg>';
  var PUMPKIN = '<svg viewBox="0 0 80 70" width="50" height="44"><path d="M38 14Q36 5 44 2L48 5Q43 8 44 14Z" fill="#5b7a35"/>' +
    '<ellipse cx="20" cy="41" rx="17" ry="24" fill="#c95f0c"/><ellipse cx="60" cy="41" rx="17" ry="24" fill="#c95f0c"/>' +
    '<ellipse cx="30" cy="41" rx="16" ry="27" fill="#e87413"/><ellipse cx="50" cy="41" rx="16" ry="27" fill="#e87413"/><ellipse cx="40" cy="41" rx="13" ry="28" fill="#f58a26"/>' +
    '<g class="bz-glow" fill="#ffd54a"><path d="M19 36 27 25 34 37ZM46 37 53 25 61 36ZM37 44 40 38 43 44Z"/>' +
    '<path d="M14 46Q22 51 27 49L29 54 34 50.500H45L50 55 53 49.500Q59 50 66 46Q60 63 40 63Q20 63 14 46Z"/></g></svg>';
  /** A corner cobweb: spokes from the corner, joined by sagging threads. Like all of these it returns the drawing as text, and the callers put it on the page. */
  function web() {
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
  /** Tombstones in a row. Which words are on them changes from page to page. */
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
    '.bz-corner{transition:opacity .3s,translate 2s linear}.bz-away{opacity:0}.bz-back{z-index:-1}.bz span{display:inline-block;line-height:1}' +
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
    '@keyframes bz-glow{0%,100%{opacity:.35}50%{opacity:1}}' +
    '@keyframes bz-haunt{0%,100%{opacity:.12}45%,60%{opacity:1}}' +
    '@keyframes bz-caret{0%,49%{opacity:1}50%,100%{opacity:0}}' +
    // The camel looks to the left, so a positive angle puts a foot forward. A foot on the ground goes back evenly, then the leg swings forward
    // with a bent knee. Camels pace: both legs of one side go together, and the far side is half a step later. --step is one full step.
    '.bz-leg{--tilt:-6deg}.bz-front{--tilt:0deg}.bz-far:not(.bz-front){--tilt:5deg}' + // the hind legs don't stand straight in the drawing
    // The colors reach a little under the black lines, so that no gap shows between them.
    '.bz-camel{overflow:visible}.bz-camel path{fill:#000;fill-rule:evenodd}.bz-camel [class^=k]{fill-rule:nonzero;stroke-width:3.5;stroke-linejoin:round}' +
    [['k1', '#c5c900'], ['k2', '#6eb500'], ['k3', '#61c71b'], ['k4', '#9ec81e']].map(function (c) { return '.bz-camel .' + c[0] + '{fill:' + c[1] + ';stroke:' + c[1] + '}'; }).join('') +
    '.bz-walk .bz-leg{animation:bz-leg var(--step) linear infinite}.bz-walk .bz-shin{animation:bz-shin var(--step) ease-in-out infinite}' +
    '.bz-walk .bz-front,.bz-walk .bz-front .bz-shin{animation-delay:calc(var(--step)*-.9)}.bz-walk .bz-far,.bz-walk .bz-far .bz-shin{animation-delay:calc(var(--step)*-.5)}' +
    '.bz-walk .bz-far.bz-front,.bz-walk .bz-far.bz-front .bz-shin{animation-delay:calc(var(--step)*-.4)}' +
    '@keyframes bz-leg{0%,to{transform:rotate(calc(17deg + var(--tilt,0deg)))}60%{transform:rotate(calc(-17deg + var(--tilt,0deg)));animation-timing-function:ease-in-out}}' +
    '@keyframes bz-shin{0%,56%{transform:rotate(0)}78%{transform:rotate(-34deg)}to{transform:rotate(0)}}' +
    '.bz-walk .bz-camel{animation:bz-sway calc(var(--step)/2) ease-in-out infinite alternate}@keyframes bz-sway{from{transform:rotate(-.8deg)}to{transform:translateY(-3%) rotate(.8deg)}}' +
    '.bz-walk .bz-head{animation:bz-nod calc(var(--step)/2) ease-in-out infinite alternate}@keyframes bz-nod{from{transform:rotate(-3deg)}to{transform:rotate(4deg)}}' +
    '.bz-rest .bz-head{animation:bz-look 11s ease-in-out infinite}@keyframes bz-look{0%,22%,to{transform:rotate(0)}30%,46%{transform:rotate(-5deg)}56%,80%{transform:rotate(4deg)}}' +
    '@keyframes bz-caravan{from{transform:translateX(100vw)}to{transform:translateX(-100%)}}' +
    '.bz-type{font:13px/19px ui-monospace,monospace;white-space:pre;overflow:hidden}.bz-type::after{content:"\\2588";animation:bz-caret 1.100s infinite}' +
    '.bz-haunt{animation:bz-haunt 15s ease-in-out infinite}.bz-haunt svg,.bz-figure svg{display:block;width:100%;height:auto}' +
    '@keyframes bz-witch{0%{transform:translate(calc(100vw + 60px),34vh)}42%,100%{transform:translate(-140px,16vh)}}' +
    '.bz-bulb{animation:bz-twinkle 2.400s infinite}.bz-glow{animation:bz-flicker 2.800s infinite}.bz-bob{animation:bz-bob 1.100s ease-in-out infinite alternate}' +
      '.bz-night{animation:bz-storm 9s infinite}.bz-hang{animation:bz-sway 2.800s ease-in-out infinite alternate}.bz-eyes,.bz-peek{animation:bz-blink 5s infinite;transform-box:fill-box;transform-origin:center}' +
      '.bz-fog{animation:bz-fog 40s linear infinite}.bz-fog.bz-slow{animation-duration:70s;animation-direction:reverse}';

  // Beside the page on a wide window there is room for more.
  CSS += '@media (min-width:1500px) and (min-height:700px){.bz-corner:not(.bz-type,.bz-small,.bz-graves){scale:1.7;transform-origin:100% 100%}.bz-corner.bz-left.bz-left{transform-origin:0 100%}' +
    '.bz-moon,.bz-perch{scale:1.5;transform-origin:100% 0}}';

  /** Puts one more thing on the page. Screen readers skip it, and the bz class keeps taps going through to the page below. */
  function add(html, css, cls) {
    var el = document.createElement('div');
    el.className = 'bz ' + (cls || '');
    el.setAttribute('aria-hidden', 'true');
    el.style.cssText = css;
    el.innerHTML = html;
    document.body.appendChild(el);
    return el;
  }
  /** A canvas over the page that no tap can hit, or with the class bz-back behind it. */
  function layer(css, cls) {
    var c = document.createElement('canvas');
    c.className = 'bz ' + (cls || '');
    c.setAttribute('aria-hidden', 'true');
    c.style.cssText = css;
    document.body.appendChild(c);
    return c;
  }
  // ---- how often a scene draws ---------------------------------------------------------------------
  /** Draws up to so many times a second, and not at all while the page is hidden. In between nothing runs, not even an empty frame, since
   *  without a graphics chip each of those costs as much as the page is large. On a weak computer it takes its time: a message to ourselves
   *  arrives when the page is done with painting, and a scene gets a quarter of the page's time at most, together with the weather in it. Where that is over, it draws less
   *  often, and as soon as there is room again, more. weary: how many have to, so small extras stay out. */
  function paced(rate, draw) {
    paced.many++;
    var last = 0, from = 0, count = 0, cost = 0, gap = 0, waits = false, tired = false, mail = new MessageChannel(), fastest = function () { return 1000 / (typeof rate === 'function' ? rate() : rate); };
    mail.port1.onmessage = function () {
      if (++count < 5) return; // the first ones prepare things
      cost += (Math.min(performance.now() - from, cost * 3 + 25) - cost) * 0.12;
      paced.cost = cost;
      gap = Math.min(2000, cost * 4 * paced.many);
      if (!tired && gap > fastest() * 2) { tired = true; paced.weary++; } else if (tired && gap < fastest() * 1.2) { tired = false; paced.weary--; }
    };
    function frame(t) {
      waits = false;
      if (document.hidden) return;
      if (t - last >= Math.max(gap, fastest()) - 5) {
        last = t; from = performance.now();
        draw(t);
        mail.port2.postMessage(0);
      }
      next();
    }
    function next() {
      if (waits) return;
      waits = true;
      var left = last + Math.max(gap, fastest()) - performance.now() - 10;
      if (left > 5) setTimeout(function () { requestAnimationFrame(frame); }, left); else requestAnimationFrame(frame);
    }
    document.addEventListener('visibilitychange', function () { if (!document.hidden) next(); });
    next();
  }
  paced.many = paced.weary = paced.cost = 0;
  /** Repeats something at random intervals, given in seconds, while the page is on screen. */
  function every(from, to, work) {
    (function again() {
      setTimeout(function () {
        if (!document.hidden) work();
        again();
      }, random(from, to) * 1000);
    })();
  }

  // ---- where things stand ----------------------------------------------------------------------
  var header, top = 0, floor = innerHeight;
  /** Where the site's bars end and where the visible page ends. Called again when the window changes. */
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
  function trollbox() { // the box at the bottom, closed or open. Null when it fills the screen.
    var el = document.querySelector('.trollbox'), r = el && el.offsetParent !== undefined && el.getBoundingClientRect();
    return r && r.width && r.top > top + 60 ? r : null;
  }

  // ---- christmas: still parts --------------------------------------------------------------------
  /** The string of bulbs under the site's header. */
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
  function wallpaper() { // snowy hills with a few trees, a cabin, presents, candy canes and lanterns under strings of lights, behind the page. The same on every page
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
    function pines(x, base, k) { // far away and plain, two or three of different heights
      for (var i = 0, many = some(0, 1) < 0.5 ? 2 : 3; i < many; i++) {
        var px = x + (i - 1) * 24 * k + some(-5, 5), t = some(46, 92) * k, e = t * 0.27;
        for (var j = 0; j < 3; j++) still += '<path fill="' + green[j % 2] + '" d="M' + n(px) + ' ' + n(base - t + j * t * 0.22) + 'L' + n(px + e * (0.55 + j * 0.23)) + ' ' + n(base - t + (j + 1.7) * t * 0.27) + 'H' + n(px - e * (0.55 + j * 0.23)) + 'Z"/>';
        still += '<path stroke="' + snowy + '" stroke-width="2" stroke-linecap="round" d="M' + n(px - e * 0.2) + ' ' + n(base - t * 0.86) + 'L' + n(px) + ' ' + n(base - t) + 'L' + n(px + e * 0.2) + ' ' + n(base - t * 0.86) + '" fill="none"/>';
      }
    }
    function box(x, base, wide, tall, color, ribbon) {
      still += '<path fill="' + color + '" d="M' + n(x) + ' ' + n(base - tall) + 'h' + n(wide) + 'v' + n(tall) + 'h' + n(-wide) + 'z"/><path fill="' + ribbon + '" d="M' + n(x + wide * 0.42) + ' ' + n(base - tall) + 'h' + n(wide * 0.16) + 'v' + n(tall) + 'h' + n(-wide * 0.16) + 'z"/>' +
        '<path fill="none" stroke="' + ribbon + '" stroke-width="' + n(wide * 0.09) + '" d="M' + n(x + wide / 2) + ' ' + n(base - tall) + 'c' + n(-wide * 0.45) + ' ' + n(-wide * 0.42) + ' ' + n(-wide * 0.45) + ' 0 0 0c' + n(wide * 0.45) + ' ' + n(-wide * 0.42) + ' ' + n(wide * 0.45) + ' 0 0 0"/>';
    }
    function gifts(x, base, k) {
      box(x - 34 * k, base, 32 * k, 26 * k, '#c8323c', '#f3d27a');
      box(x + 4 * k, base, 27 * k, 36 * k, '#2f74b5', '#f4f7fb');
      box(x - 15 * k, base + 3, 23 * k, 17 * k, '#2f8a55', '#e6565f');
    }
    function cane(x, base, k, way) {
      var d = 'M' + n(x) + ' ' + n(base) + 'V' + n(base - 62 * k) + 'a' + n(12 * k) + ' ' + n(12 * k) + ' 0 0 ' + (way > 0 ? 1 : 0) + ' ' + n(24 * k * way) + ' 0v' + n(9 * k);
      still += '<path fill="none" stroke="#f6f4f2" stroke-width="' + n(8 * k) + '" stroke-linecap="round" d="' + d + '"/><path fill="none" stroke="#d8343f" stroke-width="' + n(8 * k) + '" stroke-dasharray="' + n(7 * k) + ' ' + n(8 * k) + '" d="' + d + '"/>';
    }
    function canes(x, base, k) { // two that lean together
      cane(x - 15 * k, base, k, -1);
      cane(x + 13 * k, base + 2, k * 0.82, 1);
    }
    function cabin(x, base, k) {
      function R(a, b, c, d, fill) { return '<path fill="' + fill + '" d="M' + n(x + a * k) + ' ' + n(base - b * k) + 'h' + n(c * k) + 'v' + n(d * k) + 'h' + n(-c * k) + 'z"/>'; }
      still += R(20, 86, 12, 30, '#6b4634') + R(18, 89, 16, 6, snowy) + R(-42, 44, 84, 46, '#5b3a28') + R(-7, 28, 15, 30, '#3a2418') +
        '<circle cx="' + n(x - 24 * k) + '" cy="' + n(base - 23 * k) + '" r="' + n(24 * k) + '" fill="url(#bz-w1)"/><circle cx="' + n(x + 25 * k) + '" cy="' + n(base - 23 * k) + '" r="' + n(24 * k) + '" fill="url(#bz-w1)"/>' +
        R(-32, 31, 16, 15, '#ffd778') + R(17, 31, 16, 15, '#ffd778') +
        '<path stroke="#5b3a28" stroke-width="' + n(2 * k) + '" d="M' + n(x - 24 * k) + ' ' + n(base - 31 * k) + 'v' + n(15 * k) + 'M' + n(x + 25 * k) + ' ' + n(base - 31 * k) + 'v' + n(15 * k) + '"/>' +
        '<path fill="' + snowy + '" d="M' + n(x - 54 * k) + ' ' + n(base - 40 * k) + 'L' + n(x) + ' ' + n(base - 84 * k) + 'L' + n(x + 54 * k) + ' ' + n(base - 40 * k) + 'q' + n(-9 * k) + ' ' + n(9 * k) + ' ' + n(-18 * k) + ' 1q' + n(-12 * k) + ' ' + n(8 * k) + ' ' + n(-22 * k) + ' 0q' + n(-14 * k) + ' ' + n(8 * k) + ' ' + n(-28 * k) + ' 0q' + n(-10 * k) + ' ' + n(8 * k) + ' ' + n(-22 * k) + ' 0q' + n(-10 * k) + ' ' + n(6 * k) + ' ' + n(-18 * k) + ' -1z"/>';
    }
    function lantern(x, base, k) {
      still += '<circle cx="' + n(x) + '" cy="' + n(base - 92 * k) + '" r="' + n(44 * k) + '" fill="url(#bz-w1)"/><path stroke="' + iron + '" stroke-width="' + n(4 * k) + '" stroke-linecap="round" fill="none" d="M' + n(x) + ' ' + n(base) + 'V' + n(base - 80 * k) + 'M' + n(x - 8 * k) + ' ' + n(base) + 'h' + n(16 * k) + '"/>' +
        '<path fill="#ffdc85" stroke="' + iron + '" stroke-width="' + n(2 * k) + '" d="M' + n(x - 6 * k) + ' ' + n(base - 80 * k) + 'h' + n(12 * k) + 'l' + n(3 * k) + ' ' + n(-20 * k) + 'h' + n(-18 * k) + 'z"/><path fill="' + snowy + '" d="M' + n(x - 12 * k) + ' ' + n(base - 100 * k) + 'q' + n(12 * k) + ' ' + n(-15 * k) + ' ' + n(24 * k) + ' 0z"/>' +
        '<path fill="#d8343f" d="M' + n(x) + ' ' + n(base - 70 * k) + 'l' + n(-10 * k) + ' ' + n(-6 * k) + 'v' + n(12 * k) + 'zl' + n(10 * k) + ' ' + n(-6 * k) + 'v' + n(12 * k) + 'z"/>';
    }
    function fir(size, given) { return function (x, base, k) { if (given) gifts(x + size * k * 0.36, base + 3, k * 0.75); tree(x, base, size * k); }; }
    function hang(x, y, long, k, i) { // ornaments and stars on threads
      var c = COLORS[i % COLORS.length], end = y + long, star = '';
      still += '<path stroke="' + (light ? '#8fa3b5' : '#5d7186') + '" d="M' + n(x) + ' ' + n(y) + 'V' + n(end) + '"/>';
      if (i % 3 === 1) {
        for (var p = 0; p < 10; p++) { var r = (p % 2 ? 5 : 12) * k, q = p * Math.PI / 5 - Math.PI / 2; star += (p ? 'L' : 'M') + n(x + Math.cos(q) * r) + ' ' + n(end + 11 * k + Math.sin(q) * r); }
        still += '<path fill="#ffd84a" d="' + star + 'Z"/>';
      } else {
        still += '<circle cx="' + n(x) + '" cy="' + n(end + 12 * k) + '" r="' + n(11 * k) + '" fill="' + c + '"/><path fill="none" stroke="#fff" stroke-opacity=".65" stroke-width="' + n(2 * k) + '" d="M' + n(x - 10 * k) + ' ' + n(end + 14 * k) + 'q' + n(10 * k) + ' ' + n(5 * k) + ' ' + n(20 * k) + ' 0"/>' +
          '<path fill="#e2c777" d="M' + n(x - 3.5 * k) + ' ' + n(end - 2 * k) + 'h' + n(7 * k) + 'v' + n(5 * k) + 'h' + n(-7 * k) + 'z"/>';
      }
    }
    function hillside(base, hill, edge, gap, phone, things) { // a hill, and a few different things on it with room between them. The last thing is for the right edge
      still += '<path fill="' + hill + '" d="M0 ' + n(base - 6) + 'Q' + n(w * 0.25) + ' ' + n(base - 26) + ' ' + n(w * 0.5) + ' ' + n(base - 8) + 'T' + w + ' ' + n(base - 10) + 'V' + h + 'H0Z"/>';
      // On a wide window the page covers the middle, so the outer ones stand in the free space beside it.
      var last = w < 700 ? 0 : Math.max(1, Math.round((w - 2 * edge) / gap));
      for (var i = 0; i <= last; i++) {
        var x = last ? edge + (w - 2 * edge) * i / last + (i && i < last ? some(-0.2, 0.2) * gap : 0) : w * phone;
        things[i && i === last ? things.length - 1 : i % (things.length - 1)](x, base + some(-2, 7), some(0.85, 1.15) * size);
      }
    }
    var snowy = light ? '#ffffff' : '#dfeaf5', iron = light ? '#4a5866' : '#8295a8', size = Math.max(0.8, Math.min(1.25, h / 800)), side = Math.max(90, (w - 1440) / 2);
    string(h * 0.09, Math.max(2, Math.round(w / 260)), 26);
    string(h * 0.27, Math.max(1, Math.round(w / 420)), 40);
    for (var x = w * 0.13, i = 0; x < w; x += some(120, 230), i++) hang(x, 0, h * some(0.13, 0.36), some(0.75, 1.15) * size, i);
    hillside(h * 0.64, hills[0], side * 0.6, 260, 0.24, [cabin, pines, fir(84), pines, pines]);
    hillside(h * 0.81, hills[1], side * 0.42, 340, 0.82, [fir(135), canes, gifts, lantern, fir(112, true), lantern]);
    hillside(h, hills[2], side + 60, 430, 0.42, [canes, lantern, fir(190, true), gifts, gifts]);
    var glow = '<defs>' + COLORS.map(function (c, i) { return '<radialGradient id="bz-w' + i + '"><stop offset="0" stop-color="' + c + '" stop-opacity=".55"/><stop offset="1" stop-color="' + c + '" stop-opacity="0"/></radialGradient>'; }).join('') + '</defs>';
    var strong = { light: [0.2, 0.4], heavy: [0.6, 1] }[look.wall] || (light ? [0.26, 0.65] : [0.4, 0.75]); // the trees, and their lights
    return add([still].concat(bulbs).map(function (part, i) {
      return '<div style="position:absolute;left:0;top:0;opacity:' + strong[i ? 1 : 0] + '"><svg width="' + w + '" height="' + h + '"' + (i ? ' style="animation:bz-shine 3.600s ease-in-out ' + (i - 1) * -1.8 + 's infinite"' : '') + '>' + (i ? '' : glow) + part + '</svg></div>';
    }).join(''), 'left:0;top:' + top + 'px;width:' + w + 'px;height:' + h + 'px;overflow:hidden', 'bz-back');
  }
  /** Santa's hat on the site's logo. */
  function hat() {
    var logo = document.querySelector('.header-logo-img');
    if (!logo || !header || !logo.offsetWidth) return;
    var r = logo.getBoundingClientRect(), el = add(HAT, 'position:absolute;left:' + (r.left - header.getBoundingClientRect().left - 5) + 'px;top:' + (r.top + r.height / 2 - 20) + 'px;transform:rotate(-14deg);z-index:1');
    header.appendChild(el);
  }

  // ---- snow ------------------------------------------------------------------------------------------
  // Flakes fall, and the closer ones settle on whatever has a top edge: cards, posts, the search box,
  // the trollbox and the floor. Snow is kept as heights in narrow columns. Sideways strokes push it
  // along, and what is pushed rolls up into a ball.
  var COL = 3, STORE = '__bazaarShellSnow';
  var LEDGES = '.listings-product, .forum-topic, .forum-post, .view-listing-main-photo-container, .view-listing-sidebar, .view-profile-sidebar, .comment, .review, ' +
    '.search-page-search-form input[type=text], .home-search input[type=text], .homepage-categories-actions a, .button, .msg-box, .msg-search-username-input';
  var firsts = new Map();
  /** In the site's List view, whether this listing is the 'first' row or one of the 'rest'. Snow on every one of them looks striped. */
  function inList(el) {
    var list = el.matches('.listings-product') && el.closest('.listings-compressed');
    if (!list) return '';
    if (!firsts.has(list)) firsts.set(list, Array.prototype.filter.call(list.querySelectorAll('.listings-product'), function (one) { return one.getBoundingClientRect().height > 10; })[0]);
    return firsts.get(list) === el ? 'first' : 'rest';
  }
  /** Whether you can see where an element begins. Nothing lies in the air on one without a color, picture or line of its own. */
  var visible = new WeakMap();
  function shows(el) {
    if (!visible.has(el)) {
      var s = getComputedStyle(el), clear = /^transparent$|,\s*0\)$/;
      visible.set(el, el.matches('.view-listing-main-photo-container') || s.backgroundImage !== 'none' || !clear.test(s.backgroundColor) || parseFloat(s.borderTopWidth) > 0 && !clear.test(s.borderTopColor));
    }
    return visible.get(el);
  }
  /** All of the falling and lying snow. It draws on two canvases itself, so it also moves while Android's animations are off. */
  function snow() {
    // many: flakes for the size of the window. fall: how fast. wind: pixels a second. full: seconds until a card has all its snow
    var level = { light: { many: 1, fall: 1, full: 45 }, high: { many: 4.4, fall: 1.4, full: 16 }, blizzard: { many: 7, fall: 7, wind: 430, full: 9 }, tornado: { many: 9, fall: 6, wind: 640, full: 9, twister: true } }[look.snow] ||
      { many: 2.1, fall: 1.15, full: 27 };
    var storm = level.wind || 0, piling = look.pile !== false;
    var ratio = Math.min(window.devicePixelRatio || 1, 2), white = light ? '#ffffff' : '#edf0f3', edge = 'rgba(120,150,185,.6)';
    var air = layer('left:0;top:0;z-index:96'), g = air.getContext('2d');      // moves: flakes, balls, the floor
    var still = layer('position:absolute;left:0;top:0;z-index:94'), s = still.getContext('2d'); // scrolls with the page
    var w = 0, h = 0, from = 0, tall = 0;

    // ---- settled snow
    var all = new Map(), near = [], ground = ledge(null, chat ? 13 : 32, 90), box = ledge(null, 13, 22);
    // Snow gets as thick as max quickly, and then slowly deeper for as long as the page stays open, up to deep.
    /**
     * Something that snow can lie on: el is an element, or null for the floor and the trollbox, whose place never scrolls.
     * d holds how high the snow is in each column, cap how high it gets quickly, far how high it gets in the end.
     */
    function ledge(el, max, deep) {
      var none = new Float32Array(0);
      return { el: el, max: max, deep: deep, x: 0, y: 0, w: 0, d: none, cap: none, far: none, waited: 0, wave: random(0, 9), dirty: true, fixed: !el, on: false };
    }
    /** What someone reads stays free: posts and comments only get a thin layer on the one above them. */
    function depthFor(el, width, height) {
      return el.matches('.forum-topic, .forum-post, .comment, .review, .msg-box, .msg-search-username-input') ? 14 : Math.min(el.matches('input') ? 84 : height < 60 ? 30 : 58, Math.max(16, width * 0.28));
    }
    function widen(l, width) { // keeps what already lies there
      var n = Math.ceil(width / COL) + 1;
      l.w = width;
      if (n === l.d.length) return;
      var d = new Float32Array(n), cap = new Float32Array(n), far = new Float32Array(n), a = random(0, 9), b = random(0, 9);
      for (var i = 0; i < n; i++) {
        var x = i * COL, side = l === ground ? 1 : Math.min(1, x / 13, (width - x) / 13);
        d[i] = l.d[i] || 0;
        cap[i] = l.max * Math.sqrt(Math.max(0, side)) * (0.8 + 0.13 * Math.sin(x / 58 + a) + 0.07 * Math.sin(x / 23 + b));
        var bend = 1 - Math.min(1, Math.min(x, width - x) / (l.deep * 0.45)); // round at both ends
        far[i] = l === ground ? l.deep * (0.66 + 0.24 * Math.sin(x / 170 + a) + 0.1 * Math.sin(x / 61 + b))
          : Math.max(cap[i], l.deep * Math.sqrt(Math.max(0, 1 - bend * bend)) * (0.76 + 0.17 * Math.sin(x / 95 + b) + 0.07 * Math.sin(x / 37 + a)));
      }
      l.d = d; l.cap = cap; l.far = far; l.dirty = true;
    }
    /** Gives a new page some snow at once, part being how much of its quick height. */
    function fill(l, part) { for (var i = 0; i < l.d.length; i++) l.d[i] = Math.max(l.d[i], l.cap[i] * part); l.dirty = true; }
    /** How much of its quick height there is, from 0 to 1. */
    function filled(l) { var sum = 0, room = 0; for (var i = 0; i < l.d.length; i++) { sum += l.d[i]; room += l.cap[i]; } return room ? Math.min(1, sum / room) : 0; }
    /** How high the snow is at a place on the screen. */
    function heightAt(l, x) { return l.d[Math.max(0, Math.min(l.d.length - 1, Math.round((x - l.x) / COL)))] || 0; }
    /** Adds snow around a place, spread over five columns. over lets it pile higher than usual, for a heap that you pushed. */
    function put(l, x, amount, over) {
      var i = Math.round((x - l.x) / COL);
      [[0, 0.44], [-1, 0.2], [1, 0.2], [-2, 0.08], [2, 0.08]].forEach(function (p) {
        var k = i + p[0];
        if (k >= 0 && k < l.d.length) l.d[k] = Math.max(l.d[k], Math.min(Math.max(l.cap[k] * (over || 1), l.far[k]), l.d[k] + amount * p[1]));
      });
      l.dirty = true;
    }
    function grow(l, time) { // an even blanket that gets thicker everywhere, not a heap under each flake
      var part = time / level.full / (l === ground ? 2.2 : 1), more = false, slow = 0;
      l.waited += time;
      if (l.waited > 2.5) { slow = l.waited / level.full / 18; l.waited = 0; } // too slow to see, so there is no need to draw it often
      for (var i = 0; i < l.d.length; i++) {
        var room = l.cap[i] - l.d[i], over = l.d[i] - l.far[i];
        if (room > 0.05) { l.d[i] += Math.min(room, l.cap[i] * part); more = true; } else if (over > 0.3) { l.d[i] -= over * 0.03; more = true; } else if (slow && over < -0.05) { l.d[i] -= over * Math.min(1, slow); more = true; } // the deeper, the slower
      }
      if (!more) return;
      for (i = 1; i + 1 < l.d.length; i++) l.d[i] += 0.22 * ((l.d[i - 1] + l.d[i + 1]) / 2 - l.d[i]);
      l.dirty = true;
    }
    function settle(l) { // steep edges slide
      for (var i = 0; i + 1 < l.d.length; i++) {
        var diff = l.d[i] - l.d[i + 1];
        if (Math.abs(diff) > 2.2 + 0.1 * Math.max(l.d[i], l.d[i + 1])) { diff *= 0.22; l.d[i] -= diff; l.d[i + 1] += diff; }
      }
    }
    /** Where the edge is on the screen right now. */
    function topOf(l) { return l.fixed ? l.y : l.y - scrollY; }
    /** Draws the snow of one edge as a single smooth shape. y is where the edge is on that canvas. */
    function draw(c, l, y) {
      var n = l.d.length, any = false, i;
      for (i = 0; i < n; i++) if (l.d[i] > 0.5) { any = true; break; }
      if (!any) return;
      // Deep snow bulges out at the sides and hangs over the front edge a little.
      var out = l === ground ? 0 : Math.min(3.5, l.d[n >> 1] * 0.1), wide = (l.w + 2 * out) / l.w;
      function at(k) { return l.x - out + Math.min(l.w, k * COL) * wide; }
      function under(k) { return y + Math.min(1.5, l.d[k]) + (l === ground ? 0 : Math.min(6, Math.max(0, l.d[k] - 8) * 0.2) * (0.7 + 0.3 * Math.sin(k / 9 + l.wave))); }
      c.beginPath();
      c.moveTo(at(0), under(0));
      c.lineTo(at(0), y - l.d[0]);
      for (i = 0; i + 1 < n; i++) c.quadraticCurveTo(at(i), y - l.d[i], (at(i) + at(i + 1)) / 2, y - (l.d[i] + l.d[i + 1]) / 2);
      c.lineTo(at(n - 1), y - l.d[n - 1]);
      for (i = n - 1; i >= 0; i -= 3) c.lineTo(at(i), under(i));
      c.lineTo(at(0), under(0));
      c.closePath();
      c.fillStyle = white;
      c.fill();
      if (light) { c.strokeStyle = edge; c.lineWidth = 0.8; c.stroke(); }
    }

    // ---- finding the edges
    /** Looks for everything near the screen that snow can lie on. The page changes by itself, so this runs again every 0.7 seconds. */
    function findEdges() {
      var t = trollbox();
      box.on = !!t && piling;
      if (t) { box.x = t.left; box.y = t.top; widen(box, t.width); }
      firsts = new Map();
      ground.on = piling && !typing; ground.x = 0; ground.y = floor; ground.deep = chat ? 24 : Math.max(44, Math.min(100, (floor - top) * 0.13)); widen(ground, w);
      near = [];
      if (!piling) return;
      Array.prototype.forEach.call(document.querySelectorAll(LEDGES), function (el) {
        var r = el.getBoundingClientRect();
        if (r.bottom < -h || r.top > h * 1.6 || r.width < 60 || r.height < 20 || near.length > 26) return;
        if (el.parentElement.closest('.header, .trollbox, .secondary-header') || !shows(el)) return;
        var l = all.get(el), row = inList(el);
        if (row === 'rest' && look.pile_list !== 'thin') return;
        if (!l) {
          var part = row && look.pile_list === 'thin' ? 0.25 : 1;
          all.set(el, l = ledge(el, (r.width < 130 ? 7 : 11) * Math.max(part, 0.4), depthFor(el, r.width, r.height) * part));
          l.fresh = true;
        }
        if (l.x !== r.left || l.y !== r.top + scrollY) { l.x = r.left; l.y = r.top + scrollY; l.dirty = true; redraw = true; }
        widen(l, r.width);
        // Pages you open while it snows already have some on them.
        if (l.fresh) { l.fresh = false; if (start > 0.02) fill(l, start * random(0.5, 0.9)); }
        near.push(l);
      });
    }
    var redraw = true, drawn = 0;
    /**
     * The snow on cards sits on a canvas that scrolls with the page, two screens high. So scrolling costs nothing, and it only gets drawn again
     * when some of it changed or you get close to its end.
     */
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
      if (!near.some(function (l) { return l.dirty; }) && near.length === drawn) return;
      drawn = near.length;
      s.clearRect(0, 0, w, tall); // deep snow can reach the box above, so all of it is drawn again
      near.forEach(function (l) { l.dirty = false; draw(s, l, l.y - from); });
    }

    // ---- flakes
    // Small uneven specks, not drawn crystals: from a distance that is what snow looks like. In a storm
    // they are streaks along their way.
    var flakes = [], shapes = [], twist = 0;
    /** One soft flake, drawn once and then stamped in any size. */
    function speck() {
      var c = document.createElement('canvas'), q = c.getContext('2d'), n = 9, flat = random(0.62, 0.95), i;
      c.width = c.height = 32;
      q.translate(16, 16); q.scale(1, flat);
      function at(k) { var a = k * 6.2832 / n, far = 10.5 * reach[k % n]; return [Math.cos(a) * far, Math.sin(a) * far]; }
      var reach = [];
      for (i = 0; i < n; i++) reach.push(random(0.78, 1.12));
      q.beginPath();
      for (i = 0; i <= n; i++) {
        var a = at(i), b = at(i + 1), mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        if (i) q.quadraticCurveTo(a[0], a[1], mid[0], mid[1]); else q.moveTo(mid[0], mid[1]);
      }
      q.fillStyle = q.shadowColor = tint; q.shadowBlur = 5;
      q.fill();
      return c;
    }
    var tint = light ? '#7f9cbd' : '#f3f4f5';
    for (var made = 0; made < 9; made++) shapes.push(speck());
    /** Starts a flake at the top, or anywhere on the screen for the very first ones. Used again and again for the same flakes. */
    function flake(f, anywhere) {
      var z = f.z = Math.pow(Math.random(), 1.5); // 0 is far away, 1 is close
      f.k = shapes[Math.floor(random(0, shapes.length))];
      f.r = 0.85 + z * 1.55; f.o = 0.4 + z * 0.5; f.close = z > 0.25;
      f.v = (15 + z * 21 + random(-3, 3)) * level.fall;
      f.x = random(-40, w + 40); f.y = anywhere ? random(top, h) : random(-30, top);
      if (storm && !anywhere && Math.random() < 0.6) { f.x = wind > 0 ? random(-60, 0) : random(w, w + 60); f.y = random(top - 40, h * 0.9); } // blown in from the side
      f.a = random(0, 6.3); f.s = random(0.25, 0.7); f.spin = random(-0.5, 0.5);
      f.px = f.x; f.py = f.y;
      f.up = level.twister && Math.random() < 0.6 ? random(0.02, 1) : 0; f.wide = random(0.7, 1.15); // these go round in the funnel
      return f;
    }
    /** How many flakes this window gets. */
    function count() { return Math.round(Math.min(700, w * h / 13400 * level.many)); }
    /** The funnel: narrow at the bottom, wide at the top, wandering over the page. */
    function whirl(f, dt) {
      var u = f.up += dt * 0.16 * (0.6 + f.z);
      if (u > 1) { u = f.up = 0.02; f.px = null; }
      f.a += dt * 7.5 / (0.35 + u);
      var reach = (0.03 + 0.34 * Math.pow(u, 1.5)) * Math.min(w, 1000) * f.wide + 8, middle = w * (0.5 + 0.36 * Math.sin(twist * 0.23)) + Math.sin(twist * 1.3 + u * 3.4) * 34 * u;
      f.x = middle + Math.cos(f.a) * reach;
      f.y = floor - u * (floor - top) + Math.sin(f.a) * reach * 0.17;
      f.o = 0.5 + 0.4 * Math.sin(f.a); // the far side is dimmer
      if (f.px === null) { f.px = f.x; f.py = f.y; }
    }
    /** Turning flakes when it is calm, streaks in a storm. */
    function drawFlakes() {
      if (!storm) {
        flakes.forEach(function (f) {
          var cos = Math.cos(f.a * f.spin * 4) * ratio, sin = Math.sin(f.a * f.spin * 4) * ratio, d = f.r * 1.5;
          g.globalAlpha = f.o;
          g.setTransform(cos, sin, -sin, cos, f.x * ratio, f.y * ratio);
          g.drawImage(f.k, -d, -d, d * 2, d * 2);
        });
        g.setTransform(ratio, 0, 0, ratio, 0, 0);
      } else {
        g.strokeStyle = tint; g.lineCap = 'round';
        for (var part = 0; part < 4; part++) { // a few brushes for all of them is much quicker than one for each
          g.globalAlpha = 0.3 + part * 0.19; g.lineWidth = 1.1 + part * 0.62;
          g.beginPath();
          flakes.forEach(function (f) {
            if (Math.min(3, Math.floor((f.up ? f.o - 0.1 : f.z) * 4)) !== part) return;
            var dx = f.x - f.px, dy = f.y - f.py, long = Math.hypot(dx, dy), k = long > 24 ? 24 / long : 1;
            if (long < 0.6) { dx = 0.6; dy = 0; k = 1; }
            g.moveTo(f.x - dx * k, f.y - dy * k); g.lineTo(f.x, f.y);
          });
          g.stroke();
        }
      }
      g.globalAlpha = 1;
    }

    // ---- balls and spray
    var balls = [], bits = [];
    /** A ball is as big as the snow in it. */
    function radius(b) { return Math.min(42, Math.sqrt(b.snow * COL / 3.1)); }
    /** Loose bits that fly up and fall down again. */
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
    /** A finger or the mouse button went down. */
    function press(x, y) { finger = { x: x, y: y, sx: x, sy: y, t: performance.now(), v: 0, push: null, ball: null }; }
    /** It moved. always is for a mouse, where nothing scrolls the page. */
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
    /** Clears the snow between two points, heaps some of it up in front and puts the rest into the ball that rolls along. */
    function push(f, x0, x1, y, dir) {
      awake = performance.now();
      var a = Math.min(x0, x1) - 11, b = Math.max(x0, x1) + 11, held = null;
      balls.forEach(function (o) {
        var p = place(o);
        if (Math.abs(p.y - y) < o.r + 22 && p.x > a - o.r && p.x < b + o.r) held = o;
      });
      edges().forEach(function (l) {
        var t = topOf(l);
        if (y < t - Math.max(l.max, heightAt(l, x1), heightAt(l, x0)) - 24 || y > t + 24 || b < l.x || a > l.x + l.w) return;
        var got = scoop(l, a, b, 0.88);
        if (got < 0.6) return;
        for (var ahead = 0; ahead < 5; ahead++) put(l, x1 + dir * (16 + ahead * 6), got * 0.07, 1.9); // it heaps up in front
        spray(x1 + dir * 10, t - 6, Math.min(7, Math.ceil(got / 5)), dir, 1);
        if (!held || held.l !== l) {
          if (balls.length > 7) balls.shift();
          balls.push(held = { l: l, x: x1 + dir * 14, y: 0, vx: 0, vy: 0, snow: 0, r: 0, turn: 0 });
        }
        held.snow += got * 0.6;
      });
      if (!held) return;
      f.ball = held;
      held.r = radius(held);
      var to = x1 + dir * (12 + held.r * 0.7);
      held.turn += (to - held.x) / Math.max(5, held.r);
      held.x = to; held.vx = 0; held.held = true;
    }
    /** Let go. The ball keeps the speed that the finger had. */
    function release() {
      if (finger && finger.ball) { finger.ball.held = false; finger.ball.vx = Math.max(-620, Math.min(620, finger.v)); }
      finger = null;
    }
    /** Where a ball is on the screen: on an edge (b.l) or falling. */
    function place(b) { return { x: b.x, y: b.l ? topOf(b.l) - heightAt(b.l, b.x) * 0.4 - b.r : b.y }; }
    /** A ball that hits the floor falls apart into a heap. */
    function burst(b) {
      var width = Math.max(10, b.r * 2.2);
      for (var x = -width; x <= width; x += COL) put(ground, b.x + x, b.snow * COL / (width * 2) * (1.4 - Math.abs(x) / width), 1.45);
      spray(b.x, floor - heightAt(ground, b.x) * 0.7 - 6, Math.min(26, 6 + Math.round(b.r)), 0, 0.8 + b.r / 40);
      balls.splice(balls.indexOf(b), 1);
    }
    /** One moment of a ball that nobody holds: it slows down, gathers snow, and falls when the edge ends. */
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
    /** Too small to be a ball yet, or off the screen: nothing. */
    function drawBall(b) {
      var p = place(b);
      if (b.r < 3.5 || p.y < top - 40 || p.y > h + 40) return;
      g.save();
      g.translate(p.x, p.y);
      // Plain snow, a little uneven so you see it roll.
      g.rotate(b.turn);
      g.beginPath();
      for (var i = 0; i <= 10; i++) {
        var a = i * 0.62832, c = a + 0.31416, far = b.r * (1 + 0.035 * Math.sin(i % 10 * 2.6));
        if (i) g.quadraticCurveTo(Math.cos(a) * far * 1.04, Math.sin(a) * far * 1.04, Math.cos(c) * b.r, Math.sin(c) * b.r); else g.moveTo(Math.cos(c) * b.r, Math.sin(c) * b.r);
      }
      g.shadowColor = light ? 'rgba(80,110,145,.55)' : 'rgba(20,30,45,.4)'; g.shadowBlur = 3 * ratio; // sets it off from the snow behind it
      g.fillStyle = white;
      g.fill();
      g.restore();
    }
    /** Everything that has snow on it right now. */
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
    /** The floor keeps its snow when you go to another page. Half an hour later it has melted. */
    function load() {
      try {
        var kept = JSON.parse(localStorage.getItem(STORE));
        if (kept && Date.now() - kept.t < 30 * 60000) {
          for (var i = 0; i < ground.d.length; i++) ground.d[i] = Math.min(ground.cap[i] * 1.5, (kept.d[Math.floor(i * kept.d.length / ground.d.length)] || 0) / 2);
          settle(ground); settle(ground);
        }
      } catch (e) { /* starts bare */ }
      start = filled(ground);
    }
    /** Heights are saved as whole half pixels, to keep it small. */
    function keep() {
      try { localStorage.setItem(STORE, JSON.stringify({ t: Date.now(), d: Array.prototype.map.call(ground.d, function (v) { return Math.round(v * 2); }) })); } catch (e) { /* full */ }
    }

    // ---- running
    var last = 0, before = scrollY, side = Math.random() < 0.5 ? -1 : 1, wind = side * storm, gust = wind, gustEnds = 0, looked = 0, grown = 0, pace = 0.03, eased = 0, plenty = level.many, patience = 15000;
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
    /** Draws one picture from how things stand. */
    function paint() {
      g.clearRect(0, 0, w, h);
      drawFlakes();
      if (ground.on) draw(g, ground, floor);
      if (box.on) draw(g, box, box.y);
      balls.forEach(drawBall);
      g.fillStyle = light ? '#a9bfd6' : white;
      bits.forEach(function (b) { g.beginPath(); g.arc(b.x, b.y, b.r, 0, 6.3); g.fill(); });
      drawStill();
    }
    /** Moves everything on by dt seconds. */
    function step(dt, t) {
      var scrolled = scrollY - before;
      before = scrollY;
      if (storm) { // gusts, and now and then the wind turns
        if (t > gustEnds) { if (Math.random() < 0.14) side = -side; gust = side * storm * random(0.55, 1.7); gustEnds = t + random(700, 2600); }
        wind += (gust - wind) * Math.min(1, dt * 2.4);
        twist += dt;
      } else { // a light breeze that comes and goes
        if (t > gustEnds) { gust = random(-7, 7) * level.fall; gustEnds = t + random(3000, 8000); }
        wind += (gust - wind) * Math.min(1, dt * 0.5);
      }
      var list = edges();
      flakes.forEach(function (f) {
        var y0 = f.y;
        f.px = f.x; f.py = f.y;
        if (f.up) return whirl(f, dt);
        f.a += f.s * dt * (storm ? 6 : 1);
        f.y += (f.v + (storm ? Math.sin(f.a) * 90 : 0)) * dt;
        f.x += (Math.sin(f.a * 2) * 5 + wind * (0.6 + f.z * 0.7)) * dt;
        if (f.x < -65) { if (storm && wind < 0) return flake(f); f.x += w + 130; f.px = f.x; } else if (f.x > w + 65) { if (storm && wind > 0) return flake(f); f.x -= w + 130; f.px = f.x; }
        if (f.close) for (var i = 0; i < list.length; i++) {
          var l = list[i];
          if (f.x < l.x || f.x > l.x + l.w) continue;
          var edgeY = topOf(l) - heightAt(l, f.x);
          // Some land on the first thing below them, others fall past in front of it.
          if (y0 < edgeY + (l.fixed ? 0 : scrolled) && f.y >= edgeY && (l === ground || Math.random() < 0.3)) { flake(f); return; }
        }
        if (f.y > floor + 6) flake(f);
      });
      for (var i = bits.length - 1; i >= 0; i--) {
        var b = bits[i];
        b.vy += 520 * dt; b.vx += storm ? wind * 1.6 * dt : 0; b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.y > floor - heightAt(ground, b.x)) { if (ground.on) put(ground, b.x, b.snow); bits.splice(i, 1); }
      }
      balls.slice().forEach(function (b) { roll(b, dt); });
      list.forEach(function (l) { if (l.dirty) settle(l); });
      if (t - grown > 240) { // often enough to look smooth, and much less to draw
        var time = Math.min(1, (t - grown) / 1000);
        grown = t;
        list.forEach(function (l) { grow(l, time); });
      }
    }
    function frame(t) {
      var dt = last ? Math.min((t - last) / 1000, 0.1) : 0;
      last = t;
      if (t - looked > 700) { looked = t; findEdges(); }
      // A slow phone gets fewer flakes instead of a page that stutters.
      if (dt) pace += (dt - pace) * 0.05;
      if (pace > 0.055 && t - eased > 2500 && level.many > 0.8) { eased = t; level.many *= 0.6; flakes.length = Math.min(flakes.length, count()); }
      // They come back when there is room again, each time a little more carefully.
      if (pace < 0.04 && level.many < plenty && t - eased > patience) { eased = t; patience *= 2; level.many = Math.min(plenty, level.many / 0.6); while (flakes.length < count()) flakes.push(flake({}, false)); }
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
    // 30 drawings a second are plenty for snow, and easier on the battery
    paced(function () { return storm || finger && finger.push || bits.length || balls.some(function (b) { return !b.l || Math.abs(b.vx) > 12; }) ? 60 : 30; }, frame);
    document.addEventListener('visibilitychange', function () { if (document.hidden) { last = 0; keep(); } });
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
    return { puff: function (x) { spray(x, floor - heightAt(ground, x) - 4, 12, 0, 0.9); }, depth: function (x) { return ground.on ? heightAt(ground, x) : 0; } };
  }

  // ---- rain ----------------------------------------------------------------------------------------
  // Most of it falls behind the page, and a few close drops in front. Those splash on whatever has a top edge, the same
  // things that snow lies on. Water gathers there, hangs from the lower edge in beads and drips. Along the bottom puddles
  // grow the longer it rains, with a ring for each drop. In a storm the wind drives it sideways, and the last level has lightning.
  var WET = '__bazaarShellRain';
  function pour() {
    // many: drops for the size of the window. fall: how fast. wind: pixels a second. drip: how much runs off the edges
    var level = { light: { many: 0.4, fall: 0.72, drip: 0.3 }, heavy: { many: 2.1, fall: 1.18, drip: 1.7 }, storm: { many: 2.3, fall: 1.25, wind: 420, drip: 1.5 },
      thunder: { many: 2.6, fall: 1.3, wind: 300, drip: 1.8, bolts: true } }[look.storm] || { many: 1, fall: 1, drip: 0.8 };
    var ratio = Math.min(window.devicePixelRatio || 1, 1.5), tint = light ? '#5f82ab' : '#c3d2ee', shine = light ? 'rgba(95,130,171,' : 'rgba(205,222,250,';
    var far = layer('left:0;top:0', 'bz-back'), b = far.getContext('2d'), front = layer('left:0;top:0;z-index:96'), g = front.getContext('2d');
    var w = 0, h = 0, drops = [], edges = [], bits = [], rings = [], beads = [], falling = [], puddles = [], bolt = null;
    var side = Math.random() < 0.5 ? -1 : 1, wind = side * (level.wind || 0) * 0.6, gust = wind, gustEnds = 0, wet = 0;

    /** How wet it already was on the page before. After twenty minutes it is dry again. */
    try { var kept = JSON.parse(localStorage.getItem(WET)); if (kept && Date.now() - kept.t < 20 * 60000) wet = kept.wet; } catch (e) { /* starts dry */ }
    function keep() { try { localStorage.setItem(WET, JSON.stringify({ t: Date.now(), wet: +wet.toFixed(2) })); } catch (e) { /* full */ } }

    /** Everything near the screen that drops can hit. x, y and so on are places on the screen. */
    function findEdges() {
      var before = edges, t = trollbox();
      edges = [];
      firsts = new Map();
      Array.prototype.forEach.call(document.querySelectorAll(LEDGES), function (el) {
        var r = el.getBoundingClientRect();
        if (r.bottom < top || r.top > h || r.width < 60 || r.height < 20 || edges.length > 26 || el.parentElement.closest('.header, .trollbox, .secondary-header') || !shows(el)) return;
        if (inList(el) === 'rest' && look.pile_list !== 'thin') return;
        var same = before.filter(function (e) { return e.el === el; })[0];
        edges.push({ el: el, x: r.left, y: r.top + scrollY, w: r.width, h: r.height, wave: same ? same.wave : random(0, 9) });
      });
      if (t) edges.push({ el: null, x: t.left, y: t.top + scrollY, w: t.width, h: 0, wave: 1 });
    }
    function topOf(e) { return e.y - scrollY; }

    /** A drop at the top, or anywhere for the very first ones. z is 0 for far away and 1 for close. */
    function drop(d, anywhere) {
      var z = d.z = Math.random();
      d.near = z > 0.72;
      d.v = (520 + z * 620) * level.fall;
      d.long = 9 + z * 19 * level.fall;
      d.x = random(-0.2, 1.2) * w - wind * 0.35;
      d.y = anywhere ? random(-h * 0.2, h) : random(-90, -10);
      return d;
    }
    function size() {
      w = document.documentElement.clientWidth || innerWidth; h = innerHeight;
      [far, front].forEach(function (c) { c.width = w * ratio; c.height = h * ratio; c.style.width = w + 'px'; c.style.height = h + 'px'; c.getContext('2d').setTransform(ratio, 0, 0, ratio, 0, 0); });
      measure();
      var many = Math.round(Math.min(520, w * h / 3600) * level.many);
      while (drops.length < many) drops.push(drop({}, true));
      drops.length = many;
      puddles = [];
      for (var x = random(20, 120); x < w; x += random(170, 420)) puddles.push({ x: x, w: random(60, 170), y: random(3, 9), wave: random(0, 9) });
      findEdges();
    }

    /** What a drop throws up where it lands. */
    function splash(x, y, strong) {
      for (var i = Math.round(random(1, 3) * strong); i > 0 && bits.length < 140; i--) bits.push({ x: x, y: y - 1, vx: random(-60, 60) + wind * 0.12, vy: -random(50, 150) * strong, r: random(0.5, 1.3), left: random(0.2, 0.45) });
    }
    function ring(x, y, big) { if (rings.length < 60) rings.push({ x: x, y: y, r: 1, to: random(7, 18) * big, left: 1 }); }
    /** The puddle at a place, if there is one. */
    function puddleAt(x) { return puddles.filter(function (p) { return Math.abs(x - p.x) < p.w * wet; })[0]; }
    function land(x) {
      var p = puddleAt(x);
      if (p) ring(x, floor - p.y, 1); else splash(x, floor, 0.7);
    }

    /** A flash of lightning behind the page, with a soft glow over everything. */
    function strike() {
      if (document.hidden) return;
      var x = random(0.1, 0.9) * w, y = top, lines = [], end = top + (h - top) * random(0.45, 0.9);
      (function grow(x, y, end, wide) {
        var line = [[x, y]];
        while (y < end) {
          x += random(-17, 17); y += random(9, 24);
          line.push([x, y]);
          if (wide > 1 && Math.random() < 0.16) grow(x, y, y + (end - y) * random(0.25, 0.6), wide * 0.45);
        }
        lines.push({ line: line, wide: wide });
      })(x, y, end, 2.6);
      bolt = { lines: lines, t: 0, x: x };
    }
    // The light around it, drawn once and small. A gradient over the whole window made the first flash stop the page for half a second.
    var halo = null;
    if (level.bolts) {
      halo = document.createElement('canvas'); halo.width = halo.height = 128;
      var soft = halo.getContext('2d', { willReadFrequently: true }), fade = soft.createRadialGradient(64, 64, 0, 64, 64, 64);
      fade.addColorStop(0, 'rgba(190,205,255,1)'); fade.addColorStop(1, 'rgba(190,205,255,0)');
      soft.fillStyle = fade; soft.fillRect(0, 0, 128, 128);
    }
    /** How bright it is, a moment after it struck: twice, and then it dies away. */
    function glow(t) { return t < 0.07 ? t / 0.07 : t < 0.16 ? 1 - (t - 0.07) / 0.09 * 0.8 : t < 0.22 ? 0.2 + (t - 0.16) / 0.06 * 0.6 : Math.max(0, 0.8 - (t - 0.22) / 0.5); }
    if (level.bolts) { setTimeout(strike, 2200); every(7, 19, strike); }

    /** The drops of one canvas, in a few brushes, which is much quicker than one for each. */
    function streaks(c, near) {
      c.strokeStyle = tint; c.lineCap = 'round';
      for (var part = 0; part < 3; part++) {
        c.globalAlpha = near ? 0.32 + part * 0.09 : 0.15 + part * 0.09;
        c.lineWidth = near ? 1.1 + part * 0.25 : 0.7 + part * 0.2;
        c.beginPath();
        drops.forEach(function (d) {
          if (d.near !== near || Math.min(2, Math.floor((near ? (d.z - 0.72) / 0.28 : d.z / 0.72) * 3)) !== part) return;
          var lean = wind * (0.5 + d.z * 0.5) / d.v;
          c.moveTo(d.x, d.y); c.lineTo(d.x - d.long * lean, d.y - d.long);
        });
        c.stroke();
      }
      c.globalAlpha = 1;
    }
    /** The thin film on an edge. It trembles a little, and is deeper in the middle. */
    function film(e, t) {
      var y = topOf(e), n = Math.max(4, Math.round(e.w / 26)), deep = 2.4 * Math.min(1, wet * 1.4);
      if (y < top - 4 || y > floor || deep < 0.3) return;
      g.beginPath();
      g.moveTo(e.x + 3, y + 0.6);
      for (var i = 1; i < n; i++) g.lineTo(e.x + 3 + (e.w - 6) * i / n, y - deep * (0.55 + 0.3 * Math.sin(i * 1.7 + e.wave) + 0.15 * Math.sin(t / 260 + i * 2.3)));
      g.lineTo(e.x + e.w - 3, y + 0.6);
      g.closePath();
      g.fillStyle = shine + '.4)';
      g.fill();
    }
    /** Hanging or falling, a drop of water is round below and pointed above. */
    function bead(x, y, r, long) {
      g.beginPath();
      g.moveTo(x, y - r * (1 + long));
      g.quadraticCurveTo(x + r, y - r * 0.3, x + r * 0.8, y + r * 0.2);
      g.arc(x, y + r * 0.2, r * 0.8, 0, 3.1416);
      g.quadraticCurveTo(x - r, y - r * 0.3, x, y - r * (1 + long));
      g.fillStyle = shine + '.62)';
      g.fill();
      g.fillStyle = 'rgba(255,255,255,.75)';
      g.fillRect(x - r * 0.35, y - r * 0.1, Math.max(0.6, r * 0.3), Math.max(0.6, r * 0.3));
    }

    function step(dt, t) {
      wet = Math.min(1, wet + dt / 75 * Math.sqrt(level.many));
      if (t > gustEnds) {
        if (level.wind && Math.random() < 0.12) side = -side;
        gust = level.wind ? side * level.wind * random(0.4, 1.3) : random(-26, 26);
        gustEnds = t + (level.wind ? random(900, 3200) : random(3000, 8000));
      }
      wind += (gust - wind) * Math.min(1, dt * (level.wind ? 1.6 : 0.4));
      drops.forEach(function (d) {
        var y0 = d.y;
        d.y += d.v * dt; d.x += wind * (0.5 + d.z * 0.5) * dt;
        if (d.near) for (var i = 0; i < edges.length; i++) {
          var e = edges[i], y = topOf(e);
          // Some land on the first thing below them, others fall past in front of it.
          if (d.x > e.x && d.x < e.x + e.w && y0 < y && d.y >= y && y > top && Math.random() < 0.55) { splash(d.x, y, 0.9); drop(d); return; }
        }
        if (d.y > (d.near ? floor : h) + 20) { if (d.near && d.x > 0 && d.x < w) land(d.x); drop(d); }
      });
      // Water runs to the lower edge of a card and hangs there until it is too heavy.
      if (edges.length && beads.length < 26 && Math.random() < dt * level.drip * wet * edges.length * 0.5) {
        var e = pick(edges);
        if (e.h) beads.push({ e: e, at: Math.random() < 0.4 ? pick([4, e.w - 4]) : random(6, e.w - 6), r: 0.4, to: random(1.7, 2.9) });
      }
      beads = beads.filter(function (b) {
        b.r += dt * random(0.4, 1.1);
        if (b.r < b.to) return true;
        falling.push({ x: b.e.x + b.at, y: topOf(b.e) + b.e.h + b.r, v: 20, r: b.r, from: b.e });
        return false;
      });
      falling = falling.filter(function (f) {
        var y0 = f.y;
        f.v += 900 * dt; f.y += f.v * dt;
        for (var i = 0; i < edges.length; i++) {
          var e = edges[i], y = topOf(e);
          if (e !== f.from && f.x > e.x && f.x < e.x + e.w && y0 < y && f.y >= y) { splash(f.x, y, 1.1); return false; }
        }
        if (f.y > floor) { land(f.x); return false; }
        return true;
      });
      bits = bits.filter(function (p) { p.vy += 620 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.left -= dt; return p.left > 0; });
      rings = rings.filter(function (r) { r.left -= dt * 1.5; r.r = r.to * (1 - r.left); return r.left > 0; });
      if (bolt && (bolt.t += dt) > 0.8) bolt = null;
    }
    function paint(t) {
      b.clearRect(0, 0, w, h);
      if (bolt) {
        var bright = glow(bolt.t);
        b.globalAlpha = 0.3 * bright; b.drawImage(halo, bolt.x - h, top - h, h * 2, h * 2);
        b.lineJoin = 'round';
        bolt.lines.forEach(function (l) {
          [[l.wide * 3.4, 0.22, '#8fa6ff'], [l.wide, 0.95, light ? '#5b6fd6' : '#f3f6ff']].forEach(function (brush) {
            b.lineWidth = brush[0]; b.globalAlpha = brush[1] * bright; b.strokeStyle = brush[2];
            b.beginPath(); l.line.forEach(function (p, i) { if (i) b.lineTo(p[0], p[1]); else b.moveTo(p[0], p[1]); }); b.stroke();
          });
        });
        b.globalAlpha = 1;
      }
      streaks(b, false);
      g.clearRect(0, 0, w, h);
      if (!typing) puddles.forEach(function (p) {
        var half = p.w * wet;
        if (half < 6) return;
        g.fillStyle = shine + (light ? '.3)' : '.17)');
        g.beginPath(); g.ellipse(p.x, floor - p.y, half, 3.5 + p.y * 0.35, 0, 0, 6.2832); g.fill();
        g.strokeStyle = shine + '.42)'; g.lineWidth = 0.8;
        g.beginPath(); g.ellipse(p.x + Math.sin(t / 900 + p.wave) * 3, floor - p.y - 1, half * 0.72, 2 + p.y * 0.18, 0, 3.5, 5.6); g.stroke();
      });
      edges.forEach(function (e) { film(e, t); });
      rings.forEach(function (r) { g.strokeStyle = shine + (r.left * 0.7).toFixed(2) + ')'; g.lineWidth = 1; g.beginPath(); g.ellipse(r.x, r.y, r.r, r.r * 0.3, 0, 0, 6.2832); g.stroke(); });
      beads.forEach(function (d) { bead(d.e.x + d.at, topOf(d.e) + d.e.h + d.r * 0.5, d.r, 0.2); });
      falling.forEach(function (f) { bead(f.x, f.y, f.r, Math.min(2.2, f.v / 260)); });
      streaks(g, true);
      g.fillStyle = shine + '.8)';
      bits.forEach(function (p) { g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.2832); g.fill(); });
      if (bolt) { g.fillStyle = 'rgba(214,224,255,' + (0.11 * glow(bolt.t)).toFixed(3) + ')'; g.fillRect(0, 0, w, h); }
    }

    var last = 0, looked = 0, pace = 0.016, eased = 0, plenty = 0, patience = 15000;
    function frame(t) {
      var dt = last ? Math.min((t - last) / 1000, 0.06) : 0;
      last = t;
      if (t - looked > 700) { looked = t; findEdges(); }
      // A slow phone gets fewer drops instead of a page that stutters.
      if (dt) pace += (dt - pace) * 0.05;
      if (pace > 0.034 && t - eased > 2500 && drops.length > 60) { eased = t; plenty = Math.max(plenty, drops.length); drops.length = Math.round(drops.length * 0.65); }
      if (pace < 0.022 && drops.length < plenty && t - eased > patience) { eased = t; patience *= 2; for (var n = Math.min(plenty, Math.round(drops.length / 0.65)); drops.length < n;) drops.push(drop({}, false)); }
      step(dt, t);
      paint(t);
    }
    size();
    addEventListener('resize', function () { if ((document.documentElement.clientWidth || innerWidth) !== w || innerHeight !== h) size(); });
    document.addEventListener('scroll', function (e) { if (e.target !== document) findEdges(); }, { passive: true, capture: true });
    document.addEventListener('visibilitychange', function () { if (document.hidden) { last = 0; keep(); } });
    addEventListener('pagehide', keep);
    paced(60, frame);
  }

  // ---- christmas: santa ---------------------------------------------------------------------------
  // Tap a present and it pops open. It never blocks the page: whatever is under it gets the tap when that is a
  // button or a field, or a link that you may well have been aiming at because the present is only passing by.
  var gifts = [];
  function tapped(e) {
    if (e.button || !gifts.length) return;
    var under = e.target.closest ? e.target : document.body, link = under.closest('a[href]');
    if (under.closest('button, input, select, textarea, label, summary, video, [role=button], .header, .trollbox')) return;
    var hit = gifts.filter(function (gift) {
      var b = gift.el.getBoundingClientRect(), room = link ? (gift.down ? 3 : -99) : 12;
      return e.clientX > b.left - room && e.clientX < b.right + room && e.clientY > b.top - room && e.clientY < b.bottom + room;
    })[0];
    if (!hit) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    unwrap(hit);
  }
  function unwrap(gift) {
    var el = gift.el, place = getComputedStyle(el).transform, b = el.getBoundingClientRect(), x = (b.left + b.right) / 2, y = b.top + 12;
    gifts.splice(gifts.indexOf(gift), 1);
    el.getAnimations().forEach(function (a) { a.cancel(); });
    el.style.transform = place;
    el.querySelector('g').animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(9px,-17px) rotate(50deg)', opacity: 1, offset: 0.55 }, { transform: 'translate(15px,-8px) rotate(95deg)', opacity: 0 }],
      { duration: 550, easing: 'ease-out', fill: 'forwards' });
    el.animate([{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], { duration: 1300, fill: 'forwards' }).onfinish = el.remove.bind(el);
    for (var i = 0; i < 12; i++) {
      var bit = add('', 'left:' + (x - 2) + 'px;top:' + y + 'px;width:4px;height:' + pick([4, 7]) + 'px;border-radius:1px;background:' + pick(['#ff5b5b', '#ffd24d', '#5db8ff', '#6fe39a', '#ff8ad1', '#ff6600']));
      var side = random(-34, 34), up = random(22, 48), spin = random(-360, 360);
      bit.animate([{ transform: 'none', opacity: 1, easing: 'cubic-bezier(.1,.7,.4,1)' },
        { transform: 'translate(' + side + 'px,' + -up + 'px) rotate(' + spin / 2 + 'deg)', opacity: 1, offset: 0.4, easing: 'ease-in' },
        { transform: 'translate(' + side * 1.35 + 'px,' + (18 - up * 0.3) + 'px) rotate(' + spin + 'deg)', opacity: 0 }], { duration: random(750, 1050), fill: 'forwards' }).onfinish = bit.remove.bind(bit);
    }
    var coin = add('<div>' + COIN + '</div>', 'left:' + Math.max(4, Math.min(innerWidth - 40, x - 17)) + 'px;top:' + (y - 14) + 'px');
    coin.firstChild.animate([{ transform: 'perspective(160px) rotateY(0)' }, { transform: 'perspective(160px) rotateY(720deg)' }], { duration: 800, easing: 'cubic-bezier(.2,.6,.4,1)' });
    coin.animate([{ transform: 'scale(.3)', opacity: 1, easing: 'cubic-bezier(.2,.8,.4,1)' }, { transform: 'translateY(-52px)', opacity: 1, offset: 0.35 },
      { transform: 'translateY(-54px)', opacity: 1, offset: 0.82 }, { transform: 'translateY(-64px)', opacity: 0 }], { duration: 1300, fill: 'forwards' }).onfinish = coin.remove.bind(coin);
  }
  function ride(flying) {
    var el = add('<div class="bz-bob">' + SANTA + '</div>', 'left:0;top:' + random(13, 30).toFixed(0) + 'vh;animation:bz-ride 13s linear both');
    el.addEventListener('animationend', function (e) { if (e.target === el) el.remove(); });
    setTimeout(function () { // somewhere over the page he loses a present
      var r = el.getBoundingClientRect(), x = r.left + 30, y = r.top + 40;
      if (document.hidden || x < 10 || x > innerWidth - 40) return;
      var box = add(present(), 'left:' + (x - 3) + 'px;top:0;z-index:96'), rest = floor - 29 - (flying ? flying.depth(x) * 0.55 : 0), gift = { el: box, down: false };
      gifts.push(gift);
      box.animate([{ transform: 'translateY(' + y + 'px) rotate(-12deg)', easing: 'cubic-bezier(.4,0,.9,.6)' }, { transform: 'translateY(' + rest + 'px) rotate(6deg)' }],
        { duration: 900 + (rest - y) * 1.6, fill: 'forwards' }).onfinish = function () {
        gift.down = true;
        if (flying) flying.puff(x + 12);
        box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1200, delay: 18000, fill: 'forwards' }).onfinish = function () { gifts.splice(gifts.indexOf(gift), 1); box.remove(); };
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
  /** Halloween writes the site's name as boozaar, in the logo and in the title of the tab. */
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
  /** The code rain of the Matrix theme, with a trail that fades. It is behind the page, so it never runs over text on a card. */
  function rain() {
    var c = document.createElement('canvas'), g = c.getContext('2d'), cell = 15, cols = [], w, h;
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
    paced(18, function () { draw(1); });
  }

  // ---- typing, for anonymous and mr. robot --------------------------------------------------------
  /** Types one key at a time, and only while someone is looking. before is text that stands there already, pace the time for each letter. */
  function type(el, before, text, pace, done) {
    var i = 0;
    (function key() {
      if (document.hidden) { setTimeout(key, 800); return; }
      el.textContent = before + text.slice(0, i);
      if (i++ < text.length) setTimeout(key, random(pace * 0.5, pace * 1.6)); else done();
    })();
  }
  // The picture of a theme stands behind the middle of the page. On a wide window the cards would cover
  // nearly all of it, so there it goes into the space beside them, and may be stronger.
  /** A large, faint drawing in the middle of the page, behind everything. It fades in and out, unless it is steady. */
  function hangPicture(art, wide, ratio, height, strong, steady) {
    var all = document.documentElement.clientWidth, side = (all - Math.min(1600, innerWidth - 160)) / 2, beside = side >= 130;
    if (beside) wide = Math.min(wide, side - 20);
    var x = beside ? all - side / 2 : innerWidth / 2, y = top + Math.max(10, (floor - top - wide * ratio) * height);
    var el = add('<div class="' + (steady ? 'bz-figure' : 'bz-haunt') + '">' + art + '</div>', 'left:' + (x - wide / 2) + 'px;top:' + y + 'px;width:' + wide + 'px;opacity:' + (beside ? Math.min(0.85, strong * 2) : strong), 'bz-back');
    return { el: el, under: y + wide * ratio, css: beside ? 'left:' + (all - side) + 'px;width:' + side + 'px;font-size:12px;' : 'left:0;right:0;' };
  }
  function tear(el) { // slices of a picture slip sideways for a moment
    el.animate([0, 1, 2, 3].map(function (i) {
      var a = random(0, 70), x = i === 3 ? 0 : random(-14, 14);
      return { transform: 'translateX(' + x.toFixed(0) + 'px)', clipPath: i === 3 ? 'inset(0)' : 'inset(' + a.toFixed(0) + '% 0 ' + random(0, 60 - a * 0.8).toFixed(0) + '% 0)' };
    }), { duration: 340, easing: 'steps(1,end)' });
  }

  // ---- anonymous ------------------------------------------------------------------------------------
  /** The mask behind the page, the emblem in the corner, and now and then a tear through the mask. */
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
  /** The logo behind the page and a terminal that types by itself. */
  function robot() {
    var dim = chat || document.querySelector('.forum-post, .listing-description') ? 0.55 : 1; // where there is a lot to read
    if (look.logo !== false) {
      var logo = hangPicture(ART.logo, Math.min(innerWidth * 0.84, 460), 0, 0.44, 0.42 * dim).el;
      every(6, 13, function () { tear(logo); });
    }
    if (look.terminal !== false) terminal(dim);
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
      onTrollbox(hello, 10, true);
      setTimeout(function () {
        type(hello, '', 'hello, friend.', 120, function () { setTimeout(function () { hello.classList.add('bz-away'); setTimeout(function () { hello.remove(); }, 400); }, 5000); });
      }, 900);
    }
  }
  /** Types by itself behind the page. dim makes it fainter. */
  function terminal(dim) {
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
  }

  // ---- silk road --------------------------------------------------------------------------------------
  /** A big camel behind the page, dunes at the bottom, a camel in the corner, and a caravan that comes by. */
  function silkroad() {
    if (look.symbol !== 'off') hangPicture('<div class="bz-rest">' + ART.camel + '</div>', Math.min(innerWidth * 0.78, 400, (floor - top) * 0.55), 844 / 656, 0.75,
      { light: 0.16, heavy: 0.5 }[look.symbol] || 0.3, true);
    if (look.dunes !== false) add('<svg viewBox="0 0 400 110" preserveAspectRatio="none" style="display:block;width:100%;height:150px"><path fill="#ece3cb" d="M0 62Q70 18 150 46T300 34T400 52V110H0Z"/>' +
      '<path fill="#e0d3b0" d="M0 88Q90 48 190 76T400 70V110H0Z"/></svg>', 'left:0;right:0;bottom:' + (innerHeight - floor) + 'px', 'bz-back');
    if (look.camel !== false) stand([onTrollbox(add(ART.camel, 'z-index:95;width:68px', 'bz-corner bz-figure bz-rest'), 30)]);
    var walking = false;
    function caravan() {
      if (walking) return;
      walking = true;
      var big = innerWidth > 900 ? 1.5 : 1; // and longer legs walk faster
      // Four camels and the gaps between them. The time follows from the length of a step, so that the feet don't slide over the ground.
      var one = function (size, i) { return '<div class="bz-figure bz-walk" style="--step:' + (0.93 + i * 0.03) + 's;width:' + size * big + 'px;margin-right:' + (i < 3 ? 18 * big : 0) + 'px">' + ART.walker + '</div>'; };
      var el = add('<div style="display:flex;align-items:flex-end">' + [38, 34, 38, 32].map(one).join('') + '</div>',
        'z-index:94;left:0;bottom:' + (innerHeight - floor - 1) + 'px;animation:bz-caravan ' + Math.round((innerWidth + 196 * big) / (17.700 * big)) + 's linear both');
      el.addEventListener('animationend', function (e) { if (e.target === el) { el.remove(); walking = false; } });
    }
    if (look.caravan !== false) { setTimeout(caravan, 1500); every(55, 90, caravan); }
  }

  // ---- onion routing ------------------------------------------------------------------------------------
  /** The onion behind the page and a line that runs through three relays. */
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

  // ---- lich witch -----------------------------------------------------------------------------------------
  /** A file that comes along: for a browser app.file gets it, in the app it has an address on the site that never leaves the phone. */
  function ours(name) { return app && app.file ? app.file(name) : Promise.resolve('/__bazaar-shell/' + name); }
  /** Places in the Zone, see FEATURES.md for whose pictures they are, or your own picture instead of one. */
  function zone() {
    if (look.place === false) return;
    var strong = { light: 0.4, heavy: 0.9 }[look.place] || 0.75, name = look.wallpaper || 'all', shown;
    overPicture(look.glass !== false, prefs.picture ? 0.8 : 0.62);
    if (prefs.picture) return ownPicture(prefs.picture, strong);
    function show() { // turning a phone swaps the picture, and only then the other one loads
      var next = name !== 'all' ? name : innerHeight >= innerWidth * 1.25 ? 'all' : visit(['wheel', 'truck', 'radar']);
      if (shown && shown.name === next) return;
      if (shown) shown.remove();
      shown = place(next, strong);
      shown.name = next;
    }
    show();
    if (name === 'all') addEventListener('resize', show);
  }
  /** One of them at random for each visit: opening the site or loading a page again picks another one, going from page to page keeps it. */
  function visit(names) {
    var KEY = 'bazaar-shell-visit', again = (performance.getEntriesByType('navigation')[0] || {}).type === 'reload', was = null, now = null;
    try {
      was = localStorage.getItem(KEY);
      // The app opens each page in a web view of its own, and a browser can open one in a new tab. They still come from a page of the site.
      if (!visit.now && !again) now = sessionStorage.getItem(KEY) || (document.referrer.indexOf(location.origin + '/') === 0 ? was : null);
    } catch (e) { /* no storage, then each page gets its own */ }
    now = visit.now = visit.now || (names.indexOf(now) >= 0 ? now : pick(names.filter(function (n) { return n !== was; })));
    try { sessionStorage.setItem(KEY, now); localStorage.setItem(KEY, now); } catch (e) { /* the same */ }
    return now;
  }
  // The same pictures, 32 pixels wide. They are there at once, so nobody looks at an empty page until the real one is.
  var SMALL = {
    wheel: 'UklGRo4AAABXRUJQVlA4IIIAAADwBACdASogABIAPrVOn0snJCKhsBgIAOAWiWcAAIj8Tqu0WIT9H+z4nFj7RCyZ7AAA/tyYRhWd7YLlo3L+mTogfNYi8DmYCM0KDKLa2eI5/KYvoPGwIH1hOCim7JbDuXoC+9nqowGQEzo2qR8YqNtzZjMY7bwbr8Di5nyCE2WscAAA',
    truck: 'UklGRpYAAABXRUJQVlA4IIoAAAAwBQCdASogABIAPrVMn0mnJCKhMAgA4BaJZwDCgB4Ti5xPUtd2uFqbgYUX9J24dJ2MAAD+8yVygsGyFWNNOrQKe/EnZFCWGrFR/FiUFOx5o5ZYo4c3ZUQTDDaFnofR/XMUjBvCiZVI6XHtWLD8LVe+MVWXOqGtrw80KibBQYIQizhAPkEOurvOQAA=',
    radar: 'UklGRsoAAABXRUJQVlA4IL4AAADQBACdASogABIAPrVKoEunI6MhsBgIAOAWiWcAygA1dOM7D9igOrvluSNCwNbIAAD++evoih+UT55F9x53jeel/ajw5kUJ0uf76MGxc90fKT9yNM8jEIyC1nJhrHT7I0tPHB8oULPPnFfYIFfbX5t/xismGv5RmyMSzUjWzLHBRnN8GFjMsyhJRaVIezo/ITIR/8rkw+ehvCgUxfIHXVNH+zt/5+GO/dHM/YAl/W2l0sS9b+HM+XQP/4SeIAAA',
    all: 'UklGRq4AAABXRUJQVlA4IKIAAABwBACdASoQACEAPqVCmkmmI6KhNUgAwBSJZQC7AYyzIDEfKlC4+h6gLlzLAAD2o1WMQE7slc4OxetYzqaWOKgnWsEBB9FfPHkw+7oOLUhh15KfliwbMO7aGGYcNMHZOQh2h22+2hpS+uIDku+EzGHKkozZN4VhPdSRbjW1kD/C/FZyQo3yJuRitGMmrbcH+P/3SC92Efkb14RJFEZIjINFgAA='
  };
  /** One of our pictures behind the page. @returns {{remove: function()}} */
  function place(name, wanted) {
    var el = fill('overflow:hidden'), blurred = document.createElement('div'), real = null, gone = false, tiny = new Image(), big = new Image();
    // A phone only shows a narrow strip of a wide picture, so this is where the wheel, the truck or the one in the forest is.
    var at = ({ wheel: '72%', truck: '41%', radar: '66%' }[name] || '50%') + ' 35%/cover no-repeat';
    el.appendChild(blurred);
    tiny.onload = function () {
      // Measured for these pictures: the dark edge around text on them (overPicture) is enough at any strength. Only where there is a lot to read they stay back.
      el.style.opacity = reading() ? readable(tiny, wanted).toFixed(2) : wanted;
      blurred.style.cssText = 'position:absolute;inset:-30px;filter:blur(12px);background:url("' + tiny.src + '") ' + at;
    };
    tiny.src = 'data:image/webp;base64,' + SMALL[name];
    ours('zone/' + name + '.avif').then(function (address) {
      if (!address || gone) return;
      big.src = address;
      return big.decode().then(function () {
        if (gone) return;
        real = document.createElement(name === 'all' ? 'canvas' : 'div');
        real.style.cssText = 'position:absolute;inset:0;width:100%;height:100%' + (name === 'all' ? '' : ';background:url("' + address + '") ' + at);
        el.appendChild(real);
        draw();
        real.animate([{ opacity: 0 }, { opacity: 1 }], 300).onfinish = function () { blurred.remove(); };
      });
    }).catch(function (e) { console.warn('Picture: ' + e.message); }); // the small one stays
    function draw() { if (real && name === 'all') stacked(real, big); }
    addEventListener('resize', draw);
    addEventListener('load', draw);
    return { remove: function () { gone = true; removeEventListener('resize', draw); removeEventListener('load', draw); el.remove(); } };
  }
  /** All three on an upright screen, below each other as zone/all.avif has them: the wheel, the truck, the forest, and a thin passage of fog
   *  in between. They are as wide as the screen and fill it from the top bar to the bottom one. A short screen cuts some of their height,
   *  but never the wheel, the two people or the radar, and a very tall one some of their sides. */
  function stacked(c, img) {
    var w = innerWidth, h = innerHeight - top, room = Math.max(floor - top, h / 2), ratio = Math.min(devicePixelRatio || 1, img.naturalWidth / w);
    if (w < 1 || h < 1 || c.w === w && c.h === h && c.room === room) return;
    c.w = w; c.h = h; c.room = room;
    c.width = Math.round(w * ratio); c.height = Math.round(h * ratio);
    var g = c.getContext('2d'), mist = w * 0.055, parts = [235, 215, 235], keep = [0.06, 0.3, 0.92], sum = 685, from = 0, y = 0;
    var tall = (room + 2 * mist) / sum, big = Math.max(w / 330, tall), cut = tall / big; // how high a part is, and how much of it shows
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    g.fillStyle = '#2a2e26';
    g.fillRect(0, 0, w, room + 1);
    parts.forEach(function (part, i) {
      var high = part * tall, full = img.naturalHeight * part / sum, sheet = document.createElement('canvas'), s = sheet.getContext('2d'), side = (1 - w / (330 * big)) / 2;
      sheet.width = c.width; sheet.height = Math.round(high * ratio);
      s.imageSmoothingQuality = 'high';
      s.drawImage(img, img.naturalWidth * side, from + full * (1 - cut) * keep[i], img.naturalWidth * (1 - 2 * side), full * cut, 0, 0, sheet.width, sheet.height);
      s.globalCompositeOperation = 'destination-in';
      s.drawImage(edges(w, high, mist, i > 0, i < 2, i * 9), 0, 0, sheet.width, sheet.height);
      g.drawImage(sheet, 0, y, w, high);
      from += full; y += high - mist;
    });
  }
  /** A mask that lets the upper and lower edge of a picture fade, not along a line but in uneven wisps. The same each time. */
  function edges(w, h, soft, above, below, seed) {
    var c = document.createElement('canvas'), W = c.width = 110, H = c.height = Math.max(2, Math.round(h * 110 / w)), g = c.getContext('2d'), data = g.createImageData(W, H), k = W / w;
    function fade(v) { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); }
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var wave = (Math.sin(x * 0.11 + seed) + Math.sin(x * 0.27 + y * 0.21 + seed * 2) * 0.6 + Math.sin(x * 0.61 - y * 0.34 + seed) * 0.35) * 0.22 * soft, at = y / k;
      data.data[(y * W + x) * 4 + 3] = 255 * Math.min(above ? fade((at + Math.min(wave, at)) / soft) : 1, below ? fade((h - at + Math.min(wave, h - at)) / soft) : 1);
    }
    g.putImageData(data, 0, 0);
    return c;
  }
  /** Ruins and fog, or your own picture with the text over it kept readable. */
  function lich() {
    if (look.backdrop !== false) {
      if (prefs.picture) ownPicture(prefs.picture, { light: 0.34, heavy: 0.95 }[look.backdrop] || 0.68);
      else ruins(({ light: 0.4, heavy: 1 }[look.backdrop] || 0.8) * (reading() ? 0.6 : 1));
      overPicture(look.glass !== false);
    }
    if (look.magic !== false) { setTimeout(strand, 1200); every(7, 15, strand); }
  }
  /** A layer behind the page, from the bars at the top to the bottom. */
  function fill(css) {
    var el = add('', 'left:0;right:0;' + css, 'bz-back');
    function fit() { el.style.top = top + 'px'; el.style.height = innerHeight - top + 'px'; }
    fit();
    addEventListener('resize', fit);
    addEventListener('load', function () { measure(); fit(); }); // the header can still change while the page loads
    return el;
  }
  /** How strong a picture may be at most, so that text stays readable on it. Any picture can be in here. */
  function readable(img, wanted) {
    var c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), spots = [];
    c.width = c.height = 24;
    g.drawImage(img, 0, 0, 24, 24);
    var data = g.getImageData(0, 0, 24, 24).data;
    for (var i = 0; i < data.length; i += 4) spots.push([data[i], data[i + 1], data[i + 2]]);
    // Measured with the gray of dates and side notes, the weakest text there is.
    var bg = rgb(colors.bg), text = bright(rgb((prefs.paint || {}).muted || colors.text)), least = reading() ? 4 : 2.7, strong = wanted;
    // All but the brightest spots. A few of those are fine.
    function contrast() {
      var all = spots.map(function (s) {
        var l = bright(s.map(function (v, k) { return v * strong + bg[k] * (1 - strong); }));
        return (Math.max(l, text) + 0.05) / (Math.min(l, text) + 0.05);
      }).sort(function (a, b) { return a - b; });
      return all[Math.floor(all.length / 14)];
    }
    while (strong > 0.1 && contrast() < least) strong -= 0.03;
    return strong;
  }
  /** @param tile repeats a small picture */
  function ownPicture(address, wanted, tile) {
    var img = new Image();
    img.onload = function () {
      var strong = readable(img, wanted), el = fill('background:url("' + address + '") ' + (tile ? '0 0' : '50% 35%/cover no-repeat') + ';opacity:' + strong.toFixed(2));
      el.animate([{ opacity: 0 }, { opacity: strong }], 350);
    };
    img.src = address;
  }
  /** Pages with a lot of text get a calmer background. */
  function reading() { return chat || !!document.querySelector('.forum-post, [class*="view-listing"]'); }
  function rgb(color) { // '#1a2b3c', or 'rgb(1, 2, 3)' as theme.js writes them
    return color.charAt(0) === '#' ? [1, 3, 5].map(function (i) { return parseInt(color.substr(i, 2), 16); }) : color.match(/[\d.]+/g).slice(0, 3).map(Number);
  }
  /** How bright a color looks, from 0 to 1. */
  function bright(c) {
    return c.map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce(function (sum, v, i) { return sum + v * [0.2126, 0.7152, 0.0722][i]; }, 0);
  }
  /** Darkens the parts of the page that lie right on the picture. @param glass lets the picture show through the cards a little, and solid is how much of them stays */
  function overPicture(glass, solid) {
    var see = 'rgba(' + rgb(colors.surface).join() + ',' + (solid || 0.8) + ')', dark = colors.bg, sheet = new CSSStyleSheet(), rules = [];
    // Text right on the picture gets a soft dark edge, so it reads well over the bright parts too.
    rules.push('html body .main{text-shadow:0 0 2px ' + dark + ',0 0 4px ' + dark + ',0 1px 7px ' + dark + '}html body .main :is(.button,button,input,select,textarea,.listings-boosted-title,.listings-product-label,.homepage-stats,.trollbox){text-shadow:none}');
    // Not a style element, for the same reason as in openChat.
    if (glass) rules.push(['.listings-product', '.search-page-searchbar', '.forum-category', '.listings-categories-sidebar', '.forum-post-user'].map(function (name) {
      return 'html body div' + name + name; }).join() + '{background-color:' + see + '!important}html body div.footer.footer{background-color:transparent!important}');
    sheet.replaceSync(rules.join(''));
    document.adoptedStyleSheets = document.adoptedStyleSheets.concat(sheet);
  }
  function ruins(strong) { // for everyone without a picture of their own
    function tree(x, y, s, turn) {
      return '<g transform="translate(' + x + ' ' + y + ') scale(' + s * turn + ' ' + s + ')" fill="none" stroke="#070a13" stroke-linecap="round"><path stroke-width="12" d="M0 0C4 -46 -8 -80 2 -128"/>' +
        '<path stroke-width="6" d="M-1 -70C-26 -86 -30 -112 -58 -122M1 -104C18 -122 16 -146 40 -160M1 -124C-8 -146 0 -166 -14 -188"/>' +
        '<path stroke-width="3" d="M-34 -104C-40 -122 -34 -134 -42 -148M-50 -120L-78 -114M24 -142C40 -142 48 -134 62 -138M-4 -152C10 -164 10 -178 20 -190M-10 -176L-30 -186"/></g>';
    }
    var eyes = [[92, 700], [150, 716], [262, 704], [318, 722]].map(function (e, i) {
      return '<g transform="translate(' + e + ')"><path fill="#0a0e1a" d="M-17 40C-19 6 -14 -14 0 -14S19 6 17 40Z"/><g style="animation:bz-glow ' + (4 + i) + 's ease-in-out ' + -i * 1.3 + 's infinite"><circle cx="-6" r="7" fill="url(#bz-le)"/><circle cx="6" r="7" fill="url(#bz-le)"/>' +
        '<circle cx="-6" r="1.700" fill="#dcd6ff"/><circle cx="6" r="1.700" fill="#dcd6ff"/></g></g>';
    }).join('');
    fill('overflow:hidden;opacity:' + strong).innerHTML =
      '<svg viewBox="0 0 400 800" preserveAspectRatio="xMidYMax slice" style="display:block;width:100%;height:100%"><defs>' +
      '<linearGradient id="bz-ls" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#232c44"/><stop offset=".45" stop-color="#4a4f72"/><stop offset=".75" stop-color="#454a72"/><stop offset="1" stop-color="#1a2036"/></linearGradient>' +
      '<radialGradient id="bz-lg"><stop offset="0" stop-color="#c78a92" stop-opacity=".7"/><stop offset=".5" stop-color="#8a6690" stop-opacity=".4"/><stop offset="1" stop-color="#7d5f86" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="bz-le"><stop offset="0" stop-color="#8f7dff" stop-opacity=".9"/><stop offset="1" stop-color="#8f7dff" stop-opacity="0"/></radialGradient></defs>' +
      '<path d="M-1200 0H1600V800H-1200Z" fill="url(#bz-ls)"/><ellipse cx="250" cy="330" rx="330" ry="230" fill="url(#bz-lg)"/>' +
      '<path fill="#2b3352" d="M-1200 640Q-700 560 -300 610T120 590T420 612T900 580T1600 640V800H-1200Z"/>' +
      '<path fill="#141a2c" d="M72 640L78 452L62 446L70 420L104 306L108 250L112 306L148 420L156 446L142 452L148 640ZM150 640V560L206 536L262 566V640Z"/><path fill="#3f3a5e" d="M100 470h9v22h-9zM116 510h8v20h-8z"/>' +
      '<path fill="#0d1220" d="M-1200 716Q-800 660 -400 690T60 668T380 690T860 660T1600 716V800H-1200Z"/>' + tree(330, 690, 1.05, 1) + tree(18, 684, 0.8, -1) + tree(-330, 700, 1.2, 1) + tree(760, 690, 1.1, -1) + eyes +
      '<path fill="#060912" d="M-1200 780Q-700 736 -300 756T160 744T460 758T1000 740T1600 780V800H-1200Z"/></svg>';
  }
  /** One thread of green light that winds across the page and fades. */
  function strand() {
    var w = innerWidth, h = floor - top, x = -20, y = h * random(0.15, 0.8), right = Math.random() < 0.5, d = 'M' + x + ' ' + y.toFixed(0), n = Math.max(3, Math.round(w / 170));
    for (var i = 0; i < n; i++) {
      var nx = x + (w + 40) / n, ny = Math.max(20, Math.min(h - 20, y + random(-150, 150)));
      d += 'C' + [x + (nx - x) * random(0.2, 0.6), y + random(-90, 90), nx - (nx - x) * random(0.2, 0.6), ny + random(-90, 90), nx, ny].map(function (v) { return v.toFixed(0); }).join(' ');
      x = nx; y = ny;
    }
    function line(color, wide, o) { return '<path d="' + d + '" pathLength="100" stroke-dasharray="100 100" stroke="' + color + '" stroke-width="' + wide + '" opacity="' + o + '"/>'; }
    var el = add('<svg width="' + w + '" height="' + h + '" fill="none" stroke-linecap="round"' + (right ? '' : ' style="transform:scaleX(-1)"') + '>' + line(theme.accent, 11, 0.13) + line(theme.accent, 5, 0.4) + line('#e9e4ff', 1.6, 0.9) + '</svg>',
      'left:0;top:' + top + 'px', 'bz-back');
    if (reading()) el.firstElementChild.style.opacity = 0.5;
    Array.prototype.forEach.call(el.querySelectorAll('path'), function (p) { p.animate([{ strokeDashoffset: 100 }, { strokeDashoffset: 0 }], { duration: 1500, easing: 'ease-in-out', fill: 'both' }); });
    el.animate([{ opacity: 1 }, { opacity: 1, offset: 0.55 }, { opacity: 0.45, offset: 0.62 }, { opacity: 0.95, offset: 0.68 }, { opacity: 0 }], { duration: 3600, fill: 'forwards' }).onfinish = el.remove.bind(el);
  }

  // ---- drawn scenes -----------------------------------------------------------------------------------
  // Some themes have a whole picture behind the page. Each is an art file with ART = {strength: the option that says how
  // much it shows, still: draws what never moves, once, move: draws the rest, 30 times a second, over: draws what stands
  // in front of the page, once, says: lines of a text that types itself, pace: how often a second it moves, where less than
  // 30 is enough, font: a file in the fonts folder to write with, as T.font once it is there, clear: whether the moving part keeps away from text, dress: a style for the page itself, or nothing}.
  // They get a canvas and T, the tools below.

  /** Letters of an old PC screen, 8 wide: ten rows from the top of a capital down, then what hangs below the line. Two digits are one row. */
  var LETTERS = {
    T:'7E7E5A1818181818183C', W:'C6C6C6C6D6D6D6FEEE6C', A:'10386CC6C6FEC6C6C6C6', Y:'666666663C181818183C', I:'3C18181818181818183C', M:'C6EEFEFED6C6C6C6C6C6',
    a:'000000780C7CCCCCCC76', b:'E06060786C666666667C', c:'0000007CC6C0C0C0C67C', d:'1C0C0C3C6CCCCCCCCC76', e:'0000007CC6FEC0C0C67C', f:'386C6460F060606060F0',
    g:'00000076CCCCCCCCCC7C0CCC78', h:'E060606C7666666666E6', i:'1818003818181818183C', j:'0606000E06060606060666663C', k:'E06060666C78786C66E6', l:'3818181818181818183C',
    m:'000000ECFED6D6D6D6C6', n:'000000DC666666666666', o:'0000007CC6C6C6C6C67C', p:'000000DC66666666667C6060F0', q:'00000076CCCCCCCCCC7C0C0C1E', r:'000000DC7666606060F0',
    s:'0000007CC660380CC67C', t:'103030FC30303030361C', u:'000000CCCCCCCCCCCC76', v:'00000066666666663C18', w:'000000C6C6D6D6D6FE6C', x:'000000C66C3838386CC6',
    y:'000000C6C6C6C6C6C67E060CF8', z:'000000FECC183060C6FE', '.':'00000000000000001818', ',':'000000000000000018181830', "'":'18181830', '-':'0000000000FE',
    1:'1838781818181818187E', 6:'3860C0C0FCC6C6C6C67C', 8:'7CC6C6C67CC6C6C6C67C', 9:'7CC6C6C67E0606060C78', B:'FC6666667C66666666FC', C:'3C66C2C0C0C0C0C2663C',
    D:'F86C6666666666666CF8', E:'FE6662687868606266FE', F:'FE6662687868606060F0', G:'3C66C2C0C0DEC6C6663A', H:'C6C6C6C6FEC6C6C6C6C6', J:'1E0C0C0C0C0CCCCCCC78',
    K:'E666666C78786C6666E6', L:'F06060606060606266FE', N:'C6E6F6FEDECEC6C6C6C6', O:'7CC6C6C6C6C6C6C6C67C', P:'FC6666667C60606060F0', Q:'7CC6C6C6C6C6C6D6DE7C0C0E',
    R:'FC6666667C6C666666E6', S:'7CC6C660380C06C6C67C', U:'C6C6C6C6C6C6C6C6C67C', V:'C6C6C6C6C6C6C66C3810', X:'C6C66C7C38387C6CC6C6', Z:'FEC6860C183060C2C6FE',
    0:'386CC6C6D6D6C6C66C38', 2:'7CC6060C183060C0C6FE', 3:'7CC606063C060606C67C', 4:'0C1C3C6CCCFE0C0C0C1E', 5:'FEC0C0C0FC060606C67C', 7:'FEC606060C1830303030',
    '(':'0C18303030303030180C', ')':'30180C0C0C0C0C0C1830', ':':'000018180000001818', '>':'006030180C060C183060', '/':'000002060C183060C080', '\\':'000080C06030180C0602',
    '=':'000000007E00007E', '+':'00000018187E1818', '*':'000000663CFF3C66', '@':'007CC6C6DEDEDEDCC07C'
  };
  /** Writes one of them. z is how many pixels a dot has. */
  function letter(c, k, x, y, z) {
    var rows = LETTERS[k];
    if (rows) for (var r = 0; r < rows.length / 2; r++) {
      var bits = parseInt(rows.substr(r * 2, 2), 16);
      for (var i = 0; i < 8; i++) if (bits >> (7 - i) & 1) {
        var n = 1;
        while (i + n < 8 && bits >> (7 - i - n) & 1) n++; // dots next to each other in one go
        c.fillRect(x + i * z, y + r * z, n * z, z);
        i += n;
      }
    }
  }
  /** Lines no longer than wide, broken between words. Each is [text, the number of the line it came from]. */
  function wrap(lines, wide) {
    var rows = [];
    lines.forEach(function (line, from) {
      var row = '';
      line.split(' ').forEach(function (word) {
        if (row && (row + ' ' + word).length > wide) { rows.push([row, from]); row = word; } else row = row ? row + ' ' + word : word;
      });
      rows.push([row, from]);
    });
    return rows;
  }
  var TAU = Math.PI * 2, MONERO = (COIN.match(/<path[^>]* d="([^"]+)"/) || [])[1];
  var T = {
    TAU: TAU, letter: letter, wrap: wrap, look: look, light: light, paint: colors,
    /** A canvas behind the page. css: where it is, and how */
    layer: layer,
    /** Random numbers that are the same every time, so that a picture doesn't change when it is drawn again. */
    seeded: function (seed) {
      var a = seed >>> 0;
      return function () {
        a = (a + 0x6D2B79F5) | 0;
        var t = Math.imul(a ^ a >>> 15, 1 | a);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
      };
    },
    /** A color between two others. */
    blend: function (a, b, t) { var x = rgb(a), y = rgb(b); return 'rgb(' + x.map(function (v, i) { return Math.round(v + (y[i] - v) * t); }).join() + ')'; },
    /** A gradient from one point to another. stops: [[where, color], ...] */
    fade: function (c, x0, y0, x1, y1, stops) {
      var g = c.createLinearGradient(x0, y0, x1, y1);
      stops.forEach(function (s) { g.addColorStop(s[0], s[1]); });
      return g;
    },
    /** A soft light. color: 'r,g,b' */
    halo: function (c, x, y, r, color, a) {
      var g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(' + color + ',' + a + ')'); g.addColorStop(0.35, 'rgba(' + color + ',' + a * 0.35 + ')'); g.addColorStop(1, 'rgba(' + color + ',0)');
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    },
    /** A shape out of corners. */
    shape: function (c, points, open) {
      c.beginPath();
      points.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
      if (!open) c.closePath();
    },
    /** A rectangle with round corners. go: as part of the path that is already begun */
    rounded: function (c, x, y, w, h, r, go) {
      if (!go) c.beginPath();
      c.moveTo(x + r, y);
      c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r);
      c.closePath();
    },
    dot: function (c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); },
    stars: function (c, w, h, many, chance, bright) {
      for (var i = 0; i < many; i++) { c.fillStyle = 'rgba(225,232,255,' + chance() * bright + ')'; T.dot(c, chance() * w, chance() * h, chance() * 1.15 + 0.2); }
    },
    /** A canvas of its own for something that gets drawn once and then only copied. draw: gets it with 0, 0 in the middle,
     *  raw: it goes on to press, which reads every pixel, or it has a blur in it. The processor draws it then. The graphics of an
     *  emulated Android 14 phone, with a web view of 2023, went down at that blur */
    stamp: function (w, h, ratio, draw, raw) {
      var s = document.createElement('canvas'), g = s.getContext('2d', { willReadFrequently: !!raw });
      s.width = Math.ceil(w * ratio); s.height = Math.ceil(h * ratio);
      g.scale(ratio, ratio); g.translate(w / 2, h / 2);
      draw(g);
      return s;
    },
    /** Rows of print dots, like in an old newspaper. size: how large a dot is at a height, from 0 to 1 */
    print: function (c, w, from, to, gap, color, size) {
      c.fillStyle = color;
      for (var y = from, row = 0; y < to; y += gap / 2, row++) {
        var r = size(y) * gap * 0.62;
        if (r < 0.25) continue;
        c.beginPath();
        for (var x = row % 2 * gap / 2; x < w + gap; x += gap) { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); }
        c.fill();
      }
    },
    /** Soft spots that look like nothing in particular, from 0 to 1, for clouds, bark and the moon. */
    mottle: function (x, y) {
      var sum = 0, part = 0.5;
      for (var i = 0; i < 3; i++, x *= 2.1, y *= 2.1, part /= 2) {
        var ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
        fx *= fx * (3 - 2 * fx); fy *= fy * (3 - 2 * fy);
        var a = SPOTS[ix & 63 | (iy & 63) << 6], b = SPOTS[ix + 1 & 63 | (iy & 63) << 6], c = SPOTS[ix & 63 | (iy + 1 & 63) << 6], d = SPOTS[ix + 1 & 63 | (iy + 1 & 63) << 6];
        sum += part * (a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy);
      }
      return sum / 0.875;
    },
    /** Presses a stamp through a printer's screen, so that its grays turn into dots, with uneven ink, and gives back the print. gap: from dot to dot, hard: from 0 to 1 */
    press: function (s, gap, hard, chance) {
      gap *= { fine: 0.68, coarse: 1.7 }[look.dots] || 1;
      var g = s.getContext('2d'), w = s.width, h = s.height, all = g.getImageData(0, 0, w, h), d = all.data, wave = [], from = Math.floor(chance() * 4096);
      for (var i = 0; i < Math.max(w, h); i++) wave.push(Math.sin(i * Math.PI * Math.SQRT2 / gap)); // rows that run at an angle
      for (var y = 0, at = 0; y < h; y++) for (var x = 0; x < w; x++, at += 4) {
        if (!d[at + 3]) continue;
        var light = (d[at] + d[at + 1] + d[at + 2]) / 765, ink = light + (SPOTS[at / 4 * 7 + from & 4095] - 0.5) * 0.2;
        var out = (ink - (wave[x] * wave[y] + 1) / 2) * 2.6 + 0.5, more = ((out < 0 ? 0 : out > 1 ? 1 : out) - light) * hard * 255;
        d[at] += more; d[at + 1] += more; d[at + 2] += more;
      }
      var print = document.createElement('canvas'), to = print.getContext('2d');
      print.width = w; print.height = h;
      to.putImageData(all, 0, 0);
      to.setTransform(g.getTransform());
      return print;
    },
    /** The edge through these corners as it gets torn by hand. rough: how far it strays, in pixels */
    torn: function (points, rough, chance, open) {
      rough *= { cut: 0, ragged: 2.3 }[look.edges] === undefined ? 1 : { cut: 0, ragged: 2.3 }[look.edges];
      for (var i = 0; i < 6 && rough > 0.3; i++, rough *= 0.55) {
        var next = [];
        points.forEach(function (p, k) {
          var q = points[(k + 1) % points.length], dx = q[0] - p[0], dy = q[1] - p[1], far = Math.sqrt(dx * dx + dy * dy);
          next.push(p);
          if (far < 3 || open && k === points.length - 1) return;
          var out = (chance() - 0.5) * 2 * Math.min(rough, far * 0.3), where = 0.35 + chance() * 0.3;
          next.push([p[0] + dx * where - dy / far * out, p[1] + dy * where + dx / far * out]);
        });
        points = next;
      }
      return points;
    },
    /** A line with a brush: never quite where it should be, and thick and thin. */
    ink: function (c, points, wide, chance) {
      var one = [], other = [], last = points.length - 1;
      points.forEach(function (p, i) {
        var a = points[Math.max(0, i - 1)], b = points[Math.min(last, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], far = Math.sqrt(dx * dx + dy * dy) || 1;
        var half = wide / 2 * (0.55 + chance() * 0.75) * (i && i < last ? 1 : 0.5), off = (chance() - 0.5) * wide * 0.5, nx = -dy / far, ny = dx / far;
        one.push([p[0] + nx * (off + half), p[1] + ny * (off + half)]); other.unshift([p[0] + nx * (off - half), p[1] + ny * (off - half)]);
      });
      T.shape(c, one.concat(other));
      c.fill();
    },
    /** Lays a cut-out on the picture: a small hard shadow, the piece itself, and the light edge of the paper. */
    cut: function (c, points, color, rim, dx, dy, dark) {
      c.save(); c.translate(dx, dy); T.shape(c, points); c.fillStyle = dark || 'rgba(8,8,8,.8)'; c.fill(); c.restore();
      T.shape(c, points); c.fillStyle = color; c.fill();
      if (rim) { c.strokeStyle = rim; c.lineWidth = 1.1; c.stroke(); }
    },
    /** The same print with red and blue a little out of line, or as it is without that option. */
    slipped: function (art) {
      if (!look.shift) return art;
      return T.stamp(art.width, art.height, 1, function (g) {
        [['#D8262E', -1], ['#1E7FC2', 1]].forEach(function (one) {
          var ghost = T.stamp(art.width, art.height, 1, function (c) {
            c.drawImage(art, -art.width / 2, -art.height / 2);
            c.globalCompositeOperation = 'source-in';
            c.fillStyle = one[0]; c.fillRect(-art.width, -art.height, art.width * 2, art.height * 2);
          });
          g.globalAlpha = 0.85; g.drawImage(ghost, -art.width / 2 + one[1] * 2.4, -art.height / 2 - one[1] * 0.8);
        });
        g.globalAlpha = 1; g.drawImage(art, -art.width / 2, -art.height / 2);
      });
    },
    /** Which of some drawings of the same thing is up: another one at each step, never the same twice in a row. */
    pick: function (step, many, own) { return (step + (own || 0) + Math.floor(step / many) % (many - 1 || 1)) % many; },
    /** Specks and hairs that are on the film for a single picture. */
    dust: function (c, w, h, step, color) {
      if (look.specks === false || paced.weary) return;
      var old = look.specks === 'old', chance = T.seeded(step * 31 + 7), many = (3 + chance() * w * h / 150000) * (old ? 5 : 1);
      c.fillStyle = c.strokeStyle = color;
      for (var i = 0; i < many; i++) T.dot(c, chance() * w, chance() * h, 0.4 + chance() * 1.3);
      c.lineWidth = 0.9;
      if (old) for (var k = 0; k < 2; k++) { // scratches that run down the film for a while
        var from = T.seeded(Math.floor(step / 9) * 2 + k)() * w + chance() * 3;
        c.globalAlpha = 0.5; c.beginPath(); c.moveTo(from, 0); c.lineTo(from + chance() * 4 - 2, h); c.stroke(); c.globalAlpha = 1;
      }
      if (chance() > (old ? 0.8 : 0.2)) return;
      var x = chance() * w, y = chance() * h;
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + chance() * 24 - 12, y + chance() * 20, x + chance() * 40 - 20, y + 14 + chance() * 30); c.stroke();
    },
    /** Whether a line of text that stands right on the picture is there. */
    over: function (x, y, wide, high) {
      return T.lines.some(function (l) { return l[0] < x + wide && l[0] + l[2] > x && l[1] < y + high && l[1] + l[3] > y; });
    },
    lines: [],
    /** How much of a small piece shows: it goes away while text is in its place, in steps like everything else. */
    shy: function (piece, x, y, wide, high) {
      var to = T.over(x - wide / 2, y - high / 2, wide, high) ? 0 : 1;
      return piece.seen = piece.seen === undefined || look.move === false ? to : Math.max(0, Math.min(1, piece.seen + (to ? 0.25 : -0.5)));
    },
    /** Whether this computer is too weak for small extras right now, see paced. */
    get weary() { return paced.weary > 0; },
    /** What one drawing costs here, in milliseconds. */
    get cost() { return paced.cost; },
    /** Where someone tapped last and when, or where the mouse is. */
    finger: null,
    /** The Monero symbol. */
    coin: function (c, x, y, r, back, front) {
      c.save();
      c.translate(x - r, y - r); c.scale(r / 16, r / 16);
      c.fillStyle = back; T.dot(c, 16, 16, 16);
      c.fillStyle = front; c.fill(new Path2D(MONERO));
      c.restore();
    }
  };
  var SPOTS = (function () { var chance = T.seeded(64), all = new Float32Array(4096); return all.map(chance); })();
  /** Pixels that stay free on each side of the page. The site is almost as wide as the window, so this is a lot only on big screens. */
  function freeSide(w) {
    var free = w;
    Array.prototype.forEach.call(document.querySelectorAll('.main .padded-container, .main .medium-container, .main .full-width-container, .main .listings-product, .main .forum-topic, .main .forum-post, .main form'), function (el) {
      var r = el.getBoundingClientRect();
      if (r.width > 60 && r.height > 20) free = Math.min(free, r.left, w - r.right);
    });
    return free < w ? Math.max(0, free) : 0;
  }
  /** The lines of text with nothing but the scene behind them, as [x, y, width, height] on the page. */
  function looseLines(filled) {
    var main = document.querySelector('.main') || document.body, all = [], range = document.createRange(), walk = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      var node = walk.currentNode, on = node.parentElement;
      if (!/\S/.test(node.data)) continue;
      var b = on.getBoundingClientRect();
      if (b.width < 2 || b.bottom < -innerHeight || b.top > innerHeight * 2) continue;
      for (var el = on, hides = false; el && el !== main && !hides; el = el.parentElement) { // a card, a button or a bar
        if (!filled.has(el)) filled.set(el, !/^(rgba\(.*, 0(\.[0-6]\d*)?\)|transparent)$/.test(getComputedStyle(el).backgroundColor));
        hides = filled.get(el);
      }
      if (hides) continue;
      range.selectNodeContents(node);
      Array.prototype.forEach.call(range.getClientRects(), function (r) { if (r.width > 3) all.push([r.left, r.top + scrollY, r.width, r.height]); });
    }
    return all;
  }
  /** Puts up the scene of the theme's art file. */
  function drawn() {
    var strong = look[ART.strength] === false ? 0 : { light: 0.42, heavy: 1 }[look[ART.strength]] || ART.solid || 0.78, ratio = Math.min(window.devicePixelRatio || 1, 2);
    var still = layer('left:0;top:0', 'bz-back'), moving = layer('left:0;top:0', 'bz-back');
    var state = {}, w, h, box = null;
    T.front = moving; // for art that puts canvases of its own on the page, behind this one
    if (strong) overPicture(look.glass !== false);
    if (look.dusk || look.opening) iris();
    still.style.filter = moving.style.filter = { sepia: prefs.light ? 'sepia(.42) brightness(.96)' : 'sepia(.62)', blue: 'sepia(1) hue-rotate(175deg) saturate(1.9)' }[look.tone] || '';
    if (ART.dress && ART.dress(T)) {
      var dress = new CSSStyleSheet();
      dress.replaceSync(ART.dress(T));
      document.adoptedStyleSheets = document.adoptedStyleSheets.concat(dress);
    }
    if (look.mono) {
      var sheet = new CSSStyleSheet();
      sheet.replaceSync('html body.body,html body,html body :is(input,textarea,select,button,h1,h2,h3,p,a,.button){font-family:ui-monospace,Consolas,"Droid Sans Mono",monospace!important;letter-spacing:-.02em}');
      document.adoptedStyleSheets = document.adoptedStyleSheets.concat(sheet);
    }
    function size(loaded) {
      var was = [T.w, T.h, T.top, T.floor, T.side].join();
      w = T.w = document.documentElement.clientWidth || innerWidth; h = T.h = innerHeight;
      measure();
      T.top = top; T.floor = floor; T.phone = w < 800; T.side = freeSide(w);
      if (loaded && was === [w, h, top, floor, T.side].join()) return;
      state = {};
      lines = null;
      [still, moving].forEach(function (c) {
        c.width = w * ratio; c.height = h * ratio;
        c.style.width = w + 'px'; c.style.height = h + 'px';
        c.getContext('2d').scale(ratio, ratio);
      });
      T.strong = strong;
      [still, moving].forEach(function (c) { c.style.opacity = strong * (reading() ? 0.6 : 1); });
      state.ratio = ratio;
      ART.still(still.getContext('2d'), w, h, state, T);
      if (box) { box.remove(); box = null; }
      var says = strong && T.side < 150 && look.corner !== false && ART.says && ART.says(T); // no room beside the page
      if (says) box = typingBox(says, ART.ink, state);
      figures.length = 0;
      if (box) figures.push(box);
      if (calmly) step(8);
    }
    var lines = null, read = 0, filled = new WeakMap(), soft, figures = [], slow, calmly = look.move === false, g = moving.getContext('2d');
    size();
    stand(figures);
    addEventListener('load', function () { size(true); }); // the header can still change while the page loads
    if (strong && ART.font) ours('fonts/' + ART.font + '.woff2').then(function (from) { // as in font.js
      return from && new FontFace('Bazaar pen', /^data:/.test(from) ? Uint8Array.from(atob(from.split(',')[1]), function (c) { return c.charCodeAt(0); }).buffer : 'url(' + from + ')').load();
    }).then(function (face) { if (face) { document.fonts.add(face); T.font = '"Bazaar pen"'; } }).catch(function (e) { console.warn('Font: ' + e.message); }).then(function () { T.font = T.font || 'monospace'; size(); });
    ['pointerdown', 'pointermove'].forEach(function (what) { addEventListener(what, function (e) { T.finger = [e.clientX, e.clientY, e.pointerType === 'mouse' ? Infinity : performance.now()]; }, { passive: true, capture: true }); });
    addEventListener('resize', function () {
      clearTimeout(slow);
      slow = setTimeout(function () { if ((document.documentElement.clientWidth || innerWidth) !== w || innerHeight !== h) size(); }, 150);
    });
    if (chat) addEventListener('scroll', function () { read = -9999; }, { passive: true, capture: true }); // it scrolls inside its own box
    /** Takes the picture away behind a line of text, with a soft edge. */
    function wipe(g, l) {
      var e = 14, x = l[0] - e, y = l[1] - e + 5, wide = l[2] + 2 * e, high = l[3] + 2 * e - 10;
      soft = soft || T.stamp(3 * e, 3 * e, 1, function (c) { c.filter = 'blur(5px)'; c.fillStyle = theme ? theme.bg : prefs.light ? '#fff' : '#000'; c.fillRect(-e * 0.95, -e * 0.95, e * 1.9, e * 1.9); }, true);
      g.save();
      ['destination-out', 'source-over'].forEach(function (how) { // what moves goes, and what stands still is covered with the color of the page
        g.globalCompositeOperation = how;
        g.globalAlpha = how === 'source-over' ? 0.8 : 1;
        [[0, x, e], [e, x + e, wide - 2 * e], [2 * e, x + wide - e, e]].forEach(function (p) { g.drawImage(soft, p[0], 0, e, 3 * e, p[1], y, p[2], high); });
      });
      g.restore();
    }
    if (strong && calmly && ART.clear) addEventListener('scroll', function () { cancelAnimationFrame(slow); slow = requestAnimationFrame(function () { step(8); }); }, { passive: true, capture: true }); // only the text moves
    var begun = performance.now();
    /** Draws the moving part as it is after so many seconds. */
    function step(seconds) {
      g.clearRect(0, 0, w, h);
      g.save();
      if (ART.clear) {
        if (!lines || performance.now() - read > 2500) { lines = looseLines(filled); read = performance.now(); }
        T.lines = lines.map(function (l) { return [l[0], l[1] - scrollY, l[2], l[3]]; }).filter(function (l) { return l[1] > -l[3] && l[1] < h; });
      }
      ART.move(g, w, h, seconds, state, T);
      g.restore();
      if (ART.clear) T.lines.forEach(function (l) { wipe(g, l); });
    }
    if (strong && !calmly) paced(function () { return ART.pace || 30; }, function (t) { step((t - begun) / 1000 + 8); }); // begins with something already there
  }
  /** The first page after dusk or dawn, or every one, opens from the middle, like the iris of an old film. Behind the page, so nothing you read gets covered. */
  function iris() {
    var KEY = '__bazaarShellTurn', before;
    try { before = localStorage.getItem(KEY); localStorage.setItem(KEY, prefs.season); } catch (e) { } // storage blocked
    if (!look.opening && (!before || before === prefs.season) || look.move === false) return;
    var cover = layer('left:0;top:0', 'bz-back'), g = cover.getContext('2d'), w = cover.width = innerWidth, h = cover.height = innerHeight, at = 0;
    cover.style.width = w + 'px'; cover.style.height = h + 'px';
    (function open() { // a hole torn in paper of the new theme's own color, so that what stands on it can be read all the while
      if (at > 7) { cover.remove(); return; }
      var far = Math.hypot(w, h) * 0.52 * Math.pow(at / 7, 1.6), chance = T.seeded(at + 3), edge = [];
      for (var i = 0; i < 26; i++) edge.push([w / 2 + Math.cos(i / 26 * TAU) * far, h / 2 + Math.sin(i / 26 * TAU) * far]);
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = theme && theme.bg || (prefs.light ? '#fff' : '#000'); g.fillRect(0, 0, w, h);
      T.shape(g, T.torn(edge, far * 0.05, chance));
      g.strokeStyle = prefs.light ? '#111' : '#DDE6EC'; g.lineWidth = 5; g.stroke();
      g.globalCompositeOperation = 'destination-out'; g.fill();
      at++;
      setTimeout(open, 110);
    })();
  }
  /** A small screen in the lower left corner, where a text types itself. It steps aside while you scroll. lines: see wrap,
   *  ink: its color, state.typed: how many letters are there, for a scene that goes along with it. */
  function typingBox(lines, ink, state) {
    var ratio = Math.min(window.devicePixelRatio || 1, 2), wide = Math.min(46, Math.floor((T.w - 40) / 8)), rows = wrap(lines, wide), seen = T.phone ? 2 : 5, line = 15;
    var el = add('', 'z-index:95;left:' + (T.phone ? 6 : 14) + 'px;bottom:' + (innerHeight - floor + (T.phone ? 6 : 16)) + 'px;padding:9px 11px;border-radius:6px;border:1px solid ' + ink + '55;background:' + theme.surface, 'bz-corner bz-left bz-small');
    var c = document.createElement('canvas'), g = c.getContext('2d'), at = 0, col = 0, pause = 0;
    c.width = wide * 8 * ratio; c.height = seen * line * ratio;
    c.style.cssText = 'display:block;width:' + wide * 8 + 'px;height:' + seen * line + 'px';
    el.textContent = '';
    el.appendChild(c);
    onTrollbox(el, T.phone ? 6 : 14, true);
    g.scale(ratio, ratio);
    function draw(caret) {
      var first = Math.max(0, at - seen + 1);
      g.clearRect(0, 0, wide * 8, seen * line);
      g.fillStyle = ink;
      for (var r = first; r <= at && r < rows.length; r++) {
        var text = r < at ? rows[r][0] : rows[r][0].slice(0, col);
        for (var i = 0; i < text.length; i++) letter(g, text[i], i * 8, (r - first) * line + 1, 1);
      }
      if (caret) g.fillRect(col * 8, (at - first) * line + 10, 8, 2);
      state.typed = before[at] + col;
    }
    var before = rows.map(function (r, i) { return rows.slice(0, i).reduce(function (sum, x) { return sum + x[0].length + 1; }, 0); });
    if (look.move === false) { at = Math.min(seen, rows.length) - 1; col = rows[at][0].length; draw(false); return el; }
    var timer = setInterval(function () {
      if (!el.isConnected) { clearInterval(timer); return; }
      if (document.hidden) return;
      if (pause > 0) { pause--; draw(pause % 12 < 7); return; }
      if (++col <= rows[at][0].length) { draw(true); return; }
      if (at + 1 < rows.length) { pause = rows[at + 1][1] !== rows[at][1] ? 14 : 0; at++; col = 0; } else { pause = 170; at = 0; col = 0; } // and once more from the start
    }, 55);
    draw(true);
    return el;
  }

  // ---- putting it up ---------------------------------------------------------------------------
  function stand(figures) { // corner figures step aside while you scroll
    var timer;
    addEventListener('scroll', function () {
      figures.forEach(function (f) { f.classList.add('bz-away'); });
      clearTimeout(timer);
      timer = setTimeout(function () { figures.forEach(function (f) { f.classList.remove('bz-away'); }); }, 1500);
    }, { passive: true, capture: chat }); // a chat scrolls inside its own box
  }
  /** Stands on the closed trollbox where that is in the way, and makes room for an open one. @param inset from the right, or from the left */
  function onTrollbox(figure, inset, left) {
    var wide = 60, low = parseFloat(figure.style.bottom);
    function move() {
      wide = figure.offsetWidth || wide;
      var t = trollbox(), x = left ? inset : innerWidth - inset - wide, there = t && t.left < x + wide && t.right > x, closed = there && t.top > innerHeight * 0.75;
      figure.style.display = there && !closed || !t && document.querySelector('.trollbox-hide') === null && document.querySelector('.trollbox') ? 'none' : '';
      figure.style.bottom = (closed ? innerHeight - t.top - 1 : left ? low : innerHeight - floor - 2) + 'px';
      if (!left) figure.style.right = inset + 'px';
      figure.onBox = !!closed;
    }
    move();
    var el = document.querySelector('.trollbox');
    if (el) new MutationObserver(move).observe(el, { attributes: true, attributeFilter: ['class', 'style'] });
    addEventListener('resize', move);
    return figure;
  }
  /** Lets the scene show through the chat, all of it behind the text. The bubbles and the field you type in stay solid. */
  function openChat() {
    function thin(color, part) { return 'rgba(' + [1, 3, 5].map(function (i) { return parseInt(color.substr(i, 2), 16); }).join() + ',' + part + ')'; }
    var root = document.documentElement;
    root.classList.add('bz-chat');
    // On a phone the keyboard leaves little room, so nothing stands or lies in front of the text meanwhile.
    function look() {
      var el = document.activeElement;
      typing = innerWidth < 800 && !!el && /^(INPUT|TEXTAREA)$/.test(el.tagName);
      root.classList.toggle('bz-typing', typing);
    }
    document.addEventListener('focusin', look);
    document.addEventListener('focusout', function () { setTimeout(look, 60); });
    // Not a style element: the theme engine recolors those, and these are the theme's own colors already.
    var sheet = new CSSStyleSheet();
    sheet.replaceSync('html.bz-chat .msg-page .msg-box.msg-box{background-color:' + thin(colors.surface, 0.25) + '!important}' +
      'html.bz-chat .msg-page .msg-chatbox.msg-chatbox{background-color:' + thin(colors.bg, 0.25) + '!important}' +
      'html.bz-chat #messenger_sidebar .msg-convo.msg-convo{background-color:' + thin(colors.bg, 0.78) + '!important}' + // names in the list have nothing else behind them
      'html.bz-chat body>.bz:not(.bz-corner){z-index:-1!important}' + // even Santa flies behind what someone wrote
      '.bz-typing .bz-corner,.bz-typing .bz-fog{opacity:0!important}');
    document.adoptedStyleSheets = document.adoptedStyleSheets.concat(sheet);
  }
  /** The hand over links: [glove, outline, sleeve, and a dot of light at the fingertip for a theme that wants one]. The outline is as far from
   *  the glove as light from dark, so that one of the two stands out on any picture. A theme that isn't here gets its own accent. */
  var HANDS = {
    matrix: ['#D6E6DC', '#020A05', '#FF2B35'], anonymous: ['#F6F0E2', '#161412', '#1E9E4A'], robot: ['#F1ECEA', '#120606', '#DF2D2F'], silkroad: ['#F0B93C', '#3D2604', '#2F8F0F'],
    onion: ['#C98BE6', '#2C0F40', '#9BD45E'], lich: ['#B9F7FF', '#160A3C', '#8B6CF0'], zone: ['#EFE8D2', '#0A0804', '#F2E838'], sovereign: ['#FFF0BD', '#0A1220', '#F0B64E'],
    manifesto: ['#8CF08C', '#0A1C0A', '#3F9E3F'], cypherpunk: ['#F4F4F4', '#1C1C1C', '#8D8D8D'], dandelion: ['#FFFFFF', '#0A1122', '#F3A75B'], bazaar: ['#FFC545', '#3A1B08', '#EF6A1E'],
    rings: ['#D4D4DA', '#08080A', '#FF7A1A'], localmonero: ['#FFFFFF', '#08172B', '#FF6A00'], cryptonote: ['#F6E3A8', '#16202F', '#2F4E86'], solarpunk: ['#FDFDFC', '#0B0B0B', '#832829'],
    lunarpunk: ['#E9EEF1', '#08090A', '#7EA2B9'], citizenfour: ['#2A2A2C', '#F2EFE6', '#A3222A'], cats: ['#F6DDB4', '#140D14', '#DB7B2E', '#FF1023'], 'cats-day': ['#FFF6E2', '#2B1D14', '#DB7B2E', '#FF1023'],
    christmas: ['#A9D2F2', '#15304F', '#4479B0'], 'christmas-tree': ['#4CCC7A', '#07331B', '#FFCF4A'],
    'christmas-snow': ['#E9F5FF', '#1F4F86', '#8FC3EE'], halloween: ['#FFB347', '#3D1602', '#6FAE45']
  };
  /** The same hand for every theme, as an address. It points with 10, 2. */
  function handOf(paint) {
    var line = 'stroke="' + paint[1] + '" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round"', rim = bright(rgb(paint[1])) < 0.2 ? '#fff' : '#000';
    var shape = 'M8.300 16.400V4a2.100 2.100 0 0 1 4.200 0v6.500a1.900 1.900 0 0 1 3.700.3v.6a1.850 1.850 0 0 1 3.600.4v.8a1.750 1.750 0 0 1 3.400.6V18c0 3-1.100 4.500-1.900 6.300H11.200c-1.200-2.300-3.800-5.200-5.900-7.800-1.300-1.800.8-3.700 2.400-2.400z';
    return 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 ' + (paint[3] ? -2 : 0) + ' 32 32">' +
      '<path d="' + shape + 'M10.800 24.300h10.800v4H10.800z" fill="none" stroke="' + rim + '" stroke-opacity=".5" stroke-width="2.800" stroke-linejoin="round"/>' +
      '<path d="M10.800 24.300h10.800v4H10.800z" fill="' + paint[2] + '" ' + line + '/><path d="' + shape + '" fill="' + paint[0] + '" ' + line + '/>' +
      '<path d="M12.500 10.800v4M16.200 11.600v3.400M19.800 12.700v2.500" fill="none" ' + line + '/>' +
      (paint[3] ? '<defs><radialGradient id="g"><stop offset=".36" stop-color="' + paint[3] + '"/><stop offset=".5" stop-color="' + paint[3] + '" stop-opacity=".55"/><stop offset="1" stop-color="' + paint[3] + '" stop-opacity="0"/></radialGradient></defs><circle cx="10.400" cy="3" r="5" fill="url(#g)"/>' : '') + '</svg>');
  }
  /** Puts it over everything that had the browser's hand, and nothing else: what the page itself calls a pointer, asked when the mouse gets there. */
  function hand() {
    var own = look.hand === 'own' && prefs.hand, paint = HANDS[prefs.base] || HANDS[prefs.season] || [colors.accent, bright(rgb(colors.accent)) > 0.18 ? '#0B0B0B' : '#FFFFFF', colors.text];
    var hands = 'url("' + (own || handOf(paint)) + '") ' + (own ? '0 0' : paint[3] ? '10 4' : '10 2') + ',pointer', sheet = new CSSStyleSheet(), on = null;
    sheet.replaceSync('html{--bz-hand:' + hands + '}[data-bz-hand][data-bz-hand]{cursor:var(--bz-hand)!important}'); // our own closed boxes take it from there by themselves
    document.adoptedStyleSheets = document.adoptedStyleSheets.concat(sheet);
    addEventListener('pointerover', function (e) {
      if (e.pointerType !== 'mouse' || e.target === on || !e.target.setAttribute) return;
      if (on) on.removeAttribute('data-bz-hand');
      on = getComputedStyle(e.target).cursor === 'pointer' ? e.target : null;
      if (on) on.setAttribute('data-bz-hand', '');
    }, { passive: true, capture: true });
  }
  /** The arrow becomes something from the theme. Its tip is where you click. Fields keep the text cursor, and links get a hand, see above.
   *  The cats have a laser dot, which points with its middle. */
  function pointer() {
    var own = look.cursor === 'own' && prefs.cursor, tip = own ? 0 : prefs.base === 'zone' ? 1 : prefs.season === 'cats' ? 16 : 2;
    var drawn = !own && typeof ART !== 'undefined' && ART.cursor ? ART.cursor(look) : null; // another size than the file
    (own || drawn ? Promise.resolve(own || drawn) : ours('cursors/' + prefs.base + '.svg')).then(function (address) {
      if (!address) return;
      var sheet = new CSSStyleSheet();
      sheet.replaceSync('html,body{cursor:url("' + address + '") ' + tip + ' ' + tip + ',auto}');
      document.adoptedStyleSheets = document.adoptedStyleSheets.concat(sheet);
    });
  }
  /** Snow and rain, for whichever theme. Returns what lies on the ground, for those who stand on it. */
  function weather() {
    if (look.storm) pour();
    return look.snow ? snow() : { puff: function () {}, depth: function () { return 0; } };
  }
  /** What runs once the page is there. Which scene it is comes with the theme, what shows of it from its options (see Look.kt). */
  function start() {
    if (look.cursor) pointer();
    if (look.hand) hand();
    var style = document.createElement('style');
    style.textContent = CSS;
    if (chat) openChat();
    document.head.appendChild(style);
    measure();
    var scene = { matrix: rain, anonymous: anonymous, robot: robot, silkroad: silkroad, onion: onion, lich: lich, zone: zone, christmas: null, halloween: null }[prefs.season];
    if (scene === undefined) scene = prefs.season ? drawn : function () {};
    if (yours && !calm) {
      ownPicture(prefs.picture, { light: 0.34, heavy: 0.95 }[look.picture] || 0.68, look.picture_fit === 'tile');
      overPicture(false);
    }
    // In the site's List view a scene shows at the sides, not in slices between the rows.
    if ((prefs.season || yours) && !calm) {
      var calmer = new CSSStyleSheet();
      calmer.replaceSync('html body .listings-gallery-listings.listings-compressed{background-color:' + colors.bg + '!important;border-radius:8px}');
      document.adoptedStyleSheets = document.adoptedStyleSheets.concat(calmer);
    }
    if (scene) { if (!calm) { scene(); weather(); } return; }
    var christmas = prefs.season === 'christmas', hung = [];
    function hang() {
      hung.forEach(function (el) { el.remove(); });
      hung = christmas ? (look.lights === false ? [] : [lights()])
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
      var figures = look.figures === false ? [] : [onTrollbox(add(SNOWMAN, 'z-index:95;left:6px;bottom:' + (innerHeight - floor + 1) + 'px', 'bz-corner bz-left'), 6, true), onTrollbox(add(TREE, 'z-index:95', 'bz-corner'), 34)];
      stand(figures);
      var falling = weather();
      setInterval(function () { // they stand on the snow instead of drowning in it
        if (!document.hidden) figures.forEach(function (el, i) { el.style.translate = '0 ' + (el.onBox ? 0 : -Math.max(0, falling.depth(i ? innerWidth - 66 : 32) - 22)).toFixed(0) + 'px'; });
      }, 2000);
      if (look.santa !== false) {
        addEventListener('click', tapped, true);
        setTimeout(function () { ride(falling); }, 2500);
        every(24, 42, function () { ride(falling); });
      }
      return;
    }

    if (look.name !== false) boozaar();
    if (calm) return;
    weather();
    add('', '', 'bz-night');
    // The moon goes where the page itself is dark: below the search bar and banner.
    var sky = top;
    Array.prototype.forEach.call(document.querySelectorAll('.home-banner, .search-page-search-form'), function (el) {
      var r = el.getBoundingClientRect();
      if (r.height && r.bottom + scrollY < innerHeight * 0.6) sky = Math.max(sky, Math.round(r.bottom + scrollY));
    });
    add('', 'top:' + (sky + 14) + 'px;right:40px' + (chat ? ';opacity:.5' : ''), 'bz-moon bz-back');
    add(PERCH + ['34%', '56%', '78%'].map(function (x, i) { return '<div class="bz-hang" style="left:' + x + ';top:' + [21, 17, 19][i] + 'px;animation-delay:-' + i + 's"><div>' + BAT + '</div></div>'; }).join(''),
      'top:' + (sky + (innerWidth < 1500 || innerHeight < 700 ? 90 : 128)) + 'px;right:0', 'bz-perch bz-back');
    [['#ffd84a', 'left:7%', 38], ['#8cff6a', 'right:9%', 55], ['#ff4d4d', 'left:58%', 71]].forEach(function (e, i) {
      add('', '--c:' + e[0] + ';' + e[1] + ';top:' + e[2] + '%;animation-duration:' + [5, 6.5, 3.8][i] + 's', 'bz-eyes bz-back');
    });
    var figures = [onTrollbox(add(PUMPKIN, 'z-index:95', 'bz-corner'), 44)];
    if (look.graves !== false) figures.push(onTrollbox(add(graves(innerWidth > 700 ? 3 : 1), 'z-index:95;left:0;bottom:' + (innerHeight - floor) + 'px', 'bz-corner bz-graves'), 0, true));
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
