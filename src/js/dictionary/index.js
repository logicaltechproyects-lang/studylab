// dictionary/index.js — the Tech Dictionary: all the curated terms, your progress with each one,
// and the rules a term must follow (also used to check new terms that Claude sends every day).
//
// Your progress per term is saved in localStorage "studylab.dict":
//   { "localhost": { learned: 1733650000000, explained: "my own words…", checked: true } }
// Stages (from the Frayer model + "explain it in your own words"):
//   0 new → 1 learned (it's in your flashcards) → 2 explained (you wrote it in your words)
//   → 3 understood (you also passed "Read it in context" and the check question)

import { CORE_TERMS } from "./terms-core.js";
import { TOOL_TERMS, PYTHON_TERMS, WORK_TERMS } from "./terms-tools.js";

export const CATEGORIES = ["Concept", "Tool", "Python", "Work"];
export const CAT_INFO = {
  Concept: "How computers, networks and the internet work",
  Tool: "Programs and services professionals use",
  Python: "The language of your school: what each instruction does",
  Work: "Words of the working world",
};
export const STAGES = ["New", "Learned", "Explained", "Understood"];

export const TERMS = [...CORE_TERMS, ...TOOL_TERMS, ...PYTHON_TERMS, ...WORK_TERMS];

const KEY = "studylab.dict";
const norm = (s) => String(s || "").trim().toLowerCase();

export function loadDict(store = globalThis.localStorage) {
  try { return JSON.parse(store.getItem(KEY) || "{}") || {}; } catch { return {}; }
}
export function saveDict(d, store = globalThis.localStorage) { store.setItem(KEY, JSON.stringify(d)); }

export function stage(id, d) {
  const s = d[id];
  if (!s) return 0;
  if (s.explained && s.checked) return 3;
  if (s.explained || s.checked) return 2;
  return s.learned ? 1 : 0;
}

export const findTerm = (idOrName) =>
  TERMS.find((t) => t.id === idOrName) || TERMS.find((t) => norm(t.term) === norm(idOrName));

// Related names point to other entries when they exist (by term name or id).
export const relatedEntry = (name) => findTerm(name) || TERMS.find((t) => norm(t.term).startsWith(norm(name) + " ")) || null;

// Term of the day: the same all day, chosen among terms you haven't learned yet, easiest levels first.
export function termOfTheDay(d, date = new Date().toLocaleDateString("en-CA")) {
  const pool = TERMS.filter((t) => stage(t.id, d) === 0);
  const list = pool.length ? pool : TERMS;
  const minLevel = Math.min(...list.map((t) => t.level));
  const easy = list.filter((t) => t.level === minLevel);
  let h = 0;
  for (const c of date) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return easy[h % easy.length];
}

export function dictStats(d) {
  const counts = [0, 0, 0, 0];
  for (const t of TERMS) counts[stage(t.id, d)]++;
  return { total: TERMS.length, learned: TERMS.length - counts[0], understood: counts[3], counts };
}

// ---------- rules for a term (built-in and new ones from the inbox) ----------
export function validateTerm(t, existing = TERMS) {
  const bad = [];
  const need = (c, m) => { if (!c) bad.push(m); };
  if (!t || typeof t !== "object") return ["term is missing"];
  need(typeof t.id === "string" && /^[a-z0-9-]+$/.test(t.id), "id must use a-z, 0-9 and -");
  need(t.term && t.short && t.what && t.analogy && t.example && t.use && t.notThis, "needs term, short, what, analogy, example, use and notThis");
  need(CATEGORIES.includes(t.cat), `cat must be one of ${CATEGORIES.join(", ")}`);
  need([1, 2, 3].includes(t.level), "level must be 1, 2 or 3");
  need(Array.isArray(t.related), "related must be a list");
  const c = t.context;
  need(c && c.text && c.q && Array.isArray(c.options) && c.options.length >= 2 && c.answer >= 0 && c.answer < c.options.length, "context needs text, q, options and a valid answer");
  need(!existing.some((x) => x !== t && (x.id === t.id || norm(x.term) === norm(t.term))), `"${t.term}" already exists`);
  return bad;
}

// New terms approved from the inbox join the dictionary (pack: { kind: "term", term: {...} }).
export function addTerm(t) {
  if (!validateTerm(t).length) TERMS.push({ ...t, fromInbox: true });
}
