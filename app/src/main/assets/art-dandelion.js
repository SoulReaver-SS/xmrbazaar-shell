// Dandelion: a meadow at night, drawn for this app. Dandelion++ is how a new Monero payment spreads through the network. It
// first goes along a stem, from one computer to the next, and only then in all directions, like the seeds. That way nobody
// can tell where it began.
var ART = {
  strength: 'meadow',

  still(c, w, h, s, T) {
    const chance = T.seeded(7), phone = T.phone;
    c.fillStyle = T.fade(c, 0, 0, 0, h, [[0, '#060A17'], [0.55, '#121D3A'], [0.86, '#2A3658'], [1, '#3B4467']]);
    c.fillRect(0, 0, w, h);
    T.stars(c, w, h * 0.7, w / 9, chance, 0.8);

    // the moon, with its darker spots: [from the middle, from the middle, size], all in parts of its radius
    const mx = w * (phone ? 0.8 : 0.885), my = h * 0.2, mr = phone ? 26 : 36;
    T.halo(c, mx, my, mr * 8, '190,208,255', 0.34);
    c.fillStyle = '#E8EDFA';
    T.dot(c, mx, my, mr);
    c.fillStyle = 'rgba(160,175,210,.35)';
    [[-0.3, -0.2, 0.24], [0.25, 0.3, 0.18], [0.35, -0.3, 0.12], [-0.1, 0.45, 0.1]].forEach(([x, y, r]) => T.dot(c, mx + x * mr, my + y * mr, r * mr));

    // three hills, the nearest last
    [['#1A2544', 0.80, 26], ['#111A33', 0.87, 20], ['#0A1124', 0.94, 14]].forEach(([color, at, high], n) => {
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(0, h);
      for (let x = 0; x <= w; x += 8) c.lineTo(x, h * at + Math.sin(x / (190 - n * 40) + n * 2) * high + Math.sin(x / 61 + n) * high * 0.25);
      c.lineTo(w, h);
      c.fill();
    });
    for (let i = 0; i < w / 5; i++) this.grass(c, chance() * w, h, chance);

    // the flowers: [across, down, size, has the wind already taken some seeds]
    const heads = phone ? [[0.13, 0.76, 46, 1], [0.9, 0.84, 34, 0], [0.02, 0.9, 26, 0]]
      : [[0.072, 0.5, 82, 1], [0.142, 0.72, 46, 0], [0.018, 0.75, 40, 0], [0.935, 0.63, 64, 0], [0.872, 0.81, 38, 1], [0.985, 0.82, 30, 0]];
    heads.forEach(([x, y, r, blown]) => this.flower(c, x * w, y * h, r, blown, h, chance, T));

    const other = T.seeded(21);
    s.seeds = T.look.seeds === false ? [] : Array.from({ length: Math.round(w / 38) }, (_, i) => ({ x: other(), y: other(), size: 0.35 + other() * 0.9, turn: other() * T.TAU, lit: i % 8 === 3 }));
  },
  grass(c, x, h, chance) {
    const tall = 18 + chance() * 58, bend = (chance() - 0.4) * 30;
    c.strokeStyle = 'rgba(' + (chance() < 0.25 ? '96,116,160' : '8,13,28') + ',.85)';
    c.lineWidth = 1 + chance() * 1.6;
    c.beginPath();
    c.moveTo(x, h + 4);
    c.quadraticCurveTo(x + bend * 0.2, h - tall * 0.6, x + bend, h - tall);
    c.stroke();
  },
  /** A stem, and a ball of seeds spread evenly over a sphere. Each seed is a thread with a small star of hairs at its end. */
  flower(c, x, y, r, blown, h, chance, T) {
    c.strokeStyle = T.fade(c, x - 3, 0, x + 3, 0, [[0, '#2B3850'], [1, '#7C8DB5']]);
    c.lineWidth = Math.max(2, r * 0.055);
    c.beginPath();
    c.moveTo(x + r * 0.3, h + 10);
    c.quadraticCurveTo(x + r * 0.34, (y + h) / 2, x, y);
    c.stroke();
    T.halo(c, x, y, r * 1.9, '170,192,255', 0.2);
    const many = Math.round(70 + r * 1.3);
    for (let i = 0; i < many; i++) {
      const z = 1 - 2 * (i + 0.5) / many, flat = Math.sqrt(1 - z * z), a = i * 2.39996, sx = flat * Math.cos(a), sy = flat * Math.sin(a); // 2.39996 is the golden angle
      if (blown && sx > 0.25 && sy < 0.35 && chance() < 0.85) continue;
      const clear = 0.16 + 0.4 * (z + 1) / 2, ex = x + sx * r * 0.76, ey = y + sy * r * 0.76;
      c.strokeStyle = `rgba(220,230,255,${clear})`;
      c.lineWidth = 0.7;
      c.beginPath();
      c.moveTo(x + sx * r * 0.13, y + sy * r * 0.13);
      c.lineTo(ex, ey);
      c.stroke();
      // Two directions at right angles to the thread, for the star.
      const long = Math.hypot(sx, sy) || 1, ux = -sy / long, uy = sx / long, vx = z * uy, vy = -z * ux;
      c.strokeStyle = `rgba(238,243,255,${clear * 0.8})`;
      c.lineWidth = 0.55;
      c.beginPath();
      for (let k = 0; k < 11; k++) {
        const p = Math.cos(k / 11 * T.TAU) * 0.2, q = Math.sin(k / 11 * T.TAU) * 0.2;
        c.moveTo(ex, ey);
        c.lineTo(x + (sx * 0.94 + ux * p + vx * q) * r, y + (sy * 0.94 + uy * p + vy * q) * r);
      }
      c.stroke();
    }
    c.fillStyle = '#6B5A48';
    T.dot(c, x, y, r * 0.12);
    c.fillStyle = 'rgba(255,235,205,.5)';
    T.dot(c, x - r * 0.03, y - r * 0.04, r * 0.045);
  },

  /** Seeds on the wind. One in eight is orange: that is the payment. */
  move(c, w, h, t, s, T) {
    s.seeds.forEach((d) => {
      const x = ((d.x + t * 0.012 * d.size) % 1.15 - 0.07) * w, up = (d.y * 0.95 + Math.sin(t * 0.35 * d.size + d.turn) * 0.03 - t * 0.004 * d.size) % 1;
      const long = 17 * d.size, color = d.lit ? '255,166,84' : '232,239,255';
      c.save();
      c.translate(x, (up < 0 ? up + 1 : up) * h);
      c.rotate(0.28 + Math.sin(t * 0.6 + d.turn) * 0.2);
      if (d.lit) T.halo(c, 0, -long * 0.9, long * 2.2, '255,140,50', 0.42);
      c.strokeStyle = `rgba(${color},${0.4 + 0.4 * d.size})`;
      c.lineWidth = 0.8;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(0, -long);
      for (let i = 0; i < 15; i++) {
        const a = -Math.PI * (0.06 + 0.88 * i / 14);
        c.moveTo(0, -long);
        c.quadraticCurveTo(Math.cos(a) * long * 0.35, -long + Math.sin(a) * long * 0.5, Math.cos(a) * long * 0.72, -long + Math.sin(a) * long * 0.52);
      }
      c.stroke();
      c.fillStyle = d.lit ? '#FFB066' : '#A79274';
      c.beginPath();
      c.ellipse(0, long * 0.12, long * 0.055, long * 0.16, 0, 0, T.TAU);
      c.fill();
      c.restore();
    });
  }
};
