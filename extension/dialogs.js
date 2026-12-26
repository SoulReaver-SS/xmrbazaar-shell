// Menus, questions and short messages on the site's pages. All of it sits in closed shadow roots made in the
// extension's own world, so the site's code can neither read nor restyle it.
var Shell = globalThis.Shell || (globalThis.Shell = {});
/** The boxes for hiding someone, in the settings too. changed gets the ticked places, now and after every click. */
Shell.placeBoxes = function (ticked, changed) {
  const list = document.createElement('div'), boxes = [];
  list.className = 'places';
  /** One line with its box. */
  function box(title, detail, run) {
    const label = document.createElement('label'), input = document.createElement('input'), text = document.createElement('span');
    input.type = 'checkbox';
    input.addEventListener('change', () => { run(input.checked); draw(); });
    text.textContent = title;
    if (detail) text.append(Object.assign(document.createElement('small'), { textContent: detail }));
    label.append(input, text);
    list.append(label);
    return input;
  }
  const every = Shell.PLACES.map((p) => p.id), all = box('Everything', '', (on) => { ticked = on ? every : []; });
  Shell.PLACES.forEach((p) => boxes.push([p.id, box(p.title, p.detail, (on) => { ticked = every.filter((id) => (id === p.id ? on : ticked.includes(id))); })]));
  function draw() {
    all.checked = ticked.length === every.length;
    boxes.forEach(([id, input]) => { input.checked = ticked.includes(id); });
    changed(ticked);
  }
  draw();
  return list;
};
Shell.dialogs = function (paint) {
  'use strict';
  const STYLE = `*{box-sizing:border-box}
    dialog{border:1px solid ${paint.border};border-radius:${Math.max(paint.radius, 8)}px;background:${paint.surface};color:${paint.text};padding:0;width:min(420px,calc(100vw - 32px));
      max-height:calc(100vh - 64px);box-shadow:0 18px 60px rgba(0,0,0,.45);font:15px/1.45 system-ui,sans-serif;text-align:left}
    dialog::backdrop{background:rgba(0,0,0,.5)}
    h2{font-size:17px;margin:0;padding:18px 20px 6px;overflow-wrap:anywhere}p{margin:0;padding:4px 20px 12px;color:${paint.muted};white-space:pre-wrap;overflow-wrap:anywhere}p.plain{color:inherit}
    ul{list-style:none;margin:0;padding:8px 0}li button{display:block;width:100%;padding:11px 20px;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}
    li button:hover,li button:focus-visible{background:${paint.border};outline:0}small{display:block;color:${paint.muted};font-size:13px;overflow:hidden;text-overflow:ellipsis}
    li button:hover small{color:inherit}.row{display:flex;justify-content:flex-end;gap:8px;padding:8px 16px 16px}
    .row button{padding:9px 16px;border:1px solid ${paint.border};border-radius:${paint.radius}px;background:none;color:inherit;font:inherit;font-weight:600;cursor:pointer}
    .row button.main{background:${paint.fill};border-color:${paint.fill};color:${paint.onFill}}.row button:hover{filter:brightness(1.12)}
    .row button:disabled{opacity:.45;cursor:default}.places{padding:0 0 8px}.places label{display:flex;gap:12px;align-items:flex-start;padding:8px 20px;cursor:pointer}.places label:hover{background:${paint.border}}
    .places input{width:18px;height:18px;margin:2px 0 0;flex:none;accent-color:${paint.fill}}.places label:hover small{color:inherit}
    iframe{display:block;width:100%;height:300px;border:0;color-scheme:normal}
    .toast{position:fixed;left:50%;bottom:32px;transform:translateX(-50%);max-width:min(520px,calc(100vw - 32px));padding:12px 18px;border-radius:8px;background:${paint.text};color:${paint.surface};
      font:14px/1.4 system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.35)}`;

  /** Its own corner of the page, with a closed shadow root. So the site's styles don't reach in, and its scripts can't read your notes. */
  function host() {
    const el = document.createElement('div'), root = el.attachShadow({ mode: 'closed' }), style = document.createElement('style');
    el.style.cssText = 'all:initial;position:fixed;z-index:2147483000;left:0;top:0';
    style.textContent = STYLE;
    root.append(style);
    document.documentElement.append(el);
    return { el, root };
  }
  /** Always as text, so nothing someone wrote can turn into HTML. */
  function make(tag, text, name) {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (name) el.className = name;
    return el;
  }
  let open = null;
  /** A window with a title. fill puts the rest into it. */
  function dialog(title, fill) {
    if (open) open.close();
    const { el, root } = host(), box = document.createElement('dialog');
    if (title) box.append(make('h2', title));
    box.setAttribute('aria-label', title || 'XmrBazaar Shell++');
    fill(box);
    box.addEventListener('close', () => { el.remove(); if (open === box) open = null; });
    box.addEventListener('click', (e) => { if (e.target === box) box.close(); }); // beside it
    root.append(box);
    open = box;
    box.showModal();
    return box;
  }
  /** The row at the end. Each one closes the window first. */
  function buttons(box, list) {
    const row = make('div', '', 'row');
    list.forEach(({ label, run, main }) => {
      const b = make('button', label, main ? 'main' : '');
      b.addEventListener('click', () => { box.close(); if (run) run(); });
      row.append(b);
    });
    box.append(row);
    return row;
  }

  let bread = null;
  return {
    /** @param items [{title, detail, run}] */
    menu(title, items, more = []) {
      dialog(title, (box) => {
        const list = make('ul');
        items.forEach(({ title: name, detail, run }) => {
          const li = make('li'), b = make('button', name);
          if (detail) b.append(make('small', detail));
          b.addEventListener('click', () => { box.close(); run(); });
          li.append(b);
          list.append(li);
        });
        box.append(list);
        if (more.length) buttons(box, more);
      });
    },
    ask(title, text, label, run) {
      dialog(title, (box) => { box.append(make('p', text)); buttons(box, [{ label: 'Cancel' }, { label, run, main: true }]); });
    },
    /** Where to hide someone. Everything is ticked at first, or what is hidden now. */
    hide(name, places, set) {
      dialog(places.length ? `Hiding ${name}` : `Hide ${name}?`, (box) => {
        let picked = [], main = null;
        box.append(make('p', 'Untick what you still want to see. They are not told.'),
          Shell.placeBoxes(places.length ? places : Shell.PLACES.map((p) => p.id), (ticked) => { picked = ticked; if (main) main.disabled = !ticked.length; }));
        main = buttons(box, [...(places.length ? [{ label: 'Stop hiding', run: () => set([]) }] : []), { label: 'Cancel' }, { label: places.length ? 'Save' : 'Hide', run: () => set(picked), main: true }]).querySelector('.main');
      });
    },
    read(title, text, date, change) {
      dialog(title, (box) => {
        box.append(make('p', text, 'plain'));
        if (date) box.append(make('p', date));
        buttons(box, [{ label: 'Change', run: change }, { label: 'Close', main: true }]);
      });
    },
    /** One of the extension's own pages. What you type in there never passes through the site's page. */
    frame(title, path) {
      const box = dialog('', (d) => {
        const frame = document.createElement('iframe');
        frame.src = chrome.runtime.getURL(path);
        frame.title = title;
        d.append(frame);
        const done = (e) => { if (e.source === frame.contentWindow && e.data === 'close') d.close(); };
        window.addEventListener('message', done);
        d.addEventListener('close', () => window.removeEventListener('message', done));
      });
      return box;
    },
    toast(text) {
      if (bread) bread.remove();
      const { el, root } = host(), line = make('div', text, 'toast');
      line.setAttribute('role', 'status');
      root.append(line);
      bread = el;
      setTimeout(() => el.remove(), 5000);
    },
  };
};
