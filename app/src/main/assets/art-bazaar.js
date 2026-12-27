// Night bazaar: market stalls under lanterns, in an old town after sunset. Drawn for this app.
var ART = {
  strength: 'market',

  still(c, w, h, s, T) {
    const chance = T.seeded(5), scale = T.phone ? 0.62 : 1;
    c.fillStyle = T.fade(c, 0, 0, 0, h, [[0, '#0A0818'], [0.5, '#21133A'], [0.82, '#5A2A3E'], [1, '#7A3A35']]);
    c.fillRect(0, 0, w, h);
    T.stars(c, w, h * 0.5, w / 12, chance, 0.7);
    this.houses(c, w, h, '#2A1638', 0.52, 11, chance);
    this.houses(c, w, h, '#1E1029', 0.6, 8, chance);
    this.street(c, w, h, chance, T);
    this.stall(c, -34 * scale, h, scale, ['#A32C2C', '#EAD3A8'], T);
    this.stall(c, w + 34 * scale, h, -scale, ['#1F6B6A', '#EBD8B0'], T);

    // Lanterns hang on wires. [from x, from y, to x, to y, how far it sags, how many], in parts of the window
    const wires = T.phone ? [[0, 0.085, 1, 0.075, 0.012, 5]] : [[-0.02, 0.075, 0.27, 0.15, 0.05, 3], [0.73, 0.15, 1.02, 0.075, 0.05, 3], [0.24, 0.068, 0.76, 0.068, 0.004, 7]];
    const COLORS = ['255,170,70', '255,96,70', '70,205,190', '196,120,255', '255,200,90'], down = Math.max(0, T.top - h * 0.055);
    s.lamps = [];
    if (T.look.lanterns !== false) wires.forEach(([x0, y0, x1, y1, sag, many], row) => {
      const at = (u) => [(x0 + (x1 - x0) * u) * w, (y0 + (y1 - y0) * u + 4 * sag * u * (1 - u)) * h + down];
      c.strokeStyle = '#0B0710';
      c.lineWidth = 2;
      T.shape(c, Array.from({ length: 61 }, (_, i) => at(i / 60)), true);
      c.stroke();
      for (let i = 0; i < many; i++) {
        const [x, y] = at((i + 0.5) / many), small = row > 1;
        s.lamps.push({ x, y, color: COLORS[(i * 2 + row) % 5], size: scale * (small ? 0.62 : 1.25), wave: chance() * 9, cord: small ? 5 : T.phone ? 6 : 14 + chance() * 46, form: (i + row) % 3 });
      }
    });
    const other = T.seeded(3);
    s.dust = Array.from({ length: 34 }, () => [other(), other(), other() * T.TAU, 0.5 + other()]);
  },
  /** A row of flat roofs and domes with lit windows. */
  houses(c, w, h, color, high, many, chance) {
    for (let x = -20; x < w + 20;) {
      const wide = w / many * (0.6 + chance() * 0.8), y = h * (high + chance() * 0.14 - 0.05);
      c.fillStyle = color;
      c.fillRect(x, y, wide + 1, h);
      if (chance() < 0.4) {
        c.beginPath();
        c.arc(x + wide / 2, y, wide * 0.3, Math.PI, 0);
        c.fill();
        c.fillRect(x + wide / 2 - 1, y - wide * 0.3 - 9, 2, 10);
      }
      for (let i = 0; i < wide / 34; i++) for (let j = 0; j < 3; j++) if (chance() < 0.42) {
        const a = x + 12 + i * 32, b = y + 22 + j * 44;
        c.fillStyle = `rgba(255,${Math.floor(165 + chance() * 40)},86,${0.35 + chance() * 0.45})`;
        c.beginPath(); // a window with a pointed arch
        c.moveTo(a, b + 15);
        c.lineTo(a, b + 5);
        c.quadraticCurveTo(a, b - 1, a + 5, b - 5);
        c.quadraticCurveTo(a + 10, b - 1, a + 10, b + 5);
        c.lineTo(a + 10, b + 15);
        c.fill();
      }
      x += wide + 4;
    }
  },
  /** Paving stones that get bigger towards you. */
  street(c, w, h, chance, T) {
    c.fillStyle = T.fade(c, 0, h * 0.84, 0, h, [[0, '#2E1B27'], [1, '#150C16']]);
    c.fillRect(0, h * 0.86, w, h);
    c.strokeStyle = 'rgba(255,180,110,.08)';
    c.lineWidth = 1;
    c.beginPath();
    for (let y = h * 0.87, row = 9; y < h; y += row, row *= 1.35) {
      c.moveTo(0, y);
      c.lineTo(w, y);
      for (let x = chance() * 40; x < w; x += row * 4 + chance() * row * 2) { c.moveTo(x, y); c.lineTo(x, y + row); }
    }
    c.stroke();
  },
  /** A stall with carpets, spices and an awning. A negative scale turns it around, for the right side. */
  stall(c, x, h, scale, [stripe, other], T) {
    const wide = 310, roof = -300;
    c.save();
    c.translate(x, h);
    c.scale(scale, Math.abs(scale));
    T.halo(c, 150, -190, 260, '255,160,70', 0.55);
    c.fillStyle = '#24141F';
    c.fillRect(0, -250, wide - 30, 170);

    [[44, 58, '#7E1F2B', '#E3B15B'], [118, 64, '#20456B', '#E6CC94'], [198, 56, '#6B3A14', '#F0C46A']].forEach(([a, b, color, line]) => { // carpets
      c.fillStyle = color;
      c.fillRect(a, -246, b, 128);
      c.strokeStyle = line;
      c.lineWidth = 2;
      c.strokeRect(a + 5, -241, b - 10, 118);
      c.lineWidth = 1.4;
      const diamond = (y, dx, dy) => T.shape(c, [[a + b / 2, y - dy], [a + b / 2 + dx, y], [a + b / 2, y + dy], [a + b / 2 - dx, y]]);
      for (let i = 0; i < 3; i++) {
        diamond(-216 + i * 35, b / 2 - 13, 14);
        c.stroke();
        c.fillStyle = line;
        diamond(-216 + i * 35, 6, 5);
        c.fill();
      }
      c.beginPath();
      for (let i = 3; i < b; i += 5) { c.moveTo(a + i, -118); c.lineTo(a + i, -111); } // fringe
      c.stroke();
    });

    c.fillStyle = '#3A2318'; // posts
    c.fillRect(14, roof, 9, 300);
    c.fillRect(wide - 34, roof, 9, 300);
    c.fillStyle = T.fade(c, 0, -92, 0, 0, [[0, '#5B3520'], [1, '#26150F']]); // counter
    c.fillRect(0, -92, wide - 16, 92);
    c.fillStyle = '#7A4A2B';
    c.fillRect(-2, -96, wide - 12, 9);
    c.strokeStyle = 'rgba(0,0,0,.35)';
    c.beginPath();
    for (let i = 30; i < wide - 20; i += 38) { c.moveTo(i, -86); c.lineTo(i, 0); }
    c.stroke();

    [['#E8872B', '#B85A12'], ['#C8322B', '#8A1C1C'], ['#E9C03C', '#B48A1A'], ['#5F8C3A', '#3D6123'], ['#8E4B2A', '#5E2E18']].forEach(([color, dark], i) => { // bowls of spices
      const a = 36 + i * 56;
      c.fillStyle = T.fade(c, a - 22, 0, a + 22, 0, [[0, color], [1, dark]]);
      c.beginPath();
      c.moveTo(a - 23, -104);
      c.quadraticCurveTo(a - 6, -124, a, -140 - i % 2 * 7);
      c.quadraticCurveTo(a + 6, -124, a + 23, -104);
      c.fill();
      c.fillStyle = '#8B5E3A';
      T.shape(c, [[a - 26, -106], [a + 26, -106], [a + 20, -92], [a - 20, -92]]);
      c.fill();
      c.fillStyle = 'rgba(255,220,160,.3)';
      c.fillRect(a - 26, -106, 52, 2);
    });

    const many = 9, part = (wide + 6) / many; // the awning
    for (let i = 0; i < many; i++) {
      const a = -6 + i * part;
      c.fillStyle = i % 2 ? other : stripe;
      T.shape(c, [[a + 8, roof - 62], [a + 8 + part * 0.95, roof - 62], [a + part, roof], [a, roof]]);
      c.fill();
      c.beginPath();
      c.moveTo(a, roof - 1);
      c.lineTo(a + part, roof - 1);
      c.lineTo(a + part, roof + 10);
      c.arc(a + part / 2, roof + 10, part / 2, 0, Math.PI);
      c.fill();
    }
    c.fillStyle = T.fade(c, 0, roof - 62, 0, roof + 30, [[0, 'rgba(12,6,20,.72)'], [0.6, 'rgba(12,6,20,.38)'], [1, 'rgba(12,6,20,.1)']]);
    c.fillRect(-10, roof - 62, wide + 20, 92);
    c.globalCompositeOperation = 'lighter';
    T.halo(c, 150, -200, 170, '255,150,60', 0.26);
    c.restore();
  },

  /** One lantern, swinging and flickering a little. There are three forms. */
  lamp(c, l, t, T) {
    const flicker = 0.86 + 0.1 * Math.sin(t * 7 + l.wave * 3) + 0.05 * Math.sin(t * 13 + l.wave);
    c.save();
    c.translate(l.x, l.y);
    c.rotate(Math.sin(t * 0.9 + l.wave) * 0.07);
    c.scale(l.size, l.size);
    c.strokeStyle = '#0B0710';
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(0, l.cord);
    c.stroke();
    c.translate(0, l.cord);
    c.globalCompositeOperation = 'lighter';
    T.halo(c, 0, 27, 96, l.color, 0.5 * flicker);
    c.globalCompositeOperation = 'source-over';
    const glass = c.createRadialGradient(0, 29, 1, 0, 29, 20);
    glass.addColorStop(0, '#FFF6DC');
    glass.addColorStop(0.35, `rgb(${l.color})`);
    glass.addColorStop(1, `rgba(${l.color},.55)`);
    c.fillStyle = glass;
    T.shape(c, [[[-8, 12], [8, 12], [14, 26], [8, 44], [-8, 44], [-14, 26]], [[-7, 12], [7, 12], [12, 20], [12, 38], [7, 46], [-7, 46], [-12, 38], [-12, 20]], [[-5, 12], [5, 12], [15, 32], [5, 48], [-5, 48], [-15, 32]]][l.form]);
    c.fill();
    c.strokeStyle = '#1A0F12';
    c.lineWidth = 1.5;
    c.stroke();
    c.lineWidth = 1;
    c.beginPath();
    [-5, 0, 5].forEach((x) => { c.moveTo(x * 0.8, 12); c.quadraticCurveTo(x * 2, 28, x * 0.8, 46); });
    c.moveTo(-13, 26);
    c.lineTo(13, 26);
    c.stroke();
    c.fillStyle = '#2A1A17';
    c.beginPath();
    c.moveTo(-9, 12);
    c.quadraticCurveTo(-7, 3, 0, 0);
    c.quadraticCurveTo(7, 3, 9, 12);
    c.fill();
    c.fillRect(-7, 45, 14, 4);
    T.dot(c, 0, 52, 2.6);
    c.restore();
  },
  move(c, w, h, t, s, T) {
    s.lamps.forEach((l) => this.lamp(c, l, t, T));
    s.dust.forEach(([x, y, wave, size]) => {
      c.fillStyle = `rgba(255,205,140,${0.12 + 0.1 * (1 + Math.sin(t * size + wave))})`;
      T.dot(c, ((x + t * 0.004 * size) % 1) * w, ((y - t * 0.006 * size) % 1 + 1) % 1 * h, 1.1 * size);
    });
  }
};
