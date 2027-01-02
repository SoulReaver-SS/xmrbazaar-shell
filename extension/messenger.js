// Finds out who wrote. Only the site's own messenger knows that, and only it has the key to your messages. So this opens
// it for a few seconds in a frame nobody sees, on the list of chats with no chat open, which marks nothing as read. In
// there runs listen.js, the same code as in the Android app. The messages are decrypted in this browser and go nowhere else.
(function () {
  'use strict';
  const SITE = 'https://xmrbazaar.com', NOTHING = { state: 'no', chats: null, marks: null };

  /** @param wish {texts: also what they wrote, check: whether reading the text made the site count it as read, skip: names, comma
   *  between them, whose texts nobody asked for}. The names stay here, because the site's code could read what goes into the frame: it is
   *  asked who wrote, and then only for the texts of the others. */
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
      const ask = (question) => frame.contentWindow.postMessage(question, SITE);
      const hear = (e) => {
        if (e.source !== frame.contentWindow || e.origin !== SITE || typeof e.data !== 'string') return;
        if (e.data === 'here') {
          clearTimeout(silent);
          silent = -1;
          ask({ id: 1, texts: false, check: false });
        } else if (e.data.startsWith('answer:')) {
          try {
            const answer = JSON.parse(e.data.slice(7)), skip = String(wish.skip || '').toLowerCase().split(',');
            const only = answer.id === 1 && (wish.texts || wish.check) ? (answer.chats || []).filter((c) => !skip.includes(String(c.name).toLowerCase())).map((c) => c.chat) : [];
            if (only.length) ask({ id: 2, texts: wish.texts, check: wish.check, only: only.join() }); else end(answer);
          } catch { end(NOTHING); }
        }
      };
      const busy = setInterval(() => Shell.tell({ busy: true }), 10000); // or the browser stops the background part, which waits for this
      const late = setTimeout(end, 60000, NOTHING);
      addEventListener('message', hear);
      frame.onload = () => { if (!silent) silent = setTimeout(end, 3000, NOTHING); }; // another page came, for example the login
      frame.src = SITE + '/messenger/';
      document.body.append(frame);
    });
  }

  Shell.work.chats = ({ chats }) => look(chats);
})();
