// The forum search. It looks through the copy in this browser, so nothing you type here is sent anywhere.
(async function () {
  'use strict';
  const SITE = 'https://xmrbazaar.com', AT_ONCE = 40, POSTS = 3, el = Shell.el, $ = (id) => document.getElementById(id);
  const field = $('typed');
  let s = await Shell.load(), copy = s.raw.state_copy || {}, forum = null, all = null, old = true, open = new Set(), many = AT_ONCE;
  const newest = () => s.on('forum_newest');

  // ---- searching -------------------------------------------------------------------------------------
  const { parse, spots, find, score, around, rarity, meant } = Shell.search;
  /** The words of a title or post, kept once they were needed. */
  const words = (entry) => (entry.tokens ??= Shell.search.tokens(entry.text));

  /** Topics with the newest posts first. */
  async function read() {
    const [topics, pages] = await Promise.all([Shell.forum.topics(), Shell.forum.pages()]), posts = new Map(topics.map((t) => [t.id, new Map()]));
    // A deleted post moves the later ones up a page, so one can be on two of them.
    for (const page of pages) for (const post of page.posts) posts.get(page.topic)?.set(post.id, { ...post, page: page.number });
    forum = topics.map((t) => {
      const list = [...posts.get(t.id).values()].sort((a, b) => a.id - b.id);
      return { id: t.id, text: t.title, posts: list, starter: list[0]?.page === 1 ? list[0].author : '', last: list.at(-1)?.id || 0 };
    }).sort((a, b) => b.last - a.last || b.id - a.id);
    const written = forum.flatMap((t) => t.posts);
    all = { posts: written.length, length: written.reduce((n, p) => n + p.text.length, 0) / (written.length || 1), newest: Math.max(1, ...forum.map((t) => t.last)), known: null };
    old = false;
  }
  /** Every word on the forum, with the number of titles and posts that have it. */
  function known() {
    if (all.known) return all.known;
    all.known = new Map();
    for (const entry of forum.flatMap((t) => [t, ...t.posts])) for (const word of new Set(words(entry).map((w) => w.plain))) all.known.set(word, (all.known.get(word) || 0) + 1);
    return all.known;
  }
  const having = (test) => forum.reduce((n, t) => n + (test(t) ? 1 : 0) + t.posts.filter(test).length, 0);

  let turn = 0;
  /** Searches again at every letter, so an older search that is still running has to notice and stop. */
  async function search(scroll = 0) {
    const mine = ++turn;
    let query = parse(field.value);
    if (old || !forum) await read();
    if (mine !== turn) return; // you typed on
    const found = [], swapped = [];
    if (!query.isEmpty) {
      const count = (word) => having((entry) => words(entry).some((w) => w.plain.startsWith(word)));
      for (const word of query.words) {
        const other = !count(word) && meant(word, known());
        if (other) swapped.push([word, other]);
      }
      if (swapped.length) query = parse(field.value, Object.fromEntries(swapped));
      const rare = [...query.words.map(count), ...query.phrases.map((phrase) => having((entry) => spots({ ...query, words: [], phrases: [phrase] }, words(entry)).length))].map((n) => rarity(all.posts, n));
      for (const topic of forum) {
        const title = spots(query, words(topic));
        const posts = topic.posts.map((post) => !s.isHiddenIn(post.author, 'forum') && { post, spots: find(query, post.author, words(post)) }).filter((p) => p && p.spots);
        for (const p of posts) p.score = score(query, p.spots, p.post.text.length, all.length, title, rare, p.post.id / all.newest);
        posts.sort((a, b) => (newest() ? 0 : b.score - a.score) || b.post.id - a.post.id);
        const alone = !posts.length && !s.isHiddenIn(topic.starter, 'forum') && find(query, '', words(topic));
        if (posts.length || alone) found.push({ topic, title, posts, score: posts.length ? posts[0].score : score(query, alone, topic.text.length, all.length, title, rare, 0) });
      }
      if (!newest()) found.sort((a, b) => b.score - a.score); // the others are in order of their newest post already
    }
    show(query, found, swapped);
    scrollTo(0, scroll);
  }

  // ---- showing ---------------------------------------------------------------------------------------
  function marked(text, spots, from = 0, to = text.length) {
    const parts = [];
    let at = from;
    for (const spot of spots) {
      if (spot.from < at || spot.to > to) continue; // two words can match in the same place
      parts.push(text.slice(at, spot.from), el('mark', {}, text.slice(spot.from, spot.to)));
      at = spot.to;
    }
    return [from ? '... ' : '', ...parts, text.slice(at, to), to < text.length ? ' ...' : ''].filter(Boolean);
  }
  const count = (n, one, more) => `${n.toLocaleString()} ${n === 1 ? one : more}`;

  /** Builds the list from elements, never from HTML, because titles and posts come from strangers. */
  function show(query, found, swapped) {
    const posts = found.reduce((sum, f) => sum + f.posts.length, 0);
    const instead = swapped.map(([typed, other]) => `Nobody wrote "${typed}", so this is for "${other}". `).join('');
    $('count').textContent = query.isEmpty ? 'Every word has to be in the same post or title. "Words in quotes" are looked up exactly like that, -word leaves a word out, and by:name finds one person\'s posts.'
      : instead + (!found.length ? (copy.busy ? 'Nothing found yet. It is still reading the forum.' : forum.length ? 'Nothing found.' : '')
        : `${posts ? count(posts, 'post', 'posts') + ' in ' : ''}${count(found.length, 'topic', 'topics')}.`);
    $('how').hidden = !query.isEmpty;
    $('orders').replaceChildren(...[[false, 'Best match'], [true, 'Newest']].map(([value, name]) =>
      el('button', { type: 'button', 'aria-pressed': value === newest(), onclick: () => Shell.save({ forum_newest: value }) }, name)));
    $('found').replaceChildren(...found.slice(0, many).map(({ topic, title, posts: list }) => {
      const all = open.has(topic.id), some = all ? list : list.slice(0, POSTS), address = `${SITE}/forum/topic/${topic.id}/`;
      return el('section.card', {},
        el('h2', {}, el('a', { href: address }, marked(topic.text, title))),
        some.map(({ post, spots }) => el('a.post', { href: `${address}page/${post.page}/#post_${post.id}` }, el('b', {}, post.author), ' ', marked(post.text, spots, ...around(post.text, spots)))),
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
