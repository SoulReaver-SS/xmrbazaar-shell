// The new listing form comes back without your photos when the site refuses it, for example because
// the "my listing complies" box is not ticked. This names what is missing before you submit, and
// puts the photos back if the form returns anyway.
//
// Expects prefs = {keepPhotos: boolean, on unless false}.
(function () {
  'use strict';
  if (window.top !== window || window.__bazaarShellListing) return;
  window.__bazaarShellListing = true;
  if (prefs.keepPhotos === false) return;
  var SENT = 'bazaarShellListingSent', MAX_PHOTO = 2 * 1024 * 1024;

  // Photos wait in the page's storage on this phone, until the listing is through or a new one starts.
  function photos(mode, work) {
    return new Promise(function (resolve, reject) {
      var open = indexedDB.open('bazaar-shell', 1);
      open.onupgradeneeded = function () { open.result.createObjectStore('photos'); };
      open.onerror = function () { reject(open.error); };
      open.onsuccess = function () {
        var tx = open.result.transaction('photos', mode), result = work(tx.objectStore('photos'));
        tx.oncomplete = function () { open.result.close(); resolve(result && result.result); };
        tx.onerror = tx.onabort = function () { open.result.close(); reject(tx.error); };
      };
    });
  }
  /** Once a listing is published, or the photos are too old to be wanted. */
  function forget() {
    sessionStorage.removeItem(SENT);
    return photos('readwrite', function (s) { s.clear(); });
  }
  function quietly(promise) { promise.catch(function (e) { console.warn('Listing photos: ' + (e && e.message)); }); }

  /** The photos you picked, in this site's database on this device. They are never uploaded from here. */
  async function keep(input) {
    var file = input.files[0], key = location.pathname + '|' + input.name;
    if (!file) return photos('readwrite', function (s) { s.delete(key); });
    var saved = { name: file.name, type: file.type, data: await file.arrayBuffer() };
    if (input.files[0] !== file) return; // a big photo reads slowly, and you may have picked another meanwhile
    return photos('readwrite', function (s) { s.put(saved, key); });
  }

  /** Puts them back into the site's own file fields, as if you had picked them again. */
  async function restore(form, refused) {
    var back = 0;
    for (var input of form.querySelectorAll('input[type=file]')) {
      if (input.files.length) continue;
      var key = location.pathname + '|' + input.name;
      var saved = await photos('readonly', function (s) { return s.get(key); });
      if (!saved) continue;
      var transfer = new DataTransfer();
      transfer.items.add(new File([saved.data], saved.name, { type: saved.type }));
      input.files = transfer.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
      // Extra photo fields stay folded away until the box before them is ticked.
      for (var n = +(input.name.match(/^additional_photo_(\d+)$/) || [])[1]; n > 0; n--) {
        var box = form.elements['additional_photo_selector_' + n];
        if (box) box.checked = true;
      }
      back++;
    }
    if (back) say(form, [back === 1 ? 'Your photo is back.' : 'Your ' + back + ' photos are back.'], refused ? 'The site refused the listing. Check its message, then publish again.' : 'They were kept with your draft.');
  }

  function labelOf(field) {
    var text = field.labels && field.labels[0] ? field.labels[0].textContent : field.name;
    return text.replace(/\(required\)/i, '').replace(/\s+/g, ' ').trim();
  }
  function shown(field) { return !!(field.offsetParent || (field.labels && field.labels[0] && field.labels[0].offsetParent)); }

  // What the site's own form marks as required, plus what every listing needs.
  function missing(form) {
    var list = [];
    var needed = ['category', 'title', 'price', 'description'];
    Array.from(form.elements).forEach(function (f) {
      if (!f.name || !shown(f) || f.disabled) return;
      var required = needed.indexOf(f.name) !== -1 || (f.labels && f.labels[0] && /\(required\)/i.test(f.labels[0].textContent));
      if (required && /^(text|textarea|select-one)$/.test(f.type) && !f.value.trim()) list.push([f, labelOf(f) + ' is empty']);
      if (f.type === 'file' && f.files[0]) {
        if (f.files[0].size > MAX_PHOTO) list.push([f, f.files[0].name + ' is over the 2 MB limit']);
        else if (!/^image\/(jpe?g|png)$/.test(f.files[0].type)) list.push([f, f.files[0].name + ' is not a PNG or JPEG']);
      }
    });
    /** Adds a line when none of these boxes is ticked, as long as they are on the screen. */
    function none(selector, text) {
      var boxes = Array.from(form.querySelectorAll(selector));
      if (boxes.some(shown) && !boxes.some(function (b) { return b.checked; })) list.push([boxes[0], text]);
    }
    none('input[name=location_type]', 'Choose physical or digital delivery');
    none('input[name^=payment_method_]', 'Choose a payment method');
    none('input[name=stock]', 'Choose the stock');
    none('input[name=terms]', 'The "my listing complies" box is not ticked');
    return list;
  }

  /** The list of what is missing, above the button. */
  function say(form, lines, footer) {
    var old = document.getElementById('bazaar-shell-listing');
    if (old) old.remove();
    var box = document.createElement('div');
    box.id = 'bazaar-shell-listing';
    box.setAttribute('role', 'alert');
    box.style.cssText = 'border:1px solid;border-radius:5px;padding:12px 15px;margin:15px 0;text-align:left';
    lines.concat(footer).forEach(function (line) {
      var p = document.createElement('p');
      p.textContent = line;
      p.style.margin = '4px 0';
      box.appendChild(p);
    });
    var submit = form.querySelector('input[type=submit]');
    submit.parentNode.insertBefore(box, submit);
    return box;
  }

  document.addEventListener('DOMContentLoaded', function () {
    var input = document.querySelector('form input[type=file][name=photo]'), sent = sessionStorage.getItem(SENT);
    if (!input) {
      if (sent) quietly(forget()); // it went through
      return;
    }
    var form = input.form, warned = '';
    var draft = prefs.drafts !== false && localStorage.getItem('__bazaarShellDraft:' + location.pathname);
    quietly(sent === location.pathname || draft ? restore(form, sent === location.pathname) : forget());
    sessionStorage.removeItem(SENT);

    form.addEventListener('change', function (e) {
      if (e.target.type === 'file') quietly(keep(e.target));
    });
    form.addEventListener('submit', function (e) {
      var list = missing(form);
      // A draft may be unfinished, only its photos matter.
      if (e.submitter && e.submitter.name === 'save_as_draft') list = list.filter(function (x) { return x[0].type === 'file'; });
      var now = list.map(function (x) { return x[1]; });
      // Asks once per set of problems. The site has the last word on what it accepts.
      if (list.length && now.join() !== warned) {
        e.preventDefault();
        e.stopImmediatePropagation();
        warned = now.join();
        say(form, now, 'The site would probably refuse this and drop your photos. Press the button again to send it anyway.')
          .scrollIntoView({ block: 'center' });
        return;
      }
      sessionStorage.setItem(SENT, location.pathname);
    }, true);
  });
})();
