// The themes, and what you changed about them. The same rules as ShellTheme.kt and Look.kt in the Android app.
var Shell = globalThis.Shell || (globalThis.Shell = {});
(function () {
  'use strict';
  const { themes, seasons, shared, fonts, tints, choices, shades, first, earlier } = Shell.data;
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
      const tint = Object.keys(tints).map((key) => tints[key][changes[key]]).find(Boolean); // a sun in another color takes the buttons along
      this.accent = pick('accent') || rgb(tint || base.accent);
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
    /** A browser has its own zoom and remembers it for each site, and a phone has no mouse, a mouse no taps. Snow, rain and fonts are there for all. */
    get choices() {
      return choices.filter((c) => (c.key === 'size' ? Shell.app : c.key === 'laser' && !Shell.app ? false : c.key === 'font' || c.season === 'weather' ? true : !c.season ? this.recolor
        : c.season === 'yours' ? !this.places : c.season === 'pointer' ? !Shell.app && this.season : c.season === this.season || shared[c.season]?.includes(this.season)));
    }
    /** How an option is before you change it. It snows at Christmas, it rains around the Lich Witch, and some come in a font that fits them. */
    usual(choice) {
      if (choice.key === 'font') return fonts[this.base] || choice.usual;
      if ((choice.key === 'snow' && this.season === 'christmas') || (choice.key === 'storm' && this.season === 'lich')) return 'normal';
      return choice.key === 'corner' && this.changes.words === 'off' ? 'off' : choice.usual; // that switch was for both, up to 0.1.98
    }
    /** Whether your own picture takes the place of one this scene has anyway. */
    get places() { return this.season === 'lich' || this.season === 'zone'; }
    /** Under which name your own picture is kept. The Zone has one for each of its wallpapers, and All three takes that of the truck, which it replaced. */
    get slot() { return this.id + (this.season === 'zone' ? '-' + (this.changes.wallpaper || 'all').replace('all', 'truck') : ''); }
    /** A copy shows the picture, cursor and music of the theme it came from until it has its own. */
    get slots() { return [this.slot, this.slot.replace(this.id, this.base)]; }
    chosen(choice) { return this.changes[choice.key] ?? this.usual(choice); }
    get font() { return this.chosen(choices.find((c) => c.key === 'font')); }
    /** The theme that takes the place of this one at an hour of the day, or null while this one stays. */
    turnsInto(hour) {
      const [dusk, light, dark] = ['dusk', 'light_from', 'dark_from'].map((key) => this.choices.find((c) => c.key === key)).map((c) => c && this.chosen(c));
      if (!dusk || dusk === 'off') return null;
      const now = hour >= Number(light) && hour < Number(dark) ? 'solarpunk' : 'lunarpunk';
      return now === this.season ? null : now;
    }
    /** Whether season.js has something to do. */
    get busy() { const { snow, storm, picture } = this.look(); return !!(this.season || snow || storm || picture); }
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

  // ---- fonts --------------------------------------------------------------------------------------
  /** They come along, see the fonts folder. The last two are only for the retro looks of the settings. group: see fontGroup(). */
  const FONTS = Shell.FONTS = [
    { id: 'inter', group: 'Plain', name: 'Inter', by: 'Rasmus Andersson', like: 'system-ui, sans-serif', weights: [400, 700] },
    { id: 'literata', group: 'Plain', name: 'Literata', by: 'TypeTogether', like: 'Georgia, serif', weights: [400, 700] },
    { id: 'courier', group: 'Writing', file: 'courier-prime', name: 'Courier Prime', by: 'Alan Dague-Greene', like: '"Courier New", monospace', weights: [400, 700] },
    { id: 'dossier', group: 'Writing', name: 'Dossier', from: 'Special Elite', by: 'Astigmatic', like: '"Courier New", monospace', weights: [400] },
    { id: 'patrick', group: 'Writing', file: 'patrick-hand', name: 'Patrick Hand', by: 'Patrick Wagesreiter', like: 'cursive', weights: [400] },
    { id: 'comic', group: 'Writing', file: 'comic-neue', name: 'Comic Neue', by: 'Craig Rozynski', like: '"Comic Sans MS", cursive', weights: [400, 700] },
    { id: 'jetbrains', group: 'Hacker', file: 'jetbrains-mono', name: 'JetBrains Mono', by: 'JetBrains', like: 'Consolas, monospace', weights: [400, 700] },
    { id: 'terminal', group: 'Hacker', name: 'Terminal', from: 'VT323', by: 'Peter Hull', like: 'monospace', weights: [400] },
    { id: 'tech', group: 'Hacker', name: 'Tech', from: 'Share Tech Mono', by: 'Carrois Type Design', like: 'monospace', weights: [400] },
    { id: 'mainframe', group: 'Hacker', name: 'Mainframe', from: 'IBM Plex Mono', by: 'IBM', like: 'Consolas, monospace', weights: [400, 700] },
    { id: 'space', group: 'Hacker', name: 'Space', from: 'Space Mono', by: 'Colophon Foundry', like: 'Consolas, monospace', weights: [400, 700] },
    { id: 'hardware', group: 'Hacker', name: 'Hardware', from: 'Tektur', by: 'Adam Jagosz', like: 'sans-serif', weights: [400, 700] },
    { id: 'cyberpunk', group: 'Hacker', name: 'Cyberpunk', from: 'Chakra Petch', by: 'Cadson Demak', like: 'sans-serif', weights: [400, 700] },
    { id: 'pixel', group: 'Pixels', file: 'pixelify-sans', name: 'Pixelify Sans', by: 'Stefie Justprince', like: 'monospace', weights: [400, 700] },
    { id: 'computer', group: 'Pixels', file: 'home-computer', name: 'Home computer', from: 'Sixtyfour', by: 'Jens Kutilek', like: 'monospace', weights: [400] },
    { id: 'arcade', group: 'Pixels', name: 'Arcade', from: 'Silkscreen', by: 'Jason Kottke', like: 'monospace', weights: [400, 700] },
    { id: 'dots', group: 'Pixels', file: 'dot-matrix', name: 'Dot matrix', from: 'Doto', by: 'Oliver Lalan', like: 'monospace', weights: [400] },
    { id: 'vt323', name: 'VT323', by: 'Peter Hull', like: 'monospace', weights: [400] },
    { id: 'start', file: 'press-start-2p', name: 'Press Start 2P', by: 'CodeMan38', like: 'monospace', weights: [400] },
  ].map((f) => ({ ...f, file: f.file || f.id, family: 'Bazaar ' + f.name, files: f.weights.map((w) => [w, `fonts/${f.file || f.id}-${w}.woff2`]) }));
  // How wide the letters are on average, the same line as in font.js.
  const WIDE = {'arcade': [0.5322, 0.6152], 'comic-neue': [0.4337, 0.4388], 'courier-prime': [0.5498, 0.5498], 'cyberpunk': [0.4539, 0.4793], 'dossier': [0.4912], 'dot-matrix': [0.502], 'hardware': [0.4899, 0.4941], 'home-computer': [0.6201], 'inter': [0.4797, 0.4937], 'jetbrains-mono': [0.55, 0.55], 'literata': [0.4741, 0.5032], 'mainframe': [0.55, 0.55], 'patrick-hand': [0.3605], 'pixelify-sans': [0.4865, 0.5016], 'space': [0.562, 0.562], 'tech': [0.51], 'terminal': [0.4]};
  /** For a style, or nothing for the page's own. It takes as much room as it does on the site. A letter the font lacks comes from the ones behind it. */
  Shell.fontOf = (id) => { const f = FONTS.find((x) => x.id === id); return f ? `"${f.family} fit", ${f.like}` : ''; };
  /** Under which heading a font stands in the list. */
  Shell.fontGroup = (id) => FONTS.find((f) => f.id === id)?.group || 'Plain';
  /** Makes them all known to one of our own pages. The browser only loads the ones in use. */
  Shell.useFonts = () => {
    const style = document.createElement('style'), face = (name, w, file, more = '') => `@font-face{font-family:"${name}";font-weight:${w};font-display:swap;src:url(${file}) format("woff2")${more}}`;
    /** The same rules as fit() in font.js, with Arial for the site's font. */
    const fit = (f, w) => {
      const own = WIDE[f.file], size = Math.min(1.15, (w > 400 ? 0.492 : 0.46) / (own[w > 400 ? 1 : 0] || own[0])), part = (x) => (x / size * 100).toFixed(2) + '%';
      return `;size-adjust:${(size * 100).toFixed(2)}%;ascent-override:${part(0.905)};descent-override:${part(0.212)};line-gap-override:${part(0.033)}`;
    };
    style.textContent = FONTS.flatMap((f) => f.files.flatMap(([w, file]) => [face(f.family, w, file), f.group ? face(f.family + ' fit', w, file, fit(f, w)) : ''])).join('') +
      // Pixelify Sans has a 5 that looks like an 8, so the pixel look takes its digits from VT323.
      '@font-face{font-family:"Bazaar digits";unicode-range:U+30-39;size-adjust:125%;src:url(fonts/vt323-400.woff2) format("woff2")}';
    document.head.append(style);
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

  // ---- sharing ------------------------------------------------------------------------------------
  /** What a code begins with. The number is the version of the format. */
  const CODE = Shell.CODE = 'xmrbazaar-theme:1:', MINE = ['picture', 'picture_fit', 'volume'], LONGEST = 24;
  /** A theme as text: its name, what it is based on, and what you changed. Files of yours are not in it. */
  Shell.shareTheme = (theme) => {
    const changes = Object.fromEntries(Object.entries(theme.changes).filter(([key, value]) => !MINE.includes(key) && value !== 'own'));
    const bytes = new TextEncoder().encode(JSON.stringify({ name: theme.name, base: theme.base, changes }));
    return CODE + btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  };
  /** Someone else wrote this, so only known options with known values get through. An error says what is wrong. */
  Shell.readTheme = (text) => {
    const found = /^xmrbazaar-theme:(\d{1,3}):([\w-]{8,4000})$/.exec(String(text).replace(/\s+/g, ''));
    if (!found) throw new Error('This is not the code of a theme');
    let got;
    try { got = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(found[2].replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)))); } catch { /* cut off, or damaged */ }
    if (!got || typeof got !== 'object' || typeof got.base !== 'string' || !got.changes || typeof got.changes !== 'object') throw new Error('This code is damaged, or part of it is missing');
    if (got.base !== SCRATCH && !themes.some((t) => t.id === got.base)) throw new Error('This theme needs a newer version');
    const base = new Theme(byId(got.base)), changes = {};
    let unknown = found[1] !== '1';
    for (const [key, value] of Object.entries(got.changes)) {
      const choice = choices.find((c) => c.key === key), fine = shades.some((s) => s.key === key) ? base.recolor && isColor(value) : choice && (choice.options ? choice.options.some(([v]) => v === value) : ['on', 'off'].includes(value));
      if (fine && !MINE.includes(key) && value !== 'own') changes[key] = value; else unknown = true;
    }
    const name = String(typeof got.name === 'string' ? got.name : '').replace(/[^\p{L}\p{N}\p{P}\p{S} ]/gu, '').trim().slice(0, LONGEST);
    return { name: name || 'Shared theme', base: got.base, changes, unknown };
  };
})();
