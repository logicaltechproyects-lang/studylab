// backup.js — saving copies of your terms to files.
// In the desktop app (Tauri) we can write real files:
//   - an automatic backup every day in the app's folder (keeps the last 14)
//   - "Export" opens a normal "Save as…" window
// In the browser version, "Export" just downloads the file.

import { getAllTerms } from "./db.js";
import { approvedForBackup } from "./content.js";
import { snapshot } from "./vault.js";

export const isDesktop = () => !!window.__TAURI__;
const KEEP = 14;
const DIR = "backups";

export const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD

// Besides the terms, the backup keeps ALL your progress: lessons, XP, math, Python Lab,
// weekly checks, review history, your words and preferences (never the Claude API key).
export async function backupJson() {
  const snap = await snapshot();
  const data = { app: "studylab", version: 4, exportedAt: new Date().toISOString(), terms: snap.terms, extra: snap.extra,
    content: await approvedForBackup() };
  return JSON.stringify(data, null, 2);
}

// Used by "Import backup": puts the progress back (old backups have fewer keys, that's fine).
export function restoreExtra(data) {
  if (!data || typeof data.extra !== "object" || !data.extra) return;
  for (const [k, v] of Object.entries(data.extra)) {
    if (k.startsWith("studylab.") && !["studylab.settings", "studylab.savedAt"].includes(k) && typeof v === "string") localStorage.setItem(k, v);
  }
}

// Runs once when the app opens. Updates today's file (unless it would shrink), deletes the oldest ones.
export async function autoBackup() {
  if (!isDesktop()) return;
  const call = (cmd, args) => window.__TAURI__.core.invoke(cmd, args); // Rust commands in src-tauri/src/lib.rs
  try {
    const path = `${DIR}/studylab-${today()}.json`;
    const json = await backupJson();
    // Never replace today's backup with a smaller one (a bad restore must not erase the good copy).
    let keep = false;
    if (await call("data_exists", { path })) {
      try {
        const old = JSON.parse(await call("data_read", { path })), now = JSON.parse(json);
        keep = (old.terms?.length || 0) > (now.terms?.length || 0);
      } catch { keep = false; }
    }
    if (!keep) await call("data_write", { path, text: json });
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
  const base = await window.__TAURI__.core.invoke("data_dir");
  return `${base}\\${DIR}`;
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
