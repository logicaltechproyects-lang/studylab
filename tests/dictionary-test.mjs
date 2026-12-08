// Tests for the Tech Dictionary and the Math engine:  node tests/dictionary-test.mjs
// - every term follows the rules (and the "in context" answer is valid)
// - every Python example really prints its "output" (runs real Python)
// - every math topic generates problems whose own answer is accepted, with 3 solution steps
import { execFileSync } from "node:child_process";
import { TERMS, validateTerm, termOfTheDay, stage, dictStats } from "../src/js/dictionary/index.js";
import { TOPICS, rng, checkMath, showAnswer, recordAnswer, topicLevel, diagnose } from "../src/js/math.js";
import { PY_PRACTICE } from "../src/js/dictionary/python-practice.js";
import { CHALLENGES, harness } from "../src/js/lab.js";

let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log("FAIL " + m); } };

// ---------- dictionary ----------
for (const t of TERMS) { const bad = validateTerm(t); ok(!bad.length, `${t.id}: ${bad.join("; ")}`); }
const ids = new Set(TERMS.map((t) => t.id));
ok(ids.size === TERMS.length, "term ids are unique");
console.log(`dictionary: ${TERMS.length} terms checked`);

let py = 0;
for (const t of TERMS.filter((x) => x.output !== undefined && !/input\(|Traceback|\/ 0/.test(x.use))) {
  try {
    const out = execFileSync("python", ["-I", "-c", t.use], { encoding: "utf8", timeout: 10000 }).replace(/\r/g, "").trimEnd();
    ok(out === t.output, `${t.id}: Python printed\n${out}\nbut the dictionary says\n${t.output}`);
    py++;
  } catch (err) { ok(false, `${t.id}: Python error ${err.message.split("\n")[0]}`); }
}
for (const [id, list] of Object.entries(PY_PRACTICE)) {
  ok(ids.has(id), `python practice for unknown term ${id}`);
  for (const ex of list) {
    const out = execFileSync("python", ["-I", "-c", ex.code], { encoding: "utf8", timeout: 10000 }).replace(/\r/g, "").trimEnd();
    ok(out === ex.output, `${id}: practice prints\n${out}\nnot\n${ex.output}`);
    py++;
  }
}
console.log(`python: ${py} examples run and compared`);
for (const c of CHALLENGES) {
  const run = (code) => JSON.parse(execFileSync("python", ["-I", "-c", harness(code, c.tests)], { encoding: "utf8", timeout: 15000 }).trim().split("\n").pop());
  ok(run(c.solution).results.every((r) => r.ok), `lab ${c.id}: the solution must pass its tests`);
  ok(!run(c.starter).results.every((r) => r.ok), `lab ${c.id}: the starter must NOT pass yet`);
  ok(c.terms.every((t) => ids.has(t) || ["modulo", "algorithm"].includes(t)), `lab ${c.id}: links to known terms`);
}
console.log(`python lab: ${CHALLENGES.length} challenges checked with real Python`);

const d = {};
ok(termOfTheDay(d, "2026-12-08").level === 1, "term of the day starts with level 1");
ok(termOfTheDay(d, "2026-12-08").id === termOfTheDay(d, "2026-12-08").id, "term of the day is stable during the day");
d.localhost = { learned: 1 }; ok(stage("localhost", d) === 1, "stage 1 = learned");
d.localhost.explained = "my words"; ok(stage("localhost", d) === 2, "stage 2 = explained");
d.localhost.checked = true; ok(stage("localhost", d) === 3, "stage 3 = understood");
ok(dictStats(d).understood === 1, "stats count understood terms");
ok(validateTerm({ ...TERMS[0] }).some((m) => m.includes("already exists")), "a repeated term is rejected");

// ---------- math ----------
let problems = 0;
for (const t of TOPICS) {
  const r = rng(1234);
  for (let i = 0; i < 200; i++) {
    const p = t.gen(r);
    const ans = p.kind === "set" ? (p.ordered ? `x=${p.answer[0]}, y=${p.answer[1]}` : p.answer.join(", ")) : showAnswer(p);
    ok(checkMath(p, ans), `${t.id}: own answer rejected — ${p.q} → ${ans}`);
    ok(p.steps.length === 3 && p.steps.every(Boolean), `${t.id}: needs 3 solution steps`);
    problems++;
  }
}
console.log(`math: ${TOPICS.length} topics, ${problems} problems checked`);
ok(checkMath({ kind: "number", answer: 0.6 }, "3/5"), "fractions are accepted");
ok(checkMath({ kind: "number", answer: -4 }, "x = -4"), "'x = -4' is accepted");
ok(checkMath({ kind: "text", answer: "5x-4" }, "5X - 4"), "spaces and capitals don't matter");
ok(!checkMath({ kind: "number", answer: 12 }, "13"), "a wrong number is rejected");
ok(!checkMath({ kind: "set", ordered: true, answer: [3, -5] }, "x=-5, y=3"), "systems: x and y in the right order");
{
  const t = TOPICS.find((x) => x.id === "inequalities");
  let p; const r = rng(3); do { p = t.gen(r); } while (!p.mis.length);
  ok(diagnose(p, p.mis[0].t).includes("FLIP"), "diagnose explains the unflipped inequality");
  ok(diagnose(p, p.answer) === "", "diagnose is silent for the right answer");
}
const m = {};
for (let i = 0; i < 25; i++) recordAnswer(m, "slope", true);
ok(topicLevel(m.slope) === 4, "25 right in a row = Mastered");
recordAnswer(m, "hex", false);
ok(topicLevel(m.hex) === 1, "one wrong answer = Practicing");

console.log(fails ? `\n${fails} FAILED` : "\nALL PASS");
process.exit(fails ? 1 : 0);
