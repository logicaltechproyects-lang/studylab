// Tests for the Learn section: run with  node tests/learn-test.mjs
// 1) Checks that EVERY lesson is well written (valid answers, solutions that pass their own checks).
// 2) Checks the rules: unlocking in order, XP, answer checking.
import { PATHS } from "../src/js/paths/index.js";
import {
  allLessons, lessonState, nextLesson, finishLesson, pathProgress, loadProgress, saveProgress,
  checkFill, checkOrder, checkTyped, runChecks, runJsTests, shuffle, weekXp, validateLesson, validatePack, mergePack,
} from "../src/js/learn.js";

let fails = 0;
const ok = (cond, msg) => { if (!cond) fails++; if (!cond || process.env.VERBOSE) console.log((cond ? "PASS " : "FAIL ") + msg); };

// ---------- 1. content ----------
const SUBJECTS = ["Programming", "Hardware & Software", "Tools", "Networks", "Security", "AI", "Math", "English", "Economy", "Other"];
const ids = new Set();
let steps = 0;
for (const path of PATHS.filter((p) => !p.soon)) {
  for (const l of allLessons(path)) {
    ok(!ids.has(l.id), `${l.id}: unique id`);
    ids.add(l.id);
    ok(SUBJECTS.includes(l.subject), `${l.id}: subject "${l.subject}" exists`);
    ok(l.steps.length >= 4, `${l.id}: has at least 4 steps`);
    ok(l.steps.some((s) => s.type !== "learn"), `${l.id}: has questions`);
    ok((l.terms || []).every((t) => t.term && t.definition && t.translation), `${l.id}: terms are complete`);
    for (const [k, s] of l.steps.entries()) {
      steps++;
      const where = `${l.id} step ${k + 1} (${s.type})`;
      switch (s.type) {
        case "learn": ok(s.title && s.body, `${where}: has title and body`); break;
        case "choice":
          ok(s.options.length >= 2 && s.answer >= 0 && s.answer < s.options.length, `${where}: answer index is valid`);
          ok(new Set(s.options).size === s.options.length, `${where}: options are different`);
          break;
        case "type": ok(s.answers?.length && checkTyped(s.answers[0], s.answers) === "right", `${where}: its answer is accepted`); break;
        case "fill":
          ok(s.code.split("___").length === 2, `${where}: exactly one blank`);
          ok(checkFill(s.answers[0], s.answers), `${where}: its answer is accepted`);
          break;
        case "order":
          ok(s.items.length >= 3 && new Set(s.items).size === s.items.length, `${where}: 3+ different items`);
          break;
        case "match": {
          const L = s.pairs.map((p) => p[0]); const R = s.pairs.map((p) => p[1]);
          ok(new Set(L).size === L.length && new Set(R).size === R.length, `${where}: no repeated sides`);
          break;
        }
        case "build":
          if (s.mode === "js") {
            ok(runJsTests(s.solution, s.tests).every((r) => r.ok), `${where}: solution passes its tests`);
            ok(runJsTests(s.starter, s.tests).some((r) => !r.ok), `${where}: starter does NOT pass yet`);
          } else {
            ok(runChecks(s.solution, s.checks).length === 0, `${where}: solution passes its checks ${runChecks(s.solution, s.checks)}`);
            ok(runChecks(s.starter, s.checks).length > 0, `${where}: starter does NOT pass yet`);
            s.checks.forEach((c) => new RegExp(c.re, "i")); // throws if a regex is broken
          }
          break;
        case "pc3d": // PC Lab inside a lesson
          ok(s.q && (s.task === "build" || (s.task === "find" && ["glass", "gpu", "ram", "fans", "cooling", "cpu", "ssd", "psu", "board", "case"].includes(s.target))), `${where}: pc3d needs a task and a real part`);
          break;
        default: ok(false, `${where}: unknown type`);
      }
    }
  }
}
console.log(`content: ${ids.size} lessons, ${steps} steps checked`);

// ---------- 2. rules ----------
const mem = new Map();
const store = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
const web = PATHS.find((p) => p.id === "web");
const [l1, l2, l3] = allLessons(web);

let p = loadProgress(store);
ok(p.goal === 20 && Object.keys(p.done).length === 0, "empty progress, goal 20");
ok(lessonState(web, l1.id, p) === "current", "first lesson is open");
ok(lessonState(web, l2.id, p) === "locked", "second lesson is locked");
ok(nextLesson(web, p).id === l1.id, "next lesson = first");

ok(finishLesson(p, l1.id, 0, "2026-12-07") === 15, "perfect first lesson = 15 XP");
ok(finishLesson(p, l2.id, 2, "2026-12-07") === 10, "first lesson with mistakes = 10 XP");
ok(finishLesson(p, l1.id, 0, "2026-12-07") === 5, "practice again = 5 XP");
ok(p.xp["2026-12-07"] === 30, "XP of the day adds up");
ok(lessonState(web, l3.id, p) === "current", "third lesson opens after the first two");
ok(pathProgress(web, p).done === 2, "path progress counts done lessons");
ok(p.done[l1.id].times === 2 && p.done[l1.id].best === 0, "lesson remembers times and best");
saveProgress(p, store);
ok(loadProgress(store).done[l2.id].best === 2, "progress is saved and loaded");
ok(weekXp(p, new Date(2026, 11, 7)).at(-1).xp === 30, "week chart ends today");

ok(checkFill(" HREF ", ["href"]), "fill ignores spaces and capitals");
ok(!checkFill("", ["href"]), "fill: empty is wrong");
ok(checkOrder(["a", "b"], ["a", "b"]) && !checkOrder(["b", "a"], ["a", "b"]), "order check");
ok(checkTyped("shop.co", ["shop.com"]) === "almost", "typed: one typo = almost");
ok(checkTyped("15001", ["15000"]) === "wrong" && checkTyped("₡15 000", ["15000"]) === "right", "typed numbers must be exact");
ok(runChecks("<h1>Hi</h1>", [{ re: "<h1>", msg: "x" }, { re: "<p>", msg: "need p" }])[0] === "need p", "build checks report what is missing");
ok(runJsTests("function f(){ throw new Error('boom') }", [{ call: "f()", expect: 1 }])[0].error === "boom", "js tests catch errors");
const sh = shuffle([1, 2, 3, 4], () => 0.99);
ok(sh.join() !== "1,2,3,4" && sh.length === 4, "shuffle never returns the solved order");

// ---------- 3. new lessons from the inbox ----------
for (const l of allLessons(web)) { const bad = validateLesson(l); ok(!bad.length, `${l.id}: validateLesson ${bad.join("; ")}`); }
const draft = JSON.parse(JSON.stringify(allLessons(web)[0]));
delete draft.unit; delete draft.unitIndex; delete draft.index;
draft.id = "web-7-1";
const pack = { kind: "lesson", pathId: "web", unit: { id: "web-u7", title: "Extra", es: "Extra" }, lesson: draft };
const paths2 = JSON.parse(JSON.stringify(PATHS.map((p) => ({ ...p }))));
ok(validatePack(pack, paths2).length === 0, "a good lesson pack is valid");
ok(validatePack({ ...pack, lesson: { ...draft, id: "web-1-1" } }, paths2).some((m) => m.includes("already exists")), "repeated id is rejected");
ok(validateLesson({ ...draft, steps: [{ type: "choice", q: "x", options: ["a", "b"], answer: 5 }] }).length > 0, "broken lesson is rejected");
mergePack(paths2, pack);
ok(paths2.find((p) => p.id === "web").units.at(-1).lessons[0].id === "web-7-1", "approved lesson goes into a new unit at the end");
mergePack(paths2, { kind: "lesson", pathId: "web", unit: { id: "web-u7", title: "Extra" }, lesson: { ...draft, id: "web-7-2" } });
ok(paths2.find((p) => p.id === "web").units.at(-1).lessons.length === 2, "second lesson joins the same unit");
paths2.push({ id: "future", title: "Future", es: "Futuro", goal: "x", soon: true });
mergePack(paths2, { kind: "path", path: { id: "future", title: "Future", es: "Futuro", goal: "x" } });
mergePack(paths2, { kind: "lesson", pathId: "future", unit: { id: "future-u1", title: "Basics" }, lesson: { ...draft, id: "future-1-1" } });
const fut = paths2.find((p) => p.id === "future");
ok(!fut.soon && fut.units[0].lessons.length === 1, "a coming-soon path opens with its first lesson");
ok(validatePack({ kind: "proposals", items: [{ id: "a", title: "b" }] }, paths2).length === 0, "proposals pack is valid");

console.log(fails ? `\n${fails} FAILED` : "\nALL PASS");
process.exit(fails ? 1 : 0);
