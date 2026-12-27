// The Hacker Manifesto by The Mentor, 1986. The gray binary behind the page is that text itself, and gets read byte by byte: one
// lights up, and its letter appears in the text. With room on both sides of the page the text stands there, otherwise in a corner.
var ART = {
  strength: 'binary',
  ink: '#8CF08C',
  lines: ['This is our world now... The world of the electron and the switch, the beauty of the baud.',
    "We make use of a service already existing without paying for what could be dirt cheap if it wasn't run by profiteering gluttons, and you call us criminals. We explore...",
    'And you call us criminals.', 'We exist without skin color, without nationality, without religious bias...', 'And you call us criminals.',
    "You build atomic bombs, you wage wars, you murder, you cheat, and lie to us and try to make us believe it's for our own good, yet we're the criminals.",
    'Yes, I am a criminal. My crime is that of curiosity.', 'My crime is that of judging people by what they say and think, not what they look like.',
    'My crime is that of outsmarting you, something that you will never forgive me for.', '-- The Mentor, 1986'],
  /** The first line that goes to the right side. */
  RIGHT: 5,
  says(T) { return T.look.words === false ? null : this.lines; },
  byte(k) { return (k || ' ').charCodeAt(0).toString(2).padStart(8, '0'); },
  /** Where the byte with this number stands. */
  place(i, s) { return [14 + i % s.across * s.wide, s.top + Math.floor(i / s.across) * s.high]; },

  still(c, w, h, s, T) {
    c.fillStyle = '#0D0D0D';
    c.fillRect(0, 0, w, h);
    s.all = this.lines.join(' ');
    s.wide = T.phone ? 74 : 98;
    s.high = T.phone ? 16 : 19.6;
    s.top = T.top + 8;
    s.across = Math.ceil(w / s.wide);
    s.font = (T.phone ? 13.5 : 18) + 'px "Courier New",monospace';
    c.font = s.font;
    c.textBaseline = 'top';
    c.fillStyle = '#2A2B2A';
    const many = s.across * Math.ceil((h - s.top) / s.high);
    for (let i = 0; i < many; i++) c.fillText(this.byte(s.all[i % s.all.length]), ...this.place(i, s));
    s.end = s.all.length;
    s.text = [];
    if (T.side < 150 || T.look.words === false) return;

    // [letter, x, y] for the text at the sides
    const side = T.side - 34, z = s.z = side > 290 ? 2 : side > 190 ? 1.25 : 1, rows = T.wrap(this.lines, Math.floor(side / 8 / z)), half = rows.findIndex((r) => r[1] === this.RIGHT);
    rows.forEach(([row], i) => {
      const right = i >= half;
      for (let j = 0; j < row.length; j++) s.text.push([row[j], (right ? w - side - 14 : 26) + j * 8 * z, T.top + 34 + (right ? i - half : i) * 14 * z]);
      s.text.push([' ', (right ? w - side - 14 : 26) + row.length * 8 * z, T.top + 34 + (right ? i - half : i) * 14 * z]);
    });
    s.page = document.createElement('canvas');
    s.page.width = w * s.ratio;
    s.page.height = h * s.ratio;
    s.done = 0;
  },

  move(c, w, h, t, s, T) {
    const FAST = 24, all = s.end / FAST + 9, at = t % all, now = s.typed !== undefined ? s.typed : at * FAST; // typed: how far the text in the corner is
    c.font = s.font;
    c.textBaseline = 'top';
    for (let i = Math.max(0, Math.floor(now) - 40); i <= now && i < s.end; i++) {
      c.fillStyle = `rgba(140,240,140,${(1 - (now - i) / 40) * 0.75})`;
      c.fillText(this.byte(s.all[i]), ...this.place(i, s));
    }
    if (!s.page) return;
    // The letters that are already there stay on a canvas of their own.
    const many = Math.min(s.text.length, Math.floor(now)), g = s.page.getContext('2d');
    g.setTransform(s.ratio, 0, 0, s.ratio, 0, 0);
    if (many < s.done) { g.clearRect(0, 0, w, h); s.done = 0; }
    g.fillStyle = this.ink;
    for (; s.done < many; s.done++) T.letter(g, ...s.text[s.done], s.z);
    c.globalAlpha = Math.min(1, Math.max(0, (all - at) / 1.2)); // fades out at the end
    c.drawImage(s.page, 0, 0, w, h);
    if (many && t % 1 < 0.6) { const [, x, y] = s.text[many - 1]; c.fillStyle = this.ink; c.fillRect(x + 9 * s.z, y, 7 * s.z, 10 * s.z); }
    c.globalAlpha = 1;
  }
};
