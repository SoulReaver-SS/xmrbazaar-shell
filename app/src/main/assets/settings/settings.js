// The settings, for the Android app and the browser extension. What there is to set stands in list.js, and this draws it: with full
// texts, or with pictures and short lines, or in one of the retro looks, which settings.css only dresses differently.
(async function () {
  'use strict';
  const APP = !!Shell.app, FIREFOX = !!Shell.firefox, Time = Shell.schedule, el = Shell.el, $ = (id) => document.getElementById(id), host = Shell.host, draws = Shell.pictures();
  let s = await Shell.load(), list = null, asked = '';

  // ---- windows ---------------------------------------------------------------------------------------
  /** A short line at the bottom that goes away by itself. */
  function toast(text) {
    if (!text) return;
    $('toast').textContent = text;
    $('toast').hidden = false;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => { $('toast').hidden = true; }, 4000);
  }
  const button = (text, run, main) => el(main ? 'button.main' : 'button', { type: 'button', onclick: run }, text);
  /** @param buttons [[label, run, main]]. run may return false to keep the window open, for example when a field is still empty. */
  function dialog(title, body, buttons) {
    const box = el('dialog', { onclose: () => box.remove(), onclick: (e) => { if (e.target === box) box.close(); } }, el('div.inside', {}, el('h2', {}, title), body,
      el('div.buttons', {}, buttons.map(([label, run, main]) => button(label, async () => { if (!run || (await run()) !== false) box.close(); }, main)))));
    document.body.append(box);
    box.showModal();
    return box;
  }
  const ask = (title, text, label, run, more = []) => dialog(title, text.filter(Boolean).map((t) => el('p', {}, t)), [...more, ['Cancel'], [label, run, true]]);
  /** One out of a list. options: [[value, name]] */
  /** @param look for a long list: {group: under which heading a value stands, style: how its name looks} */
  function choose(title, options, now, set, pictures, look) {
    const part = (i) => look?.group(options[i][0]), heading = (i) => (look && part(i) !== (i ? part(i - 1) : '') ? el('h4.part-of', { role: 'presentation' }, part(i)) : null);
    const box = dialog(title, el('div.options', { role: 'radiogroup', 'aria-label': title }, options.flatMap(([value, name], i) =>
      [heading(i), el('button.option', { type: 'button', role: 'radio', 'aria-checked': String(value === now), onclick: () => { box.close(); if (value !== now) set(value); } }, el('i.dot'), el('span', { style: look?.style(value) }, name), pictures?.(value))])), [['Cancel']]);
    box.querySelector('[aria-checked=true]')?.scrollIntoView({ block: 'nearest' });
  }
  const field = (props) => el('input', { type: 'text', spellcheck: false, autocapitalize: 'off', ...props });
  const clockField = (name, minute, set) => el('input', { type: 'time', 'aria-label': name, value: Time.clock(minute), onchange: (e) => { const [h, m] = e.target.value.split(':').map(Number); if (h >= 0) set(h * 60 + m); } });
  /** A bordered box with what is picked and an arrow, so people see that there is more to choose from. */
  const picker = (label, now, run, more) => el('button.pick', { type: 'button', 'aria-label': `${label}: ${now}`, 'aria-haspopup': 'dialog', onclick: run }, more, el('span', {}, now), Shell.icon('down'));
  const pickName = (then) => (e) => {
    e.preventDefault();
    const input = e.target.querySelector('input'), name = input.value.trim().replace(/^@/, '');
    if (!Shell.isName(name)) return toast('That is not a username');
    input.value = '';
    then(name);
  };
  const boxes = (title, text, choices, now, set, label) => {
    let picked = [], main = null;
    const body = el('div', {}, el('p', {}, text), Shell.boxes(choices, now, (ticked) => { picked = ticked; if (main && !label) main.disabled = !ticked.length; }));
    return { body, get: () => picked, watch: (b) => { main = b; } };
  };

  const ui = {
    ...draws, ask, toast,
    /** Asks for a name first. */
    person(verb, then) {
      const input = field({ placeholder: 'Username', 'aria-label': 'Username' });
      dialog(verb + ' someone', input, [['Cancel'], [verb, () => {
        const name = input.value.trim().replace(/^@/, '');
        if (!Shell.isName(name)) { toast('That is not a username'); return false; }
        setTimeout(() => then(name));
      }, true]]);
      input.focus();
    },
    addPerson: (verb, then) => el('form.add', { onsubmit: pickName(then) }, field({ placeholder: 'Username', 'aria-label': `${verb} someone` }), el('button', {}, verb)),
    /** Names in boxes of the same width. */
    names: (names, change, remove) => el('ul.names', {}, names.map((name) => el('li', {}, el('button.name', { type: 'button', title: name, 'aria-label': `${name}, change what is hidden`, onclick: () => change(name) }, name),
      el('button.x', { type: 'button', title: 'Show again', 'aria-label': `Show ${name} again`, onclick: () => remove(name) }, '✕')))),
    /** The same boxes as on the site. Someone new starts with all of them ticked. */
    hide(name) {
      const now = s.placesHidden(name), b = boxes('', 'Untick what you still want to see. They are not told.', Shell.PLACES, now.length ? now : Shell.PLACES.map((p) => p.id));
      const box = dialog(now.length ? `Hiding ${name}` : `Hide ${name}?`, b.body, [...(now.length ? [['Stop hiding', () => Shell.setHidden(name, [])]] : []), ['Cancel'], [now.length ? 'Save' : 'Hide', () => Shell.setHidden(name, b.get()), true]]);
      b.watch(box.querySelector('.buttons').lastChild);
    },
    follow(name) {
      const now = s.followsFor(name), b = boxes('', 'Tick what you want to hear about.', Shell.FOLLOWS, now.length ? now : Shell.FOLLOWS.map((f) => f.id));
      const box = dialog(s.isFollowed(name) ? `Following ${name}` : `Follow ${name}?`, b.body, [...(s.isFollowed(name) ? [['Unfollow', () => Shell.setFollowed(name, false)]] : []), ['Cancel'],
        [s.isFollowed(name) ? 'Save' : 'Follow', async () => { await Shell.setFollows(name, b.get()); await host.allow(); }, true]]);
      b.watch(box.querySelector('.buttons').lastChild);
    },
    wide() {
      const b = boxes('', 'Tick the parts of the site that should go as wide as the window.', Shell.WIDE.map(([id, title]) => ({ id, title })), s.wide, null, 'Save');
      dialog('Full width', b.body, [['Cancel'], ['Save', () => Shell.save({ wide: b.get().join('\n') }), true]]);
    },
    /** A list of words, one per line, for one setting. */
    lines(title, key, about, example) {
      const text = el('textarea', { rows: 5, value: s.lines(key).join('\n'), placeholder: example, spellcheck: false, 'aria-label': 'Words' });
      dialog(title, [el('p', {}, about), text], [['Cancel'], ['Save', () => Shell.save({ [key]: text.value.split('\n').map((l) => l.trim().slice(0, 500)).filter(Boolean).join('\n') || null }), true]]);
      text.focus();
    },
    /** One line of the words you watch for, and where. */
    watchWords(old, where) {
      const text = field({ value: old, placeholder: 'thinkpad', maxLength: 500, 'aria-label': 'Words' }), b = boxes('', 'Where to look for them', Shell.WHERE, where);
      const box = dialog(old ? 'Words you watch for' : 'Add words', [text, b.body], [...(old ? [['Delete', () => Shell.setWords(old, '', [])]] : []), ['Cancel'], ['Save', async () => {
        const line = text.value.trim().replace(/\s+/g, ' ');
        if (!line.split(' ').some((word) => word[0] !== '-' && word)) { toast('Type at least one word without a - in front'); return false; }
        await Shell.setWords(old, line, b.get());
        await host.allow();
      }, true]]);
      b.watch(box.querySelector('.buttons').lastChild);
      text.focus();
    },
    /** The same box stays while the page is drawn again, with what you typed. */
    chat: () => (ui.chatBox = ui.chatBox || chatSearch()),
    /** One row of the schedule. */
    slot(slot, speeds, keep, remove) {
      let now = { ...slot };
      const day = el('select', { 'aria-label': 'Days', onchange: (e) => { now.days = e.target.value; } }, Object.entries(Time.DAYS).map(([id, name]) => el('option', { value: id, selected: id === now.days }, name)));
      const speed = el('select', { 'aria-label': 'How often', onchange: (e) => { now.speed = speeds[e.target.selectedIndex][0]; } }, speeds.map(([v, name]) => el('option', { selected: v === now.speed }, name)));
      dialog(remove ? 'Change these hours' : 'New hours', el('div.fields', {}, el('label', {}, 'From', clockField('From', now.from, (v) => { now.from = v; })), el('label', {}, 'To', clockField('To', now.to, (v) => { now.to = v; })), el('label', {}, 'Days', day), el('label', {}, 'How often', speed)),
        [...(remove ? [['Delete', remove]] : []), ['Cancel'], ['Save', () => keep(now), true]]);
    },
    times: (quiet) => el('div.times', {}, clockField('Quiet from', quiet.from, (v) => Shell.save({ quiet_from: v })), ' to ', clockField('Quiet until', quiet.to, (v) => Shell.save({ quiet_to: v }))),
    note(old) {
      let kind = old.kind || 'plain';
      const text = el('textarea', { rows: 4, value: old.text, 'aria-label': 'Your note' });
      dialog('Your note on ' + old.name, [text, el('div.kinds', { role: 'radiogroup', 'aria-label': 'Kind of note' }, Object.entries(Shell.KINDS).map(([id, name]) => el('label', {}, el('input', { type: 'radio', name: 'kind', checked: id === kind, onchange: () => { kind = id; } }), name)))],
        [['Delete', () => { ask(`Delete your note on ${old.name}?`, ['This cannot be undone.'], 'Delete', () => Shell.setNote(old.name, '', 'plain')); }], ['Cancel'], ['Save', () => Shell.setNote(old.name, text.value, kind), true]]);
    },
    reply(old, keep, remove) {
      const text = el('textarea', { rows: 4, value: old, placeholder: 'Yes, still available. Ships within 2 days.', 'aria-label': 'Reply' });
      dialog(remove ? 'Change reply' : 'New saved reply', text, [...(remove ? [['Delete', remove]] : []), ['Cancel'], ['Save', () => (text.value.trim() ? keep(text.value.trim()) : false), true]]);
      text.focus();
    },
    autoReply() {
      const on = s.raw.auto_reply === true, text = el('textarea', { rows: 4, maxLength: 2000, value: s.raw.auto_reply_text || '', placeholder: 'Thanks for your message! I am away and will answer within a day.', 'aria-label': 'What to answer' });
      dialog('Auto reply', [el('p', {}, 'The app sends this in your name when someone messages you. It needs Instant messages, and your phone has to be on and online.'), text],
        [...(on ? [['Turn off', () => Shell.save({ auto_reply: false })]] : []), ['Cancel'], [on ? 'Save' : 'Turn on', () => (text.value.trim() ? Shell.save({ auto_reply: true, auto_reply_text: text.value.trim() }) : false), true]]);
    },
    photoBox: (now, all, open) => el('div.pic.photobox', {}, draws.photos(now, 4), picker('Pictures', all.find(([id]) => id === now)[1], open)),
    photoStrip: (now) => s.look === 'text' && now !== 'site' && el('div.strip', {}, draws.photos(now, 4)),
    lookPictures: (id) => draws.look(id),
    trollbox: (place, clear) => draws.trollbox(place.now, clear.now, place.set, (moved) => slider(clear, moved)),
  };

  /** Looks through the saved trollbox chat while you type. */
  function chatSearch() {
    const input = field({ type: 'search', placeholder: 'Word or name', 'aria-label': 'Search the saved chat' }), list = el('div.card.said', {}), line = el('p.note', { role: 'status' });
    let asked = 0, soon = 0;
    const look = async () => {
      const mine = ++asked, [found, count] = await Promise.all([host.chat('search', input.value), host.chat('count')]);
      if (mine !== asked) return;
      line.textContent = `${count[0].toLocaleString('en')} ${count[0] === 1 ? 'message is' : 'messages are'} saved here. ` + (!found.length ? (count[0] ? 'None of them has that.' : 'New ones get saved while a page with the trollbox is open.') : found.length >= 200 ? 'These are the newest 200 that fit.' : '');
      list.hidden = !found.length;
      list.replaceChildren(...found.map((m) => el('div.row', {}, el('div.words', {}, el('b', {}, m.name), el('small', {}, m.text)), el('small.when', {}, new Date(m.at * 1000).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })))));
    };
    input.addEventListener('input', () => { clearTimeout(soon); soon = setTimeout(look, 150); });
    look();
    return el('div', {}, el('div.add', {}, input), line, list);
  }

  // ---- one setting --------------------------------------------------------------------------------------
  const label = (i) => (i.experimental ? 'Experimental' : i.untested ? 'Automated tests only' : '');
  const slug = (i) => (i.key || i.title).toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const spread = new Set(); // whose explanation is open
  /** A slider with a few places, each with a name. */
  function steps(i) {
    const last = i.steps.length - 1, name = el('output', {}, i.steps[i.now]), line = el('input', { type: 'range', min: 0, max: last, step: 1, value: i.now, 'aria-label': i.title, 'aria-valuetext': i.steps[i.now] });
    const show = () => { name.textContent = i.steps[line.value]; line.setAttribute('aria-valuetext', i.steps[line.value]); line.style.setProperty('--at', (line.value / last) * 100 + '%'); };
    line.addEventListener('input', show);
    line.addEventListener('change', () => i.set(Number(line.value)));
    show();
    return el('div.slider', {}, line, name);
  }
  /** A number between two ends: a slider and a box to type it in. */
  function slider(i, moved = i.moved || (() => {})) {
    if (i.steps) return steps(i);
    const fit = (v) => Math.max(0, Math.min(100, Math.round(Number(v)) || 0));
    const line = el('input', { type: 'range', min: 0, max: 100, value: i.now, 'aria-label': i.title }), number = el('input', { type: 'number', min: 0, max: 100, value: i.now, 'aria-label': i.title + ', number', inputMode: 'numeric' });
    const show = (v) => { line.style.setProperty('--at', v + '%'); moved(v); };
    line.addEventListener('input', () => { number.value = line.value; show(fit(line.value)); });
    line.addEventListener('change', () => i.set(fit(line.value)));
    number.addEventListener('input', () => { if (number.value !== '') { line.value = fit(number.value); show(fit(number.value)); } });
    number.addEventListener('change', () => { number.value = fit(number.value); i.set(fit(number.value)); });
    show(i.now);
    return el('div.slider', {}, line, number);
  }
  /** @param rich in the look with pictures, and in the retro ones */
  function setting(i, rich) {
    const rests = s.on('js_free') && i.rests, out = i.account && s.accountOff, held = out || rests?.stops, id = slug(i), title = el('b', { id: 't-' + id }, i.title), off = held || i.locked, tag = label(i);
    const name = i.kind === 'choice' && !i.faded ? i.options.find(([v]) => v === i.now)?.[1] || i.short : i.short;
    const text = i.text || (rich ? '' : i.short), short = rich ? (i.kind === 'choice' && !i.pic && !i.faded ? name : i.short || i.text) : '', opened = spread.has(id);
    const full = (hidden) => (text || tag) && el('small.full', { id: 'd-' + id, hidden }, tag && el('b.trial', {}, tag + '. '), text);
    const act = off ? null : { switch: () => i.set(!i.on), choice: () => choose(i.title, i.options, i.now, i.set, i.previews, i.look), open: i.run, set: null, slider: null }[i.kind];
    const more = rich && (tag || (i.text && i.text !== short)); // nothing to read behind it, no question mark
    const words = el('div.words', {}, title, rich ? short && el('small', {}, short) : full(false), (held || rests) && el('small.why', { id: 'w-' + id }, `${!held ? rests.text + ' That is JavaScript-free mode.' : `Off, because ${[out && 'you keep your account out of this', rests?.stops && 'JavaScript-free mode is on'].filter(Boolean).join(' and ')}.${rests?.text ? ' ' + rests.text : ''}`} `,
      el('a', { href: '#dev' }, out && rests ? 'Both switches are under Dev' : 'The switch is under Dev')));
    const box = el('input.switch', { type: 'checkbox', role: 'switch', checked: !!i.on && !held, disabled: !!off, 'aria-labelledby': 't-' + id, onchange: (e) => i.set(e.target.checked) });
    const side = el('div.side', {},
      i.extra?.map(([t, run]) => button(t, run)),
      more && el('button.help', { type: 'button', 'aria-expanded': String(opened), 'aria-label': 'More about ' + i.title, onclick: () => { if (!spread.delete(id)) spread.add(id); draw(); } }, '?'),
      i.kind === 'switch' && box,
      i.kind === 'choice' && !(rich && i.pic) && (rich ? el('button.go', { type: 'button', disabled: !!off, 'aria-label': `${i.title}: ${name}`, onclick: act }, Shell.icon('go')) : picker(i.title, name, act, i.previews?.(i.now))),
      i.kind === 'open' && act && (rich ? el('button.go', { type: 'button', 'aria-label': `${i.verb}: ${i.title}`, onclick: act }, Shell.icon('go')) : button(i.verb, act)),
      i.kind === 'slider' && slider(i));
    // Whoever can't see that it is dimmed hears why it can't be pressed.
    side.querySelectorAll('button:not(.help), input').forEach((x) => { if (held) x.disabled = true; if (held || rests) x.setAttribute('aria-describedby', 'w-' + id); });
    const row = el('div.row' + (i.faded ? '.faded' : '') + (held ? '.held' : '') + (act || i.kind === 'switch' ? '.can' : '') + (i.wide ? '.tall' : ''), { id: 's-' + id,
      onclick: (e) => { if (act && !e.target.closest('button, input, select, a, textarea, .full') && !String(getSelection())) act(); } }, words, side);
    const pic = rich && i.pic && !held && i.pic(act);
    const body = typeof i.body === 'function' && i.body();
    const parts = [pic, row, more && full(!opened), body && el('div.body', {}, body)];
    if (i.kind !== 'set' || (rich && i.pic)) return pic ? el('div.block', {}, parts) : parts;
    return i.items.map((x) => setting(x, rich)); // without the picture, each of its parts has a line of its own
  }
  /** Rows that belong together stand in one box. A drawing gets a box of its own. */
  function group(g, rich) {
    if (!g) return null;
    const items = (g.items || []).filter(Boolean), out = [];
    let rows = [];
    const close = () => { if (rows.length) out.push(el('div.card', {}, rows)); rows = []; };
    for (const i of items) {
      const drawn = setting(i, rich);
      if (drawn instanceof Node) { close(); out.push(el('div.card.drawn', {}, drawn)); continue; }
      if (i.kind === 'set' && i.heading) { close(); out.push(el('h2', {}, i.heading), el('div.card', {}, drawn)); continue; }
      rows.push(drawn);
    }
    close();
    const note = g.note && el(g.warn ? 'p.warn' : 'p.note', {}, g.note);
    return [g.title && el('h2', {}, g.title), items.length ? out : null, note, !items.length && g.empty && el('p.note', {}, g.empty), g.node?.()];
  }

  // ---- themes -------------------------------------------------------------------------------------------
  let scenes = null, shownGroup = null;
  /** Color schemes and scenes as small pictures of themselves. */
  const cards = (themes) => el('div.themes', {}, themes.map((t) => {
    const on = t.id === s.themeId, changed = t.changed && !t.copy, edit = () => { location.hash = 'theme-' + t.id; };
    const box = el('div.theme' + (on ? '.on' : ''), { oncontextmenu: (e) => { e.preventDefault(); edit(); } },
      el('button', { type: 'button', 'aria-pressed': on, onclick: () => Shell.save({ theme: t.id }) }, el('span', {}, t.name + (changed ? '  •' : '')), el('div.bar', {}, el('i'), el('i'))),
      el('button.gear', { type: 'button', title: `Change ${t.name}`, 'aria-label': `Change ${t.name}`, onclick: edit }, Shell.svg(Shell.ICONS.gear, '1 0 24 24', true)));
    Shell.dress(t, box);
    box.style.setProperty('--ring', s.theme.color('text'));
    return box;
  }));
  const press = APP ? 'Tap' : 'Click';
  /** One page with two halves. It opens on the half that your theme is from. */
  function themes() {
    const now = scenes ?? !!s.theme.season, plain = s.themes.filter((t) => !t.season), groups = Object.keys(Shell.data.groups).filter((g) => plain.some((t) => t.group === g));
    const shown = groups.includes(shownGroup) ? shownGroup : groups.includes(s.theme.group) ? s.theme.group : groups[0];
    return [
      el('div.halves', {}, [[false, 'Color schemes'], [true, 'Scenes']].map(([value, name]) => el('button', { type: 'button', 'aria-pressed': value === now, onclick: () => { scenes = value; draw(); } }, name))),
      now ? el('p', {}, `Colors plus something going on behind and around the page. ${press} one to use it, and its gear to choose what shows. In your messages it stays behind the text. Orders and forms always stay clear.`)
        : [el('p', {}, `These only change colors. ${press} one to use it, and its gear to change colors, fonts, corners and more. A dot marks the ones you changed.`),
          el('div.tabs', {}, groups.map((g) => el('button', { type: 'button', 'aria-pressed': g === shown, onclick: () => { shownGroup = g; draw(); } }, Shell.data.groups[g])))],
      cards(now ? s.themes.filter((t) => t.season) : plain.filter((t) => t.group === shown)),
      el('div.card.gapped', {}, setting({ kind: 'open', title: 'Add a theme from a code', short: 'Someone shared one with you', text: 'Paste the code of a theme that someone shared. You see it first, and it becomes a copy of its own, so none of yours change.', verb: 'Paste', run: pasteTheme }, s.look !== 'text'),
        s.themes.some((t) => t.changed && !t.copy) && setting({ kind: 'open', title: 'Reset all themes', short: 'Back to how they came', text: 'Puts every one back to how it came. Copies you saved stay.', verb: 'Reset',
          run: () => ask('Reset all of them?', ['Everything you changed about any color scheme or scene goes away. Only the copies you saved stay.'], 'Reset', Shell.resetAllThemes) }, s.look !== 'text')),
    ];
  }
  const preview = (t) => {
    const box = el('div.preview' + (t.changes.bar === 'accent' ? '.bar' : ''), { 'aria-label': 'Preview' }, el('div.top', {}, el('em', {}, 'xmr'), 'bazaar', el('span', {}, t.name)),
      el('div.piece', {}, el('div', {}, el('b', {}, 'ThinkPad X220, coreboot'), el('small', {}, '0.35 XMR, by ', el('u', {}, '@seller'))), el('span.buy', {}, 'Buy')));
    Shell.dress(t, box);
    box.style.fontFamily = Shell.fontOf(t.font);
    return box;
  };
  function pasteTheme() {
    const text = el('textarea', { rows: 4, placeholder: Shell.CODE + '...', spellcheck: false, 'aria-label': 'Code' });
    dialog('Add a theme from a code', [el('p', {}, 'Paste the whole code here.'), text], [['Cancel'], ['Look at it', () => {
      let found;
      try { found = Shell.readTheme(text.value); } catch (e) { toast(e.message); return false; }
      const t = Shell.themes.find('shared', [{ id: 'shared', name: found.name, base: found.base }], { shared: found.changes });
      setTimeout(() => dialog(found.name, [preview(t), el('p', { style: 'margin-top:14px' }, `Made from ${s.themeOf(found.base).name}. ` + (found.unknown ? 'It comes from a newer version, so some of it is left out here.' : 'It is saved as a copy of its own.'))],
        [['Cancel'], ['Add and use it', async () => { await Shell.addTheme(found); scenes = !!t.season; toast('Added, and in use now'); }, true]]));
    }, true]]);
    text.focus();
  }
  /** Opens a file of the kind, and hands it over. */
  function file(accept, use, wrong) {
    const input = el('input', { type: 'file', accept, hidden: true, onchange: async () => {
      const picked = input.files[0];
      input.remove();
      if (!picked) return;
      try { await use(picked); } catch (e) { toast(wrong); }
    } });
    document.body.append(input);
    input.click();
  }
  /** Your own picture, cursor and music. They stay on this device and are part of no backup and no shared theme. */
  /** In JavaScript-free mode only the colors of a theme and the shapes that come with them stay, see colors.js. In the app not even those, but the text size does. */
  const AS_CSS = APP ? ['size'] : ['corners', 'borders', 'bar'], STOPS = { stops: true, text: '' };
  function own(t, change, option) {
    const slot = t.slot, there = s.pictureOf(t), it = APP ? 'phone' : 'computer', out = [], rich = s.look !== 'text', c = (key) => t.choices.find((x) => x.key === key);
    out.push(setting({ kind: 'open', title: 'Your own picture', rests: STOPS, short: there ? 'On this ' + it : 'None yet', verb: there ? 'Change' : 'Choose a picture', extra: there ? [['Remove', async () => { await Shell.removePicture(slot); }]] : [],
      text: `Any picture from this ${it} behind the page${t.season === 'zone' ? ', in place of the wallpaper picked above' : ''}. A copy of it stays ${APP ? 'in this app' : 'in this browser'} and is not part of a backup.`,
      run: () => file('image/*', async (f) => { await Shell.savePicture(slot, f); if (c('picture') && !t.look().picture) await change('picture', 'normal'); toast('This is your background now'); }, 'That picture could not be opened') }, rich));
    if (there) out.push(option(c('picture')), option(c('picture_fit')));
    for (const [key, title, done] of [['cursor', 'Your cursor', 'This is your cursor now'], ['hand', 'Your hand over links', 'This is your hand now']]) if (!APP && c(key) && t.changes[key] === 'own') out.push(setting({ kind: 'open', title, rests: STOPS, short: s.fileOf(key, t) ? 'On this computer' : 'None yet, so you see the one of the theme', verb: 'Choose a file', text: 'A small picture with its tip in the upper left corner. It stands still, also if the file moves.',
      run: () => file('image/*', async (f) => { await Shell.saveCursor(t.id, f, key); toast(done); }, 'That file could not be opened') }, rich));
    const music = s.fileOf('music', t);
    out.push(setting({ kind: 'open', title: 'Your own music', rests: STOPS, short: music ? music.name : 'None yet', verb: music ? 'Change' : 'Choose a file', extra: music ? [['Remove', () => host.removeMusic(t.id)]] : [],
      text: `A music file from this ${it}, on repeat while XmrBazaar is in front. A small speaker on the page stops and starts it. It stays ${APP ? 'in this app' : 'in this browser'}, and nothing is loaded from elsewhere.`,
      run: () => (APP ? host.act('music', t.id) : file('audio/*', async (f) => { await host.saveMusic(t.id, f); toast('Added. It plays on XmrBazaar.'); }, 'That file could not be opened')) }, rich));
    if (music) out.push(setting({ kind: 'slider', title: 'Volume', rests: STOPS, now: Number(t.changes.volume ?? 30), set: (v) => change('volume', String(v)) }, rich));
    return out;
  }
  /** The options of one theme, with a small preview. */
  function editTheme(id) {
    const t = s.themeOf(id), kind = t.season ? 'theme' : 'color scheme', rich = s.look !== 'text', change = (key, value) => Shell.changeTheme(t.id, key, value);
    const undo = (key) => key in t.changes && [['Undo', () => change(key, null)]];
    const shade = ({ key, title, detail }) => {
      const now = t.color(key);
      return el('div.row', {}, el('div.words', {}, el('b', {}, title), el('small', {}, detail)), el('div.side', {}, key in t.changes && button('Undo', () => change(key, null)), el('div.swatches', {},
        Shell.themes.picks(key, t.dark).map((c) => el('button', { type: 'button', style: 'background:' + c, title: c, 'aria-label': `${title} ${c}`, 'aria-pressed': c === now, onclick: () => change(key, c) })),
        el('input', { type: 'color', value: now.toLowerCase(), title: 'Any other color', 'aria-label': title + ', any color', onchange: (e) => change(key, e.target.value.toUpperCase()) }))));
    };
    const option = (c) => c && setting(c.options
      ? { kind: 'choice', title: c.title, rests: !AS_CSS.includes(c.key) && STOPS, short: '', text: c.detail, options: c.options, now: t.chosen(c), set: (v) => change(c.key, v === t.usual(c) ? null : v), extra: undo(c.key) || [], faded: c.key === 'pile_list' && !t.look().pile,
        look: c.key === 'font' ? { group: Shell.fontGroup, style: (v) => `font-family:${Shell.fontOf(v) || 'Helvetica, Arial, sans-serif'}` } : undefined }
      : { kind: 'switch', title: c.title, rests: !AS_CSS.includes(c.key) && STOPS, short: '', text: c.detail, on: t.chosen(c) !== 'off', set: (on) => change(c.key, on === (t.usual(c) !== 'off') ? null : on ? 'on' : 'off'), extra: undo(c.key) || [] }, rich);
    const part = (test) => t.choices.filter((c) => !['picture', 'picture_fit'].includes(c.key) && !(c.key === 'roam' && Math.max(innerWidth, screen.width) < 800) && test(c)).map(option), text = part((c) => !c.season);
    // A theme with this many options has them under more than one heading.
    const MORE = { 'How it moves': ['march', 'cup', 'petting', 'roam', 'giant', 'stare', 'laser', 'spot', 'tempo', 'bars', 'laptop', 'passing', 'move', 'opening'], 'Print and paper': ['dots', 'edges', 'copied', 'specks', 'shift', 'tone', 'footage', 'glass'], 'Day and night': ['naps', 'dusk', 'light_from', 'dark_from'] }, split = t.choices.some((c) => c.key === 'specks' || c.key === 'crowd');
    const shows = part((c) => c.season && c.season !== 'weather' && c.season !== 'yours' && !(split && Object.values(MORE).flat().includes(c.key)));
    const name = field({ maxLength: 24, value: ('My ' + t.name).slice(0, 24), 'aria-label': 'Name' });
    const line = (title, short, text2, verb, run) => setting({ kind: 'open', title, short, text: text2, verb, run }, rich);
    return [
      !APP && el('p', {}, el('a', { href: '#themes', onclick: () => { scenes = !!t.season; } }, 'All themes')), !APP && el('h1', {}, t.name), preview(t),
      t.id !== s.themeId && el('p', { style: 'margin-top:14px' }, button(`Use this ${kind}`, () => Shell.save({ theme: t.id }), true)),
      shows.length > 0 && [el('h2', {}, 'What shows'), el('div.card', {}, shows)],
      split && Object.entries(MORE).map(([title, keys]) => [title, part((c) => keys.includes(c.key))]).map(([title, rows]) => rows.length > 0 && [el('h2', {}, title), el('div.card', {}, rows)]),
      el('h2', {}, 'Your own'), el('div.card', {}, own(t, change, option)),
      el('h2', {}, 'Snow and rain'), el('div.card', {}, part((c) => c.season === 'weather')),
      t.recolor && [el('h2', {}, 'Colors'), el('div.card', {}, Shell.themes.shades.map(shade))],
      text.length > 0 && [el('h2', {}, 'Text and shape'), el('div.card', {}, text)],
      !APP && el('p.note', {}, 'For bigger or smaller text, hold Ctrl and press + or -. The browser remembers it for each site.'),
      el('h2', {}, `This ${kind}`),
      el('div.card', {},
        line('Save as a copy', 'Under its own name', 'Keeps the way it looks now under its own name, so you can have both.', 'Save a copy', () => { dialog('Save as a copy', name, [['Cancel'], ['Save', async () => { location.hash = 'theme-' + (await Shell.copyTheme(t.id, name.value.trim() || 'My ' + kind)); }, true]]); name.select(); }),
        line('Share it as a code', 'Text that others can paste', 'Copies a short text with this ' + kind + ' and your changes to it. Whoever has the app or the extension can paste it under Themes. Your own picture, cursor and music are not in it.', 'Copy', async () => { await host.copy(Shell.shareTheme(t)); toast('Copied'); }),
        t.changed && line(`Reset this ${kind}`, 'Back to how it came', t.copy ? `Back to the ${s.themeOf(t.base).name} it was copied from.` : 'Back to exactly how it came.', 'Reset', () => ask(`Reset ${t.name}?`, [`Everything you changed about this ${kind} goes away. Your other ones stay as they are.`], 'Reset', () => Shell.resetTheme(t.id))),
        t.copy && line('Delete this copy', 'The original stays', `The ${kind} it was copied from stays.`, 'Delete', () => ask(`Delete ${t.name}?`, ['This cannot be undone.'], 'Delete', async () => { await Shell.deleteCopy(t.id); scenes = !!t.season; location.hash = 'themes'; }))),
    ];
  }
  /** The app's own icon. Only the app has this page. */
  function icons() {
    const { icons: sets = [], icon, builtIn } = s.raw.state_info || {};
    return [sets.map(({ set, items }) => [el('h2', {}, set), el('div.icons', {}, items.map((i) => el('button', { type: 'button', 'aria-pressed': i.on, 'aria-label': `${set}, ${i.title}`, onclick: () => { if (!i.on) host.act('icon', i.id); } }, el('img', { src: 'icon/' + i.id, alt: '' }), el('span', {}, i.title))))]),
      builtIn ? [el('div.card.gapped', {}, setting({ kind: 'switch', title: 'Use it on alerts too', short: 'For newer phones', on: builtIn.on, set: (on) => host.act('icon_alerts', on),
        text: 'Newer phones, from about Android 16 on, put the icon that is built into the app on alerts. This changes that one too, and the one in Android\'s settings. For that, Android installs a tiny piece of this app again. It is in the app already, so nothing is downloaded. It takes a few seconds. The app may close, and open alerts may go away. A new alert tells you when it is done. Your settings and login stay.' }, s.look !== 'text'),
      builtIn.line && setting({ kind: 'open', title: builtIn.line, short: builtIn.detail, text: '', verb: 'Change it', run: () => host.act('icon_again') }, s.look !== 'text')), builtIn.note && el('p.note', {}, builtIn.note)]
        : el('p.note', {}, 'Alerts use the shape and color of the icon you pick.')];
  }

  // ---- search ---------------------------------------------------------------------------------------------
  const plain = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  /** One letter wrong is fine in a word of four, two in a long one. The same as in the forum search. */
  function near(a, b) {
    const most = a.length > 7 ? 2 : a.length > 3 ? 1 : 0;
    if (Math.abs(a.length - b.length) > most) return false;
    let line = Array.from({ length: b.length + 1 }, (_, i) => i), before = line;
    for (let i = 1; i <= a.length; i++) {
      const next = [i];
      for (let j = 1; j <= b.length; j++) {
        next[j] = Math.min(line[j] + 1, next[j - 1] + 1, line[j - 1] + (a[i - 1] !== b[j - 1]));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j], before[j - 2] + 1);
      }
      before = line; line = next;
    }
    return line[b.length] <= most;
  }
  /** Everything one can look for: the settings, and the themes by name. */
  function everything() {
    const all = [], add = (i, page) => {
      if (!i || i.unlisted) return;
      all.push({ i, page, title: plain(i.title), rest: plain([i.short, i.words, page.title, ...(i.options || []).map((o) => o[1])].join(' ')), long: plain(i.text) });
      if (i.kind === 'set') i.items.forEach((x) => add(x, page));
    };
    list.pages.forEach((page) => page.groups?.().forEach((g) => (g?.items || []).forEach((i) => add(i, page))));
    const page = list.pages.find((p) => p.id === 'themes');
    s.themes.forEach((t) => all.push({ theme: t, page, title: plain(t.name), rest: plain(`theme themes colors ${t.dark ? 'dark mode night' : 'light mode day'} ${Shell.data.groups[t.group]}`), long: '' }));
    [['Snow and rain', 'weather winter storm'], ['Your own picture', 'background wallpaper photo image'], ['Your own music', 'sound song audio'], ['Font', 'letters typeface'], ['Text size', 'bigger smaller letters'], ['Cursor', 'mouse pointer arrow'], ['Share it as a code', 'send copy theme'], ['Colors', 'accent links background']]
      .forEach(([title, words]) => { if (title !== 'Cursor' || !APP) all.push({ link: title, page, title: plain(title), rest: words + ' theme themes', long: '' }); });
    return all;
  }
  function found(text) {
    const words = plain(text).split(/[^a-z0-9]+/).filter(Boolean);
    const score = (word, e) => { const has = (t) => (` ${t} `.includes(` ${word} `) ? 1 : ` ${t}`.includes(' ' + word) ? 0.9 : word.length > 2 && t.includes(word) ? 0.6 : 0); const close = (t) => (word.length > 3 && t.split(/[^a-z0-9]+/).some((w) => near(word, w)) ? 0.5 : 0);
      return Math.max(has(e.title) * 10, has(e.rest) * 6, has(e.long) * 3, close(e.title) * 8, close(e.rest) * 5); };
    return everything().map((e) => ({ ...e, n: words.map((w) => score(w, e)) })).filter((e) => e.n.length && e.n.every((n) => n > 0)).map((e) => ({ ...e, sum: e.n.reduce((a, b) => a + b, 0) - (e.theme ? 1 : 0) }))
      .sort((a, b) => b.sum - a.sum).slice(0, 30);
  }
  function results() {
    const all = found(asked), rich = s.look !== 'text';
    if (!all.length) return [el('p.note', {}, `Nothing here for "${asked.trim()}". Try another word, or open one of the pages.`), APP && overview()];
    /** Opens its page and shows it there. */
    const go = (e) => { const id = e.i && slug(e.i); $('find').value = asked = ''; if (e.theme) location.hash = 'theme-' + e.theme.id; else if (e.link) location.hash = 'theme-' + s.themeId; else location.hash = e.page.id; setTimeout(() => (e.link ? [...document.querySelectorAll('.words b')].find((b) => b.textContent === e.link)?.closest('.row') : $('s-' + id))?.classList.add('here')); setTimeout(() => document.querySelector('.here')?.scrollIntoView({ block: 'center' })); };
    return el('div.card.results', {}, all.map((e) => el('div.result', {}, el('a.where', { href: '#', onclick: (ev) => { ev.preventDefault(); go(e); } }, e.page.title), e.theme || e.link
      ? setting({ kind: 'open', title: e.theme?.name || e.link, short: e.theme ? 'Theme' : 'For each theme', text: '', verb: 'Open', run: () => go(e) }, rich) : setting(e.i.kind === 'set' ? { ...e.i, kind: 'open', pic: null, verb: 'Open', run: () => go(e) } : { ...e.i, pic: null, body: null }, rich))));
  }

  // ---- the page itself ------------------------------------------------------------------------------------------
  /** The app's first screen: the list of pages. */
  const overview = () => [el('p.note.first', {}, 'This is an alpha. Keep the site\'s own alerts on for what matters, and use it at your own risk. More under About.'),
    [1, 2, 3, 4].map((block) => el('div.card.pages', {}, list.pages.filter((p) => p.block === block).map((p) => el('a.row.can', { href: '#' + p.id }, Shell.icon(p.id), el('div.words', {}, el('b', {}, p.title), el('small', {}, p.state)), Shell.icon('go')))))];
  Shell.useFonts();
  $('back').append(Shell.icon('back'));
  document.querySelector('.search').prepend(Shell.icon('search'));
  let drawn = null, blocked = false;
  /** Pages that had another name, or that are spread over two others now. Old links still lead somewhere. */
  const ONCE = { schemes: 'themes', follow: 'people', watch: 'alerts' };
  /** Builds the whole page again after each change, and puts the focus and the scroll position back. */
  function draw() {
    list = Shell.list(s, ui, host);
    const asks = location.hash.slice(1), hash = ONCE[asks] || asks, editing = hash.startsWith('theme-') && s.themes.some((t) => t.id === hash.slice(6)) ? hash.slice(6) : '';
    const page = editing ? list.pages.find((p) => p.id === 'themes') : list.pages.find((p) => p.id === hash) || (APP ? null : list.pages[0]), up = page?.in || page?.id, searching = asked.trim() !== '';
    const title = searching ? 'Search' : editing && APP ? s.themeOf(editing).name : page?.title || 'Settings', root = document.documentElement;
    Shell.dress(s.theme);
    root.style.setProperty('--faint', s.helpClear);
    root.className = ['look-' + s.look, s.look === 'text' ? 'plain' : 'rich', APP ? 'app' : 'web', ['text', 'pictures'].includes(s.look) ? '' : 'retro', !page || searching ? 'front' : ''].join(' ');
    document.title = title + ' - XmrBazaar Shell++';
    host.colors?.(s);
    const nav = $('nav').scrollTop, main = $('main'), spots = () => [...main.querySelectorAll('button, input, select, textarea, a')], at = spots().indexOf(document.activeElement), where = searching ? '?' : hash, same = drawn === where;
    $('title').textContent = title;
    $('back').hidden = !page && !searching;
    $('nav').replaceChildren(...list.pages.filter((p) => p.block).map((p, i, all) => el(i && all[i - 1].block !== p.block ? 'a.gap' : 'a', { href: '#' + p.id, onclick: () => { $('find').value = asked = ''; if (location.hash === '#' + p.id) draw(); }, ...(p.id === up && !searching ? { 'aria-current': 'page' } : {}) }, p.title, el('small', {}, p.state))));
    $('nav').scrollTop = nav;
    const parts = searching ? results() : !page ? overview() : editing ? editTheme(editing) : page.id === 'themes' ? themes() : page.id === 'icon' ? icons() : page.groups().filter(Boolean).map((g) => group(g, s.look !== 'text'));
    // The settings themselves say what rests. These two pages have no rows for that.
    const rests = s.on('js_free') && !searching && { themes: APP ? 'The pages of the site only take light or dark from your theme.' : 'The pages of the site only take the colors of your theme, without its font, scene and cursor.', hidden: 'People you hide show up on the pages again.' }[page?.id];
    main.replaceChildren(...[blocked && el('div.card', {}, setting({ kind: 'open', title: 'Not allowed on xmrbazaar.com', short: 'Firefox keeps this extension away from the site, so nothing here works.', text: '', verb: 'Allow', run: () => host.allowSite() }, false)),
      page?.in && !APP && el('p', {}, el('a', { href: '#' + page.in }, list.pages.find((p) => p.id === page.in).title)), !editing && !APP && el('h1', {}, title), rests && el('p.warn.first', {}, `JavaScript-free mode is on. ${rests} `, el('a', { href: '#dev' }, 'The switch is under Dev')), parts].flat(9).filter(Boolean));
    if (same && at >= 0) spots()[at]?.focus({ preventScroll: true });
    if (!same) { scrollTo(0, 0); if (drawn !== null && !searching) main.focus({ preventScroll: true }); }
    drawn = where;
  }
  /** Something changed, here or somewhere else. */
  async function again() {
    s = await Shell.load();
    const typing = document.activeElement;
    if ($('main').contains(typing) && /^(range|number|time|text)$/.test(typing.type) && typing.matches(':focus') && again.sliding) return; // never pull a slider out of your hand
    draw();
  }
  addEventListener('pointerdown', (e) => { again.sliding = e.target.type === 'range'; });
  addEventListener('pointerup', () => { if (again.sliding) { again.sliding = false; setTimeout(again, 60); } });
  $('find').addEventListener('input', (e) => { asked = e.target.value; draw(); });
  $('back').addEventListener('click', () => host.act('back'));
  addEventListener('hashchange', () => { if (location.hash) $('find').value = asked = ''; draw(); });
  host.start({ again, toast, ask, draw, blocked: (on) => { blocked = on; draw(); }, settings: () => s, restore: (values) => ask('Restore this backup?', ['It replaces everything set up here now: themes, hidden people, people you follow, notes, saved replies and alerts. Your login and messages stay as they are.' + (APP ? ' Auto reply stays off until you turn it on.' : '')], 'Restore', values) });
  draw();
  /** For the tests: what the search knows, and what it finds. */
  Shell.settings = { everything, found, slug };
})();
