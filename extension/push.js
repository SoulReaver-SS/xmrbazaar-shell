// Native notifications: XmrBazaar's own push, received by this extension. Only in Chromium, Firefox has no push for extensions.
//
// The site has a push server, but its service-worker.js, which should receive what that sends, never starts because of a stray
// semicolon. So this does that file's part. What arrives is only the signal to look: a normal check then finds out who wrote
// and what. The checks by the clock go on as a backup, less often, see pace() and look() in background.js.
//
// state_push: {who: id of your account on the site, since, asked: when this last talked to the push server, trouble: null, or one of
//   'site' its page did not load as expected, 'login' logged out, 'off' push is off in your account, 'browser' the browser
//   does not allow it, 'refused' the push server did not take it}
// state_pushes: {last: when something last arrived, pushed: how many alerts that led to, missed: how many only the backup found}
// state_found, from background.js: {at, count: what a check last found, missed: whether that was a backup check, open: how many of
//   those a push may still be on its way for}
'use strict';
const PUSH_KEY = 'BIr-vsCZ5A2ZayK5A3J_RcVKLmaqk_Dx8gn7nlXft4fsc74M-h2W9NWYpnvb36NZbUm9jkgdD-3gy3UufxgXpnU'; // public, from the site's file
const RENEW = 55 * 60000; // the site forgets everyone when its push server restarts, and its own pages also renew it every hour
const SIGN_UP_AGAIN = 15 * 60000, TOLD_ALREADY = 10 * 60000, NO_PUSHES = { last: 0, pushed: 0, missed: 0 };

Shell.push = {
  /** Whether it is on and nothing is wrong, so that looking by the clock can wait. */
  async works(s) {
    const push = s.native && (await state('push'));
    return !!push && !!push.who && !push.trouble;
  },
  /** Tells the site that this browser is still here, or signs it up when it is not. Does nothing while that is recent enough. */
  async renew(s) {
    if (!s.native) return;
    const { asked = 0, trouble } = (await state('push')) || {};
    if (Date.now() - asked >= (trouble ? SIGN_UP_AGAIN : RENEW)) await this.signUp();
  },
  /** @param test has the site send its test notification */
  async signUp(test = false) {
    const before = (await state('push')) || {}, since = before.since || Date.now();
    const end = (who, trouble, detail) => remember({ push: { who, since, asked: Date.now(), trouble, detail } });
    const ask = async (push) => (await askReader({ push })) || { found: false };
    if (test) await remember({ push_test: Date.now() }); // so that it shows, whatever came before
    let mine = await self.registration.pushManager.getSubscription();
    let me = await ask({ action: mine && before.who ? (test ? 'test' : 'ping') : '', subscription: JSON.stringify(mine), who: before.who });
    if (!me.found) return end(before.who, 'site');
    if (me.guest) return end(before.who, 'login');
    if (!me.enabled) return end(before.who, 'off');
    if (mine && me.who !== before.who) { await mine.unsubscribe(); mine = null; } // for another account it has to be another address
    if (!mine) {
      try {
        mine = await this.subscribe();
      } catch (e) { return end(null, 'browser', String(e.message || e).slice(0, 200)); }
      await end(me.who, 'site'); // before the site hears of it, because it greets you with a first notification at once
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
    let said = {};
    try { said = event.data.json(); } catch { /* nothing in it */ }
    if (!s.native || (who && said.data?.recipient && said.data.recipient !== who)) return; // for an account that was logged in before
    const count = async (values) => remember({ pushes: { ...(await state('pushes', NO_PUSHES)), ...values } });
    await count({ last: now });
    if (s.on('by_schedule') && !s.speedAt(now)) return; // hours without alerts. The first check after them finds it.
    if (running) await running;
    for (const wait of [0, 4000]) { // in case the site sent it before its pages know of it
      await pause(wait);
      await check('push');
      const found = await state('found', { at: 0, count: 0 }), { pushed } = await state('pushes', NO_PUSHES);
      if (found.at >= now) return count({ pushed: pushed + found.count });
    }
    const found = await state('found', { at: 0, open: 0 }), testing = now - (await state('push_test', 0)) < 60000;
    if (!testing && found.open > 0 && now - found.at < TOLD_ALREADY) { // a check was quicker, or one before this found both
      const { pushed, missed } = await state('pushes', NO_PUSHES);
      if (found.missed) await count({ pushed: pushed + 1, missed: Math.max(0, missed - 1) });
      return remember({ found: { ...found, open: found.open - 1 } });
    }
    const link = String(said.data?.link || ''), header = (await state('full', 0)) >= now && (await state('header'));
    // The site is fine and says that nothing is new: you read this message already, or were told about this before.
    const known = (i) => i.link === link || link === SITE + '/notifications/';
    if (!testing && header && (link.startsWith(SITE + '/messenger') || header.items.some(known))) return;
    // Otherwise the check failed, or this is something its pages don't list, like the test. Then its own words have to do.
    const text = [said.title === 'XmrBazaar' ? '' : said.title, said.body].filter((t) => typeof t === 'string' && t).join(': ').slice(0, 500);
    if (text) await show(s, 'push:' + now, 'XmrBazaar', text, link.startsWith(SITE + '/') ? link : SITE + '/notifications/');
  },
};
self.addEventListener('push', (event) => event.waitUntil(Shell.push.arrived(event).then(plan)));
