// Everything you set up, under the same names and in the same form as in the Android app (Prefs.kt), so
// one backup file fits both. It stays in this browser.
var Shell = globalThis.Shell || (globalThis.Shell = {});
(function () {
  'use strict';
  /** On until you turn them off. */
  const FLAGS = ['show_replies', 'reconnect', 'link_mentions', 'partial_copy', 'clear_button', 'keep_photos', 'access', 'forum_search', 'show_notes',
    'show_people', 'keep_drafts', 'keep_pages', 'pull_refresh', 'watchdog', 'follow_forum', 'full_alerts', 'show_count', 'new_version',
    'read_now', 'quiet_votes', 'post_links', 'tall_box', 'check_after', 'forum_icon', 'forum_dots', 'forum_follow', 'thread_alerts', 'heading_links', 'bb_buttons', 'map_fix', 'watch_prices', 'quiet_socket', 'report_black',
    'look_alikes', 'chat_warnings', 'review_check', 'scam_report', 'new_sellers', 'fit_photos'];
  /** What the extension does with your account: these read pages with your login, or send something for you. One switch turns them all off. */
  const ACCOUNT = ['reconnect', 'read_now', 'clear_button', 'quiet_votes', 'full_alerts', 'show_count', 'watch_prices', 'check_after', 'report_cards', 'report_page', 'simple_orders'];
  /** The small texts that show what the extension is doing. */
  const TELLS = ['tell_reconnect', 'tell_read', 'tell_quiet', 'tell_warnings', 'tell_access', 'tell_saved', 'tell_reply', 'tell_push', 'tell_hidden', 'tell_names', 'tell_notes', 'tell_links', 'tell_looked',
    'tell_sellers', 'tell_photos', 'tell_fitted', 'tell_kept', 'tell_votes', 'tell_drafts', 'tell_dots', 'tell_search', 'tell_parts', 'tell_map', 'tell_back', 'tell_checks', 'tell_held'];
  const SWITCHES = [...FLAGS, 'instant', 'by_schedule', 'hide_gone', 'hide_old', 'hide_no_photo', 'hide_flagged', 'hide_new_listing', 'hide_stats', 'hide_banner', 'hide_categories', 'hide_buttons', 'hide_ad', 'hide_featured',
    'hide_subtitles', 'hide_browse', 'trollbox_full', 'forum_daily', 'forum_newest', 'forum_link', 'report_cards', 'report_page', 'account_off', 'hide_repeats', 'chat_plain', 'simple_orders', 'top_only', 'link_addresses', 'js_free', 'instant_old', ...TELLS];
  const NUMBERS = { check_every: 15, remind_every: 0, listings_every: 1440, forum_every: 1440, prices_every: 360, backup_every: 60, quiet_from: 0, quiet_to: 0, message_detail: 2, trollbox_clear: 0, report_wait: 5, help_clear: 70, chat_keep: 7, chat_every: 60 };
  /** Where someone can be hidden. For each place there is a list of the hidden people who still show there, like listings_shown.
   *  Whoever is on none of these lists is hidden everywhere, which includes any place that comes later. */
  const PLACES = [
    { id: 'trollbox', title: 'Trollbox', inText: 'the trollbox' },
    { id: 'forum', title: 'Forum topics and posts', inText: 'the forum' },
    { id: 'comments', title: 'Comments and reviews', inText: 'comments and reviews' },
    { id: 'listings', title: 'Their listings', inText: 'their listings' },
    { id: 'messages', title: 'Private messages', inText: 'private messages', detail: 'Their chat disappears from your messenger, and you get no alert when they write.' },
  ];
  const EVERYWHERE = PLACES.map((p) => p.id), FOLLOWED = ['forum', 'listings']; // what following someone tells you about
  const shown = (place) => place + '_shown';
  /** What following someone tells you about. Everyone you follow counts for it, except the ones on its list. With picked it is the other way
   *  around: only the ones on the list. That is for what came later, so that nobody hears more from people they follow already. */
  const FOLLOWS = [
    { id: 'listings', names: 'follow_not_listings', title: 'New listings', inText: 'listings', does: 'post a new listing', detail: 'When they offer something new.' },
    { id: 'forum', names: 'follow_not_forum', title: 'Forum posts', inText: 'forum posts', does: 'write on the forum', detail: 'When they start a topic or write in one. Comments on listings are not included.' },
    { id: 'trollbox', names: 'follow_trollbox', picked: true, title: 'Trollbox messages', inText: 'trollbox messages', does: 'write in the trollbox', detail: 'These come with the next check.' },
  ];
  /** Where words can be watched for. Words from before there were places are about listings only. */
  const WHERE = [
    { id: 'listings', title: 'New listings', detail: 'In the title or the description, also as part of a longer word.' },
    { id: 'forum', title: 'Forum', detail: 'In new topics and posts. Only whole words.' },
    { id: 'trollbox', title: 'Trollbox', detail: 'In new messages. Only whole words.' },
  ];
  /** Days that a text in the trollbox counts as a repeat, and that saved messages stay. 0 is forever. */
  const CHAT_DAYS = [3, 7, 14, 30, 90, 0];
  /** The parts of the site that can go as wide as the window. */
  const WIDE = [['home', 'Homepage'], ['search', 'Search and categories'], ['user', 'Profiles'], ['listing', 'Offers'], ['forum', 'Forum']];
  const LOOKS = ['pictures', 'text', 'office', 'setup', 'desktop', 'handheld'], SIDES = ['left', 'middle', 'right'];
  const TEXTS = ['forum_sections', 'wide', 'trollbox_place', 'settings_look', ...FOLLOWS.map((f) => f.names), 'theme', 'theme_changes', 'theme_copies', 'schedule', 'searches', 'words_not_listings', 'words_forum', 'words_trollbox', 'trollbox_words', 'listing_words', 'followed', 'hidden', ...EVERYWHERE.map(shown), 'notes', 'replies', 'auto_reply_text', 'no_photo'];
  /** Pictures for listings that have none. The first is how it comes, the last is the site's own gray picture. */
  const NO_PHOTO = ['mini_dark', 'mini_light', 'dark', 'light', 'cameras', 'cameras_dark', 'black', 'static', 'site'];
  const YOURS = [...SWITCHES, ...Object.keys(NUMBERS), ...TEXTS];
  const KINDS = { plain: 'Just a note', good: 'Good', careful: 'Careful', avoid: 'Avoid', ai: 'AI account' };
  const NAME = /^[A-Za-z0-9_]{1,40}$/;

  const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const same = (a, b) => a.toLowerCase() === b.toLowerCase();
  /** A damaged setting counts as empty, instead of breaking every page. */
  function parsed(text, empty) {
    try { const v = text ? JSON.parse(text) : empty; return Array.isArray(v) === Array.isArray(empty) && v ? v : empty; } catch { return empty; }
  }

  // All settings as they were when loaded. Load again to see a change.
  class Settings {
    constructor(raw) { this.raw = raw; this.time = Date.now(); }
    /** You want nothing here to touch your account. What you had turned on stays remembered for later, see picked. */
    get accountOff() { return this.raw.account_off === true; }
    on(key) { return !(this.accountOff && ACCOUNT.includes(key)) && this.picked(key); }
    /** What you chose, whether or not it counts right now. */
    picked(key) { return typeof this.raw[key] === 'boolean' ? this.raw[key] : FLAGS.includes(key); }
    number(key) { return this.accountOff && key === 'remind_every' ? 0 : Number.isInteger(this.raw[key]) ? this.raw[key] : NUMBERS[key]; }
    lines(key) { return String(this.raw[key] || '').split('\n').filter((l) => l.trim()); }

    get changes() { return parsed(this.raw.theme_changes, {}); }
    get copies() { return parsed(this.raw.theme_copies, []); }
    get themes() { return Shell.themes.all(this.copies, this.changes); }
    themeOf(id) { return Shell.themes.find(id, this.copies, this.changes); }
    get themeId() { return this.raw.theme || Shell.themes.DEFAULT; }
    /** What you see right now. That is the theme you picked, unless it takes turns with another one over the day. */
    get theme() { const picked = this.themeOf(this.themeId), other = picked.turnsInto(new Date(this.time).getHours()); return other ? this.themeOf(other) : picked; }
    /** Your own picture, cursor, hand or music for a theme, or nothing. Up to version 0.1.98 only the Lich Witch had a picture. */
    pictureOf(theme) { return theme.slots.map((slot) => this.raw['picture_' + slot] || (slot === 'lich' && this.raw.picture)).find(Boolean) || null; }
    fileOf(kind, theme) { return this.raw[`${kind}_${theme.id}`] || this.raw[`${kind}_${theme.base}`] || null; }

    get hidden() { return this.lines('hidden'); }
    get followed() { return this.lines('followed'); }
    get searches() { return this.lines('searches'); }
    /** The places a line counts in. */
    whereOf(line) { return [...(this.lines('words_not_listings').includes(line) ? [] : ['listings']), ...['forum', 'trollbox'].filter((id) => this.lines('words_' + id).includes(line))]; }
    searchesFor(where) { return this.searches.filter((line) => this.whereOf(line).includes(where)); }
    /** Days, 0 is forever. */
    get chatDays() { return CHAT_DAYS.includes(this.raw.chat_keep) ? this.raw.chat_keep : 7; }
    /** What repeats.js takes. */
    get chat() { return { repeats: this.on('hide_repeats'), words: this.lines('trollbox_words'), save: this.on('chat_plain'), watch: this.alertsOn ? this.searchesFor('trollbox') : [], follows: this.alertsOn && this.followedFor('trollbox').length > 0 }; }
    isHidden(name) { return this.hidden.some((n) => same(n, name)); }
    hiddenIn(place) { const still = this.lines(shown(place)); return this.hidden.filter((n) => !still.some((o) => same(o, n))); }
    isHiddenIn(name, place) { return this.hiddenIn(place).some((n) => same(n, name)); }
    /** The places someone is hidden in. */
    placesHidden(name) { return EVERYWHERE.filter((place) => this.isHiddenIn(name, place)); }
    /** What browse.js takes: the names for each place. */
    get hiddenByPlace() { return Object.fromEntries(EVERYWHERE.map((place) => [place, this.hiddenIn(place)])); }
    isFollowed(name) { return this.followed.some((n) => same(n, name)); }
    /** What you get about someone you follow. follow_forum was one switch for everyone, up to version 0.1.98. */
    followsFor(name) { return !this.isFollowed(name) ? [] : FOLLOWS.filter((f) => (f.id !== 'forum' || this.picked('follow_forum')) && this.lines(f.names).some((n) => same(n, name)) === !!f.picked).map((f) => f.id); }
    /** Everyone whose new listings, forum posts or trollbox messages you get. */
    followedFor(what) { return this.followed.filter((n) => this.followsFor(n).includes(what)); }
    /** The forum's sections whose new threads you get, as in its addresses. A * is all of them, and then a - takes one out. */
    get sections() { return this.lines('forum_sections'); }
    followsSection(id) { return this.sections.includes('*') ? !this.sections.includes('-' + id) : this.sections.includes(id); }
    get wide() { return this.lines('wide').filter((id) => WIDE.some(([known]) => known === id)); }
    get trollboxPlace() { return SIDES.includes(this.raw.trollbox_place) ? this.raw.trollbox_place : 'right'; }
    get trollboxClear() { return Math.max(0, Math.min(100, this.number('trollbox_clear'))); }
    get reportWait() { return [3, 5, 10].includes(this.raw.report_wait) ? this.raw.report_wait : 5; }
    /** How see-through the question marks in the settings are. */
    get helpClear() { return Math.max(0, Math.min(100, this.number('help_clear'))); }
    /** How the settings themselves look. The first is how they come. */
    get look() { return LOOKS.includes(this.raw.settings_look) ? this.raw.settings_look : LOOKS[0]; }
    /** By lower case name: {name, text, kind, changed}. */
    get notes() { return parsed(this.raw.notes, {}); }
    noteOn(name) { return this.notes[name.toLowerCase()] || null; }
    get replies() { return parsed(this.raw.replies, []); }
    get noPhoto() { return NO_PHOTO.includes(this.raw.no_photo) ? this.raw.no_photo : NO_PHOTO[0]; }
    /** Which of the small texts you want to see, as tell.js takes them. */
    get tells() { return Object.fromEntries(TELLS.map((key) => [key.slice(5), this.on(key)])); }
    /** Whether there is anything to look for on the site's public pages. */
    get watching() { return this.searches.length > 0 || this.followed.length > 0 || this.sections.length > 0; }

    get allDay() { const every = Shell.schedule.allowed(this.number('check_every')); return Shell.app && every && this.raw.instant === true ? Shell.schedule.INSTANT : every; }
    get slots() { return parsed(this.raw.schedule, []).map((s) => ({ ...s, speed: Shell.schedule.allowed(s.speed) })); }
    /** Native notifications. Not in a backup, because each browser has to sign up by itself. */
    get native() { return !Shell.firefox && !this.accountOff && this.raw.native_push === true; }
    /** The speed you picked. While native notifications work, pace() in background.js decides. */
    speedAt(time) { return this.on('by_schedule') ? Shell.schedule.speedAt(this.slots, time) : this.allDay; }
    /** Every speed in use at some time of the week, without off. */
    get speeds() { return (this.on('by_schedule') ? this.slots.map((s) => s.speed) : [this.speedAt(0)]).filter(Boolean); }
    get alertsOn() { return this.speeds.length > 0 || (this.native && !this.on('by_schedule')); }
    get quiet() { return Number.isInteger(this.raw.quiet_from) ? { from: this.raw.quiet_from, to: this.number('quiet_to') } : null; }
  }

  Object.assign(Shell, { KINDS, FOLLOWS, WIDE, LOOKS, NO_PHOTO, WHERE, CHAT_DAYS });
  Shell.ACCOUNT = ACCOUNT;
  Shell.chatTime = (days) => ({ 3: '3 days', 7: '1 week', 14: '2 weeks', 30: '1 month', 90: '3 months', 0: 'Forever' })[days];
  /** The kind of a note behind a name, like " (careful)". Nothing for a plain one. */
  Shell.kindText = ({ kind }) => (!KINDS[kind] || kind === 'plain' ? '' : ` (${kind === 'ai' ? KINDS.ai : KINDS[kind].toLowerCase()})`);
  Shell.isName = (text) => NAME.test(text);
  Shell.load = async () => new Settings(await chrome.storage.local.get(null));
  /** Null takes a setting away, so it is back to how it came. */
  Shell.save = async (values) => {
    const gone = Object.keys(values).filter((k) => values[k] === null || values[k] === undefined);
    const kept = Object.fromEntries(Object.entries(values).filter(([k]) => !gone.includes(k)));
    if (gone.length) await chrome.storage.local.remove(gone);
    if (Object.keys(kept).length) await chrome.storage.local.set(kept);
  };

  // ---- people ----------------------------------------------------------------------------------
  Shell.PLACES = PLACES;
  const named = (places) => PLACES.filter((p) => places.includes(p.id)).map((p) => p.inText);
  const mostly = (places) => places.length > PLACES.length / 2;
  /** What comes after "You're hiding someone". */
  Shell.hidingTail = (places) => (places.length === PLACES.length ? ''
    : mostly(places) ? ', except ' + named(EVERYWHERE.filter((p) => !places.includes(p))).join(' and ') : ' only here: ' + named(places).join(', '));
  Shell.hidingSummary = (places) => (mostly(places) ? 'Everything' + Shell.hidingTail(places).replace(',', '') : 'Only ' + named(places).join(', '));
  /** What stays hidden when you follow someone. If you could not see anything they post, that comes back. */
  const whenFollowed = (places) => (places.length === PLACES.length ? [] : FOLLOWED.every((p) => places.includes(p)) ? places.filter((p) => !FOLLOWED.includes(p)) : places);
  const listed = (s, key, name, on) => [...s.lines(key).filter((n) => !same(n, name)), ...(on ? [name] : [])].join('\n');
  /** @param places none stops hiding them */
  const hiding = (s, name, places) => ({
    hidden: listed(s, 'hidden', name, places.length > 0),
    ...Object.fromEntries(EVERYWHERE.map((p) => [shown(p), listed(s, shown(p), name, places.length > 0 && !places.includes(p))])),
  });
  Shell.setHidden = async (name, places) => {
    const s = await Shell.load();
    await Shell.save({ ...hiding(s, name, places), state_quiet: null, ...(FOLLOWED.every((p) => places.includes(p)) && (places.includes('trollbox') || !s.followsFor(name).includes('trollbox')) ? { followed: listed(s, 'followed', name, false) } : {}) });
  };
  Shell.unhideAll = () => Shell.save(Object.fromEntries(['hidden', 'state_quiet', ...EVERYWHERE.map(shown)].map((key) => [key, null])));
  Shell.setFollowed = async (name, follow) => {
    const s = await Shell.load();
    await Shell.save({ followed: listed(s, 'followed', name, follow), ...(follow ? {} : Object.fromEntries(FOLLOWS.map((f) => [f.names, listed(s, f.names, name, false)]))),
      ...(follow && s.isHidden(name) ? hiding(s, name, whenFollowed(s.placesHidden(name))) : {}) });
  };
  /** @param what of FOLLOWS. None stops following them. */
  Shell.setFollows = async (name, what) => {
    await Shell.setFollowed(name, what.length > 0);
    if (!what.length) return;
    const s = await Shell.load(), off = !s.picked('follow_forum'); // the old switch turns into a choice for each person
    const since = { ...s.raw.state_chat_since }, key = name.toLowerCase(); // what they said in the trollbox before that is not news
    if (!what.includes('trollbox')) delete since[key]; else if (!s.followsFor(name).includes('trollbox')) since[key] = Math.floor(Date.now() / 1000);
    await Shell.save({ follow_forum: null, state_chat_since: since, ...Object.fromEntries(FOLLOWS.map((f) => [f.names,
      [...(f.id === 'forum' && off ? s.followed : s.lines(f.names)).filter((n) => !same(n, name)), ...(what.includes(f.id) === !!f.picked ? [name] : [])].join('\n')])) });
  };
  /** @param old the line as it was, empty for a new one @param line what it is now, empty deletes it @param where the places it counts in */
  Shell.setWords = async (old, line, where) => {
    const s = await Shell.load(), all = s.searches.filter((l) => l === old || l !== line), at = all.indexOf(old);
    if (line) all.splice(at < 0 ? all.length : at, at < 0 ? 0 : 1, line); else if (at >= 0) all.splice(at, 1);
    const list = (key, on) => [...s.lines(key).filter((l) => l !== old && l !== line), ...(on && line ? [line] : [])].join('\n') || null;
    await Shell.save({ searches: all.join('\n') || null, words_not_listings: list('words_not_listings', !where.includes('listings')), words_forum: list('words_forum', where.includes('forum')), words_trollbox: list('words_trollbox', where.includes('trollbox')) });
  };
  Shell.whereText = (where) => WHERE.filter((w) => where.includes(w.id)).map((w, i) => (i ? w.title.toLowerCase() : w.title)).join(', ');
  /** What is ticked in the question about someone you don't follow yet. */
  Shell.followsFirst = FOLLOWS.filter((f) => !f.picked).map((f) => f.id);
  /** For what happens now: "post a new listing, write on the forum or write in the trollbox". */
  Shell.followsDo = (what) => FOLLOWS.filter((f) => what.includes(f.id)).map((f) => f.does).join(', ').replace(/, ([^,]*)$/, ' or $1');
  Shell.followsText = (what) => (what.length ? FOLLOWS.filter((f) => what.includes(f.id)).map((f) => f.inText).join(', ').replace(/^./, (c) => c.toUpperCase()) : 'Nothing');
  /** @param id of a section, or * for the whole forum */
  Shell.setSection = async (id, on) => {
    const s = await Shell.load(), now = s.sections;
    const next = id === '*' ? (on ? ['*'] : []) : now.includes('*') ? (on ? now.filter((x) => x !== '-' + id) : [...now, '-' + id]) : on ? [...now.filter((x) => x !== id), id] : now.filter((x) => x !== id);
    await Shell.save({ forum_sections: next.join('\n') });
  };
  Shell.deleteNotes = () => Shell.save({ notes: null });
  /** Without any text or kind, the note goes away. */
  Shell.setNote = async (name, text, kind) => {
    const all = (await Shell.load()).notes, words = text.trim() || (kind === 'plain' ? '' : KINDS[kind]);
    if (words) all[name.toLowerCase()] = { name, text: words, kind, changed: Date.now() };
    else delete all[name.toLowerCase()];
    await Shell.save({ notes: JSON.stringify(all) });
  };

  // ---- themes ----------------------------------------------------------------------------------
  Shell.changeTheme = async (id, key, value) => {
    const all = (await Shell.load()).changes, one = { ...all[id] };
    if (value === null) delete one[key]; else one[key] = value;
    if (Object.keys(one).length) all[id] = one; else delete all[id];
    await Shell.save({ theme_changes: JSON.stringify(all) });
  };
  Shell.resetTheme = async (id) => {
    const all = (await Shell.load()).changes;
    delete all[id];
    await Shell.save({ theme_changes: JSON.stringify(all) });
  };
  /** Your saved copies stay. */
  Shell.resetAllThemes = async () => {
    const s = await Shell.load();
    await Shell.save({ theme_changes: JSON.stringify(Object.fromEntries(Object.entries(s.changes).filter(([id]) => s.copies.some((c) => c.id === id)))) });
  };
  /** Saves a theme as it looks now under its own name and selects it. */
  Shell.copyTheme = async (id, name) => {
    const s = await Shell.load(), from = s.themeOf(id), copy = 'copy-' + Date.now();
    await Shell.save({
      theme_copies: JSON.stringify([...s.copies, { id: copy, name, base: from.base }]), theme_changes: JSON.stringify({ ...s.changes, [copy]: from.changes }), theme: copy,
    });
    return copy;
  };
  /** Saves a theme from a code as a copy of its own and selects it. found: from Shell.readTheme */
  Shell.addTheme = async (found) => {
    const s = await Shell.load(), id = 'copy-' + Date.now();
    await Shell.save({ theme_copies: JSON.stringify([...s.copies, { id, name: found.name, base: found.base }]), theme_changes: JSON.stringify({ ...s.changes, [id]: found.changes }), theme: id });
  };
  /** Your own files for the copy go with it. */
  Shell.deleteCopy = async (id) => {
    const s = await Shell.load(), changes = s.changes, copy = s.copies.find((c) => c.id === id);
    delete changes[id];
    await Shell.save({ theme_copies: JSON.stringify(s.copies.filter((c) => c.id !== id)), theme_changes: JSON.stringify(changes), ...(s.themeId === id && copy ? { theme: copy.base } : {}) });
    const files = Object.keys(s.raw).filter((key) => /^(picture|cursor|hand|music)_/.test(key) && (key.endsWith('_' + id) || key.includes(`_${id}-`)));
    for (const key of files) await (key.startsWith('picture_') ? Shell.removePicture(key.slice(8)) : key.startsWith('music_') ? Shell.host?.removeMusic(id) : Shell.save({ [key]: null }));
  };

  // ---- your own background -------------------------------------------------------------------------
  // On its own, so the settings stay small. {data: the picture itself, at: when you picked it}
  /** Only the pixels are kept, in a sensible size. Where and when a photo was taken is not. */
  Shell.savePicture = async (slot, file) => {
    const from = await createImageBitmap(file), scale = Math.min(1, 2200 / Math.max(from.width, from.height)), canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(from.width * scale));
    canvas.height = Math.max(1, Math.round(from.height * scale));
    canvas.getContext('2d').drawImage(from, 0, 0, canvas.width, canvas.height);
    await chrome.storage.local.set({ ['picture_' + slot]: { data: canvas.toDataURL('image/jpeg', 0.88), at: Date.now() } });
  };
  Shell.removePicture = (slot) => chrome.storage.local.remove(slot === 'lich' ? ['picture_lich', 'picture'] : 'picture_' + slot);
  /** A cursor of your own, as a picture that stands still. Larger ones get smaller, because browsers refuse them. kind: 'cursor', or 'hand' for the one over links */
  Shell.saveCursor = async (slot, file, kind = 'cursor') => {
    const from = await createImageBitmap(file), scale = Math.min(1, 48 / Math.max(from.width, from.height)), canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(from.width * scale));
    canvas.height = Math.max(1, Math.round(from.height * scale));
    canvas.getContext('2d').drawImage(from, 0, 0, canvas.width, canvas.height);
    await chrome.storage.local.set({ [`${kind}_${slot}`]: { data: canvas.toDataURL('image/png'), at: Date.now() } });
  };

  // ---- backup ----------------------------------------------------------------------------------
  /** Everything you set up yourself. Never the login, the messenger's keys or what the checks remember. */
  Shell.backup = (s) => ({ app: 'xmrbazaar-shell', format: 1, settings: Object.fromEntries(YOURS.filter((k) => k in s.raw).map((k) => [k, s.raw[k]])), icon: s.raw.icon });

  /** The settings in a backup from here or from the app, or an error that says what is wrong with it. Nothing changes yet. */
  Shell.readBackup = (text) => {
    let file;
    try { file = JSON.parse(text); } catch { /* not even JSON */ }
    if (!isObject(file) || file.app !== 'xmrbazaar-shell' || file.format !== 1 || !isObject(file.settings)) throw new Error('This is not a backup from XmrBazaar Shell++');
    const from = file.settings, minute = (v) => Number.isInteger(v) && v >= 0 && v < 1440;
    const all = (key, empty, test) => {
      if (!(key in from)) return true;
      const list = JSON.parse(from[key]);
      return Array.isArray(list) === Array.isArray(empty) && Object.values(list).every(test);
    };
    let fine = false;
    try {
      const names = (key) => String(from[key] || '').split('\n').filter(Boolean).every((n) => NAME.test(n));
      fine = SWITCHES.every((k) => !(k in from) || typeof from[k] === 'boolean') && TEXTS.every((k) => !(k in from) || typeof from[k] === 'string') &&
        Object.keys(NUMBERS).every((k) => !(k in from) || Number.isInteger(from[k])) &&
        [-1, 0, 1, 2, 3, 5, 10, 15, 30, 60].includes(from.check_every ?? 0) && ['trollbox_clear', 'help_clear'].every((k) => (from[k] ?? 0) >= 0 && (from[k] ?? 0) <= 100) && [3, 5, 10].includes(from.report_wait ?? 5) &&
        /^(\*|-?[a-z0-9-]{1,60})?(\n(\*|-?[a-z0-9-]{1,60}))*$/.test(from.forum_sections ?? '') && (from.remind_every ?? 0) >= 0 && [0, 1, 2].includes(from.message_detail ?? 0) &&
        CHAT_DAYS.includes(from.chat_keep ?? 7) && ['words_not_listings', 'words_forum', 'words_trollbox', 'trollbox_words', 'listing_words'].every((k) => String(from[k] || '').split('\n').every((l) => l.length <= 500)) &&
        ['listings_every', 'forum_every', 'prices_every', 'chat_every', 'backup_every'].every((k) => !(k in from) || (k === 'backup_every' && from[k] === 0) || (from[k] >= 15 && from[k] <= 1440)) &&
        ['quiet_from', 'quiet_to'].every((k) => !(k in from) || minute(from[k])) && ['hidden', 'followed', ...FOLLOWS.map((f) => f.names), ...EVERYWHERE.map(shown)].every(names) &&
        all('replies', [], (r) => typeof r === 'string') && all('notes', {}, (n) => typeof n.name === 'string' && NAME.test(n.name) && typeof n.text === 'string') &&
        all('schedule', [], (s) => minute(s.from) && minute(s.to) && s.days in Shell.schedule.DAYS && Number.isInteger(s.speed) && s.speed >= -1 && s.speed <= 60) &&
        all('theme_changes', {}, (c) => isObject(c) && Object.values(c).every((v) => typeof v === 'string')) &&
        all('theme_copies', [], (c) => [c.id, c.name, c.base].every((v) => typeof v === 'string'));
    } catch { /* damaged */ }
    if (!fine) throw new Error('This file is damaged, so nothing was changed');
    // A backup without a theme is from before the default changed.
    return { ...Object.fromEntries(YOURS.map((k) => [k, k in from ? from[k] : null])), theme: from.theme || Shell.themes.EARLIER, icon: typeof file.icon === 'string' ? file.icon : null };
  };
})();
