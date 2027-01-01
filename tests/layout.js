// Finds what a font does to a page: text that wraps, sticks out, is cut off or moves, compared with the site's own font.
// Runs in a page. layout.font(id) puts a font on the way font.js does, layout.look() measures, layout.compare() says what changed.
// The page has font.js itself as window.fontjs = function (app, prefs) {...}.
window.layout = (function () {
  const sheets = document.adoptedStyleSheets, had = [...sheets];
  async function font(id, app) {
    document.adoptedStyleSheets = [...had]; window.__bazaarShellFont = false;
    document.fonts.forEach((f) => { if (/^"?Bazaar/.test(f.family)) document.fonts.delete(f); });
    if (id !== 'site') window.fontjs(app || null, { font: id });
    for (let i = 0; id !== 'site' && i < 60; i++) { await new Promise((r) => setTimeout(r, 50)); const mine = [...document.fonts].filter((f) => /Bazaar/.test(f.family)); if (mine.length && mine.every((f) => f.status === 'loaded')) break; }
    await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 60)));
    return [...document.fonts].filter((f) => /Bazaar/.test(f.family)).map((f) => f.weight + ' ' + f.status);
  }
  const name = (el) => { const own = (e) => e.tagName.toLowerCase() + [...e.classList].filter((c) => !/^(bz|active)/.test(c)).slice(0, 2).map((c) => '.' + c).join('') + (e.id && !/\d/.test(e.id) ? '#' + e.id : ''); return (el.classList.length || el.id ? '' : own(el.parentElement) + ' > ') + own(el); };
  /** Each piece of text on the page: where it is, on how many lines, and by how much its box cuts it off. */
  function look() {
    const all = [], walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), range = document.createRange();
    while (walker.nextNode()) {
      const node = walker.currentNode, el = node.parentElement;
      if (!node.data.trim() || /^(SCRIPT|STYLE|NOSCRIPT|OPTION|TEXTAREA)$/.test(el.tagName) || el.closest('.trollbox-messages')) continue;
      range.selectNodeContents(node);
      const rects = [...range.getClientRects()].filter((r) => r.width > 1), key = node;
      if (!rects.length || getComputedStyle(el).visibility === 'hidden') { all.push({ key, none: true }); continue; }
      const left = Math.min(...rects.map((r) => r.left)), right = Math.max(...rects.map((r) => r.right)), top = Math.min(...rects.map((r) => r.top)), bottom = Math.max(...rects.map((r) => r.bottom));
      const lines = new Set(rects.map((r) => Math.round(r.top / 4))).size;
      let cut = 0, out = 0, box = el, fixed = false;
      while (getComputedStyle(box).display === 'inline' && box.parentElement) box = box.parentElement;
      const b = box.getBoundingClientRect(); out = Math.max(0, right - b.right, b.left - left);
      for (let p = el; p && p !== document.body; p = p.parentElement) {
        const s = getComputedStyle(p), r = p.getBoundingClientRect();
        if (s.position === 'fixed' || s.position === 'sticky') fixed = true;
        if (/hidden|clip/.test(s.overflowX)) cut = Math.max(cut, right - r.right);
        if (/hidden|clip/.test(s.overflowY)) cut = Math.max(cut, Math.min(bottom - r.bottom, 40));
        if (/auto|scroll/.test(s.overflowX)) break;
      }
      all.push({ key, el, lines, cut: Math.max(0, cut), out, fixed, x: left, y: top, box: [b.width, b.height], text: node.data.trim().length });
    }
    return { all, wide: document.documentElement.scrollWidth, high: document.documentElement.scrollHeight };
  }
  /** What is worse than before, by kind and by place: {kind: {place: [how often, by how much at most]}}. */
  function compare(was, now) {
    const found = {}, note = (kind, el, much) => { const k = (found[kind] = found[kind] || {}), n = name(el); k[n] = [(k[n] ? k[n][0] : 0) + 1, Math.max(k[n] ? k[n][1] : 0, Math.round(much))]; };
    const then = new Map(was.all.map((t) => [t.key, t]));
    for (const t of now.all) {
      const o = then.get(t.key);
      if (!o || o.none || t.none) continue;
      if (o.lines === 1 && t.lines > 1) note('wraps', t.el, t.lines); // a long text may break elsewhere, a label may not
      if (t.cut > o.cut + 2) note('cut off', t.el, t.cut - o.cut);
      if (t.out > o.out + 4) note('sticks out', t.el, t.out - o.out);
      if (t.fixed && (Math.abs(t.y - o.y) > 2 || Math.abs(t.box[1] - o.box[1]) > 2)) note('moves', t.el, Math.max(Math.abs(t.y - o.y), Math.abs(t.box[1] - o.box[1])));
      else if (o.lines === 1 && t.lines === 1 && Math.abs(t.box[1] - o.box[1]) > 2) note('higher or lower', t.el, Math.abs(t.box[1] - o.box[1]));
    }
    if (now.wide > was.wide + 1) found['page too wide'] = { page: [1, now.wide - was.wide] };
    found.height = Math.round((now.high / was.high - 1) * 1000) / 10;
    return found;
  }
  return { font, look, compare };
})();
