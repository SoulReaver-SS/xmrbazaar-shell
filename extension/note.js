// The box you write a private note in. It is a page of its own inside the site's page, so the site cannot listen in.
(async function () {
  'use strict';
  const name = location.hash.slice(1), $ = (id) => document.getElementById(id);
  const close = () => window.parent.postMessage('close', 'https://xmrbazaar.com');
  if (!Shell.isName(name)) return close();
  const s = await Shell.load(), old = s.noteOn(name);
  Shell.dress(s.theme);
  $('title').textContent = 'Your note on ' + name;
  $('text').value = old?.text || '';
  $('delete').hidden = !old;
  for (const [key, title] of Object.entries(Shell.KINDS)) {
    const label = document.createElement('label'), radio = document.createElement('input');
    Object.assign(radio, { type: 'radio', name: 'kind', value: key, checked: key === (old?.kind || 'plain') });
    label.append(radio, title);
    $('kinds').append(label);
  }
  const save = async (text, kind) => { await Shell.setNote(name, text, kind); close(); };
  $('form').addEventListener('submit', (e) => { e.preventDefault(); save($('text').value, new FormData($('form')).get('kind')); });
  $('delete').addEventListener('click', () => save('', 'plain'));
  $('cancel').addEventListener('click', close);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) $('form').requestSubmit();
  });
  $('text').focus();
})();
