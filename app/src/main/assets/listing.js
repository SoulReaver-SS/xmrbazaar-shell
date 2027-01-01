// The new listing form comes back without your photos when the site refuses it, for example because
// the "my listing complies" box is not ticked. This names what is missing before you submit, and
// puts the photos back if the form returns anyway.
//
// A photo that the site would refuse, because it is WEBP or AVIF or over 2 MB, becomes a JPEG that fits the moment you pick it.
//
// Expects prefs = {keepPhotos, fitPhotos: booleans, on unless false}.
(function () {
  'use strict';
  if (window.top !== window || window.__bazaarShellListing) return;
  window.__bazaarShellListing = true;
  if (prefs.keepPhotos === false && prefs.fitPhotos === false) return;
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
  function quietly(promise) { promise.catch(function (e) { document.dispatchEvent(new CustomEvent('bazaarshell-problem', { detail: 'keeping listing photos|' + (e && e.message) })); }); }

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
    if (back && window.__bazaarShellTell) window.__bazaarShellTell('kept', 'Put ' + back + (back === 1 ? ' photo' : ' photos') + ' back into the form.');
  }

  // ---- photos that fit ----------------------------------------------------------------------------
  var ROOM = MAX_PHOTO - 20000, WIDEST = 2400;
  function fine(file) { return /^image\/(jpe?g|png)$/.test(file.type) && file.size <= MAX_PHOTO; }
  function size(bytes) { return bytes < 1e6 ? Math.round(bytes / 1024) + ' KB' : (bytes / 1048576).toFixed(1) + ' MB'; }
  /** The same picture as a JPEG under 2 MB: first with less quality, then smaller. Null if the browser can't read it. */
  async function fitted(file) {
    var picture;
    try { picture = await createImageBitmap(file); } catch (e) { return null; }
    var scale = Math.min(1, WIDEST / Math.max(picture.width, picture.height)), canvas = document.createElement('canvas'), blob = null;
    for (var tries = 0; tries < 8; tries++, scale *= 0.8) {
      canvas.width = Math.max(1, Math.round(picture.width * scale));
      canvas.height = Math.max(1, Math.round(picture.height * scale));
      var c = canvas.getContext('2d');
      c.fillStyle = '#fff'; // a JPEG has nothing see-through
      c.fillRect(0, 0, canvas.width, canvas.height);
      c.drawImage(picture, 0, 0, canvas.width, canvas.height);
      for (var quality of [0.9, 0.8, 0.7]) {
        blob = await new Promise(function (done) { canvas.toBlob(done, 'image/jpeg', quality); });
        if (blob && blob.size <= ROOM) { picture.close(); return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }); }
      }
    }
    picture.close();
    return null;
  }
  /** Swaps the photo in a field for one that fits. Says so under the field. */
  async function fit(input) {
    var file = input.files[0], note = input.nextElementSibling;
    if (note && note.className === 'bazaar-shell-fitted') note.remove();
    if (!file || prefs.fitPhotos === false || fine(file) || !/^image\//.test(file.type)) return;
    var from = Date.now(), better = await fitted(file);
    if (app && prefs.log) app.postMessage('safety:' + (better ? '' : 'ERROR ') + 'a photo, ' + file.type.slice(0, 20) + ' ' + size(file.size) + (better ? ' became a JPEG of ' + size(better.size) : ' could not be read or made small enough') + ', ' + (Date.now() - from) + ' ms');
    if (!better || input.files[0] !== file) return; // you may have picked another meanwhile
    var transfer = new DataTransfer();
    transfer.items.add(better);
    input.files = transfer.files;
    note = document.createElement('p');
    note.className = 'bazaar-shell-fitted';
    note.setAttribute('role', 'status');
    note.style.cssText = 'margin:4px 0;font-size:14px';
    note.textContent = 'The site takes JPEG and PNG up to 2 MB, so this is now a JPEG of ' + size(better.size) + '.';
    input.after(note);
    if (window.__bazaarShellTell) window.__bazaarShellTell('fitted', 'A photo was made to fit: ' + size(better.size) + '.');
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
    if (prefs.keepPhotos !== false) quietly(sent === location.pathname || draft ? restore(form, sent === location.pathname) : forget());
    sessionStorage.removeItem(SENT);

    var fitting = 0;
    form.addEventListener('change', function (e) {
      if (e.target.type !== 'file') return;
      fitting++;
      quietly(fit(e.target).catch(function (x) { document.dispatchEvent(new CustomEvent('bazaarshell-problem', { detail: 'making a photo fit|' + (x && x.message) })); }).then(function () { fitting--; if (prefs.keepPhotos !== false) return keep(e.target); }));
    });
    form.addEventListener('submit', function (e) {
      if (fitting) { // a big photo takes a moment
        e.preventDefault();
        e.stopImmediatePropagation();
        say(form, ['One moment, a photo is still being made smaller.'], 'Then press the button again.');
        return;
      }
      if (prefs.keepPhotos === false) return;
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
