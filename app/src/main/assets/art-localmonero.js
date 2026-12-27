// A tribute to LocalMonero, the market for trading Monero person to person, which closed in 2024. A map with pins in its colors,
// and its logo drawn anew. LocalMonero has nothing to do with this app.
var ART = {
  strength: 'map',

  still(c, w, h, s, T) {
    const chance = T.seeded(17), far = Math.hypot(w, h) / 2 + 60, xs = [], ys = [];
    c.fillStyle = '#0C1D34';
    c.fillRect(0, 0, w, h);
    c.save();
    c.translate(w / 2, h / 2);
    c.rotate(-0.21);
    for (let x = -far; x < far; x += 46 + chance() * 60) xs.push(x);
    for (let y = -far; y < far; y += 38 + chance() * 52) ys.push(y);
    for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) { // blocks between the streets, a few of them parks
      const kind = chance();
      c.fillStyle = kind < 0.07 ? '#123B3A' : kind < 0.5 ? '#0F2440' : '#11294A';
      T.rounded(c, xs[i] + 3, ys[j] + 3, xs[i + 1] - xs[i] - 6, ys[j + 1] - ys[j] - 6, 3);
      c.fill();
      if (kind > 0.3 && chance() < 0.7) for (let n = 0; n < 3; n++) { // houses
        c.fillStyle = 'rgba(120,175,240,.055)';
        c.fillRect(xs[i] + 7 + chance() * 24, ys[j] + 7 + chance() * 16, 8 + chance() * 20, 6 + chance() * 12);
      }
    }
    const line = (color, wide, points) => { c.strokeStyle = color; c.lineWidth = wide; T.shape(c, points, true); c.stroke(); };
    [3, 9, 15].forEach((i) => { // main roads
      if (xs[i] !== undefined) line('#1C3F6B', 11, [[xs[i], -far], [xs[i], far]]);
      if (ys[i] !== undefined) line('#1C3F6B', 11, [[-far, ys[i]], [far, ys[i]]]);
    });
    line('#1E4D88', 13, [[-far, far * 0.72], [far, -far * 0.5]]);
    c.strokeStyle = '#0B3566'; // the river
    c.lineWidth = 52;
    c.beginPath();
    c.moveTo(-far, -far * 0.12);
    c.bezierCurveTo(-far * 0.5, far * 0.2, -far * 0.1, -far * 0.3, far * 0.3, far * 0.12);
    c.bezierCurveTo(far * 0.6, far * 0.42, far * 0.8, far * 0.1, far, far * 0.24);
    c.stroke();
    c.strokeStyle = 'rgba(110,170,245,.12)';
    c.lineWidth = 2;
    c.stroke();
    c.restore();
    const shade = c.createRadialGradient(w / 2, h / 2, h * 0.2, w / 2, h / 2, w * 0.62);
    shade.addColorStop(0, 'rgba(10,24,43,.5)');
    shade.addColorStop(1, 'rgba(10,24,43,.05)');
    c.fillStyle = shade;
    c.fillRect(0, 0, w, h);
    // [across, down, size]
    s.pins = (T.phone ? [[0.13, 0.3, 20], [0.88, 0.42, 24], [0.1, 0.72, 22], [0.86, 0.9, 20]]
      : [[0.065, 0.3, 38], [0.165, 0.55, 26], [0.05, 0.78, 30], [0.19, 0.9, 22], [0.93, 0.25, 30], [0.845, 0.47, 24], [0.955, 0.64, 40], [0.86, 0.86, 28]])
      .map(([x, y, r], i) => ({ x: x * w, y: y * h, r, i }));
  },
  /** The blue hexagon with the coin and its long shadow. */
  logo(c, x, y, r, T) {
    c.save();
    T.shape(c, Array.from({ length: 6 }, (_, i) => [x + Math.cos(i * T.TAU / 6) * r, y + Math.sin(i * T.TAU / 6) * r]));
    c.clip();
    c.fillStyle = '#1565C0';
    c.fillRect(x - r, y - r, r * 2, r * 2);
    c.fillStyle = '#0D47A1';
    T.shape(c, [[x + r * 0.32, y - r * 0.32], [x + r * 1.6, y + r * 0.96], [x + r * 0.96, y + r * 1.6], [x - r * 0.32, y + r * 0.32]]);
    c.fill();
    c.restore();
    T.coin(c, x, y, r * 0.46, '#E3F2FD', '#1565C0');
  },

  move(c, w, h, t, s, T) {
    s.pins.forEach((p) => { // circles that spread on the ground below each pin
      const part = (t * 0.5 + p.i * 0.37) % 1;
      c.strokeStyle = `rgba(100,170,250,${0.55 * (1 - part)})`;
      c.lineWidth = 2;
      c.beginPath();
      c.ellipse(p.x, p.y + p.r * 1.42, p.r * (0.3 + part * 1.3), p.r * (0.12 + part * 0.5), 0, 0, T.TAU);
      c.stroke();
    });
    const turn = Math.floor(t / 3), part = t / 3 % 1, from = s.pins[turn % s.pins.length], to = s.pins[(turn * 3 + 2) % s.pins.length];
    if (from !== to && T.look.trades !== false) { // every three seconds two of them trade
      const mx = (from.x + to.x) / 2, my = Math.min(from.y, to.y) - 90, far = Math.min(1, part * 1.5), left = 1 - far;
      c.setLineDash([5, 7]);
      c.strokeStyle = `rgba(255,186,31,${part < 0.8 ? 0.55 : 0.55 * (1 - part) * 5})`;
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(from.x, from.y);
      c.quadraticCurveTo(mx, my, to.x, to.y);
      c.stroke();
      c.setLineDash([]);
      const x = left * left * from.x + 2 * left * far * mx + far * far * to.x, y = left * left * from.y + 2 * left * far * my + far * far * to.y;
      T.halo(c, x, y, 18, '255,200,80', 0.9);
      c.fillStyle = '#FFBA1F';
      T.dot(c, x, y, 4);
    }
    s.pins.forEach((p) => {
      const lift = Math.sin(t * 1.4 + p.i) * 2.5;
      c.fillStyle = '#0D47A1';
      T.shape(c, [[p.x - p.r * 0.42, p.y + p.r * 0.72 + lift], [p.x + p.r * 0.42, p.y + p.r * 0.72 + lift], [p.x, p.y + p.r * 1.42]]);
      c.fill();
      this.logo(c, p.x, p.y + lift, p.r, T);
    });
  }
};
