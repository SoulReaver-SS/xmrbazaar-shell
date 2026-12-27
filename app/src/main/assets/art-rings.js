// Ring signatures: every Monero payment is signed by a ring of 16 possible senders, and nobody can tell which one it was. Here
// each ring has 16 dots, and a light that runs from one to the next without ever stopping at the real one. Drawn for this app.
var ART = {
  strength: 'circles',

  still(c, w, h, s) {
    const back = c.createRadialGradient(w / 2, h * 0.45, 0, w / 2, h * 0.45, Math.max(w, h) * 0.75);
    back.addColorStop(0, '#17161B');
    back.addColorStop(1, '#08080A');
    c.fillStyle = back;
    c.fillRect(0, 0, w, h);
    // [across, down, size, which way it turns]
    s.rings = (w < 800 ? [[0.08, 0.22, 92, 1], [0.98, 0.5, 120, -1], [0.12, 0.86, 84, 1], [0.85, 0.96, 60, -1]]
      : [[0.06, 0.3, 150, 1], [0.17, 0.74, 92, -1], [-0.01, 0.93, 120, 1], [0.95, 0.24, 104, -1], [0.9, 0.66, 168, 1], [1.01, 0.97, 90, -1], [0.5, 0.2, 190, 1], [0.42, 0.88, 130, -1]])
      .map(([x, y, r, turn], i) => ({ x: x * w, y: y * h, r, turn, i }));
  },

  move(c, w, h, t, s, T) {
    const at = (ring, k) => { const a = k / 16 * T.TAU + t * 0.05 * ring.turn + ring.i; return [ring.x + Math.cos(a) * ring.r, ring.y + Math.sin(a) * ring.r]; };
    const circle = (ring, r, clear) => { c.strokeStyle = `rgba(255,255,255,${clear})`; c.beginPath(); c.arc(ring.x, ring.y, r, 0, T.TAU); c.stroke(); };
    s.rings.forEach((ring) => {
      c.lineWidth = 1;
      circle(ring, ring.r, 0.1);
      circle(ring, ring.r * 0.62, 0.05);
      circle(ring, ring.r * 1.16, 0.05);
      c.strokeStyle = 'rgba(255,255,255,.12)'; // the fine marks on the outside, like on a dial
      c.beginPath();
      for (let i = 0; i < 96; i++) {
        const a = i / 96 * T.TAU - t * 0.03 * ring.turn, from = ring.r * 1.16, to = from - (i % 6 ? 3 : 8);
        c.moveTo(ring.x + Math.cos(a) * from, ring.y + Math.sin(a) * from);
        c.lineTo(ring.x + Math.cos(a) * to, ring.y + Math.sin(a) * to);
      }
      c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.045)'; // the star inside
      c.beginPath();
      for (let i = 0; i < 16; i++) { c.moveTo(...at(ring, i)); c.lineTo(...at(ring, i + 5)); }
      c.stroke();
      const lit = (t * 5 + ring.i * 3) % 16, size = ring.r / 30 + 1.4;
      for (let i = 0; i < 16; i++) {
        const [x, y] = at(ring, i), glow = Math.max(0, 1 - (lit - i + 16) % 16 / 6);
        if (glow > 0) T.halo(c, x, y, size * 7, '255,122,26', 0.55 * glow);
        c.fillStyle = glow > 0.02 ? T.blend('#6E6E78', '#FF8A33', glow) : '#6E6E78';
        T.dot(c, x, y, size);
        c.strokeStyle = `rgba(255,255,255,${0.12 + 0.3 * glow})`;
        c.beginPath();
        c.arc(x, y, size + 4, 0, T.TAU);
        c.stroke();
      }
    });
    if (T.look.payments === false) return;
    // Every three seconds something goes from one ring to another.
    const turn = Math.floor(t / 3.2), part = t / 3.2 % 1, from = s.rings[turn % s.rings.length], to = s.rings[(turn * 3 + 1) % s.rings.length];
    if (from === to) return;
    const a = at(from, turn * 7 % 16), b = at(to, turn * 5 % 16), far = Math.min(1, part * 1.8), clear = part < 0.7 ? 1 : 1 - (part - 0.7) / 0.3;
    const x = a[0] + (b[0] - a[0]) * far, y = a[1] + (b[1] - a[1]) * far;
    c.strokeStyle = `rgba(255,122,26,${0.5 * clear})`;
    c.lineWidth = 1.2;
    c.setLineDash([2, 6]);
    c.beginPath();
    c.moveTo(...a);
    c.lineTo(x, y);
    c.stroke();
    c.setLineDash([]);
    T.halo(c, x, y, 16, '255,170,90', 0.9 * clear);
  }
};
