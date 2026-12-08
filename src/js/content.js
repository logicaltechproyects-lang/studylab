// content.js — new material that Claude prepares for you every day.
//
// Claude leaves files (packs) in an INBOX folder. You look at them in Learn and decide:
//   Approve → the file moves to "approved" and the lesson appears in its path.
//   Reject  → the file moves to "rejected" with your reason, so Claude learns what you don't want.
// Proposals (ideas for what's next) are answered with Yes / No; the answers go to feedback.json,
// which Claude reads the next day.
//
// Where the files live (desktop app):
//   %APPDATA%\com.logicaltech.studylab\content\inbox\      ← Claude writes here
//   %APPDATA%\com.logicaltech.studylab\content\approved\
//   %APPDATA%\com.logicaltech.studylab\content\rejected\
//   %APPDATA%\com.logicaltech.studylab\content\feedback.json
// In the browser version there are no real files, so the same folders are kept in localStorage
// (only useful for testing).

import { PATHS } from "./paths/index.js";
import { validatePack, mergePack } from "./learn.js";
import { isDesktop } from "./backup.js";

const ROOT = "content";
const DEV_KEY = "studylab.devContent";

// ---------- a tiny file system: real files on desktop, localStorage in the browser ----------

function tauriFs() {
  const T = window.__TAURI__;
  const opts = { baseDir: (T.fs.BaseDirectory || T.path.BaseDirectory).AppData };
  return {
    async list(dir) {
      try {
        return (await T.fs.readDir(`${ROOT}/${dir}`, opts)).map((e) => e.name).filter((n) => n.endsWith(".json")).sort();
      } catch { return []; } // the folder doesn't exist yet
    },
    read: (path) => T.fs.readTextFile(`${ROOT}/${path}`, opts),
    async write(path, text) {
      const dir = `${ROOT}/${path}`.split("/").slice(0, -1).join("/");
      await T.fs.mkdir(dir, { ...opts, recursive: true });
      await T.fs.writeTextFile(`${ROOT}/${path}`, text, opts);
    },
    remove: (path) => T.fs.remove(`${ROOT}/${path}`, opts),
    async exists(path) { try { return await T.fs.exists(`${ROOT}/${path}`, opts); } catch { return false; } },
  };
}

function devFs() {
  const load = () => { try { return JSON.parse(localStorage.getItem(DEV_KEY) || "{}"); } catch { return {}; } };
  const save = (d) => localStorage.setItem(DEV_KEY, JSON.stringify(d));
  return {
    async list(dir) { return Object.keys(load()).filter((k) => k.startsWith(dir + "/")).map((k) => k.slice(dir.length + 1)).sort(); },
    async read(path) { const v = load()[path]; if (v === undefined) throw new Error("not found: " + path); return v; },
    async write(path, text) { const d = load(); d[path] = text; save(d); },
    async remove(path) { const d = load(); delete d[path]; save(d); },
    async exists(path) { return path in load(); },
  };
}

const fs = () => (isDesktop() ? tauriFs() : devFs());

// For testing in the browser: put a pack in the fake inbox from the console.
window.studylabDevInbox = (file, pack) => devFs().write(`inbox/${file}`, JSON.stringify(pack, null, 2));

// ---------- reading ----------

// Everything waiting in the inbox: [{ file, pack, problems }]
export async function listInbox() {
  const f = fs();
  const out = [];
  for (const file of await f.list("inbox")) {
    try {
      const pack = JSON.parse(await f.read(`inbox/${file}`));
      out.push({ file, pack, problems: validatePack(pack, PATHS) });
    } catch (err) {
      out.push({ file, pack: null, problems: [`can't read the file: ${err.message || err}`] });
    }
  }
  return out;
}

export async function inboxCount() {
  try { return (await fs().list("inbox")).length; } catch { return 0; }
}

// Runs once when the app opens: adds every approved lesson to its path.
// "path" packs go first so their lessons have a place to land.
export async function loadContent() {
  try {
    const f = fs();
    const packs = [];
    for (const file of await f.list("approved")) {
      try { packs.push(JSON.parse(await f.read(`approved/${file}`))); } catch { /* skip a broken file */ }
    }
    packs.sort((a, b) => (a.kind === "path" ? -1 : 0) - (b.kind === "path" ? -1 : 0));
    for (const pack of packs) {
      if (pack.kind === "lesson" && validatePack(pack, PATHS).length) continue; // never load a broken or repeated lesson
      mergePack(PATHS, pack);
    }
  } catch (err) {
    console.warn("Could not load new content:", err);
  }
}

// ---------- deciding ----------

async function move(file, toDir, pack) {
  const f = fs();
  await f.write(`${toDir}/${file}`, JSON.stringify(pack, null, 2));
  await f.remove(`inbox/${file}`);
}

export async function approve(file) {
  const pack = JSON.parse(await fs().read(`inbox/${file}`));
  const problems = validatePack(pack, PATHS);
  if (problems.length) throw new Error("This lesson has problems: " + problems.join("; "));
  await move(file, "approved", { ...pack, approvedAt: new Date().toISOString() });
  mergePack(PATHS, pack); // show it right away, no restart needed
  await addFeedback({ type: "approved", file, title: packTitle(pack) });
}

export async function reject(file, reason = "") {
  let pack;
  try { pack = JSON.parse(await fs().read(`inbox/${file}`)); } catch { pack = { kind: "broken" }; }
  await move(file, "rejected", { ...pack, rejectedAt: new Date().toISOString(), reason });
  await addFeedback({ type: "rejected", file, title: packTitle(pack), reason });
}

// Answer one idea of a proposals file. When every idea has an answer, the file leaves the inbox.
export async function answerProposal(file, itemId, answer, note = "") {
  const f = fs();
  const pack = JSON.parse(await f.read(`inbox/${file}`));
  const item = pack.items.find((i) => i.id === itemId);
  if (!item) return;
  item.answer = answer; // "yes" | "no"
  if (note) item.note = note;
  await addFeedback({ type: "proposal", file, id: itemId, title: item.title, answer, note });
  if (pack.items.every((i) => i.answer)) await move(file, "approved", pack);
  else await f.write(`inbox/${file}`, JSON.stringify(pack, null, 2));
}

export const packTitle = (pack) =>
  pack?.kind === "lesson" ? pack.lesson?.title : pack?.kind === "path" ? `New path: ${pack.path?.title}` : pack?.kind === "proposals" ? "Ideas for what's next" : "?";

async function addFeedback(entry) {
  const f = fs();
  let data = { decisions: [] };
  try { data = JSON.parse(await f.read("feedback.json")); } catch { /* first time */ }
  data.decisions = [...(data.decisions || []), { ...entry, at: new Date().toISOString() }].slice(-300);
  await f.write("feedback.json", JSON.stringify(data, null, 2));
}

// Approved packs go into the backup too (so a reinstall never loses your lessons).
export async function approvedForBackup() {
  const f = fs();
  const out = {};
  for (const file of await f.list("approved")) {
    try { out[file] = await f.read(`approved/${file}`); } catch { /* skip */ }
  }
  return out;
}

export async function restoreApproved(files) {
  if (!files || typeof files !== "object") return;
  const f = fs();
  for (const [file, text] of Object.entries(files)) {
    if (/^[\w.-]+\.json$/.test(file) && typeof text === "string" && !(await f.exists(`approved/${file}`))) {
      await f.write(`approved/${file}`, text);
    }
  }
}

// brain.md: a short summary of what you know, for Claude (written when the app opens and after lessons).
export async function writeBrainFile(text) {
  try { await fs().write("brain.md", text); } catch (err) { console.warn("Could not write brain.md:", err); }
}
