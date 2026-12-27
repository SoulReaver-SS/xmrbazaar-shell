// Sovereign Individual, after the idea of the book from 1997: the old institutions sink into the fog, and people deal with each
// other as equals, on a net that nobody owns. The person on the rock is modeled on a painting by Caspar David Friedrich from
// 1818, long in the public domain. All of it is drawn for this app, and nothing is taken from the book.
var ART = {
  strength: 'view',

  still(c, w, h, s, T) {
    const chance = T.seeded(1997), phone = T.phone;
    c.fillStyle = T.fade(c, 0, 0, 0, h, [[0, '#0B1322'], [0.3, '#1B2C47'], [0.5, '#5A5A6E'], [0.6, '#B5855E'], [0.66, '#D9AD75'], [1, '#4A5165']]);
    c.fillRect(0, 0, w, h);
    T.halo(c, w * (phone ? 0.62 : 0.72), h * 0.6, h * 0.75, '255,214,150', 0.85); // the sun, behind the fog
    T.stars(c, w, h * 0.36, w / 11, chance, 0.6);
    this.ridge(c, w, h, h * 0.63, h * 0.12, '#6F6B7C', chance, 9);
    this.ridge(c, w, h, h * 0.7, h * 0.09, '#565B70', chance, 8);
    for (let i = 0; i < 14; i++) this.bank(c, chance() * w, h * (0.66 + chance() * 0.1), w * (0.16 + chance() * 0.16), '214,186,164', 0.42, T);
    if (phone) this.dome(c, w * 0.86, h * 0.8, 0.62, 0.08, '#4A5168', '#363C52', T);
    else {
      this.dome(c, w * 0.915, h * 0.73, 1.12, 0.085, '#4B5269', '#343B52', T);
      this.temple(c, w * 0.838, h * 0.885, 1, -0.12, '#6C7086', '#3F465C', T);
    }
    c.fillStyle = T.fade(c, 0, h * 0.72, 0, h, [[0, 'rgba(112,112,130,0)'], [0.4, 'rgba(100,104,124,.62)'], [1, '#3D4559']]);
    c.fillRect(0, h * 0.72, w, h);

    // where the person stands, and how tall
    s.me = phone ? [w * 0.2, h * 0.66, h * 0.15] : [w * 0.115, h * 0.565, h * 0.185];
    this.rock(c, s.me[0], s.me[1], w * (phone ? 0.3 : 0.155), h, chance, T);

    s.points = [];
    s.links = [];
    if (T.look.net !== false) this.net(w, h, s, chance, T);
    const other = T.seeded(8);
    s.fog = Array.from({ length: phone ? 8 : 15 }, () => [other(), 0.75 + other() * 0.27, 0.14 + other() * 0.15, 0.3 + other() * 0.8]);
  },
  /** Points in the sky that keep their distance, each tied to its three nearest. */
  net(w, h, s, chance, T) {
    const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    for (let i = 0; i < (T.phone ? 16 : 44); i++) {
      let p, tries = 0;
      do p = [chance() * w, h * (0.075 + chance() * (T.phone ? 0.42 : 0.36))]; while (tries++ < 30 && s.points.some((q) => apart(p, q) < (T.phone ? 52 : 96)));
      s.points.push([...p, chance() * T.TAU, i % 11 === 5]);
    }
    s.points.forEach((a, i) => s.points.map((b, j) => [apart(a, b), j]).sort((x, y) => x[0] - y[0]).slice(1, 4).forEach(([far, j]) => {
      if (far < (T.phone ? 120 : 215) && !s.links.some((l) => l[0] === j && l[1] === i)) s.links.push([i, j, chance()]);
    }));
  },
  /** A mountain range. */
  ridge(c, w, h, y, high, color, chance, step) {
    const shift = chance() * 9;
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(0, h);
    for (let x = 0; x <= w + step; x += step) c.lineTo(x, y - Math.abs(Math.sin(x / (w * 0.11) + shift)) * high - Math.abs(Math.sin(x / (w * 0.037) + shift * 2)) * high * 0.35 - chance() * high * 0.12);
    c.lineTo(w, h);
    c.fill();
  },
  /** A flat bank of fog. */
  bank(c, x, y, r, color, a, T) {
    c.save();
    c.translate(x, y);
    c.scale(1, 0.2);
    T.halo(c, 0, 0, r, color, a);
    c.restore();
  },
  /** An old temple, leaning, with two broken columns. */
  temple(c, x, y, z, tilt, color, dark, T) {
    c.save();
    c.translate(x, y);
    c.rotate(tilt);
    c.scale(z, z);
    c.fillStyle = color;
    T.shape(c, [[-96, -88], [0, -128], [96, -88]]);
    c.fill();
    c.fillRect(-100, -88, 200, 12);
    c.fillStyle = dark;
    T.shape(c, [[-74, -91], [0, -119], [74, -91]]);
    c.fill();
    [0, 0, 26, 0, 0, 58].forEach((broken, i) => {
      const a = -88 + i * 33, t = -76 + broken;
      c.fillStyle = T.fade(c, a, 0, a + 15, 0, [[0, dark], [0.4, color], [1, dark]]);
      T.shape(c, broken ? [[a, t + 7], [a + 5, t], [a + 9, t + 6], [a + 15, t + 2], [a + 15, 60], [a, 60]] : [[a - 2, t], [a + 17, t], [a + 15, t + 6], [a + 15, 60], [a, 60], [a, t + 6]]);
      c.fill();
    });
    c.restore();
  },
  /** A parliament with a dome and a torn flag. */
  dome(c, x, y, z, tilt, color, dark, T) {
    const round = T.fade(c, -60, 0, 60, 0, [[0, color], [0.35, color], [1, dark]]);
    c.save();
    c.translate(x, y);
    c.rotate(tilt);
    c.scale(z, z);
    c.fillStyle = round;
    c.beginPath();
    c.moveTo(-50, -70);
    c.bezierCurveTo(-50, -118, -24, -140, 0, -142);
    c.bezierCurveTo(24, -140, 50, -118, 50, -70);
    c.fill();
    c.fillRect(-56, -72, 112, 8);
    c.fillRect(-7, -160, 14, 20);
    c.beginPath();
    c.arc(0, -160, 8, Math.PI, 0);
    c.fill();
    c.strokeStyle = dark;
    c.lineWidth = 1.4;
    c.beginPath();
    [-34, -17, 0, 17, 34].forEach((a) => { c.moveTo(a, -72); c.quadraticCurveTo(a * 0.9, -118, a * 0.12, -141); });
    c.stroke();
    c.fillStyle = dark;
    c.fillRect(-50, -64, 100, 44);
    c.fillStyle = color;
    for (let i = 0; i < 9; i++) c.fillRect(-49 + i * 11.6, -64, 5.5, 44);
    c.fillStyle = round;
    c.fillRect(-60, -20, 120, 8);
    c.fillRect(-120, -12, 240, 90);
    c.fillStyle = dark;
    for (let i = 0; i < 11; i++) c.fillRect(-112 + i * 21, 2, 8, 30);
    c.strokeStyle = color;
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(0, -168);
    c.lineTo(0, -204);
    c.stroke();
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(0, -203);
    c.quadraticCurveTo(7, -196, 5, -186);
    c.quadraticCurveTo(4, -178, 8, -172);
    c.lineTo(0, -176);
    c.fill();
    c.restore();
  },
  /** The rock is made of small triangles, lighter towards the sun. */
  rock(c, x, y, wide, h, chance, T) {
    const outline = [[-0.95, 0, h - y + 9], [-0.95, 0.13], [-0.62, 0.085], [-0.42, 0.05], [-0.2, 0, 6], [-0.05, 0], [0.13, 0, 2], [0.2, 0.035], [0.31, 0.075], [0.36, 0.17], [0.55, 0.24], [0.62, 0.36], [0.84, 0, h - y + 9]]
      .map(([a, part, more = 0]) => [x + a * wide, y + part * h + more]);
    c.save();
    T.shape(c, outline);
    c.fillStyle = '#0C111B';
    c.fill();
    c.clip();
    const cell = wide * 0.13, nx = Math.ceil(wide * 2 / cell) + 2, ny = Math.ceil((h - y) / cell) + 3, points = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) points.push([x - wide + (i - 0.5 + (chance() - 0.5) * 0.8) * cell, y + (j - 1 + (chance() - 0.5) * 0.8) * cell]);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const k = j * (nx + 1) + i;
      [[points[k], points[k + 1], points[k + nx + 1]], [points[k + 1], points[k + nx + 2], points[k + nx + 1]]].forEach((three) => {
        const mx = (three[0][0] + three[1][0] + three[2][0]) / 3 - x, my = (three[0][1] + three[1][1] + three[2][1]) / 3 - y;
        const lit = Math.max(0, Math.min(1, 0.18 + mx / wide * 0.55 - my / (h - y) * 0.35 + (chance() - 0.45) * 0.4));
        c.fillStyle = c.strokeStyle = T.blend('#0A0E17', '#6E5F55', lit);
        T.shape(c, three);
        c.fill();
        c.lineWidth = 0.8;
        c.stroke(); // closes the hairlines between them
      });
    }
    c.restore();
    c.strokeStyle = 'rgba(255,205,130,.5)';
    c.lineWidth = 1.6;
    T.shape(c, outline.slice(4, 12), true);
    c.stroke();
  },
  /** The person from behind, 100 units tall, with a cane and a coat in the wind. x, y is between the feet. */
  person(c, x, y, tall, t, T) {
    const wind = Math.sin(t * 1.7) * 2.2, flap = Math.sin(t * 2.3 + 1) * 1.6;
    const line = (wide, ...parts) => { c.lineWidth = wide; c.beginPath(); parts.forEach((p, i) => (p.length === 4 ? c.quadraticCurveTo(...p) : i ? c.lineTo(...p) : c.moveTo(...p))); c.stroke(); };
    c.save();
    c.translate(x, y);
    c.scale(tall / 100, tall / 100);
    c.fillStyle = c.strokeStyle = '#0A0D14';
    c.lineCap = c.lineJoin = 'round';
    line(2, [18, -45], [27, 2]); // the cane
    line(8, [-5, -34], [-7, -3]); // legs and boots
    line(8, [5, -34], [10, -18], [9, -5]);
    T.shape(c, [[-12, 0], [-11, -6], [-3, -6], [-2, 0]]);
    c.fill();
    T.shape(c, [[4, -2], [5, -8], [13, -8], [15, -2]]);
    c.fill();
    c.beginPath(); // the coat
    c.moveTo(-4, -84);
    c.quadraticCurveTo(-13, -81, -16, -74);
    c.quadraticCurveTo(-13, -62, -10, -54);
    c.quadraticCurveTo(-13, -40, -17, -25);
    c.quadraticCurveTo(-9, -21, -1, -24);
    c.lineTo(0, -40);
    c.lineTo(3, -24);
    c.quadraticCurveTo(12 + wind, -20, 21 + wind * 1.6, -26 + flap);
    c.quadraticCurveTo(14, -42, 10, -54);
    c.quadraticCurveTo(13, -62, 16, -74);
    c.quadraticCurveTo(13, -81, 4, -84);
    c.fill();
    line(6.5, [-14, -74], [-22, -62, -17, -52], [-10, -50]); // arms
    line(6.5, [14, -74], [22, -62, 18, -46]);
    c.fillRect(-4.5, -90, 9, 9); // head and hair
    c.beginPath();
    c.ellipse(0, -93, 5.8, 7.2, 0, 0, T.TAU);
    c.fill();
    c.beginPath();
    c.moveTo(-7, -93);
    c.quadraticCurveTo(-10, -103, -3, -104);
    c.quadraticCurveTo(3, -107 - flap * 0.3, 8 + wind * 0.4, -102);
    c.quadraticCurveTo(12 + wind * 0.6, -98, 7, -92);
    c.fill();
    c.strokeStyle = 'rgba(255,205,130,.85)'; // light of the rising sun on the right side
    line(1.3, [5.8, -95], [6.2, -90, 4.2, -87]);
    line(1.3, [6, -84], [15, -80, 17.5, -73], [24.5, -61, 21, -47]);
    line(1.3, [10.5, -52], [15, -40, 21 + wind * 1.6, -26 + flap]);
    line(1.3, [12.8, -20], [12.5, -9]);
    c.restore();
  },

  move(c, w, h, t, s, T) {
    const at = (i) => { const p = s.points[i]; return [p[0] + Math.sin(t * 0.13 + p[2]) * 5, p[1] + Math.cos(t * 0.11 + p[2]) * 4]; };
    c.lineWidth = 0.9;
    s.links.forEach(([i, j, shift]) => {
      const a = at(i), b = at(j), part = (t * 0.09 + shift * 7) % 1.9;
      c.strokeStyle = 'rgba(214,226,255,.2)';
      c.beginPath();
      c.moveTo(...a);
      c.lineTo(...b);
      c.stroke();
      if (part < 1) { c.fillStyle = 'rgba(255,205,125,.95)'; T.dot(c, a[0] + (b[0] - a[0]) * part, a[1] + (b[1] - a[1]) * part, 1.7); }
    });
    s.points.forEach(([, , wave, orange], i) => {
      const [x, y] = at(i), glow = 0.65 + 0.35 * Math.sin(t * 0.9 + wave);
      if (orange) T.halo(c, x, y, 24, '255,140,50', 0.6 * glow);
      c.fillStyle = orange ? '#FF9A3D' : `rgba(236,242,255,${glow})`;
      T.dot(c, x, y, orange ? 3.6 : 2.2);
    });
    s.fog.forEach(([x, y, r, fast]) => this.bank(c, ((x + t * 0.006 * fast) % 1.5 - 0.25) * w, y * h, r * w, '186,184,196', 0.34, T));
    this.bank(c, s.me[0] + Math.sin(t * 0.1) * 40, h, w * 0.2, '150,154,172', 0.36, T); // around the foot of the rock
    this.person(c, ...s.me, t, T);
  }
};
