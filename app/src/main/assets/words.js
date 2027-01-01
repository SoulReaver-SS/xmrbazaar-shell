// The rule behind every list of words: what you watch for, and what you hide in lists of listings and in the trollbox. And what makes
// two messages in the trollbox the same. The Android app has the same rules in WordList.kt, for its checks in the background.
(function () {
  'use strict';
  if (globalThis.__bazaarShellWords) return;
  var LETTER = /[\p{L}\p{N}_]/u, SHORT = 12;
  /** Writing without spaces between words, where a word can't be told from a part of another. */
  var DENSE = /[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Thai}\p{sc=Lao}\p{sc=Khmer}\p{sc=Myanmar}]/u;
  /** NFC, because an \u00f6 can also come as an o with dots after it. And a Turkish \u0130 in small letters keeps its dot as a sign of its own. */
  function plain(text) { return text.normalize('NFC').toLowerCase().replace(/i\u0307/g, 'i').replace(/[\u2018\u2019]/g, "'"); }
  /** Whether nothing goes on there: beside an emoji or a $ anything may stand, beside a letter or an @ no other letter. */
  function ends(last, next) { return !(LETTER.test(last) || last === '@') || !LETTER.test(next || ' ') || DENSE.test(last) || DENSE.test(next || ' '); }
  /** Whether a word stands there by itself, so that "ann" is not found in "channel". An @ or a comma beside it is fine. */
  function alone(text, word) {
    for (var at = text.indexOf(word); at >= 0; at = text.indexOf(word, at + 1)) {
      if (ends(word[0], text[at - 1]) && ends(word[word.length - 1], text[at + word.length])) return true;
    }
    return false;
  }
  /** Every word of the line has to appear, and a word with - in front must not. @param whole only as words of their own, not as part of another */
  function fits(text, line, whole) {
    var all = plain(text), some = false;
    return plain(line).split(/\s+/).every(function (word) {
      var not = word[0] === '-', bare = word.replace(/^-+/, '');
      if (!bare) return true;
      some = some || !not;
      return (whole ? alone(all, bare) : all.indexOf(bare) >= 0) !== not;
    }) && some;
  }
  /** A number that stands for who said what, without caps, spaces, punctuation and emoji. Nobody can read the text out of it.
   *  0 for very short messages, like gm or thanks, because those are no repeats. It is the hash cyrb53, which is public domain. */
  function print(name, text) {
    var bare = text.normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
    if (bare.length < SHORT) return 0;
    var all = name.toLowerCase() + '\n' + bare, a = 0xdeadbeef, b = 0x41c6ce57;
    for (var i = 0; i < all.length; i++) {
      var c = all.charCodeAt(i);
      a = Math.imul(a ^ c, 2654435761);
      b = Math.imul(b ^ c, 1597334677);
    }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
    b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return 4294967296 * (2097151 & b) + (a >>> 0);
  }
  globalThis.__bazaarShellWords = { fits: fits, print: print };
})();
