// Сохранение своих эдитов в браузере (IndexedDB). Работает на обычном сайте.
(function () {
  const DB = 'brilliant-chess', ST = 'edits';
  function open() {
    return new Promise((res, rej) => {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(ST, { keyPath: 'id', autoIncrement: true });
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
  }
  function tx(mode, fn) {
    return open().then(db => new Promise((res, rej) => {
      const t = db.transaction(ST, mode); const st = t.objectStore(ST); const out = fn(st);
      t.oncomplete = () => res(out && out.result !== undefined ? out.result : out); t.onerror = () => rej(t.error);
    }));
  }
  window.EditStore = {
    all: () => tx('readonly', st => st.getAll()),
    add: (name, blob) => tx('readwrite', st => st.add({ name, blob })),
    remove: id => tx('readwrite', st => st.delete(id)),
  };
})();
