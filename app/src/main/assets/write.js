// Buttons for BBCode above the box where you write on the forum, with a preview of the post. The site only shows BBCode for
// people who donated, which the question mark says in the site's own words. The preview is made here, and nothing is
// sent anywhere until you publish the post yourself.
//
// Expects prefs = {bbButtons: boolean, on unless false, paint: colors}.
(function () {
  'use strict';
  if (window.top !== window || window.__bazaarShellWrite || prefs.bbButtons === false || !/^\/forum(\/|$)/.test(location.pathname)) return;
  window.__bazaarShellWrite = true;
  var paint = prefs.paint || {}, border = paint.border || '#888', TAGS = ['b', 'u', 'img', 'url'];
  var LINK = /^https?:\/\/[^\s\[\]"<>]+$/i;

  var sheet = new CSSStyleSheet();
  sheet.replaceSync(
    '.bazaar-shell-bb{position:relative;display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:0 0 6px;text-align:left}' +
    '.bazaar-shell-bb button{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;min-width:36px;height:34px;padding:0 11px;border:1px solid ' + border + ';border-radius:6px;font-size:14px;cursor:pointer;touch-action:manipulation}' +
    '.bazaar-shell-bb button:hover,.bazaar-shell-bb button[aria-pressed=true]{background:' + border + '}.bazaar-shell-bb button:focus-visible{outline:2px solid ' + (paint.link || '#F25C05') + ';outline-offset:1px}' +
    '.bazaar-shell-bb .bz-b{font-weight:800}.bazaar-shell-bb .bz-u{text-decoration:underline}.bazaar-shell-bb .bz-q{position:relative;min-width:26px;width:26px;height:26px;padding:0;border-radius:50%;font-size:13px}' +
    '.bazaar-shell-ask{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 6px}.bazaar-shell-ask[hidden]{display:none}.bazaar-shell-ask input{flex:1 1 200px;min-width:0;box-sizing:border-box;height:36px;margin:0;padding:0 10px;border:1px solid ' + border + ';border-radius:6px;' +
      'background:' + (paint.surface || '#fff') + ';color:' + (paint.text || '#222') + ';font:15px system-ui,sans-serif}' +
    '.bazaar-shell-tip{position:absolute;z-index:20;left:0;top:38px;box-sizing:border-box;width:min(400px,100%);padding:12px 14px;border:1px solid ' + border + ';border-radius:8px;background:' + (paint.surface || '#fff') + ';color:' + (paint.text || '#222') + ';' +
      'box-shadow:0 6px 20px rgba(0,0,0,.4);font-size:13.5px;line-height:1.4}.bazaar-shell-tip[hidden]{display:none}.bazaar-shell-tip::before{content:"";position:absolute;left:0;right:0;top:-10px;height:10px}' +
    '.bazaar-shell-tip dl{display:grid;grid-template-columns:62px 1fr;gap:6px 8px;margin:0}.bazaar-shell-tip dt{font-weight:700}.bazaar-shell-tip dd{margin:0}.bazaar-shell-tip p{margin:10px 0 0;padding:9px 0 0;border-top:1px solid ' + border + '}' +
    '.bazaar-shell-tip a{display:inline;max-width:none;text-decoration:underline;color:' + (paint.link || '#F25C05') + '}' +
    '.bazaar-shell-hint{margin:4px 0;font-size:13px;opacity:.85}.bazaar-shell-hint:empty{display:none}' +
    '.bazaar-shell-preview{margin:8px 0;padding:12px 14px;border:1px dashed ' + border + ';border-radius:8px;text-align:left;font-size:15px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere}.bazaar-shell-preview[hidden]{display:none}' +
    '.bazaar-shell-preview small{display:block;margin-bottom:4px;opacity:.65}.bazaar-shell-preview img{max-width:100%;max-height:420px}');
  document.adoptedStyleSheets = document.adoptedStyleSheets.concat(sheet);

  /** Puts text in place of what is marked, as if you had typed it, so Undo takes it back. */
  function type(box, text, from, to) {
    box.focus();
    box.setSelectionRange(from, to);
    var before = box.value;
    if (!document.execCommand('insertText', false, text) || box.value === before && text !== before.slice(from, to)) {
      box.setRangeText(text, from, to, 'end');
      box.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }
  /** Puts a tag around what is marked, or takes it away when it is there already. */
  function wrap(box, tag) {
    var a = box.selectionStart, z = box.selectionEnd, open = '[' + tag + ']', close = '[/' + tag + ']', all = box.value, text = all.slice(a, z);
    if (all.slice(a - open.length, a).toLowerCase() === open && all.slice(z, z + close.length).toLowerCase() === close) {
      type(box, text, a - open.length, z + close.length);
      box.setSelectionRange(a - open.length, z - open.length);
    } else if (text.length >= open.length + close.length && text.slice(0, open.length).toLowerCase() === open && text.slice(-close.length).toLowerCase() === close) {
      type(box, text.slice(open.length, -close.length), a, z);
      box.setSelectionRange(a, z - open.length - close.length);
    } else {
      // Spaces at the ends stay outside.
      var head = text.match(/^\s*/)[0].length, tail = text.trim() ? text.match(/\s*$/)[0].length : 0;
      type(box, open + text.slice(head, text.length - tail) + close, a + head, z - tail);
      box.setSelectionRange(a + head + open.length, z - tail + open.length);
    }
  }

  // ---- the preview ------------------------------------------------------------------------------
  /** Made of elements and text, never of HTML, so nothing you paste can run. Only the site's four tags count. */
  function render(text, into) {
    var rest = text, stack = [into], names = [], part;
    function put(node) { stack[stack.length - 1].append(node); }
    while ((part = rest.match(/\[(b|u|\/b|\/u|\/url|url=([^\]\s]+)|img)\]/i))) {
      put(rest.slice(0, part.index));
      rest = rest.slice(part.index + part[0].length);
      var tag = part[1].toLowerCase(), address = part[2];
      if (tag === 'img') {
        var end = rest.search(/\[\/img\]/i), from = end === -1 ? '' : rest.slice(0, end).trim();
        if (!LINK.test(from)) { put(part[0]); continue; }
        var img = document.createElement('img');
        img.src = from;
        img.alt = 'Picture';
        img.referrerPolicy = 'no-referrer';
        put(img);
        rest = rest.slice(end + 6);
      } else if (tag[0] === '/') {
        if (names[names.length - 1] === tag.slice(1)) { names.pop(); stack.pop(); } else put(part[0]);
      } else if (address && !LINK.test(address)) put(part[0]);
      else {
        var el = document.createElement(address ? 'a' : tag);
        if (address) { el.href = address; el.target = '_blank'; el.rel = 'noopener noreferrer nofollow'; }
        put(el);
        stack.push(el);
        names.push(address ? 'url' : tag);
      }
    }
    put(rest);
  }
  /** Tags without their other half, which the site would show as they are. */
  function unclosed(text) {
    return TAGS.filter(function (tag) {
      var opened = text.match(new RegExp('\\[' + tag + (tag === 'url' ? '=[^\\]]*' : '') + '\\]', 'gi')) || [], closed = text.match(new RegExp('\\[/' + tag + '\\]', 'gi')) || [];
      return opened.length !== closed.length;
    });
  }

  // ---- pasting ----------------------------------------------------------------------------------
  /** Formatted text as BBCode. Empty when there is nothing in it that BBCode can show. */
  function fromHtml(html) {
    var doc = new DOMParser().parseFromString(html, 'text/html'), some = false;
    function read(node) {
      if (node.nodeType === 3) return node.data.replace(/\s+/g, ' ');
      if (node.nodeType !== 1 || /^(script|style|head|title)$/i.test(node.tagName)) return '';
      var name = node.tagName.toLowerCase(), text = Array.prototype.map.call(node.childNodes, read).join(''), weight = node.style && node.style.fontWeight;
      if (name === 'br') return '\n';
      if (name === 'img') { if (!LINK.test(node.getAttribute('src') || '')) return ''; some = true; return '[img]' + node.getAttribute('src') + '[/img]'; }
      if (text.trim()) {
        if ((name === 'b' || name === 'strong') && weight !== 'normal' && weight !== '400') { some = true; text = '[b]' + text + '[/b]'; }
        if (name === 'u' || name === 'ins') { some = true; text = '[u]' + text + '[/u]'; }
        if (name === 'a' && LINK.test(node.getAttribute('href') || '') && text.trim() !== node.getAttribute('href')) { some = true; text = '[url=' + node.getAttribute('href') + ']' + text + '[/url]'; }
      }
      if (name === 'li') text = '- ' + text;
      return /^(p|div|li|h[1-6]|tr|blockquote|pre|ul|ol)$/.test(name) ? '\n' + text + '\n' : text;
    }
    var text = read(doc.body).replace(/[ \t]*\n[ \t]*/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    return some ? text : '';
  }

  // ---- the row of buttons -------------------------------------------------------------------------
  function add(box) {
    var row = document.createElement('div'), ask = document.createElement('div'), tip = document.createElement('div'), hint = document.createElement('p'), view = document.createElement('div');
    var asking = '', at = [0, 0], shut = 0;
    row.className = 'bazaar-shell-bb';
    row.setAttribute('role', 'toolbar');
    row.setAttribute('aria-label', 'Formatting');
    function button(text, title, run, name) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = text;
      b.title = title;
      if (name) b.className = name;
      b.addEventListener('mousedown', function (e) { e.preventDefault(); }); // the box keeps what you marked
      b.addEventListener('click', run);
      row.append(b);
      return b;
    }
    button('B', 'Bold (Ctrl+B)', function () { wrap(box, 'b'); }, 'bz-b');
    button('U', 'Underline (Ctrl+U)', function () { wrap(box, 'u'); }, 'bz-u');
    button('Link', 'Link (Ctrl+K)', function () { askFor('url'); });
    button('Picture', 'Picture', function () { askFor('img'); });
    var look = button('Preview', 'How your post will look', function () { view.hidden = !view.hidden; look.setAttribute('aria-pressed', !view.hidden); draw(); });
    var help = button('?', '', function () { if (Date.now() - shut > 300) tip.hidden = !tip.hidden; }, 'bz-q');
    help.removeAttribute('title');
    help.setAttribute('aria-label', 'How to use these buttons');

    // The address of a link or a picture.
    ask.className = 'bazaar-shell-ask bazaar-shell-bb';
    ask.hidden = true;
    var field = document.createElement('input'), ok = document.createElement('button'), no = document.createElement('button');
    field.type = 'text';
    field.inputMode = 'url';
    field.autocomplete = 'off';
    ok.type = no.type = 'button';
    ok.textContent = 'Insert';
    no.textContent = 'Cancel';
    ask.append(field, ok, no);
    function askFor(kind) {
      at = [box.selectionStart, box.selectionEnd];
      var text = box.value.slice(at[0], at[1]).trim();
      if (kind === 'img' && LINK.test(text)) { type(box, '[img]' + text + '[/img]', at[0], at[1]); return; }
      if (asking === kind && !ask.hidden) { ask.hidden = true; box.focus(); return; }
      asking = kind;
      ask.hidden = false;
      field.placeholder = kind === 'img' ? 'Address of the picture, https://...' : 'Address of the link, https://...';
      field.setAttribute('aria-label', field.placeholder);
      field.value = kind === 'url' && LINK.test(text) ? text : '';
      field.focus();
    }
    function insert() {
      var address = field.value.trim();
      if (address && !/^[a-z][a-z0-9+.-]*:/i.test(address)) address = 'https://' + address;
      if (!LINK.test(address)) { hint.textContent = 'That is not an address. It has to start with https://'; field.focus(); return; }
      var text = box.value.slice(at[0], at[1]);
      ask.hidden = true;
      type(box, asking === 'img' ? '[img]' + address + '[/img]' : '[url=' + address + ']' + (text.trim() || address) + '[/url]', at[0], at[1]);
    }
    ok.addEventListener('click', insert);
    no.addEventListener('click', function () { ask.hidden = true; box.focus(); });
    field.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); insert(); }
      if (e.key === 'Escape') { ask.hidden = true; box.focus(); }
    });

    // What the question mark says. With a mouse it opens by itself, and stays while you are on it.
    var page = document.querySelector('.main a[href*="/fundraiser"]');
    tip.className = 'bazaar-shell-tip';
    tip.hidden = true;
    tip.innerHTML = '<dl><dt>B, U</dt><dd>Mark some text, then press the button</dd><dt>Link</dt><dd>Mark a word, press Link, paste the address</dd>' +
      '<dt>Picture</dt><dd>Paste the address of a picture that is online</dd><dt>Preview</dt><dd>See your post before you publish it</dd></dl>' +
      '<p>Unlock BBCode, image posting and signatures by <a href="/fundraiser/">donating</a> 0.05 XMR or more</p>';
    if (page) tip.querySelector('a').href = page.href;
    row.append(tip);
    var closing = 0;
    [help, tip].forEach(function (el) {
      el.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { clearTimeout(closing); if (tip.hidden) { tip.hidden = false; shut = Date.now(); } } });
      el.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') closing = setTimeout(function () { tip.hidden = true; }, 200); });
    });
    document.addEventListener('pointerdown', function (e) { if (!tip.contains(e.target) && e.target !== help) tip.hidden = true; });
    row.addEventListener('keydown', function (e) { if (e.key === 'Escape') tip.hidden = true; });

    hint.className = 'bazaar-shell-hint';
    hint.setAttribute('role', 'status');
    view.className = 'bazaar-shell-preview';
    view.hidden = true;
    /** The preview, and a word about tags that are not closed. */
    function draw() {
      var open = unclosed(box.value);
      hint.textContent = open.length ? 'Not closed yet: ' + open.map(function (t) { return '[' + t + ']'; }).join(', ') + '. Until it is, the site shows it as plain text.' : '';
      if (view.hidden) return;
      var top = document.createElement('small'), post = document.createElement('div');
      top.textContent = 'Preview';
      render(box.value.trim(), post);
      view.replaceChildren(top, post);
    }
    var soon = 0;
    box.addEventListener('input', function () { clearTimeout(soon); soon = setTimeout(draw, 300); });
    box.addEventListener('keydown', function (e) {
      var key = e.key.toLowerCase();
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || 'buk'.indexOf(key) === -1 || key.length !== 1) return;
      e.preventDefault();
      if (key === 'k') askFor('url'); else wrap(box, key);
    });
    box.addEventListener('paste', function (e) {
      var data = e.clipboardData, plain = data ? data.getData('text/plain').trim() : '', a = box.selectionStart, z = box.selectionEnd, text = box.value.slice(a, z);
      var made = LINK.test(plain) ? (text.trim() && !LINK.test(text.trim()) ? '[url=' + plain + ']' + text + '[/url]' : '') : data ? fromHtml(data.getData('text/html')) : '';
      if (!made) return; // as usual
      e.preventDefault();
      type(box, made, a, z);
    });
    box.before(row, ask);
    box.after(hint, view);
    draw();
  }
  document.addEventListener('DOMContentLoaded', function () {
    var box = document.querySelector('.main form textarea#content');
    if (box) add(box);
  });
})();
