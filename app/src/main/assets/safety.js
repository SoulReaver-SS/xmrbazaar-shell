// Three things that help you judge a deal. They only tell, they never hide or block anything.
//
// 1. A bar above an open chat when the other person sent a link that leaves the site, asks for money for a trip, or has the
//    site's warning badge.
// 2. A button on a profile that counts what the public reviews there say: numbers, no verdict.
// 3. A button on an order that opens the forum's topic for scam reports with the form the admins ask for. You write and post it.
//
// Expects prefs = {chatWarnings, reviewCheck, scamReport: on unless false, paint: colors}.
(function () {
  'use strict';
  if (window.top !== window || window.__bazaarShellSafety) return;
  window.__bazaarShellSafety = true;
  var paint = prefs.paint || {}, attach = Element.prototype.attachShadow, markup = Object.getOwnPropertyDescriptor(ShadowRoot.prototype, 'innerHTML').set;
  function log(text) { if (app && prefs.log) app.postMessage('safety:' + text); }
  function clean(el) { return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; }
  function make(tag, text, css) { var el = document.createElement(tag); if (text) el.textContent = text; if (css) el.style.cssText = css; return el; }
  var BUTTON = 'display:block;width:auto;height:auto;margin:10px 0;padding:10px 14px;background:none;border:1px solid;border-radius:5px;color:inherit;font:inherit;font-size:14px;line-height:1.3;cursor:pointer';

  // ---- 1. an open chat -----------------------------------------------------------------------------
  var ENDS = 'com|net|org|io|me|co|app|xyz|site|online|shop|store|top|info|ru|cc|link|click|live|vip|pro|dev|ly|gg|to|us|uk|de|eu|biz|onion|i2p';
  var LINK = new RegExp('(?:https?:\\/\\/|www\\.)[^\\s<>"\')]+|\\b(?:[a-z0-9-]+\\.)+(?:' + ENDS + ')\\/[^\\s<>"\')]*', 'gi');
  /** Where the links in a text lead, without the ones to the site itself. */
  function away(text) {
    return (text.match(LINK) || []).map(function (link) {
      // In https://xmrbazaar.com@else.com the part before the @ is only a login name.
      return link.replace(/^https?:\/\//i, '').split(/[\/?#]/)[0].split('@').pop().replace(/:\d+$/, '').replace(/[.,;:!]+$/, '').toLowerCase();
    }).filter(function (host) { return /\./.test(host) && !/^(.+\.)?xmrbazaar\.com$/.test(host); });
  }
  var TRIP = '(?:travel|travell?ing|flight|plane|bus|train|gas|petrol|fuel|taxi|cab|uber|lyft|transport(?:ation)?|visa|hotel|ticket|trip)', MONEY = '(?:money|fees?|costs?|fare|cash|deposit|payment|expenses|ticket|up ?front|in advance)';
  var TRAVEL = new RegExp('\\b' + TRIP + '\\b[^.!?\\n]{0,30}\\b' + MONEY + '\\b|\\b(?:pay|send|cover|need|lend)\\b[^.!?\\n]{0,30}\\b(?:for|my|the)\\b[^.!?\\n]{0,15}\\b' + TRIP + '\\b', 'i');
  function watchChat() {
    var box = document.getElementById('messages_container'), name = document.getElementById('messages_convo_username');
    if (!box || !name) return;
    var bar = null, shown = '', closed = {};
    function look() {
      var who = clean(name), hosts = [], trip = false, badges = document.getElementById('messages_convo_badges');
      box.querySelectorAll('.msg-message:not(.msg-mine) .msg-message-content').forEach(function (content) {
        var text = content.textContent;
        content.querySelectorAll('a[href]').forEach(function (a) { text += ' ' + a.href; });
        away(text).forEach(function (host) { if (hosts.indexOf(host) < 0) hosts.push(host); });
        trip = trip || TRAVEL.test(text);
      });
      var like = hosts.filter(function (h) { return /xmr-?baz|bazaar/.test(h); }), lines = [];
      if (badges && badges.querySelector('img[src*="badge_warning"]')) lines.push(['badge', 'XmrBazaar put a warning badge on this account.']);
      if (like.length) lines.push(['like ' + like.join(), 'A link here leads to ' + like.slice(0, 3).join(', ') + '. That is not XmrBazaar. Never enter your login or recovery code there.']);
      else if (hosts.length) lines.push(['link ' + hosts.join(), 'A link here leaves XmrBazaar: ' + hosts.slice(0, 3).join(', ') + (hosts.length > 3 ? ' and ' + (hosts.length - 3) + ' more' : '') + '. Never enter your login or recovery code there.']);
      if (trip) lines.push(['trip', 'This chat is about money for a trip. People on the forum reported that they paid for one and nobody came.']);
      lines = who ? lines.filter(function (l) { return !closed[who + ' ' + l[0]]; }) : [];
      var now = lines.length ? who + lines.map(function (l) { return l[0]; }).join() : '';
      if (now === shown && (!now || bar.isConnected)) return;
      if (now !== shown && now) log('a warning above a chat, for ' + lines.map(function (l) { return l[0].split(' ')[0]; }).join(' and '));
      shown = now;
      if (bar) bar.remove();
      bar = null;
      if (!now) return;
      bar = make('div', '', 'display:block;margin:6px 8px;flex:none');
      bar.id = 'bazaar-shell-care';
      var root = attach.call(bar, { mode: 'closed' }), tone = paint.avoid || '#e5484d';
      markup.call(root, '<style>div{display:flex;gap:10px;align-items:flex-start;padding:9px 10px 9px 13px;border:1px solid ' + tone + ';border-left-width:4px;border-radius:' + (paint.radius || 5) + 'px;background:' + (paint.surface || '#222') + ';color:' + (paint.text || '#eee') + ';font:14px/1.4 system-ui,sans-serif;text-align:left}' +
        'p{margin:0 0 4px}p:last-child{margin:0}section{flex:1}button{flex:none;border:0;background:none;color:inherit;font:600 14px/1.4 inherit;font-family:inherit;padding:2px 6px;cursor:pointer;text-decoration:underline}</style><div role="status"><section></section><button>OK</button></div>');
      lines.forEach(function (l) { root.querySelector('section').append(make('p', l[1])); });
      root.querySelector('button').addEventListener('click', function () { lines.forEach(function (l) { closed[who + ' ' + l[0]] = 1; }); look(); });
      box.before(bar);
      if (window.__bazaarShellTell) window.__bazaarShellTell('warnings', 'Showed a warning above this chat.');
    }
    var waiting = false, later = new MutationObserver(function () { if (!waiting) { waiting = true; setTimeout(function () { waiting = false; look(); }, 200); } });
    later.observe(box, { childList: true, subtree: true, characterData: true });
    later.observe(name, { childList: true, subtree: true, characterData: true });
    if (document.getElementById('messages_convo_badges')) later.observe(document.getElementById('messages_convo_badges'), { childList: true, subtree: true });
    look();
  }

  // ---- 2. the reviews on a profile -------------------------------------------------------------------
  var MOST_PAGES = 10, MONTHS = 'janfebmaraprmayjunjulaugsepoctnovdec';
  /** "May 2025" as a number of months. */
  function month(text) { var m = /([A-Za-z]{3})[a-z]* (\d{4})/.exec(text || ''); return m ? +m[2] * 12 + MONTHS.indexOf(m[1].toLowerCase()) / 3 : 0; }
  function reviews(doc) {
    return Array.prototype.map.call(doc.querySelectorAll('.review'), function (r) {
      var head = r.querySelector('.review-header') || r, date = clean(head.querySelector('.review-date')), day = /[A-Z][a-z]{2} \d+, \d{4}/.exec(date), stars = head.querySelector('.review-stars span');
      return { day: day ? day[0] : '', stars: parseFloat(clean(stars)) || 0, since: month((/Member since ([A-Za-z]+ \d{4})/.exec(date) || [])[1]),
        at: day ? month(day[0].replace(/ \d+,/, '')) : 0, flagged: !!head.querySelector('img[src*="badge_warning"]') };
    }).filter(function (r) { return r.stars; });
  }
  function average(list) { return list.length ? (list.reduce(function (sum, r) { return sum + r.stars; }, 0) / list.length).toFixed(2).replace(/\.?0+$/, '') : ''; }
  /** What the numbers are, line by line. @param all how many reviews the profile says there are */
  function counted(list, all) {
    var days = {}, most = '', fresh = list.filter(function (r) { return r.since && r.at && r.at - r.since < 2; }), flagged = list.filter(function (r) { return r.flagged; });
    list.forEach(function (r) { if (r.day) { days[r.day] = (days[r.day] || 0) + 1; if (!most || days[r.day] > days[most]) most = r.day; } });
    var lines = [list.length < all ? 'The newest ' + list.length + ' of ' + all + ' reviews' : list.length + (list.length === 1 ? ' review' : ' reviews')];
    if (most) lines.push('Most on one day: ' + days[most] + (days[most] > 1 ? ', on ' + most : ''));
    lines.push('From accounts that had just joined, that month or the month before: ' + fresh.length, 'From accounts with a warning badge: ' + flagged.length, 'Average: ' + average(list));
    if (flagged.length && flagged.length < list.length) lines.push('Average without those with a warning badge: ' + average(list.filter(function (r) { return !r.flagged; })));
    return lines;
  }
  /** The form that turns the pages of the reviews, which the site has under them. */
  function pager(doc) {
    for (var el = doc.querySelector('.review'); el && el !== doc.body; el = el.parentElement) {
      var select = Array.prototype.filter.call(el.querySelectorAll('form select'), function (s) { return s.options.length > 1 && s.options[0].textContent.trim() === '1'; }).pop();
      if (select) return select;
    }
    return null;
  }
  /** One more page, asked for the way the button Go under the reviews does. */
  async function turn(select, number) {
    var form = select.form, go = Array.prototype.find.call(form.querySelectorAll('button, input[type=submit]'), function (b) { return /^go$/i.test((b.textContent || b.value).trim()); });
    var data = new FormData(form);
    if (go && go.name) data.set(go.name, go.value);
    data.set(select.name, select.options[number - 1].value);
    var to = new URL(form.getAttribute('action') || location.href, location.href), get = form.method !== 'post';
    if (to.origin !== location.origin) throw new Error('another site');
    if (get) to.search = new URLSearchParams(data);
    var r = await fetch(to.href, get ? {} : { method: 'POST', body: new URLSearchParams(data) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return new DOMParser().parseFromString(await r.text(), 'text/html');
  }
  function addReviewCheck() {
    var spot = document.querySelector('.view-profile-actions') || document.querySelector('.view-profile-username');
    if (!/^\/user\/[^/]+\/?$/.test(location.pathname) || !spot || !document.querySelector('.review')) return;
    var box = make('div', '', 'margin:10px 0;text-align:left'), button = make('button', 'Count the reviews', 'display:block;background:none!important;border-color:currentColor!important;color:inherit!important');
    button.className = 'button'; // the site's own, without the filling
    box.id = 'bazaar-shell-reviews';
    button.type = 'button';
    box.append(button);
    spot.append(box);
    button.addEventListener('click', async function () {
      var list = reviews(document), select = pager(document), pages = select ? Math.min(MOST_PAGES, select.options.length) : 1, now = select ? select.selectedIndex + 1 : 1;
      var all = +((/\(([\d,]+) reviews?\)/.exec(clean(document.querySelector('.view-profile-sidebar') || document.querySelector('.main'))) || [0, '0'])[1].replace(/,/g, '')) || list.length, failed = false, from = Date.now();
      button.disabled = true;
      try {
        if (now !== 1) list = [];
        for (var n = now === 1 ? 2 : 1; n <= pages; n++) {
          button.textContent = 'Reading page ' + n + ' of ' + pages + '...';
          list = list.concat(reviews(await turn(select, n)));
          await new Promise(function (done) { setTimeout(done, 250); }); // easy on the site
        }
      } catch (e) { failed = true; log('ERROR the reviews of a profile, page ' + n + ': ' + e.message); }
      log('counted ' + list.length + ' reviews in ' + (Date.now() - from) + ' ms');
      var out = make('div', '', 'border:1px solid;border-radius:5px;padding:10px 13px;font-size:14px;line-height:1.45');
      out.setAttribute('role', 'status');
      counted(list, Math.max(all, list.length)).forEach(function (line, i) { out.append(make('p', line, 'margin:3px 0' + (i ? '' : ';font-weight:600'))); });
      if (failed) out.append(make('p', 'The site did not answer for the rest.', 'margin:3px 0'));
      out.append(make('p', 'Only numbers. An honest seller can get several reviews in one day, and new people leave real ones.', 'margin:7px 0 0;opacity:.75'));
      button.replaceWith(out);
    });
  }

  // ---- 3. a scam report ---------------------------------------------------------------------------------
  var TOPIC = '/forum/topic/51/', KEPT = '__bazaarShellScam';
  /** "Sep 15, 2025" as 2025-09-15. */
  function isoDate(text) {
    var m = /([A-Z][a-z]{2})[a-z]* (\d{1,2}),? (\d{4})/.exec(text || ''), at = m ? MONTHS.indexOf(m[1].toLowerCase()) : -1;
    return at >= 0 && at % 3 === 0 ? m[3] + '-' + String(at / 3 + 1).padStart(2, '0') + '-' + m[2].padStart(2, '0') : (/\d{4}-\d\d-\d\d/.exec(text || '') || [''])[0];
  }
  function addScamReport() {
    var head = document.querySelector('.order-page-header'), id = (/^\/order\/(\w+)/.exec(location.pathname) || [])[1];
    if (!head || !id) return;
    var own = document.querySelector('.header-my-account a[href*="/user/"]'), mine = own ? clean(own).toLowerCase() && own.pathname.split('/')[2].toLowerCase() : '';
    var who = (/ (?:from|to|with) (\w+)$/.exec(clean(head)) || [])[1] || clean(document.querySelector('.order-page-publisher-username'));
    if (!/^\w{1,40}$/.test(who) || who.toLowerCase() === mine) who = '';
    var day = '';
    document.querySelectorAll('.order-page-attribute-name').forEach(function (name) { if (!day && /date|created|placed|ordered/i.test(name.textContent)) day = isoDate(clean(name.nextElementSibling)); });
    var button = make('button', 'Report a scam on the forum', BUTTON);
    button.type = 'button';
    button.id = 'bazaar-shell-scam';
    button.title = 'Opens the topic for scam reports with the form started. You write what happened and post it yourself.';
    button.addEventListener('click', function () {
      sessionStorage.setItem(KEPT, 'Reported User: ' + who + '\nOrder # and Date: #' + id + ' on ' + day + '\nDetails: ');
      log('started a scam report');
      location.href = TOPIC;
    });
    head.after(button);
  }
  function fillScamReport() {
    var text = sessionStorage.getItem(KEPT), box = text && location.pathname === TOPIC && document.querySelector('.main form textarea#content, .main form textarea[name=content]');
    if (!box) return;
    sessionStorage.removeItem(KEPT);
    if (box.value.indexOf(text.split('\n')[1]) < 0) box.value = text + (box.value.trim() ? '\n\n' + box.value : '');
    box.dispatchEvent(new Event('input', { bubbles: true }));
    var line = make('p', 'The form is started. Write what happened after "Details:", look at it again, and post it yourself. Leave out addresses and other private things, because everyone can read it.', 'margin:8px 0;font-size:14px');
    line.id = 'bazaar-shell-scam-note';
    box.before(line);
    box.scrollIntoView({ block: 'center' });
    box.focus({ preventScroll: true });
    box.setSelectionRange(text.length, text.length);
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (prefs.chatWarnings !== false) watchChat();
    if (prefs.reviewCheck !== false) addReviewCheck();
    if (prefs.scamReport !== false) { addScamReport(); setTimeout(fillScamReport); } // after a draft came back
  });
})();
