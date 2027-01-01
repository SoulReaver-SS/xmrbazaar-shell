// The small drawings in the settings. In the look with pictures you tap right in them, so every one is made of buttons.
// They are drawn with the colors of the theme, so they fit it, and nobody's listings are on them.
var Shell = globalThis.Shell || (globalThis.Shell = {});
Shell.svg = function (path, box = '0 0 24 24', fill = false) {
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', box);
  svg.setAttribute('aria-hidden', 'true');
  for (const d of [path].flat()) {
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', d);
    svg.append(p);
  }
  svg.classList.add(fill ? 'filled' : 'lines');
  return svg;
};
Shell.ICONS = {
  alerts: 'M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 2h-15zM10 21.200h4', follow: ['M2 12c2.500-4.500 6-7 10-7s7.500 2.500 10 7c-2.500 4.500-6 7-10 7s-7.500-2.500-10-7z', 'M12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6z'],
  themes: 'M12 3c3.500 4.500 6 7.500 6 11a6 6 0 0 1-12 0c0-3.500 2.500-6.500 6-11z', icon: ['M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4z', 'M12 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8z'],
  people: ['M12 4a4 4 0 1 0 0 8 4 4 0 1 0 0-8z', 'M4 21c0-4 3.500-6.500 8-6.500s8 2.500 8 6.500'], listings: ['M5 3h14v18H5z', 'M8 8h8M8 12h8M8 16h5'], messages: 'M4 4h16v12h-9l-5 4v-4H4z',
  trollbox: ['M3 4h18v16H3z', 'M3 8.500h18', 'M6.500 12.500h8M6.500 16h5'], forum: ['M3 3h12v9H8l-5 4z', 'M18 8h3v13l-4-3.500H9.500V15'], browsing: ['M3 11.500L12 4l9 7.500', 'M5.500 10v10h13V10', 'M10 20v-6h4v6'],
  backup: ['M12 3v11M7.500 10l4.500 4.500 4.500-4.500', 'M4 17v4h16v-4'], dev: 'M8 7l-5 5 5 5M16 7l5 5-5 5M13.600 4.500l-3.200 15', about: ['M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18z', 'M12 11v6M12 7.200v.3'],
  search: ['M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 1 0 0-13z', 'M15.500 15.500L21 21'], back: 'M15 5l-7 7 7 7', go: 'M9 5l7 7-7 7', down: 'M6 9l6 6 6-6', bubble: 'M4 5h16v11h-9l-4 3.500V16H4z',
  gear: 'M19.400 13a7.600 7.600 0 0 0 0-2l2-1.600-2-3.400-2.400 1a7.600 7.600 0 0 0-1.700-1L15 3.500h-4l-.4 2.500a7.600 7.600 0 0 0-1.700 1l-2.400-1-2 3.400 2 1.600a7.600 7.600 0 0 0 0 2l-2 1.600 2 3.400 2.400-1a7.600 7.600 0 0 0 1.700 1l.4 2.500h4l.4-2.500a7.600 7.600 0 0 0 1.700-1l2.400 1 2-3.400ZM13 15.200a3.200 3.200 0 1 1 0-6.400 3.200 3.200 0 0 1 0 6.400Z',
};
Shell.icon = (name) => Shell.svg(Shell.ICONS[name]);

Shell.pictures = function () {
  'use strict';
  const el = Shell.el, Time = Shell.schedule;
  const press = (what, name, on, run, ...inside) => el('button.' + what, { type: 'button', 'aria-label': name, 'aria-pressed': on, onclick: run }, inside);

  /** How often to check: a line with a stop for each speed. */
  function steps(speeds, now, set) {
    const name = (v) => (v === 0 ? 'Off' : v === Time.INSTANT ? 'Instant' : v === 60 ? '60 min' : String(v)), order = [...speeds].sort(([a], [b]) => (b === 0) - (a === 0) || (a === Time.INSTANT) - (b === Time.INSTANT) || b - a);
    return el('div.pic.steps', { style: `--n:${order.length}` },
      el('div.stops', {}, order.map(([v, long]) => press('stop', long, v === now, () => set(v), el('i'), el('span', {}, name(v))))));
  }
  /** A day as a bar, with a piece for each row of the schedule. */
  function day(slots, on) {
    const bar = el('div.bar'), at = (m) => Time.speedAt(slots, new Date(2026, 0, 7, 0, m).getTime()); // a Wednesday
    let from = 0;
    for (let m = 15; m <= 1440; m += 15) {
      if (m < 1440 && at(m) === at(from)) continue;
      const speed = at(from), fast = speed === 0 ? 0 : speed < 0 || speed <= 5 ? 3 : speed <= 15 ? 2 : 1, wide = (m - from) / 14.400;
      bar.append(el('span.f' + fast, { style: `width:${wide}%` }, wide > 13 ? (speed === 0 ? 'off' : speed < 0 ? 'instant' : speed + ' min') : ''));
      from = m;
    }
    return el('div.pic.day' + (on ? '' : '.dim'), { 'aria-hidden': true }, bar, el('div.scale', {}, ['0:00', '6:00', '12:00', '18:00', '24:00'].map((t) => el('span', {}, t))));
  }
  /** What an alert about a message says, as three alerts. */
  const samples = (now, set) => el('div.pic.samples', {}, [[2, 'Who wrote and what', el('b', {}, 'Sam'), 'Hi, is the bike still available?'], [1, 'Only who wrote', '', ['New message from ', el('b', {}, 'Sam')]], [0, 'Only that something is new', '', 'You have a new message']]
    .map(([v, name, title, text]) => press('sample', name, v === now, () => set(v), Shell.icon('bubble'), el('span', {}, title, el('span', {}, text)), el('i.dot'))));
  const chips = (list, set) => el('div.pic.chips', {}, list.map(([id, name, on]) => press('chip', name, on, () => set(id, !on), name)));

  /** The homepage in small. Tapping a part hides it. */
  function home(parts) {
    const box = (n, what) => Array.from({ length: n }, () => el('i.' + what));
    const inside = {
      new: () => [el('b.btn', {}, 'New Listing')], stats: () => [el('i.strip')], banner: () => [el('i.art'), el('i.art.small')], icons: () => box(6, 'round'), buttons: () => ['Buy & Sell', 'Map', 'Forum'].map((t) => el('b.btn', {}, t)),
      ad: () => [el('i.line.hot')], featured: () => box(2, 'card'), lines: () => [el('i.line')], browse: () => [el('b.btn', {}, 'Browse 9228 listings')],
    };
    const name = { new: 'New Listing button', stats: 'Users and orders', banner: 'Banner', icons: 'Shop with Monero', buttons: 'Buttons', ad: 'Ad line', featured: 'Featured', lines: 'Lines under the headings', browse: '"Browse" buttons' };
    const part = (p) => press('part.' + p.part, `${p.title}: ${p.on ? 'hidden' : 'shown'}`, p.on, () => p.set(!p.on), el('span.name', {}, name[p.part]), el('span.inside', {}, inside[p.part]()), Shell.svg(p.on ? ['M2 12c2.500-4.500 6-7 10-7s7.500 2.500 10 7c-2.500 4.500-6 7-10 7s-7.500-2.500-10-7z', 'M12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6z', 'M4 20L20 4'] : Shell.ICONS.follow));
    const news = el('div.part.plain', { 'aria-hidden': true }, el('span.name', {}, 'What\'s new'), el('span.inside', {}, box(2, 'card')));
    return el('div.pic.home', {}, el('div.site', {}, el('div.head', { 'aria-hidden': true }, el('em', {}, 'xmr'), 'bazaar', el('span', {}, box(3, 'bead'))), parts.map((p) => [p.part === 'lines' && news, part(p)])));
  }
  /** Three small pages with the box on one side, and the slider. moved gets the number while you drag. */
  function trollbox(place, clear, set, slider) {
    const pages = [['left', 'Left'], ['middle', 'Middle'], ['right', 'Right']].map(([id, name]) => press('spot', name, id === place, () => set(id), el('span.page', {}, el('i.' + id, { style: `--clear:${clear}%` })), el('span', {}, name)));
    const line = slider((v) => pages.forEach((p) => p.querySelector('i').style.setProperty('--clear', v + '%')));
    return el('div.pic.troll', {}, el('div.spots', {}, pages), line);
  }
  /** A look of the settings in small. */
  function look(id) {
    const bars = (n) => Array.from({ length: n }, (_, i) => el('i.bar', { style: `width:${[62, 88, 74, 52, 80, 66][i % 6]}%` }));
    return el('span.mini.m-' + id, { 'aria-hidden': true }, {
      text: () => bars(6), pictures: () => [el('span.two', {}, el('i'), el('i')), bars(1), el('i.block')], office: () => [el('i.title'), el('span.tabs', {}, el('i'), el('i'), el('i')), el('i.check'), bars(2)],
      setup: () => [el('i.title'), bars(4), el('i.meter')], desktop: () => [el('i.title'), el('i.check'), bars(2), el('i.block')], handheld: () => [el('i.stall'), bars(4)],
    }[id]());
  }
  const looks = (list, now, set) => el('div.pic.looks', {}, list.map(([id, name]) => press('look', name, id === now, () => set(id), look(id), el('span', {}, name))));

  // ---- pictures for listings without a photo -----------------------------------------------------------------
  const KINDS = ['camera', 'work', 'auction', 'rent'];
  function photo(set, kind, i) {
    if (set === 'black') return el('i.photo.black');
    if (set === 'static') return el('i.photo.static');
    if (set === 'site') return el('i.photo.gray', {}, Shell.svg(['M4 8h4l1.500-2.500h5L16 8h4v11H4z', 'M12 10.500a3 3 0 1 0 0 6 3 3 0 1 0 0-6z']));
    const look = /dark/.test(set) ? 'night' : 'light', n = 1 + i % 4;
    const file = /^mini/.test(set) ? `mini_${{ camera: 'sale' }[kind] || kind}_${look}.svg` : /cameras/.test(set) || kind === 'camera' ? `camera_${n}_${look}.webp` : `${kind}_${n}_${look}.svg`;
    return el('img.photo', { src: 'photos/' + file, alt: '' });
  }
  const photos = (set, most = 3) => el('span.photos', { 'aria-hidden': true }, KINDS.slice(0, most).map((kind, i) => photo(set, kind, i)));

  return { steps, day, samples, chips, home, trollbox, looks, look, photos };
};
