// The forum's text in this browser, so it can be searched. The site itself has no forum search.
// A database of the extension's own: the site can't read it, and removing the extension deletes it.
var Shell = globalThis.Shell || (globalThis.Shell = {});
(function () {
  'use strict';
  let db = null;
  const open = () => new Promise((done, fail) => {
    const request = indexedDB.open('forum', 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('topics', { keyPath: 'id' }); // {id, title, posts, read}: how many posts it has, and had when it was read
      request.result.createObjectStore('pages', { keyPath: ['topic', 'number'] }); // {topic, number, posts: [{id, author, text}]}
      request.result.createObjectStore('sections', { keyPath: 'name' }); // {name, stats} as the front page showed them when its topics were listed
    };
    request.onsuccess = () => done(request.result);
    request.onerror = () => fail(request.error);
  });
  /** Runs work(...stores) in one go and answers with the result of the request it returns. */
  async function use(names, mode, work) {
    const base = await (db ||= open());
    return new Promise((done, fail) => {
      const all = base.transaction(names, mode), request = work(...names.map((n) => all.objectStore(n)));
      all.oncomplete = () => done(request && request.result);
      all.onabort = () => fail(all.error);
    });
  }

  Shell.forum = {
    topics: () => use(['topics'], 'readonly', (topics) => topics.getAll()),
    pages: () => use(['pages'], 'readonly', (pages) => pages.getAll()),
    sections: async () => Object.fromEntries((await use(['sections'], 'readonly', (sections) => sections.getAll())).map((s) => [s.name, s.stats])),
    /** Titles can be searched right away, before the topics themselves have been read. */
    saveTopics: (list) => use(['topics'], 'readwrite', (topics) => list.forEach((topic) => {
      topics.get(topic.id).onsuccess = (e) => topics.put({ read: 0, ...e.target.result, ...topic });
    })),
    saveSection: (name, stats) => use(['sections'], 'readwrite', (sections) => { sections.put({ name, stats }); }),
    savePage: (topic, number, posts) => use(['pages'], 'readwrite', (pages) => { pages.put({ topic, number, posts }); }),
    saveRead: (topic) => use(['topics'], 'readwrite', (topics) => { topics.put({ ...topic, read: topic.posts }); }),
    remove: (id) => use(['topics', 'pages'], 'readwrite', (topics, pages) => { topics.delete(id); pages.delete(IDBKeyRange.bound([id, 0], [id, Infinity])); }),
  };
})();
