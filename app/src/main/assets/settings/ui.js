// What the extension's own pages share.
var Shell = globalThis.Shell || (globalThis.Shell = {});
/** el('div.card', {hidden: true}, child, 'text') */
Shell.el = function (what, props = {}, ...children) {
  const [tag, ...names] = what.split('.'), node = document.createElement(tag);
  if (names.length) node.className = names.join(' ');
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key in node && key !== 'list') node[key] = value;
    else node.setAttribute(key, value);
  }
  node.append(...children.flat(9).filter((c) => c || c === ''));
  return node;
};
/** The boxes for hiding someone, in the settings and on the site. changed gets the ticked places, now and after every click. */
Shell.placeBoxes = (ticked, changed) => Shell.boxes(Shell.PLACES, ticked, changed);
/** A box for each choice, and one for all of them. choices: [{id, title, detail}] */
Shell.boxes = function (choices, ticked, changed) {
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
  const every = choices.map((p) => p.id), all = box('Everything', '', (on) => { ticked = on ? every : []; });
  choices.forEach((p) => boxes.push([p.id, box(p.title, p.detail, (on) => { ticked = every.filter((id) => (id === p.id ? on : ticked.includes(id))); })]));
  function draw() {
    all.checked = ticked.length === every.length;
    boxes.forEach(([id, input]) => { input.checked = ticked.includes(id); });
    changed(ticked);
  }
  draw();
  return list;
};
