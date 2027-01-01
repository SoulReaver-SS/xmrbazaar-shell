// Cats: the page is a sheet of packing paper in an open cardboard box, and the cats have moved in. All of it is drawn for this app.
// Cut out of paper, like in a film of cut-outs: each thing is drawn a few times, and another drawing goes up seven times a second.
// What stands beside the page stays where it is on the screen. What stands on the page lies in small canvases that scroll along with it
// (pads), in places where the site has no text, and whatever reaches over a text or a card is cut away there.
var COATS = {
  ginger: { fur: '#DB7B2E', dark: '#A64A12', pale: '#F6DDB4', eye: '#E9C24A', nose: '#C9605A' },
  black: { fur: '#262126', dark: '#0E0B0E', pale: '#3A3338', eye: '#F0B929', nose: '#5A4448', rim: '#6E6267', plain: 1 },
  tuxedo: { fur: '#2A2529', dark: '#100D10', pale: '#F5EEDF', eye: '#9DBF4B', nose: '#D98C86', rim: '#6E6267', bib: 1, plain: 1 },
  gray: { fur: '#96897B', dark: '#4A4139', pale: '#EDE3D2', eye: '#A9BE5C', nose: '#C77A70' },
  cream: { fur: '#F0D3A2', dark: '#CF9C58', pale: '#FFF6E2', eye: '#6FA3B5', nose: '#D98C86' }
};
var ART = {
  strength: 'box',
  solid: 1,
  pace: 7,

  // ---- paper
  /** Points to a smooth line. A third number makes that point a corner. */
  smooth(p, open) {
    const n = p.length, out = [], at = (i) => (open ? p[Math.max(0, Math.min(n - 1, i))] : p[(i + n) % n]);
    for (let i = 0; i < (open ? n - 1 : n); i++) {
      const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), u = b[2] ? [0, 0] : [(c[0] - a[0]) / 6, (c[1] - a[1]) / 6], v = c[2] ? [0, 0] : [(d[0] - b[0]) / 6, (d[1] - b[1]) / 6];
      for (let k = 0; k < 7; k++) {
        const t = k / 7, s = 1 - t, q = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t];
        out.push([0, 1].map((j) => q[0] * b[j] + q[1] * (b[j] + u[j]) + q[2] * (c[j] - v[j]) + q[3] * c[j]));
      }
    }
    if (open) out.push(p[n - 1].slice(0, 2));
    return out;
  },
  scale: (p, r, x = 0, y = 0) => p.map((q) => [q[0] * r + x, q[1] * r + y, q[2]]),
  /** A strip along a line, for tails and legs. wide: at a place from 0 to 1 */
  strip(line, wide) {
    const one = [], other = [], l = line.length - 1;
    line.forEach((p, i) => {
      const a = line[Math.max(0, i - 1)], b = line[Math.min(l, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], f = Math.hypot(dx, dy) || 1, w = wide(i / l);
      one.push([p[0] - dy / f * w, p[1] + dx / f * w]); other.unshift([p[0] + dy / f * w, p[1] - dx / f * w]);
    });
    const e = line[l], a = line[l - 1], t = Math.atan2(e[1] - a[1], e[0] - a[0]), r = wide(1), cap = [1, 2, 3, 4].map((k) => { const q = t + Math.PI / 2 - k * Math.PI / 5; return [e[0] + Math.cos(q) * r, e[1] + Math.sin(q) * r]; });
    return one.concat(cap, other);
  },
  /** One piece of colored paper: its shadow, the paper, what is printed on it, dots on its dark side, and the white of the cut. */
  piece(c, points, color, s, T, chance, o = {}) {
    const p = T.torn(points, o.rough || 0.7, chance), xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), lift = o.lift === undefined ? 1 : o.lift;
    if (lift) { c.save(); c.translate(2.2 * lift, 3 * lift); T.shape(c, p); c.fillStyle = s.night ? 'rgba(0,0,0,.45)' : 'rgba(62,34,10,.34)'; c.fill(); c.restore(); }
    T.shape(c, p); c.fillStyle = color; c.fill();
    c.save(); c.clip();
    if (o.marks) o.marks(c);
    if (o.shade !== 0 && T.look.dots !== false) {
      const gap = (o.gap || 4.4) * ({ fine: 0.72, coarse: 1.6 }[T.look.dots] || 1), high = y1 - y0;
      c.save(); c.translate(x0, 0); T.print(c, x1 - x0, y0 + high * 0.45, y1 + 2, gap, o.ink || 'rgba(50,22,6,.3)', (y) => Math.max(0, (y - y0) / high - 0.5) * 1.25 * (o.shade || 1)); c.restore();
    }
    c.fillStyle = 'rgba(255,255,255,.16)';
    for (let i = 0, n = Math.min(900, (x1 - x0) * (y1 - y0) / 260); i < n; i++) c.fillRect(x0 + chance() * (x1 - x0), y0 + chance() * (y1 - y0), 0.6 + chance(), 0.6 + chance() * 0.8);
    c.restore();
    if (o.rim !== 0) { T.shape(c, p); c.strokeStyle = o.rim || 'rgba(255,250,238,.85)'; c.lineWidth = o.line || 1.2; c.lineJoin = 'round'; c.stroke(); }
  },
  /** A line with a brush. */
  brush(c, points, size, wide, T, chance) { T.ink(c, this.smooth(this.scale(points, size), true), size * wide, chance); },
  three(s, T, w, h, seed, draw) { return [0, 1, 2].map((k) => T.stamp(w, h, s.ratio, (g) => draw(g, T.seeded(seed * 97 + k * 13)))); },
  put(c, art, x, y, s, turn = 0, size = 1, flip = 1) {
    c.save(); c.translate(x, y); if (turn) c.rotate(turn); c.scale(size * flip / s.ratio, size / s.ratio); c.drawImage(art, -art.width / 2, -art.height / 2); c.restore();
  },

  // ---- cats
  HEAD: [[-0.97, 0.12], [-1, -0.28], [-0.95, -0.58], [-0.84, -1.3, 1], [-0.36, -0.86], [0, -0.9], [0.36, -0.86], [0.84, -1.3, 1], [0.95, -0.58], [1, -0.28], [0.97, 0.12], [0.76, 0.55], [0.36, 0.78], [0, 0.82], [-0.36, 0.78], [-0.76, 0.55]],
  /** The head without its face, which is drawn live. lean: how far it turned to a side, from -1 to 1 */
  head(c, r, coat, s, T, chance, lean = 0) {
    const k = COATS[coat], ears = this.HEAD.map((p) => (p[1] < -1.2 ? [p[0] + lean * 0.17, p[1] + (p[0] * lean > 0 ? 0.1 : 0) * Math.abs(lean), p[2]] : p)), striped = !k.plain;
    this.piece(c, this.smooth(this.scale(ears, r)), k.fur, s, T, chance, {
      rim: k.rim, shade: 0.7, lift: Math.min(2.2, r / 40), ink: striped ? 'rgba(70,25,5,.28)' : 'rgba(0,0,0,.5)', gap: Math.max(3, r / 11),
      marks: (g) => {
        { g.fillStyle = striped ? k.nose : '#4b3a40'; [-1, 1].forEach((d) => { T.shape(g, [[(d * 0.79 + lean * 0.15) * r, -1.1 * r], [d * 0.86 * r, -0.62 * r], [d * 0.47 * r, -0.84 * r]]); g.globalAlpha = 0.75; g.fill(); g.globalAlpha = 1; }); }
        if (striped) {
          g.fillStyle = k.dark;
          [[-0.26, -0.95, -0.2, -0.5], [0, -0.98, 0, -0.44], [0.26, -0.95, 0.2, -0.5]].forEach((m) => T.ink(g, this.smooth([[(m[0] + lean * 0.05) * r, m[1] * r], [((m[0] + m[2]) / 2 + lean * 0.09) * r, (m[1] + m[3]) / 2 * r], [(m[2] + lean * 0.12) * r, m[3] * r]], true), r * 0.13, chance));
          [-1, 1].forEach((d) => [[-0.02, 0.62], [0.24, 0.6]].forEach(([y, x]) => T.ink(g, this.smooth([[d * 1.05 * r, (y - 0.06) * r], [d * 0.85 * r, y * r], [d * x * r, (y + 0.05) * r]], true), r * 0.1, chance)));
        }
        if (coat !== 'black') { // the muzzle
          g.fillStyle = k.pale; T.shape(g, this.smooth(this.scale(k.bib ? [[0, -0.6], [0.12, -0.1], [0.55, 0.2], [0.5, 0.7], [0, 1], [-0.5, 0.7], [-0.55, 0.2], [-0.12, -0.1]] : [[0, 0.02], [0.3, 0.1], [0.52, 0.36], [0.4, 0.72], [0, 0.95], [-0.4, 0.72], [-0.52, 0.36], [-0.3, 0.1]], r, lean * 0.15 * r))); g.fill();
        }
      }
    });
  },
  /** Eyes, nose, mouth and whiskers. mood: open, half or shut. look: where it looks, -1 to 1 each way. wide: something caught its eye.
   *  side: how far the head turned, as in head */
  face(c, r, coat, mood, look, T, seed, o = {}) {
    const k = COATS[coat], chance = T.seeded(seed), line = coat === 'black' ? '#8d7f83' : '#2b1a12', side = o.side || 0;
    c.save(); c.translate(side * 0.15 * r, 0); // the eye on that side gets narrower, and the whiskers shorter
    [-1, 1].forEach((d) => {
      const x = d * (0.44 - 0.05 * Math.max(0, side * d)) * r, y = -0.1 * r, w = (0.24 - 0.05 * Math.max(0, side * d)) * r, h = (mood === 'half' ? 0.11 : 0.22) * r;
      if (mood === 'shut') { c.fillStyle = k.plain ? k.eye : line; T.ink(c, this.smooth([[x - w, y - h * 0.1], [x, y + h * 0.55], [x + w, y - h * 0.1]], true), r * 0.085, chance); return; }
      const shape = this.smooth([[x - w, y, 1], [x - w * 0.2, y - h * (mood === 'half' ? 0.5 : 1)], [x + w, y - (mood === 'half' ? h * 0.2 : 0), 1], [x, y + h]]);
      T.shape(c, shape); c.fillStyle = k.eye; c.fill();
      c.save(); c.clip(); c.fillStyle = '#120d0d'; c.beginPath(); c.ellipse(x + look[0] * w * 0.5, y + look[1] * h * 0.4, w * (o.wide ? 0.72 : mood === 'open' ? 0.48 : 0.3), h * 1.05, 0, 0, T.TAU); c.fill();
      c.fillStyle = '#fff'; T.dot(c, x + look[0] * w * 0.5 - w * 0.16, y - h * 0.38, r * 0.045); c.restore();
      T.shape(c, shape); c.strokeStyle = k.plain ? '#0b090a' : line; c.lineWidth = Math.max(1, r * 0.05); c.stroke();
    });
    c.fillStyle = k.nose; T.shape(c, [[-0.1 * r, 0.2 * r], [0.1 * r, 0.2 * r], [0, 0.32 * r]]); c.fill();
    c.fillStyle = line;
    if (o.yawn) {
      c.fillStyle = '#5b1f22'; T.shape(c, this.smooth(this.scale([[-0.22, 0.38], [0, 0.34], [0.22, 0.38], [0.2, 0.7], [0, 0.82], [-0.2, 0.7]], r))); c.fill();
      c.fillStyle = '#E58E86'; c.beginPath(); c.ellipse(0, 0.68 * r, 0.12 * r, 0.09 * r, 0, 0, T.TAU); c.fill();
      c.fillStyle = '#fff'; [-1, 1].forEach((d) => { T.shape(c, [[d * 0.17 * r, 0.38 * r], [d * 0.08 * r, 0.37 * r], [d * 0.12 * r, 0.5 * r]]); c.fill(); });
    } else [-1, 1].forEach((d) => this.brush(c, [[0, 0.32], [d * 0.04, 0.44], [d * 0.2, 0.47]], r, 0.055, T, chance));
    c.fillStyle = k.plain ? '#d8cdc4' : '#5a4030';
    [-1, 1].forEach((d) => [-0.16, 0, 0.16].forEach((a) => T.ink(c, [[d * 0.62 * r, (0.3 + a * 0.7) * r], [d * r, (0.28 + a * 1.5) * r], [d * (1.34 - 0.2 * side * d) * r, (0.24 + a * 2.3) * r]], r * 0.04, chance)));
    c.restore();
  },
  tail(c, line, wide, coat, s, T, chance) {
    const k = COATS[coat], l = this.smooth(line, true), n = l.length, half = wide(0.5);
    this.piece(c, this.strip(l, wide), k.fur, s, T, chance, { rim: k.rim, shade: 0, lift: 0.7, marks: (g) => {
      if (k.plain && !k.bib) return;
      g.strokeStyle = k.bib ? k.pale : k.dark; g.lineWidth = half * 0.75;
      for (let i = 5; i < n - 1; i += Math.max(4, Math.round(n / 7))) { // rings, or only a white tip
        if (k.bib && i < n * 0.75) continue;
        const a = l[i - 1], b = l[i], f = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = (b[1] - a[1]) / f * half * 1.5, y = (b[0] - a[0]) / f * half * 1.5;
        g.beginPath(); g.moveTo(b[0] - x, b[1] + y); g.lineTo(b[0] + x, b[1] - y); g.stroke();
      }
    } });
  },
  stripes(g, k, list, r, T, chance) { g.fillStyle = k.dark; list.forEach((m) => this.brush(g, m, r, 0.11, T, chance)); },

  // ---- a cat that walks, seen from its side, looking ahead to the right. Its head is drawn live, see march
  walker(r, coat, seed, s, T) {
    const k = COATS[coat], striped = !k.plain, legs = (g, back, q, chance) => {
      (back ? [[-0.68, 0.5], [0.86, 0]] : [[-0.9, 0], [0.64, 0.5]]).forEach(([x, off]) => {
        const a = (q + off) * T.TAU, swing = Math.sin(a) * 0.34, lift = Math.max(0, Math.cos(a)) * 0.16, hind = x < 0;
        const line = this.smooth(this.scale([[x, -0.72], [x + swing * 0.45 + (hind ? -0.1 : 0.05), -0.38 - lift * 0.4], [x + swing, -0.1 - lift], [x + swing + 0.07, -0.06 - lift]], r), true);
        this.piece(g, this.strip(line, (t) => r * (0.17 - 0.06 * t)), back ? T.blend(k.fur, k.dark, 0.45) : k.fur, s, T, chance, { rim: k.rim, shade: 0, lift: 0.4, marks: (m) => { if (k.bib || coat === 'ginger') { m.fillStyle = k.pale; m.fillRect((x + swing - 0.4) * r, (-0.17 - lift) * r, r, r); } } });
      });
    };
    return Array.from({ length: 8 }, (_, i) => T.stamp(r * 4.2, r * 4, s.ratio, (g) => {
      const chance = T.seeded(seed + i % 3 * 7), q = i / 8, bob = Math.sin(q * 2 * T.TAU) * 0.035;
      g.translate(-r * 0.1, r * 1.5);
      legs(g, true, q, chance);
      const sway = Math.sin(q * T.TAU) * 0.13;
      this.tail(g, this.scale([[-1, -0.92 + bob], [-1.32, -1.12], [-1.42 + sway * 0.4, -1.62], [-1.3 + sway, -2.02], [-1.06 + sway * 1.6, -2.2]], r), (t) => r * (0.125 - 0.035 * t), coat, s, T, chance, k.bib);
      this.piece(g, this.smooth(this.scale([[-1.08, -0.86], [-0.86, -1.08], [-0.3, -1.06], [0.3, -1.0], [0.78, -1.14], [1.06, -1.0], [1.1, -0.72], [0.84, -0.5], [0.3, -0.42], [-0.3, -0.44], [-0.7, -0.46], [-1.06, -0.58]].map((p) => [p[0], p[1] + bob]), r)), k.fur, s, T, chance, { rim: k.rim, lift: 0.8, gap: Math.max(2.6, r / 9), ink: striped ? undefined : 'rgba(0,0,0,.5)', marks: (m) => {
        if (striped) this.stripes(m, k, [-0.75, -0.42, -0.08, 0.26, 0.58].map((x) => [[x, -1.2], [x + 0.06, -0.95], [x - 0.03, -0.72]]), r, T, chance);
        if (k.bib) { m.fillStyle = k.pale; T.shape(m, this.smooth(this.scale([[0.7, -0.42], [0.84, -0.8], [1.2, -0.95], [1.3, -0.5]], r))); m.fill(); }
      } });
      legs(g, false, q, chance);
    }));
  },

  /** A cat that sits, from its side, turned to the right, without its head and the leg it pushes with. */
  sitter(r, coat, seed, s, T) {
    const k = COATS[coat], striped = !k.plain;
    return this.three(s, T, r * 5, r * 5, seed, (g, chance) => {
      g.translate(0, r * 1.6);
      this.piece(g, this.smooth(this.scale([[0.5, 0], [0.56, -0.5], [0.62, -1.0], [0.52, -1.5], [0.2, -1.72], [-0.2, -1.6], [-0.56, -1.2], [-0.86, -0.62], [-0.9, -0.2], [-0.74, 0, 1]], r)), k.fur, s, T, chance, { rim: k.rim, ink: striped ? undefined : 'rgba(0,0,0,.55)', marks: (m) => {
        if (striped) this.stripes(m, k, [[[-0.5, -1.35], [-0.3, -1.15], [-0.16, -1.1]], [[-0.72, -1.0], [-0.45, -0.86], [-0.26, -0.84]], [[-0.9, -0.66], [-0.6, -0.56], [-0.4, -0.58]]], r, T, chance);
        if (k.bib) { m.fillStyle = k.pale; T.shape(m, this.smooth(this.scale([[0.28, -1.5], [0.7, -1.5], [0.74, -0.7], [0.5, -0.6], [0.34, -1]], r))); m.fill(); }
      } });
      g.fillStyle = k.rim || k.dark; g.globalAlpha = 0.75;
      T.ink(g, this.smooth(this.scale([[-0.1, -0.04], [0.06, -0.4], [-0.16, -0.74], [-0.52, -0.72]], r), true), r * 0.04, chance); // the haunch
      g.globalAlpha = 1;
    });
  },
  /** The sleeping cat people make of three letters, drawn with a brush. */
  letters(size, s, T, color) {
    return [0, 1, 2, 3].map((k) => T.stamp(size * 3.4, size * 1.7, s.ratio, (g) => {
      const chance = T.seeded(900 + k % 3), up = [0, 0.05, 0.09, 0.05][k], put = (p, w = 0.13) => { T.ink(g, this.smooth(this.scale(p, size), true), size * w, chance); };
      g.translate(-size * 0.02, size * 0.5); g.fillStyle = color;
      put([[-1.06, -0.42], [-1.28, -0.5], [-1.44, -0.32], [-1.36, -0.08], [-1.1, 0], [-0.62, 0]]);
      put([[-0.5, -0.02], [-0.56, -0.36 - up], [-0.36, -0.72 - up], [0, -0.84 - up], [0.34, -0.68 - up], [0.46, -0.3], [0.4, 0]]);
      put([[0.4, 0], [0.16, 0.02], [0.06, -0.2], [0.2, -0.36]], 0.11);
      put([[0.66, -0.62], [0.62, -0.28], [0.74, -0.04], [1.0, 0.02], [1.26, -0.04], [1.38, -0.28], [1.34, -0.62]]);
      put([[0.66, -0.64], [0.82, -0.44], [1.0, -0.4], [1.18, -0.44], [1.34, -0.64]], 0.11);
    }));
  },

  /** One that lies on a shelf with a paw and its tail over the edge. */
  loaf(g, r, coat, s, T, chance) {
    const k = COATS[coat];
    this.piece(g, this.smooth(this.scale([[-1.5, 0], [-1.62, -0.42], [-1.3, -0.92], [-0.6, -1.12], [0.3, -1.0], [1.0, -0.7], [1.3, -0.3], [1.3, 0], [0, 0.04]], r)), k.fur, s, T, chance, { marks: (m) => this.stripes(m, k, [[[-1.15, -1.2], [-1.05, -0.86], [-1.12, -0.6]], [[-0.7, -1.3], [-0.62, -0.9], [-0.7, -0.62]], [[-0.25, -1.3], [-0.18, -0.9], [-0.24, -0.64]]], r, T, chance) });
    this.piece(g, this.strip(this.smooth(this.scale([[0.1, -0.24], [0.16, 0.2], [0.14, 0.62], [0.2, 0.74]], r), true), (t) => r * (0.19 - 0.04 * t)), k.fur, s, T, chance, { shade: 0, lift: 0.6, marks: (m) => { m.fillStyle = k.pale; m.fillRect(-r, 0.56 * r, 3 * r, r); } });
  },
  /** The paper cat and its outline, which is also the hole it came out of. */
  SCRUFF: [[-0.5, 0, 1], [-0.58, -0.22, 1], [-0.5, -0.3, 1], [-0.62, -0.5, 1], [-0.48, -0.62, 1], [-0.56, -0.8, 1], [-0.4, -0.92, 1], [-0.66, -0.98, 1], [-0.6, -1.12, 1], [-0.84, -1.2, 1], [-0.68, -1.34, 1], [-0.84, -1.48, 1], [-0.68, -1.6, 1], [-0.66, -2.22, 1], [-0.26, -1.84, 1], [-0.12, -1.92, 1], [0, -1.84, 1], [0.12, -1.94, 1], [0.26, -1.84, 1], [0.7, -2.18, 1], [0.68, -1.6, 1], [0.84, -1.46, 1], [0.68, -1.34, 1], [0.84, -1.18, 1], [0.6, -1.12, 1], [0.64, -0.96, 1], [0.42, -0.92, 1], [0.56, -0.78, 1], [0.5, -0.6, 1], [0.66, -0.42, 1], [1.0, -0.52, 1], [0.94, -0.72, 1], [1.16, -0.78, 1], [1.02, -1.0, 1], [1.26, -1.06, 1], [1.12, -1.3, 1], [1.38, -1.38, 1], [1.5, -1.86, 1], [1.62, -1.4, 1], [1.78, -1.28, 1], [1.62, -1.08, 1], [1.76, -0.9, 1], [1.54, -0.76, 1], [1.6, -0.52, 1], [1.34, -0.42, 1], [1.3, -0.16, 1], [0.92, -0.14, 1], [0.6, 0, 1]],
  scruff(r, s, T, paper, ink) {
    return this.three(s, T, r * 4.6, r * 3, 61, (g, chance) => {
      g.translate(-r * 0.45, r * 1.18);
      const p = this.scale(this.SCRUFF, r);
      this.piece(g, p, paper, s, T, chance, { rough: 1, lift: Math.min(2, r / 30), rim: 0, shade: 0.5, ink: 'rgba(70,50,30,.3)' });
      g.fillStyle = ink;
      for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; T.ink(g, [a, [(a[0] + b[0]) / 2 + chance() - 0.5, (a[1] + b[1]) / 2 + chance() - 0.5], b], r * 0.05, chance); }
      [[[-0.14, 0], [-0.12, -0.34]], [[0.16, 0], [0.14, -0.34]], [[-0.3, -0.72], [-0.1, -0.64]], [[0.3, -0.72], [0.1, -0.64]], [[-0.1, -1.84], [-0.08, -1.66]], [[0.1, -1.84], [0.08, -1.66]], [[1.14, -0.5], [1.3, -0.62]], [[1.2, -0.86], [1.4, -0.94]], [[1.3, -1.18], [1.5, -1.24]]].forEach(([a, b]) => T.ink(g, this.scale([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], b], r), r * 0.05, chance));
    });
  },

  /** The small one that has seen the dot: down on the ground, then through the air. */
  hunter(r, coat, seed, s, T, tag) {
    const k = COATS[coat], striped = !k.plain, o = { rim: k.rim, shade: 0, lift: 0.4 };
    const head = (g, x, y, turn, chance, i) => { g.save(); g.translate(x * r, y * r); g.rotate(turn); this.head(g, r * 0.47, coat, s, T, chance); this.face(g, r * 0.47, coat, 'open', [0.7, 0.3], T, seed + i, { wide: 1 }); if (tag) T.coin(g, 0, 0.52 * r, r * 0.15, '#F26822', '#fff'); g.restore(); };
    const leg = (g, line, chance, wide = 0.15) => this.piece(g, this.strip(this.smooth(this.scale(line, r), true), (t) => r * (wide - 0.04 * t)), k.fur, s, T, chance, o);
    const body = (g, p, marks, chance) => this.piece(g, this.smooth(this.scale(p, r)), k.fur, s, T, chance, { rim: k.rim, lift: 0.8, gap: Math.max(2.6, r / 9), ink: striped ? undefined : 'rgba(0,0,0,.5)', marks: (m) => { if (striped) this.stripes(m, k, marks, r, T, chance); } });
    return {
      crouch: [0, 1, 2].map((i) => T.stamp(r * 4.4, r * 4, s.ratio, (g) => { // its back wiggles before it jumps
        const chance = T.seeded(seed + 50 + i), w = [-0.06, 0.07, 0][i];
        g.translate(0, r * 1.5);
        this.tail(g, this.scale([[-1, -0.6], [-1.4, -0.5], [-1.72, -0.7 + w * 2], [-1.9, -1.02 + w * 4]], r), (t) => r * (0.12 - 0.03 * t), coat, s, T, chance);
        leg(g, [[0.7, -0.3], [1, -0.1], [1.32, -0.07]], chance);
        body(g, [[-1.1, -0.1], [-1.16, -0.62 + w], [-0.8, -1 + w], [-0.3, -0.84 + w], [0.3, -0.6], [0.9, -0.62], [1.1, -0.36], [0.9, -0.05], [0, 0], [-0.8, 0]], [-0.8, -0.45, -0.1, 0.25].map((x) => [[x, -1.2], [x + 0.05, -0.72], [x - 0.02, -0.4]]), chance);
        leg(g, [[-0.9, -0.3], [-0.6, -0.1], [-0.3, -0.06]], chance);
        head(g, 1.16, -0.56, 0.08, chance, i);
      })),
      leap: [0, 1].map((i) => T.stamp(r * 5, r * 4, s.ratio, (g) => {
        const chance = T.seeded(seed + 60 + i);
        g.translate(-r * 0.1, r * 1.3); g.rotate(-0.12);
        this.tail(g, this.scale([[-1.05, -0.8], [-1.5, -0.86], [-1.9, -0.7], [-2.2, -0.82]], r), (t) => r * (0.12 - 0.03 * t), coat, s, T, chance);
        leg(g, [[-0.9, -0.66], [-1.3, -0.46], [-1.66, -0.3]], chance); leg(g, [[0.7, -0.72], [1.2, -0.66], [1.72, -0.72]], chance);
        body(g, [[-1.12, -0.7], [-0.9, -1], [0, -1.02], [0.8, -1.12], [1.1, -0.9], [0.9, -0.62], [0, -0.52], [-0.9, -0.5]], [-0.7, -0.35, 0, 0.35].map((x) => [[x, -1.2], [x + 0.05, -0.95], [x - 0.02, -0.7]]), chance);
        leg(g, [[-0.8, -0.6], [-1.16, -0.34], [-1.5, -0.14]], chance); leg(g, [[0.8, -0.72], [1.3, -0.84], [1.8, -0.96]], chance);
        head(g, 1.14, -1.16, 0.1, chance, i);
      }))
    };
  },
  parcel(c, x, y, w, h, color, s, T, chance, o = {}) {
    this.piece(c, [[x, y], [x + w, y + 1], [x + w - 1, y + h], [x + 1, y + h]], color, s, T, chance, { lift: 1.6, gap: 6, shade: 0.8, rim: 'rgba(255,240,215,.45)', marks: (g) => {
      g.fillStyle = 'rgba(70,38,10,.13)';
      for (let i = 0; i < w; i += 7) g.fillRect(x + i, y, 1.2, h);
      if (o.twine) { g.strokeStyle = o.twine; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x + w * 0.3, y); g.lineTo(x + w * 0.3, y + h); g.moveTo(x, y + h * 0.42); g.lineTo(x + w, y + h * 0.42); g.stroke(); }
    } });
  },
  cup(c, x, y, r, turn, s, T) {
    c.save(); c.translate(x, y); c.rotate(turn);
    c.strokeStyle = '#3E7E86'; c.lineWidth = r * 0.24; c.beginPath(); c.ellipse(r * 0.72, -r * 0.8, r * 0.36, r * 0.42, 0, 0, T.TAU); c.stroke();
    this.piece(c, [[-r * 0.72, -r * 1.55], [r * 0.72, -r * 1.55], [r * 0.58, 0], [-r * 0.58, 0]], '#4E98A0', s, T, T.seeded(5), { lift: 0.8, rough: 0.5, gap: 4 });
    c.fillStyle = '#3a2114'; c.beginPath(); c.ellipse(0, -r * 1.5, r * 0.6, r * 0.12, 0, 0, T.TAU); c.fill(); c.restore();
  },

  // ---- where there is room
  /** Every place of the page that is taken, in its own coordinates: words, and things you can't see through. solid: a cat may walk behind it */
  taken(T) {
    const main = document.querySelector('.main') || document.body, all = [], X = window.scrollX, Y = window.scrollY, skip = '.bz,.trollbox,.secondary-header,script,style,noscript,option';
    const note = (r, solid) => { if (r.width > 1 && r.height > 1) all.push({ x: r.left + X, y: r.top + Y, r: r.right + X, b: r.bottom + Y, solid }); };
    main.querySelectorAll('.listings-product,.forum-post,.forum-topic,.forum-category,.button,button,input,select,textarea,img,svg,video,iframe,canvas:not(.bz)').forEach((el) => { if (!el.closest(skip)) note(el.getBoundingClientRect(), el.matches('.listings-product,.button,button')); });
    const words = document.createTreeWalker(main, NodeFilter.SHOW_TEXT), range = document.createRange();
    for (let n = words.nextNode(), i = 0; n && i < 3000; n = words.nextNode()) {
      if (!n.data.trim() || n.parentElement.closest(skip)) continue;
      i++; range.selectNodeContents(n); Array.prototype.forEach.call(range.getClientRects(), (r) => note(r, !!n.parentElement.closest('.listings-product,.button,button')));
    }
    return all;
  },
  free: (all, x, y, w, h, room = 8) => !all.some((a) => a.x < x + w + room && a.r > x - room && a.y < y + h + room && a.b > y - room),
  /** The best place of a size. good: how well a place would do, the higher the better */
  spot(all, w, h, [x0, x1, y0, y1], good) {
    let best = null;
    for (let y = y0; y + h <= y1; y += 9) for (let x = x1 - w; x >= x0; x -= 15) {
      const much = good(x, y);
      if ((!best || much > best[2]) && this.free(all, x, y, w, h)) best = [x, y, much];
    }
    return best;
  },
  /** A place as wide as the window without a word in it, for those who march. */
  band(all, T, want) {
    const low = Math.min(T.h * 1.6, document.documentElement.scrollHeight), rows = all.filter((a) => a.b > T.top && a.y < low && !(a.solid && a.r - a.x < T.w * 0.12)).sort((a, b) => a.y - b.y), found = [];
    let at = T.top;
    rows.concat({ y: low, b: low }).forEach((a) => { if (a.y - at > 30) found.push([at, a.y]); at = Math.max(at, a.b); });
    const good = ([a, b]) => Math.min(b - a, T.phone ? 52 : 100) / (T.phone ? 52 : 100) - Math.abs(b / T.h - want) * 0.7;
    return found.sort((a, b) => good(b) - good(a))[0];
  },
  /** A small canvas that lies on the page, behind its words, and scrolls along. draw gets it with 0, 0 in its corner. */
  pad(x, y, w, h, s, T, draw, ratio = s.ratio) {
    const el = T.layer('position:absolute;left:0;top:0', 'bz-back'), g = el.getContext('2d');
    T.front.before(el); // behind those who stand beside the page
    el.width = w * ratio; el.height = h * ratio; el.style.width = w + 'px'; el.style.height = h + 'px'; el.style.opacity = T.front.style.opacity;
    const r = el.getBoundingClientRect();
    el.style.left = x - r.left - window.scrollX + 'px'; el.style.top = y - r.top - window.scrollY + 'px';
    const pad = { el, g, x, y, w, h, draw, ratio, holes: s.all.filter((a) => a.x < x + w && a.r > x && a.y < y + h && a.b > y) };
    s.pads.push(pad);
    return pad;
  },
  /** Draws a pad that is on the screen. Nothing of it may lie behind a word or a card. */
  show(pad, t, s, T) {
    const g = pad.g, y = pad.y - (pad.stays ? 0 : window.scrollY);
    if (T.look.move !== false && (y > T.h || y + pad.h < 0)) return; // without movement it is drawn only once
    g.setTransform(pad.ratio, 0, 0, pad.ratio, 0, 0); g.clearRect(0, 0, pad.w, pad.h);
    g.save(); pad.draw(g, t, s, T); g.restore();
    pad.holes.forEach((a) => g.clearRect(a.x - pad.x - (a.solid ? 0 : 4), a.y - pad.y - (a.solid ? 0 : 3), a.r - a.x + (a.solid ? 0 : 8), a.b - a.y + (a.solid ? 0 : 6)));
  },
  /** Gives everyone on the page a place. Again when the page changes. */
  settle(s, T) {
    s.pads.forEach((p) => p.el.remove()); s.pads = []; s.giant = null;
    if (T.look.box === false || document.documentElement.classList.contains('bz-chat')) return;
    const all = s.all = this.taken(T), busy = all.slice(), { look, phone, w, h } = T, crowd = look.crowd, x0 = s.wide ? s.edge + 12 : 4, x1 = s.wide ? w - s.edge - 12 : w - 4, lowest = Math.min(h * 1.5, document.documentElement.scrollHeight - 4);
    // marching along a strip of tape
    const band = s.band = this.band(all, T, phone ? 0.58 : 0.84), many = { off: 0, few: 1, many: 6 }[look.march === false ? 'off' : look.march] ?? 3;
    if (band) {
      const room = band[1] - band[0], r = s.small = Math.max(9, Math.min((room - 14) / 2.3, phone ? 17 : 33)), high = Math.min(room - 2, r * 2.3 + 12), top = s.ledge = Math.min(band[1] - high - 1, band[0] + Math.max(1, (room - high) * 0.8));
      s.ledge = top + high - 8;
      const chance = T.seeded(77), line = T.torn([[-20, high - 8], [w * 0.3, high - 9], [w * 0.7, high - 7], [w + 20, high - 8], [w + 20, high - 3.5], [-20, high - 3.5]], 1.2, chance);
      const coats = ['ginger', 'tuxedo', 'gray', 'black', 'cream', 'ginger'].slice(0, many);
      if (!s.walk || s.walk.r !== r) s.walk = Object.assign(coats.map((coat, i) => ({ tag: !i, coat: this.coat(coat, i, T), seed: 20 + i * 9, x: (phone ? 0.52 : 0.41) * w - i * r * 4.5, does: 'walk', since: 0, rest: 0, flip: 1 })), { r });
      s.walk.forEach((one) => { one.art = one.art || this.walker(r, one.coat, one.seed, s, T); });
      const pad = this.pad(0, top, w, high, s, T, (g, t) => {
        this.march(g, t, s, T, pad, high - 9);
        T.cut(g, line, s.night ? '#7A5D3E' : '#DDB87A', s.night ? 'rgba(255,240,215,.25)' : 'rgba(255,250,238,.8)', 0.5, 1.6, 'rgba(60,30,5,.3)');
      });
    }
    if (s.band) busy.push({ x: 0, r: w, y: s.ledge - s.small * 2.3, b: s.ledge + 6 });
    // the paper cat next to its hole
    for (const r of phone ? [25, 21, 18, 15] : [64 * s.z, 52, 42, 32, 24]) {
      const wide = r * 5.95, high = r * 2.5, [near, side] = phone ? [0.24, 1] : [0.6, 0.95], place = this.spot(busy, wide, high, [x0, x1, T.top + 4, lowest], (x, y) => -Math.abs(y + high / 2 - near * h) / h - Math.abs(x + wide - side * x1) / w);
      if (!place) continue;
      this.paper(place, r, wide, high, s, T);
      busy.push({ x: place[0], y: place[1], r: place[0] + wide, b: place[1] + high });
      break;
    }
    // asleep on a card
    if (crowd !== 'few') for (const size of phone ? [16, 13, 11] : [30 * s.z, 25 * s.z, 20 * s.z]) {
      const wide = size * 3.9, high = size * 1.9, beds = [];
      document.querySelectorAll('.main .listings-product').forEach((el) => {
        const r = el.getBoundingClientRect(), y = r.top + window.scrollY;
        if (y > lowest || r.width < wide * 1.1) return;
        for (let x = r.right - wide - 6; x > r.left; x -= 12) if (this.free(busy, x, y - high - 1, wide, high, 0)) { beds.push([x, y - high, Math.abs(x + wide / 2 - w * (phone ? 0.85 : 0.56)) + y * 0.5]); break; }
      });
      if (!beds.length) continue;
      if (!s.letters || s.letters.size !== size) s.letters = Object.assign(this.letters(size, s, T, s.ink), { size });
      beds.sort((a, b) => a[2] - b[2]).slice(0, crowd === 'many' ? 3 : 1).forEach(([x, y], i) => {
        this.pad(x, y - 2, wide, high + 2, s, T, (g, t) => this.asleep(g, t + i * 1.7, size, high, s, T));
        busy.push({ x, y, r: x + wide, b: y + high });
      });
      break;
    }
    // one that looks in from the side, where there is no margin to stand in
    if (!s.wide && crowd !== 'few') for (const r of phone ? [22, 19, 16] : [38, 30, 22]) {
      const wide = r * 1.75, place = this.spot(busy, wide, r * 2.6, [w - wide, w, T.top + 4, lowest], (x, y) => -Math.abs(y + r - h * 0.5));
      if (!place) continue;
      this.pad(w - wide, place[1], wide, r * 2.6, s, T, (g, t) => this.peek(g, r * 1.55, r * 1.5, r, this.coat('gray', 6, T), -0.22, t, 1, s, T, [place[0], place[1] - window.scrollY]));
      break;
    }
    // tails of those who sit on the bar at the top
    if (look.tails !== false) {
      const list = (phone ? [['ginger', 0.47, 15], ['black', 0.56, 18], ['gray', 0.9, 14], ['cream', 0.7, 16]] : [['ginger', 0.571, 45], ['gray', 0.604, 36], ['black', 0.352, 38], ['cream', 0.76, 42], ['tuxedo', 0.22, 34], ['ginger', 0.66, 30]]).slice(0, crowd === 'few' ? 1 : crowd === 'many' ? 6 : 3);
      const bar = document.querySelector('.header'), stays = bar && /fixed|sticky/.test(getComputedStyle(bar).position), y = T.top + (stays ? 0 : this.barAt || 0);
      if (bar) list.forEach(([name, at, long], i) => {
        const x = at * w, wide = long * 1.2 + 14;
        if (!this.free(busy, x - wide / 2, y, wide, long, 2)) return;
        const coat = this.coat(name, i, T), pad = this.pad(x - wide / 2, y - 1, wide, long + 8, s, T, (g, t) => {
          const a = Math.sin(t * (1.1 + i * 0.23) + i * 2), m = wide / 2;
          this.tail(g, [[m, -8], [m + a * 2, long * 0.4], [m + a * long * 0.26, long * 0.82], [m + a * long * 0.26 + (a > 0 ? 1 : -1) * long * 0.16 * Math.abs(a) + 2, long - 3]], (q) => (phone ? 3 : 6) * (1 - 0.25 * q), coat, s, T, T.seeded(140 + i * 3 + T.pick(Math.floor(t * 7), 3)));
        });
        if (stays) { pad.stays = true; pad.el.style.position = 'fixed'; pad.el.style.left = x - wide / 2 + 'px'; pad.el.style.top = T.top - 1 + 'px'; if (look.move !== false) pad.el.style.transition = 'transform .15s, visibility .15s'; }
      });
      this.lift();
    }
  },
  /** A bar that stays takes its tails along while you scroll. Where a word or picture comes to one, the tail goes up behind the bar. */
  lift() {
    const s = this.now, Y = window.scrollY;
    s.pads.forEach((p) => {
      if (!p.stays) return;
      const top = p.y + Y, up = s.all.some((a) => !a.solid && a.x < p.x + p.w + 2 && a.r > p.x - 2 && a.y < top + p.h + 10 && a.b > top);
      p.el.style.transform = up ? 'translateY(-' + (p.h + 2) + 'px)' : ''; p.el.style.visibility = up ? 'hidden' : '';
    });
  },
  /** A coat for one of them, unless you picked one for all. */
  coat: (name, i, T) => ({ orange: 'ginger', black: 'black', gray: 'gray', cream: 'cream', tuxedo: 'tuxedo' }[T.look.coats] || name),

  // ---- what they do
  /** Where something looks from x, y on the screen: at the dot, or nowhere. */
  glance(T, x, y) {
    if (!T.finger || T.look.stare === false) return [0, 0.1];
    const dx = T.finger[0] - x, dy = T.finger[1] - y, far = Math.hypot(dx, dy) || 1, much = Math.min(1, far / 130);
    return [dx / far * much, dy / far * much];
  },
  /** Whether the dot moved just now. */
  lively: (s, t) => s.moved !== undefined && t - s.moved < 1.6,
  /** Whether there is a dot to turn to. A mouse that rested for 12 seconds is no longer interesting. */
  sees(s, t, T) {
    return !!T.finger && !this.away && !this.quiet && T.look.stare !== false && T.look.move !== false && !s.nap && s.moved !== undefined && t - s.moved < (T.finger[2] === Infinity ? 12 : 1.6);
  },
  /** How far a head turned, from -1 to 1 each way. It gets there in a few drawings, and back when the dot is gone. */
  neck(s, id, look, t) {
    const step = Math.floor(t * 7), all = s.necks || (s.necks = {}), n = all[id] || (all[id] = { x: 0, y: 0, step });
    for (; n.step < step; n.step = step - n.step > 6 ? step - 6 : n.step + 1) { n.x += (look[0] - n.x) * 0.42; n.y += (look[1] - n.y) * 0.42; }
    if (Math.abs(n.x) < 0.04 && !look[0]) n.x = 0;
    return n;
  },
  /** A head with its face, which turns and tilts to the dot. It hangs on its chin, so it stays on its neck. at: where its 0, 0 is on the screen */
  peek(c, x, y, r, coat, turn, t, own, s, T, at, o = {}) {
    const step = Math.floor(t * 7), near = o.scale || 1, X = at[0] + x * near * (o.flip || 1), Y = at[1] + y * near, sees = this.sees(s, t, T) && !o.look, look = o.look || (o.rest && !sees ? o.rest : this.glance(T, X, Y));
    if (o.flip === -1 && !o.look && look !== o.rest) look[0] = -look[0];
    const close = sees && this.lively(s, t) && Math.hypot(T.finger[0] - X, T.finger[1] - Y) < 330 * (o.rest ? 0.5 : 1);
    const n = this.neck(s, own, sees ? look : [0, 0], t), lean = Math.round(n.x * 2) / 2, key = [coat, Math.round(r), lean].join(), tilt = Math.max(-0.36, Math.min(0.36, turn + n.x * 0.24)) - turn;
    const art = s.heads[key] || (s.heads[key] = this.three(s, T, r * 3.6, r * 3, coat.length * 7 + r, (g, chance) => this.head(g, r, coat, s, T, chance, lean)));
    c.save(); c.translate(x + n.x * r * 0.06, y + n.y * r * 0.06); c.rotate(turn); c.translate(0, r * 0.7); c.rotate(tilt); c.translate(0, -r * 0.7);
    this.put(c, art[T.pick(step, 3, own)], 0, 0, s);
    this.face(c, r, coat, o.mood || (s.nap || (step + own * 11) % 31 < 1 ? 'shut' : 'open'), look, T, 600 + own * 10 + T.pick(step, 3), { wide: close, yawn: o.yawn, side: lean });
    if (o.tag) { T.coin(c, -0.04 * r, 1.1 * r, r * 0.34, '#F26822', '#fff'); c.strokeStyle = '#fff'; c.lineWidth = 1; c.beginPath(); c.arc(-0.04 * r, 1.1 * r, r * 0.34, 0, 7); c.stroke(); } // a Monero coin for a tag
    c.restore();
  },
  /** Those on the tape. Where the dot holds still, the nearest one ducks for it, and jumps if it stays there. floor: where they walk */
  march(g, t, s, T, pad, floor) {
    const step = Math.floor(t * 7), list = s.walk, r = list.r, still = T.look.move === false, hot = this.lively(s, t) && T.look.stare !== false && !s.nap && !still, X = hot ? T.finger[0] + window.scrollX : 0, Y = hot ? T.finger[1] + window.scrollY - pad.y : 0;
    if (s.nap) { // they lie where they were
      list.forEach((one) => { one.bed = one.bed || this.three(s, T, r * 4.6, r * 4, one.seed, (c, chance) => { this.loaf(c, r * 0.72, one.coat, s, T, chance); c.translate(r * 0.62, -r * 0.34); this.head(c, r * 0.42, one.coat, s, T, chance); this.face(c, r * 0.42, one.coat, 'shut', [0, 0], T, one.seed); }); this.put(g, one.bed[T.pick(Math.floor(step / 3), 3)], one.x, floor, s); });
      return;
    }
    const steps = s.marched === undefined || still ? 0 : Math.min(3, Math.max(0, step - s.marched));
    s.marched = step;
    if (hot && t - s.moved > 0.3 && Y > -r * 3 && Y < floor + r * 3 && !list.some((one) => one.does !== 'walk')) {
      const one = list.filter((o) => o.rest < step).sort((a, b) => Math.abs(a.x - X) - Math.abs(b.x - X))[0];
      if (one && Math.abs(one.x - X) < r * 9 && Math.abs(one.x - X) > r) { one.does = 'crouch'; one.since = one.waits = step; one.flip = X > one.x ? 1 : -1; one.art2 = one.art2 || this.hunter(r, one.coat, one.seed, s, T, one.tag); }
    }
    for (let i = 0; i < steps; i++) list.forEach((one, k) => {
      const ago = step - one.since;
      if (one.does === 'walk') { if (!(k && list[k - 1].x - one.x < r * 3.4)) one.x += r * 0.147; } // it waits for the one ahead
      else if (one.does === 'crouch') {
        if (hot) one.flip = X > one.x ? 1 : -1;
        if (hot && t - s.moved < 0.3) one.since = step; // the dot went on, so it waits
        if (!hot || step - one.waits > 24) { one.does = 'walk'; one.flip = 1; one.rest = step + 20; }
        else if (ago >= 4) { one.does = 'leap'; one.since = step; one.by = Math.max(r, Math.min(r * 5, Math.abs(X - one.x))) * one.flip / 5; one.rest = step + 30; }
      } else if (one.does === 'leap') { if (ago < 6) one.x += one.by; else { one.does = 'sit'; one.since = step; } }
      else if (ago > 8) { one.does = 'walk'; one.flip = 1; one.rest = step + 42; }
    });
    if (list.length && Math.min(...list.map((o) => o.x)) > T.w + r * 3) list.forEach((one, i) => { one.x = -r * 3 - i * r * 4.5; }); // round again
    list.forEach((one, i) => {
      if (one.x < -r * 3 || one.x > T.w + r * 3) return;
      const ago = step - one.since;
      if (one.does === 'crouch') this.put(g, one.art2.crouch[step % 3], one.x, floor - r * 1.5, s, 0, 1, one.flip);
      else if (one.does === 'leap') this.put(g, one.art2.leap[step % 2], one.x, floor - r * 1.3 - Math.sin(Math.min(1, ago / 6) * Math.PI) * r * 0.5, s, 0, 1, one.flip);
      else {
        const k = one.does === 'sit' ? 1 : (step + i * 3) % 8, bob = Math.sin(k / 4 * T.TAU) * 0.035;
        this.put(g, one.art[k], one.x, floor - r * 1.44, s, 0, 1, one.flip);
        g.save(); g.translate(one.x, 0); g.scale(one.flip, 1);
        this.peek(g, 1.1 * r, floor - (1.28 - bob * 1.4) * r, r * 0.47, one.coat, 0.05 + bob, t, 20 + i, s, T, [one.x - window.scrollX, pad.y - window.scrollY], { rest: [0.5, 0], flip: one.flip, tag: one.tag, mood: one.coat === 'black' ? 'half' : '' });
        g.restore();
      }
    });
  },
  /** The sleeping one made of letters. */
  asleep(g, t, size, high, s, T) {
    const step = Math.floor(t * 7), x = size * 1.55, y = high - size * 0.5;
    this.put(g, s.letters[Math.floor(step / 4) % 4], x, y - size * 0.35, s);
    g.fillStyle = s.ink;
    [0, 8, 16].forEach((o) => { const a = (step + o) % 24 / 24; g.globalAlpha = Math.sin(a * Math.PI) * 0.75; g.font = `700 ${size * (0.42 + a * 0.4)}px Arial,sans-serif`; g.fillText('z', x + size * (1.35 + a * 0.6) + Math.sin(a * 9) * 2, y - size * (0.55 + a * 0.5)); });
  },
  /** The paper cat and its hole, in a pad of their own. Pet it, and it purrs. Keep on, and it bites. */
  paper([X, Y], r, wide, high, s, T) {
    const by = high - r * 0.16, hx = r * 1.78, cx = r * 3.86, art = s.scruff && s.scruff.r === r ? s.scruff : (s.scruff = Object.assign(this.scruff(r, s, T, s.night ? '#F3E8D4' : '#FFFBF0', '#241811'), { r }));
    const hole = T.stamp(r * 4.4, r * 3, s.ratio, (c) => {
      const chance = T.seeded(311);
      c.translate(r * 0.4, r * 1.2); c.rotate(-0.08); c.scale(-0.9, 0.9);
      const edge = T.torn(this.scale(this.SCRUFF, r), 1, chance);
      c.save(); T.shape(c, edge); c.clip(); c.fillStyle = T.blend(s.kraft, '#1a0c02', s.night ? 0.35 : 0.14); c.fillRect(-r * 3, -r * 3, r * 6, r * 6);
      c.fillStyle = 'rgba(60,30,5,.22)'; for (let i = -r * 3; i < r * 3; i += 9) c.fillRect(i, -r * 3, 2.2, r * 6);
      c.strokeStyle = 'rgba(40,18,2,.55)'; c.lineWidth = r * 0.14; c.translate(-r * 0.05, r * 0.06); T.shape(c, edge); c.stroke(); c.restore();
      T.shape(c, edge); c.strokeStyle = s.night ? '#5b5070' : '#FFFDF6'; c.lineWidth = Math.max(1, r / 32); c.stroke();
    });
    const inside = this.scale(this.SCRUFF, r, cx, by);
    const pad = this.pad(X, Y, wide, high, s, T, (g, t) => {
      const step = Math.floor(t * 7), k = T.pick(step, 3), chance = T.seeded(33 + k), at = [X + cx - window.scrollX, Y + by - r * 1.4 - window.scrollY];
      this.put(g, hole, hx - r * 0.24, by - r * 1.2, s);
      // only a dot on the cat itself counts
      const px = T.finger ? T.finger[0] - (X - window.scrollX) : -1, py = T.finger ? T.finger[1] - (Y - window.scrollY) : -1;
      const hit = T.look.petting !== false && !s.nap && s.moved !== undefined && t - s.moved < 0.9 && inside.reduce((odd, a, i) => { const b = inside[(i + 1) % inside.length]; return (a[1] > py) !== (b[1] > py) && px < (b[0] - a[0]) * (py - a[1]) / (b[1] - a[1]) + a[0] ? !odd : odd; }, false);
      if (hit) s.stroked = step;
      const on = step - s.stroked < 4; // a stroke goes past the edge now and then
      if (step !== s.petAt) { s.petAt = step; s.petted = on ? (s.petted || 0) + 1 : Math.max(0, (s.petted || 0) - 1); if (s.petted > 19 && T.look.petting !== 'purr') { s.bite = step + 8; s.petted = 0; } }
      const bites = s.bite > step, purrs = on && !bites, shut = purrs || s.nap || (!bites && (step + 55) % 31 < 1), look = this.glance(T, ...at), n = this.neck(s, 'paper', this.sees(s, t, T) && !on ? look : [0, 0], t), turn = n.x * 0.03;
      g.save(); g.translate(cx + (purrs ? (step % 2 ? 1 : -1) * r * 0.017 : 0), by); g.rotate(turn); g.scale(bites ? 1.05 : 1, purrs ? 0.97 : 1);
      const neck = (head) => { g.beginPath(); g.rect(-r, -r * 2.6, r * 1.95, r * (head ? 1.7 : 1.66)); if (!head) g.rect(r * 3, -r * 3, -r * 6, r * 4); g.clip('evenodd'); this.put(g, art[k], r * 0.45, -r * 1.18, s); };
      g.save(); neck(false); g.restore(); g.save(); g.translate(n.x * r * 0.03, -r * 0.94); g.rotate(n.x * 0.15); g.translate(0, r * 0.94); // its head hangs on a hinge
      g.save(); neck(true); g.restore(); g.translate(n.x * r * 0.09, n.y * r * 0.03);
      g.fillStyle = '#241811';
      if (shut) [-1, 1].forEach((d) => this.brush(g, [[d * 0.28 - 0.13, -1.38], [d * 0.28, -1.47], [d * 0.28 + 0.13, -1.38]], r, 0.07, T, chance));
      else if (bites) [-1, 1].forEach((d) => { T.ink(g, this.scale([[d * 0.44, -1.56], [d * 0.28, -1.5], [d * 0.14, -1.42]], r), r * 0.09, chance); T.dot(g, (d * 0.29 + look[0] * 0.07) * r, -1.37 * r, r * 0.075); });
      else [-1, 1].forEach((d) => T.dot(g, (d * 0.28 + look[0] * 0.07) * r, (-1.4 + look[1] * 0.05) * r, r * (n.x ? 0.1 : 0.085)));
      T.shape(g, this.scale([[-0.07, -1.27], [0.07, -1.27], [0, -1.19]], r)); g.fill();
      if (bites) {
        g.fillStyle = '#7A2A2A'; T.shape(g, this.smooth(this.scale([[-0.2, -1.14], [0.2, -1.14], [0.14, -0.98], [0, -0.94], [-0.14, -0.98]], r))); g.fill();
        g.fillStyle = '#fff'; [-1, 1].forEach((d) => { T.shape(g, this.scale([[d * 0.15, -1.14], [d * 0.05, -1.14], [d * 0.1, -1.04]], r)); g.fill(); });
        g.fillStyle = '#241811';
      } else [-1, 1].forEach((d) => this.brush(g, [[0, -1.19], [d * 0.04, -1.1], [d * 0.16, -1.1]], r, 0.05, T, chance));
      [-1, 1].forEach((d) => [-0.1, 0, 0.1].forEach((a) => T.ink(g, this.scale([[d * 0.42, -1.2 + a * 0.6], [d * 0.7, -1.2 + a * 1.4], [d, -1.2 + a * 2.3]], r), r * 0.045, chance)));
      g.restore(); g.restore();
      if (purrs) { g.fillStyle = s.ink; g.font = `italic 700 ${r * 0.27}px Georgia,serif`; ['prr', 'rrr'].forEach((p, i) => { const a = (step + i * 7) % 15 / 15; g.globalAlpha = Math.sin(a * Math.PI); g.fillText(p, cx + r * (0.8 + i * 0.12), by - r * (1.62 + a * 0.6)); }); }
    });
  },
  /** How far the giant one is up, from 0 to 1. Rarely is once an hour at most, and not before you have been on a page for a while. */
  giantUp(t, s, T) {
    const often = T.look.giant === 'often';
    if (s.due === undefined) {
      let last = 0;
      try { last = Number(localStorage.getItem('__bazaarShellGiant')) || 0; } catch (e) { } // storage blocked
      s.due = often ? t + 14 : Date.now() - last > 3600000 ? t + 25 : Infinity;
    }
    const on = t - s.due;
    if (on < 0) return 0;
    if (!s.rose) { s.rose = true; try { localStorage.setItem('__bazaarShellGiant', String(Date.now())); } catch (e) { } }
    if (on > 9) { s.due = often ? t + 45 : Infinity; s.rose = false; }
    return Math.max(0, Math.min(1, on / 1.6, (9 - on) / 1.2));
  },
  /** It comes up behind the tape, and what has words on it stays in front. */
  giant(t, s, T) {
    const on = s.ledge && T.look.giant !== false && T.look.move !== false && !s.nap && s.ledge - window.scrollY > T.h * 0.3 && s.ledge - window.scrollY < T.h ? Math.floor(this.giantUp(t, s, T) * 12) / 12 : 0;
    if (!on) { if (s.giant) { s.giant.el.remove(); s.pads = s.pads.filter((p) => p !== s.giant); s.giant = null; } return; }
    s.up = on;
    if (s.giant) return;
    const r = T.phone ? 100 : Math.min(330, T.h * 0.33, T.w * 0.2), wide = Math.min(T.w, r * 2.9), high = Math.min(r * 1.95, s.ledge - T.top - 6), X = (T.w - wide) / 2, coat = this.coat('ginger', 9, T);
    s.face = s.face || T.stamp(r * 2.9, r * 2.9, 1, (g) => this.head(g, r, coat, s, T, T.seeded(401)));
    s.giant = this.pad(X, s.ledge - high, wide, high, s, T, (g, t) => {
      const x = wide / 2, y = high + r * 1.35 - s.up * r * 1.5, k = T.pick(Math.floor(t * 7), 3), look = this.glance(T, X + x, s.ledge - high + y - window.scrollY), n = this.neck(s, 'giant', this.sees(s, t, T) ? look : [0, 0], t);
      g.globalAlpha = s.night ? 0.5 : 0.62;
      g.translate(x, y + r * 0.7); g.rotate(n.x * 0.1); g.translate(0, -r * 0.7); this.put(g, s.face, 0, 0, { ratio: 1 });
      this.face(g, r, coat, 'open', look, T, 500 + k);
    }, 1);
    const first = s.pads[0];
    if (first && first !== s.giant) first.el.before(s.giant.el); // the small ones go past in front of it
  },
  /** Laser light on a wall is full of grains, because every little bump sends it back a bit differently. Two rough waves add up here:
   *  the grains lie on the page, so they change where the dot goes, and a slow turn of one wave makes them shimmer. Red only. */
  GRAIN: 192,
  grain() {
    const n = this.GRAIN, chance = () => Math.random() + Math.random() + Math.random() - 1.5, wave = () => {
      let a = Float32Array.from({ length: n * n }, chance);
      for (let k = 0; k < 2; k++) a = a.map((_, i) => { const x = i % n, y = (i / n) | 0, l = (x + n - 1) % n, r = (x + 1) % n, u = ((y + n - 1) % n) * n, d = ((y + 1) % n) * n; return a[y * n + x] + a[y * n + l] + a[y * n + r] + a[u + x] + a[d + x]; });
      const much = Math.sqrt(a.reduce((m, v) => m + v * v, 0) / a.length) * 2;
      return a.map((v) => v / much);
    };
    return this.waves = [wave(), wave(), wave(), wave()];
  },
  /** How large the laser dot is. Normal is 48 pixels with all of its light. */
  spotSize: (look) => ({ small: 0.7, large: 1.45 }[look.spot] || 1),
  /** The cursor, if it isn't the one in cursors/cats.svg. It stays in a box of 32, since browsers hide larger ones at the edge of the window. */
  cursor(look) {
    const size = this.spotSize(look);
    return size === 1 ? null : 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><defs><radialGradient id="g"><stop offset=".3" stop-color="#ff1023"/><stop offset=".46" stop-color="#ff1023" stop-opacity=".5"/><stop offset="1" stop-color="#ff1023" stop-opacity="0"/></radialGradient></defs><circle cx="16" cy="16" r="${10.5 * size}" fill="url(#g)"/></svg>`);
  },
  /** Draws the light around x, y of the page. core: with the dot itself, where there is no cursor */
  beam(el, x, y, t, core) {
    const [a, b, c, d] = this.waves || this.grain(), n = this.GRAIN, size = el.width, g = el.getContext('2d'), turn = t * 4 + Math.sin(t * 9.1) * 0.5, cos = Math.cos(turn), sin = Math.sin(turn);
    let lit = el.lit;
    if (!lit) { // how strong it is at each pixel, worked out once
      lit = el.lit = { img: g.createImageData(size, size), at: [], near: [], core: [] };
      for (let j = 0; j < size; j++) for (let k = 0; k < size; k++) {
        const mid = (size - 1) / 2, r = Math.hypot(j - mid, k - mid) / size * 48;
        if (r < 23) { lit.at.push(j * size + k); lit.near.push((Math.exp(-r * r / 52) * 0.95 + Math.exp(-r * r / 190) * 0.34) * Math.min(1, (23 - r) / 5)); lit.core.push(Math.max(0, Math.min(1, (4.5 - r) / 1.6))); }
      }
    }
    const p = lit.img.data, ox = ((Math.round(x * 2) % n) + n) % n, oy = ((Math.round(y * 2) % n) + n) % n;
    for (let m = 0; m < lit.at.length; m++) {
      const i = lit.at[m], k = i % size, q = (((i - k) / size + oy) % n) * n + (k + ox) % n, u = a[q] + c[q] * cos - d[q] * sin, v = b[q] + c[q] * sin + d[q] * cos, light = u * u + v * v, bright = Math.min(1, light / 2.4), w = core ? lit.core[m] : 0, o = i * 4;
      p[o] = (185 + 70 * bright) * (1 - w) + 255 * w; p[o + 1] = (6 + 30 * bright) * (1 - w) + 16 * w; p[o + 2] = (18 + 26 * bright) * (1 - w) + 35 * w; p[o + 3] = 255 * (Math.min(1, lit.near[m] * (0.34 + 0.84 * light)) * (1 - w) + w);
    }
    g.putImageData(lit.img, 0, 0);
  },
  /** A small canvas for it, with its middle at 0, 0 */
  glow(T, css) { const wide = Math.round(48 * this.spotSize(T.look) / 2) * 2, el = T.layer(`left:${-wide / 2}px;top:${-wide / 2}px;width:${wide}px;height:${wide}px;` + css); el.width = el.height = wide * 2; return el; },
  /** A finger leaves the dot where it was, for a moment. */
  tapped(T) {
    if (this.taps || T.look.laser === false) return;
    this.taps = true;
    addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return;
      const el = this.glow(T, `transform:translate(${e.clientX}px,${e.clientY}px);transition:opacity .5s .5s`), x = e.clientX + scrollX, y = e.clientY + scrollY, from = performance.now();
      const draw = (now) => { const t = Math.max(0, now - from) / 1000; this.beam(el, x, y, t, true); if (t < 1 && T.look.move !== false) requestAnimationFrame(draw); };
      draw(from); requestAnimationFrame(() => { el.style.opacity = 0; });
      setTimeout(() => el.remove(), 1200);
    }, { passive: true, capture: true });
  },

  /** The light around the cursor. Not in fields and over links, where the cursor is another one. It rests when the mouse did for 12 seconds. */
  shine(T) {
    if (this.light || T.look.cursor !== 'on') return;
    const el = this.light = this.glow(T, 'opacity:0'), still = T.look.move === false || this.quiet;
    let x = 0, y = 0, moved = 0, last = 0, runs = 0;
    let nap = 0;
    const soon = (wait) => {
      clearTimeout(nap);
      if (wait > 20) nap = setTimeout(soon, wait - 10, 0); else if (!runs) runs = requestAnimationFrame(draw);
    };
    const draw = (now) => {
      runs = 0;
      if (!this.lit || document.hidden) return;
      const gap = Math.max(40, Math.min(T.cost * 2.5, 500)); // between two drawings while the mouse is still, longer on a weak computer
      if (now - last > gap - 5 || moved > last && gap < 60) { last = now; this.beam(el, x + scrollX, y + scrollY, still ? 0 : now / 1000); }
      if (now - moved < (still ? 200 : 12000)) soon(last + gap - now);
    };
    addEventListener('pointermove', (e) => {
      this.lit = e.pointerType === 'mouse' && e.target.closest && !e.target.closest('a,button,.button,input,textarea,select,label,[role="button"],[data-bz-hand],[contenteditable]');
      el.style.opacity = this.lit ? 1 : 0;
      x = e.clientX; y = e.clientY; moved = performance.now();
      el.style.transform = `translate(${x}px,${y}px)`;
      if (this.lit) soon(0);
    }, { passive: true, capture: true });
    document.documentElement.addEventListener('pointerleave', () => { this.lit = false; el.style.opacity = 0; });
  },

  // ---- the picture
  still(c, w, h, s, T) {
    const look = T.look, night = s.night = !T.light, chance = T.seeded(311), old = this.now;
    if (old) old.pads.forEach((p) => p.el.remove());
    this.now = s; s.pads = []; s.heads = {}; s.all = this.taken(T);
    const hour = new Date().getHours();
    s.nap = !!look.naps && (hour >= 23 || hour < 7);
    this.pace = { calm: 4, wild: 11 }[look.tempo] || 7;
    const clear = s.all.reduce((least, a) => Math.min(least, a.x, w - a.r), w / 2); // where the first word is, at any height of the page
    s.clear = clear; s.wide = T.side >= 150; s.k = s.wide ? Math.min((clear - 8) / 238, h / 860, 1.2) : 0;
    s.z = Math.max(0.6, Math.min(1.2, h / 1000)); s.edge = s.wide ? T.side - 26 : 0;
    s.kraft = night ? '#4B3628' : '#C99C63'; s.paper = T.paint.bg || (night ? '#1D1826' : '#F1E6D0'); s.ink = T.paint.text || (night ? '#F1E7D8' : '#2B1D14');
    const x = s.edge, fibers = (many) => { for (let i = 0; i < many; i++) { c.fillStyle = chance() < 0.5 ? (night ? 'rgba(255,255,255,.04)' : 'rgba(120,80,30,.11)') : (night ? 'rgba(0,0,0,.25)' : 'rgba(255,255,255,.5)'); c.fillRect(chance() * w, chance() * h, 1 + chance() * 5, 0.8); } };
    c.fillStyle = s.wide ? s.kraft : s.paper; c.fillRect(0, 0, w, h);
    if (s.wide) { // the inside of the box
      c.fillStyle = night ? 'rgba(0,0,0,.14)' : 'rgba(98,58,18,.16)';
      for (let i = 0; i < w; i += 9) if (i < x + 10 || i > w - x - 10) c.fillRect(i, 0, 2.2, h);
      [0, 1].forEach((right) => { c.fillStyle = T.fade(c, right ? w : 0, 0, right ? w - x : x, 0, [[0, 'rgba(50,24,4,.42)'], [0.5, 'rgba(50,24,4,0)'], [1, 'rgba(50,24,4,.3)']]); c.fillRect(right ? w - x : 0, 0, x, h); });
      T.cut(c, T.torn([[-10, h * 0.196], [x + 30, h * 0.176], [x + 30, h * 0.176 + 48], [-10, h * 0.196 + 50]], 1, chance), night ? '#6A5037' : '#E2BF83', null, 1, 2, 'rgba(60,30,5,.25)');
      const sheet = s.sheet = T.torn([[x, -40], [w - x, -40], [w - x + 5, h * 0.4], [w - x - 4, h + 40], [x + 4, h + 40], [x - 5, h * 0.55]], 8, chance);
      c.save(); c.shadowColor = 'rgba(40,18,0,.45)'; c.shadowBlur = 10 * s.ratio;
      T.shape(c, sheet.map(([a, b]) => [a + (a < w / 2 ? -4 : 4) * (0.6 + chance() * 0.7), b])); c.fillStyle = night ? '#4A4058' : '#FFFBF1'; c.fill(); c.restore();
      c.save(); T.shape(c, sheet); c.fillStyle = s.paper; c.fill(); c.clip(); fibers(w * h / 2600); c.restore();
    } else fibers(w * h / 2600);
    this.barAt = window.scrollY;
    this.quiet = matchMedia('(prefers-reduced-motion: reduce)').matches; // the shimmer and the heads go by this setting, the rest doesn't, see DESIGN.md
    if (s.k >= 0.6) this.beside(s, T);
    this.settle(s, T);
    this.tapped(T);
    this.shine(T);
    if (!this.watch && window.ResizeObserver) { // more came onto the page, or something opened in it
      let soon, before = '';
      const again = () => { clearTimeout(soon); soon = setTimeout(() => { const now = this.now, all = this.taken(T), key = all.length + ' ' + all.reduce((n, a) => n + a.x + a.y * 3 + a.r + a.b, 0).toFixed(0); if (key === before) return; before = key; this.settle(now, T); this.page(this.last || 8, now, T); }, 300); };
      addEventListener('scroll', () => this.lift(), { passive: true });
      document.documentElement.addEventListener('pointerleave', () => { this.away = true; });
      addEventListener('pointermove', () => { this.away = false; }, { passive: true, capture: true });
      this.watch = new ResizeObserver(again);
      this.watch.observe(document.querySelector('.main') || document.body);
      if (document.fonts) document.fonts.ready.then(again);
    }
  },
  /** What those beside the page need, drawn once. */
  beside(s, T) {
    const few = T.look.crowd === 'few';
    s.cat = { left: this.coat('gray', 6, T), shelf: this.coat('cream', 7, T), cup: this.coat('black', 8, T), box: this.coat('ginger', 9, T), right: this.coat('tuxedo', 10, T) };
    s.sitter = this.sitter(66, s.cat.cup, 71, s, T);
    if (!few) s.sleeper = this.three(s, T, 330, 300, 83, (g, chance) => this.loaf(g, 62, s.cat.shelf, s, T, chance));
  },
  /** How far the cup is over the edge, step by step. */
  PUSH: [0, 0, 0, 0.08, 0.08, 0.16, 0.16, 0.16, 0.3, 0.3, 0.42, 0.42, 0.42, 0.56, 0.7, 0.86, 1],
  page(t, s, T) { if (T.look.box === false) return; s.pads.forEach((p) => this.show(p, t, s, T)); },
  move(c, w, h, t, s, T) {
    if (T.finger && String(T.finger) !== s.seen) { s.moved = t; s.seen = String(T.finger); }
    this.last = t;
    this.giant(t, s, T);
    this.page(t, s, T);
    if (!(s.k >= 0.6)) return;
    const step = Math.floor(t * 7), k = T.pick(step, 3), few = T.look.crowd === 'few', Z = s.k, calm = T.look.move === false;
    // looks out from behind the edge of the page
    const edge = s.sheet.filter((p) => p[0] < w / 2).sort((a, b) => a[1] - b[1]), behind = (right, y, coat, own) => {
      const r = 58 * Z, x = (right ? w - s.edge + 26 * Z : s.edge - 30 * Z) + (right ? -1 : 1) * Math.max(-0.3, Math.sin(t * 0.5 + own)) * 10;
      c.save();
      const line = right ? s.sheet.filter((p) => p[0] > w / 2).sort((a, b) => a[1] - b[1]) : edge, out = right ? 5 : -5;
      c.beginPath(); line.forEach((p, i) => (i ? c.lineTo(p[0] + out, p[1]) : c.moveTo(p[0] + out, p[1]))); c.lineTo(right ? w + 20 : -20, h + 40); c.lineTo(right ? w + 20 : -20, -40); c.clip();
      this.peek(c, x, y, r, coat, right ? -0.2 : 0.2, t, own, s, T, [0, 0]);
      c.restore();
      const fur = COATS[coat], d = right ? -1 : 1, px = right ? w - s.edge : s.edge, most = s.clear - s.edge - r * 0.31 - 5; // its paws are on the page, and end before the first word
      [[0, 0], [5, 34]].forEach(([a, b], i) => this.piece(c, this.smooth(this.scale([[-0.5, -0.24], [0.2, -0.3], [0.5, -0.1], [0.5, 0.18], [0.16, 0.3], [-0.5, 0.26]].map((p) => [p[0] * d, p[1]]), r * 0.58, px + d * Math.min((3 + a) * Z, most), y + r * 0.98 + b * Z)), fur.fur, s, T, T.seeded(700 + i + k * 3), { rim: fur.rim, shade: 0, marks: (g) => {
        g.fillStyle = fur.pale; g.fillRect(right ? px - 80 : px + (5 + a) * Z, 0, right ? 80 - (5 + a) * Z : 80, h); g.strokeStyle = fur.dark; g.lineWidth = 1.5;
        [-4, 4].forEach((v) => { g.beginPath(); g.moveTo(px + d * (12 + a) * Z, y + r * 0.98 + (b + v) * Z); g.lineTo(px + d * (30 + a) * Z, y + r * 0.98 + (b + v * 1.4) * Z); g.stroke(); });
      } }));
    };
    if (!few && h > 560 * Z) behind(false, h * 0.34, s.cat.left, 1);
    if (T.look.crowd === 'many' && h > 900 * Z) behind(true, h * 0.56, s.cat.right, 2);

    // at the bottom on the left: the one with the cup. From here on 0, 0 is the corner of the window
    c.save(); c.translate(0, h); c.scale(Z, Z);
    const at = [0, h], cup = T.look.cup === false ? null : T.look.cup || 'normal', every = cup === 'often' ? 112 : 315, turn = calm || s.nap ? 0 : ((step - 62) % every + every) % every, pushes = cup && cup !== 'still' && turn < this.PUSH.length * 2;
    const falls = cup && cup !== 'still' ? turn - this.PUSH.length * 2 : -1, gone = falls > 10 && turn < every - 8, push = pushes ? this.PUSH[turn >> 1] : falls >= 0 && !gone && turn < every - 8 ? 1 : 0, comes = falls > 10 && !gone ? (every - turn) * 6 : 0;
    const by = -130, cr = 18, cx = 176 + push * Math.min(34, s.clear / Z - 210), over = falls >= 0 && !gone && !comes ? falls : 0, r = 66, bx = 84, hx = bx + 0.28 * r, hy = by - 2.06 * r, busy = cup && !gone && !comes, fur = COATS[s.cat.cup];
    if (cup && comes) this.cup(c, cx, by + comes, cr, 0, s, T); // a new one comes up from behind the parcel
    this.parcel(c, -14, by, 222, 150, s.night ? '#6B4D34' : '#B98548', s, T, T.seeded(800));
    this.tail(c, [[bx - 46, by - 9], [bx - 70, by + 12], [bx - 60 + Math.sin(t * 1.4) * 6, by + 52], [bx - 42 + Math.sin(t * 1.4) * 13, by + 82]], (q) => 9 - 2.5 * q, s.cat.cup, s, T, T.seeded(810 + k));
    this.put(c, s.sitter[k], bx, by - 1.6 * r, s);
    const ax = busy ? cx - cr * 0.78 : bx + 32, ay = busy ? by - cr * 0.9 : by - 4, reach = busy ? 1 : 0;
    if (cup && !gone && !comes) this.cup(c, Math.min(cx + over * 2.4, Math.max(cx, s.clear / Z - 34)), by + 1 + over * over * 2.6, cr, push > 0.8 ? (push - 0.8) * 2 + over * 0.34 : 0, s, T);
    this.piece(c, this.strip(this.smooth([[bx + 20, by - 66], [bx + 34 + reach * 8, by - 40 - reach * 10], [(bx + ax) / 2 + 24 * reach + 8 * (1 - reach), ay - 8], [ax, ay]], true), (q) => 11 - 2.5 * q), fur.fur, s, T, T.seeded(820 + k), { rim: fur.rim, shade: 0, lift: 0.5 });
    this.peek(c, hx, hy, r * 0.62, s.cat.cup, busy ? 0.07 : 0, t, 3, s, T, at, { scale: Z, mood: s.nap ? 'shut' : falls > 3 && turn < 110 ? 'half' : '', look: pushes && turn > 6 && !this.sees(s, t, T) ? [0.5, 0.5] : undefined });
    c.restore();

    // on the right at the top: a shelf, and someone asleep on it
    if (!few && h > 640 * Z) {
      const y = h * 0.335, x = -92, coat = s.cat.shelf;
      c.save(); c.translate(w, y); c.scale(Z, Z);
      this.parcel(c, -196, 0, 220, 20, s.night ? '#7A5A3C' : '#AD7A3E', s, T, T.seeded(830));
      this.tail(c, [[x - 72, -12], [x - 92, 10], [x - 84 + Math.sin(t * 0.8) * 5, 50], [x - 68 + Math.sin(t * 0.8) * 10, 74]], (q) => 9 - 2 * q, coat, s, T, T.seeded(840 + k));
      this.put(c, s.sleeper[Math.floor(step / 3) % 3], x - 4, -1, s, 0, 1 + 0.012 * Math.sin(t * 1.5));
      this.peek(c, x + 48, -29, 38, coat, 0.12, t, 4, s, T, [w, y], { scale: Z, mood: 'shut', look: [0, 0], yawn: !calm && (step + 50) % 190 > 174 });
      c.restore();
    }
    // on the right at the bottom: parcels, and the one that lives in them
    c.save(); c.translate(w, h); c.scale(Z, Z);
    this.parcel(c, -222, -100, 240, 120, s.night ? '#5C4230' : '#A9753B', s, T, T.seeded(850), { twine: s.night ? '#a98e68' : '#F0DDB5' });
    const ox = -190, oy = -228, wide = 170, dives = s.nap || Math.sin(t * 0.55 - 3) > 0.62;
    this.piece(c, [[ox, oy], [ox + wide, oy], [ox + wide - 14, oy - 26], [ox + 14, oy - 26]], s.night ? '#33241a' : '#7E5426', s, T, T.seeded(860), { lift: 0, shade: 0, rim: 0 });
    c.save(); c.beginPath(); c.rect(-400, -700, 500, 704 + oy); c.clip(); this.peek(c, ox + wide / 2, oy - 40 + (dives ? 42 : 0), 52, s.cat.box, 0, t, 5, s, T, [w, h], { scale: Z }); c.restore();
    this.parcel(c, ox, oy, wide, 130, s.night ? '#80603F' : '#D2A467', s, T, T.seeded(870));
    [[ox - 34, ox + 6], [ox + wide + 34, ox + wide - 6]].forEach(([a, b], i) => this.piece(c, [[b, oy + 1], [a, oy - 8], [a + (i ? -4 : 4), oy + 22], [b, oy + 30]], s.night ? '#6B4D34' : '#BE8E50', s, T, T.seeded(880 + i), { shade: 0.5 }));
    c.restore();
  }
};
