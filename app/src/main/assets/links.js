// Finds web addresses in a text, for browse.js, which turns them into links in the trollbox and in private messages. Only there when
// "Link web addresses" is on. The text itself never changes, so what you see is where it leads.
//
// Strict on purpose, because anybody can write there: only http and https, only names in plain Latin letters, so that no Cyrillic letter
// can pass for another one, no numbers in place of a name, and nothing with an @ before the address, like xmrbazaar.com@else.com.
//
// Expects prefs, and adds prefs.addresses(text): [[from, to, where it leads]].
(function () {
  'use strict';
  // Without http or www in front, an ending has to be one of these.
  var ENDS = 'com|net|org|io|me|xyz|app|dev|site|online|shop|store|info|biz|news|wiki|blog|tech|cloud|art|world|space|market|cash|money|exchange|finance|chat|social|network|live|link|click|page|pro|vip|top|fun|gg|ai|tv|fm|cc|ly|eu|uk|de|fr|nl|ch|se|fi|dk|pl|cz|ru|ua|tr|ca|au|nz|jp|kr|cn|br|mx|ar|za|onion|i2p';
  // These are also words or files, like "paid.to him" or readme.md. So they need a path behind them.
  var ALSO = 'to|is|it|in|at|be|no|so|am|us|co|id|la|es|my|md|sh|py|rs|pl|ps|zip|mov|js|ts|cc|so|st|nu|im|re|lol|foundation';
  var LABEL = '[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?';
  // Nothing may come right before or after that would make it a part of something else: of a word, a mail address or a file's path.
  var BEFORE = '(?<![\\p{L}\\p{N}_@.\\/\\\\=&?#%+~-])', REST = '[^\\s<>"\\u201c\\u201d\\u29fc\\u29fd]';
  var FIND = new RegExp(BEFORE + '(?:https?:\\/\\/' + REST + '+|www\\.' + REST + '+|(?:' + LABEL + '\\.)+(?:(?:' + ENDS + ')(?![\\p{L}\\p{N}_@-]|\\.[\\p{L}\\p{N}])(?::\\d{1,5}(?!\\d))?(?:[\\/?#]' + REST + '*)?|(?:' + ALSO + ')\\/' + REST + '*))', 'giu');
  var HOST = new RegExp('^(?:' + LABEL + '\\.)+[a-z][a-z0-9-]{0,61}[a-z0-9]$', 'i');

  /** Without the full stop, comma or bracket that belongs to the sentence. A bracket that was opened in the address stays. */
  function trim(text) {
    for (;;) {
      var last = text[text.length - 1], open = { ')': '(', ']': '[', '}': '{' }[last];
      if (open ? text.split(last).length <= text.split(open).length : !/[.,;:!?'\u2019\u2018*_~|\u2026]/.test(last || '')) return text;
      text = text.slice(0, -1);
    }
  }
  /** Where it leads, or nothing when it isn't a plain address. */
  function leads(text) {
    var typed = /^https?:\/\//i.test(text), host = text.replace(/^https?:\/\//i, '').split(/[\/?#\\]/)[0], name = host.replace(/:\d{1,5}$/, '').toLowerCase(), end = name.slice(name.lastIndexOf('.') + 1);
    if (text.length > 2000 || text.indexOf('\\') >= 0 || !HOST.test(name) || name.length > 253) return '';
    var raw = host.replace(/:\d{1,5}$/, '').slice(name.length - end.length);
    if (!typed && raw !== end && host !== host.toUpperCase()) return ''; // "done.Me" is a sentence without a space
    if (!/[a-z]/.test(name.slice(0, -end.length - 1).split('.').pop())) return ''; // 1.5.me
    try { var url = new URL(typed ? text : (/^(onion|i2p)$/.test(end) ? 'http://' : 'https://') + text); } catch (e) { return ''; }
    if (!/^https?:$/.test(url.protocol) || url.username || url.password || url.hostname !== name) return '';
    if (name === 'xmrbazaar.com') url.protocol = 'https:';
    return url.href;
  }
  prefs.addresses = function (text) {
    var found = [], one;
    if (text.indexOf('.') < 0) return found;
    FIND.lastIndex = 0;
    while ((one = FIND.exec(text))) {
      var part = trim(one[0]), to = part && leads(part);
      if (to) found.push([one.index, one.index + part.length, to]);
    }
    return found;
  };
})();
