// Cypherpunk 1993: what the screen of someone with PGP showed in March of that year, gray letters on black DOS. PGP 2.2 came out
// on the 6th and "A Cypherpunk's Manifesto" on the 9th. The wording follows the manual of PGP 2.2, and a few lines a later version.
var ART = {
  strength: 'screen',
  ink: '#A8A8A8',
  /** What is on the screen first, and then what gets typed after it. */
  session: [['C:\\PGP>', 'pgp -kg'], ['Pretty Good Privacy 2.2 - Public-key encryption for the masses.'], ["(c) 1990-1993 Philip Zimmermann, Phil's Pretty Good Software. 6 Mar 93"],
    ['Date: 1993/03/09 17:02 GMT'], [''], ['Pick your RSA key size:'], ['  1) Casual grade'], ['  2) Commercial grade'], ['  3) Military grade'], ['Choose 1, 2, or 3: ', '3'], [''],
    ['You need a pass phrase to protect your RSA secret key.'], ['Enter pass phrase:'], [''], ['............**** .......****'], ['Key generation completed.'], [''],
    ['C:\\PGP>', 'pgp letter.asc'], ['Enter pass phrase:'], ['Pass phrase is good.'], ['Just a moment......'], [''], ['Cypherpunks write code.'], [''], ['C:\\PGP>', '']],
  /** A number stands for that many lines of an encrypted message. */
  letter: [['To: cypherpunks@toad.com'], ['Date: Tue, 9 Mar 1993'], [''], ['-----BEGIN PGP MESSAGE-----'], ['Version: 2.2'], [''], 16, ['-----END PGP MESSAGE-----'], [''],
    ['C:\\PGP>', 'dir keys'], [''], ['PUBRING  PGP'], ['SECRING  PGP'], ['RANDSEED BIN'], [''], ['C:\\PGP>', 'pgp -ka eric.asc'], ['Looking for new keys...'], ['Adding key to keyring...'], [''], ['C:\\PGP>', '']],

  /** For the small screen in the corner, when there is no room beside the page. */
  says() { return this.session.map((line) => line.join('')); },

  still(c, w, h, s, T) {
    c.fillStyle = '#060606';
    c.fillRect(0, 0, w, h);
    T.halo(c, w / 2, h / 2, Math.max(w, h) * 0.7, '120,130,150', 0.07);
    const chance = T.seeded(93), room = s.room = T.side >= 150, side = room ? T.side - 64 : Math.min(w - 60, 64 * 8 * 1.5), z = s.z = side > 500 ? 1.5 : 1;
    s.columns = room ? [this.column(this.session, 40, side, z, chance), this.column(this.letter, w - side - 34, side, z, chance)]
      : [this.column(this.letter, T.phone ? 26 : w * 0.3, side, z, chance)];
  },
  /** Works out when each letter appears and where: [letter, x, row, when, typed by hand]. */
  column(lines, left, side, z, chance) {
    const BASE64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', wide = Math.floor(side / 8 / z), letters = [];
    let when = 0, row = 0, x = 0;
    const put = (text, typed) => { for (const k of text) { letters.push([k, left + x++ * 8 * z, row, when, typed]); when += typed ? 2.6 : 0.32; } };
    lines.forEach((line) => {
      for (let i = 0; i < line; i++) { // only for a number
        const last = i === line - 1;
        x = 0;
        put(Array.from({ length: Math.min(wide, last ? 18 : 64) }, () => BASE64[Math.floor(chance() * 64)]).join('') + (last ? '==' : ''));
        row++;
      }
      if (typeof line === 'number') return;
      x = 0;
      (line[0].match(/\s*\S+\s?|\s+/g) || []).forEach((word) => {
        if (x && x + word.trimEnd().length > wide) { row++; x = 0; }
        put(word);
      });
      if (line[1] !== undefined) { when += 14; put(line[1], true); when += 10; }
      if (!line[0]) when += 3;
      row++;
    });
    return { letters, end: when };
  },

  /** Types both columns, and moves the text up when the screen is full. */
  move(c, w, h, t, s, T) {
    const FAST = 34, z = s.z, line = 16 * z, first = T.top + 34, fit = Math.max(1, Math.floor((T.floor - first - 50) / line));
    s.columns.forEach((column, n) => {
      const now = (t + n * 2) % (column.end / FAST + 12) * FAST, all = column.letters;
      let many = 0;
      while (many < all.length && all[many][3] <= now) many++;
      const last = all[many - 1] || [0, 40, 0], up = Math.max(0, last[2] - fit + 1);
      // Only what is new gets drawn, on a canvas of its own. When the text moves up it starts over.
      if (!column.page) { column.page = document.createElement('canvas'); column.page.width = w * s.ratio; column.page.height = h * s.ratio; }
      const g = column.page.getContext('2d');
      g.setTransform(s.ratio, 0, 0, s.ratio, 0, 0);
      if (many < column.done || up !== column.up) { g.clearRect(0, 0, w, h); column.done = 0; column.up = up; }
      for (let i = column.done || 0; i < many; i++) {
        const [k, x, row, , typed] = all[i];
        if (row < up) continue;
        g.fillStyle = typed ? '#F4F4F4' : this.ink;
        T.letter(g, k, x, first + (row - up) * line, z);
      }
      column.done = many;
      c.globalAlpha = s.room ? 1 : 0.26; // right behind the page it has to stay faint
      c.drawImage(column.page, 0, 0, w, h);
      if (t % 1 < 0.55) { c.fillStyle = this.ink; c.fillRect(last[1] + (many ? 8 * z : 0), first + (last[2] - up) * line + 9 * z, 8 * z, 2 * z); }
    });
  },

  /** The monitor around it all: fine dark lines across the glass, and the beige case. The site's own bar on top is the upper edge of it. */
  over(c, w, h, s, T) {
    if (T.look.monitor === false) return;
    const y = T.top, high = T.floor - T.top, edge = T.phone ? 8 : 24, low = edge * (T.phone ? 1 : 1.3), inside = (out, r) => T.rounded(c, edge - out, y - 60, w - (edge - out) * 2, high + 60 - low + out, r, true);
    c.beginPath(); // nothing above the site's bar
    c.rect(0, y, w, high);
    c.clip();
    c.fillStyle = 'rgba(0,0,0,.07)';
    for (let i = y; i < T.floor; i += 3) c.fillRect(0, i, w, 1);
    c.beginPath();
    c.rect(0, y - 80, w, high + 80);
    inside(0, T.phone ? 12 : 26);
    c.fillStyle = T.fade(c, 0, y, 0, T.floor, [[0, '#D9D3C3'], [0.5, '#C8C1AF'], [1, '#ABA491']]);
    c.fill('evenodd');
    c.strokeStyle = 'rgba(30,28,22,.9)';
    c.lineWidth = T.phone ? 3 : 5;
    c.beginPath();
    inside(-1, T.phone ? 11 : 25);
    c.stroke();
    c.strokeStyle = 'rgba(255,252,240,.55)';
    c.lineWidth = 1.5;
    c.beginPath();
    inside(3, T.phone ? 14 : 29);
    c.stroke();
    if (T.phone) return;
    c.fillStyle = '#5BE383';
    T.dot(c, 90, T.floor - low / 2, 3.5);
    c.fillStyle = '#857E6C';
    [0, 1, 2].forEach((i) => T.dot(c, 130 + i * 20, T.floor - low / 2, 5));
  }
};
