// db.js — saves your terms inside the browser using IndexedDB.
// IndexedDB is a small database that every browser has. Data stays on your PC.

const DB_NAME = "studylab";
const DB_VERSION = 1;
const STORE = "terms";

let dbPromise = null;

// Open (or create) the database. "onupgradeneeded" runs only the first time
// or when DB_VERSION changes — that is where we create the tables ("stores").
function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: "id" });
        store.createIndex("subject", "subject");
        store.createIndex("due", "card.due");
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

// Small helper: run one request inside a transaction and return a Promise.
async function run(mode, fn) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(req ? req.result : undefined);
    tx.onerror = () => reject(tx.error);
  });
}

export const getAllTerms = () => run("readonly", (s) => s.getAll());
export const getTerm = (id) => run("readonly", (s) => s.get(id));
// vault.js listens here, to save your progress file after every change.
let changed = () => {};
export const onTermsChange = (fn) => { changed = fn; };
const after = (p) => p.then((r) => { changed(); return r; });

export const saveTerm = (term) => after(run("readwrite", (s) => s.put(term)));
// A deleted word is remembered (id → when), so merging with another copy of the app never brings it back.
export const deleteTerm = (id) => {
  try {
    const gone = JSON.parse(localStorage.getItem("studylab.deleted") || "{}");
    gone[id] = Date.now();
    localStorage.setItem("studylab.deleted", JSON.stringify(gone));
  } catch { /* the word is still deleted */ }
  return after(run("readwrite", (s) => s.delete(id)));
};

// Replace everything (used by "Import backup").
export async function replaceAll(terms) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    const store = tx.objectStore(STORE);
    store.clear();
    for (const t of terms) store.put(t);
    tx.oncomplete = () => { changed(); resolve(); };
    tx.onerror = () => reject(tx.error);
  });
}
