// Finds out who wrote. Only the site's own messenger knows that, and only it has the key to your messages. So this opens
// it for a few seconds in a frame nobody sees, on the list of chats with no chat open, which marks nothing as read. In
// there runs listen.js, the same code as in the Android app. The messages are decrypted in this browser and go nowhere else.
(function () {
  'use strict';
  const SITE = 'https://xmrbazaar.com', NOTHING = { state: 'no', chats: null, marks: null };

  /** @param wish {texts: also what they wrote, check: whether reading the text made the site count it as read} */
  function look(wish) {
    return new Promise((done) => {
      const frame = document.createElement('iframe');
      const end = (answer) => {
        removeEventListener('message', hear);
        clearInterval(busy);
        clearTimeout(late);
        clearTimeout(silent);
        frame.remove();
        done(answer);
      };
      let silent;
      const hear = (e) => {
        if (e.source !== frame.contentWindow || e.origin !== SITE || typeof e.data !== 'string') return;
        if (e.data === 'here') {
          clearTimeout(silent);
          silent = -1;
          frame.contentWindow.postMessage({ id: 1, ...wish }, SITE);
        } else if (e.data.startsWith('answer:')) {
          try { end(JSON.parse(e.data.slice(7))); } catch { end(NOTHING); }
        }
      };
      const busy = setInterval(() => chrome.runtime.sendMessage({ busy: true }).catch(() => {}), 10000); // or the browser stops the background part, which waits for this
      const late = setTimeout(end, 60000, NOTHING);
      addEventListener('message', hear);
      frame.onload = () => { if (!silent) silent = setTimeout(end, 3000, NOTHING); }; // another page came, for example the login
      frame.src = SITE + '/messenger/';
      document.body.append(frame);
    });
  }

  chrome.runtime.onMessage.addListener((message, sender, answer) => {
    if (!message.chats) return;
    look(message.chats).then(answer);
    return true;
  });
})();
