// What you typed into the forum search, and how well a post fits it. ForumQuery.kt does the same in the app and
// explains the order. tests/search.json holds the examples that both have to get right, so change the two together.
var Shell = globalThis.Shell || (globalThis.Shell = {});
Shell.search = (function () {
  'use strict';
  const plain = (text) => text.normalize('NFD').replace(/\p{M}+/gu, '').toLowerCase(); // Café is cafe
  /** Every word of a text and where it stands. */
  const tokens = (text) => [...text.matchAll(/[\p{L}\p{N}\p{M}]+/gu)].map((m) => ({ plain: plain(m[0]), from: m.index, to: m.index + m[0].length })).filter((t) => t.plain);

  /** words: each has to be in the post, or be the start of a word in it. phrases: exactly in this order, from "quotes".
   *  without: must not be in it, from -word. by: the start of the author's name, from by:name. */
  function parse(typed, instead = {}) { // instead: other words for the ones with a typo
    const words = new Set(), phrases = new Map(), without = new Set();
    let by = '';
    for (const [, minus, quoted = '', single = ''] of typed.replace(/[\u201c\u201d\u201e]/g, '"').matchAll(/(-?)(?:"([^"]*)"?|(\S+))/g)) {
      const found = tokens(quoted + single).map((t) => t.plain);
      if (!found.length) continue;
      if (minus) found.forEach((w) => without.add(w));
      else if (quoted) phrases.set(found.join(' '), found);
      else if (/^by:/i.test(single)) by = plain(single.slice(3).replace(/^@/, ''));
      else found.forEach((w) => words.add(instead[w] || w));
    }
    const q = { words: [...words], phrases: [...phrases.values()], without: [...without], by };
    return Object.assign(q, { terms: [...q.words.map((w) => [w]), ...q.phrases], isEmpty: !words.size && !phrases.size && !by });
  }

  /** Every place where a word or phrase stands in the text. */
  function spots(q, list) {
    const found = [];
    list.forEach((token, at) => {
      q.words.forEach((word, term) => { if (token.plain.startsWith(word)) found.push({ from: token.from, to: token.to, term, exact: token.plain === word, at }); });
      q.phrases.forEach((phrase, i) => {
        if (at + phrase.length <= list.length && phrase.every((word, k) => list[at + k].plain === word)) found.push({ from: token.from, to: list[at + phrase.length - 1].to, term: q.words.length + i, exact: true, at });
      });
    });
    return found;
  }

  /** Null unless the post has everything you asked for and nothing you ruled out. */
  function find(q, author, list) {
    if ((q.by && !plain(author).startsWith(q.by)) || list.some((t) => q.without.includes(t.plain))) return null;
    const found = spots(q, list);
    return q.terms.every((_, term) => found.some((s) => s.term === term)) ? found : null;
  }

  /** 1 when all words stand next to each other, close to 0 when they are far apart. 0 for a single word. */
  function closeness(q, found) {
    if (q.terms.length < 2) return 0;
    const last = q.terms.map(() => -1);
    let best = Infinity;
    found.forEach((s) => {
      last[s.term] = s.at;
      if (last.every((at) => at >= 0)) best = Math.min(best, s.at - Math.min(...last) + 1);
    });
    return best === Infinity ? 0 : Math.min(1, q.terms.length / best);
  }

  /** size: how long the post is. average: how long a post is on average. title: the spots in the title of its topic.
   *  rare: from rarity(), one for each word and phrase. age: 0 for the oldest post, 1 for the newest. */
  function score(q, found, size, average, title, rare, age) {
    const weight = (s) => (s.exact ? 1 : 0.4);
    const fit = q.terms.reduce((sum, _, term) => {
      const often = found.filter((s) => s.term === term).reduce((n, s) => n + weight(s), 0), inTitle = Math.max(0, ...title.filter((s) => s.term === term).map(weight));
      return sum + rare[term] * ((often * 2.2) / (often + 1.2 * (0.4 + (0.6 * size) / Math.max(average, 1))) + 1.5 * inTitle);
    }, 0);
    return fit * (1 + 0.5 * closeness(q, found)) * (1 + 0.15 * age);
  }

  /** The part of a text with the most different words in it, as [from, to]. */
  function around(text, found) {
    const end = (to, atLeast) => (to < text.length ? Math.max(text.lastIndexOf(' ', to), atLeast) : to);
    if (!found.length) return [0, end(Math.min(text.length, 280), 0)];
    const different = (i) => new Set(found.filter((s, k) => k >= i && s.to < found[i].from + 200).map((s) => s.term)).size;
    const best = found.reduce((top, _, i) => (different(i) > different(top) ? i : top), 0);
    let from = Math.max(0, found[best].from - 60);
    const to = Math.min(text.length, from + 280);
    if (from) from = Math.min(found[best].from, text.indexOf(' ', from) + 1);
    return [from, end(to, found[best].to)];
  }

  /** How much a word tells: a lot when few of all posts have it, next to nothing when all do. */
  const rarity = (all, having) => Math.log(1 + (all - having + 0.5) / (having + 0.5));

  /** How many letters have to change, with two swapped neighbors as one change. Stops counting above most. */
  function distance(a, b, most) {
    let two = [], one = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const now = [i];
      for (let j = 1; j <= b.length; j++) {
        now[j] = Math.min(one[j] + 1, now[j - 1] + 1, one[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) now[j] = Math.min(now[j], two[j - 2] + 1);
      }
      if (Math.min(...now) > most) return most + 1;
      two = one;
      one = now;
    }
    return one[b.length];
  }

  /** The word you may have meant, when nothing on the forum starts with the one you typed. One letter may be wrong, missing, extra or
   *  swapped, or two in long words. Between several it takes the closest, then the most common.
   *  known: every word on the forum, with the number of posts that have it. */
  function meant(typed, known) {
    if (typed.length < 4) return null;
    const allowed = typed.length < 8 ? 1 : 2;
    let best = null, least = allowed + 1, most = 0;
    for (const [word, posts] of known) {
      if (word.length < 3 || Math.abs(word.length - typed.length) > allowed) continue;
      const off = distance(typed, word, allowed);
      if (off < least || (off === least && off <= allowed && (posts > most || (posts === most && word < best)))) [best, least, most] = [word, off, posts];
    }
    return best;
  }

  return { plain, tokens, parse, spots, find, score, around, rarity, meant };
})();
