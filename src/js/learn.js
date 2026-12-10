// learn.js — the "brain" of the Learn section, with no screens (so it can be tested with Node).
// It knows: which lessons you finished, which one is next, how much XP you earned,
// and how to check each type of answer.
//
// Progress is saved in localStorage under "studylab.learn":
//   { done: { "web-1-1": { at, xp, best, times } }, xp: { "2026-12-07": 30 }, goal: 20 }

import { PARTS as PC_PARTS } from "./pclab-parts.js";
const PC_PART_IDS = PC_PARTS.map((p) => p.id);
import { checkAnswer } from "./english.js";
import { validateTerm, addTerm } from "./dictionary/index.js";

export const LEARN_KEY = "studylab.learn";
export const GOALS = [10, 20, 30, 50]; // daily XP goals you can choose (onboarding can set any of these)
const XP_LESSON = 10;   // finishing a lesson the first time
const XP_PERFECT = 5;   // bonus: no mistakes
const XP_PRACTICE = 5;  // doing a finished lesson again

const day = (d = new Date()) => d.toLocaleDateString("en-CA"); // YYYY-MM-DD

// ---------- saving ----------

export function loadProgress(store = globalThis.localStorage) {
  try {
    const p = JSON.parse(store.getItem(LEARN_KEY) || "{}");
    return { done: p.done || {}, xp: p.xp || {}, goal: GOALS.includes(p.goal) ? p.goal : 20, projects: p.projects || {}, reflections: p.reflections || {} };
  } catch {
    return { done: {}, xp: {}, goal: 20, projects: {}, reflections: {} };
  }
}

export function saveProgress(p, store = globalThis.localStorage) {
  store.setItem(LEARN_KEY, JSON.stringify(p));
}

// ---------- the path ----------

// All lessons of a path in one list, each one knowing its unit.
export function allLessons(path) {
  return (path.units || []).flatMap((u, ui) => u.lessons.map((l, li) => ({ ...l, unit: u, unitIndex: ui, index: li })));
}

export function findLesson(paths, id) {
  for (const path of paths) {
    const l = allLessons(path).find((x) => x.id === id);
    if (l) return { path, lesson: l };
  }
  return null;
}

// Lessons open one by one, in order: a lesson is open when every lesson before it is done.
// Returns "done", "current" (the next one to do) or "locked".
export function lessonState(path, id, progress) {
  const list = allLessons(path);
  const k = list.findIndex((l) => l.id === id);
  if (k === -1) return "locked";
  if (progress.done[id]) return "done";
  return list.slice(0, k).every((l) => progress.done[l.id]) ? "current" : "locked";
}

export function nextLesson(path, progress) {
  return allLessons(path).find((l) => !progress.done[l.id]) || null;
}

export function pathProgress(path, progress) {
  const list = allLessons(path);
  const done = list.filter((l) => progress.done[l.id]).length;
  return { done, total: list.length, pct: list.length ? Math.round((done / list.length) * 100) : 0 };
}

export const unitDone = (unit, progress) => unit.lessons.every((l) => progress.done[l.id]);

// ---------- XP ----------

export function xpFor(firstTime, mistakes) {
  return firstTime ? XP_LESSON + (mistakes === 0 ? XP_PERFECT : 0) : XP_PRACTICE;
}

// Call when a lesson ends. Changes `progress` and returns the XP earned.
export function finishLesson(progress, id, mistakes, date = day()) {
  const first = !progress.done[id];
  const xp = xpFor(first, mistakes);
  const old = progress.done[id];
  progress.done[id] = {
    at: old?.at || Date.now(),
    xp: (old?.xp || 0) + xp,
    best: Math.min(old?.best ?? Infinity, mistakes),
    times: (old?.times || 0) + 1,
  };
  progress.xp[date] = (progress.xp[date] || 0) + xp;
  return xp;
}

export const xpToday = (progress, date = day()) => progress.xp[date] || 0;
export const totalXp = (progress) => Object.values(progress.xp).reduce((a, b) => a + b, 0);

// XP of the last 7 days, oldest first: [{ date, label, xp }]
export function weekXp(progress, now = new Date()) {
  const out = [];
  for (let k = 6; k >= 0; k--) {
    const d = new Date(now);
    d.setDate(d.getDate() - k);
    out.push({ date: day(d), label: d.toLocaleDateString("en-US", { weekday: "narrow" }), xp: progress.xp[day(d)] || 0 });
  }
  return out;
}

// ---------- checking answers ----------

// "type" steps: same rules as English cards (one typo allowed in long words).
// Numbers must be exact (a "typo" in 15000 is a different number).
const isNumberAnswer = (a) => /^[\d\s.,₡$%-]+$/.test(String(a).trim());
const digits = (s) => String(s || "").replace(/[^\d-]/g, "");
export function checkTyped(input, answers) {
  if (answers.length && answers.every(isNumberAnswer)) {
    const x = digits(input);
    return x && answers.some((a) => digits(a) === x) ? "right" : "wrong";
  }
  return checkAnswer(input, answers);
}

// "fill" steps (code): exact, but spaces and capital letters don't matter.
const squash = (s) => String(s || "").toLowerCase().replace(/\s+/g, "");
export const checkFill = (input, answers) => answers.some((a) => squash(a) === squash(input) && squash(input) !== "");

// "order" steps: is the list in the same order as the correct one?
export const checkOrder = (picked, items) => picked.length === items.length && picked.every((x, k) => x === items[k]);

// "build" steps (HTML/CSS): every regex must match. Returns the messages of the checks that failed.
export function runChecks(code, checks) {
  return checks.filter((c) => !new RegExp(c.re, "i").test(code)).map((c) => c.msg);
}

// A hint for a failed JS test, so feedback says WHY, not only pass/fail.
export function testHint(r) {
  if (r.ok) return "";
  if (r.error) {
    if (/is not defined/.test(r.error)) return "A name is not defined: check spelling, and that the function keeps its original name.";
    if (/Unexpected token|SyntaxError|missing/i.test(r.error)) return "Syntax error: look for a missing ), }, quote or comma.";
    if (/is not a function/.test(r.error)) return "You are calling something that is not a function — check the name.";
    return "Your code stopped with an error. Read the message above.";
  }
  if (r.got === undefined) return "Your function returns nothing (undefined). Did you forget return?";
  if (typeof r.got !== typeof r.expect) return `It returned a ${typeof r.got}, but a ${typeof r.expect} was expected.`;
  if (typeof r.expect === "number") return r.got > r.expect ? "The result is too big — check the operation." : "The result is too small — check the operation or the loop.";
  if (typeof r.expect === "string") return "Compare letter by letter: spaces, capitals and symbols must match exactly.";
  return "The result is different from what was expected.";
}

// "build" steps in JS mode: run the student's code and call each test.
// The code is YOUR OWN code, running in YOUR OWN app, so running it is OK here.
export function runJsTests(code, tests) {
  return tests.map((t) => {
    try {
      // eslint-disable-next-line no-new-func
      const got = new Function(`${code}\n;return (${t.call});`)();
      return { call: t.call, ok: JSON.stringify(got) === JSON.stringify(t.expect), got, expect: t.expect };
    } catch (err) {
      return { call: t.call, ok: false, error: String(err.message || err), expect: t.expect };
    }
  });
}

// Shuffle a copy of a list (used for answer options, "order" and "match" steps).
export function shuffle(list, rnd = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  // Never show "order" steps already solved.
  if (a.length > 1 && a.every((x, k) => x === list[k])) [a[0], a[1]] = [a[1], a[0]];
  return a;
}

// Is this step a question (something you answer) or only an explanation?
export const isQuestion = (step) => step.type !== "learn";

// ---------- checking NEW lessons (made by Claude every day) ----------

const STEP_TYPES = ["learn", "choice", "type", "fill", "order", "match", "build", "pc3d"];
export const SUBJECTS_OK = ["Programming", "Hardware & Software", "Tools", "Networks", "Security", "AI", "Math", "English", "Economy", "Other"];

// Returns a list of problems. An empty list means the lesson is OK.
// The tests use it too, so built-in lessons and new lessons follow the same rules.
export function validateLesson(l) {
  const bad = [];
  const need = (cond, msg) => { if (!cond) bad.push(msg); };
  if (!l || typeof l !== "object") return ["lesson is missing"];
  need(typeof l.id === "string" && /^[a-z0-9-]+$/.test(l.id), "id must use a-z, 0-9 and -");
  need(l.title && l.es, "needs title and es");
  need(SUBJECTS_OK.includes(l.subject), `subject must be one of: ${SUBJECTS_OK.join(", ")}`);
  need(Number.isFinite(l.minutes), "needs minutes");
  need(Array.isArray(l.steps) && l.steps.length >= 4, "needs at least 4 steps");
  need(Array.isArray(l.steps) && l.steps.some((s) => s.type !== "learn"), "needs questions");
  need((l.terms || []).every((t) => t.term && t.definition && t.translation), "every term needs term, definition and translation");
  (l.steps || []).forEach((s, k) => {
    const at = `step ${k + 1} (${s?.type})`;
    if (!STEP_TYPES.includes(s?.type)) return bad.push(`${at}: unknown type`);
    try {
      switch (s.type) {
        case "learn": need(s.title && s.body, `${at}: needs title and body`); break;
        case "choice":
          need(Array.isArray(s.options) && s.options.length >= 2 && s.answer >= 0 && s.answer < s.options.length, `${at}: answer index is wrong`);
          need(new Set(s.options).size === s.options.length, `${at}: repeated options`);
          break;
        case "type": need(s.q && s.answers?.length && checkTyped(s.answers[0], s.answers) === "right", `${at}: needs q and answers`); break;
        case "fill":
          need(String(s.code).split("___").length === 2, `${at}: needs exactly one ___`);
          need(s.answers?.length && checkFill(s.answers[0], s.answers), `${at}: needs answers`);
          break;
        case "order": need(s.items?.length >= 3 && new Set(s.items).size === s.items.length, `${at}: needs 3+ different items`); break;
        case "match": {
          const L = (s.pairs || []).map((p) => p[0]); const R = (s.pairs || []).map((p) => p[1]);
          need(L.length >= 3 && new Set(L).size === L.length && new Set(R).size === R.length, `${at}: needs 3+ pairs, no repeats`);
          break;
        }
        case "pc3d": // PC Lab in a lesson: find a part, or build the whole PC
          need(s.q && (s.task === "build" || (s.task === "find" && PC_PART_IDS.includes(s.target))), `${at}: task must be "build" or "find" with a target part (${PC_PART_IDS.join(", ")})`);
          break;
        case "build":
          need(typeof s.starter === "string" && typeof s.solution === "string", `${at}: needs starter and solution`);
          if (s.mode === "js") {
            need(runJsTests(s.solution, s.tests || []).every((r) => r.ok) && s.tests?.length, `${at}: solution must pass its tests`);
            need(runJsTests(s.starter, s.tests || []).some((r) => !r.ok), `${at}: starter must not pass yet`);
          } else {
            need(s.checks?.length && runChecks(s.solution, s.checks).length === 0, `${at}: solution must pass its checks`);
            need(runChecks(s.starter, s.checks || []).length > 0, `${at}: starter must not pass yet`);
          }
          break;
      }
    } catch (err) {
      bad.push(`${at}: ${err.message}`);
    }
  });
  return bad;
}

// A "pack" is one file that Claude leaves in the inbox. Kinds:
//   { kind: "lesson", pathId, unit: { id, title, es }, lesson: {...} }
//   { kind: "path", path: { id, title, es, icon, color, goal } }   → opens a "coming soon" path (or a new one)
//   { kind: "proposals", date, items: [{ id, title, why, type }] }
export function validatePack(pack, paths) {
  if (!pack || typeof pack !== "object") return ["not a JSON object"];
  if (pack.kind === "lesson") {
    const bad = validateLesson(pack.lesson);
    if (!pack.unit?.id || !pack.unit?.title) bad.push("needs unit.id and unit.title");
    const exists = paths.some((p) => (p.units || []).some((u) => u.lessons.some((l) => l.id === pack.lesson?.id)));
    if (exists) bad.push(`a lesson with id "${pack.lesson.id}" already exists`);
    return bad;
  }
  if (pack.kind === "path") {
    const p = pack.path || {};
    return p.id && p.title && p.es && p.goal ? [] : ["path needs id, title, es and goal"];
  }
  if (pack.kind === "term") return validateTerm(pack.term);
  if (pack.kind === "proposals") {
    return Array.isArray(pack.items) && pack.items.every((i) => i.id && i.title) ? [] : ["proposals need items with id and title"];
  }
  return [`unknown kind "${pack.kind}"`];
}

// Put an approved pack inside the paths (changes the `paths` list).
export function mergePack(paths, pack) {
  if (pack.kind === "term") { addTerm(pack.term); return; }
  if (pack.kind === "path") {
    const old = paths.find((p) => p.id === pack.path.id);
    const ready = { icon: "✦", color: "#3dfcb4", ...pack.path, units: old?.units || [], soon: false };
    if (old) Object.assign(old, ready); else paths.push(ready);
    return;
  }
  if (pack.kind !== "lesson") return;
  let path = paths.find((p) => p.id === pack.pathId);
  if (!path) return;
  if (path.soon) { path.soon = false; path.units = path.units || []; }
  let unit = path.units.find((u) => u.id === pack.unit.id);
  if (!unit) { unit = { id: pack.unit.id, title: pack.unit.title, es: pack.unit.es || "", lessons: [] }; path.units.push(unit); }
  unit.lessons.push({ ...pack.lesson, fromInbox: true });
}

// ---------- mastery level of a path (inspired by Khan Academy) ----------
// Based on real competence: lessons finished AND how well you did them (fewest mistakes).
export const LEVELS = ["Not started", "Beginner", "Familiar", "Proficient", "Mastered"];
// What each level means — observable, so the level is a real signal of competence.
export const LEVEL_RULES = [
  "You haven't started this path yet.",
  "You finished at least one lesson.",
  "You finished a third of the lessons.",
  "You finished two thirds of the lessons.",
  "You finished every lesson with few mistakes AND built the final project.",
];
// The main route (StudyLab 4): learn how to learn first, then the foundations of computing in order
// (hardware → networks → programming → math → security → tools → AI). The other paths are electives.
export const CORE_ROUTE = ["study", "hw", "net", "prog", "math", "sec", "tools", "ai"];
export function masteryLevel(path, progress) {
  const list = allLessons(path);
  if (!list.length) return { level: 0, name: LEVELS[0], pct: 0 };
  const done = list.filter((l) => progress.done[l.id]);
  const pct = Math.round((done.length / list.length) * 100);
  const clean = done.filter((l) => (progress.done[l.id].best ?? 9) <= 1).length; // 0-1 mistakes
  let level = 0;
  if (done.length) level = 1;
  if (pct >= 34) level = 2;
  if (pct >= 67) level = 3;
  if (pct === 100 && clean / list.length >= 0.8 && progress.projects?.[path.id]) level = 4;
  return { level, name: LEVELS[level], pct };
}
