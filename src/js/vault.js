// vault.js — keeps ALL your progress in one file on disk, so nothing depends on the browser storage.
//
//   <data folder>\progress.json     (the data folder is Documents\2-Apps\StudyLab-datos)
//
// - Every change (lessons, XP, practice, Python Lab, review cards, words…) is saved there a moment
//   later, automatically, and once more when the window closes.
// - Before writing, the file is read again: if another copy of the app saved in the meantime,
//   its work is merged in first, so two copies never erase each other.
// - When the app opens it reads the file first. If the file is newer than what this window has
//   (for example after reinstalling), the file wins; the first time, both sides are merged.
// - If the file exists but cannot be read, the app never overwrites it.
import { getAllTerms, replaceAll, onTermsChange } from "./db.js";

const FILE = "progress.json";
const MARK = "studylab.savedAt"; // savedAt of the file version this window last wrote or loaded
const SKIP = new Set([MARK, "studylab.devContent"]);
const desktop = () => !!window.__TAURI__;
const call = (cmd, args) => window.__TAURI__.core.invoke(cmd, args);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const origSet = Storage.prototype.setItem;
const origRemove = Storage.prototype.removeItem;
const isProgressKey = (k) => typeof k === "string" && k.startsWith("studylab.") && !SKIP.has(k);
const progressKeys = () => Object.keys(localStorage).filter(isProgressKey);
const mark = () => Number(localStorage.getItem(MARK) || 0);

// The Claude API key stays on this PC only: it is never written into the progress file.
const withoutSecrets = (k, v) => {
  if (k !== "studylab.settings") return v;
  try { const s = JSON.parse(v); delete s.claudeKey; return JSON.stringify(s); } catch { return v; }
};

export async function snapshot() {
  const extra = {};
  for (const k of progressKeys()) extra[k] = withoutSecrets(k, localStorage.getItem(k));
  return { app: "studylab", kind: "progress", version: 2, savedAt: Date.now(), extra, terms: await getAllTerms() };
}

// ---------- reading the file safely ----------
// Returns { state: "missing" } | { state: "ok", file } | { state: "bad", error, text? }
const parse = (s) => { try { return JSON.parse(s); } catch { return undefined; } };
const valid = (f) => f && f.app === "studylab" && typeof f.savedAt === "number" && f.extra && typeof f.extra === "object";

async function readFile() {
  let lastError = null;
  for (let attempt = 0; attempt < 4; attempt++) { // a file locked for a moment (antivirus, sync) is retried
    try {
      if (!(await call("data_exists", { path: FILE }))) return { state: "missing" };
      const text = await call("data_read", { path: FILE });
      const file = parse(text);
      if (valid(file)) return { state: "ok", file };
      return { state: "bad", error: "progress.json is damaged", text };
    } catch (err) {
      lastError = err;
      await sleep(300);
    }
  }
  return { state: "bad", error: lastError };
}

// ---------- merging (used when two copies of the app both have work) ----------
const isObj = (o) => o && typeof o === "object" && !Array.isArray(o);

// Numbers under these names only ever grow (XP, answers, counters, dates of a finished lesson…),
// so a merge keeps the higher one. Every other number (a goal, a streak, a setting) keeps "mine".
const GROWS = new Set(["xp", "right", "wrong", "correct", "best", "total", "count", "reps", "times", "reviews", "attempts", "solved", "at", "done", "studylab.reviewlog", "studylab.deleted"]);

// Deep merge that never loses progress: growing counters keep the higher value, lists are joined,
// objects are merged key by key; for everything else "mine" wins.
function mergeData(mine, theirs, path = []) {
  if (mine === undefined || mine === null) return theirs ?? mine;
  if (theirs === undefined || theirs === null) return mine;
  if (typeof mine === "number" && typeof theirs === "number") {
    return path.some((p) => GROWS.has(String(p).toLowerCase())) ? Math.max(mine, theirs) : mine;
  }
  if (Array.isArray(mine) && Array.isArray(theirs)) {
    const seen = new Set(mine.map((x) => JSON.stringify(x)));
    return [...theirs.filter((x) => !seen.has(JSON.stringify(x))), ...mine];
  }
  if (isObj(mine) && isObj(theirs) && path.length < 5) {
    const out = { ...theirs };
    for (const [k, v] of Object.entries(mine)) out[k] = mergeData(v, theirs[k], [...path, k]);
    return out;
  }
  return mine;
}

function mergeValue(key, mineText, theirsText) {
  if (mineText == null) return theirsText;
  if (theirsText == null || key === "studylab.settings") return mineText; // settings belong to this PC
  const a = parse(mineText), b = parse(theirsText);
  if (a === undefined || b === undefined) return mineText;
  return JSON.stringify(mergeData(a, b, [key]));
}

// Which copy of a word has the more recent work (an edit, or a flashcard review).
const termScore = (t) => [Math.max(t.updatedAt || 0, t.reviewedAt || 0), (t.card?.reps || 0) + (t.card?.lapses || 0), t.card?.due || 0];
const newer = (a, b) => {
  const x = termScore(a), y = termScore(b);
  for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] > y[i] ? a : b;
  return a;
};

// Put the file's data into this window. merge=false: the file replaces local data.
async function apply(file, merge) {
  const keys = new Set([...Object.keys(file.extra || {}).filter(isProgressKey), ...(merge ? [] : progressKeys())]);
  for (const k of keys) {
    const fromFile = file.extra?.[k];
    let value;
    if (merge) value = mergeValue(k, localStorage.getItem(k), fromFile);
    else if (k === "studylab.settings") value = localStorage.getItem(k) ?? fromFile;
    else value = fromFile;
    if (value == null) origRemove.call(localStorage, k);
    else origSet.call(localStorage, k, value);
  }
  if (!Array.isArray(file.terms)) return;
  let terms = file.terms;
  if (merge) {
    const byId = new Map(file.terms.map((t) => [t.id, t]));
    for (const t of await getAllTerms()) byId.set(t.id, byId.has(t.id) ? newer(t, byId.get(t.id)) : t);
    // Words deleted in either copy stay deleted (unless they were edited or reviewed after that).
    const gone = parse(localStorage.getItem("studylab.deleted") || "{}") || {};
    terms = [...byId.values()].filter((t) => !(gone[t.id] >= Math.max(t.updatedAt || 0, t.reviewedAt || 0, t.createdAt || 0)));
  }
  await replaceAll(terms);
}

// ---------- saving ----------
let ready = false;
let broken = null;          // the file exists but could not be read: it is never overwritten
let damagedKept = false;    // a damaged file was copied aside, so it may be replaced
let timer = null;
let chain = Promise.resolve();

export const vaultProblem = () => broken;
// "Import backup" really replaces everything: forget old deletions, so imported words stay.
export const replacingOnPurpose = () => { origSet.call(localStorage, "studylab.deleted", "{}"); };

export function scheduleSave() {
  if (!desktop() || !ready) return;
  clearTimeout(timer);
  timer = setTimeout(saveNow, 600);
}

export function saveNow() {
  clearTimeout(timer);
  timer = null;
  if (!desktop() || !ready) return chain;
  chain = chain.then(async () => {
    if (broken) return;
    try {
      const r = await readFile();
      if (r.state === "bad" && !(r.text != null && damagedKept)) {
        broken = String(r.error);
        console.warn("progress.json could not be read; it will not be overwritten:", r.error);
        return;
      }
      if (r.state === "ok") {
        // Another copy of the app saved after us: bring its work in first.
        if (r.file.savedAt > mark()) await apply(r.file, true);
      }
      const snap = await snapshot();
      await call("data_write", { path: FILE, text: JSON.stringify(snap) });
      origSet.call(localStorage, MARK, String(snap.savedAt));
    } catch (err) {
      console.warn("Could not save progress.json:", err);
    }
  });
  return chain;
}

// Any change to StudyLab data in localStorage or in the terms database schedules a save.
Storage.prototype.setItem = function (k, v) {
  origSet.call(this, k, v);
  if (this === localStorage && isProgressKey(k)) scheduleSave();
};
Storage.prototype.removeItem = function (k) {
  origRemove.call(this, k);
  if (this === localStorage && isProgressKey(k)) scheduleSave();
};
onTermsChange(scheduleSave);
addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden" && timer) saveNow(); });

// Closing the window: the desktop shell asks for a last save and waits for it (at most 3 s).
if (desktop()) {
  window.__TAURI__.event?.listen("studylab://closing", async () => {
    try { await saveNow(); } finally { call("quit_app").catch(() => {}); }
  });
}

// ---------- opening ----------
// Runs once when the app opens, before the first screen is drawn.
export async function openVault() {
  if (!desktop()) { ready = true; return; }
  try {
    const r = await readFile();
    if (r.state === "ok") {
      const fileTerms = Array.isArray(r.file.terms) ? r.file.terms.length : 0;
      const localTerms = (await getAllTerms()).length;
      const localKeys = progressKeys().length, fileKeys = Object.keys(r.file.extra || {}).length;
      if (r.file.savedAt > mark()) {
        // Normally the newer file replaces local data. But if the file has much LESS than this
        // window (it was written by an almost empty copy), merge instead so nothing is lost.
        const fileIsThin = (localTerms >= 3 && fileTerms < localTerms / 2) || (localKeys >= 4 && fileKeys < localKeys / 2);
        await apply(r.file, mark() === 0 || fileIsThin);
      } else if (localTerms === 0 && fileTerms >= 3) {
        // This window lost its words (browser storage wiped?) but the file still has them.
        await apply(r.file, true);
      }
    } else if (r.state === "bad" && r.text != null && mark() > 0) {
      // Damaged file, and this copy already used it before: keep it aside, then write a fresh one.
      // (A brand-new copy with no data of its own never replaces it.)
      await call("data_write", { path: `progress-damaged-${Date.now()}.json`, text: r.text });
      damagedKept = true;
    }
  } catch (err) {
    console.warn("Could not open progress.json:", err);
  }
  ready = true;
  await saveNow(); // creates the file the first time, and records the merged result
}
