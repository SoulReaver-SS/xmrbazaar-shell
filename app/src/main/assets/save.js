// The messenger hands its key backup to saveAs(), which a web view cannot save. The app can.
//
// It stands in for a function of the site's, so it has to run among the page's own scripts. From there it can't talk to the app,
// so shell.js takes the file over from the event bazaarshell-save, detail: {name, data as base64} in JSON.
(function () {
  'use strict';
  if (window.top !== window || window.__bazaarShellSave) return;
  window.__bazaarShellSave = true;
  function save(blob, name) {
    var reader = new FileReader();
    reader.onload = function () {
      document.dispatchEvent(new CustomEvent('bazaarshell-save', { detail: JSON.stringify({ name: String(name || 'download.txt'), data: String(reader.result).split(',')[1] || '' }) }));
    };
    reader.readAsDataURL(blob);
  }
  Object.defineProperty(window, 'saveAs', { configurable: true, get: function () { return save; }, set: function () { /* the site's own version */ } });
})();
