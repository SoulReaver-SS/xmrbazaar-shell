// Recolors XmrBazaar with the theme picked in the app.
//
// The site has no CSS variables, just hundreds of hardcoded colors. So instead of listing
// selectors, this reads the site's own stylesheets, works out what each color is for
// (page, card, text, border, accent) and emits the same rules again with theme colors.
// Status colors (red, green, blue, gold) are left alone.
//
// Expects theme = {id, bg, surface, text, accent}, or null for site colors. Optional:
// link: a color, corners: 'square' | 'round', borders: 'off', bar: 'accent'.
(function () {
  'use strict';
  if (window.top !== window || !theme || !document.adoptedStyleSheets) return;

  // ---- color helpers -------------------------------------------------------------------
  function hex(h) {
    h = h.replace('#', '');
    return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16); });
  }
  function mix(a, b, t) { return a.map(function (v, i) { return Math.round(v + (b[i] - v) * t); }); }
  function css(c, a) {
    return a === undefined || a >= 1 ? 'rgb(' + c.join(',') + ')' : 'rgba(' + c.join(',') + ',' + a + ')';
  }
  /** How bright a color looks to the eye, as the WCAG rules for readable text define it. contrast() below compares two of them. */
  function lum(c) {
    var l = c.map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2];
  }
  function contrast(a, b) {
    var x = lum(a), y = lum(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  }
  /** Hue in degrees, saturation and lightness from 0 to 1. That is how map() tells the site's grays from its orange. */
  function hsl(c) {
    var r = c[0] / 255, g = c[1] / 255, b = c[2] / 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2, h = 0;
    if (d) {
      if (max === r) h = ((g - b) / d + 6) % 6;
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
    }
    return { h: h * 60, s: d ? d / (1 - Math.abs(2 * l - 1)) : 0, l: l };
  }
  // Steps a color toward another one until the test passes.
  function until(c, toward, test) {
    for (var t = 0; t <= 1; t += 0.04) { var m = mix(c, toward, t); if (test(m)) return m; }
    return toward;
  }

  // ---- theme roles ---------------------------------------------------------------------
  var WHITE = [255, 255, 255], BLACK = [0, 0, 0];
  var bg = hex(theme.bg), surface = hex(theme.surface), text = hex(theme.text), accent = hex(theme.accent);
  var dark = lum(bg) < 0.4;
  // Text the site paints white. In dark themes that is the theme's own text color.
  var light = dark ? text : WHITE;
  function holdsLight(c) { return contrast(c, light) >= 3.2; }
  // The site puts both white and near black text on accent buttons, so keep both readable.
  var fill = until(accent, BLACK, holdsLight);
  fill = until(fill, WHITE, function (c) { return contrast(c, WHITE) <= 6.5; });
  var link = until(theme.link ? hex(theme.link) : accent, dark ? WHITE : BLACK, function (c) {
    return contrast(c, bg) >= 4.5 && contrast(c, surface) >= 4.5;
  });
  var role = {
    raised: mix(surface, text, 0.08),
    muted: until(mix(text, bg, 0.35), text, function (c) { return contrast(c, surface) >= 4.5; }),
    border: mix(surface, text, 0.16),
    borderStrong: mix(surface, text, 0.36),
    onFill: [12, 12, 16]
  };

  /** The site's own orange. */
  function isAccent(k) { return k.h >= 15 && k.h <= 33 && k.s >= 0.8 && k.l > 0.3 && k.l < 0.75; }
  /** Grays, and the dark blues that the site uses like grays. */
  function isNeutral(k) { return k.s < 0.12 || (k.h >= 200 && k.h <= 250 && (k.l < 0.25 || k.l > 0.75)); }

  // kind: 'text' | 'bg' | 'border'. fromDark: the rule comes from the site's dark stylesheet.
  function map(kind, c, fromDark, separator) {
    var k = hsl(c);
    if (isAccent(k)) {
      if (kind === 'text') return link;
      return k.l > 0.495 ? mix(fill, BLACK, 0.1) : fill; // the site's lighter oranges are hover shades
    }
    if (!isNeutral(k)) {
      if (kind === 'text') {
        return until(c, dark ? WHITE : BLACK, function (t) { return contrast(t, surface) >= 4; });
      }
      // Dark tinted panels (warnings) stay tinted but follow the theme's card color.
      if (kind === 'bg' && fromDark && k.l < 0.2) return mix(surface, c, 0.5);
      // Dark mode's blue outlines belong to its navy look, not to a status.
      if (kind === 'border' && fromDark && k.h >= 205 && k.h <= 245) return role.borderStrong;
      // White on the site's green badges is hard to read, so deepen the green a little.
      return kind === 'bg' && k.h > 80 && k.h < 160 ? until(c, BLACK, holdsLight) : null;
    }
    if (separator && kind !== 'text') return role.border;
    if (kind === 'text') {
      if (fromDark) return k.l > 0.95 ? text : k.l > 0.4 ? role.muted : role.onFill;
      return k.l > 0.9 ? null : k.l < 0.3 ? text : role.muted; // near white is text on a filled button
    }
    if (kind === 'border') {
      if (fromDark) return k.l < 0.3 ? role.border : role.borderStrong;
      return k.l > 0.98 ? surface : k.l > 0.6 ? role.border : k.l > 0.3 ? role.borderStrong : text;
    }
    if (fromDark) return k.l < 0.11 ? bg : k.l < 0.3 ? surface : null;
    if (k.l > 0.985) return surface;
    if (k.l > 0.93) return bg;
    if (k.l > 0.8) return role.raised;
    return k.l < 0.3 ? (dark ? role.raised : text) : null; // mid grays are status tags
  }

  // ---- stylesheet rewriting --------------------------------------------------------------
  var COLOR = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)/g;
  var KIND = {
    'color': 'text', '-webkit-text-fill-color': 'text', 'caret-color': 'text', 'text-decoration-color': 'text',
    'fill': 'text', 'stroke': 'text',
    'background-color': 'bg', 'background-image': 'bg', 'scrollbar-color': 'bg',
    'border-top-color': 'border', 'border-right-color': 'border', 'border-bottom-color': 'border',
    'border-left-color': 'border', 'outline-color': 'border', 'box-shadow': 'border', 'column-rule-color': 'border'
  };

  /** Every color in a style's value, turned into the theme's. A color with no better match stays. */
  function recolor(value, kind, fromDark, separator) {
    return value.replace(/\bgoldenrod\b/g, 'rgb(218, 165, 32)').replace(COLOR, function (whole, r, g, b, a) {
      var c = [r, g, b].map(function (v) { return Math.round(+v); });
      var alpha = a === undefined ? 1 : /%$/.test(a) ? parseFloat(a) / 100 : +a;
      var k = hsl(c);
      if (alpha === 0 || (alpha < 1 && k.l < 0.05)) return whole; // shadows and scrims
      var out = map(kind, c, fromDark, separator);
      if (kind === 'text' && alpha < 0.85) alpha = 0.85; // see through text gets too faint on some themes
      return out ? css(out, alpha) : whole;
    });
  }

  // Corners and outlines the theme's own settings can change. Fields keep their outline, or you could
  // not see where to type. Circles stay circles.
  var CORNER = /^border-(top|bottom)-(left|right)-radius$/, LINE = /^border-(top|right|bottom|left)-color$/, FIELD = /input|select|textarea|checkbox|radio|button|separator/;
  /** Large radiuses make circles and pills, so those stay. */
  function corner(value) {
    return value.replace(/([\d.]+)px/g, function (whole, n) { return +n >= 40 || +n === 0 ? whole : theme.corners === 'square' ? '0px' : Math.round(+n * 2 + 6) + 'px'; });
  }
  /** Whether an outline is just gray. A colored one means something, like a selected field. */
  function neutralLine(value) {
    var m = new RegExp(COLOR.source).exec(value);
    return !!m && isNeutral(hsl([+m[1], +m[2], +m[3]]));
  }

  /**
   * Goes through the site's rules and writes the same ones again with only their colors, and corners if you changed those.
   * out gets the new rules as text. The result comes after the site's own, so everything not mentioned here stays as it is.
   */
  function rewrite(rules, out) {
    for (var i = 0; i < rules.length; i++) {
      var rule = rules[i];
      if (rule.type === CSSRule.STYLE_RULE) {
        var fromDark = rule.selectorText.indexOf('.dark-mode') !== -1;
        var separator = /separator|hr\b/.test(rule.selectorText);
        var body = '';
        for (var j = 0; j < rule.style.length; j++) {
          var prop = rule.style[j], kind = KIND[prop], value = rule.style.getPropertyValue(prop);
          var important = rule.style.getPropertyPriority(prop) ? '!important;' : ';';
          if (theme.corners && CORNER.test(prop)) body += prop + ':' + corner(value) + important;
          if (!kind) continue;
          if (theme.borders === 'off' && LINE.test(prop) && !FIELD.test(rule.selectorText) && neutralLine(value)) {
            body += prop + ':transparent' + important;
            continue;
          }
          if (value.indexOf('url(') !== -1) {
            if (prefs.sheets) body += prop + ':' + value + important; // see below, there every rule is made stronger
            continue;
          }
          // Unchanged values are emitted too: "background: none" still has to beat earlier rules.
          body += prop + ':' + recolor(value, kind, fromDark, separator) + important;
        }
        if (body) out.push(rule.selectorText + '{' + body + '}');
      } else if (rule.type === CSSRule.MEDIA_RULE) {
        var inner = [];
        rewrite(rule.cssRules, inner);
        if (inner.length) out.push('@media ' + rule.conditionText + '{' + inner.join('') + '}');
      }
    }
  }

  // Your own chat bubble: tinted with the accent, but only as far as its timestamp stays readable.
  var mine = until(mix(surface, accent, 0.24), surface, function (c) { return contrast(role.muted, c) >= 4; });

  // Things the generic mapping cannot know.
  var EXTRA =
    ':root{color-scheme:' + (dark ? 'dark' : 'light') + '}' +
    'html,html.dark-mode,html.light-mode{background-color:' + css(bg) + ';color:' + css(text) + '}' +
    '::selection{background:' + css(fill) + ';color:#fff}' +
    '*{scrollbar-color:' + css(role.borderStrong) + ' transparent}' +
    '.msg-message.msg-message.msg-mine .msg-message-body{background-color:' + css(mine) +
      '!important;color:' + css(text) + '!important}' +
    '.msg-message.msg-message.msg-partner .msg-message-body{background-color:' + css(role.raised) +
      '!important;color:' + css(text) + '!important}' +
    // See through on the site, which leaves its white text too faint on light pages.
    '.trollbox.trollbox-hide .trollbox-header.trollbox-header{background:' + css(fill) + '}' +
    // The orange half of the logo is an image: turn its hue to the accent's. Grays are unaffected.
    '.header-logo-img{filter:' + (hsl(accent).s < 0.12 ? 'grayscale(1)'
      : 'hue-rotate(' + Math.round(hsl(accent).h - 22) + 'deg)') + '}' +
    // The site keeps the banner credit dark in dark mode because its strip stays white there.
    '.dark-mode .home-banner-artist-name,.dark-mode .home-banner-artist-name a,' +
    '.dark-mode .home-banner-artist-upload,.dark-mode .home-banner-artist-upload a,' +
    '.dark-mode .home-banner-artist-tip,.dark-mode .home-banner-artist-tip a{color:' + css(role.muted) + '!important}';

  if (theme.bar === 'accent') {
    var onBar = contrast(fill, WHITE) >= 3 ? WHITE : role.onFill, flat = 'brightness(0)' + (onBar === WHITE ? ' invert(1)' : '') + '!important';
    EXTRA += '.header.header,.secondary-header.secondary-header{background-color:' + css(fill) + '!important;border-color:' + css(fill) + '!important}' +
      '.header .header-nav-links,.header .header-nav-link>a,.header .header-title,.header .header-monero,.secondary-header a{color:' + css(onBar) + '!important}' +
      '.header .header-logo-img,.header .header-nav-link-img,.secondary-header img{filter:' + flat + '}';
  }

  // The extension also makes the same colors as a plain stylesheet, see colors.js. It hands in the site's own, and no page is touched.
  if (prefs.sheets) {
    var all = [];
    prefs.sheets.forEach(function (s) { rewrite(s.cssRules, all); });
    prefs.done(all.join('\n') + EXTRA);
    return;
  }

  // Buttons the app adds to a page look like the site's own.
  Object.assign(prefs.paint = prefs.paint || {}, {
    fill: css(fill), onFill: css(light), link: css(link), muted: css(role.muted), border: css(role.borderStrong)
  });

  // ---- applying ----------------------------------------------------------------------------
  // Adopted sheets come after the page's own, so equal specificity rules win without hacks.
  var sheet = new CSSStyleSheet();
  document.adoptedStyleSheets = document.adoptedStyleSheets.concat(sheet);

  // Last page's result is reused right away so pages never flash in the site's colors.
  var CACHE = '__bazaarShellCss', stamp = JSON.stringify(theme) + '#9';
  var cached = null;
  try { cached = JSON.parse(localStorage.getItem(CACHE)); } catch (e) { /* storage blocked */ }
  if (cached && cached.stamp !== stamp) cached = null;
  sheet.replaceSync((cached ? cached.css : '') + EXTRA);
  var current = cached ? cached.sheets : '';

  /** The page's stylesheets that can be read. */
  function ownSheets() {
    return Array.prototype.filter.call(document.styleSheets, function (s) {
      try { return s.cssRules && !s.disabled; } catch (e) { return false; } // other origins
    });
  }

  /**
   * The work only happens when the page has other stylesheets than last time. A new stamp, for another theme or another version of this
   * code, throws the saved result away.
   */
  function refresh() {
    var sheets = ownSheets();
    var key = sheets.map(function (s) { return s.href || 'inline' + s.cssRules.length; }).join('|');
    if (sheets.length && key !== current) {
      var out = [];
      sheets.forEach(function (s) { rewrite(s.cssRules, out); });
      var result = out.join('\n');
      sheet.replaceSync(result + EXTRA);
      current = key;
      try { localStorage.setItem(CACHE, JSON.stringify({ stamp: stamp, sheets: key, css: result })); } catch (e) { /* full */ }
    }
    inlineStyles();
  }

  /** A few colors are written right on an element, where no stylesheet can reach them. */
  function inlineStyles() {
    document.querySelectorAll('[style*="#"],[style*="rgb"]').forEach(function (el) {
      if (el.__bazaarShell) return;
      el.__bazaarShell = true;
      for (var i = 0; i < el.style.length; i++) {
        var prop = el.style[i], kind = KIND[prop], value = el.style.getPropertyValue(prop);
        if (!kind || value.indexOf('url(') !== -1) continue;
        var next = recolor(value, kind, false, false);
        if (next !== value) el.style.setProperty(prop, next, el.style.getPropertyPriority(prop));
      }
    });
  }

  document.addEventListener('DOMContentLoaded', refresh);
  window.addEventListener('load', refresh);
})();
