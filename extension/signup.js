// Signs this browser up for XmrBazaar's own notifications, the way the site's own pages would. The site wants its session token
// for that, which only its pages know. So parser.html opens one of them in a frame nobody sees, and this file runs on both
// sides of it. The token stays inside the frame. Out of it comes only whether you are logged in, whether you have push turned
// on in your account, an id for your account, and what the site's push server answered. The frame is not allowed to run any
// script of the site.
(function () {
  'use strict';
  const SITE = 'https://xmrbazaar.com', HOME = new URL(chrome.runtime.getURL('')).origin;

  // ---- in the frame -----------------------------------------------------------------------------------
  if (location.origin === SITE) {
    if (window.top === window || window.parent !== window.top || location.ancestorOrigins[0] !== HOME) return;
    const ask = async ({ action, subscription, who }) => {
      const code = [...document.scripts].map((x) => x.textContent).find((t) => /pwa_globals\s*=/.test(t)) || '', at = code.search(/pwa_globals\s*=/);
      if (at < 0) return { found: false };
      const value = (name) => ((code.slice(at).match(new RegExp(name + `\\s*:\\s*['"]([^'"]*)['"]`)) || [])[1] || '').replace(/[^\w\-+=/]/g, '');
      const me = { found: true, who: value('user_guid'), guest: ['', 'guest'].includes(value('user_guid')), enabled: value('push_enabled') === 'enabled' };
      // Never signs up somebody else, should another account be logged in by now.
      if (!action || me.guest || me.who !== who || !(me.enabled || action === 'unsubscribe')) return me;
      const body = new URLSearchParams({ action, subscription, user_guid: me.who, session_name: value('session_name'), session_token: value('session_token'), date: Math.round(Date.now() / 1000) });
      try {
        const r = await fetch('/api/push', { method: 'POST', body, signal: AbortSignal.timeout(20000) });
        return { ...me, done: r.ok, status: r.status, text: (await r.text().catch(() => '')).slice(0, 2000) };
      } catch { return { ...me, done: false, status: 0 }; }
    };
    window.addEventListener('message', async (e) => { if (e.source === window.parent && e.origin === HOME && e.data) window.parent.postMessage({ said: await ask(e.data) }, HOME); });
    window.parent.postMessage('ready', HOME);
    return;
  }

  // ---- in parser.html ---------------------------------------------------------------------------------
  /** @param push {action: 'register', 'ping', 'test', 'unsubscribe', or '' to only look, subscription, who: the account it is for} */
  Shell.work.push = ({ push }) => new Promise((done) => {
    const frame = document.createElement('iframe'), end = (answer) => { removeEventListener('message', hear); clearTimeout(late); frame.remove(); done(answer); };
    const hear = (e) => {
      if (e.source !== frame.contentWindow || e.origin !== SITE) return;
      if (e.data === 'ready') frame.contentWindow.postMessage(push, SITE);
      else if (e.data?.said) end(e.data.said);
    };
    const late = setTimeout(end, 25000, { found: false });
    addEventListener('message', hear);
    frame.setAttribute('sandbox', 'allow-same-origin'); // no scripts
    frame.src = SITE + '/about/';
    document.body.append(frame);
  });
})();
