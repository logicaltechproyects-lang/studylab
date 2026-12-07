// learn.js — the "brain" of the Learn section, with no screens (so it can be tested with Node).
// It knows: which lessons you finished, which one is next, how much XP you earned,
// and how to check each type of answer.
//
// Progress is saved in localStorage under "studylab.learn":
//   { done: { "web-1-1": { at, xp, best, times } }, xp: { "2026-12-07": 30 }, goal: 20 }

import { checkAnswer } from "./english.js";

export const LEARN_KEY = "studylab.learn";
export const GOALS = [10, 20, 30, 50]; // daily XP goals you can choose
const XP_LESSON = 10;   // finishing a lesson the first time
const XP_PERFECT = 5;   // bonus: no mistakes
const XP_PRACTICE = 5;  // doing a finished lesson again

const day = (d = new Date()) => d.toLocaleDateString("en-CA"); // YYYY-MM-DD

// ---------- saving ----------

export function loadProgress(store = globalThis.localStorage) {
  try {
    const p = JSON.parse(store.getItem(LEARN_KEY) || "{}");
    return { done: p.done || {}, xp: p.xp || {}, goal: GOALS.includes(p.goal) ? p.goal : 20 };
  } catch {
    return { done: {}, xp: {}, goal: 20 };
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
export const checkTyped = (input, answers) => checkAnswer(input, answers);

// "fill" steps (code): exact, but spaces and capital letters don't matter.
const squash = (s) => String(s || "").toLowerCase().replace(/\s+/g, "");
export const checkFill = (input, answers) => answers.some((a) => squash(a) === squash(input) && squash(input) !== "");

// "order" steps: is the list in the same order as the correct one?
export const checkOrder = (picked, items) => picked.length === items.length && picked.every((x, k) => x === items[k]);

// "build" steps (HTML/CSS): every regex must match. Returns the messages of the checks that failed.
export function runChecks(code, checks) {
  return checks.filter((c) => !new RegExp(c.re, "i").test(code)).map((c) => c.msg);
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
