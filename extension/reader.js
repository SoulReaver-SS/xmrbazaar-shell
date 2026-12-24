// Only in Chromium: takes what background.js asks of the unseen page, {read}, {copy} or {chats}, and hands over the answer.
(function () {
  'use strict';
  Shell.tell = (message) => chrome.runtime.sendMessage(message).catch(() => {});
  chrome.runtime.onMessage.addListener((message, sender, answer) => {
    const work = Shell.work[Object.keys(message)[0]];
    if (!work) return;
    Promise.resolve(work(message)).then(answer);
    return true;
  });
})();
