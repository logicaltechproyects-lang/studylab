// PC Lab: parts data, matching 3D node names and the build-order check.
import { PARTS, MY_LAPTOP, NEEDS, takeApartOrder, buildOrder, checkBuildStep } from "../src/js/pclab-parts.js";

let fails = 0;
const ok = (cond, msg) => { if (!cond) fails++; console.log((cond ? "PASS " : "FAIL ") + msg); };

ok(PARTS.length >= 8 && new Set(PARTS.map((p) => p.id)).size === PARTS.length, "parts have unique ids");
ok(PARTS.every((p) => p.name && p.es && p.what && p.connects && p.laptop), "every part has name, Spanish line, what, connects and laptop");
ok(new Set(PARTS.map((p) => p.order)).size === PARTS.length, "every part has its own take-apart position");
ok(takeApartOrder()[0].id === "glass" && buildOrder()[0].id === "case", "take apart starts with the panel; build starts with the case");
ok(Object.keys(NEEDS).length === PARTS.length, "every part has its build prerequisites");
// the reverse of the take-apart order must itself be a valid build
const done = []; ok(buildOrder().every((p) => { const r = checkBuildStep(done, p.id); done.push(p.id); return r.ok; }), "building in reverse take-apart order is valid");
ok(checkBuildStep(["case", "board"], "ram").ok && checkBuildStep(["case", "board"], "ssd").ok, "CPU, RAM and SSD can go in any order");
ok(!checkBuildStep(["case", "board", "fans"], "cooling").ok, "the cooler needs the CPU first");
ok(!checkBuildStep(["case"], "glass").ok, "the glass goes on last");
ok(checkBuildStep([], "case").ok, "the case goes in first");
const wrong = checkBuildStep([], "gpu");
ok(!wrong.ok && /Motherboard/.test(wrong.why), "a wrong build step explains what comes first");
ok(checkBuildStep(["board"], "cpu", ["board", "cpu"]).ok, "a shorter order (parts the model has) works");
ok(MY_LAPTOP.name === "HP EliteBook 840 G5" && MY_LAPTOP.steps.length >= 5, "your laptop has its parts and HP's steps");

// the lesson's build game (pclab-mini.js only loads three.js when it draws, so Node can test the rules)
const { buildGame } = await import("../src/js/pclab-mini.js");
const g = buildGame();
ok(!g.tryPlace("gpu").ok && g.mistakes === 1, "build game: a part too early is a mistake");
ok(g.next === "case", "build game: the hint points to a part that fits now");
for (const p of buildOrder()) g.tryPlace(p.id);
ok(g.done && g.placed.length === 10, "build game: the whole PC can be built");
ok(!g.tryPlace("case").ok, "build game: a part cannot go in twice");

// laptop
const L = await import("../src/js/pclab-parts.js");
const lo = L.laptopBuildOrder().map((p) => p.id), lp = [];
let lok = true; for (const id of lo) { if (!L.checkBuildStep(lp, id, lo, L.LAPTOP_PARTS, L.LAPTOP_NEEDS).ok) lok = false; lp.push(id); }
ok(lok && lo.length === 10, "laptop: the reverse of HP's order builds it");
ok(!L.checkBuildStep(["deck"], "bottom", lo, L.LAPTOP_PARTS, L.LAPTOP_NEEDS).ok, "laptop: the bottom cover goes on last");
ok(!L.checkBuildStep(["deck"], "ram", lo, L.LAPTOP_PARTS, L.LAPTOP_NEEDS).ok, "laptop: RAM needs the motherboard");
ok(L.laptopTakeApartOrder()[1].id === "battery", "laptop: the battery comes out right after the cover");
ok(L.PORTS.length >= 8 && L.PORTS.every((p) => p.name && p.what && p.tip && p.es), "every port is explained");
ok(L.LAPTOP_PARTS.every((p) => p.what && p.connects && p.laptop), "every laptop part is explained");

console.log(fails ? `\n${fails} FAILED` : "\nALL PASS");
process.exit(fails ? 1 : 0);
