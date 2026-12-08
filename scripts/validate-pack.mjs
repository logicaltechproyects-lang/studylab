// Checks new lesson files before they go to the inbox.
// Usage:  node scripts/validate-pack.mjs file1.json [file2.json ...]
// Exit code 0 = every file is OK. Used by the daily automation (skill: studylab-lesson).
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { PATHS } from "../src/js/paths/index.js";
import { validatePack, mergePack } from "../src/js/learn.js";

// Also count lessons already approved in the app, so ids never repeat.
const appData = join(process.env.APPDATA || "", "com.logicaltech.studylab", "content");
for (const dir of ["approved", "inbox"]) {
  const d = join(appData, dir);
  if (!existsSync(d)) continue;
  for (const f of readdirSync(d).filter((n) => n.endsWith(".json")).sort()) {
    try {
      const pack = JSON.parse(readFileSync(join(d, f), "utf8"));
      if (pack.kind === "path" || (pack.kind === "lesson" && !process.argv.slice(2).some((a) => a.endsWith(f)))) mergePack(PATHS, pack);
    } catch { /* ignore */ }
  }
}

let bad = 0;
for (const file of process.argv.slice(2)) {
  let problems;
  try { problems = validatePack(JSON.parse(readFileSync(file, "utf8")), PATHS); }
  catch (err) { problems = [`can't read JSON: ${err.message}`]; }
  console.log(`${problems.length ? "FAIL" : "OK  "} ${file}${problems.length ? "\n  - " + problems.join("\n  - ") : ""}`);
  if (problems.length) bad++;
}
process.exit(bad ? 1 : 0);
