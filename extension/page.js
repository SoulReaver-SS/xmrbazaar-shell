// Runs the app's page code on the site, and does what the Android app does for it: menus, notes, follow and hide.
//
// This is the extension's own world. The site can't read the code or your notes here. It could look at what changes on its page, though,
// and so work out who is missing from it.
(async function () {
  'use strict';
  if (window.top !== window) return;
  const GONE = 'The extension was updated. Reload this page to go on.';

  // After an update, Firefox starts the new version in the pages you have open, which the old one has already changed.
  if (document.getElementById('bazaar-shell-button')) {
    const fresh = async () => {
      if (document.hidden) return document.addEventListener('visibilitychange', fresh, { once: true });
      const written = [...document.querySelectorAll('textarea, input:not([type]), input[type=text]')].some((f) => f.value !== f.defaultValue);
      if (written) Shell.dialogs((await Shell.load()).theme.paint()).toast(GONE); else location.reload();
    };
    return fresh();
  }

  // Settings arrive a moment after the page starts. Nothing shows until then, so the site's own colors never flash.
  const cover = new CSSStyleSheet();
  cover.replaceSync('html{visibility:hidden!important}');
  document.adoptedStyleSheets = document.adoptedStyleSheets.concat(cover);
  // The site's header is as wide as the window including the scroll bar, which would cover the last button.
  const uncover = () => cover.replaceSync('.header{max-width:min(1600px,100%)!important}');
  const giveUp = setTimeout(uncover, 1500);

  // The page code waits for these two events. Should a page be quicker than the settings, it still gets them.
  const listen = EventTarget.prototype.addEventListener;
  document.addEventListener = function (type, run, options) {
    // A right click keeps its normal menu here. The extension adds a line of its own to it.
    if (type === 'contextmenu') return;
    if (type === 'DOMContentLoaded' && document.readyState !== 'loading') setTimeout(() => run.call(document, new Event(type)));
    else listen.call(document, type, run, options);
  };
  window.addEventListener = function (type, run, options) {
    if (type === 'load' && document.readyState === 'complete') setTimeout(() => run.call(window, new Event(type)));
    else listen.call(window, type, run, options);
  };

  let s = await Shell.load();
  const theme = s.theme, html = document.documentElement;

  // The site picks its light or dark stylesheet, and matching icons, from this cookie. On the first page after a change it is too late for that.
  const mode = theme.dark ? 'dark' : 'light', AGAIN = '__bazaarShellMode';
  document.cookie = `dark_mode=${mode}; path=/; max-age=31536000; secure`;
  if (/\b(dark|light)-mode\b/.test(html.className) && !html.classList.contains(mode + '-mode')) {
    if (sessionStorage.getItem(AGAIN) !== mode) {
      sessionStorage.setItem(AGAIN, mode);
      location.reload();
      return;
    }
  } else sessionStorage.removeItem(AGAIN);

  const marks = () => (s.on('show_notes') ? Object.fromEntries(Object.entries(s.notes).map(([name, n]) => [name, n.kind || 'plain'])) : {});
  /** What a page is made from. When it changes, the page loads again. */
  const made = (from) => ({
    tells: from.tells, noPhoto: from.noPhoto, bare: from.on('hide_no_photo'), newListing: from.on('hide_new_listing'), stats: from.on('hide_stats'), browse: from.on('hide_browse'), headings: from.on('heading_links'),
    wide: from.wide, trollboxPlace: from.trollboxPlace, trollboxClear: from.trollboxClear, bbButtons: from.on('bb_buttons'), report: { cards: from.on('report_cards'), page: from.on('report_page'), wait: from.reportWait, black: from.on('report_black') },
    forum: { icon: from.on('forum_icon'), link: from.on('forum_link'), dots: from.on('forum_dots'), follow: from.on('forum_follow') },
    font: from.theme.font, cursor: from.fileOf('cursor', from.theme)?.at || 0, hand: from.fileOf('hand', from.theme)?.at || 0, hasMusic: from.fileOf('music', from.theme)?.at || 0,
    among: ['quiet_socket', 'map_fix'].map((key) => from.on(key)),
    paint: from.theme.paint(), season: from.theme.season, base: from.theme.base, busy: from.theme.busy, look: from.theme.look(), light: !from.theme.dark, theme: from.theme.values(),
    picture: from.pictureOf(from.theme)?.at || 0, people: from.on('show_people'), gone: from.on('hide_gone'), listingWords: from.lines('listing_words'), chat: from.chat, old: from.on('hide_old'), flagged: from.on('hide_flagged'), banner: from.on('hide_banner'),
    featured: from.on('hide_featured'), categories: from.on('hide_categories'), buttons: from.on('hide_buttons'), ad: from.on('hide_ad'), subtitles: from.on('hide_subtitles'), replies: from.on('show_replies'), reconnects: from.on('reconnect'), mentions: from.on('link_mentions'), partialCopy: from.on('partial_copy'),
    clearButton: from.on('clear_button'), keepPhotos: from.on('keep_photos'), drafts: from.on('keep_drafts'), trollboxFull: from.on('trollbox_full'), forumSearch: from.on('forum_search'), access: from.on('access'),
    newSellers: from.on('new_sellers'), topOnly: from.on('top_only'), lookAlikes: from.on('look_alikes'), chatWarnings: from.on('chat_warnings'), reviewCheck: from.on('review_check'), scamReport: from.on('scam_report'), fitPhotos: from.on('fit_photos'),
    readNow: from.on('read_now'), log: from.raw.keep_log === true, quietVotes: from.on('quiet_votes'), postLinks: from.on('post_links'), tallBox: from.on('tall_box'),
  });
  const now = made(s), stamp = JSON.stringify(now);
  /** What is new on the forum, for forum.js. */
  const forumState = () => ({ sections: s.sections, news: s.raw.state_forum_new || [], opened: s.raw.state_forum_opened || [],
    newest: Math.max(s.raw.state_forum_from || 0, ...Object.keys(s.raw.state_forum?.topics || {}).map(Number)) });
  const prefs = { ...now, hidden: s.hiddenByPlace, onlyHidden: !!s.raw.state_quiet?.on, notes: marks(), friends: [...s.followed, ...Object.keys(s.notes)], screenReader: false, picture: now.picture ? s.pictureOf(theme).data : null,
    forum: { ...now.forum, ...forumState() }, cursor: now.cursor ? s.fileOf('cursor', theme).data : null, hand: now.hand ? s.fileOf('hand', theme).data : null, music: now.hasMusic ? { on: !s.raw.state_music_off } : null };

  const ui = Shell.dialogs(prefs.paint), ears = [], files = {};
  let shown = '', about = '';
  const app = {
    postMessage: (text) => heard(text),
    addEventListener: (type, run) => ears.push(run),
    /** A drawing, font or cursor that comes with the extension. A page can't open its files, so the background part hands them over. */
    file: (name) => (files[name] ||= chrome.runtime.sendMessage({ file: name }).catch(() => null)),
  };
  const send = (state) => ears.forEach((run) => run({ data: JSON.stringify(state) }));

  for (const [name, run] of Object.entries(Shell.page)) {
    if (name === 'theme.js' ? now.theme : name !== 'season.js' || now.busy) {
      try { run(app, prefs, now.theme, Shell.art[now.season]?.()); } catch (e) { console.error('XmrBazaar Shell++: ' + name, e); Shell.problem(`when ${name} started on a page (${Shell.pageOf(location.href)})`, e); }
    }
  }
  clearTimeout(giveUp);
  uncover();

  // ---- what the page code asks for --------------------------------------------------------------
  function heard(text) {
    if (!chrome.runtime?.id) return ui.toast(GONE);
    const at = text.indexOf(':'), what = at < 0 ? text : text.slice(0, at), rest = at < 0 ? '' : text.slice(at + 1);
    if (what === 'menu') return showMenu();
    if (what === 'safety') return Shell.log(rest.startsWith('ERROR ') ? rest : 'page: ' + rest);
    if (what === 'problem') { const { what: doing, text } = JSON.parse(rest); return Shell.problem(`when ${Shell.clean(doing)} on a page of the site (${Shell.pageOf(location.href)})`, { message: text }); }
    if (what === 'missing') return Shell.log(`ERROR on a page (${Shell.pageOf(location.href)}): a part of the site's page is not there, ${rest}`);
    if (what === 'forum') return ask({ forum: 'open' });
    if (what === 'replies') return pickReply();
    if (what === 'cleared') return cleared(rest);
    if (what === 'unread') return tellCount({ messages: rest === '1', dot: true, quiet: rest === '2' });
    if (what === 'copy') return copyPostLink(rest);
    if (what === 'section') return followSection(rest);
    if (what === 'topic') return forumPage({ opened: Number(rest.split(',')[0]), last: Number(rest.split(',')[1]) });
    if (what === 'forumclear') return forumPage({ clear: true, highest: Number(rest) });
    if (what === 'threads') return forumPage({ threads: JSON.parse(rest) });
    if (what === 'said') return chrome.runtime.sendMessage({ said: JSON.parse(rest) }).then((said) => { if (said) send({ said }); }, (e) => Shell.problem('the trollbox on a page', e));
    if (what === 'music') return ask({ music: rest === '1' ? 'on' : 'off' });
    if (what === 'about') { about = Shell.isName(rest) ? rest : ''; return showBar(); }
    if (!Shell.isName(rest)) return;
    if (what === 'who') { shown = rest; tell(); }
    if (what === 'person') askAbout(rest);
    if (what === 'follow') askToFollow(rest);
    if (what === 'hide') askToHide(rest);
    if (what === 'edit') edit(rest);
    if (what === 'note') readNote(rest);
  }

  const day = (note) => (note && note.changed ? new Date(note.changed).toLocaleDateString(undefined, { dateStyle: 'medium' }) : '');
  const edit = (name) => ui.frame('Your note on ' + name, 'note.html#' + name);

  function showMenu() {
    // Follow, hide and note are buttons on the profile itself, unless you turned that off.
    const person = s.on('show_people') ? '' : (location.pathname.match(/^\/user\/([A-Za-z0-9_]+)\/?$/) || [])[1];
    ui.menu('XmrBazaar Shell++', [
      { title: 'Settings', detail: 'Alerts, people, listings, backup', run: () => ask({ open: '' }) },
      { title: 'Themes', detail: theme.name, run: () => ask({ open: 'themes' }) },
      { title: 'Forum', detail: 'The forum of the site', run: () => { location.href = '/forum/'; } },
      ...(now.newListing && document.querySelector('.header-nav-link-new-listing-desktop') ? [{ title: 'New listing', detail: 'Offer something, or say what you look for', run: () => { location.href = '/new-listing/'; } }] : []),
      { title: 'Search the forum', detail: 'Every topic and post, on this computer', run: () => ask({ forum: 'open' }) },
      ...(person ? [{ title: 'Follow, hide or note', detail: person, run: () => askAbout(person) }] : []),
      ...(document.querySelector('.trollbox') ? [{ title: 'Trollbox', detail: 'Over the whole window. Esc makes it small again.', run: () => window.__bazaarShellTrollbox(true) || ui.toast('The trollbox is not connected right now') }] : []),
      ...(document.querySelector('.header-notifications') ? [{ title: 'Clear notifications', detail: 'Marks everything behind the bell as read', run: () => window.__bazaarShellClear() }] : []),
      { title: 'Check for news now', detail: s.alertsOn ? '' : 'Alerts are off right now', run: async () => { ui.toast('Checking...'); ui.toast((await ask({ check: true })) || 'Could not check'); } },
      { title: 'Check for updates', detail: 'Whether a newer version of this extension is out', run: () => ask({ open: 'about' }) },
    ]);
  }
  /** What a right click on a username offers. */
  function askAbout(name) {
    const follows = s.followsFor(name), followed = follows.length > 0;
    ui.menu(name, [
      { title: followed ? 'Unfollow' : 'Follow', detail: followed ? 'No more alerts about what they post.' : 'Alerts you when they post a new listing or write on the forum.', run: () => (followed ? follow(name, []) : askToFollow(name)) },
      ...(followed ? [{ title: 'Change what you follow', detail: Shell.followsText(follows) + '.', run: () => askToFollow(name) }] : []),
      { title: 'Private note', detail: s.noteOn(name)?.text.slice(0, 120) || 'Only you can read it. Shows on their profile, listings and chat.', run: () => edit(name) },
      ...(!s.isHidden(name) ? [{ title: 'Hide', detail: 'Everywhere, or only in places you pick. They are not told, and they can still see and message you.', run: () => askToHide(name) }] : [
        { title: 'Change what is hidden', detail: Shell.hidingSummary(s.placesHidden(name)) + '.', run: () => askToHide(name) },
        { title: 'Stop hiding', detail: 'Show them again everywhere.', run: () => hide(name, []) },
      ]),
    ]);
  }
  const askToFollow = (name) => ui.follow(name, s.followsFor(name), (what) => follow(name, what));
  const askToHide = (name) => ui.hide(name, s.placesHidden(name), (places) => hide(name, places));
  /** Shows a note, or lets you write the first one. */
  function readNote(name) {
    const note = s.noteOn(name);
    if (!note) return edit(name);
    ui.read(`Your note on ${note.name}` + Shell.kindText(note), note.text, day(note), () => edit(name));
  }
  /** Says what it does now, since that depends on other settings. Nothing to hear about stops following them. */
  async function follow(name, what) {
    await Shell.setFollows(name, what);
    const on = what.length > 0, rest = on && (await Shell.load()).isHidden(name) ? ' What you hide of them stays hidden, without alerts.' : '';
    ui.toast(!on ? `You no longer follow ${name}` : !s.alertsOn ? `Following ${name}. Turn on alerts in the settings to hear from them.`
      : `Following ${name}. You get an alert when they ${Shell.FOLLOWS.filter((f) => what.includes(f.id)).map((f) => f.does).join(' or ')}.${rest}`);
  }
  const forumPage = (what) => chrome.runtime.sendMessage({ forumPage: what }).catch(() => {});
  /** @param what the section, 1 or 0, and the highest topic number on the page, like questions,1,353 */
  async function followSection(what) {
    const [section, on, highest] = what.split(','), name = section === '*' ? 'the whole forum' : (s.raw.state_sections || []).find(([id]) => id === section)?.[1] || section.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase());
    if (!(await ask({ forumPage: { section, on: on === '1', highest: Number(highest) } }))) return;
    ui.toast(on === '0' ? `You no longer follow ${name}` : `Following ${name}. New threads get a red dot${s.on('thread_alerts') && s.alertsOn ? ' and an alert' : ''}.`);
  }
  /** No places means that they show again. */
  async function hide(name, places) {
    await Shell.setHidden(name, places);
    ui.toast(!places.length ? `${name} is visible again` : `${name} is hidden${Shell.hidingTail(places)}. Change it on their profile or in the settings.`);
  }
  /** Puts a saved reply into the message field. Sending stays up to you. */
  function pickReply() {
    const manage = () => ask({ open: 'messages' });
    if (!s.replies.length) return ui.ask('No saved replies yet', 'Write the ones you use a lot in the settings, for example: Yes, still available. Ships within 2 days.', 'Write one', manage);
    ui.menu('Saved replies', s.replies.map((text) => ({ title: text.replace(/\s+/g, ' ').slice(0, 90), run: () => window.__bazaarShellReply(text) })), [{ label: 'Edit replies', run: manage }, { label: 'Cancel' }]);
  }
  /** The number on the extension's icon. What this page says is newer than the last check. */
  let wasUnread = false; // what the site itself said when it made this page
  function tellCount(change) {
    const header = Shell.read.header(document.querySelector('.header')?.outerHTML || '');
    if (!change) wasUnread = !!header?.messages;
    if (header && chrome.runtime?.id) chrome.runtime.sendMessage({ header: { loggedIn: header.loggedIn, count: header.count, messages: header.messages, ...change } }).catch(() => {});
  }
  if (document.readyState === 'loading') listen.call(document, 'DOMContentLoaded', () => tellCount()); else tellCount();
  // The site sends nothing for some minutes after you were on it, see afterVisit in background.js.
  addEventListener('pagehide', () => { if (s.native && chrome.runtime?.id) chrome.runtime.sendMessage({ left: location.pathname }).catch(() => {}); });
  /** @param post the numbers of the topic and the post, like 12/29. */
  async function copyPostLink(post) {
    const [, topic, id] = post.match(/^(\d{1,9})\/(\d{1,9})$/) || [];
    if (!id) return;
    try {
      await navigator.clipboard.writeText(`https://xmrbazaar.com/forum/topic/${topic}/post/${id}/#post_${id}`);
      ui.toast(`Link to post #${id} copied`);
    } catch { ui.toast('The browser did not allow copying'); }
  }
  /** 'open' means that the site did not do as expected, so you get its own list instead. */
  function cleared(result) {
    if (result === 'done') tellCount({ count: 0 });
    if (result === 'open') { location.href = '/notifications/'; return; }
    ui.toast(result === 'done' ? 'Notifications cleared' : 'Nothing to clear');
  }
  /** Asks the extension's background part. It is gone for pages from before an update, until they load again. */
  async function ask(message) {
    try { return await chrome.runtime.sendMessage(message); } catch { ui.toast(GONE); }
  }

  // ---- notes and people on the open page --------------------------------------------------------
  function tell() {
    if (!shown) return;
    const note = s.on('show_notes') ? s.noteOn(shown) : null;
    send({ name: shown, followed: s.isFollowed(shown), hidden: s.isHidden(shown), hiding: `You're hiding ${shown}${Shell.hidingTail(s.placesHidden(shown))}`, notes: s.on('show_notes'), note: note?.text, kind: note?.kind, changed: day(note) });
  }
  // Profiles and listings show the note in the page. In a chat it goes above the messages.
  let bar = null;
  /** A note above the page, where there is no better place for it. Your messages are one of those. */
  function showBar() {
    if (bar) { bar.remove(); bar = null; }
    const inPage = s.on('show_people') && !location.pathname.startsWith('/messenger'), note = about && !inPage && s.on('show_notes') ? s.noteOn(about) : null;
    const main = document.getElementById('messenger_main') || document.querySelector('.main');
    if (!note || !main) return;
    bar = document.createElement('div');
    const root = bar.attachShadow({ mode: 'closed' }), line = document.createElement('button');
    line.style.cssText = `display:block;box-sizing:border-box;width:100%;margin:0 0 8px;padding:9px 14px;border:1px solid ${prefs.paint.border};border-radius:${prefs.paint.radius}px;` +
      `background:${prefs.paint.surface};color:${prefs.paint.text};font:inherit;font-size:14px;text-align:left;cursor:var(--bz-hand,pointer);overflow-wrap:anywhere`;
    line.textContent = `Your note on ${note.name}: ${note.text}`;
    line.addEventListener('click', () => edit(note.name));
    root.append(line);
    main.prepend(bar);
  }

  // ---- keeping up with the settings -------------------------------------------------------------
  async function keepUp() {
    const { time } = s; // a theme that goes dark at dusk waits for the next page
    try { s = await Shell.load(); } catch { return; } // the extension was updated or removed
    s.time = time;
    if (JSON.stringify(made(s)) === stamp) {
      window.__bazaarShellHide?.(s.hiddenByPlace);
      window.__bazaarShellForum?.(forumState());
      send({ marks: marks() });
      tell();
      showBar();
      return;
    }
    // A new look or another way of showing things needs a fresh page. Never at the cost of something you typed.
    if (document.hidden) return; // when you come back to it
    if (window.__bazaarShellTyped?.()) return ui.toast('Reload this page to see the new settings. It waits because you are writing something.');
    document.cookie = `dark_mode=${s.theme.dark ? 'dark' : 'light'}; path=/; max-age=31536000; secure`;
    location.reload();
  }
  let soon, onlyHidden = !!s.raw.state_quiet?.on; // whether all that is unread is from people whose messages you hide
  chrome.storage.onChanged.addListener((changes) => {
    // The messenger in another tab, or a check, found out whether there is something unread. The messenger page itself knows better.
    const dot = changes.state_dot?.newValue?.on ?? changes.state_unread?.newValue;
    const before = onlyHidden;
    if (changes.state_quiet) onlyHidden = !!changes.state_quiet.newValue?.on;
    if (!location.pathname.startsWith('/messenger')) {
      if (onlyHidden) window.__bazaarShellDot?.(false);
      else if (typeof dot === 'boolean') { if (s.on('read_now')) window.__bazaarShellDot?.(dot); } else if (before && wasUnread) window.__bazaarShellDot?.(true); // someone else wrote as well
    }
    if (changes.state_tell?.newValue && !document.hidden) window.__bazaarShellTell?.(changes.state_tell.newValue.kind, changes.state_tell.newValue.text);
    if (changes.state_line && !document.hidden) window.__bazaarShellTell?.('checks', 'Checked at ' + changes.state_line.newValue);
    if (changes.state_music_off) window.__bazaarShellMusic?.(!changes.state_music_off.newValue);
    if (['state_forum', 'state_forum_new', 'state_forum_opened', 'state_forum_from'].some((key) => changes[key])) Shell.load().then((fresh) => { s = fresh; window.__bazaarShellForum?.(forumState()); }, () => {});
    if (Object.keys(changes).every((key) => key.startsWith('state_'))) return;
    clearTimeout(soon);
    soon = setTimeout(keepUp, 150);
  });
  listen.call(document, 'visibilitychange', () => { if (!document.hidden) keepUp(); });
  // Your music plays while a page of the site is in front, see music() in background.js.
  if (now.hasMusic) {
    const front = () => { if (chrome.runtime?.id) chrome.runtime.sendMessage({ music: document.hidden ? 'away' : 'front' }).catch(() => {}); };
    listen.call(document, 'visibilitychange', front);
    listen.call(window, 'pagehide', () => { if (chrome.runtime?.id) chrome.runtime.sendMessage({ music: 'away' }).catch(() => {}); });
    // A browser doesn't let a page start a sound before you have done something in it. The first press does it then.
    listen.call(document, 'pointerdown', front, { once: true, capture: true });
    if (Shell.firefox) setInterval(() => { if (!document.hidden) front(); }, 20000); // or its background part falls asleep
    front();
  }
  listen.call(window, 'pageshow', (e) => { if (e.persisted) keepUp(); });
  listen.call(document, 'keydown', (e) => {
    if (e.key === 'Escape' && html.classList.contains('bazaar-shell-trollbox-full')) window.__bazaarShellTrollbox(false);
  });
  chrome.runtime.sendMessage({ awake: true }).catch(() => {}); // alerts go on after the extension was off for a while
  chrome.runtime.onMessage.addListener((message, sender, answer) => {
    if (Shell.isName(message.person || '')) askAbout(message.person);
    if (message.menu) { showMenu(); answer(true); } // a click on the extension's icon
  });
})();
