// Every setting there is, once: its title, a short line, the full explanation, and what it does. settings.js draws this list
// in the look you picked, and searches in it. The Android app, Brave and Firefox share it, so {it}, {device} and {Tap} stand for
// the words that differ.
var Shell = globalThis.Shell || (globalThis.Shell = {});
/**
 * @param s the settings as they are now
 * @param ui what the page can do: dialogs, toasts and drawings
 * @param host what the app or the browser does, see app.js and browser.js
 */
Shell.list = function (s, ui, host) {
  'use strict';
  const APP = !!Shell.app, FIREFOX = !!Shell.firefox, Time = Shell.schedule, el = Shell.el, raw = s.raw;
  const WORDS = APP ? { it: 'app', device: 'phone', Tap: 'Tap', tap: 'tap', page: 'screen' } : { it: 'extension', device: 'computer', Tap: 'Click', tap: 'click', page: 'window' };
  const say = (text) => (text || '').replace(/\{(\w+)\}/g, (_, word) => WORDS[word]);
  const many = (n, one, more) => `${n} ${n === 1 ? one : more}`;
  const speedName = (speed) => (speed === Time.INSTANT ? 'Instant messages' : speed ? 'Every ' + Time.minutes(speed) : 'Off');
  const save = Shell.save;

  // ---- pieces ------------------------------------------------------------------------------------
  /** more: words (what else people may call it), untested, account, faded, pic (for the look with pictures), body (below the row in every look) */
  const item = (kind, title, short, text, more) => ({ kind, title, short: say(short), text: say(text), rests: rest(more?.key || title), ...more });
  /**
   * What JavaScript-free mode does to each setting, by its key, or by its title if it has none. STOPS: it does nothing then, so it is dimmed,
   * and a text says what happens instead. PARTLY: it goes on, with less. STAYS: as always. tests/loading.mjs says when a setting is on none
   * of these lists, and the text under the switch itself is jsFree() below.
   */
  const STOPS = {
    'What message alerts say': 'They only say that there is a message.', ...(APP || FIREFOX ? {} : { 'Native notifications': 'Checks by the clock take over, at least once an hour.', 'Signed up': '', 'Signing up...': '', 'Backup check': '' }), 'Auto reply': '',
    hide_flagged: '', show_notes: 'Your notes stay in the list below.', look_alikes: '', show_people: APP ? 'On a profile you find them in the menu of the line above the page.' : '', link_mentions: '', link_addresses: '',
    'Pictures for listings without a photo': '', new_sellers: '', review_check: '', hide_gone: '', hide_old: '', 'Listings with words you pick': '', top_only: '', hide_no_photo: '', report_cards: '', report_black: '', report_page: '', 'Time to undo': '', keep_photos: '', fit_photos: '',
    Trollbox: '', Position: '', Transparency: '', trollbox_full: '', hide_repeats: '', 'Messages with words you pick': '',
    forum_icon: '', forum_dots: '', forum_follow: 'Under Alerts you can still follow sections.', forum_link: '', forum_search: '', quiet_votes: '', post_links: '', bb_buttons: '', tall_box: '', keep_drafts: '',
    reconnect: '', quiet_socket: '', read_now: '', clear_button: '', partial_copy: '', access: '', chat_warnings: '', scam_report: '', show_replies: '',
    'Parts of the homepage': '', hide_new_listing: '', hide_stats: '', hide_banner: '', hide_categories: '', hide_buttons: '', hide_ad: '', hide_featured: '', hide_subtitles: '', hide_browse: '', heading_links: '', 'Full width': '', pull_refresh: 'Reload page is in the menu.', map_fix: '', instant_old: '', wall: '',
  };
  const PARTLY = {
    ...(APP && s.speeds.includes(Time.INSTANT) ? { 'How often to check': 'Instant messages become a check every 5 minutes.' } : {}), show_count: 'The number only changes with a check.',
    'Hidden people': 'They show up on the pages again. The list stays, and alerts about listings and the forum go by it.', chat_plain: 'Only what checks find is saved, not what a page shows.',
  };
  const STAYS = ['How often to check', 'Different speeds by the hour', 'Native notifications', 'Signed up', 'Signing up...', 'Backup check', 'check_after', 'Add hours', 'full_alerts', 'Remind me until I read it', 'Quiet hours', 'watchdog', 'Allow background use', 'Words you watch for', 'watch_prices', 'Sections of the forum', 'thread_alerts',
    'New listings', 'Forum', 'Wishlist prices', 'Check now', 'Send a test alert', 'When an alert does not come', 'Sounds and muting', 'Home screen widget', 'Follow someone', 'Your notes', 'Keep it for', 'Delete what is saved', 'Search the saved chat', 'Save the chat as a file', 'Search the forum', 'forum_daily', 'Save the forum as a file', 'Edit saved replies',
    'keep_pages', 'Save a backup', 'Restore a backup', 'Look of the settings', 'Transparency of the question marks', 'Keep every feature that touches my account off', 'js_free', 'simple_orders', 'Keep a log', 'Copy the log', 'Share the log', 'Save the log as a file', 'Empty the log',
    'Check for updates', 'New versions come by themselves', 'new_version', 'Check the code', 'Artwork and fonts', 'Add words', 'Add a reply', 'Hide someone', 'Write a note'];
  /** As settings.js takes it: whether it stops, and what to say. Nothing for one that stays, null for one nobody thought of. */
  const rest = (name) => (name in PARTLY ? { stops: false, text: PARTLY[name] } : name in STOPS ? { stops: true, text: STOPS[name] } : name.startsWith('tell_') ? { stops: true, text: '' } : STAYS.includes(name) ? undefined : null);
  /** A switch for one of the saved settings. */
  const flag = (key, title, short, text, more = {}) => item('switch', title, short, text, {
    key, on: s.picked(key), set: async (on) => { await save({ [key]: on }); await more.then?.(on); }, account: Shell.ACCOUNT.includes(key), ...more,
  });
  const toggle = (title, short, text, on, set, more) => item('switch', title, short, text, { on, set, ...more });
  /** One out of a few. options: [[value, name, picture]] */
  const pick = (title, short, text, options, now, set, more) => item('choice', title, short, text, { options, now, set, ...more });
  /** Something to press. */
  const open = (title, short, text, verb, run, more) => item('open', title, short, text, { verb, run, ...more });
  const page = (id) => () => { location.hash = id; };
  const every = (key, title, short, text, options, more) => pick(title, short, text, options.map((v) => [v, speedName(v)]), s.number(key), (v) => save({ [key]: v }), more);

  // ---- alerts ------------------------------------------------------------------------------------
  const push = raw.state_push, pushWorks = s.native && !!push?.who && !push.trouble, info = raw.state_info || {};
  const speeds = [Time.OFF, ...(APP && info.instant ? [Time.INSTANT] : []), ...Time.SPEEDS.slice(1)].map((v) => [v, speedName(v)]);
  const isFast = (speed) => APP && speed !== Time.OFF && speed < 15;
  /** Whether you have a speed that puts up the permanent notification already. Instant messages have a warning of their own. */
  const warned = s.speeds.some((v) => v !== Time.INSTANT && isFast(v));
  /** What a fast speed costs on a phone, before you turn it on. Slow ones need no question, and neither does going from one fast speed to another. */
  function explain(speed, apply) {
    if (!isFast(speed) || (warned && speed !== Time.INSTANT)) return apply();
    const permanent = 'It puts a permanent notification in your status bar, because Android only allows checks this often while one is there. ' +
      (s.on('by_schedule') ? 'It goes away in the slower hours. ' : '') + 'You can hide it with the option that appears below.';
    ui.ask(speedName(speed), speed === Time.INSTANT
      ? ['Keeps the site\'s messenger connected in the background, so every message alerts right away. Orders and the rest are checked every 5 minutes.', permanent,
        'It uses the most battery. You look online all the time, so the site will hold back its own message alerts. It needs your messenger to be set up in this app.', 'Only automated tests have tried this, never a real account.']
      : [permanent, `It uses more battery, and about ${Math.max(1, Math.floor((1440 / speed * 7 + 500) / 1000))} MB of data if it runs all day.`, 'At 15 minutes or slower there is no permanent notification.'],
    'Turn on', apply);
  }
  const setSpeed = (v) => explain(v, async () => { await save({ check_every: v === Time.INSTANT ? Time.FASTEST : v, instant: APP ? v === Time.INSTANT : null }); if (v) await host.allow(); });
  /** Says which hours no row covers, since nothing is checked then. */
  function hoursNote() {
    const gaps = (day) => Time.gaps(s.slots, day).map(([a, b]) => `${Time.clock(a)} to ${b === 1440 ? '24:00' : Time.clock(b)}`).join(', ');
    const week = gaps(3), weekend = gaps(0);
    const free = !week && !weekend ? '' : week === weekend ? `No row covers ${week}, so nothing is checked then. ` : `Nothing is checked in hours without a row${week && ', on weekdays ' + week}${weekend && ', on weekends ' + weekend}. `;
    return `Now: ${speedName(s.speedAt(Date.now())).toLowerCase()}. ${free}Where two rows overlap, the upper one counts. ` +
      (raw.auto_reply ? 'Auto reply only works during hours with Instant messages. ' : '') + 'What came in while it was off alerts you when the next hours begin.';
  }
  const slotName = (slot) => (slot.from === slot.to ? 'All day' : `${Time.clock(slot.from)} to ${Time.clock(slot.to)}`) + ', ' + Time.DAYS[slot.days].toLowerCase();
  const saveSlots = (all) => save({ schedule: JSON.stringify(all) });
  const slotRows = () => [
    ...s.slots.map((slot, i) => open(slotName(slot), speedName(slot.speed), '', 'Change', () => ui.slot(slot, speeds, (changed) => explain(changed.speed === slot.speed ? 60 : changed.speed, () => saveSlots(s.slots.map((x, k) => (k === i ? changed : x)))),
      () => saveSlots(s.slots.filter((_, k) => k !== i))), { value: speedName(slot.speed), unlisted: true })),
    open('Add hours', 'Another part of the day', '', 'Add', () => ui.slot({ from: 9 * 60, to: 17 * 60, days: 'EVERY', speed: 15 }, speeds, (added) => explain(added.speed, () => saveSlots([...s.slots, added]))), { unlisted: true }),
  ];

  /** XmrBazaar's own notifications: the switch, how it goes, and what to do when it does not. */
  function native() {
    const words = 'push real time instant fast';
    if (FIREFOX) return [toggle('Native notifications', 'Not possible in Firefox', 'Not possible in Firefox. These are XmrBazaar\'s own notifications, and Firefox lets no extension receive them. The checks above do the same job, only a little later. In Brave and Chrome they work.', false, () => {}, { faded: true, locked: true, words })];
    const main = toggle('Native notifications', APP ? 'Not working on phones yet' : 'The site\'s own, within seconds',
      'XmrBazaar\'s own notifications. A mistake in the site\'s code keeps them from starting, and this {it} gets around that. ' + (APP
        ? 'In the browser extension that works: in Brave they arrive within seconds. On the phone it does not work yet. Only the site\'s test notification arrives, never one about a real message. We are looking into it, but the site\'s code is closed, so it is like testing a black box. For now, leave this off and use the checks above. Google Play services carries them: Google sees that XmrBazaar sent something to this phone and when, but not what it says.'
        : 'In Brave they arrive within seconds, also for real messages, and the extension looks up who wrote and what. In the Android app only the test notification arrives so far. We are looking into it, but the site\'s code is closed, so it is like testing a black box. Keep the backup check on. Your browser\'s push service carries them, which belongs to Google: it sees that XmrBazaar sent something and when, but not what it says.'),
      raw.native_push === true, (on) => host.native(on), { account: true, experimental: true, words });
    if (!s.native) return [main];
    const told = { came: 0, pushed: 0, missed: 0, ...raw.state_pushes }, backup = s.number('backup_every'), again = ' Until then the normal checks go on.';
    const day = new Date(push?.since || Date.now()).toLocaleDateString([], { dateStyle: 'medium' });
    const score = `Since ${day}: ${told.came || 'nothing'} arrived from XmrBazaar${told.came ? ', tests included' : ''}. ${told.pushed} ${told.pushed === 1 ? 'alert' : 'alerts'} came this way${backup || told.missed ? `, and the backup check found ${told.missed || 'none'} that did not` : ''}.` +
      (!told.pushed && told.missed >= 3 ? ' So for now you hear about news sooner with this turned off.' : '');
    const retry = (title, text, more = []) => open(title, text + again, '', 'Try again', () => host.push('renew'), { extra: more, wide: true, unlisted: true });
    const state = info.signingUp || !push ? open('Signing up...', 'This takes about 20 seconds.', '', '', null, { unlisted: true })
      : !push.trouble ? open('Signed up', score, '', 'Test', () => host.push('test'), { wide: true, unlisted: true })
      : push.trouble === 'login' ? retry('You are logged out', say('Log in to XmrBazaar in this {it} first.').replace('extension', 'browser'))
      : push.trouble === 'off' ? retry('Push is off in your XmrBazaar account', 'On the site, open your settings, turn on push notifications and save. Then come back here.')
      : push.trouble === 'phone' ? retry('This phone gets no address for them', `They need Google Play services, which said: ${push.detail}.`)
      : push.trouble === 'browser' ? ('brave' in navigator ? retry('Brave does not allow it yet', 'Open Brave\'s privacy settings, turn on "Use Google services for push messaging" and restart Brave.', [['Open them', () => host.open('brave://settings/privacy')]]) : retry('The browser does not allow it', push.detail || ''))
      : push.trouble === 'refused' ? retry('XmrBazaar did not take the sign-up', `Its push server said error ${push.detail || 0}. It is asked again at the next check.`)
      : retry('XmrBazaar did not answer', 'It is asked again at the next check.');
    return [main, state,
      pick('Backup check', speedName(backup), backup ? 'Looks at your account anyway, in case a notification gets lost. A check can make you look online, and then the site sends nothing about messages for 5 minutes, so more often is not better here.'
        : 'Off. If XmrBazaar sends nothing, you hear nothing about messages and orders. The {it} only opens a page every 3 hours to renew the sign-up.',
      [0, 15, 30, 60, 180].map((v) => [v, speedName(v)]), backup, (v) => (v || !backup ? save({ backup_every: v })
        : ui.ask('Turn off the backup check?', ['Then only XmrBazaar\'s own notifications can tell you about messages and orders. If it sends none, you find out when you open the site.'], 'Turn off', () => save({ backup_every: 0 })))),
      flag('check_after', 'Check after you close the site', 'Once, 6 minutes later', 'XmrBazaar sends nothing about new messages while you use it and for 5 minutes after. So the {it} looks once by itself, about 6 minutes after you leave. If it finds something, it looks again 6 minutes later.', { untested: true }),
    ];
  }

  function alerts() {
    const hours = s.on('by_schedule'), quiet = s.quiet, detail = s.number('message_detail'), remind = raw.remind_every || 0, fast = !s.accountOff && s.speeds.some(isFast) && (!pushWorks || s.speeds.includes(Time.INSTANT));
    const speedText = !s.allDay ? `Off. You only see news when you open the ${APP ? 'app' : 'site'}.` : !APP ? 'Orders, messages and the rest.'
      : s.allDay === Time.INSTANT ? 'Instant messages, the rest every 5 minutes. Permanent notification, uses the most battery.'
      : isFast(s.allDay) ? 'Permanent notification and more battery.' : 'Light on battery. Android may run a check a little late.';
    const daily = s.accountOff && s.allDay ? 'Only the public pages with what you follow and watch, every 15 minutes at most. ' : '';
    return [
      { note: s.accountOff ? 'Features that touch your account are off, so there are no alerts about messages, orders and replies. Checks only look for what you follow and watch, on public pages.' : APP ? '' : 'Your browser tells you about new messages, orders, forum replies and more, also when no XmrBazaar page is open. It has to be running, and you have to be logged in to the site in it.', warn: s.accountOff },
      { items: [
        !hours && pick('How often to check', pushWorks ? 'Replaced by native notifications' : speedName(s.allDay) + (APP && s.allDay ? (isFast(s.allDay) ? ', more battery' : ', light on battery') : ''),
          (pushWorks && s.allDay !== Time.INSTANT ? 'Replaced by native notifications. ' + (s.allDay ? 'Takes over again if they stop working. ' : 'Off, so nothing takes over if they stop working. ') : '') + daily + speedText, speeds, s.allDay, setSpeed,
          { faded: pushWorks && s.allDay !== Time.INSTANT, pic: () => ui.steps(speeds, s.allDay, setSpeed), words: 'speed interval how fast notifications minutes battery turn on off' }),
        toggle('Different speeds by the hour', hours ? 'Now: ' + speedName(s.speedAt(Date.now())).toLowerCase() : 'Pick the hours yourself', hours ? hoursNote() : 'Lets you check often at work, less in the evening and not at all at night. Off is the same speed all day.', hours,
          async (on) => { const list = on && !s.slots.length ? Time.EXAMPLE : s.slots; const go = async () => { await save({ by_schedule: on, ...(on && !s.slots.length ? { schedule: JSON.stringify(Time.EXAMPLE) } : {}) }); if (on) await host.allow(); }; const fast = list.map((x) => x.speed).filter(isFast); return on ? explain(fast.find((v) => v === Time.INSTANT) ?? fast[0] ?? 60, go) : go(); },
          { pic: () => ui.day(s.slots.length ? s.slots : Time.EXAMPLE, hours), words: 'schedule night work times when to check' }),
        ...(hours ? slotRows() : []),
      ] },
      { items: [...native(),
        fast && open(info.serviceShown ? 'Hide the permanent notification' : 'Show the permanent notification', 'In Android\'s settings', info.serviceShown ? 'It is there while the app checks more often than every 15 minutes. Turn off the switch on the next screen, and the checks keep running.' : 'It is hidden, and the checks keep running.', 'Open', () => host.act('service')),
      ] },
      s.alertsOn && { title: 'What alerts say', items: [
        pick('What message alerts say', ['Only that something is new', 'Who wrote', 'Who wrote and what'][detail],
          detail === 2 && info.textMarksRead ? 'Who wrote. The site counts a message as read when its text is fetched, so the text stays out.'
            : ['You only hear that someone wrote.', 'Their name, not the text.', APP ? 'Who wrote and what. The app opens the site\'s messenger for a few seconds when something is new, and the text gets decrypted on this phone. Your chats stay unread.' : 'The name and up to five of the newest messages, decrypted in this browser. Anyone who can see your screen can read them.'][detail] +
              (detail ? (APP ? ' Needs your messenger to be set up in this app.' : ' To find out who wrote, the site\'s own messenger opens for a few seconds where you can\'t see it. No chat is opened, so nothing gets marked as read. It needs the messenger to be set up in this browser with your recovery code.') : ''),
          [[2, 'Who wrote and what'], [1, 'Only who wrote'], [0, 'Only that something is new']], detail, (v) => save({ message_detail: v }), { account: true, pic: () => ui.samples(detail, (v) => save({ message_detail: v })), words: 'text preview privacy sender' }),
        flag('full_alerts', 'Full details', 'For orders, reviews and forum posts', (s.on('simple_orders') ? 'Order alerts with the person, item, price and status. The payment and order note stay out while Simple order alerts is on under Dev.' : info.orderMarksRead ? 'Order alerts with the person, item, price and status. The site counts an order as read when its page is opened, so the payment and order note stay out.' : 'Who ordered what, the price, the status, the payment and the order note.') +
          ' The stars and text of a review, or what someone answered on the forum. Off, you get the one sentence the site shows behind the bell.', { untested: true, words: 'order review price' }),
        !APP && flag('show_count', 'Unread count on the coin', 'On the icon of your browser', 'The number on the icon at the top right of your browser: unread messages and notifications, as of the last check or the last XmrBazaar page you opened. People whose messages you hide don\'t count. A click on the icon opens XmrBazaar and looks again. To take the number away until something new comes, right click the icon and pick Clear the number. That marks nothing as read.' + (FIREFOX ? ' No icon there? Click the puzzle piece, then the gear next to XmrBazaar Shell++, then Pin to Toolbar.' : ''), { words: 'badge number icon toolbar' }),
      ], note: APP ? 'Anyone who sees your phone can read them, also while it is locked. To change that, look for sensitive notifications on the lock screen in Android\'s settings.' : '' },
      s.alertsOn && { title: 'When alerts come', items: [
        pick('Remind me until I read it', speedName(remind), 'Repeats the alert for messages and orders you have not read yet.', [0, 5, 10, 15, 30, 60, 120].map((v) => [v, speedName(v)]), remind, (v) => save({ remind_every: v }), { account: true, untested: true, words: 'repeat again reminder' }),
        toggle('Quiet hours', quiet ? `${Time.clock(quiet.from)} to ${Time.clock(quiet.to)}` : 'Off', FIREFOX ? 'Firefox can\'t show an alert without a sound. So in these hours alerts wait, and come when the hours are over, if it is still unread then.' : 'Alerts still arrive in these hours, without a sound. To not check at all then, use different speeds by the hour.', !!quiet,
          (on) => save(on ? { quiet_from: 23 * 60, quiet_to: 8 * 60 } : { quiet_from: null, quiet_to: null }), { untested: true, words: 'night silent mute sound do not disturb', body: quiet && (() => ui.times(quiet)) }),
        APP && flag('watchdog', 'Tell me when alerts stop', 'If your phone blocks the checks', 'Some phones quietly stop apps in the background. If no check ran for several hours although one should have, you get an alert about that, with a button that fixes it.', { words: 'killed blocked' }),
        APP && !info.exempt && open('Allow background use', 'So your phone does not pause the checks', 'Stops Android from pausing the checks to save battery. Tap, then choose Allow. On Android 11 and older instant messages need this: without it they can come up to 9 minutes late while the phone sleeps.', 'Allow', () => host.act('battery'), { words: 'battery optimization' }),
      ] },
      !s.alertsOn && { note: 'Alerts are off, so what follows here does not run. Pick how often to check first.', warn: true },
      ...watching(),
      { title: 'Try it', items: [
        s.alertsOn && open('Check now', raw.state_line || 'No check yet', '', 'Check', () => host.check(), { wide: true }),
        open('Send a test alert', 'See whether alerts reach you', APP ? 'Shows whether alerts reach you, without waiting for a real one. Its button reminds you again in an hour, like on every alert.'
          : `Nothing to see? Open Windows Settings > System > Notifications and allow them for ${FIREFOX ? 'Firefox' : 'Brave'}. Focus assist can hold them back too.`, 'Send', () => host.test()),
        open('When an alert does not come', 'Keep a log under Dev', 'The log shows why. It is under Dev, and you can send it to someone who can help.', 'Open Dev', page('dev'), { words: 'missing late problem' }),
      ] },
      APP && { title: 'On your phone', items: [
        open('Sounds and muting', 'In Android\'s own settings', 'Opens Android\'s own settings, where messages, orders, forum, listings and people you follow each have a switch.', 'Open', () => host.act('sounds'), { words: 'ringtone vibration channel' }),
        open('Home screen widget', 'Unread messages and orders', 'A small box for your home screen with unread messages and orders as of the last check. Uses no extra data.', 'Add', () => host.act('widget'), { account: true }),
      ] },
      { note: s.alertsOn && !s.accountOff ? 'Each check may make you look online on the site, and the site can hold back its own email and push alerts while you look online.' + (APP ? '' : ' If the Android app checks too, both tell you. Turn one of them off if that is too much.') : '' },
    ];
  }

  // ---- what alerts can watch for besides your account -------------------------------------------------
  const RHYTHMS = [15, 30, 60, 180, 360, 720, 1440];
  function watching() {
    const words = (where) => s.searchesFor(where).length > 0, listings = words('listings') || s.followedFor('listings').length, forum = s.sections.length || s.followedFor('forum').length || words('forum'), trollbox = words('trollbox') || s.followedFor('trollbox').length;
    const known = raw.state_sections || Shell.SECTIONS, followed = known.filter(([id]) => s.followsSection(id)), all = s.sections.includes('*') && followed.length === known.length;
    const sections = [['*', 'Whole forum', all], ...known.map(([id, name]) => [id, name, s.followsSection(id)])];
    const each = ([id, name, on]) => toggle(name, '', '', on, (v) => Shell.setSection(id, v), { unlisted: id !== '*' });
    return [
      { title: 'Things you watch', items: [
        open('Words you watch for', s.searches.join(', ') || 'In listings, the forum or the trollbox', 'You get an alert when a new listing, a forum post or a message in the trollbox has them, like thinkpad. Put your own nick there to hear when people mention you.', 'Change', page('words'), { untested: true, words: 'search listings keyword mention nick name trollbox forum' }),
        flag('watch_prices', 'Price drops on my wishlist', 'When something gets cheaper', 'Alerts you when something on your XmrBazaar wishlist gets cheaper.', { untested: true, words: 'cheaper sale' }),
      ] },
      { title: 'New forum threads', items: [
        { ...item('set', 'Sections of the forum', all ? 'The whole forum' : followed.length ? 'In ' + many(followed.length, 'section', 'sections') : 'Pick the sections',
          'The forum icon turns red when someone starts a new thread in a section you pick, and an alert tells you. Replies don\'t count: for those, the site has its own Subscribe button in each topic. Works without a login. The same buttons are on the forum itself.', { untested: true, words: 'subscribe topics posts' }),
        items: sections.map(each), pic: () => ui.chips(sections, Shell.setSection) },
        flag('thread_alerts', 'Alerts for new threads too', 'Off only shows the red dots', 'An alert with the section, the title, who wrote it and the first lines. Off, a new thread only makes the forum icon red.', { untested: true, faded: !s.sections.length }),
      ] },
      (listings || forum || trollbox || s.on('watch_prices')) && { title: 'How often to look', items: [
        listings && every('listings_every', 'New listings', speedName(s.number('listings_every')), 'By people you follow, or with words you watch for. The site\'s list goes back about three days, so once a day misses nothing.', RHYTHMS),
        forum && every('forum_every', 'Forum', speedName(s.number('forum_every')), 'Posts by people you follow or with words you watch for, and new threads. Whenever you open the forum yourself, it looks right away.', RHYTHMS),
        trollbox && every('chat_every', 'Trollbox', speedName(s.number('chat_every')), 'For words you watch for and people you follow. It reads what was said since the last look, so nothing is missed in between. With a page of the site open you hear of it at once.', RHYTHMS),
        s.on('watch_prices') && every('prices_every', 'Wishlist prices', speedName(s.number('prices_every')), '', RHYTHMS.slice(2)),
      ], note: 'This is part of the normal checks, so it is never more often than your alert speed.' },
    ];
  }

  /** A page of its own, a row for each line. */
  const wordList = () => [
    { note: 'Put your own nick here to hear when people mention you. With @ in front, only messages that have the @ count.' },
    { items: [...s.searches.map((line) => open(line, Shell.whereText(s.whereOf(line)), '', 'Change', () => ui.watchWords(line, s.whereOf(line)), { unlisted: true })),
      open('Add words', s.searches.length ? '' : 'For example: thinkpad, or gift card -amazon', '', 'Add', () => ui.watchWords('', ['listings']), { unlisted: true })],
    note: 'All words of a line must appear, and a word with - in front must not. You hear nothing about your own messages and posts, or from people you hide. When the bell of the site reports a post already, there is no second alert.' },
    !s.alertsOn && s.searches.length > 0 && { note: 'Alerts are off, so you hear nothing about these. Turn them on under Alerts.', warn: true },
  ];

  // ---- people --------------------------------------------------------------------------------------
  const notes = Object.values(s.notes).sort((a, b) => a.name.localeCompare(b.name));
  const people = () => [
    { title: 'People you follow', items: [
      ...s.followed.map((name) => open(name, Shell.followsText(s.followsFor(name)), '', 'Change', () => ui.follow(name), { unlisted: true })),
      open('Follow someone', 'Type a username, then pick what', 'You get an alert when they post a new listing, write on the forum or write in the trollbox, whichever you pick. There is a Follow button on every profile too.', 'Follow', () => ui.person('Follow', (name) => ui.follow(name)), { words: 'seller user favorite' }),
    ] },
    !s.alertsOn && s.followed.length > 0 && { note: 'Alerts are off, so you hear nothing from them. Turn them on under Alerts.', warn: true },
    { title: 'Hide', items: [
      open('Hidden people', s.hidden.length ? many(s.hidden.length, 'person', 'people') : 'Nobody', 'They disappear from this {it}, everywhere or only in the places you pick. They are not told, and they can still see and message you.', 'Open', page('hidden'), { words: 'block mute ignore ban unhide' }),
      flag('hide_flagged', 'Hide comments from flagged people', 'By people the site warns about', 'On listings: comments by people the site itself marks with a warning badge.', { words: 'scam badge' }),
    ] },
    { title: 'Private notes', items: [
      flag('show_notes', 'Private notes on people', 'A small icon next to the name', 'A memo about someone that only you can read, like "paid late". A small icon next to their name reminds you: a check for good, an exclamation mark for careful, a cross for avoid, a robot for AI accounts. {Tap} the icon to read the note.', { words: 'memo label' }),
      open('Your notes', notes.length ? many(notes.length, 'note', 'notes') : 'None yet', 'Everything you wrote about people, to read, change or delete.', 'Open', page('notes'), { words: 'delete all notes clear' }),
    ] },
    { title: 'Look-alike names', items: [
      flag('look_alikes', 'Warn about look-alike names', '"Not JAnon" behind a fake', 'A red mark behind a name that is almost the same as one you can trust, like with an l in place of an I, and the real name in it. It compares with the admins, mediators and Top Sellers of the site, and with people you follow, noted or traded with. The list starts with the Top Sellers of January 1, 2027, and learns from the badges on pages you open. It stays ' + (APP ? 'on this phone' : 'in this browser') + '. No mark is not a promise that someone is real, and a badge means the admins checked someone, not a guarantee.', { untested: true, words: 'fake impersonate scam copy similar' }),
    ] },
    { title: 'On the pages', items: [
      flag('show_people', 'Follow, hide and note on profiles', 'Three buttons', 'Puts these buttons and your private note right on people\'s profiles and beside the seller of a listing. In a chat they are behind the ⋯ next to the name. ' + (APP ? 'Off: they are in the coin menu and when you hold a username.' : 'They are always there when you right click a username.'), { words: 'buttons' }),
      flag('link_mentions', 'Link @names', 'They open the profile', 'Turns @names into links to their profile, in forum posts, comments, reviews, listings, chats and the trollbox. Your own name is highlighted.', { words: 'mention trollbox' }),
      flag('link_addresses', 'Link web addresses', 'In the trollbox and in private messages', 'Turns web addresses that people write there into links, with or without https in front, like xmrbazaar.com. The text stays as it was written, so you see where a link leads, and nothing loads before you {tap}. Anybody can write there, so be careful with sites you don\'t know, and never enter your login or recovery code on one.', { untested: true, words: 'url hyperlink clickable website http trollbox messages chat' }),
    ] },
  ];
  /** A page of its own, grouped by what is hidden, so each place stands there once. */
  function hidden() {
    const groups = new Map();
    [...s.hidden].sort((a, b) => a.localeCompare(b)).forEach((name) => {
      const what = Shell.hidingSummary(s.placesHidden(name));
      groups.set(what, [...(groups.get(what) || []), name]);
    });
    const order = [...groups].sort(([a, x], [b, y]) => (b === 'Everything') - (a === 'Everything') || y.length - x.length);
    return [
      { note: say('People you hide disappear from this {it}, everywhere or only in the places you pick. They are not told, and they can still see and message you. Someone may only bother you in the trollbox and still sell useful things.') },
      { node: () => ui.addPerson('Hide', (name) => ui.hide(name)) },
      s.hidden.length > 1 && { node: () => el('p.end', {}, el('button', { type: 'button', onclick: () => ui.ask(`Show all ${s.hidden.length} people again?`, ['You see everything they write and sell again, and this list is empty afterwards. There is no undo, so you would have to hide each of them again.'], 'Show everyone', Shell.unhideAll) }, 'Show everyone again')) },
      ...order.map(([what, names]) => ({ title: `${what} · ${names.length}`, node: () => ui.names(names, (name) => ui.hide(name), (name) => Shell.setHidden(name, [])) })),
    ];
  }
  const noteList = () => [
    { note: say('Only you can read these. {Tap} one to change or delete it.') },
    notes.length > 0 && { node: () => el('p.end', {}, el('button', { type: 'button', onclick: () => ui.ask(`Delete all ${many(notes.length, 'note', 'notes')}?`,
      ['The labels go with them: Good, Careful, Avoid and AI account. This cannot be undone. Hidden and followed people stay as they are.'], 'Delete all', Shell.deleteNotes, [['Save a backup first', () => host.backup()]]) }, 'Delete all notes')) },
    { items: notes.map((n) => open(n.name + Shell.kindText(n), n.text, '', 'Change', () => ui.note(n), { unlisted: true, wide: true })), empty: say('No notes yet. Write one on someone\'s profile, or behind their name.') },
  ];

  // ---- listings ----------------------------------------------------------------------------------------
  const PHOTOS = [['mini_dark', 'Minimalist, dark'], ['mini_light', 'Minimalist, light'], ['dark', 'Our set, dark'], ['light', 'Our set, light'], ['cameras', 'AilliA\'s images only'], ['cameras_dark', 'AilliA\'s images only, dark'],
    ['black', 'Pitch black'], ['static', 'TV static'], ['site', 'The site\'s gray picture']];
  const listings = () => [
    { items: [
      pick('Pictures for listings without a photo', s.on('hide_no_photo') ? 'Nothing to show, those listings are hidden' : 'In place of the gray picture', 'A drawing for each kind of listing, another one every time a page loads. It has its own setting, so it does not change with your theme. An offer you open stays as it is. The cameras are artwork by AilliA, whose placeholder images inspired all of this. The other drawings are our own.',
        PHOTOS, s.noPhoto, (v) => save({ no_photo: v }), { faded: s.on('hide_no_photo'), previews: ui.photos, pic: (choose) => ui.photoBox(s.noPhoto, PHOTOS, choose), body: () => ui.photoStrip(s.noPhoto), words: 'placeholder image camera minimalist black static' }),
    ] },
    { title: 'Know the seller', items: [
      flag('new_sellers', 'Mark new sellers', 'A green sprout behind the name', 'In lists and search: a small sprout behind sellers who joined this month or last. The site only says the month. {Tap} it to see which. Looks up each seller once while you scroll' + (APP ? ', which uses a little data.' : '.') + ' Top Sellers and mediators are skipped.', { untested: true, words: 'sprout account age joined fresh' }),
      flag('review_check', 'Count the reviews', 'A button on profiles', 'A button on a profile that reads the newest 200 public reviews and counts them: how many came on one day, how many are from accounts that had just joined or have a warning badge, and the average without those flagged. Only numbers, what they mean is up to you.', { untested: true, words: 'fake rating stars average' }),
    ] },
    { title: 'Hide listings', items: [
      flag('hide_gone', 'Dead listings', 'Sellers gone for 30 days', 'In lists and search: listings of sellers who have not been online for 30 days. Looks up each seller once while you scroll' + (APP ? ', which uses a little data.' : '.'), { words: 'stale ghost offline seller' }),
      flag('hide_old', 'Old listings', 'Posted over 30 days ago', 'In lists and search, by the date they were posted. Reads those dates once' + (APP ? ', under 1 MB.' : '.') + ' Boosted listings stay.', { words: 'stale age date' }),
      open('Listings with words you pick', s.lines('listing_words').join(', ') || 'None yet', 'In lists and search: listings with words in their title that you don\'t want to read. A line above the list shows them again. Your own listings stay.', 'Change',
        () => ui.lines('Hide listings by words', 'listing_words', 'One per line. All words of a line must be in the title, and a word with - in front must not.', 'gift card\nphone case -leather'), { words: 'filter keyword block' }),
      flag('top_only', 'Show only Top Sellers', 'The ones with the yellow badge', 'In lists and search: hides everyone without that badge. A line above the list shows them again. Your own listings stay. The admins check someone before they give it out, but it is no guarantee.', { untested: true, words: 'verified badge vetted trusted' }),
      flag('hide_no_photo', 'Listings without a photo', 'Jobs and services too', 'If they can\'t be bothered to add a photo, why should you be bothered to look? This hides jobs, services and wanted ads without one too. Your own listings stay.', { words: 'no image picture' }),
    ] },
    { title: 'Report', items: [
      flag('report_cards', 'Report flag on cards', 'Under the lock', 'A small flag on every listing in a list. One {tap} reports it to the site as inappropriate content, in your name, and the card goes away. You need to be logged in.', { untested: true, words: 'flag inappropriate' }),
      flag('report_black', 'Keep the flag black', 'In every theme', 'The flag on cards is black in every theme, with a thin light edge where the cards are dark. It still turns red when you point at it or press it. Off, it is gray on the darkest cards.', { faded: !s.on('report_cards'), words: 'color report flag' }),
      flag('report_page', 'Report button on a listing', 'Near the top of its page', 'The same as a button on the page of a listing. The site\'s own link at the bottom stays, for other reasons or a note.', { untested: true, words: 'flag inappropriate' }),
      pick('Time to undo', `${s.reportWait} seconds`, 'How long you can take a report back before it is sent.', [[3, '3 seconds'], [5, '5 seconds'], [10, '10 seconds']], s.reportWait, (v) => save({ report_wait: v }), { faded: !s.on('report_cards') && !s.on('report_page'), words: 'report countdown' }),
    ] },
    { title: 'Selling', items: [
      flag('keep_photos', 'Keep listing photos', 'If the site refuses your listing', 'When you create a listing: tells you what is missing before you publish, and puts your photos back if the site refuses the listing.', { untested: true }),
      flag('fit_photos', 'Make photos fit', 'WEBP, AVIF or over 2 MB', 'The site only takes JPEG and PNG up to 2 MB. Any other photo you pick for a listing becomes a JPEG that fits, right ' + (APP ? 'on this phone' : 'in this browser') + '. That also takes out where and when it was taken. Photos that fit already stay as they are.', { untested: true, words: 'convert shrink jpeg upload size' }),
    ] },
  ];

  // ---- trollbox ----------------------------------------------------------------------------------------
  function trollbox() {
    const plain = s.on('chat_plain'), place = pick('Position', { left: 'Left', middle: 'Middle', right: 'Right' }[s.trollboxPlace], 'Which side of the page it sits on. The site has it on the right.', [['left', 'Left'], ['middle', 'Middle'], ['right', 'Right']], s.trollboxPlace, (v) => save({ trollbox_place: v }), { words: 'trollbox move' });
    const clear = item('slider', 'Transparency', s.trollboxClear + ' %', '0 is solid, like on the site. 100 has no background at all. It stays that way while you press the box or write in it, and the text stays readable. Over the whole {page} it is solid.', { now: s.trollboxClear, set: (v) => save({ trollbox_clear: v }), words: 'trollbox see through opacity' });
    return [
      { items: [
        { ...item('set', 'Trollbox', 'Where it sits and how see-through it is', 'The text stays readable, and the box stays as see-through while you press it or write in it.', { words: 'chat position left middle transparent' }), items: [place, clear], pic: () => ui.trollbox(place, clear) },
        flag('trollbox_full', 'Open the trollbox fullscreen', APP ? 'Back makes it small again' : 'Esc makes it small again', `As soon as you open it. Off opens it small, and the arrows in its top bar make it fill the {page}. ${APP ? 'Back' : 'Esc'} makes it small again.`),
      ] },
      { title: 'Hide messages', items: [
        flag('hide_repeats', 'Repeated messages', 'The same person, the same text', 'When someone posts the same text again, only the first one shows. Capital letters, spaces, punctuation and emoji make no difference. Very short messages like gm or thanks never count, and neither do your own.', { words: 'spam duplicate ads' }),
        open('Messages with words you pick', s.lines('trollbox_words').join(', ') || 'None yet', 'Messages with words you don\'t want to read.', 'Change',
          () => ui.lines('Hide messages by words', 'trollbox_words', 'One per line. All words of a line must appear as whole words, and a word with - in front must not.', 'casino\ngift card -amazon'), { words: 'filter keyword block mute' }),
      ], note: 'A line above the messages says how many are hidden, and one press shows them.' },
      { title: 'Saved chat', items: [
        pick('What is saved', plain ? 'The messages themselves' : 'Only fingerprints', plain ? 'Who wrote what and when, as plain text, so you can search it and save it as a file.' : 'A fingerprint is a number that stands for who wrote what. It finds repeats, and nobody can read the text out of it. To search the chat or save it as a file, the messages themselves are needed.',
          [[false, 'Only fingerprints'], [true, 'The messages themselves']], plain, (on) => (on ? save({ chat_plain: true }) : ui.ask('Delete the saved messages?', ['From now on only fingerprints are saved. The messages that are saved already get deleted, and this cannot be undone.'], 'Delete them', async () => { await save({ chat_plain: null }); await host.chat('clear'); })), { key: 'chat_plain', words: 'store history privacy text' }),
        item('slider', 'Keep it for', Shell.chatTime(s.chatDays), 'So long a text counts as a repeat, from the first time it showed to you. After that it shows once more. Saved messages are deleted after the same time.',
          { now: Shell.CHAT_DAYS.indexOf(s.chatDays), steps: Shell.CHAT_DAYS.map(Shell.chatTime), set: (v) => save({ chat_keep: Shell.CHAT_DAYS[v] }), words: 'retention days week month forever history' }),
        plain && open('Search the saved chat', 'By word or name', 'Finds words and names in the messages that are saved here.', 'Open', page('chat'), { words: 'find history' }),
        plain && open('Save the chat as a file', 'Everything that is saved', 'A text file with a line for each message: when, who and what.', 'Save', () => host.chat('export'), { words: 'export download' }),
        open('Delete what is saved', 'Messages and fingerprints', 'Every text counts as new again.', 'Delete', () => ui.ask('Delete what is saved of the trollbox?', ['The saved messages and fingerprints. This cannot be undone. In the trollbox itself nothing changes.'], 'Delete', async () => { await host.chat('clear', 'all'); ui.toast('Deleted'); }), { words: 'clear cache reset' }),
      ], note: `All of it stays on this ${WORDS.device}. ${plain ? 'Saved is what the trollbox showed on pages you opened' + (s.searchesFor('trollbox').length || s.followedFor('trollbox').length ? ', and what the checks found in between.' : '. To fill the gaps in between, watch for a word in the trollbox under Alerts.') : ''}` },
    ];
  }

  const chatSearch = () => [{ node: () => ui.chat() }];

  // ---- forum -------------------------------------------------------------------------------------------
  const forum = () => [
    { items: [
      flag('forum_icon', 'Forum icon', 'At the top, right of the bell', 'Opens the forum from every page. It turns red for new threads in sections you follow and for posts by people you follow. The bell stays as it is.', { words: 'link button shortcut' }),
      flag('forum_dots', 'Red dots for the forum', 'At what is new for you', 'The icon turns red, and a red dot stands at the topics it is about. Opening the topic takes it away. Off, the icon is only a link.', { faded: !s.on('forum_icon'), words: 'unread new badge' }),
      flag('forum_follow', 'Follow buttons on the forum', 'Next to each section', 'Follow a section, or the whole forum, for new threads. The same list is under Alerts.', { words: 'subscribe' }),
      flag('forum_link', 'Forum link next to Map', 'Under the search box', 'In the row with Browse categories, List view and Map on the homepage.'),
    ] },
    { title: 'Search', items: [
      open('Search the forum', 'Every topic and post', APP ? 'Finds words in every topic and post. It downloads the forum once, about 8 MB, and asks before it starts.' : 'Every topic and post, copied to this computer once. What you search for never leaves the browser.', 'Open', () => host.forum()),
      flag('forum_search', 'Forum search button', 'On forum pages', 'At the top of forum pages. The search is also in the coin menu.'),
      flag('forum_daily', 'Update the forum search daily', APP ? 'On wifi' : 'While the browser runs', `Gets new posts once a day ${APP ? 'on wifi' : 'while the browser runs'}, so the search is ready when you open it. Off gets them when you open the search.`),
      open('Save the forum as a file', 'The copy that the search made', 'A text file with every topic and post that the forum search copied to this {device}. Open the search once before, so there is something to save.', 'Save', () => host.saveForum(), { words: 'export download archive' }),
    ] },
    { title: 'Reading', items: [
      flag('quiet_votes', 'Vote and subscribe in place', 'The page does not load again', 'The page stays where it is, and only the numbers change. Votes on listings too. Off loads the whole page again after each press, like the website.', { untested: true, words: 'upvote refresh reload' }),
      flag('post_links', 'Links on post numbers', APP ? 'Tap to open, hold to copy' : 'Click to open, hold to copy', `{Tap} the #123 in the corner of a forum post to open that post's own address. ${APP ? 'Hold it' : 'Hold the mouse button on it'} to copy the link.`),
    ] },
    { title: 'Writing', items: [
      flag('bb_buttons', 'BBCode buttons', 'Bold, underline, link, picture', 'A row above the box you write in, with a preview of your post. The site shows BBCode for people who donated 0.05 XMR or more. For everyone else it stays plain text.', { words: 'format bold link image editor toolbar' }),
      flag('tall_box', 'Bigger writing box', 'Grows with your text', 'The box you write in opens tall and grows with your text, for new forum posts, replies, edits and listings. Comments grow too. Off keeps the site\'s small box.'),
      flag('keep_drafts', 'Keep drafts', 'For two weeks', `Half written forum posts and listings come back when you open the same form again, even after closing the ${APP ? 'app' : 'browser'}. They stay on this {device} for two weeks at most.`, { untested: true, words: 'save lost text' }),
    ] },
  ];

  // ---- homepage and browsing ---------------------------------------------------------------------------
  /** The parts of the homepage, in the order they show on it. */
  const HOME = () => [
    flag('hide_new_listing', 'New Listing button at the top', 'On every page', 'The button beside the bell, on every page. ' + (APP ? 'Only wide screens have it. The plus at the bottom stays.' : 'While it is hidden, the coin menu has New listing.'), { part: 'new' }),
    flag('hide_stats', 'Strip with users and orders', 'At the very top', 'The colored line at the very top with the number of users, listings and orders.', { part: 'stats' }),
    flag('hide_banner', 'Banner', 'Artwork and sponsor', 'The artwork and sponsor at the top.', { part: 'banner' }),
    flag('hide_categories', 'Shop with Monero and the category icons', '', 'The heading "Shop with Monero" and the rows of icons under it.', { part: 'icons' }),
    flag('hide_buttons', 'Buy & Sell, Map and Forum buttons', '', 'The row of buttons under the icons. All three are in the menu of the site as well.', { part: 'buttons' }),
    flag('hide_ad', 'Ad line under the buttons', '', 'The one line of text there, whoever advertises in it.', { part: 'ad' }),
    flag('hide_featured', 'Featured section', '', 'The block with listings that sellers paid to boost. They still show in search.', { part: 'featured', words: 'boosted sponsored paid' }),
    flag('hide_subtitles', 'Lines under the headings', '', 'The small lines under the headings, like "Buy and sell products and services peer-to-peer with Monero".', { part: 'lines' }),
    flag('hide_browse', '"Browse" buttons', '', 'The buttons under each section, like "Browse 9228 listings".', { part: 'browse' }),
  ];
  function browsing() {
    const parts = HOME(), gone = parts.filter((p) => p.on).length, wide = s.wide;
    return [
      { items: [
        { ...item('set', 'Parts of the homepage', `{Tap} a part to hide it${gone ? `, ${gone} hidden` : ''}`, 'What you hide here only goes away for you. Everything can still be found through the search and the menu.', { words: 'remove hide home banner ads' }), heading: 'On the homepage, hide', items: parts, pic: () => ui.home(parts) },
        flag('heading_links', 'Headings open their list', 'Like "What\'s new" or "Auctions"', '{Tap} a heading on the homepage to open what its Browse button opens. Works with the buttons hidden too.'),
      ] },
      { title: 'Pages', items: [
        !APP && open('Full width', wide.length ? wide.length === Shell.WIDE.length ? 'Everywhere' : wide.map((id) => Shell.WIDE.find(([k]) => k === id)[1]).join(', ') : 'Off', 'Lets the parts of the site you pick go as wide as the window, with more listings side by side. The site stops at 1600 pixels.', 'Choose', () => ui.wide(), { words: 'responsive wide screen layout' }),
        APP && flag('keep_pages', 'Instant back', 'Going back takes no loading', 'Keeps the last pages you came from ready, so going back shows them at once, right where you were. Uses more memory. Off loads them again, like the website.'),
        APP && flag('pull_refresh', 'Pull down to refresh', 'At the top of any page', 'At the top of any page, drag down and let go to load it again. Not in chats, where dragging down shows older messages.', { words: 'swipe reload' }),
        flag('map_fix', 'Monero Map fix', 'The map shows its places again', 'One line of text in the site\'s data keeps its map from loading. This reads the same data in a way that works, and does nothing once the site repairs it.', { words: 'near me blank' }),
      ] },
    ];
  }

  // ---- chats and orders ---------------------------------------------------------------------------------
  const replies = s.replies, saveReplies = (all) => save({ replies: JSON.stringify(all) });
  const messages = () => [
    { items: [
      flag('reconnect', 'Reconnect chats', 'When you come back to the page', 'When the messenger or trollbox loses its connection, it comes back by itself once you use the page again. Off works like the website.', { words: 'websocket connection closed disconnected offline' }),
      flag('quiet_socket', 'Hide warnings about closed connections', 'Lines like "Websocket connection closed"', 'The messenger and the trollbox say so in red whenever their connection ends, for example when you come back to the page. While Reconnect chats is on they come back by themselves, so you don\'t need the warning. It still shows when reconnecting is off or keeps failing.', { faded: !s.on('reconnect'), words: 'websocket error red' }),
      flag('read_now', 'Clear the red dot for messages you read', 'The site often forgets', 'The website does not report messages that arrive while their chat is open, so the red dot can stay after you read them. With this on they are reported as read, and the dot goes away once nothing is unread.', { untested: true, words: 'unread' }),
      flag('clear_button', 'Clear all button', 'For the list behind the bell', `At the top of the list that opens ${APP ? 'when you tap' : 'at'} the bell. Marks everything in it as read on the site.`, { words: 'notifications' }),
      flag('partial_copy', 'Copy part of an order note', APP ? 'Hold a word to pick it' : 'Select only what you need', `When someone leaves a note on an order, the website always copies all of it. With this on, ${APP ? 'hold a word, like a tracking number, and copy only that' : 'select only the part you need, like a tracking number'}. Addresses and codes that stand alone, and encrypted messages, are still copied whole.`, { untested: true }),
      flag('access', 'Names for screen readers', APP ? 'For TalkBack' : 'For the messenger', 'Reads out the messenger\'s buttons, chats and messages by name. You notice nothing otherwise.', { untested: true, words: 'accessibility blind' }),
    ] },
    { title: 'Stay safe', items: [
      flag('chat_warnings', 'Warnings in chats', 'Links, trip money, flagged people', 'A bar above an open chat when the other person sent a link that leaves XmrBazaar, when it is about money for a trip, or when the site put a warning badge on them. Read ' + (APP ? 'on this phone' : 'in this browser') + ' only, and nothing is blocked. OK takes it away.', { untested: true, words: 'phishing scam travel flight badge' }),
      flag('scam_report', 'Scam report button on orders', 'Starts the form for you', 'A button on the page of an order that opens the forum\'s topic for scam reports, with the name, order and date in the form the admins ask for. You write what happened and post it yourself.', { untested: true, words: 'fraud admin forum' }),
    ] },
    { title: 'Replies', items: [
      flag('show_replies', 'Saved replies button', 'Above the message box', 'Above the message box in a chat. {Tap} it to fill in a message you wrote before. You still press send yourself.', { words: 'template quick' }),
      open('Edit saved replies', replies.length ? replies.length + ' saved' : 'None yet', 'The messages you send often, for example: Yes, still available. Ships within 2 days.', 'Open', page('replies')),
      APP && open('Auto reply', !raw.auto_reply ? 'Off' : !s.speeds.includes(Time.INSTANT) ? 'On, but it needs Instant messages' : 'On: ' + (raw.auto_reply_text || ''),
        'Answers new messages in your name while you are away, with a text you write. Each person gets it once in 12 hours at most, and nobody does until 30 minutes after you last used the messenger here. Groups and people whose private messages you hide never get it. Needs Instant messages, a speed under Alerts, and your phone has to be on and online.' +
        (info.autoReplied ? ' Last sent ' + new Date(info.autoReplied).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) + '.' : ''), 'Change', () => ui.autoReply(), { account: true, untested: true, words: 'away vacation' }),
    ], note: APP ? '' : 'Instant messages and auto reply only work in the Android app.' },
  ];
  const replyList = () => [
    { items: [...replies.map((text, i) => open(text, '', '', 'Change', () => ui.reply(text, (t) => saveReplies(replies.map((r, k) => (k === i ? t : r))), () => saveReplies(replies.filter((_, k) => k !== i))), { unlisted: true })),
      open('Add a reply', replies.length ? '' : 'For example: Yes, still available. Ships within 2 days.', '', 'Add', () => ui.reply('', (t) => saveReplies([...replies, t])), { unlisted: true })] },
  ];

  // ---- backup, dev and about ---------------------------------------------------------------------------------
  const backup = () => [
    { note: 'The Android app and the browser extension use the same file. Save a backup in one and restore it in the other to take everything along. After that, each keeps its own settings.' },
    { items: [
      open('Save a backup', 'One file, without your login', `One file with your themes, hidden people, people you follow, notes, saved replies and alert settings, because ${APP ? 'uninstalling the app' : 'removing the extension'} deletes them. Your notes can be read in it, so keep it private. Your login and the messenger's recovery code are not in it. Your own pictures and music are not either.`, 'Save', () => host.backup(), { words: 'export' }),
      open('Restore a backup', 'Pick a file you saved', 'Replaces everything set up here now: themes, hidden people, people you follow, notes, saved replies and alerts. Your login and messages stay as they are.', 'Choose a file', () => host.restore(), { words: 'import new phone' }),
    ] },
  ];
  const LOOKS = [['pictures', 'Pictures'], ['text', 'Text'], ['office', 'Office PC'], ['setup', 'PC setup screen'], ['desktop', 'Black and white desktop'], ['handheld', 'Handheld game']];
  /** What JavaScript-free mode takes away and what it leaves, as [title, text]. Always there to read, because it is a lot. */
  const jsFree = () => {
    const stops = [
      ['Safety', 'Nothing warns you anymore: no marks at look-alike names, no warnings above chats, no count of reviews, no help with a scam report.'],
      ['Look', (APP ? 'Themes, colors, fonts,' : 'Fonts,') + ' scenes and cursors, full width, drawings for listings without a photo, and hiding parts of the homepage.'],
      ['People', 'People you hide show up again on every page, and so do their chats. Your notes and the buttons to follow, hide and note are not on the pages.'],
      ['Listings', 'Hiding old, dead and other listings, the mark for new sellers, report flags, and keeping and fitting your photos.'],
      ['Forum and writing', 'The forum icon, red dots, Follow buttons, voting in place, BBCode buttons, the bigger box, drafts, and links on @names and post numbers.'],
      ['Chats and trollbox', 'Reconnecting, saved replies, reporting messages as read, names for screen readers, hiding repeats and words, fullscreen, the side it is on, and saving what a page shows.'],
      ['Alerts', 'They still come, but for a message they only say that there is one, not who wrote or what. That goes for people you hide too.' + (APP
        ? ' Instant messages become a check every 5 minutes, and auto reply sends nothing.' : FIREFOX ? '' : ' Native notifications rest, and checks by the clock take over, at least once an hour.')],
      ['Also', (APP ? 'Saving the messenger\'s key backup, so turn this off for that. Pulling down to refresh, the' : 'The') + ' repaired map, Clear notifications and your own music.'],
    ], stays = [
      ...(APP ? [] : [['Your colors', 'The colors of your theme are made in the background and put on the page as a plain stylesheet.']]),
      ['Still works', `Alerts for orders, reviews, the forum, prices, and the people and words you follow. The forum search, your lists and notes here in the settings, and backups.${APP ? ' Going back without loading, and the text size.' : ''}`],
      ['Still JavaScript', `The site\'s own, which its messenger, trollbox and map need. ${APP ? 'And these settings, which are a page inside the app.' : 'And the parts of this extension outside of the site: these settings and the alerts in the background. Browsers run nothing else there.'}`],
      ['The way back', APP ? 'The button at the top right of the site is gone. Tap the line above the page instead, or hold the app\'s icon and pick App settings.' : 'The button at the top right of the site is gone. Click the icon of this extension while you are on the site, and the settings open.'],
    ];
    const lines = (all) => all.map(([title, text]) => el('p', {}, el('b', {}, title + ': '), text));
    return el('div.jsfree', {}, el('h3', {}, 'What stops'), lines(stops), el('h3', {}, 'What stays'), lines(stays));
  };
  function dev() {
    const tell = (key, title, short, text) => flag('tell_' + key, title, short, text), lines = APP ? info.logLines || 0 : (raw.state_log || []).length, logs = raw.keep_log === true;
    return [
      { items: [pick('Look of the settings', LOOKS.find(([id]) => id === s.look)[1], 'Every look has the same settings in the same places. Pictures shows short lines with a ? for more, Text explains each one right there, and the other four are for fun.', LOOKS, s.look, (v) => save({ settings_look: v }), { pic: () => ui.looks(LOOKS, s.look, (v) => save({ settings_look: v })), previews: ui.lookPictures, words: 'retro theme design old windows game' }),
        item('slider', 'Transparency of the question marks', s.helpClear + ' %', 'The ? behind a setting. 0 shows it in full, and 100 makes it invisible, but it can still be pressed. The look with full texts has none.', { now: s.helpClear, set: (v) => save({ help_clear: v }),
          moved: (v) => document.documentElement.style.setProperty('--faint', v), faded: s.look === 'text', words: 'help opacity see through faint' }),
      ] },
      { title: 'Your account', items: [
        toggle('Keep every feature that touches my account off', 'Themes, hiding and search still work', 'If you would rather not have this {it} do anything with your account. No alerts about messages and orders, no reconnecting chats, nothing read or sent with your login. You can still enjoy better browsing: themes, hiding people, notes, old listings, drafts, the forum search and alerts for people and listings you follow.', s.accountOff,
          (on) => host.accountOff(on), { words: 'privacy login leave alone disable', always: true }),
      ], note: s.accountOff ? 'What this turns off is dimmed in the other settings, and comes back the way you had it.' : '' },
      { title: 'JavaScript', items: [
        flag('js_free', 'JavaScript-free mode', 'Turns off our own JavaScript on the site\'s pages. The site\'s own, like the messenger\'s, keeps running.',
          'For everyone who wants as little JavaScript as possible. This {it} then adds none to any page of the site, and the pages come as the site made them. Everything you set up stays saved and comes back when you turn this off. Pages that are open change when they load again. To turn off the site\'s own JavaScript too, use a browser that can do that. Its messenger, trollbox and map stop working then.',
          { body: jsFree, words: 'script javascript js free noscript disable no code private' }),
      ] },
      { title: 'To try out', items: [
        flag('simple_orders', 'Simple order alerts', 'From your lists, no order is opened', `For order alerts the {it} opens the page of the order, and the first time it looks whether that took the notification off the bell. With this on it never opens an order by itself. The person, item, price and status then come from your lists of sales and purchases, and the payment and order note stay out. The log says which way each alert took.`, { account: true, faded: !s.on('full_alerts'), untested: true, words: 'bell read notification page' }),
        APP && flag('instant_old', 'Instant messages the old way', 'Keeps the phone awake 5 seconds every minute', 'To stay connected, the app wakes the phone once a minute. With this off it asks the site for a sign of life and lets the phone sleep as soon as that is there, which should save battery. With this on it stays awake for 5 seconds each time, as in earlier versions. Turn it on if instant messages come late or not at all. Nothing else changes. The log says which way was in use and how it went.', { faded: !s.speeds.includes(Time.INSTANT), untested: true, words: 'battery connection ping awake sleep' }),
        // How it starts is up to the phone and to Prefs.kt, so the app says it. It is not in a backup either.
        APP && flag('wall', 'Wall between our code and the site\'s', !info.wallPossible ? 'Your phone\'s web view is too old for it' : info.wallFailed ? 'It did not work on this phone' : 'The site can\'t look into the app\'s code',
          !info.wallPossible ? `This takes an Android System WebView newer than version 145${info.webView ? `, and yours is ${info.webView}` : ''}. It usually updates in the Play Store. Without it everything works as before.`
            : 'The app adds its own code to the pages of the site. With this on, that code runs in a space of its own, like a browser extension. Then the site\'s code can\'t read who you hide, follow or wrote a note about, or which words you filter. Without it that takes some effort, but it is possible. All features stay the same. If something on the pages stops working, turn this off. Pages that are open load again.'
              + (info.wallFailed ? ' Here our code did not start behind the wall, so it runs the old way until the app starts again.' : ''),
          { on: !!(info.wall && info.wallPossible), locked: !info.wallPossible, faded: !info.wallPossible, untested: true, words: 'isolated world privacy security javascript script' }),
      ] },
      { title: say('Show what the {it} is doing'), note: 'Each puts a short line at the bottom left of the page when it happens, so you can see what helps you. They only say how many and what, never a name or a text. What you press yourself, and what you can see anyway, like a theme, has none.', items: [
        tell('checks', 'Checks', 'When one ran and what it found', 'When a check for news ran, and what it found.'),
        tell('held', 'Alerts that were held back', 'How many, and why', 'When a check found something and gave no alert for it, for example because the bell of the site already says it.'),
        !FIREFOX && tell('push', 'Native notifications', 'When one arrives', 'When one arrives from the site.'),
        APP && tell('reply', 'Auto replies', 'When one was sent', 'When your auto reply was sent.'),
      ] },
      { title: 'In chats and the trollbox', items: [
        tell('reconnect', 'Chats that got reconnected', 'When one came back', 'When the site closed the connection of the messenger or the trollbox, and the {it} opened it again.'),
        tell('read', 'Messages reported as read', 'When the red dot can go', 'When the {it} told the site that you read a chat, so the red dot can go.'),
        tell('quiet', 'Warnings held back', 'About closed connections', 'When the site wanted to warn you about a closed connection, and the {it} waits first whether it comes back.'),
        tell('warnings', 'Warnings above chats', 'When one shows', 'When a warning was put above a chat.'),
        tell('saved', 'Saved trollbox messages', 'How many', 'How many messages were saved on your device.'),
        tell('access', 'Names for screen readers', 'How many', 'How many parts of the messenger got a name.'),
      ] },
      { title: 'On pages', items: [
        tell('hidden', 'What is hidden on a page', 'How many, never who', 'How many things by people you hide, comments by flagged people, listings, and trollbox messages that repeat or have your words.'),
        tell('parts', 'Parts left out', 'Of the homepage and the header', 'How many parts you turned off are left out of the page.'),
        tell('names', 'Look-alike names', 'How many on a page', 'How many names were marked because they look like one you can trust.'),
        tell('notes', 'Your notes beside names', 'How many on a page', 'How many names got the sign of your private note.'),
        tell('links', 'Linked @names', 'How many on a page', 'How many @names became links.'),
        tell('dots', 'Red dots in the forum', 'How many on a page', 'How many topics got a red dot.'),
        tell('votes', 'Votes and subscriptions', 'Sent without loading again', 'When one was sent without loading the page again.'),
        tell('map', 'Repaired map', 'When it was needed', 'When the Monero Map had to be repaired to show its places.'),
        APP && tell('back', 'Instant back', 'When nothing was loaded', 'When you went back and the page was still there.'),
      ] },
      { title: 'Listings and writing', items: [
        tell('photos', 'Listings that got a drawing', 'How many on a page', 'How many listings without a photo got a drawing.'),
        tell('sellers', 'New sellers', 'How many on a page', 'How many listings are by someone who just joined.'),
        tell('looked', 'Pages read for you', 'Profiles, search and newest listings', 'When the {it} read public pages to find out who is new or gone and how old listings are. It does that without your login.'),
        tell('fitted', 'Photos made to fit', 'And how big they are now', 'When a photo was too big or in a format the site does not take.'),
        tell('kept', 'Photos put back', 'How many', 'When the photos of your listing were put back into the form.'),
        tell('drafts', 'Drafts that came back', 'When a form was filled in', 'When a form you left half written was filled in again.'),
        tell('search', 'Forum search updates', 'When one is done', 'When the copy of the forum for the search was brought up to date.'),
      ] },
      { title: 'Log, for when something doesn\'t work', items: [
        toggle('Keep a log', 'For when something does not work', `Writes down every check, everything that arrives from XmrBazaar, what its server answers, what the {it} does with it, alerts it held back and why, and everything that goes wrong, with the word ERROR. Never who wrote, what they wrote, your name or your login. It stays ${APP ? 'on this phone' : 'in this browser'} until you take it out.`, logs, (v) => host.keepLog(v), { words: 'debug report' }),
        (logs || lines > 0) && open('Copy the log', many(lines, 'line', 'lines'), `Also puts your ${APP ? 'phone\'s model' : 'browser\'s version'} and your alert settings on top.${APP ? ' Long logs are cut to the newest part.' : ''}`, 'Copy', () => host.log('copy')),
        APP && (logs || lines > 0) && open('Share the log', 'Straight to another app', '', 'Share', () => host.log('share')),
        (logs || lines > 0) && open('Save the log as a file', 'All of it', '', 'Save', () => host.log('save')),
        (logs || lines > 0) && open('Empty the log', 'Can\'t be undone', '', 'Empty it', () => ui.ask('Empty the log?', ['What is in it now can\'t be brought back.'], 'Empty it', () => host.log('clear'))),
      ] },
    ];
  }
  function about() {
    const mine = host.version, newer = raw.state_version;
    return [
      { note: say(`XmrBazaar Shell++ ${APP ? '' : 'for ' + (FIREFOX ? 'Firefox' : 'Brave and Chrome') + ', version '}${mine}, alpha. Unofficial, not made by or affiliated with XmrBazaar.`) },
      { note: 'This is an alpha. Most of it was tested many times by automated tests, and the basics by hand. What nobody has tried with a real account, order or listing says automated tests only. Keep the site\'s own alerts on for what matters. Check the code yourself and use it at your own risk. We take no responsibility for anything that goes wrong.', warn: true },
      { title: 'Updates', items: [
        open(newer ? `Version ${newer} is out` : 'Check for updates', 'You have ' + mine, APP ? 'New versions install over this one, right here in the app.' : '', APP ? 'Open' : 'Check', () => host.update(), { extra: !APP && newer ? [['See what is new', () => host.open(host.releases)], ...(FIREFOX && raw.state_version_link ? [['Install', () => host.open(raw.state_version_link)]] : [])] : [], words: 'version new' }),
        FIREFOX && open('New versions come by themselves', 'About once a day', 'Firefox looks about once a day on GitHub, where they are published, and installs them. GitHub sees your internet address then, but nothing about you or your account. To stop that, click the gear on the add-ons page, or open this extension there and set Allow automatic updates to Off.', '', null),
        ...(newer && !APP && !FIREFOX ? [
          open('1. Download', 'The zip from GitHub', 'Saves xmrbazaar-shell-brave.zip from GitHub.', 'Download', () => { location.href = host.releases + '/download/xmrbazaar-shell-brave.zip'; }, { unlisted: true }),
          open('2. Replace the files', 'In the folder you loaded', 'In the zip is a folder named xmrbazaar-shell-brave. Copy it over the one you loaded this extension from, and let it replace the files. Details on the extension\'s card shows where that is.', 'Show me where', () => host.open('chrome://extensions/?id=' + chrome.runtime.id), { unlisted: true }),
          open('3. Restart', 'Your settings stay', 'Happens by itself once the new files are there, while this page is open. Your settings stay.', 'Restart', () => host.restart(), { unlisted: true }),
        ] : []),
        !FIREFOX && flag('new_version', 'Tell me when a new version is out', 'Asks GitHub once a day', `Asks GitHub once a day, where the versions are published, and alerts you once about each new one. Nothing gets installed ${APP ? 'before you press Update' : 'by itself'}. GitHub sees your internet address then, but nothing about you or your account. Turned off, the {it} itself only talks to xmrbazaar.com, unless you press Check for updates.`),
      ], note: raw.state_updated === mine && !APP ? `Updated to version ${mine}. Now reload the XmrBazaar pages you have open.` : '' },
      { title: 'More', items: [
        open('Check the code', 'Opens GitHub', 'Opens the project on GitHub, where every feature is explained too.', 'Open', () => host.open('https://github.com/SoulReaver-SS/xmrbazaar-shell'), { words: 'source open' }),
        open('Artwork and fonts', 'Who made what', '', 'Open', page('artwork'), { words: 'credits license' }),
      ] },
    ];
  }
  const artwork = () => [
    { title: 'Themes' }, ...['Anonymous: the emblem by Kephir and the mask by Clipart Guru, both public domain.', 'Mr. Robot: the logo of the show, a trademark of USA Network.', 'Silk Road: the camel is the logo of the Silk Road marketplace, which closed in 2013.',
      'Onion routing: the Tor onion by The Tor Project, Inc., CC BY 3.0 US, a trademark of theirs.', 'Lich Witch: drawn for this project, inspired by Path of Exile 2 by Grinding Gear Games. No art of the game is included.',
      'The Zone: three pieces of official S.T.A.L.K.E.R. 2 art by GSC Game World. They belong to GSC Game World and are not under the license of this project.',
      'Hacker Manifesto: the text is by The Mentor, 1986.', 'Cypherpunk 1993: drawn after the screens of PGP 2 by Philip Zimmermann, with a line from A Cypherpunk\'s Manifesto by Eric Hughes.',
      'Sovereign Individual: drawn after Wanderer above the Sea of Fog by Caspar David Friedrich, 1818.', 'LocalMonero: a tribute to the site that closed in 2024, its logo drawn again.',
      'CryptoNote: drawn and written for this project, after the idea of the CryptoNote whitepaper. Nothing is copied from it.',
      'Solarpunk and Lunarpunk: drawn for this project, after the ideas in "Lunarpunk and the Dark Side of the Cycle" by Rachel-Rose O\'Leary and the film Rekt News made of it. Nothing is taken from either.',
      'Citizenfour: drawn and written for this project, after the film by Laura Poitras, 2014. The papers quote public rulings, a law, an oversight report and the Justice Department, word for word. The black bars on them are ours. Nothing is taken from the film or from leaked papers.', 'None of them is involved in this project or endorses it.'].map((note) => ({ note })),
    { title: 'Listings without a photo' }, { note: 'The cameras are by AilliA, who also had the idea. The other drawings were made for this project in the same spirit.' },
    { title: 'Fonts' }, { note: Shell.FONTS.filter((f) => f.id !== 'vt323').map((f) => `${f.from ? f.name + ' from ' + f.from : f.name} by ${f.by}`).join(', ') + '. All of them come with the ' + WORDS.it + ', and nothing is loaded from elsewhere. Special Elite is under the Apache License 2.0, the others under the SIL Open Font License. The ones with a name of their own here were changed: fewer letters, and some sit closer or are narrower.' },
  ];

  // ---- the pages -------------------------------------------------------------------------------------------------
  /** One line that says how things are set, so you often don't have to open the page. */
  const count = (n, one, more) => n > 0 && many(n, one, more);
  return {
    say, many, speedName, HOME, PHOTOS,
    pages: [
      { id: 'alerts', block: 1, title: 'Alerts', groups: alerts, state: !s.alertsOn ? 'Off' : pushWorks ? 'Native notifications' : s.on('by_schedule') ? 'By the hour. Now: ' + speedName(s.speedAt(Date.now())).toLowerCase() : speedName(s.allDay) },
      { id: 'people', block: 1, title: 'People', groups: people, state: [s.followed.length && s.followed.length + ' followed', s.hidden.length && s.hidden.length + ' hidden', count(notes.length, 'note', 'notes')].filter(Boolean).join(', ') || 'Follow or hide people, private notes' },
      { id: 'listings', block: 2, title: 'Listings', groups: listings, state: [s.on('hide_gone') && 'dead', s.on('hide_old') && 'old', s.on('hide_no_photo') && 'without a photo', s.on('top_only') && 'all but Top Sellers', s.lines('listing_words').length > 0 && 'with your words'].filter(Boolean).join(', ').replace(/^(.)(.*)$/, (_, a, b) => 'Hidden: ' + a + b) || 'Drawings, hide old ones, report' },
      { id: 'trollbox', block: 2, title: 'Trollbox', groups: trollbox, state: [s.on('hide_repeats') && 'repeats', s.lines('trollbox_words').length > 0 && 'your words'].filter(Boolean).join(', ').replace(/^(.)(.*)$/, (_, a, b) => 'Hidden: ' + a + b) || 'Where it sits, hide repeats, search' },
      { id: 'forum', block: 2, title: 'Forum', groups: forum, state: 'Icon, search, writing' },
      { id: 'messages', block: 2, title: 'Chats and orders', groups: messages, state: raw.auto_reply ? 'Auto reply is on' : 'Saved replies, reconnect' },
      { id: 'browsing', block: 2, title: 'Homepage and browsing', groups: browsing, state: 'Parts of the homepage, ' + (APP ? 'instant back' : 'full width') },
      { id: 'themes', block: 3, title: 'Themes', groups: null, state: s.theme.name + (s.theme.season ? ', with a scene' : ', a color scheme') },
      ...(APP ? [{ id: 'icon', block: 3, title: 'App icon', groups: null, state: info.icon || '' }] : []),
      { id: 'backup', block: 4, title: 'Backup', groups: backup, state: 'Save or restore everything you set up' },
      { id: 'dev', block: 4, title: 'Dev', groups: dev, state: s.on('js_free') ? 'JavaScript-free mode is on' : s.accountOff ? 'Features that touch your account are off' : raw.keep_log ? 'The log is on' : 'Look, account switch, log' },
      { id: 'about', block: 4, title: 'About', groups: about, state: raw.state_version ? `Version ${raw.state_version} is out` : 'Version ' + host.version },
      { id: 'words', in: 'alerts', title: 'Words you watch for', groups: wordList }, { id: 'chat', in: 'trollbox', title: 'Search the saved chat', groups: chatSearch },
      { id: 'hidden', in: 'people', title: 'Hidden people', groups: hidden }, { id: 'notes', in: 'people', title: 'Your notes', groups: noteList },
      { id: 'replies', in: 'messages', title: 'Saved replies', groups: replyList }, { id: 'artwork', in: 'about', title: 'Artwork and fonts', groups: artwork },
    ],
  };
};
/** The forum's sections, until the forum page itself has said which there are. */
Shell.SECTIONS = [['questions', 'Help'], ['suggestions', 'Suggestions'], ['marketplace', 'Marketplace Discussion'], ['monero', 'Monero'], ['freedom-tech', 'Freedom Tech'], ['casual-chat', 'Casual Chat'], ['discussion', 'Serious Discussions']];
