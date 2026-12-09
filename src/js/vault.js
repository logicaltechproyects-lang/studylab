// vault.js — keeps ALL your progress in one file on disk, so nothing depends on the browser storage.
//
//   <data folder>\progress.json     (the data folder is Documents\2-Apps\StudyLab-datos)
//
// - Every change (lessons, XP, practice, Python Lab, review cards, words…) is saved there about
//   one second later, automatically.
// - When the app opens it reads the file first. If the file is newer than what this window has
//   (for example after reinstalling, or when another copy of the app was used), the file wins.
// - The first time, the two are merged instead, so nothing done in either place is lost.
import { getAllTerms, replaceAll, onTermsChange } from "./db.js";

const FILE = "progress.json";
const MARK = "studylab.savedAt"; // when this window last saved or loaded the file
const SKIP = new Set([MARK, "studylab.devContent"]);
const desktop = () => !!window.__TAURI__;
const call = (cmd, args) => window.__TAURI__.core.invoke(cmd, args);

const origSet = Storage.prototype.setItem;
const origRemove = Storage.prototype.removeItem;
const isProgressKey = (k) => typeof k === "string" && k.startsWith("studylab.") && !SKIP.has(k);
const progressKeys = () => Object.keys(localStorage).filter(isProgressKey);

// The Claude API key stays on this PC only: it is never written into the progress file.
const withoutSecrets = (k, v) => {
  if (k !== "studylab.settings") return v;
  try { const s = JSON.parse(v); delete s.claudeKey; return JSON.stringify(s); } catch { return v; }
};

export async function snapshot() {
  const extra = {};
  for (const k of progressKeys()) extra[k] = withoutSecrets(k, localStorage.getItem(k));
  return { app: "studylab", kind: "progress", version: 1, savedAt: Date.now(), extra, terms: await getAllTerms() };
}

let ready = false;
let timer = null;
let chain = Promise.resolve();

export function scheduleSave() {
  if (!desktop() || !ready) return;
  clearTimeout(timer);
  timer = setTimeout(saveNow, 1000);
}

export function saveNow() {
  clearTimeout(timer);
  timer = null;
  if (!desktop() || !ready) return chain;
  chain = chain.then(async () => {
    try {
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
addEventListener("pagehide", () => { if (timer) saveNow(); });

const parse = (s) => { try { return JSON.parse(s); } catch { return undefined; } };
const isObj = (o) => o && typeof o === "object" && !Array.isArray(o);

// Merge two values of the same key (used only the first time, when both sides may have work).
function mergeValue(key, localText, fileText) {
  if (localText == null) return fileText;
  if (fileText == null || key === "studylab.settings") return localText;
  const a = parse(localText), b = parse(fileText);
  if (key === "studylab.learn" && isObj(a) && isObj(b)) {
    const done = { ...(b.done || {}) };
    for (const [id, d] of Object.entries(a.done || {})) if (!done[id] || (d?.at || 0) >= (done[id]?.at || 0)) done[id] = d;
    const xp = { ...(b.xp || {}) };
    for (const [day, n] of Object.entries(a.xp || {})) xp[day] = Math.max(n || 0, xp[day] || 0);
    return JSON.stringify({ ...b, ...a, done, xp,
      projects: { ...(b.projects || {}), ...(a.projects || {}) }, reflections: { ...(b.reflections || {}), ...(a.reflections || {}) } });
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    const seen = new Set(a.map((x) => JSON.stringify(x)));
    return JSON.stringify([...b.filter((x) => !seen.has(JSON.stringify(x))), ...a]);
  }
  if (isObj(a) && isObj(b)) return JSON.stringify({ ...b, ...a });
  return localText;
}

async function apply(file, merge) {
  const keys = new Set([...Object.keys(file.extra || {}).filter(isProgressKey), ...(merge ? [] : progressKeys())]);
  for (const k of keys) {
    const fromFile = file.extra?.[k];
    let value;
    if (merge) value = mergeValue(k, localStorage.getItem(k), fromFile);
    else if (k === "studylab.settings") value = localStorage.getItem(k) ?? fromFile; // settings belong to this PC
    else value = fromFile;
    if (value == null) origRemove.call(localStorage, k);
    else origSet.call(localStorage, k, value);
  }
  if (Array.isArray(file.terms)) {
    let terms = file.terms;
    if (merge) {
      const byId = new Map(file.terms.map((t) => [t.id, t]));
      for (const t of await getAllTerms()) if (!byId.has(t.id) || (t.updatedAt || 0) >= (byId.get(t.id).updatedAt || 0)) byId.set(t.id, t);
      terms = [...byId.values()];
    }
    await replaceAll(terms);
  }
}

// Runs once when the app opens, before the first screen is drawn.
export async function openVault() {
  if (!desktop()) { ready = true; return; }
  try {
    let text = null;
    try { text = await call("data_read", { path: FILE }); } catch { /* no file yet */ }
    const file = text ? parse(text) : null;
    const local = Number(localStorage.getItem(MARK) || 0);
    if (file?.app === "studylab" && file.savedAt > local) await apply(file, local === 0);
  } catch (err) {
    console.warn("Could not read progress.json:", err);
  }
  ready = true;
  await saveNow(); // creates the file the first time, and records the merged result
}
