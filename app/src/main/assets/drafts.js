// Half written forum posts and listings come back, even after the app was closed. They stay in this
// app's page storage and go away once the site has taken the post, after two weeks, or when you
// throw them away.
//
// Expects prefs = {drafts: on unless false}.
(function () {
  'use strict';
  if (window.top !== window || window.__bazaarShellDrafts || prefs.drafts === false) return;
  window.__bazaarShellDrafts = true;
  var KEY = '__bazaarShellDraft:', SENT = '__bazaarShellDraftSent', KEEP = 14 * 86400000;
  if (!/^\/(forum(\/|$)|new-listing|edit-listing)/.test(location.pathname)) {
    // Somewhere else right after sending means that it went through.
    var gone = sessionStorage.getItem(SENT);
    if (gone) { localStorage.removeItem(KEY + gone); sessionStorage.removeItem(SENT); }
    return;
  }
  function read(key) { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } }
  // Typed text and choices. Never hidden fields, which carry the site's form tokens.
  function fields(form) {
    return Array.prototype.filter.call(form.elements, function (f) {
      return f.name && /^(text|textarea|number|select-one|checkbox|radio)$/.test(f.type);
    });
  }
  /** A name for each field that is the same after the page loads again. */
  function id(f) { return f.name + (f.type === 'radio' || f.type === 'checkbox' ? '=' + f.value : ''); }
  function value(f) { return f.type === 'radio' || f.type === 'checkbox' ? f.checked : f.value; }

  document.addEventListener('DOMContentLoaded', function () {
    var form = Array.prototype.filter.call(document.querySelectorAll('.main form'), function (f) {
      return f.method === 'post' && f.querySelector('textarea[name=content], textarea[name=description]') && f.offsetParent;
    })[0];
    var sent = sessionStorage.getItem(SENT), key = KEY + location.pathname.replace(/page\/\d+\/$/, '');
    sessionStorage.removeItem(SENT);
    if (!form) { if (sent) localStorage.removeItem(KEY + sent); return; }

    var blank = {}, list = fields(form);
    list.forEach(function (f) { blank[id(f)] = value(f); });
    var main = form.querySelector('textarea'), saved = read(key);
    // The form is back and empty although you just sent it: posted. Back with your text: refused.
    if (sent && KEY + sent === key && !main.value.trim()) { localStorage.removeItem(key); saved = null; }
    if (saved && Date.now() - saved.t > KEEP) { localStorage.removeItem(key); saved = null; }

    if (saved) {
      var back = false;
      list.forEach(function (f) {
        var k = id(f);
        // Only where nothing has changed since, so the site's own values win.
        if (!(k in saved.v) || saved.b[k] !== blank[k] || saved.v[k] === blank[k]) return;
        if (f.type === 'radio' || f.type === 'checkbox') f.checked = saved.v[k]; else f.value = saved.v[k];
        f.dispatchEvent(new Event('change', { bubbles: true }));
        back = true;
      });
      if (back) { say(form, key); if (window.__bazaarShellTell) window.__bazaarShellTell('drafts', 'Put your draft back.'); }
    }

    var timer;
    /** What you typed so far. An empty form is not worth keeping. */
    function save() {
      var now = {}, changed = false;
      fields(form).forEach(function (f) { var k = id(f), v = value(f); if (v !== blank[k]) { now[k] = v; changed = true; } });
      if (!changed) return localStorage.removeItem(key);
      var base = {};
      Object.keys(now).forEach(function (k) { base[k] = blank[k]; });
      try { localStorage.setItem(key, JSON.stringify({ t: Date.now(), v: now, b: base })); } catch (e) { document.dispatchEvent(new CustomEvent('bazaarshell-problem', { detail: 'keeping a draft|' + (e && e.message) })); }
    }
    ['input', 'change'].forEach(function (type) {
      form.addEventListener(type, function () { clearTimeout(timer); timer = setTimeout(save, 400); });
    });
    document.addEventListener('visibilitychange', function () { if (document.hidden) { clearTimeout(timer); save(); } });
    form.addEventListener('submit', function (e) {
      if (e.defaultPrevented) return;
      clearTimeout(timer);
      save();
      sessionStorage.setItem(SENT, key.slice(KEY.length));
    });
  });

  /** Tells you that a draft came back, with a way to throw it away. */
  function say(form, key) {
    var row = document.createElement('div'), text = document.createElement('span'), drop = document.createElement('button');
    row.id = 'bazaar-shell-draft';
    row.setAttribute('role', 'status');
    row.style.cssText = 'display:flex;align-items:center;gap:10px;margin:10px 0;font-size:14px;text-align:left';
    text.textContent = 'Your draft is back.';
    drop.type = 'button';
    drop.textContent = 'Throw it away';
    drop.style.cssText = 'background:none;border:0;padding:8px 0;color:inherit;font:inherit;text-decoration:underline;width:auto;height:auto';
    drop.addEventListener('click', function () { localStorage.removeItem(key); form.reset(); row.remove(); });
    row.append(text, drop);
    form.insertBefore(row, form.firstChild);
  }
})();
