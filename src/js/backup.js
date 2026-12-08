// backup.js — saving copies of your terms to files.
// In the desktop app (Tauri) we can write real files:
//   - an automatic backup every day in the app's folder (keeps the last 14)
//   - "Export" opens a normal "Save as…" window
// In the browser version, "Export" just downloads the file.

import { getAllTerms } from "./db.js";
import { approvedForBackup } from "./content.js";

export const isDesktop = () => !!window.__TAURI__;
const KEEP = 14;
const DIR = "backups";

export const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD

// Besides the terms, the backup keeps your lesson progress and review history.
const EXTRA_KEYS = ["studylab.learn", "studylab.reviewLog", "studylab.dict", "studylab.math", "studylab.profile", "studylab.es"];

export async function backupJson() {
  const extra = {};
  for (const k of EXTRA_KEYS) {
    const v = localStorage.getItem(k);
    if (v) extra[k] = v;
  }
  const data = { app: "studylab", version: 3, exportedAt: new Date().toISOString(), terms: await getAllTerms(), extra,
    content: await approvedForBackup() };
  return JSON.stringify(data, null, 2);
}

// Used by "Import backup": puts the progress back (old backups don't have it, that's fine).
export function restoreExtra(data) {
  if (!data || typeof data.extra !== "object" || !data.extra) return;
  for (const k of EXTRA_KEYS) {
    if (typeof data.extra[k] === "string") localStorage.setItem(k, data.extra[k]);
  }
}

// Runs once when the app opens. Overwrites today's file, deletes the oldest ones.
export async function autoBackup() {
  if (!isDesktop()) return;
  const call = (cmd, args) => window.__TAURI__.core.invoke(cmd, args); // Rust commands in src-tauri/src/lib.rs
  try {
    const terms = await getAllTerms();
    if (!terms.length) return; // nothing to save yet
    await call("data_write", { path: `${DIR}/studylab-${today()}.json`, text: await backupJson() });
    const files = (await call("data_list", { dir: DIR }))
      .filter((n) => /^studylab-\d{4}-\d{2}-\d{2}\.json$/.test(n)).sort();
    for (const old of files.slice(0, Math.max(0, files.length - KEEP))) {
      await call("data_remove", { path: `${DIR}/${old}` });
    }
  } catch (err) {
    console.warn("Auto backup failed:", err);
  }
}

export async function backupFolder() {
  if (!isDesktop()) return "";
  const { path } = window.__TAURI__;
  return path.join(await path.appDataDir(), DIR);
}

// Export button. Returns true if a file was saved.
export async function exportBackup() {
  const name = `studylab-backup-${today()}.json`;
  const json = await backupJson();
  if (isDesktop()) {
    const { dialog, fs } = window.__TAURI__;
    const file = await dialog.save({ defaultPath: name, filters: [{ name: "StudyLab backup", extensions: ["json"] }] });
    if (!file) return false;
    await fs.writeTextFile(file, json);
    return true;
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([json], { type: "application/json" }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
  return true;
}
