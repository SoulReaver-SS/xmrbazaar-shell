// Your own music for a theme. The files stay in this browser, in a database of the extension that no page can reach.
(function () {
  'use strict';
  const NAME = 'music', open = () => new Promise((done, fail) => {
    const asked = indexedDB.open(NAME, 1);
    asked.onupgradeneeded = () => asked.result.createObjectStore(NAME);
    asked.onsuccess = () => done(asked.result);
    asked.onerror = () => fail(asked.error);
  });
  async function on(mode, run) {
    const db = await open();
    try {
      return await new Promise((done, fail) => {
        const task = db.transaction(NAME, mode), asked = run(task.objectStore(NAME));
        task.oncomplete = () => done(asked.result);
        task.onerror = task.onabort = () => fail(task.error);
      });
    } finally { db.close(); }
  }
  Shell.music = {
    put: (id, file) => on('readwrite', (store) => store.put(file, id)),
    get: (id) => on('readonly', (store) => store.get(id)),
    remove: (id) => on('readwrite', (store) => store.delete(id)),
  };
})();
