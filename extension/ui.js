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
