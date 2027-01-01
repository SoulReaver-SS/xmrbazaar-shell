// A warning beside a name that is almost the same as one you have reason to trust, with the real one: "Not JAnon".
//
// The list it compares with: the site's admins and mediators, its Top Sellers, and the people you follow, have a note on or traded
// with. It ships with the list below and learns on this device. A page that shows someone with one of these badges adds the name, and
// one that shows a name from the list without any takes it out again. Nothing is asked of the site for this and nothing is sent.
// It goes by the image of a badge, because the words on it can change. Names on the list never get the warning.
//
// Expects prefs = {lookAlikes: on unless false, friends: [names you follow or noted], paint: colors}.
(function () {
  'use strict';
  if (window.top !== window || window.__bazaarShellNames || prefs.lookAlikes === false) return;
  window.__bazaarShellNames = true;
  // Top Sellers on January 1, 2027, by the badge on the site's listings and profiles. How they were found, and how to refresh the list with
  // each release, is in DESIGN.md, section 11.
  var SELLERS = ('nobswebdev virtualp2p Camylopez Proteus jumanji SoulReaver abitofcoin coffee FiroSpark CryptoForYou MoneroMaster Willowes AgoristShop ' +
    'MGold iDrive MoneroChud ItaliaShop xmrRedux EvianX USAGI ChadXMR Parrotoftwaine Ammortel SimplifiedPrivacy eatfatchips ' +
    'TheDutchCheeseBoy xenu Mapletrade MoneroModel XMRisCash Hanze VegasDreams AuroraGeneralStore FiatDemise GiftcardxXMR Janoher ' +
    'Plattelandsbewoner DoctorPepper HydratedBaguette kafi CryptoIsCash XmrStreet Jahsoldier knitmachine MiCocco moneromonday UlyssesXYZ Mek ' +
    'MAVMCQ drukknoopje SalTheAgorist cypherpink MoneroMAGO Denis_the_Guy AnonCats DumpSurveillance hiddenbb glamorous_oak harlequins ' +
    'SpotifyForXMR edisondotme sct alastor Bunki quadriocellata rovingtrader sebp888 VagantaEsperantisto FLOS S3_Digital TheRenegade ' +
    'untraceable aka_TheAC CaptainCanaryLLC FlyingCoyote nthpyrodev Detections JAnon cyrix126 shortwavesurfer2009 SlowBearDigger GhostXMR ' +
    'xaibott AshleyJones KambingGanteng sepia kyle404moore404 deavmi anonjpn dev Fierfek YuurinBee Isabellas_Coffee 1689Cigars MDS_2025 ' +
    'xmrxmrxmr HeliosJewelry wadejbeckett Mynymbox Radanne Cryptosteel monerokon OrangeFren SovereignSkincare wardsace xmrcirculareconomy ' +
    'Cypherpunk_Store holysoulfood lnvpn MathNodes Neobees AilliA Douglas_Tuman MadHatter nihilist We_are_all_burning tessellated snex ' +
    'SamBent Awiteb TerraVista EasternCapybara03 livestockmultiply coincartstore notbawdy xmrbizare').split(' ');
  // The admins, who never drop off.
  var STAFF = ['AilliA', 'Douglas_Tuman'];
  var KEY = '__bazaarShellNames', MANY = 600, paint = prefs.paint || {};
  var BADGES = 'img[src*="badge_verified_seller"], img[src*="badge_verified.png"], img[src*="badge_admin"], img.user-badge[title="Mediator"], img.user-badge[title*="Admin"]';
  // Where the site puts the badges behind a name, so a name without one there has none.
  var SHOWS = '.listings-product-user, .forum-post-user, .view-listing-publisher-username, .view-profile-username';
  var NAMES = SHOWS + ', .forum-post-username, .forum-topic-publisher, .comment-username, .review-username, .trollbox-message-username';
  var attach = Element.prototype.attachShadow, markup = Object.getOwnPropertyDescriptor(ShadowRoot.prototype, 'innerHTML').set;

  /** learned: {name as written: day}, gone: {name in lower case: 1}, met: {name: 1} people from your lists of sales and purchases. */
  var known = { learned: {}, gone: {}, met: {} }, own = '', list = null, answers = Object.create(null), NAME = /^[A-Za-z0-9_]{1,40}$/;
  try { known = Object.assign(known, JSON.parse(localStorage.getItem(KEY))); } catch (e) { /* damaged, so it learns again */ }
  function keep() { try { localStorage.setItem(KEY, JSON.stringify(known)); } catch (e) { document.dispatchEvent(new CustomEvent('bazaarshell-problem', { detail: 'storing the list of names|' + (e && e.message) })); } }
  function trusted() {
    if (list) return list;
    var all = Object.create(null);
    SELLERS.concat(Object.keys(known.learned).filter(NAME.test, NAME)).forEach(function (n) { if (!known.gone[n.toLowerCase()]) all[n.toLowerCase()] = { name: n, badge: true }; });
    STAFF.concat(prefs.friends || [], Object.keys(known.met).filter(NAME.test, NAME)).forEach(function (n) { var low = n.toLowerCase(); if (all[low]) all[low].badge = false; else all[low] = { name: n }; }); // these never drop off
    Object.keys(all).forEach(function (low) { var one = all[low]; one.bare = low.replace(/_/g, ''); one.bones = bones(low); one.letters = letters(one.bare); });
    answers = Object.create(null);
    return (list = all);
  }

  // ---- what makes two names alike ----------------------------------------------------------------
  /** A name without what the eye skips: l, I, j and 1 are one letter here, so are o and 0, or m and rn. And no letter twice in a row. */
  function bones(low) {
    return low.replace(/rn/g, 'm').replace(/vv/g, 'w').replace(/_/g, '').replace(/[0134578]/g, function (c) { return { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b' }[c]; })
      .replace(/[lj]/g, 'i').replace(/(.)\1+/g, '$1');
  }
  /** Which letters and digits are in a name, a bit for each. One change to a name can take one out and bring one in, so this tells most names apart without comparing them letter by letter. */
  function letters(bare) {
    for (var i = 0, set = 0; i < bare.length; i++) set |= 1 << (bare.charCodeAt(i) & 31);
    return set;
  }
  function bits(n) { for (var count = 0; n; count++) n &= n - 1; return count; }
  /** How many letters have to change, be added or taken out, or swapped with the next one. */
  function apart(a, b) {
    var d = [], i, j;
    for (i = 0; i <= a.length; i++) {
      d[i] = [i];
      for (j = 1; j <= b.length; j++) {
        d[i][j] = i ? Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)) : j;
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
    return d[a.length][b.length];
  }
  var BEHIND = /(official|real|support|admin|mod|mediator|escrow|help|xmr)+$/, BEFORE = /^(the|real|official|its|im)+/;
  /** The name on the list that this one looks like, or null. Very short names only count when they look the same. */
  function like(name) {
    var all = trusted(), low = name.toLowerCase(), bare = low.replace(/_/g, ''), mine = bones(low), has = letters(bare);
    var front = bare.replace(/\d+$/, '').replace(BEHIND, ''), back = bare.replace(BEFORE, '');
    for (var key in all) {
      var one = all[key], size = one.bare.length, most = size > 11 ? 2 : size > 5 ? 1 : 0;
      if (size > 3 && one.bones === mine) return one.name;
      if (size > 4 && (front === one.bare || back === one.bare)) return one.name;
      if (most && Math.abs(bare.length - size) <= most && bits(has ^ one.letters) <= 2 * most && apart(bare, one.bare) <= most) return one.name;
    }
    return null;
  }

  function nameIn(el) {
    var a = el.querySelector('a[href*="/user/"]'), found = a && a.pathname.match(/^\/user\/([A-Za-z0-9_]{1,40})\/?$/);
    return found ? found[1] : el.matches('.view-profile-username') ? (location.pathname.match(/^\/user\/([A-Za-z0-9_]{1,40})\/?$/) || [])[1] : null;
  }
  /** Who has a badge on this page, and who has none anymore. */
  function learn(root) {
    var changed = 0, today = Math.floor(Date.now() / 86400000);
    root.querySelectorAll(NAMES).forEach(function (el) {
      var name = nameIn(el), low = name && name.toLowerCase(), badge = name && el.querySelector(BADGES), before = changed;
      if (!name) return;
      if (badge) {
        if (known.gone[low]) { delete known.gone[low]; changed++; }
        if (!trusted()[low] && Object.keys(known.learned).length < MANY) { known.learned[name] = today; changed++; }
      } else if (el.matches(SHOWS) && !known.gone[low] && (trusted()[low] || {}).badge && el.closest('.listings-product, .forum-post, .view-listing-sidebar, .view-profile')) {
        known.gone[low] = 1; delete known.learned[trusted()[low].name]; changed++;
      }
      if (changed !== before) list = null;
    });
    // Your own lists of orders. The site knows them anyway, and these names stay on this device too.
    if (/^\/my-(sales|purchases)\//.test(location.pathname)) root.querySelectorAll('[class*="-publisher-username"]').forEach(function (el) {
      var name = el.textContent.trim();
      if (/^[A-Za-z0-9_]{1,40}$/.test(name) && !known.met[name]) { known.met[name] = 1; list = null; changed++; }
    });
    if (changed) keep();
  }

  var TELL = ' looks almost the same as a name you can trust: ';
  function warning(name, real) {
    var el = document.createElement('span'), root = attach.call(el, { mode: 'closed' }), tone = paint.avoid || '#e5484d';
    el.className = 'bazaar-shell-alike';
    el.style.cssText = 'display:inline-block;vertical-align:middle;margin:0 2px 0 5px;cursor:pointer';
    el.setAttribute('role', 'button');
    el.tabIndex = 0;
    // The real name can be from your own lists, so the site's code can't read it in there.
    markup.call(root, '<style>span{display:inline-block;padding:1px 6px;border-radius:9px;border:1px solid ' + tone + ';color:' + tone + ';font:600 12px/1.4 system-ui,sans-serif;white-space:nowrap}</style><span>Not ' + real + '</span>');
    function say(e) { e.preventDefault(); e.stopPropagation(); alertBox(name + TELL + real + '. That one is someone else. Compare the letters before you trade.', el); }
    el.addEventListener('click', say);
    el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') say(e); });
    return el;
  }
  var open = null;
  /** A few words under what you pressed, gone at the next press. */
  function alertBox(text, at) {
    if (open) { open.remove(); open = null; return; }
    var box = open = document.createElement('div'), root = attach.call(box, { mode: 'closed' }), spot = at.getBoundingClientRect();
    box.id = 'bazaar-shell-alike-why';
    box.setAttribute('role', 'status');
    box.style.cssText = 'position:absolute;z-index:9999;top:' + (spot.bottom + scrollY + 6) + 'px;left:' + Math.max(8, Math.min(spot.left + scrollX, innerWidth - 292)) + 'px;width:276px';
    markup.call(root, '<style>p{margin:0;padding:10px 12px;border-radius:' + (paint.radius || 6) + 'px;border:1px solid ' + (paint.border || '#555') + ';background:' + (paint.surface || '#222') + ';color:' + (paint.text || '#eee') + ';font:14px/1.45 system-ui,sans-serif;text-align:left;box-shadow:0 3px 14px rgba(0,0,0,.35)}</style><p>' + text + '</p>');
    document.body.append(box);
    setTimeout(function () { document.addEventListener('click', function () { if (open) open.remove(); open = null; }, { once: true }); });
  }
  function realOne(name) {
    var low = name.toLowerCase();
    if (low === own || trusted()[low]) return null;
    return low in answers ? answers[low] : (answers[low] = like(name));
  }
  function mark(root) {
    var count = 0;
    root.querySelectorAll(NAMES).forEach(function (el) {
      if (el.querySelector('.bazaar-shell-alike')) return;
      var name = nameIn(el), real = name && realOne(name);
      if (!real) return;
      var a = el.querySelector('a[href*="/user/"]');
      if (a) a.after(warning(name, real)); else el.append(warning(name, real));
      count++;
    });
    if (count && window.__bazaarShellTell) window.__bazaarShellTell('names', count + (count === 1 ? ' name looks' : ' names look') + ' almost like one you can trust.');
  }

  document.addEventListener('DOMContentLoaded', function () {
    var me = document.querySelector('.header-my-account a[href*="/user/"]'), waiting = false;
    own = me ? (me.pathname.match(/^\/user\/(\w+)/) || ['', ''])[1].toLowerCase() : '';
    function look() { waiting = false; learn(document); mark(document); }
    look();
    // The trollbox, and lists that load more.
    var again = new MutationObserver(function () { if (!waiting) { waiting = true; setTimeout(look, 400); } });
    document.querySelectorAll('.main, .trollbox-messages').forEach(function (part) { again.observe(part, { childList: true, subtree: true }); });
    var partner = document.getElementById('messages_convo_username');
    if (!partner) return;
    var shown = null;
    function chat() {
      var name = partner.textContent.trim(), real = /^[A-Za-z0-9_]{1,40}$/.test(name) && realOne(name);
      if (shown && shown.for === name) return;
      if (shown) { shown.el.remove(); shown = null; }
      if (!real) return;
      shown = { for: name, el: warning(name, real) };
      (partner.closest('a') || partner).after(shown.el);
    }
    new MutationObserver(chat).observe(partner, { childList: true, characterData: true, subtree: true });
    chat();
  });
})();
