// The themes, and what you changed about them. The same rules as ShellTheme.kt and Look.kt in the Android app.
var Shell = globalThis.Shell || (globalThis.Shell = {});
(function () {
  'use strict';
  const { themes, seasons, shared, choices, shades, first, earlier } = Shell.data;
  const WHITE = [255, 255, 255], BLACK = [0, 0, 0];

  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const hex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();
  const isColor = (text) => typeof text === 'string' && /^#[0-9a-f]{6}$/i.test(text);
  const blend = (a, b, t) => a.map((v, i) => Math.trunc(v * (1 - t) + b[i] * t));
  /** These do the same as Palette in ShellTheme.kt. */
  function luminance(c) {
    const [r, g, b] = c.map((v) => { v /= 255; return v < 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  function contrast(a, b) {
    const x = luminance(a), y = luminance(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  }
  /** 0 for a gray, 1 for a pure color. */
  function saturation(c) {
    const max = Math.max(...c) / 255, min = Math.min(...c) / 255, light = (max + min) / 2;
    return max === min ? 0 : Math.min(1, (max - min) / (1 - Math.abs(2 * light - 1)));
  }
  // Moves a color toward another one until the test passes.
  function until(from, toward, test) {
    let step = 0;
    while (step < 1 && !test(blend(from, toward, step))) step += 0.05;
    return blend(from, toward, Math.min(step, 1));
  }

  // A theme with your changes to it. ShellTheme.kt is the twin of this.
  class Theme {
    /** @param base the preset it comes from. changes: what you changed, by the keys of the options. */
    constructor(base, changes = {}, own = {}) {
      Object.assign(this, base, { base: base.id }, own, { changes });
      const pick = (key) => (isColor(changes[key]) ? rgb(changes[key]) : null);
      this.bg = pick('bg') || rgb(base.bg);
      this.surface = pick('surface') || rgb(base.surface);
      this.accent = pick('accent') || rgb(base.accent);
      this.link = pick('link');
      let text = pick('text') || rgb(base.text);
      const far = this.dark ? WHITE : BLACK;
      if (changes.strength === 'soft') text = blend(text, this.bg, 0.22);
      if (changes.strength === 'strong') text = blend(text, far, 0.7);
      // Whatever you pick, text stays readable on both the page and the cards.
      this.text = until(text, far, (c) => Math.min(contrast(c, this.bg), contrast(c, this.surface)) >= 4.5);
    }
    get dark() { return luminance(this.bg) < 0.4; }
    get recolor() { return this.group !== 'ORIGINAL'; }
    get season() { return seasons.find((s) => this.base.startsWith(s)) || null; }
    get changed() { return Object.keys(this.changes).length > 0; }
    /** Text size is missing on purpose: a browser has its own zoom, and remembers it for each site. Snow and rain are there for all. */
    get choices() { return choices.filter((c) => c.key !== 'size' && (c.season ? c.season === 'weather' || c.season === this.season || shared[c.season]?.includes(this.season) : this.recolor)); }
    /** How an option is before you change it. It snows at Christmas, and it rains around the Lich Witch. */
    usual(choice) { return (choice.key === 'snow' && this.season === 'christmas') || (choice.key === 'storm' && this.season === 'lich') ? 'normal' : choice.usual; }
    chosen(choice) { return this.changes[choice.key] ?? this.usual(choice); }
    /** Whether season.js has something to do. */
    get busy() { const { snow, storm } = this.look(); return !!(this.season || snow || storm); }
    color(key) { return hex(key === 'link' ? this.link || this.accent : this[key]); }

    /** For season.js: how much of each decoration, or false for none. */
    look() {
      return Object.fromEntries(this.choices.filter((c) => c.season).map((c) => [c.key, this.chosen(c) === 'off' ? false : this.chosen(c)]));
    }
    /** What theme.js needs, null for a theme that leaves the site's colors alone. */
    values() {
      if (!this.recolor) return null;
      const values = { id: this.id, bg: hex(this.bg), surface: hex(this.surface), text: hex(this.text), accent: hex(this.accent) };
      if (this.link) values.link = hex(this.link);
      this.choices.filter((c) => ['corners', 'borders', 'bar'].includes(c.key) && this.chosen(c) !== c.usual).forEach((c) => { values[c.key] = this.chosen(c); });
      return values;
    }
    /** Colors for what the extension itself puts into a page. theme.js replaces most of them with the ones it worked out for the site. */
    paint() {
      const { text, surface, accent, dark } = this, far = dark ? WHITE : BLACK;
      const readable = (c, on, least) => until(c, far, (m) => contrast(m, on) >= least);
      const strength = saturation(accent); // softer themes get softer signal colors
      const signal = (c) => readable(blend(rgb(c), text, 0.35 * (1 - strength)), surface, 3.5);
      const link = readable(this.link || accent, surface, 4.5);
      const colors = {
        fill: accent, onFill: contrast(WHITE, accent) >= 3 ? WHITE : BLACK, text, muted: blend(text, surface, 0.35), surface, bg: this.bg, border: blend(surface, text, 0.2),
        link, onLink: contrast(WHITE, link) >= 4.5 ? WHITE : BLACK, plain: text, good: signal('#4CAF50'), careful: signal('#F2B705'), avoid: signal('#E5484D'), ai: signal('#2FB4D8'),
      };
      const paint = Object.fromEntries(Object.entries(colors).map(([k, c]) => [k, hex(c)]));
      paint.radius = { square: 0, round: 16 }[this.changes.corners] ?? 5;
      return paint;
    }
  }

  /** Gives one of the extension's own pages the colors of a theme. */
  Shell.dress = (theme, page = document.documentElement) => {
    const paint = theme.paint();
    Object.entries({ ...paint, bg: hex(theme.bg), radius: paint.radius + 'px', line: theme.changes.borders === 'off' ? 'transparent' : paint.border })
      .forEach(([name, value]) => page.style.setProperty('--' + name, value));
    page.style.colorScheme = theme.dark ? 'dark' : 'light';
  };

  const SCRATCH = 'custom';
  const byId = (id) => (id === SCRATCH ? { ...themes.find((t) => t.id === earlier), id: SCRATCH, name: 'From scratch', group: 'CUSTOM' } : themes.find((t) => t.id === id));

  Shell.themes = {
    rgb, hex, blend, contrast, isColor, WHITE, BLACK, SCRATCH, DEFAULT: first, EARLIER: earlier, shades,
    /** Every theme the way it looks now, in the order of the picker. */
    all(copies, changes) {
      return [...themes.map((t) => t.id), ...copies.map((c) => c.id), SCRATCH].map((id) => this.find(id, copies, changes));
    },
    find(id, copies, changes) {
      const copy = copies.find((c) => c.id === id);
      if (copy) return new Theme(byId(copy.base) || byId(first), changes[id], { id, name: copy.name, group: 'CUSTOM', copy: true });
      const base = byId(id) || byId(first);
      return new Theme(base, changes[base.id]);
    },
    /** A few that work in a theme this dark or light. Any other color is possible too. */
    picks: (key, dark) => (Shell.data.picks[key] ? Shell.data.picks[key][dark ? 0 : 1] : Shell.data.accents),
  };
})();
