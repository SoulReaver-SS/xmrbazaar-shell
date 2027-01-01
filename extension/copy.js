// Copies the public forum into this browser for the search. It runs in the unseen part that also reads the site for
// the alerts, so it goes on when you close the search. The same rules as ForumIndex.kt and ForumWorker.kt in the Android app.
(function () {
  'use strict';
  const SITE = 'https://xmrbazaar.com', PAUSE = 350, PER_PAGE = 20, MINUTE = 60000, TRIES = 5;
  const forum = Shell.forum, read = Shell.read;
  let now = null; // stops the copying that is under way

  const tell = (news) => Shell.tell({ copied: news });
  const wait = (time, signal) => new Promise((done, fail) => {
    signal.throwIfAborted();
    const stop = () => { clearTimeout(timer); fail(signal.reason); };
    const timer = setTimeout(() => { signal.removeEventListener('abort', stop); done(); }, time);
    signal.addEventListener('abort', stop, { once: true });
  });

  /** A public page as a stranger sees it, one at a time with a pause before each. Null when it does not exist. */
  async function page(path, signal) {
    await wait(PAUSE, signal);
    const r = await fetch(`${SITE}/forum/${path}`, { credentials: 'omit', cache: 'no-store', signal: AbortSignal.any([signal, AbortSignal.timeout(20000)]) });
    if (r.status === 404) return null;
    if (!r.ok) throw new Error('HTTP ' + r.status);
    if (new URL(r.url).origin !== SITE) throw new Error('sent to another site');
    return r.text();
  }

  /** Gets what is new. Can be stopped at any point and picks up from there. @param odd topics that failed before, they wait until the end */
  async function update(signal, odd, moved) {
    await tell({ line: 'Reading the list of topics...' });
    const sections = read.sections((await page('', signal)) || ''), before = await forum.sections();
    if (!Object.keys(sections).length) throw new Error('layout');
    for (const [name, stats] of Object.entries(sections)) {
      if (before[name] === stats) continue; // nobody wrote there since
      const known = new Set();
      for (let number = 1; ; number++) {
        // Past the last page the site shows an old one again, or nothing.
        const topics = read.topics((await page(number === 1 ? `${name}/` : `${name}/page/${number}/`, signal)) || '').filter((t) => !known.has(t.id));
        if (!topics.length) break;
        topics.forEach((t) => known.add(t.id));
        await forum.saveTopics(topics);
      }
      await forum.saveSection(name, stats);
      moved();
    }

    const waiting = (await forum.topics()).filter((t) => t.read < t.posts).sort((a, b) => odd.has(a.id) - odd.has(b.id) || b.id - a.id);
    let empty = 0;
    for (const [i, topic] of waiting.entries()) {
      await tell({ line: `Reading topic ${i + 1} of ${waiting.length}.` });
      odd.add(topic.id);
      let missing = false, found = 0;
      const from = Math.floor(topic.read / PER_PAGE) + 1, to = Math.max(1, Math.ceil(topic.posts / PER_PAGE));
      for (let number = from; number <= to; number++) {
        const html = await page(`topic/${topic.id}/page/${number}/`, signal);
        const posts = html ? read.posts(html, Infinity) : [];
        if (number === 1 && !posts.length) missing = !html || html.includes('this topic could not be found');
        found += posts.length;
        if (posts.length) await forum.savePage(topic.id, number, posts);
      }
      if (missing) await forum.remove(topic.id); // deleted on the site since it was listed
      else if (found || from > 1) await forum.saveRead(topic);
      else if (++empty > 4) throw new Error('layout');
      odd.delete(topic.id);
      moved();
    }
  }

  async function start() {
    const { signal } = now = new AbortController(), odd = new Set();
    let end = null, tries = 0;
    while (!end) {
      try {
        await update(signal, odd, () => { tries = 0; });
        end = { line: '', done: Date.now() };
      } catch (e) {
        if (!signal.aborted) Shell.problem(e.message === 'layout' ? 'when copying the forum: it looks different than expected' : `when copying the forum, try ${tries + 1}`, e);
        if (signal.aborted) end = { line: 'Stopped. What is here already can be searched.' };
        else if (e.message === 'layout') end = { line: 'The forum looks different than expected, so this needs an update.' };
        else if (++tries > TRIES) end = { line: `Could not read all of it (${e.message}).` };
        else {
          await tell({ line: 'The site does not answer. It goes on by itself in a moment.' });
          await wait(MINUTE * tries, signal).catch(() => {});
        }
      }
    }
    now = null;
    await tell({ busy: false, tried: Date.now(), ...end });
  }

  Shell.copying = () => !!now;
  Shell.work.copy = ({ copy }) => {
    if (copy === 'start' && !now) start();
    if (copy === 'stop') now?.abort();
    return !!now;
  };
})();
