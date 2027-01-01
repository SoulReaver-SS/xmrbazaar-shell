// Page side helpers for the app: the settings button in the header, saved replies and saving files.
//
// Expects app, the channel to the app, prefs = {replies: boolean, on unless false, light: whether the theme is a light one}, and theme.
(function () {
  'use strict';
  if (window.top !== window || window.__bazaarShell) return;
  window.__bazaarShell = true;

  // ---- settings button in the site's header --------------------------------------------------
  // The coin from the logo with its pirate hat, in lines like the site's own icons beside it, and a gear.
  var ICON = '<svg viewBox="-3 -15 108 120" fill="currentColor" fill-rule="evenodd" aria-hidden="true"><mask id="bazaar-shell-cut" maskUnits="userSpaceOnUse" x="-10" y="-20" width="130" height="130"><path fill="#fff" d="M-10-20h130v130h-130z"/><circle cx="80" cy="80" r="26.5"/><path transform="translate(47 30.5) rotate(-7) scale(3) translate(-52.5 -43.2)" stroke="#000" stroke-width="3.4" stroke-linejoin="round" d="M38.55 39.79C38.6 39.55 38.84 38.98 38.84 38.98C38.84 38.98 39.99 38.64 40.42 38.35C40.9 38.11 41.29 37.68 41.62 37.34C41.96 36.96 41.96 36.96 42.44 36.29C42.92 35.57 43.88 33.94 44.45 33.17C45.03 32.4 45.46 32.02 45.89 31.63C46.28 31.25 46.52 31.15 46.85 30.96C47.19 30.77 47.48 30.58 47.86 30.43C48.25 30.34 48.73 30.19 49.16 30.14C49.59 30.05 49.93 30 50.36 30C50.79 30 51.22 30.05 51.65 30.1C52.04 30.19 52.28 30.19 52.76 30.38C53.24 30.53 53.86 30.77 54.44 31.1C55.01 31.49 55.45 31.68 56.26 32.54C57.13 33.41 58.81 35.42 59.57 36.24C60.34 37.06 60.49 37.1 60.92 37.44C61.35 37.78 61.69 37.92 62.02 38.11C62.41 38.3 62.79 38.45 63.17 38.59C63.56 38.69 63.8 38.78 64.28 38.83C64.76 38.88 66.1 38.88 66.1 38.88C66.1 38.88 66.29 39.17 66.34 39.36C66.39 39.5 66.39 39.7 66.39 39.89C66.39 40.03 66.39 40.27 66.34 40.42C66.29 40.56 66.1 40.85 66.1 40.85C66.1 40.85 63.75 41.47 62.26 41.76C60.82 42.05 58.9 42.38 57.22 42.58C55.59 42.72 53.96 42.82 52.28 42.82C50.6 42.77 48.87 42.67 47.14 42.48C45.46 42.29 43.45 41.9 42.05 41.66C40.66 41.38 39.41 41.04 38.84 40.85C38.26 40.61 38.69 40.61 38.65 40.42C38.6 40.27 38.55 40.03 38.55 39.79Z"/></mask><g mask="url(#bazaar-shell-cut)" fill="none" stroke="currentColor" stroke-width="8.2" stroke-linejoin="round" stroke-linecap="round"><circle cx="46" cy="58" r="33.5"/><path d="M29 71V51L46 66L63 51V71"/></g><path transform="translate(47 30.5) rotate(-7) scale(3) translate(-52.5 -43.2)" d="M38.55 39.79C38.6 39.55 38.84 38.98 38.84 38.98C38.84 38.98 39.99 38.64 40.42 38.35C40.9 38.11 41.29 37.68 41.62 37.34C41.96 36.96 41.96 36.96 42.44 36.29C42.92 35.57 43.88 33.94 44.45 33.17C45.03 32.4 45.46 32.02 45.89 31.63C46.28 31.25 46.52 31.15 46.85 30.96C47.19 30.77 47.48 30.58 47.86 30.43C48.25 30.34 48.73 30.19 49.16 30.14C49.59 30.05 49.93 30 50.36 30C50.79 30 51.22 30.05 51.65 30.1C52.04 30.19 52.28 30.19 52.76 30.38C53.24 30.53 53.86 30.77 54.44 31.1C55.01 31.49 55.45 31.68 56.26 32.54C57.13 33.41 58.81 35.42 59.57 36.24C60.34 37.06 60.49 37.1 60.92 37.44C61.35 37.78 61.69 37.92 62.02 38.11C62.41 38.3 62.79 38.45 63.17 38.59C63.56 38.69 63.8 38.78 64.28 38.83C64.76 38.88 66.1 38.88 66.1 38.88C66.1 38.88 66.29 39.17 66.34 39.36C66.39 39.5 66.39 39.7 66.39 39.89C66.39 40.03 66.39 40.27 66.34 40.42C66.29 40.56 66.1 40.85 66.1 40.85C66.1 40.85 63.75 41.47 62.26 41.76C60.82 42.05 58.9 42.38 57.22 42.58C55.59 42.72 53.96 42.82 52.28 42.82C50.6 42.77 48.87 42.67 47.14 42.48C45.46 42.29 43.45 41.9 42.05 41.66C40.66 41.38 39.41 41.04 38.84 40.85C38.26 40.61 38.69 40.61 38.65 40.42C38.6 40.27 38.55 40.03 38.55 39.79ZM47.81 39.94C47.81 40.03 47.77 39.98 47.86 40.08C47.91 40.22 48.15 40.51 48.29 40.61C48.44 40.7 48.58 40.7 48.68 40.7C48.77 40.7 48.97 40.56 48.97 40.56C48.97 40.56 49.01 40.27 49.06 40.18C49.06 40.08 49.01 40.13 49.16 39.98C49.3 39.89 49.69 39.55 49.83 39.46C49.97 39.36 49.88 39.41 50.07 39.41C50.21 39.41 50.6 39.46 50.84 39.46C51.03 39.46 51.22 39.36 51.37 39.36C51.46 39.36 51.37 39.31 51.51 39.46C51.65 39.55 52.13 39.94 52.28 40.13C52.42 40.37 52.33 40.56 52.37 40.66C52.42 40.8 52.42 40.85 52.52 40.9C52.57 40.94 52.61 40.94 52.71 40.94C52.76 40.94 52.85 40.99 52.95 40.9C53.05 40.85 53.09 40.66 53.24 40.56C53.33 40.46 53.62 40.32 53.72 40.22C53.81 40.13 53.77 40.08 53.77 40.03C53.77 39.94 53.77 39.89 53.72 39.79C53.67 39.74 53.57 39.6 53.38 39.55C53.24 39.5 53 39.65 52.76 39.5C52.52 39.41 52.18 39.07 52.04 38.93C51.89 38.78 51.94 38.74 51.94 38.64C51.94 38.59 51.89 38.59 51.99 38.5C52.09 38.4 52.23 38.21 52.52 38.11C52.76 38.02 53.38 37.97 53.57 37.97C53.77 37.92 53.67 37.97 53.72 38.02C53.77 38.02 53.86 38.11 53.91 38.16C53.96 38.21 54.05 38.21 54.1 38.21C54.2 38.21 54.29 38.21 54.39 38.21C54.44 38.21 54.49 38.16 54.53 38.11C54.58 38.02 54.68 37.82 54.68 37.73C54.68 37.63 54.68 37.58 54.63 37.54C54.58 37.44 54.49 37.34 54.44 37.25C54.39 37.1 54.39 36.86 54.34 36.77C54.29 36.67 54.2 36.62 54.1 36.58C54.01 36.58 53.91 36.58 53.81 36.62C53.72 36.62 53.62 36.67 53.57 36.77C53.48 36.86 53.38 37.2 53.38 37.2L52.76 37.3C52.76 37.3 52.71 37.34 52.71 37.15C52.76 37.01 52.85 36.48 52.9 36.24C52.9 35.95 52.85 35.81 52.81 35.62C52.71 35.47 52.66 35.38 52.57 35.23C52.47 35.14 52.33 34.99 52.13 34.85C51.94 34.75 51.75 34.61 51.46 34.56C51.22 34.46 50.84 34.37 50.55 34.37C50.26 34.37 49.93 34.46 49.69 34.51C49.49 34.51 49.35 34.56 49.25 34.66C49.11 34.7 48.97 34.85 48.87 34.99C48.77 35.14 48.63 35.33 48.58 35.52C48.53 35.66 48.49 35.66 48.49 35.95C48.44 36.24 48.44 37.1 48.44 37.1C48.44 37.1 48.39 37.15 48.34 37.15C48.25 37.15 48.2 37.15 48.15 37.06C48.05 36.96 47.86 36.48 47.86 36.48C47.86 36.48 47.62 36.43 47.53 36.43C47.38 36.43 47.19 36.53 47.19 36.53C47.19 36.53 47.14 36.91 47.05 37.01C47 37.1 46.85 37.15 46.76 37.2C46.71 37.25 46.71 37.25 46.71 37.34C46.71 37.44 46.66 37.63 46.71 37.73C46.76 37.82 46.81 37.87 46.9 37.92C47 37.97 47.09 38.02 47.24 38.02C47.33 37.97 47.48 37.87 47.62 37.82C47.72 37.82 47.67 37.78 47.91 37.87C48.1 37.92 48.73 38.06 48.97 38.16C49.21 38.26 49.21 38.4 49.3 38.5C49.35 38.64 49.35 38.74 49.35 38.83C49.35 38.93 49.3 38.98 49.21 39.07C49.06 39.17 48.77 39.41 48.68 39.46C48.58 39.5 48.63 39.5 48.53 39.5C48.49 39.46 48.29 39.41 48.2 39.41C48.1 39.41 48.05 39.41 48.01 39.46C47.96 39.5 47.91 39.5 47.86 39.6C47.81 39.7 47.81 39.84 47.81 39.94ZM50.17 36.96C50.17 37.1 50.07 37.25 50.02 37.34C49.93 37.44 49.83 37.49 49.73 37.49C49.69 37.54 49.69 37.54 49.59 37.54C49.49 37.49 49.3 37.39 49.21 37.3C49.11 37.2 49.11 37.06 49.11 36.91C49.11 36.77 49.21 36.62 49.25 36.53C49.3 36.43 49.4 36.43 49.49 36.38C49.54 36.38 49.54 36.34 49.64 36.38C49.73 36.38 49.93 36.48 50.02 36.58C50.07 36.62 50.12 36.62 50.12 36.72C50.17 36.77 50.21 36.86 50.17 36.96ZM50.98 37.3C50.98 37.2 50.98 36.96 50.98 36.86C50.98 36.77 51.03 36.72 51.08 36.67C51.13 36.62 51.13 36.58 51.22 36.58C51.32 36.53 51.56 36.48 51.7 36.53C51.8 36.58 51.94 36.67 51.99 36.77C52.04 36.86 52.04 37.06 52.04 37.15C51.99 37.3 51.85 37.44 51.8 37.54C51.7 37.63 51.56 37.58 51.51 37.58C51.41 37.63 51.41 37.58 51.32 37.58C51.27 37.54 51.13 37.49 51.08 37.44C51.03 37.39 51.03 37.39 50.98 37.3ZM50.93 38.16C50.93 38.16 50.79 38.21 50.69 38.21C50.55 38.21 50.17 38.16 50.17 38.16C50.17 38.16 50.12 38.16 50.17 38.06C50.21 37.97 50.36 37.63 50.41 37.54C50.5 37.49 50.55 37.49 50.55 37.49C50.55 37.49 50.65 37.49 50.69 37.58C50.74 37.68 50.89 37.87 50.93 37.97C50.98 38.06 50.93 38.16 50.93 38.16Z"/><path d="M95.0 76.2L101.2 76.2L101.2 83.8L95.0 83.8L93.3 87.9L97.7 92.2L92.2 97.7L87.9 93.3L83.8 95.0L83.8 101.2L76.2 101.2L76.2 95.0L72.1 93.3L67.8 97.7L62.3 92.2L66.7 87.9L65.0 83.8L58.8 83.8L58.8 76.2L65.0 76.2L66.7 72.1L62.3 67.8L67.8 62.3L72.1 66.7L76.2 65.0L76.2 58.8L83.8 58.8L83.8 65.0L87.9 66.7L92.2 62.3L97.7 67.8L93.3 72.1ZM72.3 80.0a7.7 7.7 0 1 0 15.5 0a7.7 7.7 0 1 0 -15.5 0Z"/></svg>';

  // The site's own icons up there are pictures: cream on its dark pages, nearly black on its light ones. Themes leave them alone,
  // so the two from the app take the same colors. Only a bar in the accent color turns all of them into one.
  if (!theme || theme.bar !== 'accent') {
    var sheet = new CSSStyleSheet();
    sheet.replaceSync('.header #bazaar-shell-button,.header .bazaar-shell-forum-icon a{color:' + (prefs.light ? '#04091a' : '#fbf6e5') + '!important}');
    document.adoptedStyleSheets = document.adoptedStyleSheets.concat(sheet);
  }

  /** The coin in the site's header. */
  function addButton() {
    if (document.getElementById('bazaar-shell-button')) return;
    var link = document.createElement('a');
    link.id = 'bazaar-shell-button';
    link.href = 'bazaarshell://menu';
    link.setAttribute('aria-label', 'App settings');
    link.innerHTML = ICON;
    link.firstChild.style.cssText = 'width:26px;height:26px;display:block';
    // Message the app rather than navigate: the site closes its sockets on any navigation attempt.
    link.addEventListener('click', function (e) {
      if (!app) return;
      e.preventDefault();
      app.postMessage('menu');
    });
    var row = document.querySelector('.header .header-nav-links');
    // Asking for offsetParent would have the whole page laid out here, and once more after everything else we change on it.
    if (row && (row.checkVisibility ? row.checkVisibility() : row.offsetParent !== null)) {
      var item = document.createElement('li');
      item.className = 'header-nav-link';
      item.style.cssText = 'margin:0 2px 0 -3px';
      link.style.cssText = 'display:block;color:inherit;padding:4px;margin:-6px 0';
      item.appendChild(link);
      row.appendChild(item);
      // One line on any screen: what does not fit grows into the gap beside the logo.
      row.style.cssText += ';display:flex;justify-content:flex-end;align-items:center;column-gap:2px';
    } else {
      // No header on this page: float it instead of losing the settings.
      link.style.cssText = 'position:fixed;right:10px;top:10px;z-index:9999;padding:8px;border-radius:50%;' +
        'background:rgba(40,40,48,.85);color:#fff';
      document.body.appendChild(link);
    }
  }
  document.addEventListener('DOMContentLoaded', addButton);

  // ---- saved replies ---------------------------------------------------------------------------
  // The app shows the list and calls back with the one you picked. Sending stays up to you.
  function addReplies() {
    var form = document.getElementById('send_message_form'), box = document.getElementById('message_content');
    if (!form || !box || !app) return;
    var button = document.createElement('button');
    button.type = 'button';
    button.id = 'bazaar-shell-replies';
    button.textContent = 'Saved replies';
    button.style.cssText = 'display:block;margin:0 0 4px auto;padding:8px 10px;background:none;border:0;color:inherit;' +
      'font:inherit;font-size:14px;text-decoration:underline;width:auto;height:auto';
    button.addEventListener('click', function () { app.postMessage('replies'); });
    form.parentNode.insertBefore(button, form); // not inside, the site pins its send button to the form's top
  }
  window.__bazaarShellReply = function (text) {
    var box = document.getElementById('message_content');
    if (!box) return;
    box.setRangeText(text, box.selectionStart, box.selectionEnd, 'end');
    box.dispatchEvent(new Event('input', { bubbles: true }));
    box.focus();
  };
  if (prefs.replies !== false) document.addEventListener('DOMContentLoaded', addReplies);

  // ---- pull down to refresh ------------------------------------------------------------------
  // The app does the pulling. It only has to know whether this touch belongs to something that
  // scrolls by itself, like the trollbox or an open menu.
  var pulls = true;
  if (app) document.addEventListener('touchstart', function (e) {
    var free = e.touches.length === 1;
    for (var el = e.target; free && el && el !== document.body && el.nodeType === 1; el = el.parentElement) {
      if (el.matches('.trollbox:not(.trollbox-hide), .header, textarea, select')) free = false;
      else if (el.scrollTop > 0 && /auto|scroll/.test(getComputedStyle(el).overflowY)) free = false;
    }
    if (free !== pulls) app.postMessage('pull:' + ((pulls = free) ? 1 : 0));
  }, { passive: true, capture: true });
  // Whether a refresh would lose something you typed.
  window.__bazaarShellTyped = function () {
    return Array.prototype.some.call(document.querySelectorAll('.main textarea, .main input[type=text], #message_content, #trollbox_send_content'), function (f) {
      return f.offsetParent && f.value.trim() && f.value !== f.defaultValue && !f.closest('.search-page-search-form');
    });
  };

  // ---- saving files ----------------------------------------------------------------------------
  // The messenger hands its key backup to saveAs(), which a web view cannot save. The app can.
  function save(blob, name) {
    var reader = new FileReader();
    reader.onload = function () {
      app.postMessage('save:' + JSON.stringify({ name: String(name || 'download.txt'), data: String(reader.result).split(',')[1] || '' }));
    };
    reader.readAsDataURL(blob);
  }
  if (app) {
    Object.defineProperty(window, 'saveAs', { configurable: true, get: function () { return save; }, set: function () { /* the site's own version */ } });
  }
})();
