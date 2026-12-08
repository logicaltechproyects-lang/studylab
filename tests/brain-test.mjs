// Tests for the Brain graph and brain.md:  node tests/brain-test.mjs
import { PATHS } from "../src/js/paths/index.js";
import { buildGraph, buildSummary, neighborMap, mastery } from "../src/js/brain.js";

let fails = 0;
const ok = (c, m) => { if (!c) fails++; console.log((c ? "PASS " : "FAIL ") + m); };

const now = Date.UTC(2026, 11, 7);
const card = (interval, reps, due) => ({ interval, reps, due, ease: 2.5, lapses: 0 });
const terms = [
  { id: "a", term: "server", subject: "Networks", translation: "servidor", related: ["client"], card: card(30, 4, now + 9e9) },
  { id: "b", term: "client", subject: "Networks", related: [], card: card(1, 1, now - 1) },
  { id: "c", term: "API", subject: "Programming", related: ["JSON"], card: card(0, 0, now) },
];
const progress = { done: { "web-1-1": { best: 0, times: 1 } }, xp: { "2026-12-07": 15 }, goal: 20 };

const empty = buildGraph({ paths: PATHS, progress: { done: {} }, terms: [], now });
ok(empty.nodes.length === 0 && empty.links.length === 0, "nothing studied = empty brain");

const g = buildGraph({ paths: PATHS, progress, terms, now });
const ids = new Set(g.nodes.map((n) => n.id));
ok(ids.has("term:server") && ids.has("subject:Networks"), "terms and their subjects are nodes");
ok(ids.has("lesson:web-1-1") && ids.has("unit:web-u1") && ids.has("path:web"), "finished lesson brings its unit and path");
ok(!ids.has("lesson:web-1-2"), "unfinished lessons are NOT in the brain");
ok(!g.links.some((l) => l.target === "term:json" || l.source === "term:json"), "related terms not in the notebook are skipped");
ok(g.links.some((l) => l.kind === "related"), "related terms are linked");
ok(g.links.some((l) => l.kind === "taught" && [l.source, l.target].includes("term:server")), "lesson is linked to the words it taught");
ok(new Set(g.links.map((l) => [l.source, l.target].sort().join())).size === g.links.length, "no duplicate links");
ok(neighborMap(g).get("term:server").has("term:client"), "neighbors work");
ok(mastery(card(21, 3)) === 1 && mastery(card(0, 0)) === 0, "mastery goes from 0 to 1");
ok(g.nodes.find((n) => n.id === "term:client").due === true, "due terms are marked");

const md = buildSummary({ paths: PATHS, progress, terms, now });
ok(md.includes("Web for Business (web): 1/"), "summary shows path progress");
ok(md.includes("next: web-1-2"), "summary shows the next lesson");
ok(md.includes("solid (1): server"), "summary lists solid terms");
ok(md.includes("2026-12-07: 15"), "summary shows activity");

console.log(fails ? `\n${fails} FAILED` : "\nALL PASS");
process.exit(fails ? 1 : 0);
