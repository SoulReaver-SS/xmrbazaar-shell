// CryptoNote: a paper that someone read with a pen in the hand, after the idea of the CryptoNote whitepaper from 2013, which Monero
// goes back to. All of it is drawn and written for this app, and nothing is taken from the paper. The formulas are the ones Monero
// uses: a ring signature, where the last step leads back to the first and nobody can tell which key began, and a key that is used once.
var ART = {
  strength: 'margins',
  clear: true,
  pace: 15,
  font: 'patrick-hand-400',
  PEN: '47,78,134',
  KEYS: 11,
  dress(T) {
    return T.look.sections === false ? '' : 'html body .main{counter-reset:bz-part}html body h2.listings-gallery-title::before{counter-increment:bz-part;content:counter(bz-part) "\\2003"}';
  },

  still(c, w, h, s, T) {
    const chance = T.seeded(2013);
    c.fillStyle = '#EDE5D1';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < w * h / 2600; i++) { // fibers in the paper
      c.fillStyle = `rgba(${chance() < 0.5 ? '120,96,58' : '255,255,255'},${0.05 + chance() * 0.12})`;
      c.fillRect(chance() * w, chance() * h, 1 + chance() * 3, 0.7);
    }
    s.wide = T.side >= 150;
    if (s.wide) { // the sheet, with room for notes on both sides of the text
      const x = T.side - 22, wide = w - 2 * x;
      c.save();
      c.shadowColor = 'rgba(70,50,20,.28)';
      c.shadowBlur = 16 * s.ratio;
      c.fillStyle = '#F6F0E1';
      c.fillRect(x, -30, wide, h + 60);
      c.restore();
    }
    s.ink = (a) => `rgba(${this.PEN},${s.wide ? a : a * 0.42})`; // behind the text of a phone it has to stay light
    if (s.wide) this.margins(c, w, h, s, chance, T); else this.behind(c, w, h, s, chance, T);
  },
  /** Both margins of a wide window, with the notes spread over its height. */
  margins(c, w, h, s, chance, T) {
    const room = T.side - 40, z = Math.min(1.3, room / 150), left = 16, right = w - T.side + 30, size = 21 * z, from = T.top + 10, tall = h - from;
    const at = (part) => from + tall * part, fits = (part, high) => at(part) + high * z < h - 30;
    const line = (text, x, y, more = {}) => this.write(c, text, x, y, size * (more.size || 1), s.ink(more.a || 0.85), more.tilt || -0.02, T);
    const words = (x, y, ...lines) => lines.forEach((text, i) => line(text, x + i * 5 * z, y + i * 21 * z, { size: 0.86, a: 0.72 }));

    line('L_i = s_i G + c_i P_i', left, at(0.06));
    line('R_i = s_i H_p(P_i) + c_i I', left, at(0.06) + 30 * z);
    line('c_{i+1} = H(m, L_i, R_i)', left, at(0.06) + 60 * z);
    this.under(c, left, at(0.06) + 70 * z, 138 * z, s.ink(0.6), chance);
    const r = Math.min(room * 0.4, tall * 0.13);
    s.ring = [left + room / 2, at(0.34), r];
    this.ring(c, ...s.ring, s, chance, T);
    words(left + 12 * z, at(0.34) + r * 1.55 + 16 * z, 'any of them could', 'have signed');
    if (fits(0.66, 60)) {
      line('I = x H_p(P)', left, at(0.66));
      words(left, at(0.66) + 27 * z, 'same I twice? then', 'it was spent before');
    }
    if (fits(0.84, 60)) {
      line('C = xG + aH', left, at(0.84));
      words(left, at(0.84) + 27 * z, 'the sums still match,', 'nobody sees a');
    }

    line('R = rG', right, at(0.06), { tilt: 0.015 });
    line('P = H_s(rA)G + B', right, at(0.06) + 30 * z, { tilt: 0.015 });
    const keys = at(0.06) + 66 * z;
    this.key(c, right + 18 * z, keys + 14 * z, 48 * z, 0.35, s.ink(0.85), chance, T);
    line('+', right + 58 * z, keys + 30 * z, { size: 1.1 });
    this.key(c, right + 88 * z, keys + 12 * z, 48 * z, 0.1, s.ink(0.85), chance, T);
    this.arrow(c, right + 64 * z, keys + 46 * z, right + 62 * z, keys + 78 * z, s.ink(0.75), chance);
    c.setLineDash([5, 4]);
    this.key(c, right + 28 * z, keys + 108 * z, 90 * z, 0.14, s.ink(0.9), chance, T);
    c.setLineDash([]);
    words(right + 14 * z, keys + 152 * z, 'a new key for', 'every payment');
    if (fits(0.55, 90)) {
      const big = Math.min(room * 0.36, tall * 0.1);
      this.curve(c, right + room * 0.45, at(0.55), big, s, chance, T);
      line('-x^2 + y^2 = 1 + d x^2 y^2', right - 10 * z, at(0.55) + big * 1.3 + 22 * z, { size: 0.76, tilt: 0.01 });
    }
    if (fits(0.82, 30)) this.cup(c, right + room * 0.5, at(0.82), Math.min(room * 0.42, 62), chance, T);
  },
  /** Where a cup of coffee stood. */
  cup(c, x, y, r, chance, T) {
    for (let i = 0; i < 46; i++) {
      const a = chance() * T.TAU;
      c.strokeStyle = `rgba(122,78,30,${0.03 + chance() * 0.05})`;
      c.lineWidth = 1 + chance() * 4;
      c.beginPath();
      c.ellipse(x + (chance() - 0.5) * 2, y + (chance() - 0.5) * 2, r + (chance() - 0.5) * 3, r * 0.97 + (chance() - 0.5) * 3, 0, a, a + 1 + chance() * 3.4);
      c.stroke();
    }
    c.fillStyle = 'rgba(122,78,30,.16)';
    T.dot(c, x + r * 1.2, y - r * 0.6, 2.6);
    T.dot(c, x + r * 1.28, y - r * 0.38, 1.4);
  },
  /** A phone has no margins, so a few notes lie behind the page. */
  behind(c, w, h, s, chance, T) {
    const z = Math.min(1.5, w / 400), at = (x, y) => [x * w, T.top + y * (T.floor - T.top)], size = 23 * z;
    const line = (text, x, y, tilt = -0.05) => this.write(c, text, ...at(x, y), size, s.ink(0.9), tilt, T);
    line('c_{i+1} = H(m, L_i, R_i)', 0.4, 0.22);
    line('L_i = s_i G + c_i P_i', 0.06, 0.56, 0.04);
    line('P = H_s(rA)G + B', 0.1, 0.95, -0.03);
    s.ring = [...at(0.7, 0.72), Math.min(w * 0.27, 120 * z)];
    this.ring(c, ...s.ring, s, chance, T);
    this.key(c, ...at(0.86, 0.34), 74 * z, 0.5, s.ink(0.9), chance, T);
  },

  /** Writes a formula by hand: _ puts the next letter, or what stands in { }, lower and ^ higher. */
  write(c, text, x, y, size, color, tilt, T) {
    if (!T.font) return; // not first in one font and then in another
    c.save();
    c.translate(x, y);
    c.rotate(tilt);
    c.fillStyle = color;
    c.textBaseline = 'alphabetic';
    let at = 0;
    for (const [, how, many, one, plain] of text.matchAll(/([_^])(?:\{([^}]*)\}|(.))|([^_^]+)/g)) {
      c.font = (how ? size * 0.66 : size) + 'px ' + T.font;
      const part = plain || many || one;
      c.fillText(part, at, how === '_' ? size * 0.24 : how ? -size * 0.36 : 0);
      at += c.measureText(part).width + (how ? size * 0.06 : 0);
    }
    c.restore();
  },
  /** A line the way a hand draws it, not quite straight. */
  stroke(c, points, chance, wobble = 0.8) {
    c.beginPath();
    points.forEach(([x, y], i) => {
      if (!i) { c.moveTo(x, y); return; }
      const [px, py] = points[i - 1];
      c.quadraticCurveTo((px + x) / 2 + (chance() - 0.5) * wobble * 2, (py + y) / 2 + (chance() - 0.5) * wobble * 2, x, y);
    });
    c.stroke();
  },
  /** An underline that the pen goes over twice. */
  under(c, x, y, wide, color, chance) {
    c.strokeStyle = color;
    c.lineWidth = 1.2;
    this.stroke(c, [[x, y], [x + wide * 0.5, y - 2], [x + wide, y - 3]], chance, 2);
    this.stroke(c, [[x + wide, y - 3], [x + wide * 0.4, y + 2], [x + wide * 0.12, y + 3]], chance, 2);
  },
  arrow(c, x0, y0, x1, y1, color, chance) {
    const a = Math.atan2(y1 - y0, x1 - x0);
    c.strokeStyle = color;
    c.lineWidth = 1.4;
    this.stroke(c, [[x0, y0], [x1, y1]], chance, 3);
    this.stroke(c, [[x1 - Math.cos(a - 0.5) * 8, y1 - Math.sin(a - 0.5) * 8], [x1, y1], [x1 - Math.cos(a + 0.5) * 8, y1 - Math.sin(a + 0.5) * 8]], chance, 0.5);
  },
  /** An old door key, drawn from its bow along the shaft. x, y is the middle of the bow, turn: where the bit points. */
  key(c, x, y, long, turn, color, chance, T) {
    const r = long * 0.2, end = long * 0.8;
    c.save();
    c.translate(x, y);
    c.rotate(turn);
    c.strokeStyle = color;
    c.lineWidth = Math.max(1, long / 38);
    c.lineCap = c.lineJoin = 'round';
    c.beginPath();
    c.ellipse(0, 0, r, r * 0.92, chance(), 0, T.TAU * 1.03);
    c.stroke();
    c.beginPath();
    c.ellipse(0, 0, r * 0.45, r * 0.42, 0, 0, T.TAU);
    c.stroke();
    const d = long * 0.035, tooth = long * 0.15;
    this.stroke(c, [[r, -d], [end, -d], [end, d], [end - long * 0.02, tooth], [end - long * 0.1, tooth], [end - long * 0.1, tooth * 0.5], [end - long * 0.16, tooth * 0.5], [end - long * 0.16, tooth * 0.9], [end - long * 0.23, tooth * 0.9], [end - long * 0.23, d], [r, d]], chance, long / 90);
    c.restore();
  },
  /** The keys of everyone who could have signed, each leading on to the next. */
  ring(c, x, y, r, s, chance, T) {
    const n = this.KEYS, at = (i, far) => { const a = i / n * T.TAU - T.TAU / 4; return [x + Math.cos(a) * far, y + Math.sin(a) * far, a]; };
    s.keys = Array.from({ length: n }, (_, i) => at(i, r * 0.86));
    for (let i = 0; i < n; i++) {
      const [kx, ky, a] = at(i, r * 1.02);
      this.key(c, kx, ky, r * 0.54, a + Math.PI + (chance() - 0.5) * 0.16, s.ink(0.85), chance, T);
      c.strokeStyle = s.ink(0.6);
      c.lineWidth = 1.1;
      const from = a + 0.14, to = a + T.TAU / n - 0.14, out = r * 1.25;
      c.beginPath();
      c.arc(x, y, out, from, to);
      c.stroke();
      const ex = x + Math.cos(to) * out, ey = y + Math.sin(to) * out, way = to + Math.PI / 2;
      this.stroke(c, [[ex - Math.cos(way - 0.55) * 6, ey - Math.sin(way - 0.55) * 6], [ex, ey], [ex - Math.cos(way + 0.55) * 6, ey - Math.sin(way + 0.55) * 6]], chance, 0.3);
    }
    this.write(c, 'm', x - r * 0.12, y + r * 0.1, r * 0.4, s.ink(0.8), 0, T);
  },
  /** The curve that Monero's keys are points on, with two of them added up. */
  curve(c, x, y, r, s, chance, T) {
    c.strokeStyle = s.ink(0.4);
    c.lineWidth = 1;
    this.arrow(c, x - r * 1.25, y, x + r * 1.3, y, s.ink(0.4), chance);
    this.arrow(c, x, y + r * 1.2, x, y - r * 1.25, s.ink(0.4), chance);
    c.strokeStyle = s.ink(0.85);
    c.lineWidth = 1.7;
    c.beginPath();
    for (let i = 0; i <= 90; i++) { // pulled in between the axes, the more the larger the number in front
      const a = i / 90 * T.TAU, k = Math.cos(a) ** 2 * Math.sin(a) ** 2, far = Math.sqrt(k < 1e-6 ? 1 : (Math.sqrt(1 + 44 * k) - 1) / (22 * k)) * r;
      c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * far, y + Math.sin(a) * far);
    }
    c.stroke();
    c.fillStyle = s.ink(0.95);
    T.dot(c, x + r * 0.28, y - r * 0.73, 3);
    T.dot(c, x - r * 0.76, y - r * 0.24, 3);
    this.write(c, 'P', x + r * 0.38, y - r * 0.78, r * 0.3, s.ink(0.85), 0, T);
    this.write(c, 'Q', x - r * 1.05, y - r * 0.34, r * 0.3, s.ink(0.85), 0, T);
  },

  /** Every nine seconds the red pencil has a new guess. */
  move(c, w, h, t, s, T) {
    const turn = Math.floor(t / 9), part = t % 9, r = s.ring[2] * 0.31, clear = part > 8.2 ? (9 - part) / 0.8 : 1;
    const [x, y, a] = s.keys[(turn * 4 + 3) % this.KEYS], far = Math.min(1, part / 0.9) * 2.25 * Math.PI;
    c.strokeStyle = `rgba(190,72,24,${(s.wide ? 0.9 : 0.5) * clear})`;
    c.lineWidth = s.wide ? 2 : 2.4;
    c.lineCap = 'round';
    c.translate(x, y);
    c.rotate(a);
    c.beginPath();
    for (let i = 0; i <= 40; i++) {
      const b = i / 40 * far - 2, more = 1 + i / 40 * 0.13;
      c[i ? 'lineTo' : 'moveTo'](Math.cos(b) * r * 1.25 * more, Math.sin(b) * r * 0.72 * more);
    }
    c.stroke();
  }
};
