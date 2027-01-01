// Citizenfour: a leaked page on top of a hotel room at night, after the story told in the film of that name from 2014. All of it is
// drawn and written for this app: nobody's face is shown, there is no seal of any agency, and every word on the papers is made up.
var ART = {
  strength: 'hotel',
  solid: 1,
  pace: 15,
  font: 'courier-prime-400',
  RED: '#A3222A',
  /** Words in [ ] get a black bar. A new heading begins with #. */
  MEMOS: [
    '# THE LEDGER|We read all of it again. Sender: [not known]. Receiver: [not known]. Amount: [also not known]. We are quite sure about [the date]. Please send [more analysts] and [more coffee].',
    '# ABOUT CURTAINS|If you have [nothing to hide], please hand in your [curtains], your [letters] and your [passwords] at the front desk. So far [nobody] came by. We do not know [why].',
    '# THE COFFEE MACHINE|The one on floor 3 listens to [nobody], and that makes it the [most trusted] member of [this office]. Do not [move] it. Do not [ask it] anything either.',
    '# STORAGE|We asked for [everything] and keep it [for ever]. Nobody has [read] it yet. The disks are full of [cats], [recipes] and [cats]. We need [more disks].'
  ],
  LINE: 'TOP SECRET // MADE UP',
  CLOTH: {
    red: ['#A01D26', '#2A0509', '#E0534B', '255,96,70'], blue: ['#234A78', '#060E1A', '#6C9BD0', '96,160,255'], gray: ['#5C5E63', '#111214', '#A3A6AD', '205,215,235']
  },
  TONES: { gray: 'grayscale(1)', night: 'grayscale(1) sepia(1) hue-rotate(62deg) saturate(1.7)' },

  dress(T) {
    const line = `content:"${this.LINE} // EVERYONE MAY READ THIS";display:block;color:${this.RED};font:700 11px/1.3 "Courier New",Courier,monospace;letter-spacing:.02em;text-align:center;text-shadow:none;`;
    return (T.look.marking === false || /^\/messenger/.test(location.pathname) ? '' : // a chat fills the screen exactly
       `html body .main::before{${line}padding:7px 8px 6px;border-bottom:2px solid #1A1A1A}html body .main::after{${line}clear:both;padding:6px 8px 7px;border-top:2px solid #1A1A1A}`)
      + (T.look.marks ? '@counter-style bz-marks{system:cyclic;symbols:"(TS)" "(S)" "(C)";suffix:""}html body .main{counter-reset:bz-part}html body h2.listings-gallery-title::before{counter-increment:bz-part;content:counter(bz-part,bz-marks) " "}' : '');
  },

  still(c, w, h, s, T) {
    const chance = T.seeded(2014);
    s.ratio = Math.min(s.ratio, 1.5);
    s.wide = T.side >= 150;
    s.bars = [];
    if (s.wide) {
      const x = s.x = T.side - 22;
      this.room(c, w, h, s, chance, T);
      c.save();
      c.shadowColor = 'rgba(0,0,0,.75)';
      c.shadowBlur = 26 * s.ratio;
      c.fillStyle = '#F2EFE6';
      c.fillRect(x, -40, w - 2 * x, h + 80);
      c.restore();
      this.paper(c, x, w - 2 * x, h, chance, T);
      for (const y of [0.2, 0.52, 0.84]) { // where it was in a binder
        c.fillStyle = '#0C0F16';
        T.dot(c, x + 11, T.top + (h - T.top) * y, 5.5);
        c.strokeStyle = 'rgba(0,0,0,.25)';
        c.lineWidth = 1;
        c.stroke();
      }
    } else {
      c.fillStyle = '#F2EFE6';
      c.fillRect(0, 0, w, h);
      this.paper(c, 0, w, h, chance, T);
      this.faded(c, w, h, s, chance, T);
    }
  },
  /** What a copier leaves behind: dust, streaks and a dark edge. */
  paper(c, x, wide, h, chance, T) {
    const worn = { clean: 0, worn: 2.6 }[T.look.copied] ?? 1;
    for (let i = 0; i < wide * h / 1500 * (worn || 0.3); i++) {
      c.fillStyle = `rgba(20,20,20,${0.05 + chance() * 0.16 * (worn || 1)})`;
      c.fillRect(x + chance() * wide, chance() * h, 0.5 + chance() * 0.9, 0.5 + chance() * 0.9);
    }
    if (!worn) return;
    for (let i = 0; i < 4 * worn; i++) {
      const at = x + chance() * wide, far = 1 + chance() * 5 * worn;
      c.fillStyle = T.fade(c, at, 0, at + far, 0, [[0, 'rgba(20,20,20,0)'], [0.5, `rgba(20,20,20,${0.03 + chance() * 0.035})`], [1, 'rgba(20,20,20,0)']]);
      c.fillRect(at, 0, far, h);
    }
    for (const side of [0, 1]) {
      const from = x + side * wide, to = from + (side ? -1 : 1) * 13 * worn;
      c.fillStyle = T.fade(c, from, 0, to, 0, [[0, `rgba(20,20,20,${0.16 * Math.min(worn, 1.6)})`], [1, 'rgba(20,20,20,0)']]);
      c.fillRect(Math.min(from, to), 0, 13 * worn, h);
    }
  },

  /** The room, in both margins of a wide window. */
  room(c, w, h, s, chance, T) {
    const x = s.x, tall = h - T.top, right = w - x;
    c.fillStyle = T.fade(c, 0, 0, 0, h, [[0, '#171C26'], [0.6, '#10141C'], [1, '#090B10']]);
    c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(255,255,255,.016)';
    for (let i = 0; i < x; i += 26) { c.fillRect(i, 0, 12, h); c.fillRect(w - i - 12, 0, 12, h); } // wallpaper
    const wide = x - 30, high = Math.min(wide * 1.6, tall * 0.42), y = T.top + 22;
    s.window = [right + 18, y, wide, high];
    this.view(c, ...s.window, s, chance, T);
    const big = Math.min(1.25, x / 214, tall * 0.34 / 170);
    s.bed = [right + x * 0.5 - 5 * big, h - Math.max(34 * big, 62), big]; // above the site's closed trollbox
    if (T.look.cloth !== 'off') {
      T.halo(c, s.bed[0] - 40 * big, s.bed[1] - 50 * big, 210 * big, '120,160,220', 0.2);
      this.bed(c, right, w, h, s, chance, T);
      this.person(s, chance, T);
    } else this.bed(c, right, w, h, s, chance, T);
    const many = { off: 0, few: 1 }[T.look.memos] ?? 3, z = x - 18;
    this.first ??= Math.floor(Math.random() * this.MEMOS.length);
    const memo = (i) => this.MEMOS[(this.first + i) % this.MEMOS.length];
    if (many) {
      const one = this.memo(memo(0), z, s, T), two = many > 1 && this.memo(memo(1), z, s, T), at = T.top + 26;
      this.pin(c, one, x / 2 - 1, at + one.h / 2, -0.045, s, T);
      if (two && at + one.h + two.h + 50 < h) this.pin(c, two, x / 2 + 3, at + one.h + 34 + two.h / 2 + Math.max(0, (h - at - one.h - two.h - 60) / 3), 0.035, s, T);
    }
    const free = [y + high + 26, s.bed[1] - 176 * big];
    if (many > 1) {
      const three = this.memo(memo(2), z - 6, s, T);
      if (free[1] - free[0] > three.h) this.pin(c, three, right + x / 2 + 3, (free[0] + free[1]) / 2, 0.03, s, T);
    }
    this.grain(c, x, w, h, chance);
    s.tone = this.TONES[T.look.footage];
    if (s.tone) { c.save(); c.filter = s.tone; c.drawImage(c.canvas, 0, 0, w, h); c.restore(); } // only the room, the page on top of it keeps its color
  },
  grain(c, x, w, h, chance) {
    for (let i = 0; i < x * h / 26; i++) {
      c.fillStyle = `rgba(${chance() < 0.5 ? '255,255,255' : '0,0,0'},${chance() * 0.09})`;
      c.fillRect(chance() * x + (i % 2 ? w - x : 0), chance() * h, 1, 1);
    }
  },

  /** A paper with typed lines, as [words, where the bars go]. */
  memo(text, room, s, T) {
    const wide = Math.min(210, room), z = Math.max(0.86, wide / 200), size = 11.5 * z, line = 17 * z, edge = wide * 0.075, font = size + 'px ' + (T.font || 'monospace');
    const [title, body] = text.slice(2).split('|'), m = { w: wide, z, rows: [], bars: [], title, font, size, line, edge };
    T.stamp(4, 4, 1, (c) => { c.font = font; m.em = c.measureText('m').width; });
    const fits = Math.floor((wide - 2 * edge) / m.em);
    let row = '', marked = false, from = -1;
    const close = () => { if (from >= 0 && row.trimEnd().length > from) m.bars.push([m.rows.length, from, row.trimEnd().length]); from = -1; };
    for (const word of body.split(' ')) {
      const plain = word.replace(/[[\]]/g, '');
      if (row.length + plain.length > fits) { const on = marked; close(); m.rows.push(row); row = ''; if (on) from = 0; }
      if (word.startsWith('[')) { marked = true; from = row.length; }
      row += plain;
      if (word.includes(']')) { marked = false; const rest = word.length - word.indexOf(']') - 1, full = row; row = row.slice(0, row.length - rest); close(); row = full; }
      row += ' ';
    }
    close();
    m.rows.push(row);
    m.h = (m.rows.length + 4.6) * line;
    return m;
  },
  /** Puts a paper on the wall. x, y is its middle. */
  pin(c, m, x, y, turn, s, T) {
    const left = -m.w / 2, top = -m.h / 2, typed = (row) => top + (row + 3.1) * m.line;
    c.save();
    c.translate(x, y);
    c.rotate(turn);
    c.save();
    c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 12 * s.ratio; c.shadowOffsetY = 4 * s.ratio;
    c.fillStyle = '#DEDACD';
    c.fillRect(left, top, m.w, m.h);
    c.restore();
    c.fillStyle = T.fade(c, left, top, -left, -top, [[0, 'rgba(255,255,255,.22)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(20,24,40,.3)']]);
    c.fillRect(left, top, m.w, m.h);
    c.strokeStyle = 'rgba(0,0,0,.07)'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(left, m.h * 0.02); c.lineTo(-left, -m.h * 0.01); c.stroke(); // it was folded
    c.font = m.font; c.textAlign = 'center'; c.fillStyle = this.RED;
    const fits = Math.min(1, (m.w - 10) / (this.LINE.length * m.em));
    for (const at of [top + m.line * 1.05, -top - m.line * 0.55]) { c.save(); c.scale(fits, 1); c.fillText(this.LINE, 0, at); c.fillText(this.LINE, 0.5, at); c.restore(); }
    c.textAlign = 'left'; c.fillStyle = '#23211D';
    for (const more of [0, 0.5]) c.fillText(m.title, left + m.edge + more, top + m.line * 2.2, m.w - 2 * m.edge);
    m.rows.forEach((row, i) => c.fillText(row, left + m.edge, typed(i)));
    for (const side of [-1, 1]) { // tape
      c.save();
      c.translate(side * (m.w / 2 - 14 * m.z), top + 1); c.rotate(side * 0.7);
      c.fillStyle = 'rgba(214,206,176,.5)';
      c.fillRect(-17 * m.z, -6 * m.z, 34 * m.z, 12 * m.z);
      c.restore();
    }
    c.restore();
    if (T.look.bars === 'off') return;
    m.bars.forEach(([row, from, to]) => s.bars.push({
      x, y, turn, left: left + m.edge + from * m.em - 2, top: typed(row) - m.size * 0.92, wide: (to - from) * m.em + 4, high: m.size * 1.28, up: 0, seed: s.bars.length
    }));
  },

  /** The city through the window of the hotel. */
  view(c, x, y, w, h, s, chance, T, pale) {
    const sea = y + h * 0.84, look = T.look, many = { few: 0.16, many: 0.62 }[look.windows] || 0.36, fog = look.pane === 'fog' && !pale;
    c.save();
    c.beginPath(); c.rect(x, y, w, h); c.clip();
    if (!pale) {
      c.fillStyle = T.fade(c, 0, y, 0, sea, [[0, '#0B1322'], [0.55, '#1E2D46'], [0.85, '#4A4A5C'], [1, '#77604F']]);
      c.fillRect(x, y, w, h);
    }
    const hill = [[x, sea]];
    for (let i = 0; i <= 24; i++) hill.push([x + i / 24 * w, sea - h * (0.26 + Math.sin(i * 0.42 + 0.6) * 0.1 + T.mottle(i * 0.35, 3) * 0.16)]);
    hill.push([x + w, sea]);
    T.shape(c, hill); c.fillStyle = pale ? 'rgba(70,74,84,.09)' : '#131C2B'; c.fill();
    if (!pale) for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(255,214,150,${chance() * 0.5})`; c.fillRect(x + chance() * w, sea - h * (0.05 + chance() * 0.25), 1, 1); }
    s.lit = [];
    const towers = [[0.32, 0.5, 9, '#1B2638', 2.6, 3.4, 0.5], [0.22, 0.74, 12, '#111A29', 3.4, 4.4, 0.85], [0.12, 0.46, 19, '#0A101B', 4.6, 5.6, 1]];
    towers.forEach(([low, tall, size, color, gx, gy, bright], layer) => {
      if (layer === 2 && pale) return;
      for (let at = x - chance() * size; at < x + w;) {
        const wide = size * (0.75 + chance() * 0.9), high = h * (low + chance() * (tall - low)), top = sea - high, kind = chance();
        c.fillStyle = pale ? `rgba(70,74,84,${0.07 + layer * 0.035})` : color;
        c.fillRect(at, top, wide, high);
        if (kind > 0.72) c.fillRect(at + wide * 0.3, top - high * 0.06, wide * 0.4, high * 0.06);
        if (kind > 0.9) { c.fillRect(at + wide / 2 - 0.6, top - high * 0.2, 1.2, high * 0.2); if (layer === 1) s.lit.push([at + wide / 2 - 1.2, top - high * 0.2 - 1, 2.4, 2.4, '255,60,50', 1, 'blink']); }
        if (!pale) { c.fillStyle = 'rgba(150,180,230,.05)'; c.fillRect(at, top, 1.2, high); }
        const tone = chance();
        for (let wy = top + gy; wy < sea - gy; wy += gy) for (let wx = at + 1.6; wx < at + wide - 1.8; wx += gx) {
          if (chance() > many * (kind < 0.2 ? 1.5 : 1)) continue;
          const seen = pale || (wx > x && wx < x + w - 33 && Math.abs(wx - x - w * 0.64 - 1) > 5);
          const light = tone < 0.62 ? '255,208,128' : tone < 0.85 ? '255,236,200' : '160,204,255', a = (0.35 + chance() * 0.65) * bright;
          if (chance() < 0.16) { if (seen) s.lit.push([wx, wy, gx * 0.56, gy * 0.5, light, a, chance() * 50]); continue; }
          c.fillStyle = pale ? `rgba(150,96,20,${a * 0.3})` : `rgba(${light},${a})`;
          c.fillRect(wx, wy, gx * 0.56, gy * 0.5);
        }
        at += wide + chance() * 2.4;
      }
      if (fog) { c.fillStyle = T.fade(c, 0, y, 0, sea, [[0, 'rgba(120,128,142,.16)'], [1, 'rgba(150,146,146,.42)']]); c.fillRect(x, y, w, h); }
    });
    if (pale) { c.restore(); return; }
    c.fillStyle = T.fade(c, 0, sea, 0, y + h, [[0, '#2B3040'], [1, '#0B111C']]);
    c.fillRect(x, sea, w, y + h - sea);
    for (let i = 0; i < w * 0.9; i++) { // the harbor
      const at = x + chance() * w, down = chance();
      c.fillStyle = `rgba(${chance() < 0.7 ? '255,200,130' : '150,195,255'},${0.34 * (1 - down) * chance()})`;
      c.fillRect(at, sea + down * h * 0.15, 2 + chance() * 5, 0.9);
    }
    s.sea = sea;
    c.fillStyle = T.fade(c, x, y, x + w, y + h, [[0, 'rgba(190,210,255,.07)'], [0.35, 'rgba(190,210,255,0)'], [0.62, 'rgba(190,210,255,.05)'], [0.66, 'rgba(190,210,255,0)']]);
    c.fillRect(x, y, w, h); // the glass
    c.restore();
    c.strokeStyle = '#05070B'; c.lineWidth = 7; c.strokeRect(x - 3, y - 3, w + 6, h + 6);
    c.strokeStyle = 'rgba(150,170,210,.16)'; c.lineWidth = 1; c.strokeRect(x - 6.5, y - 6.5, w + 13, h + 13);
    c.fillStyle = '#05070B'; c.fillRect(x + w * 0.64, y, 5, h);
    c.fillStyle = '#1B212D'; c.fillRect(x - 12, y + h + 4, w + 24, 8); c.fillStyle = 'rgba(190,205,235,.14)'; c.fillRect(x - 12, y + h + 4, w + 24, 1.2);
    for (let i = 0; i < 7; i++) { // the curtain, pulled to the right
      const at = x + w - 30 + i * 6.5, bow = Math.sin(i * 1.7) * 2;
      c.beginPath(); c.moveTo(at, y - 16); c.quadraticCurveTo(at + bow, y + h * 0.5, at + bow * 2 - 2, y + h + 26); c.lineTo(at + bow * 2 + 6, y + h + 26); c.quadraticCurveTo(at + 7 + bow, y + h * 0.5, at + 7, y - 16); c.closePath();
      c.fillStyle = T.fade(c, at, 0, at + 8, 0, [[0, '#3A4152'], [0.5, '#232937'], [1, '#12161F']]); c.fill();
    }
    c.fillStyle = '#2A303E'; c.fillRect(x - 14, y - 19, w + 28, 4);
  },

  bed(c, from, w, h, s, chance, T) {
    const [x, y, z] = s.bed, lit = T.look.cloth !== 'off', top = y - 10 * z;
    c.fillStyle = T.fade(c, from, 0, w, 0, lit ? [[0, '#3E4B62'], [0.35, '#5C6E8E'], [1, '#1C2230']] : [[0, '#20283A'], [1, '#2C3446']]);
    c.beginPath(); c.moveTo(from - 10, top + 4); c.quadraticCurveTo(x, top - 7 * z, w, top + 2); c.lineTo(w, h); c.lineTo(from - 10, h); c.closePath(); c.fill();
    for (let i = 0; i < 9; i++) { // creases in the sheet
      const at = from + chance() * (w - from), far = 20 + chance() * 60;
      c.strokeStyle = i % 2 ? 'rgba(6,8,14,.3)' : 'rgba(200,215,245,.13)'; c.lineWidth = 1 + chance() * 1.6;
      c.beginPath(); c.moveTo(at, top + 6 + chance() * 8); c.quadraticCurveTo(at + far * 0.4, top + 14 + chance() * 14, at + far, h - chance() * 14); c.stroke();
    }
    c.fillStyle = T.fade(c, 0, top + 14 * z, 0, h, [[0, 'rgba(6,8,13,0)'], [1, 'rgba(6,8,13,.72)']]);
    c.fillRect(from, top, w - from, h - top);
  },
  /** Someone who sits bent over a laptop, all under a blanket. Two pictures: one in the dark, and the light that shines out and through. */
  person(s, chance, T) {
    const [, , z] = s.bed, [main, dark, high, glow] = this.CLOTH[T.look.cloth] || this.CLOTH.red, W = 260, H = 210;
    const outline = (c) => {
      c.beginPath();
      c.moveTo(-96, 4);
      c.bezierCurveTo(-92, -12, -86, -30, -80, -48); // over the lid of the laptop
      c.bezierCurveTo(-77, -60, -66, -66, -56, -72);
      c.bezierCurveTo(-42, -82, -34, -98, -27, -116); // up to the forehead
      c.bezierCurveTo(-21, -135, -2, -142, 14, -136); // the head, bent down
      c.bezierCurveTo(27, -131, 33, -119, 40, -111);
      c.bezierCurveTo(60, -101, 76, -76, 82, -50); // the back
      c.bezierCurveTo(88, -28, 96, -12, 108, 0);
      c.bezierCurveTo(112, 6, 98, 9, 88, 6); // the hem, in folds on the bed
      c.bezierCurveTo(74, 12, 62, 5, 50, 9); c.bezierCurveTo(36, 13, 26, 6, 12, 9);
      c.lineTo(8, 8);
      c.bezierCurveTo(0, -16, -14, -46, -34, -60); // where it falls open
      c.bezierCurveTo(-46, -50, -56, -24, -58, 7);
      c.bezierCurveTo(-70, 11, -84, 9, -96, 4);
      c.closePath();
    };
    const place = (c) => { c.translate(0, H / 2 - 26); c.lineJoin = c.lineCap = 'round'; };
    const fold = (c, [x0, y0, x1, y1, x2, y2], wide, color) => { // runs out to nothing at both ends
      const nx = y2 - y0, ny = x0 - x2, d = Math.hypot(nx, ny) || 1, ox = nx / d * wide, oy = ny / d * wide;
      c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x1 - ox, y1 - oy, x2, y2); c.quadraticCurveTo(x1 + ox, y1 + oy, x0, y0);
      c.fillStyle = color; c.fill();
    };
    const FOLDS = [[-24, -116, -52, -66, -88, -6, 6], [-20, -124, -36, -84, -76, -44, 4], [-16, -112, -40, -74, -66, 2, 4], [-4, -120, -18, -72, -30, -58, 4], [4, -116, 6, -60, 16, 4, 7], [12, -118, 26, -66, 30, 6, 6],
      [20, -118, 44, -70, 44, 6, 7], [30, -112, 62, -66, 62, 4, 6], [40, -106, 78, -60, 78, 4, 6], [48, -96, 82, -40, 98, 2, 5], [44, -104, 58, -92, 64, -66, 4], [-10, -112, 2, -84, -8, -52, 4]];
    s.person = T.stamp(W * z, H * z, s.ratio, (c) => {
      c.scale(z, z); place(c);
      c.save(); // inside, it is black but for the laptop
      T.shape(c, [[-62, 6], [-34, -64], [14, 8]]); c.fillStyle = '#07080D'; c.fill();
      c.restore();
      c.save();
      outline(c); c.fillStyle = T.fade(c, -90, -40, 96, -60, [[0, main], [0.34, main], [0.72, T.blend(main, dark, 0.62)], [1, dark]]); c.fill();
      c.clip();
      c.filter = 'blur(' + 1.5 * z * s.ratio + 'px)';
      for (const [x0, y0, x1, y1, x2, y2, wide] of FOLDS) {
        c.globalAlpha = 0.72; fold(c, [x0, y0, x1 + wide * 0.9, y1, x2 + wide * 0.5, y2], wide, dark);
        c.globalAlpha = 0.3; fold(c, [x0, y0, x1 - wide * 0.7, y1, x2 - wide * 0.5, y2], wide * 0.62, high);
      }
      c.globalAlpha = 0.5;
      fold(c, [-31, -106, -20, -92, 2, -92], 6, dark); // in front of the chin, where the cloth hangs in
      c.globalAlpha = 1; c.filter = 'blur(' + 4 * z * s.ratio + 'px)';
      c.strokeStyle = dark; c.lineWidth = 7; c.globalAlpha = 0.65;
      c.beginPath(); c.moveTo(-96, 8); c.quadraticCurveTo(0, 14, 108, 6); c.stroke();
      c.restore();
      c.save(); // the window lights its back
      outline(c); c.clip(); c.strokeStyle = 'rgba(168,190,235,.55)'; c.lineWidth = 2.4; c.filter = 'blur(' + 0.8 * z * s.ratio + 'px)';
      c.beginPath(); c.moveTo(4, -139); c.bezierCurveTo(27, -139, 33, -119, 40, -111); c.bezierCurveTo(60, -101, 76, -76, 82, -50); c.bezierCurveTo(86, -30, 94, -14, 104, -2); c.stroke();
      c.restore();
    });
    s.glow = T.stamp(W * z, H * z, s.ratio, (c) => {
      c.scale(z, z); place(c);
      T.halo(c, -34, -10, 96, '170,205,255', 0.42);
      c.save(); c.translate(-30, 9); c.scale(1, 0.24); T.halo(c, 0, 0, 62, '214,232,255', 0.75); c.restore(); // on the bed
      c.save();
      T.shape(c, [[-60, 7], [-35, -61], [11, 8]]); c.clip();
      c.fillStyle = T.fade(c, -58, 0, 6, -14, [[0, '#F4FAFF'], [0.28, '#B4D2F6'], [0.62, '#4E709C'], [1, '#121A28']]); c.fillRect(-70, -70, 90, 80);
      c.fillStyle = T.fade(c, 0, -62, 0, -20, [[0, 'rgba(8,10,16,.85)'], [1, 'rgba(8,10,16,0)']]); c.fillRect(-70, -70, 90, 60);
      c.fillStyle = '#0B0E15'; // the laptop from the side, and two hands
      T.shape(c, [[-57, 2], [-63, -38], [-59.5, -39], [-53, 0], [-10, 0], [-10, 3.4], [-57, 3.4]]); c.fill();
      c.strokeStyle = '#10131C'; c.lineWidth = 7; c.beginPath(); c.moveTo(18, -26); c.quadraticCurveTo(0, -14, -18, -5); c.stroke();
      c.lineWidth = 3; for (const i of [0, 1, 2]) { c.beginPath(); c.moveTo(-18 - i, -6); c.quadraticCurveTo(-25 - i * 2, -9 + i, -28 - i * 2.4, -1.5); c.stroke(); }
      c.restore();
      c.save(); // through the cloth
      outline(c); c.clip(); c.globalCompositeOperation = 'lighter';
      T.halo(c, -58, -30, 74, glow, 0.5); T.halo(c, -36, -62, 50, glow, 0.34);
      c.strokeStyle = `rgba(${glow},.9)`; c.lineWidth = 1.8;
      c.beginPath(); c.moveTo(8, 8); c.bezierCurveTo(0, -16, -14, -46, -34, -60); c.bezierCurveTo(-46, -50, -56, -24, -58, 7); c.stroke();
      c.restore();
    });
  },

  /** A phone has no margins, so the city is only a pale print along the lower edge, with the blanket in front of it. */
  faded(c, w, h, s, chance, T) {
    const high = Math.min(190, (T.floor - T.top) * 0.3), y = T.floor - high;
    this.view(c, 0, y, w, high * 1.19, s, chance, T, true);
    if (T.look.cloth === 'off') return;
    const z = Math.min(0.8, high / 190);
    s.bed = [w - 92 * z, T.floor - 6, z];
    this.person(s, chance, T);
  },

  move(c, w, h, t, s, T) {
    const look = T.look, pale = s.wide ? 1 : 0;
    c.canvas.style.filter = s.tone || '';
    for (const [x, y, wide, high, color, a, own] of s.lit) {
      if (own === 'blink' ? t % 2.4 > 1.2 : Math.sin(t * 0.11 + own) + Math.sin(t * 0.047 + own * 3) < 0) continue;
      c.fillStyle = pale ? `rgba(${color},${a})` : `rgba(150,96,20,${a * 0.34})`;
      c.fillRect(x, y, wide, high);
    }
    if (s.wide) this.outside(c, t, s, T);
    if (s.wide && look.passing !== false) this.headlights(c, h, t, s, T);
    if (s.bed && s.person) this.types(c, t, s, T);
    if (s.wide) for (const bar of s.bars) this.bar(c, bar, t, T);
    if (s.wide) for (const x of [0, w - s.x]) { c.save(); c.beginPath(); c.rect(x, 0, s.x, h); c.clip(); c.translate(x, 0); T.dust(c, s.x, h, Math.floor(t * 7) + (x ? 500 : 0), 'rgba(210,220,240,.5)'); c.restore(); }
  },
  /** A ferry, and rain that runs down the glass. */
  outside(c, t, s, T) {
    const [x, y, w, h] = s.window;
    c.save();
    c.beginPath(); c.rect(x, y, w - 30, h); c.clip();
    const at = x + w + 30 - (t * 3.2) % (w + 90), low = s.sea + h * 0.055;
    c.fillStyle = '#05080E'; T.shape(c, [[at - 15, low], [at + 15, low], [at + 12, low + 4], [at - 12, low + 4]]); c.fill(); c.fillRect(at - 9, low - 5, 18, 5);
    c.fillStyle = 'rgba(255,226,160,.95)'; for (let i = 0; i < 6; i++) c.fillRect(at - 8 + i * 2.9, low - 3.6, 1.7, 1.7);
    c.fillStyle = 'rgba(255,214,140,.25)'; for (let i = 0; i < 4; i++) c.fillRect(at - 8 + Math.sin(t * 2 + i) * 1.5, low + 5.5 + i * 2, 16 - i * 3, 0.9);
    if (T.look.pane === 'rain') {
      const chance = T.seeded(7);
      for (let i = 0; i < 46; i++) {
        const own = chance(), speed = 0.05 + chance() * 0.16, go = (own + t * speed) % 1, dx = x + chance() * w + Math.sin(go * 9 + i) * 2, dy = y + (go + Math.sin(go * 24 + i) * 0.02) * h * 1.1, long = 5 + chance() * 16;
        c.strokeStyle = `rgba(185,205,240,${0.16 + own * 0.25})`; c.lineWidth = 1;
        c.beginPath(); c.moveTo(dx, dy - long); c.lineTo(dx, dy); c.stroke();
        c.fillStyle = 'rgba(215,228,250,.6)'; T.dot(c, dx, dy, 1.3);
      }
    }
    c.fillStyle = '#05070B'; c.fillRect(x + w * 0.64, y, 5, h);
    c.restore();
  },
  /** The light of a car, cut up by the window, goes over the left wall. */
  headlights(c, h, t, s, T) {
    const part = (t + 9) % 17 / 4.2;
    if (part > 1) return;
    const x = -s.x * 1.3 + part * s.x * 3, a = Math.sin(part * Math.PI) * 0.15, lean = (0.5 - part) * 130;
    c.save();
    c.beginPath(); c.rect(0, 0, s.x, h); c.clip();
    const down = T.top + (h - T.top) * 0.16, low = h - (h - T.top) * 0.2;
    for (const [from, wide, y0, y1] of [[0, 0.62, 0, 0.44], [0.7, 0.34, 0, 0.44], [0, 0.62, 0.48, 1], [0.7, 0.34, 0.48, 1]]) { // four panes
      const l = x + from * s.x * 0.9, r = l + wide * s.x * 0.9;
      const up = down + (low - down) * y0, end = down + (low - down) * y1, tilt = (y) => lean * (1 - 2 * (y - down) / (low - down));
      c.fillStyle = T.fade(c, 0, down, 0, low, [[0, 'rgba(255,232,190,0)'], [0.25, `rgba(255,232,190,${a})`], [0.7, `rgba(255,232,190,${a})`], [1, 'rgba(255,232,190,0)']]);
      T.shape(c, [[l + tilt(up), up + 9], [r + tilt(up), up], [r + tilt(end), end], [l + tilt(end), end + 9]]); c.fill();
    }
    c.restore();
  },
  types(c, t, s, T) {
    const [x, y, z] = s.bed, W = 260 * z, H = 210 * z, wild = { still: 0, wild: 2.2 }[T.look.laptop] ?? 1, beat = Math.floor(t * 6);
    const breath = Math.sin(t * 1.5) * 0.007, tap = Math.sin(t * 0.5) > -0.2 ? (beat % 3 === 0 ? 0.35 : 0) : 0;
    const jump = T.seeded(Math.floor(t * 1.7) + 3)(), shake = T.seeded(beat)(), a = Math.max(0.25, Math.min(1, 0.84 - jump * 0.24 * wild - (shake > 0.82 ? 0.16 * wild : 0)));
    c.save();
    c.translate(x, y + tap); c.scale(1 - breath * 0.5, 1 + breath);
    const put = (stamp) => c.drawImage(stamp, -W / 2, -H + 26 * z, W, H), pale = s.wide ? 1 : 0.24;
    c.globalAlpha = pale; put(s.person);
    c.globalAlpha = pale * a; put(s.glow);
    c.restore();
  },
  /** A bar comes, stays and goes. Under a finger it lifts for as long as the finger was last seen there. */
  bar(c, b, t, T) {
    const how = T.look.bars, long = how === 'often' ? 11 : 31, part = (t + b.seed * 7.3) % long, away = how === 'often' ? 3 : 4.5;
    let from = 0, to = 1;
    if (how !== 'still' && T.look.move !== false) {
      if (part < 0.7) to = part / 0.7; else if (part > long - away) from = Math.min(1, (part - long + away) / 0.6);
    }
    if (from >= 1) return;
    const cos = Math.cos(b.turn), sin = Math.sin(b.turn);
    let held = false;
    if (T.finger) { const dx = T.finger[0] - b.x, dy = T.finger[1] - b.y, u = dx * cos + dy * sin, v = dy * cos - dx * sin; held = u > b.left - 3 && u < b.left + b.wide + 3 && v > b.top - 2 && v < b.top + b.high + 2; }
    b.up += ((held ? 1 : 0) - b.up) * 0.3;
    const up = b.up < 0.02 ? 0 : b.up, chance = T.seeded(b.seed + 40), l = b.left + from * b.wide, r = b.left + to * b.wide, y = b.top, d = b.high;
    c.save();
    c.translate(b.x, b.y); c.rotate(b.turn);
    if (up) { c.fillStyle = `rgba(255,214,90,${0.5 * up})`; c.fillRect(b.left, y, b.wide, d); c.translate(b.left, y + d); c.rotate(-0.34 * up); c.translate(-b.left, -y - d - 5 * up); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 8 * up; c.shadowOffsetY = 4 * up; }
    c.fillStyle = '#0D0D0E';
    T.shape(c, [[l - chance() * 2, y + chance()], [(l + r) / 2, y + chance() * 1.4 - 0.7], [r + chance() * 2, y + chance() * 1.6], [r + chance() * 2.4, y + d * 0.55], [r - chance() * 1.5, y + d - chance()], [(l + r) / 2, y + d + chance() * 1.4 - 0.7], [l + chance() * 1.5, y + d - chance() * 1.4], [l - chance() * 2.4, y + d * 0.4]]);
    c.fill();
    c.restore();
  }
};
