// The settings page. The wording follows the Android app, where a feature works the same.
(async function () {
  'use strict';
  const FIREFOX = Shell.firefox, BROWSER = FIREFOX ? 'Firefox' : 'Brave', Time = Shell.schedule, el = Shell.el, $ = (id) => document.getElementById(id);
  let s = await Shell.load(), group = null;

  // ---- pieces --------------------------------------------------------------------------------------
  const card = (...rows) => el('div.card', {}, rows);
  const note = (text) => el('p.note', {}, text);
  const heading = (text) => el('h2', {}, text);
  const EXPERIMENTS = new Set(['Native notifications']); // the site's own part of these never worked, and we can't see its code
  /** Settings that only automated tests have tried, never a real account, order or listing. By their title. Take one out once it has been seen to work. */
  const UNTESTED = new Set(['Check after you close the site', 'Remind me until I read it', 'Quiet hours', 'Everything about orders, reviews and replies', 'Watch for new listings', 'Price drops on my wishlist',
    'Keep drafts', 'Keep listing photos', 'Vote and subscribe in place', 'Clear the red dot for messages you read', 'Copy part of an order note', 'Names for screen readers']);
  const label = (title) => (EXPERIMENTS.has(title) ? 'Experimental' : UNTESTED.has(title) ? 'Automated tests only' : '');
  const words = (title, detail) => el('div', {}, el('b', {}, title), (detail || label(title)) && el('small', {}, label(title) && el('b.trial', {}, label(title) + '. '), detail));
  const row = (title, detail, ...side) => el('div.row', {}, words(title, detail), side.length ? el('div.side', {}, side) : null);
  /** For a setting that something else has taken over for now. It can still be changed. */
  const faded = (line, on) => { if (on) line.classList.add('faded'); return line; };
  const button = (text, run, main) => el(main ? 'button.main' : 'button', { type: 'button', onclick: run }, text);
  const toggle = (title, detail, on, set, undo) => el('label.row', {}, words(title, detail), undo, el('input.switch', { type: 'checkbox', role: 'switch', checked: on, onchange: (e) => set(e.target.checked) }));
  /** For what touches your account, while the switch under Dev keeps all of that off. It shows what you had, and comes back like that. */
  function held(line) {
    if (!s.accountOff || !line) return line;
    line.classList.add('held');
    line.querySelectorAll('input, select, button').forEach((field) => { field.disabled = true; });
    line.firstChild.append(el('small.why', {}, 'Off, because you keep your account out of this. ', el('a', { href: '#dev' }, 'The switch is under Dev')));
    return line;
  }
  /** A switch for one of the saved settings. */
  const flag = (key, title, detail) => {
    const line = toggle(title, detail, s.picked(key), (on) => Shell.save({ [key]: on }));
    return Shell.ACCOUNT.includes(key) ? held(line) : line;
  };
  /** @param options [[value, text]] */
  function select(name, options, now, set) {
    const list = options.some(([v]) => v === now) ? options : [...options, [now, 'Every ' + Time.minutes(now)]];
    return el('select', { 'aria-label': name, onchange: (e) => set(list[e.target.selectedIndex][0]) }, list.map(([value, text]) => el('option', { selected: value === now }, text)));
  }
  /** A short line at the bottom that goes away by itself. */
  function toast(text) {
    $('toast').textContent = text;
    $('toast').hidden = false;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => { $('toast').hidden = true; }, 4000);
  }
  /** run may return false to keep the window open, for example when a field is still empty. */
  function dialog(title, body, label, run) {
    const box = el('dialog', { onclose: () => box.remove() }, el('h2', {}, title), body,
      el('div.buttons', {}, button('Cancel', () => box.close()), button(label, async () => { if ((await run()) !== false) box.close(); }, true)));
    document.body.append(box);
    box.showModal();
    return box;
  }
  const many = (n, one, more) => (n ? `${n} ${n === 1 ? one : more}` : '');
  const speedName = (speed) => (speed ? 'Every ' + Time.minutes(speed) : 'Off');
  const speeds = Time.SPEEDS.map((v) => [v, speedName(v)]);

  // ---- alerts ----------------------------------------------------------------------------------------
  function alerts() {
    const hours = s.on('by_schedule'), quiet = s.quiet, push = s.raw.state_push, replaced = s.native && !!push?.who && !push.trouble;
    const time = (name, value, set) => el('input', { type: 'time', 'aria-label': name, value: Time.clock(value), onchange: (e) => { const [h, m] = e.target.value.split(':').map(Number); if (h >= 0) set(h * 60 + m); } });
    return [
      s.accountOff ? el('p.warn', {}, 'Your account is left alone, so there are no alerts about messages, orders and replies. Checks only look for what you follow and watch, on public pages. ', el('a', { href: '#dev' }, 'The switch is under Dev'), '.') : el('p', {}, 'Your browser tells you about new messages, orders, forum replies and more, also when no XmrBazaar page is open. It has to be running, and you have to be logged in to the site in it.'),
      card(
        row('When to check', hours ? 'By the hour, with the hours below.' : 'The same speed all day. By the hour lets you check often at work, less in the evening and not at all at night.',
          select('When to check', [[false, 'Same speed all day'], [true, 'By the hour']], hours, (on) => Shell.save({ by_schedule: on, ...(on && !s.slots.length ? { schedule: JSON.stringify(Time.EXAMPLE) } : {}) }))),
        hours ? slots(time) : faded(row('How fast', replaced ? 'Replaced by native notifications. ' + (s.allDay ? 'Takes over again if they stop working, and while the messenger is open in a tab.' : 'Off, so nothing takes over if they stop working.') : s.allDay ? 'Orders, messages and the rest.' : 'You only see news when you open the site.', select('How fast', speeds, s.allDay, (v) => Shell.save({ check_every: v, instant: null }))), replaced),
      ),
      hours && note(hoursNote()),
      native(),
      s.alertsOn && card(
        held(row('Remind me until I read it', 'Repeats the alert for messages and orders you have not read yet.',
          select('Remind me', [0, 5, 10, 15, 30, 60, 120].map((v) => [v, speedName(v)]), s.raw.remind_every || 0, (v) => Shell.save({ remind_every: v })))),
        toggle('Quiet hours', FIREFOX ? 'Firefox can\'t show an alert without a sound. So in these hours alerts wait, and come when the hours are over, if it is still unread then.' : 'Alerts still arrive in these hours, without a sound. To not check at all then, use By the hour above.', !!quiet, (on) => Shell.save(on ? { quiet_from: 23 * 60, quiet_to: 8 * 60 } : { quiet_from: null, quiet_to: null })),
        quiet && row('Quiet from and until', '', time('Quiet from', quiet.from, (v) => Shell.save({ quiet_from: v })), 'to', time('Quiet until', quiet.to, (v) => Shell.save({ quiet_to: v }))),
      ),
      s.alertsOn && [heading('What alerts say'), card(
        held(row('Messages', ['You only hear that someone wrote.', 'Their name, not the text.', 'The name and up to five of the newest messages, decrypted in this browser. Anyone who can see your screen can read them.'][s.number('message_detail')],
          select('Message alerts say', [[2, 'Who wrote and what'], [1, 'Only who wrote'], [0, 'Only that something is new']], s.number('message_detail'), (v) => Shell.save({ message_detail: v })))),
        flag('full_alerts', 'Everything about orders, reviews and replies', 'Who ordered what, the price, the status and the order note, the stars and text of a review, or what someone answered on the forum. Off, you get the one sentence the site shows behind the bell.'),
        flag('show_count', 'Unread count on the parrot', 'The number on the icon at the top right of your browser: unread messages and notifications, as of the last check or the last XmrBazaar page you opened. People whose messages you hide don\'t count. A click on the icon opens XmrBazaar and looks again. To take the number away until something new comes, right click the icon and pick Clear the number. That marks nothing as read.' + (FIREFOX ? ' No icon there? Click the puzzle piece, then the gear next to XmrBazaar Shell++, then Pin to Toolbar.' : '')),
      ), s.number('message_detail') > 0 && note('To find out who wrote, the site\'s own messenger opens for a few seconds where you can\'t see it. No chat is opened, so nothing gets marked as read. It needs the messenger to be set up in this browser with your recovery code.')],
      heading('Try it'),
      card(
        s.alertsOn && row('Check now', s.raw.state_line || 'No check yet', button('Check', async (e) => { e.target.disabled = true; await chrome.runtime.sendMessage({ check: true }); })),
        row('Test alert', 'Nothing to see? Open Windows Settings > System > Notifications and allow them for ' + BROWSER + '. Focus assist can hold them back too.',
          button('Send', async () => { const said = await chrome.runtime.sendMessage({ test: true }); if (said !== true) toast('It did not work: ' + said); })),
      ),
      card(row('When an alert does not come', 'The log shows why. It is under Dev.', button('Open Dev', () => { location.hash = 'dev'; }))),
      note('Each check may make you look online on the site, and the site can hold back its own email and push alerts while you look online. If the Android app checks too, both tell you. Turn one of them off if that is too much.'),
    ];
  }
  /** XmrBazaar's own notifications, see push.js: the switch, how it goes, and what to do when it does not. */
  function native() {
    if (FIREFOX) {
      const line = toggle('Native notifications', 'Not possible in Firefox. These are XmrBazaar\'s own notifications, and Firefox lets no extension receive them. The checks above do the same job, only a little later. In Brave and Chrome they work.', false, () => {});
      line.querySelector('input').disabled = true;
      return card(faded(line, true));
    }
    if (s.accountOff) return card(held(toggle('Native notifications', 'XmrBazaar\'s own notifications.', s.raw.native_push === true, () => {})));
    const push = s.raw.state_push, told = { came: 0, pushed: 0, missed: 0, ...s.raw.state_pushes }, backup = s.number('backup_every'), brave = 'brave' in navigator;
    const press = (text, message, main) => button(text, async (e) => { e.target.disabled = true; e.target.textContent = 'One moment...'; await chrome.runtime.sendMessage(message); again(); }, main);
    const trouble = {
      site: ['XmrBazaar did not answer', 'It is asked again at the next check.', press('Try again', { push: 'renew' })],
      login: ['You are logged out', 'Log in to XmrBazaar in this browser first.', press('Try again', { push: 'renew' })],
      off: ['Push is off in your XmrBazaar account', 'On the site, open your settings, turn on push notifications and save. Then come back here.', press('Try again', { push: 'renew' })],
      browser: brave ? ['Brave does not allow it yet', 'Open Brave\'s privacy settings, turn on "Use Google services for push messaging" and restart Brave.', button('Open them', () => chrome.tabs.create({ url: 'brave://settings/privacy' })), press('Try again', { push: 'renew' })]
        : ['The browser does not allow it', push?.detail || '', press('Try again', { push: 'renew' })],
      refused: ['XmrBazaar did not take the sign-up', `Its push server said error ${push?.detail || 0}. It is asked again at the next check.`, press('Try again', { push: 'renew' })],
    }[push?.trouble];
    const day = (time) => new Date(time).toLocaleDateString([], { dateStyle: 'medium' });
    const score = `Since ${day(push?.since)}: ${told.came || 'nothing'} arrived from XmrBazaar${told.came ? ', tests included' : ''}. ${told.pushed} ${told.pushed === 1 ? 'alert' : 'alerts'} came this way${backup || told.missed ? `, and the backup check found ${told.missed || 'none'} that did not` : ''}.` +
      (!told.pushed && told.missed >= 3 ? ' So for now you hear about news sooner with this turned off.' : '');
    return card(
      toggle('Native notifications', 'XmrBazaar\'s own notifications. A mistake in the site\'s code keeps them from starting, and this extension gets around that. In Brave they arrive within seconds, also for real messages, and the extension looks up who wrote and what. In the Android app only the test notification arrives so far. We are looking into it, but the site\'s code is closed, so it is like testing a black box. Keep the backup check on. Your browser\'s push service carries them, which belongs to Google: it sees that XmrBazaar sent something and when, but not what it says.', s.native,
        async (on) => { await Shell.save({ native_push: on || null }); await chrome.runtime.sendMessage({ native: on }); again(); }),
      s.native && (!push ? row('Signing up...', 'This takes about 20 seconds.') : trouble ? row(trouble[0], trouble[1] + ' Until then the normal checks go on.', ...trouble.slice(2)) : row('Signed up', score, press('Test', { push: 'test' }))),
      s.native && row('Backup check', backup ? 'Looks at your account anyway, in case a notification gets lost. A check can make you look online, and then the site sends nothing about messages for 5 minutes, so more often is not better here.' : 'Off. If XmrBazaar sends nothing, you hear nothing about messages and orders. The extension only opens a page every 3 hours to renew the sign-up.',
        select('Backup check', [0, 15, 30, 60, 180].map((v) => [v, speedName(v)]), backup, (v) => {
          if (v) return Shell.save({ backup_every: v });
          const box = dialog('Turn off the backup check?', el('p', {}, 'Then only XmrBazaar\'s own notifications can tell you about messages and orders. If it sends none, you find out when you open the site.'), 'Turn off', () => Shell.save({ backup_every: 0 }));
          box.addEventListener('close', again); // so the list shows what counts
        })),
      s.native && flag('check_after', 'Check after you close the site', 'XmrBazaar sends nothing about new messages while you use it and for 5 minutes after. So the extension looks once by itself, about 6 minutes after you leave. If it finds something, it looks again 6 minutes later.'),
    );
  }
  /** For finding out why an alert did not come, see log.js. */
  function log() {
    const lines = (s.raw.state_log || []).length, on = s.raw.keep_log === true;
    const save = async () => {
      const link = el('a', { href: URL.createObjectURL(new Blob([await Shell.exportLog()], { type: 'text/plain' })), download: 'xmrbazaar-shell-log.txt' });
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    };
    return [heading('Log, for when something doesn\'t work'), card(
      toggle('Keep a log', 'Writes down every check, everything that arrives from XmrBazaar, what its server answers and what the extension does with it. Never who wrote, what they wrote, your name or your login. It stays in this browser until you take it out.', on,
        async (v) => { if (!v) await Shell.log('log turned off'); await Shell.save({ keep_log: v || null }); await Shell.log('log turned on'); again(); }),
      (on || lines > 0) && row('Take it out', `${lines} ${lines === 1 ? 'line' : 'lines'}. Also puts your browser's version and your alert settings on top.`,
        button('Copy', async () => { await navigator.clipboard.writeText(await Shell.exportLog()); toast('Copied'); }, true), button('Save as a file', save),
        button('Empty it', () => dialog('Empty the log?', el('p', {}, 'What is in it now can\'t be brought back.'), 'Empty it', async () => { await Shell.save({ state_log: null }); again(); }))),
    )];
  }
  /** The table with a speed for each part of the day. */
  function slots(time) {
    const list = s.slots, save = (all) => Shell.save({ schedule: JSON.stringify(all) }), change = (i, values) => save(list.map((x, k) => (k === i ? { ...x, ...values } : x)));
    return el('div.wide', {},
      el('table', {}, list.map((slot, i) => el('tr', {},
        el('td', {}, time('From', slot.from, (v) => change(i, { from: v })), ' to ', time('To', slot.to, (v) => change(i, { to: v }))),
        el('td', {}, select('Days', Object.entries(Time.DAYS), slot.days, (v) => change(i, { days: v }))),
        el('td', {}, select('How fast', speeds, slot.speed, (v) => change(i, { speed: v }))),
        el('td', {}, el('button.link', { type: 'button', onclick: () => save(list.filter((_, k) => k !== i)) }, 'Delete'))))),
      button('Add hours', () => save([...list, { from: 9 * 60, to: 17 * 60, days: 'EVERY', speed: 15 }])));
  }
  /** Says which hours no row covers, since nothing is checked then. */
  function hoursNote() {
    const gaps = (day) => Time.gaps(s.slots, day).map(([a, b]) => `${Time.clock(a)} to ${b === 1440 ? '24:00' : Time.clock(b)}`).join(', ');
    const week = gaps(3), weekend = gaps(0);
    const open = !week && !weekend ? '' : week === weekend ? `No row covers ${week}, so nothing is checked then. ` : `Nothing is checked in hours without a row${week && ', on weekdays ' + week}${weekend && ', on weekends ' + weekend}. `;
    return `Now: ${speedName(s.speedAt(Date.now())).toLowerCase()}. ${open}Where two rows overlap, the upper one counts. What came in while it was off alerts you when the next hours begin.`;
  }

  // ---- follow and watch --------------------------------------------------------------------------------
  /** @param more what else to show next to a name */
  function people(key, verb, undo, set, more = () => null) {
    const input = el('input', { type: 'text', placeholder: 'Username', 'aria-label': `${verb} someone`, spellcheck: false, 'data-key': 'add-' + key });
    const add = async (e) => {
      e.preventDefault();
      const name = input.value.trim().replace(/^@/, '');
      if (!Shell.isName(name)) return toast('That is not a username');
      input.value = '';
      await set(name, true);
    };
    return [s[key].length > 0 && el('ul.people', {}, s[key].map((name) => el('li', {}, name, more(name), el('button', { type: 'button', title: undo, 'aria-label': `${undo}: ${name}`, onclick: () => set(name, false) }, '✕')))),
      el('form.add', { onsubmit: add }, input, el('button', {}, verb))];
  }
  /** The page for followed people, searches and prices. */
  function follow() {
    const rhythms = [15, 30, 60, 180, 360, 720, 1440].map((v) => [v, speedName(v)]), often = (key, title, options) => row(title, '', select(title, options, s.number(key), (v) => Shell.save({ [key]: v })));
    const listings = s.searches.length || s.followed.length, posts = s.on('follow_forum') && s.followed.length;
    const searches = el('textarea', { rows: 3, value: s.searches.join('\n'), placeholder: 'thinkpad\ngift card -amazon', spellcheck: false, 'aria-label': 'Searches', 'data-key': 'searches',
      onchange: (e) => Shell.save({ searches: e.target.value.split('\n').map((l) => l.trim()).filter(Boolean).join('\n') }) });
    return [
      !s.alertsOn && el('p.warn', {}, 'Alerts are off, so none of this runs. Turn them on under ', el('a', { href: '#alerts' }, 'Alerts'), '.'),
      card(
        el('div.wide', {}, words('People you follow', 'You get an alert when they post a new listing. Click Follow on someone\'s profile, or add them here.'), people('followed', 'Follow', 'Unfollow', Shell.setFollowed)),
        flag('follow_forum', 'Their forum posts too', 'Alerts you when someone you follow starts a topic or writes in one. Comments on listings are not included.'),
        el('div.wide', {}, words('Watch for new listings', 'One search per line. All its words must appear, and a word with - in front must not.'), el('div', { style: 'margin-top:10px' }, searches)),
        flag('watch_prices', 'Price drops on my wishlist', 'Alerts you when something on your XmrBazaar wishlist gets cheaper.'),
      ),
      (listings || s.on('watch_prices')) && [heading('How often to look'), card(
        listings && often('listings_every', 'New listings', rhythms), posts && often('forum_every', 'Forum posts', rhythms), s.on('watch_prices') && often('prices_every', 'Wishlist prices', rhythms.slice(2)),
      ), note('This is part of the normal checks, so it is never more often than your alert speed.')],
    ];
  }

  // ---- themes ------------------------------------------------------------------------------------------
  const GEAR = 'M19.4 13a7.6 7.6 0 0 0 0-2l2-1.600-2-3.400-2.400 1a7.600 7.600 0 0 0-1.700-1L15 3.500h-4l-.4 2.500a7.600 7.600 0 0 0-1.700 1l-2.400-1-2 3.400 2 1.600a7.600 7.600 0 0 0 0 2l-2 1.600 2 3.400 2.400-1a7.600 7.600 0 0 0 1.700 1l.4 2.500h4l.4-2.500a7.600 7.600 0 0 0 1.700-1l2.400 1 2-3.400ZM13 15.200a3.200 3.200 0 1 1 0-6.400 3.200 3.200 0 0 1 0 6.400Z';
  function gear() {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    svg.setAttribute('viewBox', '1 0 24 24'); svg.setAttribute('aria-hidden', 'true');
    path.setAttribute('d', GEAR); path.setAttribute('fill', 'currentColor');
    svg.append(path);
    return svg;
  }
  /** Color schemes and scenes as small pictures of themselves. */
  function cards(list) {
    return el('div.themes', {}, list.map((t) => {
      const on = t.id === s.themeId, changed = t.changed && !t.copy;
      const box = el('div.theme' + (on ? '.on' : ''), { oncontextmenu: (e) => { e.preventDefault(); location.hash = 'theme-' + t.id; } },
        el('button', { type: 'button', 'aria-pressed': on, onclick: () => Shell.save({ theme: t.id }) }, el('span', {}, t.name + (changed ? '  •' : '')), el('div.bar', {}, el('i'), el('i'))),
        t.choices.length > 0 && el('button.gear', { type: 'button', title: `Change ${t.name}`, 'aria-label': `Change ${t.name}`, onclick: () => { location.hash = 'theme-' + t.id; } }, gear()));
      Shell.dress(t, box);
      box.style.setProperty('--ring', s.theme.color('text'));
      return box;
    }));
  }
  const resetAll = () => s.themes.some((t) => t.changed && !t.copy) && el('p', { style: 'margin-top:20px' }, button('Reset all themes', () =>
    dialog('Reset all of them?', el('p', {}, 'Everything you changed about any color scheme or scene goes away. Only the copies you saved stay.'), 'Reset', Shell.resetAllThemes)));
  /** The ones with a scene, or the ones that only change colors. Starts with the kind you use. */
  let scenes = null;
  /** One page with two halves. It opens on the half that your theme is from. */
  function themes() {
    const now = scenes ?? !!s.theme.season;
    return [
      el('div.halves', {}, [[false, 'Color schemes'], [true, 'Scenes']].map(([value, name]) => el('button', { type: 'button', 'aria-pressed': value === now, onclick: () => { scenes = value; draw(); } }, name))),
      now ? drawScenes() : schemes(),
    ];
  }
  /** Only colors. */
  function schemes() {
    const plain = s.themes.filter((t) => !t.season), groups = Object.keys(Shell.data.groups).filter((g) => plain.some((t) => t.group === g));
    const shown = groups.includes(group) ? group : groups.includes(s.theme.group) ? s.theme.group : groups[0];
    return [
      el('p', {}, 'These only change colors. Click one to use it, and its gear to change colors, corners and more. A dot marks the ones you changed.'),
      el('div.tabs', {}, groups.map((g) => el('button', { type: 'button', 'aria-pressed': g === shown, onclick: () => { group = g; draw(); } }, Shell.data.groups[g]))),
      cards(plain.filter((t) => t.group === shown)), resetAll(),
    ];
  }
  function drawScenes() {
    return [el('p', {}, 'Colors plus something going on behind and around the page. Click one to use it, and its gear to choose what shows. In your messages it stays behind the text. Orders and forms always stay clear.'), cards(s.themes.filter((t) => t.season)), resetAll()];
  }
  /** A picture from your computer as the background. It stays in this browser. */
  function ownPicture() {
    const file = el('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async () => {
      if (!file.files[0]) return;
      try { await Shell.savePicture(file.files[0]); toast('This is your background now'); } catch { toast('That picture could not be opened'); }
    } });
    const own = !!s.raw.picture;
    return row('Your picture', 'Any picture from this computer as the background, art of the game for example. A copy of it stays in this browser and is not part of a backup.',
      own && button('Remove', Shell.removePicture), button(own ? 'Change' : 'Choose a picture', () => file.click()), file);
  }
  /** The options of one theme, with a small preview. */
  function editTheme(id) {
    const t = s.themeOf(id), kind = t.season ? 'theme' : 'color scheme', change = (key, value) => Shell.changeTheme(t.id, key, value);
    const undo = (key) => key in t.changes && el('button.link', { type: 'button', onclick: (e) => { e.preventDefault(); change(key, null); } }, 'Undo');
    const preview = el('div.preview' + (t.changes.bar === 'accent' ? '.bar' : ''), { 'aria-label': 'Preview' },
      el('div.top', {}, el('em', {}, 'xmr'), 'bazaar', el('span', {}, t.name)),
      el('div.piece', {}, el('div', {}, el('b', {}, 'ThinkPad X220, coreboot'), el('small', {}, '0.35 XMR, by ', el('u', {}, '@seller'))), el('span.buy', {}, 'Buy')));
    Shell.dress(t, preview);
    const shade = ({ key, title, detail }) => {
      const now = t.color(key);
      return row(title, detail, undo(key), el('div.swatches', {},
        Shell.themes.picks(key, t.dark).map((c) => el('button', { type: 'button', style: 'background:' + c, title: c, 'aria-label': `${title} ${c}`, 'aria-pressed': c === now, onclick: () => change(key, c) })),
        el('input', { type: 'color', value: now.toLowerCase(), title: 'Any other color', 'aria-label': title + ', any color', onchange: (e) => change(key, e.target.value.toUpperCase()) })));
    };
    const option = (c) => (c.options
      ? row(c.title, c.detail, undo(c.key), select(c.title, c.options, t.chosen(c), (v) => change(c.key, v === t.usual(c) ? null : v)))
      : toggle(c.title, c.detail, t.chosen(c) !== 'off', (on) => change(c.key, on === (t.usual(c) !== 'off') ? null : on ? 'on' : 'off'), undo(c.key)));
    const own = t.choices.filter((c) => c.season && c.season !== 'weather'), weather = t.choices.filter((c) => c.season === 'weather');
    const name = el('input', { type: 'text', maxLength: 24, value: ('My ' + t.name).slice(0, 24), 'aria-label': 'Name', style: 'width:100%' });
    return [
      el('p', {}, el('a', { href: '#themes', onclick: () => { scenes = !!t.season; } }, 'All themes')),
      el('h1', {}, t.name), preview,
      t.id !== s.themeId && el('p', { style: 'margin-top:14px' }, button(`Use this ${kind}`, () => Shell.save({ theme: t.id }), true)),
      own.length > 0 && [heading('What shows'), card(t.season === 'lich' && ownPicture(), own.map(option))],
      heading('Snow and rain'), card(weather.map(option)),
      t.recolor && [heading('Colors'), card(Shell.themes.shades.map(shade)),
        heading('Text and shape'), card(t.choices.filter((c) => !c.season).map(option))],
      note('For bigger or smaller text, hold Ctrl and press + or -. The browser remembers it for each site.'),
      heading(`This ${kind}`),
      card(
        row('Save as a copy', 'Keeps the way it looks now under its own name, so you can have both.', button('Save a copy', () => dialog('Save as a copy', name, 'Save', async () => { location.hash = 'theme-' + (await Shell.copyTheme(t.id, name.value.trim() || 'My ' + kind)); }))),
        t.changed && row(`Reset this ${kind}`, t.copy ? `Back to the ${s.themeOf(t.base).name} it was copied from.` : 'Back to exactly how it came.', button('Reset', () => Shell.resetTheme(t.id))),
        t.copy && row('Delete this copy', `The ${kind} it was copied from stays.`, button('Delete', () => dialog(`Delete ${t.name}?`, el('p', {}, 'This cannot be undone.'), 'Delete', async () => { await Shell.deleteCopy(t.id); scenes = !!t.season; location.hash = 'themes'; }))),
      ),
    ];
  }

  // ---- people --------------------------------------------------------------------------------------------
  function editNote(old) {
    const text = el('textarea', { rows: 3, value: old.text, 'aria-label': 'Your note' }), kind = select('Kind of note', Object.entries(Shell.KINDS), old.kind || 'plain', (v) => { old = { ...old, kind: v }; });
    dialog('Your note on ' + old.name, el('div', {}, text, el('p', { style: 'margin:12px 0 0' }, kind)), 'Save', () => Shell.setNote(old.name, text.value, old.kind || 'plain'));
  }
  /** The same boxes as on the site. Someone new starts with all of them ticked. */
  function editHidden(name) {
    const now = s.placesHidden(name);
    let picked = [], main = null;
    const boxes = Shell.placeBoxes(now.length ? now : Shell.PLACES.map((p) => p.id), (ticked) => { picked = ticked; if (main) main.disabled = !ticked.length; });
    main = dialog(now.length ? `Hiding ${name}` : `Hide ${name}?`, el('div', {}, el('p', {}, 'Untick what you still want to see. They are not told.'), boxes), now.length ? 'Save' : 'Hide', () => Shell.setHidden(name, picked)).querySelector('.buttons').lastChild;
  }
  /** Hidden and followed people, and your notes. */
  function persons() {
    const notes = Object.values(s.notes).sort((a, b) => a.name.localeCompare(b.name));
    return [
      card(
        el('div.wide', {}, words('Hidden people', 'They disappear from this browser, everywhere or only in the places you pick. They are not told, and they can still see and message you. Click Hide on someone\'s profile, or add them here.'),
          s.hidden.length > 1 && el('p', { style: 'margin:12px 0' }, button('Show everyone again', () => dialog(`Show all ${s.hidden.length} people again?`,
            el('p', {}, 'You see everything they write and sell again, and this list is empty afterwards. There is no undo, so you would have to hide each of them again.'), 'Show everyone', Shell.unhideAll))),
          people('hidden', 'Hide', 'Show again', (name, on) => (on ? editHidden(name) : Shell.setHidden(name, [])),
            (name) => el('button.where', { type: 'button', title: 'Change what is hidden', 'aria-label': `What is hidden of ${name}: ${Shell.hidingSummary(s.placesHidden(name))}`, onclick: () => editHidden(name) }, Shell.hidingSummary(s.placesHidden(name))))),
        flag('show_people', 'Follow, hide and note on profiles', 'Puts these buttons and your private note right on people\'s profiles and beside the seller of a listing. In a chat they are behind the ⋯ next to the name. They are always there when you right click a username.'),
        flag('link_mentions', 'Link @names', 'Turns @names into links to their profile, in forum posts, comments, reviews, listings and chats. Your own name is highlighted.'),
        flag('hide_flagged', 'Hide comments from flagged people', 'On listings: comments by people the site itself marks with a warning badge.'),
      ),
      heading('Private notes'),
      card(
        flag('show_notes', 'Private notes on people', 'A memo about someone that only you can read, like "paid late". A small icon next to their name reminds you: a check for good, an exclamation mark for careful, a cross for avoid, a robot for AI accounts. Click the icon to read the note.'),
        notes.length > 0 && el('div.wide', {}, notes.map((n) => el('div.item', {}, el('div', {}, el('b', {}, n.name + Shell.kindText(n)), n.text),
          el('button.link', { type: 'button', onclick: () => editNote(n) }, 'Change'), el('button.link', { type: 'button', onclick: () => dialog(`Delete your note on ${n.name}?`, el('p', {}, 'This cannot be undone.'), 'Delete', () => Shell.setNote(n.name, '', 'plain')) }, 'Delete')))),
      ),
    ];
  }

  // ---- pages and chats ------------------------------------------------------------------------------------
  const PHOTOS = [['dark', 'Our set, dark'], ['light', 'Our set, light'], ['cameras', 'AilliA\'s images only'], ['cameras_dark', 'AilliA\'s images only, dark'], ['site', 'The site\'s gray picture']];
  /** A few of the pictures from the set you picked. */
  function drawings() {
    const look = /dark/.test(s.noPhoto) ? 'night' : 'light', camera = (n) => `camera_${n}_${look}.webp`;
    return /cameras/.test(s.noPhoto) ? [1, 2, 3, 4, 5, 6, 7].map(camera) : [camera(1), ...['hire', 'work', 'business', 'auction', 'rent', 'xmr'].map((kind, i) => `${kind}_${1 + i % 4}_${look}.svg`)];
  }
  const listings = () => [
    card(
      flag('hide_gone', 'Hide sellers gone for 30 days', 'In lists and search: listings of sellers who have not been online for 30 days. Looks up each seller once while you scroll.'),
      flag('hide_old', 'Hide listings older than 30 days', 'In lists and search, by the date they were posted. Reads those dates once. Boosted listings stay.'),
    ),
    heading('Listings without a photo'),
    card(
      row('Show instead of the gray picture', 'A drawing for each kind of listing, another one every time a page loads. It has its own setting, so it does not change with your theme. An offer you open stays as it is.',
        select('Listings without a photo', PHOTOS, s.noPhoto, (v) => Shell.save({ no_photo: v }))),
      s.noPhoto !== 'site' && el('div.wide.drawings', {}, drawings().map((name) => el('img', { src: `photos/${name}`, alt: '' }))),
    ),
    note('The cameras are artwork by AilliA, whose placeholder images inspired all of this. The other drawings are our own.'),
    heading('On the homepage, hide'),
    card(
      flag('hide_banner', 'Banner', 'The artwork and sponsor at the top.'),
      flag('hide_categories', 'Shop with Monero and the category icons', 'The heading "Shop with Monero" and the rows of icons under it.'),
      flag('hide_buttons', 'Buy & Sell, Map and Forum buttons', 'The row of buttons under the icons. All three are in the menu of the site as well.'),
      flag('hide_ad', 'Ad line under the buttons', 'The one line of text there, whoever advertises in it.'),
      flag('hide_featured', 'Featured section', 'The block with listings that sellers paid to boost. They still show in search.'),
      flag('hide_subtitles', 'Lines under the headings', 'The small lines under the headings, like "Buy and sell products and services peer-to-peer with Monero".'),
    ),
    heading('Writing'),
    card(
      flag('tall_box', 'Bigger writing box', 'The box you write in opens tall and grows with your text, for new forum posts, replies, edits and listings. Comments grow too. Off keeps the site\'s small box.'),
      flag('keep_drafts', 'Keep drafts', 'Half written forum posts and listings come back when you open the same form again, even after closing the browser. They stay on this computer for two weeks at most.'),
      flag('keep_photos', 'Keep listing photos', 'When you create a listing: tells you what is missing before you publish, and puts your photos back if the site refuses the listing.'),
    ),
    heading('Forum'),
    card(
      row('Search the forum', 'Every topic and post, copied to this computer once. What you search for never leaves the browser.', button('Open', () => chrome.runtime.sendMessage({ forum: 'open' }))),
      flag('forum_search', 'Forum search button', 'At the top of forum pages. The search is also in the parrot menu.'),
      flag('quiet_votes', 'Vote and subscribe in place', 'The page stays where it is, and only the numbers change. Votes on listings too. Off loads the whole page again after each press, like the website.'),
      flag('post_links', 'Links on post numbers', 'Click the #123 in the corner of a forum post to open that post\'s own address. Hold the mouse button on it to copy the link.'),
      flag('forum_daily', 'Update the forum search daily', 'Gets new posts once a day while the browser runs, so the search is ready when you open it. Off gets them when you open the search.'),
    ),
    heading('Trollbox'),
    card(flag('trollbox_full', 'Open the trollbox fullscreen', 'As soon as you open it. Off opens it small, and the arrows in its top bar make it fill the window. Esc makes it small again.')),
  ];
  /** Saved replies, and what the messenger does. */
  function messages() {
    const list = s.replies, save = (all) => Shell.save({ replies: JSON.stringify(all) });
    const edit = (i) => {
      const text = el('textarea', { rows: 4, value: i === null ? '' : list[i], placeholder: 'Yes, still available. Ships within 2 days.', 'aria-label': 'Reply' });
      dialog(i === null ? 'New saved reply' : 'Change reply', text, 'Save', () => { const t = text.value.trim(); if (!t) return false; return save(i === null ? [...list, t] : list.map((r, k) => (k === i ? t : r))); });
    };
    return [
      card(
        flag('reconnect', 'Reconnect chats', 'When the messenger or trollbox loses its connection, it comes back by itself once you use the page again. Off works like the website.'),
        flag('read_now', 'Clear the red dot for messages you read', 'The website does not report messages that arrive while their chat is open, so the red dot can stay after you read them. With this on they are reported as read, and the dot goes away once nothing is unread.'),
        flag('show_replies', 'Saved replies button', 'Above the message box in a chat. Click it to fill in a message you wrote before. You still press send yourself.'),
        s.on('show_replies') && el('div.wide', {}, list.map((r, i) => el('div.item', {}, el('div', {}, r), el('button.link', { type: 'button', onclick: () => edit(i) }, 'Change'), el('button.link', { type: 'button', onclick: () => save(list.filter((_, k) => k !== i)) }, 'Delete'))),
          button('Add a reply', () => edit(null))),
        flag('clear_button', 'Clear all button', 'At the top of the list that opens at the bell. Marks everything in it as read on the site.'),
        flag('partial_copy', 'Copy part of an order note', 'When someone leaves a note on an order, the website always copies all of it. With this on, select only the part you need, like a tracking number. Addresses and codes that stand alone, and encrypted messages, are still copied whole.'),
        flag('access', 'Names for screen readers', 'Reads out the messenger\'s buttons, chats and messages by name. You notice nothing otherwise.'),
      ),
      note('Instant messages and auto reply only work in the Android app.'),
    ];
  }

  // ---- dev -----------------------------------------------------------------------------------------------------
  /** For looking under the hood: the switch for your account, the small texts and the log. */
  function dev() {
    const tell = (key, title, detail) => flag('tell_' + key, title, detail);
    return [
      heading('Your account'),
      card(toggle('Keep every feature that touches my account off', 'If you would rather not have this extension do anything with your account. No alerts about messages and orders, no reconnecting chats, nothing read or sent with your login. You can still enjoy better browsing: themes, hiding people, notes, old listings, drafts, the forum search and alerts for people and listings you follow.', s.accountOff,
        (on) => Shell.save({ account_off: on || null }))),
      s.accountOff && note('What this turns off is dimmed in the other settings, and comes back the way you had it.'),
      heading('Show what the extension is doing'),
      note('Each puts a short line at the bottom left of the page when it happens, so you can see what helps you. They only say how many and what, never a name or a text.'),
      card(
        tell('reconnect', 'Chats that got reconnected', 'When the site closed the connection of the messenger or the trollbox, and the extension opened it again.'),
        tell('read', 'Messages reported as read', 'When the extension told the site that you read a chat, so the red dot can go.'),
        tell('hidden', 'What is hidden on a page', 'How many things by people you hide, and how many stale listings.'),
        tell('votes', 'Votes and subscriptions', 'When one was sent without loading the page again.'),
        tell('drafts', 'Drafts that came back', 'When a form you left half written was filled in again.'),
        tell('photos', 'Listings without a photo', 'How many got a drawing.'),
        tell('checks', 'Checks', 'When a check for news ran, and what it found.'),
      ),
      log(),
    ];
  }

  // ---- backup and about --------------------------------------------------------------------------------------
  function backup() {
    const file = el('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async () => {
      const picked = file.files[0];
      file.value = '';
      if (!picked) return;
      let values;
      try { values = Shell.readBackup(picked.size < 5e6 ? await picked.text() : ''); } catch (e) { return toast(e.message); }
      dialog('Restore this backup?', el('p', {}, 'It replaces everything set up here now: themes, hidden people, people you follow, notes, saved replies and alerts. Your login and messages stay as they are.'), 'Restore', async () => { await Shell.save(values); toast('Restored'); });
    } });
    const save = () => {
      const now = new Date(), day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
      const link = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify(Shell.backup(s), null, 2)], { type: 'application/json' })), download: `xmrbazaar-shell-backup-${day}.json` });
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    };
    return [
      el('p', {}, 'The Android app and this extension use the same file. Save a backup in one and restore it in the other to take everything along. After that, each keeps its own settings.'),
      card(
        row('Save a backup', 'One file with your themes, hidden people, people you follow, notes, saved replies and alert settings, because removing the extension deletes them. Your notes can be read in it, so keep it private. Your login and the messenger\'s recovery code are not in it.', button('Save', save)),
        row('Restore a backup', 'Pick a file you saved here or in the app.', button('Choose a file', () => file.click()), file),
      ),
    ];
  }
  const RELEASES = 'https://github.com/SoulReaver-SS/xmrbazaar-shell/releases/latest', mine = chrome.runtime.getManifest().version;
  /** Remembers it, so this page opens again afterwards. */
  async function restart() {
    await chrome.storage.local.set({ state_restarting: true });
    chrome.runtime.reload();
  }
  /** Loaded by hand, an extension has no way to replace its own files, but it can see that you did. */
  async function watchFiles() {
    const there = async () => { try { return (await (await fetch(chrome.runtime.getURL('manifest.json'), { cache: 'no-store' })).json()).version; } catch (e) { return ''; } };
    if (location.hash !== '#about' || !s.raw.state_version) return;
    const found = await there();
    if (!found || found === mine) return;
    await new Promise((done) => setTimeout(done, 4000)); // the other files may still be on their way
    if ((await there()) === found) await restart();
  }
  const about = (newer = s.raw.state_version) => [
    el('p', {}, `XmrBazaar Shell++ for ${FIREFOX ? 'Firefox' : 'Brave and Chrome'}, version ${chrome.runtime.getManifest().version}, alpha. Unofficial, not made by or affiliated with XmrBazaar.`),
    el('p.warn', {}, 'This is an alpha. Most of it was tested many times by automated tests, and the basics by hand. What nobody has tried with a real account, order or listing says automated tests only. Keep the site\'s own alerts on for what matters. Check the code yourself and use it at your own risk. We take no responsibility for anything that goes wrong.'),
    el('p', {}, el('a', { href: 'https://github.com/SoulReaver-SS/xmrbazaar-shell', target: '_blank' }, 'Check the code on GitHub'), ', where every feature is explained too.'),
    el('p', {}, 'Automated tests only, in front of a description, means that nobody has tried it with a real account, order or listing yet.'),
    heading('Updates'),
    s.raw.state_updated === mine && el('p', {}, `Updated to version ${mine}. Now reload the XmrBazaar pages you have open.`),
    card(
      row(newer ? `Version ${newer} is out` : 'Check for updates', `You have ${mine}.`, button('Check', async (e) => {
        e.target.disabled = true;
        toast(await chrome.runtime.sendMessage({ version: true }));
        e.target.disabled = false;
      }), newer && button('See what is new', () => open(RELEASES)), newer && FIREFOX && button('Install', () => open(s.raw.state_version_link), true)),
      FIREFOX && row('New versions come by themselves', 'Firefox looks about once a day on GitHub, where they are published, and installs them. GitHub sees your internet address then, but nothing about you or your account. To stop that, click the gear on the add-ons page, or open this extension there and set Allow automatic updates to Off.'),
      ...(newer && !FIREFOX ? [
        row('1. Download', 'Saves xmrbazaar-shell-brave.zip from GitHub.', button('Download', () => { location.href = RELEASES + '/download/xmrbazaar-shell-brave.zip'; }, true)),
        row('2. Replace the files', 'In the zip is a folder named xmrbazaar-shell-brave. Copy it over the one you loaded this extension from, and let it replace the files. Details on the extension\'s card shows where that is.',
          button('Show me where', () => chrome.tabs.create({ url: 'chrome://extensions/?id=' + chrome.runtime.id }))),
        row('3. Restart', 'Happens by itself once the new files are there, while this page is open. Your settings stay.', button('Restart', restart)),
      ] : []),
      !FIREFOX && flag('new_version', 'Tell me when a new version is out', 'Asks GitHub once a day, where the versions are published, and alerts you once about each new one. Nothing gets installed by itself. GitHub sees your internet address then, but nothing about you or your account. Turned off, the extension only talks to xmrbazaar.com, unless you press Check.'),
    ),
    heading('Artwork in the themes'),
    ['Anonymous: the emblem by Kephir and the mask by Clipart Guru, both public domain.', 'Mr. Robot: the logo of the show, a trademark of USA Network.', 'Silk Road: the camel, traced from a court exhibit of the US government.',
      'Onion routing: the Tor onion by The Tor Project, Inc., CC BY 3.0 US, a trademark of theirs.',
      'Lich Witch: drawn for this extension, inspired by Path of Exile 2 by Grinding Gear Games. No art of the game is included.',
      'Hacker Manifesto: the text is by The Mentor, 1986.', 'Cypherpunk 1993: drawn after the screens of PGP 2 by Philip Zimmermann, with a line from A Cypherpunk\'s Manifesto by Eric Hughes.',
      'Sovereign Individual: drawn after Wanderer above the Sea of Fog by Caspar David Friedrich, 1818.', 'LocalMonero: a tribute to the site that closed in 2024, its logo drawn again.', 'None of them is involved in this extension or endorses it.'].map((t) => el('p', {}, t)),
  ];

  // ---- the page itself ------------------------------------------------------------------------------------------
  const PAGES = {
    alerts: ['Alerts', alerts, () => (!s.alertsOn ? 'Off' : s.native && s.raw.state_push && !s.raw.state_push.trouble ? 'Native notifications' : s.on('by_schedule') ? 'By the hour. Now: ' + speedName(s.speedAt(Date.now())).toLowerCase() : speedName(s.allDay))],
    follow: ['Follow and watch', follow, () => [many(s.followed.length, 'person', 'people'), many(s.searches.length, 'search', 'searches'), s.on('watch_prices') && 'wishlist prices'].filter(Boolean).join(', ') || 'New listings, forum posts, prices'],
    themes: ['Themes', themes, () => s.theme.name + (s.theme.season ? ', with a scene' : ', a color scheme'), true],
    people: ['People', persons, () => [s.hidden.length && s.hidden.length + ' hidden', many(Object.keys(s.notes).length, 'note', 'notes')].filter(Boolean).join(', ') || 'Hide people, private notes', true],
    listings: ['Listings and pages', listings, () => 'Hide old listings, forum search'],
    messages: ['Chats and orders', messages, () => 'Saved replies, reconnect'],
    backup: ['Backup', backup, () => 'Take it to or from your phone', true],
    dev: ['Dev', dev, () => (s.accountOff ? 'Your account is left alone' : s.raw.keep_log ? 'Log is on' : 'Account switch, log'), true],
    about: ['About', about, () => (s.raw.state_version ? `Version ${s.raw.state_version} is out` : 'Version ' + chrome.runtime.getManifest().version)],
  };
  const SITE = { origins: ['https://xmrbazaar.com/*'] };
  let drawn = '', allowed = true;
  /** Builds the whole page again after each change, and puts the focus and the scroll position back. */
  function draw() {
    const hash = location.hash.slice(1).replace('schemes', 'themes'), editing = hash.startsWith('theme-') && s.themes.some((t) => t.id === hash.slice(6)) ? hash.slice(6) : '';
    const page = editing ? 'themes' : hash in PAGES ? hash : 'alerts';
    Shell.dress(s.theme);
    document.title = PAGES[page][0] + ' - XmrBazaar Shell++';
    const nav = $('nav').scrollTop, focus = document.activeElement?.dataset?.key;
    $('nav').replaceChildren(el('header', {}, el('img', { src: 'icons/128.png', alt: '' }), el('span', {}, 'XmrBazaar Shell++', el('small', {}, 'Unofficial alpha'))),
      ...Object.entries(PAGES).map(([id, [title, , state, gap]]) => el(gap ? 'a.gap' : 'a', { href: '#' + id, ...(id === page ? { 'aria-current': 'page' } : {}) }, title, el('small', {}, state()))));
    $('nav').scrollTop = nav;
    // The switch or list you just used stays in place, and keeps the keyboard focus.
    const main = $('main'), spots = () => [...main.querySelectorAll('button, input, select, textarea, a')], at = spots().indexOf(document.activeElement), same = drawn === hash;
    main.replaceChildren(...[!allowed && card(row('Not allowed on xmrbazaar.com', 'Firefox keeps this extension away from the site, so nothing here works.', button('Allow', () => chrome.permissions.request(SITE), true))),
      editing ? [] : el('h1', {}, PAGES[page][0]), editing ? editTheme(editing) : PAGES[page][1]()].flat(9).filter(Boolean));
    if (same && at >= 0) (focus ? main.querySelector(`[data-key="${focus}"]`) : spots()[at])?.focus({ preventScroll: true });
    if (!same) { scrollTo(0, 0); if (drawn) main.focus({ preventScroll: true }); }
    drawn = hash;
  }
  /** Something changed, here or in another tab. */
  async function again() {
    s = await Shell.load();
    // Never while you are typing. Leaving the field saves it, and that draws the page.
    const typing = document.activeElement;
    if ($('main').contains(typing) && /^(TEXTAREA|INPUT)$/.test(typing.tagName) && /text/.test(typing.type) && typing.value !== typing.defaultValue && typing.value) return;
    draw();
  }
  chrome.storage.onChanged.addListener((changes) => { if (Object.keys(changes).some((k) => !k.startsWith('state_') || ['state_line', 'state_version', 'state_push', 'state_pushes'].includes(k))) again(); });
  addEventListener('hashchange', draw);
  if (!FIREFOX) setInterval(watchFiles, 3000);
  else {
    // In Firefox you can take the site away from an extension, on the add-ons page. Without it nothing works.
    const look = async () => { allowed = await chrome.permissions.contains(SITE); again(); };
    chrome.permissions.onAdded.addListener(look);
    chrome.permissions.onRemoved.addListener(look);
    look();
  }
  draw();
})();
