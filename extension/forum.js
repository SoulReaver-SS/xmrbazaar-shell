// The forum search. It looks through the copy in this browser, so nothing you type here is sent anywhere.
(async function () {
  'use strict';
  const SITE = 'https://xmrbazaar.com', AT_ONCE = 40, POSTS = 3, el = Shell.el, $ = (id) => document.getElementById(id);
  const field = $('typed');
  let s = await Shell.load(), copy = s.raw.state_copy || {}, forum = null, old = true, open = new Set(), many = AT_ONCE;

  // ---- searching -------------------------------------------------------------------------------------
  const plain = (text) => text.normalize('NFD').replace(/\p{M}+/gu, '').toLowerCase(); // Café is cafe
  const wanted = (typed) => [...new Set(plain(typed).match(/[\p{L}\p{N}]+/gu) || [])];
  /** Every word that starts with a wanted one, as {from, to, what}. Null unless all of them are in the text. */
  function find(entry, words) {
    entry.plain ??= plain(entry.text);
    if (!words.every((w) => entry.plain.includes(w))) return null;
    const spots = [], left = new Set(words);
    for (const m of entry.text.matchAll(/[\p{L}\p{N}\p{M}]+/gu)) {
      const word = plain(m[0]), what = words.filter((w) => word.startsWith(w));
      if (!what.length) continue;
      what.forEach((w) => left.delete(w));
      spots.push({ from: m.index, to: m.index + m[0].length, what });
    }
    return left.size ? null : spots;
  }

  /** Topics with the newest posts first. */
  async function read() {
    const [topics, pages] = await Promise.all([Shell.forum.topics(), Shell.forum.pages()]), posts = new Map(topics.map((t) => [t.id, new Map()]));
    // A deleted post moves the later ones up a page, so one can be on two of them.
    for (const page of pages) for (const post of page.posts) posts.get(page.topic)?.set(post.id, { ...post, page: page.number });
    forum = topics.map((t) => {
      const list = [...posts.get(t.id).values()].sort((a, b) => a.id - b.id);
      return { id: t.id, text: t.title, posts: list, starter: list[0]?.page === 1 ? list[0].author : '', last: list.at(-1)?.id || 0 };
    }).sort((a, b) => b.last - a.last || b.id - a.id);
    old = false;
  }

  let turn = 0;
  async function search(scroll = 0) {
    const mine = ++turn, words = wanted(field.value);
    if (old || !forum) await read();
    if (mine !== turn) return; // you typed on
    const found = [];
    if (words.length) for (const topic of forum) {
      const posts = topic.posts.map((post) => !s.isHiddenIn(post.author, 'forum') && { post, spots: find(post, words) }).filter((p) => p && p.spots).reverse();
      const title = find(topic, words);
      if (posts.length || (title && !s.isHiddenIn(topic.starter, 'forum'))) found.push({ topic, title: title || [], posts });
    }
    show(words, found);
    scrollTo(0, scroll);
  }

  // ---- showing ---------------------------------------------------------------------------------------
  function marked(text, spots, from = 0, to = text.length) {
    const parts = [];
    let at = from;
    for (const spot of spots) {
      if (spot.from < from || spot.to > to) continue;
      parts.push(text.slice(at, spot.from), el('mark', {}, text.slice(spot.from, spot.to)));
      at = spot.to;
    }
    return [from ? '... ' : '', ...parts, text.slice(at, to), to < text.length ? ' ...' : ''].filter(Boolean);
  }
  /** The part of a post with the most different words in it. */
  function around(text, spots) {
    const different = (i) => new Set(spots.filter((p, k) => k >= i && p.to < spots[i].from + 200).flatMap((p) => p.what)).size;
    const best = spots.reduce((top, _, i) => (different(i) > different(top) ? i : top), 0);
    let from = Math.max(0, spots[best].from - 60), to = Math.min(text.length, from + 280);
    if (from) from = text.indexOf(' ', from) + 1 || from;
    if (from > spots[best].from) from = spots[best].from;
    if (to < text.length) to = Math.max(text.lastIndexOf(' ', to), spots[best].to);
    return marked(text, spots, from, to);
  }
  const count = (n, one, more) => `${n.toLocaleString()} ${n === 1 ? one : more}`;

  function show(words, found) {
    const posts = found.reduce((sum, f) => sum + f.posts.length, 0);
    $('count').textContent = !words.length ? '' : !found.length ? (copy.busy ? 'Nothing found yet. It is still reading the forum.' : forum.length ? 'Nothing found. Every word has to be in the same post, or in the title.' : '')
      : `${posts ? count(posts, 'post', 'posts') + ' in ' : ''}${count(found.length, 'topic', 'topics')}, newest first`;
    $('found').replaceChildren(...found.slice(0, many).map(({ topic, title, posts: list }) => {
      const all = open.has(topic.id), some = all ? list : list.slice(0, POSTS), address = `${SITE}/forum/topic/${topic.id}/`;
      return el('section.card', {},
        el('h2', {}, el('a', { href: address }, marked(topic.text, title))),
        some.map(({ post, spots }) => el('a.post', { href: `${address}page/${post.page}/#post_${post.id}` }, el('b', {}, post.author), ' ', around(post.text, spots))),
        list.length > some.length && el('button.link', { type: 'button', onclick: () => { open.add(topic.id); keep(); search(scrollY); } }, `Show ${list.length - some.length} more in this topic`));
    }), ...(found.length > many ? [el('button', { type: 'button', onclick: () => { many += AT_ONCE; keep(); search(scrollY); } }, `Show more topics (${found.length - many} left)`)] : []));
  }

  /** The line about the copy itself, with the one thing you can do about it. */
  function status() {
    const order = (text, what, main) => el(main ? 'button.main' : 'button.link', { type: 'button', onclick: () => chrome.runtime.sendMessage({ forum: what }) }, text);
    const day = (time) => new Date(time).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
    const box = $('copy');
    if (copy.busy) return box.replaceChildren(el('p.quiet', {}, copy.line, forum?.length ? ' You can search while this runs.' : '', ' ', order('Stop', 'stop')));
    if (copy.tried) return box.replaceChildren(el('p.quiet', {}, copy.line || `Up to date as of ${day(copy.done)}: ${count(forum.reduce((n, t) => n + t.posts.length, 0), 'post', 'posts')} in ${count(forum.length, 'topic', 'topics')}.`, ' ',
      order(copy.line ? 'Go on' : 'Check for new posts', 'copy')));
    box.replaceChildren(el('div.card', {}, el('div.wide', {}, el('b', {}, 'Download the forum first'),
      el('p', {}, 'The site has no forum search. This reads the public forum once, like a visitor who is not logged in, and searches it on this computer. What you search for never leaves the browser.'),
      el('p', {}, 'The first time takes a few minutes and about 8 MB. It goes on when you close this page, as long as the browser runs. After that it only gets what is new.'),
      order('Download', 'copy', true))));
  }

  // ---- coming back from a post finds everything as it was ----------------------------------------------
  // Kept with this tab's own history entry, so your searches are in no list of visited pages.
  history.scrollRestoration = 'manual';
  const keep = () => history.replaceState({ typed: field.value, y: scrollY, many, open: [...open] }, '');
  let soon, later;
  field.addEventListener('input', () => {
    clearTimeout(soon);
    soon = setTimeout(() => { open = new Set(); many = AT_ONCE; search().then(keep); }, 120); // until you stop typing
  });
  addEventListener('scroll', () => { clearTimeout(later); later = setTimeout(keep, 200); });

  chrome.storage.onChanged.addListener(async (changes) => {
    if (changes.state_copy) {
      const before = copy;
      copy = changes.state_copy.newValue || {};
      old = true;
      if (before.busy && !copy.busy) await search(scrollY); // with all there is now
      else if (!forum.length) await read(); // until the first titles are in
      status();
    }
    if (Object.keys(changes).some((k) => !k.startsWith('state_'))) { s = await Shell.load(); Shell.dress(s.theme); search(scrollY); }
  });

  Shell.dress(s.theme);
  const { state } = history;
  if (state) { field.value = state.typed; many = state.many; open = new Set(state.open); }
  await read();
  status(); // first, or the results would move down after scrolling to where you were
  await search(state?.y);
  chrome.runtime.sendMessage({ forum: 'look' });
})();
