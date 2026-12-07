// Unit tests for english.js — run with: node tests/english-test.mjs
import { makeCloze, checkAnswer, findWord } from "../src/js/english.js";
let fail = 0;
const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fail++; };
const c = (s, w) => makeCloze(s, w)?.answer;
ok(c("We deployed the new version on Friday.", "deploy") === "deployed", "deploy → deployed");
ok(c("She is using Git.", "use") === "using", "use → using");
ok(c("Linux servers are very reliable.", "reliable") === "reliable", "exact word");
ok(c("Please set up the router first.", "set up") === "set up", "phrasal verb");
ok((() => { makeCloze("I love C++ programming.", "C++"); return true; })(), "C++ does not crash");
ok(c("The cat sleeps.", "deploy") === undefined, "word missing → null");
ok(c("Undeployable code.", "deploy") === undefined, "no match inside other words");
ok(checkAnswer("Deployed", ["deployed", "deploy"]) === "right", "case-insensitive right");
ok(checkAnswer("deplyed", ["deployed"]) === "almost", "1 typo → almost");
ok(checkAnswer("cat", ["deploy"]) === "wrong", "wrong");
ok(checkAnswer("", ["deploy"]) === "wrong", "empty → wrong");
ok(checkAnswer("ram", ["rom"]) === "wrong", "short words need exact answer");
ok(findWord("Commits are small.", "commit")?.text === "Commits", "plural");
process.exit(fail ? 1 : 0);
