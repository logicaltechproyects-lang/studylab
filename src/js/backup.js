// backup.js — saving copies of your terms to files.
// In the desktop app (Tauri) we can write real files:
//   - an automatic backup every day in the app's folder (keeps the last 14)
//   - "Export" opens a normal "Save as…" window
// In the browser version, "Export" just downloads the file.

import { getAllTerms } from "./db.js";

export const isDesktop = () => !!window.__TAURI__;
const KEEP = 14;
const DIR = "backups";

export const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD

export async function backupJson() {
  const data = { app: "studylab", version: 2, exportedAt: new Date().toISOString(), terms: await getAllTerms() };
  return JSON.stringify(data, null, 2);
}

function baseDir() {
  const T = window.__TAURI__;
  return (T.fs.BaseDirectory || T.path.BaseDirectory).AppData;
}

// Runs once when the app opens. Overwrites today's file, deletes the oldest ones.
export async function autoBackup() {
  if (!isDesktop()) return;
  const { fs } = window.__TAURI__;
  const opts = { baseDir: baseDir() };
  try {
    const terms = await getAllTerms();
    if (!terms.length) return; // nothing to save yet
    await fs.mkdir(DIR, { ...opts, recursive: true });
    await fs.writeTextFile(`${DIR}/studylab-${today()}.json`, await backupJson(), opts);
    const files = (await fs.readDir(DIR, opts))
      .map((e) => e.name).filter((n) => /^studylab-\d{4}-\d{2}-\d{2}\.json$/.test(n)).sort();
    for (const old of files.slice(0, Math.max(0, files.length - KEEP))) {
      await fs.remove(`${DIR}/${old}`, opts);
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
