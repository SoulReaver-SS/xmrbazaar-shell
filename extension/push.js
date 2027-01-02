// Native notifications: XmrBazaar's own push, received by this extension. Only in Chromium, Firefox has no push for extensions.
//
// The site has a push server, but its service-worker.js, which should receive what that sends, never starts because of a stray
// semicolon. So this does that file's part. What arrives is only the signal to look: a normal check then finds out who wrote
// and what. The checks by the clock go on as a backup, less often, see pace() and look() in background.js.
//
// state_push: {who: id of your account on the site, since, asked: when this last talked to the push server, trouble: null, or one of
//   'site' its page did not load as expected, 'login' logged out, 'off' push is off in your account, 'browser' the browser
//   does not allow it, 'refused' the push server did not take it}
// state_pushes: {came: how many arrived, whatever they were about, last: when something last arrived, pushed: how many alerts that led to, missed: how many only the backup found}
// state_found, from background.js: {at, count: what a check last found, missed: whether that was a backup check, open: how many of
//   those a push may still be on its way for}
'use strict';
const PUSH_KEY = 'BIr-vsCZ5A2ZayK5A3J_RcVKLmaqk_Dx8gn7nlXft4fsc74M-h2W9NWYpnvb36NZbUm9jkgdD-3gy3UufxgXpnU'; // public, from the site's file
const SIGN_UP_AGAIN = 15 * 60000, TOLD_ALREADY = 10 * 60000, SURE_AFTER = 60000, GREETING = 60000, NO_PUSHES = { came: 0, last: 0, pushed: 0, missed: 0 };

Shell.push = {
  /** Google can refuse what is sent to an address that it gave out only a moment ago, with "410, unsubscribed or expired". The
   *  site greets you the moment you sign up, and a push server that hears 410 usually forgets the address for good. So let a
   *  new address rest first, and sign up once more at a later check to be sure. In milliseconds. */
  settle: 15000,
  /** Whether it is on and nothing is wrong. */
  async signedUp(s) {
    const push = s.native && (await state('push'));
    return !!push && !!push.who && !push.trouble;
  },
  /** Whether looking by the clock can wait. Not while the messenger is open in a tab: the site sends nothing about messages then. And not in
   *  JavaScript-free mode, which can't renew the sign-up. */
  async works(s) { return !s.on('js_free') && (await this.signedUp(s)) && !(await this.messengerTab()); },
  messengerTab: async () => (await chrome.tabs.query({ url: SITE + '/messenger/*', discarded: false })).length > 0,
  /**
   * Tells the site that this browser is still here, or signs it up when it is not: the site forgets everyone when its push
   * server restarts, and its own pages renew it every hour. That opens a page with your login too, so not more often than
   * needed. Does nothing while the last time is recent enough.
   */
  async renew(s) {
    if (!s.native || s.on('js_free')) return; // signup.js is a script on a page of the site too
    if (this.signing) return this.signing; // two at once would sign up twice, and the site would greet you twice
    const { asked = 0, trouble, sure } = (await state('push')) || {};
    if (Date.now() - asked >= (trouble ? SIGN_UP_AGAIN : !sure ? SURE_AFTER : (Math.max(60, s.number('backup_every') || RENEW_ALONE) - 5) * 60000)) await this.signUp();
  },
  signing: null,
  greeted: 0, // when the site last got this browser's address. It greets you then, which says nothing about real news.
  /** One at a time. @param test has the site send its test notification */
  async signUp(test = false) {
    while (this.signing) await this.signing.catch(() => {});
    return (this.signing = this.enroll(test).finally(() => { this.signing = null; }));
  },
  async enroll(test) {
    const before = (await state('push')) || {}, since = before.since || Date.now();
    let sure = !!before.sure;
    const end = async (who, trouble, detail) => { await remember({ push: { who, since, asked: Date.now(), trouble, detail, sure } }); await Shell.log(`sign-up: ${trouble ? `trouble, ${trouble} ${Shell.clean(detail)}` : 'fine'}`); };
    const ask = async (push) => {
      const said = (await askReader({ push })) || { found: false };
      await Shell.log(`sign-up: ${!said.found ? 'the page of the site did not load as expected' : said.guest ? 'logged out' : !said.enabled ? 'push is off in the account' : 'status' in said ? `sent "${push.action}", the site's push server said ${said.status}: ${Shell.clean(said.text) || '(nothing)'}` : 'nothing sent yet, the account was only looked at'}`);
      return said;
    };
    if (test) await remember({ push_test: Date.now() }); // so that it shows, whatever came before
    let mine = await self.registration.pushManager.getSubscription();
    const action = !mine || !before.who ? '' : test ? 'test' : sure ? 'ping' : 'register';
    if (action === 'register') this.greeted = Date.now();
    let me = await ask({ action, subscription: JSON.stringify(mine), who: before.who });
    if (!me.found) return end(before.who, 'site');
    if (me.guest) return end(before.who, 'login');
    if (!me.enabled) return end(before.who, 'off');
    if (mine && me.who !== before.who) { await mine.unsubscribe(); mine = null; } // for another account it has to be another address
    if (me.done && action === 'register') sure = true;
    if (!mine) {
      try {
        mine = await this.subscribe();
        await Shell.log('sign-up: the browser gave a new address');
      } catch (e) { return end(null, 'browser', String(e.message || e).slice(0, 200)); }
      sure = false;
      await pause(this.settle);
      if (!(await Shell.load()).native) return void (await mine.unsubscribe()); // you turned it off meanwhile, so the site never hears of it
      await remember({ push: { who: me.who, since, asked: Date.now(), trouble: 'site' } }); // before the site hears of it, because it greets you with a first notification at once
      this.greeted = Date.now();
      me = await ask({ action: 'register', subscription: JSON.stringify(mine), who: me.who });
    }
    if (me.done) return end(me.who, null);
    if (!me.status) return end(me.who || before.who, 'site'); // no answer at all. A ping signs up as well, so the address stays good.
    await mine.unsubscribe();
    return end(null, 'refused', me.status);
  },
  /** An extension may ask for push that shows nothing by itself. An older browser only knows the other kind. */
  subscribe() {
    const to = self.registration.pushManager, how = (userVisibleOnly) => ({ userVisibleOnly, applicationServerKey: PUSH_KEY });
    return to.subscribe(how(false)).catch((e) => { if (/push service/i.test(e.message)) throw e; return to.subscribe(how(true)); });
  },
  /** You turned it on or off. */
  async set(on) {
    await Shell.save({ native_push: on || null });
    if (on) {
      await remember({ pushes: null });
      await this.signUp();
      await check('push'); // what is there already did not come too late
    } else {
      while (this.signing) await this.signing.catch(() => {}); // or it would leave an address behind
      const mine = await self.registration.pushManager.getSubscription(), { who } = (await state('push')) || {};
      if (mine && who) await askReader({ push: { action: 'unsubscribe', subscription: JSON.stringify(mine), who } });
      await mine?.unsubscribe();
      await remember({ push: null, pushes: null });
    }
    await closeReader();
    await plan();
  },
  /** Something arrived. The site says little in it, so the check says the rest. */
  async arrived(event) {
    const s = await Shell.load(), { who } = (await state('push')) || {}, now = Date.now();
    if (!s.native) return Shell.log('push: left alone, native notifications are off');
    const count = async (values) => remember({ pushes: { ...(await state('pushes', NO_PUSHES)), ...values } });
    let said = {};
    try { said = event.data.json() || {}; } catch (e) { await Shell.log(`push: could not be read, ${event.data ? event.data.arrayBuffer().byteLength : 0} bytes, ${e.name}`); }
    const to = String(said.data?.recipient ?? ''), link = String(said.data?.link || ''), title = String(said.title ?? ''), body = String(said.body ?? '');
    const text = [title === 'XmrBazaar' ? '' : title, body].filter(Boolean).join(': ').slice(0, 500);
    // Maybe for an account that was logged in before. A look costs little, but its words are not for you.
    const other = !!to && !!who && to !== String(who);
    // About no page in particular, right after a sign-up.
    const greeting = !other && now - this.greeted < GREETING && now - (await state('push_test', 0)) > GREETING && ['', '/'].includes(link.replace(SITE, ''));
    if (!greeting) await count({ came: ((await state('pushes', NO_PUSHES)).came || 0) + 1, last: now });
    await tell('push', 'The site sent a native notification.');
    await Shell.log(`push: arrived for ${!to ? 'nobody in particular' : other ? `ANOTHER account than the one signed up (${to.length} characters, yours has ${who.length})` : 'this account'}, about ${link ? Shell.pageOf(link) : 'no page'}, ` +
      `${title.length} and ${body.length} characters of text, fields: ${[...Object.keys(said), ...Object.keys(said.data || {}).map((k) => 'data.' + k)].join(' ')}`);
    if (greeting) {
      await Shell.log('push: the site\'s greeting, so not counted');
      // Shown once, so you see that something can arrive. A second sign-up soon after brings another one.
      if (text && now - ((await state('push'))?.since || 0) < 60000) await show(s, 'push:' + now, 'XmrBazaar', text, SITE + '/');
      return;
    }
    if (s.on('by_schedule') && !s.speedAt(now)) return Shell.log('push: these are hours without alerts'); // the first check after them finds it
    if (running) await running;
    for (const wait of [0, 4000]) { // in case the site sent it before its pages know of it
      await pause(wait);
      await check('push');
      const found = await state('found', { at: 0, count: 0 }), { pushed } = await state('pushes', NO_PUSHES);
      if (found.at >= now) {
        await count({ pushed: pushed + found.count });
        await afterVisit(s);
        return Shell.log(`push: the check found ${found.count} new`);
      }
    }
    const found = await state('found', { at: 0, open: 0 }), testing = now - (await state('push_test', 0)) < 60000;
    if (!testing && found.open > 0 && now - found.at < TOLD_ALREADY) { // a check was quicker, or one before this found both
      const { pushed, missed } = await state('pushes', NO_PUSHES);
      if (found.missed) await count({ pushed: pushed + 1, missed: Math.max(0, missed - 1) });
      await remember({ found: { ...found, open: found.open - 1 } });
      return Shell.log('push: a check already told you about this');
    }
    if (other) return Shell.log('push: nothing new for you, so not shown');
    const header = (await state('full', 0)) >= now && (await state('header'));
    // The site is fine and says that nothing is new: you read this message already, or were told about this before.
    const known = (i) => i.link === link || link === SITE + '/notifications/';
    if (!testing && header && (link.startsWith(SITE + '/messenger') || header.items.some(known))) return Shell.log('push: nothing new on the site, so not shown');
    // Otherwise the check failed, or this is something its pages don't list, like the test. Then its own words have to do.
    await Shell.log(`push: ${testing ? 'the test you asked for' : 'the check could not tell more'}, ${text ? 'so its own words are shown' : 'and it says nothing'}`);
    if (text) await show(s, 'push:' + now, 'XmrBazaar', text, link.startsWith(SITE + '/') ? link : SITE + '/notifications/');
  },
};
self.addEventListener('push', (event) => event.waitUntil(Shell.push.arrived(event).then(plan)));
