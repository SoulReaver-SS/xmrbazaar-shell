// Solarpunk: a collage of printed paper under a hard sun, where everything can be seen. Drawn for this app, after the ideas in "Lunarpunk
// and the Dark Side of the Cycle" by Rachel-Rose O'Leary and the film Rekt News made of it. Nothing is taken from either.
// It moves like a film made of cut-outs: a few drawings of each thing, made once, and another one goes up seven times a second.
var ART = {
  strength: 'collage',
  clear: true,
  pace: 7,
  solid: 1, // black has to be black here, so what lies behind text is drawn lighter instead

  still(c, w, h, s, T) {
    s.ratio = Math.min(s.ratio, 1.5); // print dots are coarse anyway, and a phone has less to draw
    const look = T.look, big = { small: 0.7, large: 1.38 }[look.sun_size] || 1;
    this.pace = { calm: 4, wild: 11 }[look.tempo] || 7;
    s.wild = { calm: 0.5, wild: 2 }[look.tempo] || 1;
    const chance = T.seeded(740), phone = T.phone, wide = s.wide = T.side >= 150, z = s.z = phone ? 0.66 : Math.min(1.25, Math.max(0.8, h / 900)), low = s.low = h * (phone ? 0.8 : 0.76), dots = T.look.dots !== false;
    const left = wide && look.sun_side === 'left', flip = (x) => (left ? 1 - x : x);
    s.sun = wide ? [flip(1 - T.side * (big > 1 || left ? 0.3 : 0.52) / w) * w, T.top + h * 0.15, 43 * z * big] : phone ? [w * (big > 1 ? 0.93 : 0.86), Math.max(h * (big > 1 ? 0.188 : 0.215), T.top + 32), 18 * Math.min(big, 1.22)] : [w - 92 + (big - 1) * 40, T.top + 148 - (big - 1) * 30, 27 * big];
    const sky = (stops, hard) => { // a strip of it, printed once and laid side by side
      const strip = T.stamp(256, h, s.ratio, (g) => {
        g.translate(-128, -h / 2);
        g.fillStyle = T.fade(g, 0, 0, 0, h, stops);
        g.fillRect(0, 0, 256, h);
      }, true);
      c.save();
      c.scale(1 / s.ratio, 1 / s.ratio);
      c.fillStyle = c.createPattern(dots ? T.press(strip, 4 * s.ratio, hard, chance) : strip, 'repeat-x');
      c.fillRect(0, 0, w * s.ratio, h * s.ratio);
      c.restore();
    };
    const land = () => T.cut(c, T.torn([[-20, low], [w * 0.3, low - 5], [w * 0.64, low + 4], [w + 20, low - 3], [w + 20, h + 20], [-20, h + 20]], 7, chance), 'rgba(226,226,225,.9)', '#FFFFFF', 0, -1.6, 'rgba(20,20,20,.5)');
    const paper = [[0, '#DCDCDB'], [0.3, '#E2E2E1'], [low / h, '#F1F1F0'], [Math.min(1, low / h + 0.01), '#EDEDEC'], [1, '#CFCFCE']];
    if (wide) { // black sky with bands of light on both sides, and the page lies on it as a torn sheet
      sky([[0, '#060606'], [0.3, '#0E0E0E'], [0.44, '#3A3A3A'], [0.475, '#FAFAFA'], [0.49, '#8A8A8A'], [0.5, '#141414'], [0.6, '#3C3C3C'], [0.66, '#F4F4F4'], [low / h, '#FFFFFF'], [low / h + 0.005, '#4A4A4A'], [1, '#141414']], 0.75);
      const x = T.side - 26, sheet = T.torn([[x, -40], [w - x, -40], [w - x + 5, h * 0.4], [w - x - 3, h + 40], [x + 4, h + 40], [x - 5, h * 0.55]], 9, chance);
      T.cut(c, sheet.map(([a, b]) => [a + (a < w / 2 ? -3.5 : 3.5) * (0.6 + chance() * 0.7), b]), '#FFFFFF', null, 0, 0); // where the top layer of the paper came off
      c.shadowColor = 'rgba(0,0,0,.35)';
      c.shadowBlur = 3 * s.ratio;
      T.shape(c, sheet);
      c.fillStyle = '#E9E9E8';
      c.fill();
      c.shadowBlur = 0;
      c.save();
      T.shape(c, sheet);
      c.clip();
      sky(paper, 0.2);
      land();
      c.restore();
    } else {
      sky(paper, 0.2);
      land();
    }
    if (wide) { // the sun's light on the black sky, in dots
      const [x, y, r] = s.sun, blaze = T.press(T.stamp(r * 11, r * 11, s.ratio, (g) => {
        const glow = g.createRadialGradient(0, 0, r, 0, 0, r * 5.5);
        [[0, 1], [0.18, 0.72], [0.45, 0.3], [1, 0]].forEach(([q, a]) => glow.addColorStop(q, `rgb(${a * 255},${a * 255},${a * 255})`));
        g.fillStyle = glow;
        g.fillRect(-r * 5.5, -r * 5.5, r * 11, r * 11);
      }, true), 4 * s.ratio, dots ? 0.8 : 0, chance);
      c.save();
      c.beginPath();
      c.rect(left ? 0 : w - T.side + 34, 0, T.side - 34, h);
      c.clip();
      c.globalCompositeOperation = 'lighten';
      c.drawImage(blaze, x - r * 5.5, y - r * 5.5, r * 11, r * 11);
      c.restore();
    }
    c.fillStyle = 'rgba(40,40,40,.28)';
    for (let i = 0; i < w * h / 9000; i++) c.fillRect(chance() * w, chance() * h, 0.6 + chance() * 1.3, 0.6 + chance()); // ink that missed

    const at = (x, y, size) => ({ x: x * w, y: y * h, size });
    const places = wide ? [at(0.036, 0.28, 150), at(0.075, 0.395, 100), at(0.03, 0.62, 170), at(0.955, 0.43, 170), at(0.985, 0.325, 90), at(0.94, 0.66, 120), at(0.44, 0.215, 120), at(0.78, 0.27, 140), at(0.6, 0.47, 130), at(0.8, 0.62, 110)] : phone ? [at(0.5, 0.205, 74), at(0.5, 0.605, 84), at(0.95, 0.69, 84)] : [at(0.38, 0.3, 130), at(0.66, 0.27, 110), at(0.96, 0.53, 150), at(0.33, 0.62, 120), at(0.72, 0.66, 130)];
    const often = { few: 0.4, many: 1 }, more = wide ? [at(0.965, 0.19, 90), at(0.045, 0.16, 120), at(0.9, 0.49, 90), at(0.86, 0.73, 110), at(0.47, 0.485, 90)] : phone ? [at(0.3, 0.178, 54), at(0.17, 0.6, 60)] : [at(0.5, 0.215, 90), at(0.82, 0.3, 80), at(0.52, 0.52, 80)];
    /** As many of them as were picked: none, a part, all, or some on top. */
    const some = (pick, usual, extra, few = 1) => (pick === false ? [] : pick === 'few' ? usual.slice(0, few) : pick === 'many' ? usual.concat(extra) : usual);
    s.clouds = some(look.clouds, places, more, wide ? 4 : 2).map((p) => (Math.abs(p.x / w - 0.5) > 0.38 ? { ...p, x: flip(p.x / w) * w } : p)).map((p, i) => ({ ...p, size: p.size * (phone ? 1 : z), i, art: this.cloud(p.size * (phone ? 1 : z), 300 + i * 11, p.x < s.sun[0] ? 1 : -1, wide && Math.abs(p.x / w - 0.5) > 0.4, s, T) }));
    s.eyes = some(look.eyes, ...(wide ? [[[0.044, 0.5, 52], [0.958, 0.56, 46]], [[0.052, 0.13, 36], [0.95, 0.745, 40], [0.87, 0.43, 34], [0.04, 0.72, 34], [0.7, 0.21, 30]]] : phone ? [[[0.73, 0.588, 21], [0.915, 0.592, 21]], [[0.1, 0.592, 17], [0.3, 0.592, 19]]] : [[[0.035, 0.53, 34], [0.52, 0.62, 34], [0.955, 0.66, 34]], [[0.24, 0.62, 26], [0.8, 0.56, 26], [0.45, 0.24, 26]]]))
      .map(([x, y, r], i) => ({ x: flip(x) * w, y: y * h, r: r * (phone ? 1 : z), i, look: [0, 0] })).map((e) => ({ ...e, art: this.eye(e.r, 90 + e.i, s, T) }));
    s.cubes = some(look.cubes, ...(wide ? [[[0.03, 0.865, 84], [0.083, 0.79, 44], [0.968, 0.84, 78]], [[0.07, 0.95, 56], [0.9, 0.8, 40], [0.925, 0.93, 62], [0.2, 0.815, 34], [0.62, 0.81, 36]]] : phone ? [[[0.16, 0.885, 46], [0.5, 0.85, 27], [0.87, 0.9, 40]], [[0.7, 0.845, 22], [0.33, 0.9, 30]]] : [[[0.05, 0.88, 74], [0.13, 0.81, 42], [0.9, 0.82, 46]], [[0.96, 0.92, 70], [0.5, 0.8, 34], [0.72, 0.83, 40]]]))
      .map(([x, y, size], i) => this.cube(flip(x) * w, y * h, size * (phone ? 1 : z), i, s, T));
    const r = s.sun[2];
    s.flames = Array.from({ length: 6 }, (_, i) => T.slipped(T.stamp(r * 7, r * 7, s.ratio, (g) => this.flames(g, r, i, T))));
    s.clouds.forEach((p) => { p.art = p.art.map(T.slipped); });
    s.eyes.forEach((e) => e.art.up.forEach((lids) => { lids.art = lids.art.map(T.slipped); }));
    s.cubes.forEach((b) => { b.glass = b.glass.map(T.slipped); b.black = b.black.map(T.slipped); });
  },

  /** Flames that curl like tongues around the disc, cut out of white paper, with a black sheet behind. */
  flames(c, r, k, T) {
    const same = T.seeded(50), chance = T.seeded(51 + k * 7), n = 21, pieces = [], wild = { calm: 0.55, wild: 1.5 }[T.look.flames] || 1, paper = { red: '#8E2A2B', orange: '#E9691F', gold: '#E0A41C' }[T.look.sun_color] || '#FFFFFF';
    for (let i = 0; i < n; i++) {
      const a = (i + (same() - 0.5) * 0.5) / n * T.TAU, long = r * (0.5 + same() * 1.05) * (1 + (chance() * 0.44 - 0.22) * wild) * (wild > 1 ? 1.28 : wild < 1 ? 0.72 : 1), half = r * (0.13 + same() * 0.07), turn = (same() < 0.72 ? 1 : -1) * (0.16 + same() * 0.16), lick = chance() * T.TAU, one = [], other = [];
      for (let j = 0; j <= 9; j++) { // along the flame, which bends more the further out it gets
        const q = j / 9, far = r * 0.86 + (long + r * 0.14) * q, b = a + turn * q * q + Math.sin(q * 5.2 + lick) * 0.085 * wild * q, wide = half * (1 - q) ** 0.8 * (1 + 0.35 * Math.sin(q * 7 + lick)) + 0.25;
        one.push([Math.cos(b) * far - Math.sin(b) * wide, Math.sin(b) * far + Math.cos(b) * wide]);
        other.unshift([Math.cos(b) * far + Math.sin(b) * wide, Math.sin(b) * far - Math.cos(b) * wide]);
      }
      pieces.push(T.torn(one.concat(other), 0.9, chance));
    }
    const disc = T.torn(Array.from({ length: 28 }, (_, i) => { const a = i / 28 * T.TAU; return [Math.cos(a) * r, Math.sin(a) * r]; }), r * 0.035, chance);
    const loose = [0, 1].map(() => { const a = chance() * T.TAU, far = r * (1.9 + chance() * 0.7), x = Math.cos(a) * far, y = Math.sin(a) * far, l = r * 0.16; return T.torn([[x, y], [x + Math.cos(a + 0.5) * l, y + Math.sin(a + 0.5) * l], [x + Math.cos(a) * l * 2.4, y + Math.sin(a) * l * 2.4], [x + Math.cos(a - 0.6) * l, y + Math.sin(a - 0.6) * l]], 1, chance); }); // sparks
    c.lineJoin = 'round';
    c.fillStyle = c.strokeStyle = '#0B0B0B';
    c.lineWidth = r * 0.2;
    c.save();
    c.translate(r * 0.05, r * 0.08);
    [...pieces, disc].forEach((p) => { T.shape(c, p); c.fill(); c.stroke(); });
    c.restore();
    c.fillStyle = paper;
    [...pieces, disc, ...loose].forEach((p) => { T.shape(c, p); c.fill(); });
    c.fillStyle = 'rgba(60,60,60,.55)';
    for (let i = 0; i < 3; i++) { const from = chance() * T.TAU, far = r * (0.9 - i * 0.045); T.ink(c, Array.from({ length: 12 }, (_, j) => [Math.cos(from + j * 0.13) * far, Math.sin(from + j * 0.13) * far]), 0.9, chance); }
  },

  /** A cloud cut out of an old print: round heaps with the light on one side, flat below. */
  cloud(wide, seed, light, black, s, T) {
    const chance = T.seeded(seed), n = 6 + Math.floor(chance() * 3), high = wide * 0.5;
    const heaps = Array.from({ length: n }, (_, i) => { const q = (i + 0.5) / n, r = wide * (0.09 + 0.12 * Math.abs(Math.sin(q * Math.PI)) ** 0.8) * (0.8 + chance() * 0.45); return [(q - 0.5) * wide * 0.8, -r * (0.2 + chance() * 0.6) * (0.4 + Math.sin(q * Math.PI)), r]; });
    for (let i = 0; i < 9; i++) { const q = chance(); heaps.push([(q - 0.5) * wide * 0.74, -wide * 0.16 * Math.sin(q * Math.PI) * (0.4 + chance()), wide * (0.035 + chance() * 0.055)]); }
    const edge = [];
    for (let i = 0; i <= 40; i++) { // the outline of all heaps together
      const x = (i / 20 - 1) * wide * 0.5;
      let y = -1;
      heaps.forEach(([hx, hy, r]) => { if (Math.abs(x - hx) < r) y = Math.min(y, hy - Math.sqrt(r * r - (x - hx) ** 2)); });
      edge.push([x, y]);
    }
    for (let i = 8; i > 0; i--) edge.push([(i / 4.5 - 1) * wide * 0.5, 2 + chance() * wide * 0.035]);
    const relief = T.stamp(wide * 1.16, high * 2, s.ratio, (g) => {
      const w = g.canvas.width, h = g.canvas.height, all = g.createImageData(w, h);
      for (let py = 0, at = 0; py < h; py++) for (let px = 0; px < w; px++, at += 4) {
        const x = px / s.ratio - wide * 0.58, y = py / s.ratio - high;
        let sum = 0.001, nx = 0, ny = 0;
        for (const [hx, hy, r] of heaps) { const dx = (x - hx) / r, dy = (y - hy) / r, up = 1 - dx * dx - dy * dy; if (up > 0) { const much = up * up * r; sum += much; nx += dx * much; ny += dy * much; } }
        const v = 255 * Math.max(0.1, Math.min(1, (black ? 0.72 : 0.82) + 0.42 * (nx * light - ny) / sum + (T.mottle(x / 11 + seed, y / 8) - 0.5) * 0.55 - Math.max(0, y / high + 0.2) * (black ? 1.1 : 0.7)));
        all.data[at] = all.data[at + 1] = all.data[at + 2] = v;
        all.data[at + 3] = 255;
      }
      g.putImageData(all, 0, 0);
    }, true);
    return [0, 1, 2].map((k) => T.stamp(wide * 1.16, high * 2, s.ratio, (g) => {
      const again = T.seeded(seed * 7 + k), points = T.torn(edge, 2, again), print = T.look.dots === false ? relief : T.press(relief, 3.2 * s.ratio, 0.55, again);
      T.cut(g, points, '#fff', null, 2.5, 3.5, black ? '#050505' : 'rgba(8,8,8,.45)');
      g.save();
      g.clip();
      g.drawImage(print, -wide * 0.58, -high, wide * 1.16, high * 2);
      g.restore();
      g.strokeStyle = '#fff';
      g.lineWidth = 1.3;
      g.stroke();
    }));
  },

  /** An eye out of an old print. Three ways the lids can stand, two drawings of each, and the iris to slide around behind them. */
  eye(r, seed, s, T) {
    const lids = (open) => [Array.from({ length: 15 }, (_, i) => { const q = i / 14; return [(q * 2 - 1) * r, -(Math.abs(Math.sin(q * Math.PI)) ** 0.8) * r * (0.5 * open - 0.16 * (1 - open)) * (1.12 - 0.3 * q) + (q - 0.3) * r * 0.06]; }), Array.from({ length: 15 }, (_, i) => { const q = i / 14; return [(q * 2 - 1) * r, Math.abs(Math.sin(q * Math.PI)) ** 1.1 * r * 0.27 * (0.6 + 0.4 * open) + (q - 0.3) * r * 0.06]; })];
    const dots = T.look.dots !== false;
    return {
      iris: [0, 1].map((k) => { const chance = T.seeded(seed + k * 5), a = T.stamp(r, r, s.ratio, (g) => {
        const i = r * 0.37;
        g.fillStyle = '#5E5E5E';
        T.shape(g, T.torn(Array.from({ length: 20 }, (_, j) => [Math.cos(j / 20 * T.TAU) * i, Math.sin(j / 20 * T.TAU) * i]), 0.8, chance));
        g.fill();
        g.strokeStyle = '#0C0C0C';
        g.lineWidth = r * 0.045;
        g.stroke();
        for (let j = 0; j < 34; j++) { const b = (j + chance()) / 34 * T.TAU, from = i * (0.42 + chance() * 0.2), to = i * (0.75 + chance() * 0.25); g.fillStyle = j % 3 ? '#D8D8D8' : '#1A1A1A'; T.ink(g, [[Math.cos(b) * from, Math.sin(b) * from], [Math.cos(b + 0.04) * (from + to) / 2, Math.sin(b + 0.04) * (from + to) / 2], [Math.cos(b) * to, Math.sin(b) * to]], r * 0.024, chance); }
        g.fillStyle = '#050505';
        T.dot(g, 0, 0, i * 0.47);
        g.fillStyle = '#fff';
        T.shape(g, T.torn([[i * 0.1, -i * 0.5], [i * 0.44, -i * 0.42], [i * 0.36, -i * 0.12], [i * 0.14, -i * 0.2]], 1, chance));
        g.fill();
      }); return a; }),
      up: [0, 0.5, 1].map((open) => { const [above, below] = lids(open), hole = [...above, ...below.slice().reverse()]; return { hole, art: [0, 1].map((k) => {
        const chance = T.seeded(seed * 3 + k);
        let skin = T.stamp(r * 3, r * 2.4, s.ratio, (g) => {
          const piece = T.torn(Array.from({ length: 24 }, (_, j) => { const b = j / 24 * T.TAU; return [Math.cos(b) * r * 1.26, Math.sin(b) * r * (Math.sin(b) < 0 ? 0.84 : 0.6) - r * 0.02]; }), r * 0.1, chance);
          T.cut(g, piece, T.fade(g, 0, -r * 0.9, 0, r * 0.7, [[0, '#8A8A8A'], [0.25, '#D6D6D6'], [0.42, '#777777'], [0.6, '#B9B9B9'], [1, '#EDEDED']]), null, 2.5, 3.5);
          g.save();
          g.clip();
          for (let j = 0; j < 6; j++) { g.fillStyle = `rgba(20,20,20,${0.5 - j * 0.06})`; T.ink(g, above.map(([x, y], m) => [x * (1 + j * 0.03), y - r * (0.14 + j * 0.055) * Math.abs(Math.sin(m / 14 * Math.PI)) ** 0.6 - j]), r * 0.022, chance); } // folds above the lid
          for (let j = 0; j < 4; j++) { g.fillStyle = 'rgba(20,20,20,.35)'; T.ink(g, below.slice(2, 13 - j).map(([x, y]) => [x, y + r * (0.1 + j * 0.06)]), r * 0.018, chance); }
          g.restore();
        }, true);
        if (dots) skin = T.press(skin, 3 * s.ratio, 0.5, chance);
        const g = skin.getContext('2d');
        g.globalCompositeOperation = 'destination-out';
        T.shape(g, hole);
        if (open) g.fill();
        g.globalCompositeOperation = 'source-over';
        g.fillStyle = 'rgba(0,0,0,.32)'; // the lid throws a shadow on the eye
        if (open) { T.shape(g, [...above, ...above.slice().reverse().map(([x, y]) => [x, Math.min(y + r * 0.14 * open, r * 0.2)])]); g.fill(); }
        g.fillStyle = '#080808';
        T.ink(g, above, r * 0.1, chance);
        T.ink(g, below, r * 0.04, chance);
        for (let j = 1; j < 14; j++) { // lashes, which hang down while it is closed
          const [x, y] = above[j], q = j / 14 - 0.45, long = r * (0.2 + chance() * 0.14), up = open ? -1 : 1, bx = x + q * long * 1.6, by = y + up * long * (open ? 0.85 : 0.75);
          T.ink(g, [[x, y], [(x + bx) / 2 + q * 2, (y + by) / 2 - up], [bx, by]], r * 0.05, chance);
        }
        return skin;
      }) }; })
    };
  },

  /** A block that is glass, and the same one while it is still black. The shadow says what time it is. */
  cube(x, y, size, i, s, T) {
    const d = size * 0.34, m = size / 2, front = [[-m, m], [m, m], [m, -m], [-m, -m]], top = [[-m, -m], [m, -m], [m - d, -m - d * 0.72], [-m - d, -m - d * 0.72]], side = [[-m, m], [-m, -m], [-m - d, -m - d * 0.72], [-m - d, m - d * 0.72]], box = size * 2.1, dots = T.look.dots !== false;
    const along = (a, b, parts = 5) => Array.from({ length: parts + 1 }, (_, j) => [a[0] + (b[0] - a[0]) * j / parts, a[1] + (b[1] - a[1]) * j / parts]);
    const edges = (g, color, wide, chance) => { g.fillStyle = color; [[front[0], front[1]], [front[1], front[2]], [front[2], front[3]], [front[3], front[0]], [top[1], top[2]], [top[2], top[3]], [top[3], top[0]], [side[2], side[3]], [side[3], side[0]]].forEach(([a, b]) => T.ink(g, along(a, b), wide, chance)); };
    const all = (glass) => [0, 1, 2].map((k) => {
      const chance = T.seeded(i * 50 + k + 400), whole = T.torn([side[3], side[2], top[2], front[2], front[1], front[0]], 1.3, chance);
      let a = T.stamp(box, box, s.ratio, (g) => {
        g.save();
        T.shape(g, whole);
        g.clip();
        if (glass) {
          g.fillStyle = T.fade(g, -m, -m, m, m, [[0, 'rgba(255,255,255,.96)'], [0.3, 'rgba(196,196,196,.8)'], [0.46, 'rgba(244,244,244,.9)'], [0.5, 'rgba(120,120,120,.8)'], [0.62, 'rgba(232,232,232,.85)'], [1, 'rgba(168,168,168,.85)']]);
          g.fillRect(-box, -box, box * 2, box * 2);
          [[top, 'rgba(255,255,255,.75)'], [side, 'rgba(90,90,90,.45)']].forEach(([p, color]) => { T.shape(g, p); g.fillStyle = color; g.fill(); });
          g.fillStyle = 'rgba(30,30,30,.4)'; // the edges behind, seen through it
          [[[m - d, m - d * 0.72], side[3]], [[m - d, m - d * 0.72], top[2]], [[m - d, m - d * 0.72], front[1]]].forEach(([p, q]) => T.ink(g, along(p, q), 1.1, chance));
        } else {
          g.fillStyle = '#121212';
          g.fillRect(-box, -box, box * 2, box * 2);
          T.shape(g, top);
          g.fillStyle = '#585858';
          g.fill();
          for (let j = 0; j < size * 14; j++) { g.fillStyle = `rgba(255,255,255,${chance() * 0.5})`; g.fillRect((chance() - 0.5) * box, (chance() - 0.5) * box, 1.2, 1.2); }
        }
        g.restore();
      }, true);
      if (dots) a = T.press(a, 3.2 * s.ratio, glass ? 0.4 : 0.25, chance);
      edges(a.getContext('2d'), glass ? 'rgba(12,12,12,.9)' : '#000', Math.max(1.5, size * 0.035), chance);
      if (glass) { const g = a.getContext('2d'); g.fillStyle = '#fff'; T.ink(g, along([-m * 0.78, -m * 0.72], [-m * 0.78, m * 0.1]), size * 0.05, chance); }
      return a;
    });
    const now = new Date(), away = { short: 0.6, long: 6.5 }[T.look.shade] || Math.abs(now.getHours() + now.getMinutes() / 60 - 13), long = size * Math.min(4.2, 0.5 + away * 0.45), way = x > s.sun[0] ? 1 : -1;
    return { x, y, i, size, box, glass: all(true), black: all(false), shadow: T.torn([[-m - d, 0], [m, d * 0.5], [m + way * long, d * 0.5 + long * 0.13], [-m - d + way * long, long * 0.13]], 1.6, T.seeded(i)) };
  },

  move(c, w, h, t, s, T) {
    const step = Math.floor(t * this.pace), [x, y, r] = s.sun;
    // Beams that turn with the sun, a little at each step.
    const beams = new Path2D(), turning = T.look.beams === 'turn';
    const uneven = T.seeded(turning ? T.pick(step, 4) : 0), far = Math.hypot(w, h);
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * T.TAU + (turning ? step * 0.0035 * s.wild : 0) + (uneven() - 0.5) * 0.02, wide = 0.05 + (i * 5 % 7) * 0.011;
      beams.moveTo(x, y);
      beams.lineTo(x + Math.cos(a - wide) * far, y + Math.sin(a - wide) * far);
      beams.lineTo(x + Math.cos(a + wide) * far, y + Math.sin(a + wide) * far);
    }
    const shine = (from, to, color) => { if (!T.look.beams) return; c.save(); c.beginPath(); c.rect(from, 0, to - from, s.low - 6); c.clip(); c.fillStyle = color; c.fill(beams); c.restore(); }, rim = s.wide ? T.side - 26 : 0;
    shine(rim, w - rim, 'rgba(255,255,255,.4)');
    if (rim) { shine(0, rim - 4, 'rgba(255,255,255,.17)'); shine(w - rim + 4, w, 'rgba(255,255,255,.17)'); }
    const put = (art, px, py, pw, ph, turn) => { c.save(); c.translate(px, py); c.rotate(turn || 0); c.drawImage(art, -pw / 2, -ph / 2, pw, ph); c.restore(); };
    s.clouds.forEach((p) => { // each holds its pose for a moment, then it slides and tilts
      const hold = Math.floor((step + p.i * 2) / 3), wide = p.size;
      if (!(c.globalAlpha = T.shy(p, p.x, p.y - wide * 0.1, wide * 0.8, wide * 0.3))) return;
      put(p.art[T.pick(Math.floor((step + p.i) / 2), 3)], p.x + Math.sin(hold * 0.05 + p.i * 2) * wide * 0.16, p.y + Math.sin(hold * 0.11 + p.i) * 3 * s.wild, wide * 1.16, wide, Math.sin(hold * 0.37 + p.i * 3) * 0.022 * s.wild);
    });
    c.globalAlpha = 1;
    put(s.flames[T.pick(step, 6)], x, y, r * 7, r * 7);

    // Each eye opens in its turn, for some seconds, and looks at you.
    s.eyes.forEach((e) => {
      const many = s.eyes.length * 8, at = (t + e.i * 8 + 1) % many, up = at < 0.3 ? 1 : at < 9 ? (at > 4 && at < 4.3 ? 0 : 2) : at < 9.3 ? 1 : 0, lids = e.art.up[up], hold = Math.floor((step + e.i) / 2);
      const ex = e.x + Math.sin(hold * 0.03 + e.i * 2) * 7, ey = e.y + Math.sin(hold * 0.06 + e.i) * 4, to = T.look.gaze && T.finger || (T.look.gaze ? [w / 2, h / 2] : [ex + 200 * Math.sin(Math.floor(t / 2.2) * 2.4 + e.i), ey + 60 * Math.cos(Math.floor(t / 2.2) * 1.7)]), far = Math.hypot(to[0] - ex, to[1] - ey) || 1, near = Math.min(1, far / 120);
      e.look = e.look.map((v, k) => v + ((to[k] - [ex, ey][k]) / far * near - v) * 0.5); // in two or three jumps
      c.save();
      c.globalAlpha = T.shy(e, e.x, e.y, e.r * 2.4, e.r * 1.4);
      c.translate(ex, ey);
      c.rotate(Math.sin(hold * 0.21 + e.i) * 0.02 * s.wild);
      if (up) {
        c.save();
        T.shape(c, lids.hole);
        c.fillStyle = '#F4F4F3';
        c.fill();
        c.clip();
        c.drawImage(e.art.iris[T.pick(hold, 2)], e.look[0] * e.r * 0.42 - e.r / 2, e.look[1] * e.r * 0.15 - e.r * 0.54, e.r, e.r);
        c.restore();
      }
      c.drawImage(lids.art[T.pick(hold, 2)], -e.r * 1.5, -e.r * 1.2, e.r * 3, e.r * 2.4);
      c.restore();
    });

    // Every 40 seconds the black block is wiped clear in a few strokes, and the next one turns black.
    const many = s.cubes.length, turn = Math.floor(t / 40), wipe = Math.min(1, Math.floor(t % 40 / 2 * 9) / 9);
    s.cubes.forEach((b) => {
      const was = turn % many === b.i, will = (turn + 1) % many === b.i && many > 1, black = was ? 1 - wipe : will ? wipe : 0, half = b.box / 2, hold = Math.floor((step + b.i) / 2), up = Math.round(Math.sin(hold * 0.16 + b.i * 2) * 3) + b.size * 0.18;
      c.save();
      c.globalAlpha = T.shy(b, b.x, b.y - b.size * 0.6, b.size * 1.3, b.size * 1.4);
      c.translate(b.x, b.y);
      T.shape(c, b.shadow);
      c.fillStyle = `rgba(10,10,10,${0.3 + 0.35 * black})`;
      c.fill();
      c.translate(0, -up - b.size * 0.4);
      c.rotate(Math.sin(hold * 0.13 + b.i * 2) * 0.05 * s.wild);
      const k = T.pick(hold, 3, b.i);
      if (black < 1) c.drawImage(b.glass[k], -half, -half, b.box, b.box);
      if (black > 0) {
        c.beginPath();
        if (was) c.rect(-half + b.box * (1 - black), -half, b.box, b.box); else c.rect(-half, -half, b.box * black, b.box);
        c.clip();
        c.drawImage(b.black[k], -half, -half, b.box, b.box);
      }
      c.restore();
    });
    T.dust(c, w, h, step, 'rgba(20,20,20,.5)');
  }
};
