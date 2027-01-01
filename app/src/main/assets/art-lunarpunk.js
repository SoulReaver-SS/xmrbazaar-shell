// Lunarpunk: the same paper world at night, where a forest gives cover and is full of life. Drawn for this app, after the ideas in
// "Lunarpunk and the Dark Side of the Cycle" by Rachel-Rose O'Leary and the film Rekt News made of it. Nothing is taken from either.
// It moves like Solarpunk does, a few drawings of each thing that take turns. The small lights are never joined by lines: whoever
// connects them is watching.
var ART = {
  strength: 'thicket',
  clear: true,
  pace: 7,
  solid: 0.94,

  /** How much of the moon is lit, from 0 to 1, and whether it is growing. Good to about an hour, from the first terms of the moon's path (Meeus). */
  moon(time) {
    const d = (time / 86400000 + 2440587.5 - 2451545) / 36525, rad = Math.PI / 180;
    const away = (297.85 + 445267.1114 * d) % 360, sun = (357.529 + 35999.0503 * d) * rad, path = (134.963 + 477198.8676 * d) * rad, e = away * rad;
    const angle = 180 - away - 6.289 * Math.sin(path) + 2.1 * Math.sin(sun) - 1.274 * Math.sin(2 * e - path) - 0.658 * Math.sin(2 * e) - 0.214 * Math.sin(2 * path) - 0.11 * Math.sin(e);
    return { lit: (1 + Math.cos(angle * rad)) / 2, grows: (away + 360) % 360 < 180 };
  },

  still(c, w, h, s, T) {
    s.ratio = Math.min(s.ratio, 1.5); // print dots are coarse anyway, and a phone has less to draw
    const chance = T.seeded(2022), phone = T.phone, wide = T.side >= 150, now = { full: { lit: 1, grows: true }, crescent: { lit: 0.16, grows: true } }[T.look.phase] || this.moon(Date.now()), dots = T.look.dots !== false;
    const look = T.look, big = { small: 0.7, large: 1.4 }[look.moon_size] || 1, left = wide && look.moon_side === 'left', flip = (x) => (left ? 1 - x : x);
    this.pace = { calm: 4, wild: 11 }[look.tempo] || 7;
    s.wild = { calm: 0.5, wild: 2 }[look.tempo] || 1;
    s.light = { white: ['232,236,240', '#FFFFFF', '#D5DADD'], ember: ['240,122,40', '#FFE9CF', '#E58A45'], green: ['96,214,120', '#E6FFE9', '#79C98A'] }[look.glow_color] || ['146,196,226', '#F4FAFD', '#8FB6CE'];
    const low = s.low = T.floor, z = s.z = phone ? 0.72 : Math.min(1.3, Math.max(0.85, h / 900));
    const mx = wide ? flip(1 - T.side * (big > 1 || left ? 0.4 : 0.66) / w) * w : phone ? w * (big > 1 ? 0.91 : 0.87) : w - 96, my = wide ? T.top + h * 0.17 : phone ? Math.max(h * (big > 1 ? 0.2 : 0.218), T.top + 36) : T.top + 150 - (big - 1) * 20, r = (wide ? 62 * z : phone ? 24 : 40) * big;
    s.moon = [mx, my, r];
    s.grain = (art, gap, hard, own) => (dots ? T.press(art, gap * s.ratio, hard, own) : art);
    const strip = s.grain(T.stamp(256, h, s.ratio, (g) => { // the sky, printed once and laid side by side
      g.translate(-128, -h / 2);
      g.fillStyle = T.fade(g, 0, 0, 0, h, [[0, '#040405'], [0.45, '#0B0C0D'], [0.8, '#1C1F21'], [1, '#101112']]);
      g.fillRect(0, 0, 256, h);
    }, true), 4, 0.3, chance);
    c.save();
    c.scale(1 / s.ratio, 1 / s.ratio);
    c.fillStyle = c.createPattern(strip, 'repeat-x');
    c.fillRect(0, 0, w * s.ratio, h * s.ratio);
    c.restore();
    c.fillStyle = '#F2F5F6';
    for (let i = 0, many = look.stars === false ? 0 : w * h / (look.stars === 'many' ? 3600 : 13000); i < many; i++) { const x = chance() * w, y = chance() * h * 0.7, a = 0.5 + chance() * 1.1; c.globalAlpha = 0.3 + chance() * 0.7; T.shape(c, [[x - a, y], [x, y - a * (1 + chance())], [x + a * 0.8, y + 0.3], [x + 0.2, y + a]]); c.fill(); }
    c.globalAlpha = 1;

    const halo = s.grain(T.stamp(r * 8, r * 8, s.ratio, (g) => {
      g.fillStyle = '#000';
      g.fillRect(-r * 4, -r * 4, r * 8, r * 8);
      const glow = g.createRadialGradient(0, 0, r * 0.8, 0, 0, r * 4), a = 0.16 + 0.6 * now.lit;
      [[0, a], [0.12, a * 0.62], [0.4, a * 0.2], [0.72, 0]].forEach(([q, b]) => glow.addColorStop(q, `rgba(196,214,226,${b})`));
      g.fillStyle = glow;
      g.fillRect(-r * 4, -r * 4, r * 8, r * 8);
    }, true), 4, 0.55, chance);
    c.save();
    c.beginPath();
    c.arc(mx, my, r * 3.3, 0, T.TAU);
    c.clip();
    c.globalCompositeOperation = 'lighten';
    c.drawImage(halo, mx - r * 4, my - r * 4, r * 8, r * 8);
    c.restore();

    // trees far away, and the hill with the light on it
    for (let i = 0, many = phone ? 8 : 24; i < many; i++) {
      const x = (i + chance()) / many * w, out = Math.abs(x / w - 0.5) * 2, tall = h * (0.14 + 0.42 * out * (0.4 + chance() * 0.6));
      this.tree(c, x, low, (5 + chance() * 8) * z, tall, i % 3 ? '#15171A' : '#1E2124', chance, T);
    }
    const edge = [];
    for (let x = -20; x <= w + 20; x += 24) edge.push([x, this.ground(x, w, low, z)]);
    const hill = [...T.torn(edge, 4, chance, true), [w + 20, h + 20], [-20, h + 20]];
    T.cut(c, hill, '#08090A', null, 0, -1.8, 'rgba(206,218,226,.55)');
    for (let i = 0, many = w / (phone ? 3.4 : 5); i < many; i++) { // engraved lines, closer together where the moon shines
      const x = chance() < 0.5 ? mx + (chance() + chance() - 1) * w * 0.3 : chance() * w, down = chance() ** 2 * 46 * z, long = (14 + chance() * 46) * z, lit = Math.max(0.1, 1 - Math.abs(x - mx) / (w * 0.45)) * (0.35 + 0.65 * now.lit);
      c.fillStyle = `rgba(190,206,216,${(0.14 + 0.6 * lit) * (1 - down / (58 * z))})`;
      T.ink(c, [0, 1, 2, 3].map((k) => [x + k * long / 3, this.ground(x + k * long / 3, w, low, z) + 4 + down + k * 0.8]), 1.3, chance);
    }
    const trunks = phone ? [[-0.012, 30], [0.998, 24]] : wide ? [[0.008, 78], [0.062, 34], [1, 54]] : [[0, 40], [1.002, 30]];
    if (look.trunks) trunks.forEach(([x, thick]) => this.trunk(c, x * w, low + 30, thick * z, h * 1.1, x * w < mx ? 1 : -1, s, chance, T));
    s.gaps = phone ? [[0.13, 0.7], [0.87, 0.74]] : wide ? [[0.038, 0.66], [0.965, 0.6], [0.093, 0.73]] : [[0.035, 0.6], [0.965, 0.66]]; // dark places, where someone could stand

    s.disc = [0, 1, 2].map((k) => this.disc(r, now, k, s, T));
    s.clouds = (phone ? [[0.8, 0, 190], [0.42, 0.172, 200], [0.62, 0.592, 230]] : wide ? [[0.95, 0, 300], [0.5, 0.195, 420], [0.78, 0.36, 380], [0.42, 0.415, 400], [0.03, 0.34, 260]] : [[0.95, 0, 260], [0.55, 0.275, 340], [0.72, 0.6, 340], [0.34, 0.565, 320]]).concat(look.clouds === 'many' ? (phone ? [[0.2, 0.592, 190]] : wide ? [[0.66, 0.26, 300], [0.62, 0.79, 420], [0.86, 0.55, 300], [0.2, 0.8, 300]] : [[0.3, 0.27, 260], [0.9, 0.5, 260]]) : []).slice(0, look.clouds === false ? 0 : look.clouds === 'few' ? 2 : 99).map(([x, y, long], i) => ({ x: flip(x) * w, y: i ? y * h : my + r * 0.5, long: long * (phone ? 1 : z), i, art: this.cloud(long * (phone ? 1 : z), i, s, T) }));

    // The thicket. Few plants at a thin crescent, all of them at full moon. Each is one of ten cut-outs, turned and sized for its place.
    const full = phone ? 12 : Math.round(w / 48), thick = { few: 0.28, many: 1 }[look.plants] || 0.34 + 0.66 * now.lit, many = look.plants === false ? 0 : Math.round(full * thick), other = T.seeded(9), size = s.size = (phone ? 118 : 178) * z;
    s.cuts = Array.from({ length: phone ? 7 : 10 }, (_, i) => [0, 1, 2].map((k) => this.plant(size, i, k, s, T)));
    s.plants = Array.from({ length: full }, (_, i) => {
      const near = other() ** 1.5 * (wide ? 0.13 : 0.24), x = (phone || !wide && i % 6 === 0 ? other() : other() < 0.5 ? near : 1 - near) * w;
      return { x, i, cut: i % s.cuts.length, big: (0.5 + other() * 0.62) * (0.66 + 0.34 * thick), flip: other() < 0.5 ? -1 : 1, rank: other(), turn: other() * T.TAU, every: look.sprout === 'often' ? 5 + other() * 8 : 26 + other() * 30, lean: (other() - 0.5) * 0.24 };
    }).sort((a, b) => a.rank - b.rank).slice(0, many).sort((a, b) => b.big - a.big).map((p) => ({ ...p, y: this.ground(p.x, w, low, z) + 6 + (1 - p.big) * 16 * z }));
    s.glow = [0, 1, 2].map((k) => T.stamp(56, 56, s.ratio, (g) => { // a light that flew on while the picture was taken
      const own = T.seeded(70 + k);
      T.halo(g, 0, 0, 27, s.light[0], 0.7);
      g.fillStyle = s.light[1];
      T.shape(g, T.torn([[-4.5, -1.2], [0, -2.5], [4.5, -1.6], [5, 0.8], [0, 2.3], [-4, 1.7]], 1.3, own));
      g.fill();
    }));
    const lights = look.glows === false ? 0 : Math.round((phone ? 12 : 30) * ({ few: 0.25, many: 2 }[look.glows] || 0.35 + 0.65 * now.lit));
    s.lights = Array.from({ length: lights }, (_, i) => ({ i, x: other(), y: other(), fast: 0.5 + other(), turn: other() * T.TAU, size: 0.55 + other() * 0.6 }));
    s.disc = s.disc.map(T.slipped);
    s.cuts = s.cuts.map((three) => three.map(T.slipped));
  },
  /** How high the hill is. */
  ground(x, w, low, z) { return low - (30 + Math.sin(x / (w * 0.19) + 0.8) * 15 + Math.sin(x / 47) * 2.4 + Math.abs(x / w - 0.5) * 46) * z; },

  /** The moon as an old print, a ball that is lit from one side. At new moon a thin ring stays. */
  disc(r, now, k, s, T) {
    const own = T.seeded(11 + k), box = r * 2.2, turned = -0.32, away = Math.acos(Math.max(-1, Math.min(1, 2 * now.lit - 1))), lx = Math.sin(away) * (now.grows ? 1 : -1), lz = Math.cos(away); // grows on the right, as it is seen from the northern half of the earth
    const ball = s.grain(T.stamp(box, box, s.ratio, (g) => {
      const n = g.canvas.width, all = g.createImageData(n, n), d = all.data, pits = T.seeded(5), holes = Array.from({ length: 26 }, () => { const a = pits() * T.TAU, far = Math.sqrt(pits()) * 0.9; return [Math.cos(a) * far, Math.sin(a) * far, 0.03 + pits() ** 3 * 0.12]; });
      for (let py = 0, at = 0; py < n; py++) for (let px = 0; px < n; px++, at += 4) {
        const x = (px / s.ratio - box / 2) / r, y = (py / s.ratio - box / 2) / r, far = x * x + y * y, up = Math.sqrt(Math.max(0, 1 - far)), sx = x * Math.cos(turned) + y * Math.sin(turned);
        const light = Math.max(0, sx * lx + up * lz), sea = Math.max(0, Math.min(1, (T.mottle(x * 1.5 + 7.3, y * 1.5 + 2.2) - 0.47) * 5));
        let v = light ** 0.3 * (1.24 - 0.5 * sea + (T.mottle(x * 7 + 3, y * 7) - 0.5) * 0.5);
        for (const [hx, hy, hr] of holes) { const q = Math.hypot(x - hx, y - hy) / hr; if (q < 1.25) v += light * (q > 0.8 ? 0.22 : -0.16 + (x - hx) / hr * 0.2); }
        v = Math.max(0.085 + (far > 0.93 ? 0.42 : 0), v) * 255;
        d[at] = v * 0.97; d[at + 1] = v; d[at + 2] = v * 1.02; d[at + 3] = 255;
      }
      g.putImageData(all, 0, 0);
    }, true), 3, 0.45, own);
    return T.stamp(box, box, s.ratio, (g) => {
      T.shape(g, T.torn(Array.from({ length: 30 }, (_, i) => [Math.cos(i / 30 * T.TAU) * r, Math.sin(i / 30 * T.TAU) * r]), r * 0.028, own));
      g.clip();
      g.drawImage(ball, -box / 2, -box / 2, box, box);
    });
  },
  /** A long thin cloud, printed. It has holes, so the moon shines through. */
  cloud(long, seed, s, T) {
    const high = long * 0.17;
    const raw = T.stamp(long, high, s.ratio, (g) => {
      const w = g.canvas.width, h = g.canvas.height, all = g.createImageData(w, h);
      for (let y = 0, at = 0; y < h; y++) for (let x = 0; x < w; x++, at += 4) {
        const u = x / w * 2 - 1, v = y / h * 2 - 1, much = T.mottle(x / s.ratio / 70 + seed * 9, y / s.ratio / 9 + u * 2) * 1.5 - 0.28 - u * u * 0.7 - v * v * 0.75, tone = 62 + 110 * Math.max(0, 0.35 - v) * much;
        all.data[at] = tone; all.data[at + 1] = tone * 1.03; all.data[at + 2] = tone * 1.06;
        all.data[at + 3] = Math.max(0, Math.min(0.86, much * 1.7)) * 255;
      }
      g.putImageData(all, 0, 0);
    }, true);
    return [0, 1].map((k) => s.grain(raw, 3.6, 0.3, T.seeded(seed * 5 + k)));
  },
  /** A bare tree far away. */
  tree(c, x, y, thick, tall, color, chance, T) {
    const lean = (chance() - 0.5) * tall * 0.1, up = (q) => [x + lean * q + Math.sin(q * 5 + x) * thick * 0.25, y - tall * q];
    c.fillStyle = color;
    const one = [], other = [];
    for (let i = 0; i <= 10; i++) { const [a, b] = up(i / 10), half = thick / 2 * (1 - 0.72 * i / 10) * (i ? 1 : 1.7); one.push([a - half, b]); other.unshift([a + half, b]); }
    T.shape(c, T.torn([...one, ...other], 1.6, chance));
    c.fill();
    for (let i = 0; i < 9; i++) {
      const q = 0.34 + chance() * 0.64, way = i % 2 ? 1 : -1, long = tall * (0.06 + chance() * 0.13) * (1.3 - q), [a, b] = up(q), ex = a + way * long, ey = b - long * (0.5 + chance() * 0.6);
      T.ink(c, [[a, b], [a + way * long * 0.45, b - long * 0.2], [ex, ey]], Math.max(1, thick * 0.24), chance);
      T.ink(c, [[a + way * long * 0.45, b - long * 0.2], [a + way * long * 0.9, b - long * 0.1]], Math.max(0.8, thick * 0.14), chance);
    }
  },
  /** A large trunk at the edge, with engraved bark. light: the side the moon is on, 1 for the right */
  trunk(c, x, y, thick, tall, light, s, chance, T) {
    const box = thick * 2.4, seed = Math.round(x) + 50, half = (q) => thick / 2 * (1 - 0.2 * q + 0.75 * Math.max(0, 0.14 - q) * 5), bend = (q) => Math.sin(q * 4 + seed) * thick * 0.1;
    const bark = s.grain(T.stamp(box, tall, s.ratio, (g) => {
      const w = g.canvas.width, h = g.canvas.height, all = g.createImageData(w, h);
      for (let py = 0, at = 0; py < h; py++) {
        const q = 1 - py / h, mid = bend(q), wide = half(q);
        for (let px = 0; px < w; px++, at += 4) {
          const u = (px / s.ratio - box / 2 - mid) / wide, line = T.mottle(u * thick / 7 + seed + Math.sin(py / s.ratio / 37) * 0.5, py / s.ratio / 62), v = Math.max(0.02, 0.06 + Math.max(0, u * light + 0.25) ** 1.4 * (T.phone ? 0.6 : 0.9) * (line - 0.32) * 1.9);
          all.data[at] = v * 235; all.data[at + 1] = v * 246; all.data[at + 2] = v * 255; all.data[at + 3] = 255;
        }
      }
      g.putImageData(all, 0, 0);
    }, true), 3.4, 0.6, chance);
    const one = [], other = [];
    for (let i = 0; i <= 14; i++) { const q = i / 14; one.push([bend(q) - half(q), tall / 2 - tall * q]); other.unshift([bend(q) + half(q), tall / 2 - tall * q]); }
    c.save();
    c.translate(x, y - tall / 2);
    for (let i = 0; i < 4; i++) { // broken branches
      const q = 0.42 + i * 0.13 + chance() * 0.06, way = i % 2 ? light : -light, long = thick * (0.7 + chance() * 0.6), a = bend(q) + way * half(q) * 0.8, b = tall / 2 - tall * q;
      c.fillStyle = '#050606';
      T.ink(c, [[a, b], [a + way * long * 0.5, b - long * 0.22], [a + way * long, b - long * 0.62]], thick * 0.13, chance);
      c.fillStyle = 'rgba(190,206,216,.5)';
      if (way === light) T.ink(c, [[a, b - thick * 0.06], [a + way * long * 0.5, b - long * 0.22 - thick * 0.06], [a + way * long, b - long * 0.62]], 1.1, chance);
    }
    T.shape(c, T.torn([...one, ...other], 3, chance));
    c.clip();
    c.drawImage(bark, -box / 2, -tall / 2, box, tall);
    c.restore();
  },

  /** One of some plants that don't exist, cut out of printed paper. It grows upward from 0, 0, and the light falls on its right. */
  plant(tall, i, k, s, T) {
    const same = T.seeded(800 + i * 13), chance = T.seeded(801 + i * 13 + k), wide = tall * 1.3, high = tall * 1.16, kind = i % 5, tone = (v) => { const a = Math.round(v); return `rgb(${a},${Math.min(255, a + 4)},${Math.min(255, a + 8)})`; };
    /** A leaf along a bent line, with its veins. */
    const leaf = (g, x, y, a, long, fat, bend, gray, veins) => {
      const at = (q) => { const b = a + bend * q * q; return [x + Math.cos(b) * long * q, y + Math.sin(b) * long * q]; }, one = [], other = [];
      for (let j = 0; j <= 8; j++) { const q = j / 8, [px, py] = at(q), b = a + bend * q * q * 2, half = fat * Math.abs(Math.sin(Math.PI * Math.min(1, q * 0.94 + 0.05))) ** 0.8; one.push([px - Math.sin(b) * half, py + Math.cos(b) * half]); other.unshift([px + Math.sin(b) * half, py - Math.cos(b) * half]); }
      T.cut(g, T.torn([...one, ...other], Math.max(0.7, fat * 0.16), chance), tone(gray), `rgba(226,236,242,${gray / 260})`, -1.4, 1.6, 'rgba(0,0,0,.85)');
      if (!veins) return;
      g.fillStyle = 'rgba(6,8,10,.75)';
      T.ink(g, [0.04, 0.3, 0.55, 0.8, 0.95].map(at), Math.max(1, fat * 0.14), chance);
      for (let j = 1; j < veins; j++) { const q = j / veins * 0.86, [px, py] = at(q), b = a + bend * q * q * 2, half = fat * Math.sin(Math.PI * q) * 0.82; [-1, 1].forEach((way) => T.ink(g, [[px, py], [px + Math.cos(b + way * 0.95) * half * 1.1, py + Math.sin(b + way * 0.95) * half * 1.1]], 1.1, chance)); }
    };
    const stem = (g, points, thick, gray) => { g.fillStyle = 'rgba(0,0,0,.85)'; g.save(); g.translate(-1.4, 1.4); T.ink(g, points, thick * 1.25, chance); g.restore(); g.fillStyle = tone(gray); T.ink(g, points, thick, chance); g.fillStyle = 'rgba(236,244,248,.55)'; T.ink(g, points.map(([x, y]) => [x + thick * 0.28, y]), thick * 0.22, chance); };
    const up = -Math.PI / 2;
    const art = T.stamp(wide, high * 2, s.ratio, (g) => {
      if (kind === 0) { // a parasol of round seeds
        const head = [(same() - 0.5) * tall * 0.14, -tall * 0.6], n = 7 + i % 3;
        const arms = Array.from({ length: n }, (_, j) => { const a = up + (j / (n - 1) - 0.5) * 2.5 + (same() - 0.5) * 0.2, long = tall * (0.26 + same() * 0.14); return [head[0] + Math.cos(a) * long, head[1] + Math.sin(a) * long * 0.95, a, long]; });
        arms.forEach(([x, y, a, long]) => stem(g, [head, [head[0] + Math.cos(a + 0.3 * Math.sign(Math.cos(a))) * long * 0.5, head[1] + Math.sin(a) * long * 0.62], [x, y]], tall * 0.02, 128));
        stem(g, [[0, 4], [head[0] * 0.2, -tall * 0.3], head], tall * 0.042, 150);
        arms.forEach(([x, y], j) => { const r = tall * (0.03 + (j % 3) * 0.008); T.cut(g, T.torn(Array.from({ length: 9 }, (_, m) => [x + Math.cos(m / 9 * T.TAU) * r, y + Math.sin(m / 9 * T.TAU) * r * 1.15]), r * 0.3, chance), j % 2 ? s.light[2] : tone(214), '#F2F8FB', -1.4, 1.6, 'rgba(0,0,0,.85)'); g.fillStyle = 'rgba(8,12,15,.8)'; T.dot(g, x - r * 0.3, y + r * 0.3, r * 0.3); });
      } else if (kind === 1) { // a fern
        const bend = (same() - 0.5) * 0.9, at = (q) => [Math.sin(bend * q) * tall * 0.9 * q, -Math.cos(bend * q) * tall * 0.96 * q];
        for (let j = 15; j > 1; j--) { const q = j / 16, [x, y] = at(q), long = tall * 0.3 * Math.sin(Math.PI * (1 - q * 0.9)) ** 0.7; [-1, 1].forEach((way) => leaf(g, x, y, up + bend * q * 2 + way * (1.12 - q * 0.4), long, long * 0.13, way * -0.3, way > 0 ? 176 : 92)); }
        stem(g, [0, 0.25, 0.5, 0.75, 1].map(at), tall * 0.024, 190);
      } else if (kind === 2) { // swords with veins
        const n = 5;
        [0, 4, 1, 3, 2].forEach((j) => leaf(g, (j - 2) * tall * 0.02, 4, up + (j - 2) * 0.3 + (same() - 0.5) * 0.12, tall * (j === 2 ? 0.98 : 0.62 + same() * 0.24), tall * 0.062, (j - 2) * 0.24, 84 + j * 24, 9));
      } else if (kind === 3) { // fronds that end in a curl
        [0, 2, 1].forEach((j) => {
          const way = j - 1 || (i % 2 ? 1 : -1), long = tall * (j === 1 ? 0.84 : 0.52 + same() * 0.18), out = way * tall * (j === 1 ? 0.06 : 0.24), r = tall * (j === 1 ? 0.13 : 0.1), line = [[0, 4], [out * 0.2, -long * 0.45], [out * 0.75, -long * 0.85]];
          for (let m = 0; m <= 20; m++) { const a = m / 20 * T.TAU * 1.4, far = r * (1 - m / 24); line.push([out + way * (r - Math.cos(a) * far), -long - Math.sin(a) * far]); }
          stem(g, line, tall * 0.034, 110 + j * 34);
          for (let m = 1; m < 7; m++) { const q = m / 7.5; leaf(g, out * 0.55 * q * q * 1.3, -long * 0.9 * q, way > 0 ? Math.PI + 0.5 : -0.5, tall * 0.085, tall * 0.015, 0, 126); }
        });
      } else { // a lantern, with light inside
        const x = (same() - 0.5) * tall * 0.2, y = -tall * 0.72, r = tall * 0.13;
        leaf(g, 0, 2, up - 0.7, tall * 0.44, tall * 0.04, -0.4, 92, 6);
        leaf(g, 0, 2, up + 0.75, tall * 0.38, tall * 0.04, 0.4, 150, 6);
        stem(g, [[0, 4], [x * 0.1 - tall * 0.03, -tall * 0.35], [x, y + r]], tall * 0.034, 160);
        T.cut(g, T.torn(Array.from({ length: 16 }, (_, j) => { const a = j / 16 * T.TAU + up; return [x + Math.cos(a) * r * (0.9 - 0.25 * Math.sin(-a)), y + Math.sin(a) * r * 1.5]; }), r * 0.1, chance), tone(138), '#E8F1F6', -1.6, 1.8, 'rgba(0,0,0,.85)');
        for (let j = -2; j <= 2; j++) { g.fillStyle = Math.abs(j) < 2 ? s.light[1] : s.light[2]; const l = r * (1 - Math.abs(j) * 0.24); T.shape(g, T.torn([[x + j * r * 0.3 - r * 0.09, y + l * 0.8], [x + j * r * 0.27, y - l * 0.9], [x + j * r * 0.3 + r * 0.09, y + l * 0.75]], 1.4, chance)); g.fill(); }
      }
    }, true);
    return s.grain(art, 3.2, 0.3, chance);
  },

  move(c, w, h, t, s, T) {
    const step = Math.floor(t * this.pace), [mx, my, r] = s.moon, put = (art, x, y, wide, high, turn) => { c.save(); c.translate(x, y); c.rotate(turn || 0); c.drawImage(art, -wide / 2, -high / 2, wide, high); c.restore(); };
    const shake = T.seeded(Math.floor(step / 3));
    put(s.disc[T.pick(Math.floor(step / 2), 3)], mx + shake() * 0.8, my + shake() * 0.8, r * 2.2, r * 2.2);
    s.clouds.forEach((p) => { // pushed along by hand
      const hold = Math.floor((step + p.i) / 2);
      if (!(c.globalAlpha = T.shy(p, p.x, p.y, p.long * 0.8, p.long * 0.1))) return;
      put(p.art[T.pick(hold, 2)], p.x + Math.sin(hold * 0.018 + p.i * 2) * p.long * 0.14, p.y, p.long, p.long * 0.17);
    });

    c.globalAlpha = 1;

    // Rarely someone is there. They never look at you.
    const often = T.look.watchers === 'often', turn = Math.floor(t / (often ? 11 : 41)), at = often ? t % 11 - 3 : t % 41 - 24, open = at < 0 || at > 5 ? 0 : at < 0.3 || at > 4.7 || at > 2.6 && at < 2.9 ? 0.4 : 1;
    if (open && T.look.watchers) {
      const [x, y] = s.gaps[turn % s.gaps.length], e = 3.6 * s.z, own = T.seeded(T.pick(step, 3));
      c.fillStyle = '#F4F8FA';
      [-1, 1].forEach((way) => { const a = x * w + way * e * 1.9, b = y * h; T.shape(c, T.torn([[a - e, b + way * 0.5], [a, b - e * 0.7 * open], [a + e, b - way * 0.5], [a, b + e * 0.55 * open]], 0.8, own)); c.fill(); });
    }

    const SPROUT = [0.12, 0.45, 0.82, 1.14, 0.94, 1.03], SINK = [0.92, 0.66, 0.34, 0.1];
    s.plants.forEach((p) => { // stiff pieces of paper: a pose stands for three pictures. Now and then one goes down and another shoots up.
      const hold = Math.floor((step + p.i) / 3), left = (t + p.turn * 9) % p.every, since = Math.floor(left * this.pace), until = Math.ceil((p.every - left) * this.pace), grown = T.look.sprout === false ? 1 : since < SPROUT.length ? SPROUT[since] : until <= SINK.length ? SINK[SINK.length - until] : 1;
      const wide = s.size * 1.3, high = s.size * 2.32, tall = s.size * p.big, up = T.shy(p, p.x, p.y - tall * 0.5, tall * 0.7, tall * 0.9) * grown; // and it ducks where you read
      if (!up) return;
      c.save();
      c.translate(p.x, p.y);
      c.rotate(p.lean + (Math.sin(hold * 0.42 + p.turn) * 0.045 + Math.sin(hold * 0.13 + p.x / 300) * 0.03) * s.wild);
      c.scale(p.big * p.flip * (0.7 + 0.3 * up), p.big * up);
      c.drawImage(s.cuts[p.cut][T.pick(hold, 3, p.i)], -wide / 2, -high / 2, wide, high);
      c.restore();
    });
    s.lights.forEach((d) => {
      const hold = Math.floor((step + d.i) / 2) * 2 / this.pace, own = T.seeded(d.i * 97 + Math.floor((step + d.i) / 4)), size = 56 * d.size * (own() < 0.25 ? 0.6 : 1);
      const x = (d.x + Math.sin(hold * 0.11 * d.fast + d.turn) * 0.05 + hold * 0.003 * d.fast) % 1 * w, y = s.low - (30 + d.y * h * 0.36 + Math.sin(hold * 0.4 * d.fast + d.turn) * 20) * s.z;
      c.globalAlpha = (own() < 0.14 ? 0.25 : 1) * T.shy(d, x, y, 22, 16);
      put(s.glow[T.pick(step, 3, d.i)], x + own() * 3, y + own() * 3, size, size, Math.cos(hold * 0.4 * d.fast + d.turn) * 0.9);
    });
    c.globalAlpha = 1;
    T.dust(c, w, h, step, 'rgba(232,240,244,.5)');
  }
};
