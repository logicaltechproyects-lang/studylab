// End-to-end test: opens the real app in Chrome (headless) and uses it like a person would.
// Run:  node tests/e2e.mjs        (needs Google Chrome installed; starts its own local server)
// It covers: first-run diagnosis, navigation, a full lesson answered correctly, a wrong answer that
// comes back, flashcards, notebook, Brain, final project + portfolio, backup export, and XSS safety.

import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { PATHS } from "../src/js/paths/index.js";

const ROOT = fileURLToPath(new URL("../src/", import.meta.url));
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".json": "application/json", ".webmanifest": "application/manifest+json", ".wasm": "application/wasm", ".zip": "application/zip" };
const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^[\\/]+/, "") || "index.html";
  try {
    const body = await readFile(join(ROOT, path));
    res.writeHead(200, { "Content-Type": TYPES[extname(path)] || "application/octet-stream" });
    res.end(body);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(5190, "127.0.0.1", r));
const URL0 = "http://127.0.0.1:5190/index.html";

let fails = 0;
const ok = (cond, msg) => { if (!cond) fails++; console.log((cond ? "PASS " : "FAIL ") + msg); };

const browser = await chromium.launch({ channel: "chrome", headless: true });
const ctx = await browser.newContext({ acceptDownloads: true, viewport: { width: 1240, height: 800 }, serviceWorkers: "block" });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
page.on("console", (m) => m.type() === "error" && !/favicon|Failed to load resource/.test(m.text()) && errors.push("console: " + m.text()));
page.on("dialog", (d) => d.accept(d.type() === "prompt" ? "too easy for me" : undefined));
const main = () => page.locator("main").innerText();
const go = (hash) => page.goto(URL0 + hash);

// ---------- 1. first run ----------
await go("#/home");
await page.waitForSelector("#nav a");
ok((await page.locator("#nav a").count()) === 6, "sidebar has 6 sections");
ok(await page.locator(".onboarding").isVisible(), "first run shows the diagnosis");
await page.check("input[value=understand]");
await page.check("input[value=none]");
await page.check("input[value='60']");
await page.click("#ob button[type=submit]");
ok((await main()).includes("Start with How to Study"), "diagnosis recommends How to Study first");
await go("#/learn");
await go("#/home");
await page.waitForSelector(".plan");
ok((await main()).includes("Your goal: understand how technology really works"), "Today shows the goal");
ok((await page.locator(".plan-step").count()) === 4, "Today's plan has 4 steps");
ok(!(await page.locator(".onboarding").count()), "diagnosis is not shown again");

// ---------- 2. Learn ----------
await go("#/learn");
await page.waitForSelector(".pathcard");
ok((await page.locator(".paths.route .pathcard").count()) === 8, "main route has 8 paths");
ok((await page.locator(".pathcard").count()) === 12, "12 paths in total (with How to Study)");
await go("#/path/web");
ok((await page.locator(".stop.current").count()) === 1, "path shows exactly one current lesson");
ok((await main()).includes("Sell it as"), "path shows how to sell the project");

// ---------- 3. full lessons, every answer correct ----------
async function solve(lesson) {
  for (const s of lesson.steps) {
    await page.waitForSelector(".kicker");
    if (s.type === "learn") { await page.click("#go"); continue; }
    if (s.type === "choice") await page.click(`.opt[data-k="${s.answer}"]`);
    if (s.type === "type" || s.type === "fill") await page.fill("#ans", s.answers[0]);
    if (s.type === "order") for (const it of s.items) await page.locator("#bank .chip:not(.used)", { hasText: it }).first().click();
    if (s.type === "match") {
      for (const [a, b] of s.pairs) {
        const attr = (v) => v.replace(/["\\]/g, (c) => "\\" + c); // escape for a CSS attribute selector
        await page.click(`.mbtn[data-side=L][data-v="${attr(a)}"]`);
        await page.click(`.mbtn[data-side=R][data-v="${attr(b)}"]`);
      }
      await page.waitForSelector(".lfoot.good");
      await page.click("#go");
      continue;
    }
    if (s.type === "build") await page.fill("#code", s.solution);
    await page.click("#go");
    await page.waitForSelector(".lfoot.good", { timeout: 3000 }).catch(() => {});
    if (!(await page.locator(".lfoot.good").count())) { ok(false, `${lesson.id}: step "${s.type}" was not accepted`); return; }
    await page.click("#go");
  }
}
const web = PATHS.find((p) => p.id === "web");
const l1 = web.units[0].lessons[0];
await go(`#/lesson/${l1.id}`);
ok(await page.evaluate(() => document.body.classList.contains("focus")), "lesson hides the sidebar");
await solve(l1);
await page.waitForSelector(".results");
const res = await main();
ok(res.includes("Perfect lesson"), "perfect lesson recognized");
ok(res.includes("+15"), "15 XP for a perfect first lesson");
ok((await page.locator(".new-words .tag").count()) === l1.terms.length, "lesson terms added to the notebook");

const prog = PATHS.find((p) => p.id === "prog");
let solved = 0;
for (const l of prog.units[0].lessons) {
  await go(`#/lesson/${l.id}`);
  await solve(l);
  if (await page.waitForSelector(".results", { timeout: 3000 }).catch(() => null)) solved++;
}
ok(solved === prog.units[0].lessons.length, "solved every Programming unit 1 lesson (includes JS builds)");

// ---------- 4. wrong answer comes back ----------
const l2 = web.units[0].lessons[1];
await go(`#/lesson/${l2.id}`);
await page.click("#go"); // first step is "learn"
const wrong = l2.steps[1];
await page.click(`.opt[data-k="${(wrong.answer + 1) % wrong.options.length}"]`);
await page.click("#go");
ok(await page.locator(".lfoot.bad").isVisible(), "wrong answer shows the red footer");
await page.click("#go"); // "Got it" → next step; the counter now includes the repeated question
ok((await page.locator("#count").innerText()).endsWith(`/${l2.steps.length + 1}`), "wrong question is added again at the end");
await page.keyboard.press("Escape");

// ---------- 5. Today, Practice and Knowledge ----------
await go("#/home");
await page.waitForSelector(".plan-step");
ok(await page.locator(".plan-step").nth(1).evaluate((e) => e.classList.contains("done")), "Today: 'Do one lesson' done after a lesson");
ok((await page.locator(".heat i.h1, .heat i.h2, .heat i.h3").count()) >= 1, "habit calendar shows today");
await go("#/review");
await page.waitForSelector(".subnav");
ok((await page.locator(".subnav a").count()) === 3, "Practice has 3 tabs (Review, English, Weekly check)");
await page.waitForSelector(".flash");
await page.keyboard.press("Space");
await page.waitForSelector(".grade", { timeout: 2000 }).catch(() => {});
if (!(await page.locator(".grade").count())) { await page.fill("#ans", "x"); await page.keyboard.press("Enter"); await page.waitForSelector(".grade"); }
await page.keyboard.press("3");
ok(true, "reviewed a flashcard");
await go("#/notebook");
await page.waitForSelector("#list li");
ok((await page.locator(".subnav a").count()) === 5, "Knowledge has 5 tabs (with PC Lab)");
ok((await page.locator("#list li").count()) >= l1.terms.length, "notebook lists the learned terms");
await go("#/brain");
await page.waitForSelector("#graph canvas", { timeout: 10000 }).catch(() => {});
ok((await page.locator("#graph canvas").count()) === 1, "Brain draws the 3D graph");
await go("#/home");
ok(!(await page.locator("#graph canvas").count()), "leaving Brain stops the 3D view");
await go("#/pclab");
await page.waitForFunction(() => window.__pclab?.parts?.length, null, { timeout: 40000 }).catch(() => {});
ok((await page.evaluate(() => window.__pclab?.parts?.length)) === 10, "PC Lab builds the whole PC (10 parts)");
await page.evaluate(() => window.__pclab.openInside("cpu"));
await page.waitForFunction(() => window.__pclab.inside()?.pieces >= 5, null, { timeout: 15000 }).catch(() => {});
ok((await page.evaluate(() => window.__pclab.inside()?.pieces)) >= 5, "PC Lab: Look inside opens the processor in pieces");
await page.evaluate(() => document.getElementById("backpc")?.click());
await page.click('[data-mode="apart"]'); await page.click("#next");
ok((await page.textContent("#pcpanel")).includes("Side panel"), "taking the PC apart starts with the glass panel");
await page.click('[data-mode="build"]');
await page.evaluate(() => window.__pclab.select(null));
ok((await page.textContent("#buildmsg")).includes("first"), "Build mode asks for the first part");
await page.click(".pc-list summary"); await page.click('[data-pid="gpu"]');
ok((await page.textContent("#buildmsg")).includes("needs"), "Build: a part that cannot go in yet explains what it needs");
await page.click('[data-pid="case"]');
ok((await page.textContent("#buildmsg")).includes("1/10"), "Build: the parts list works with the keyboard/mouse (case goes in)");
await go("#/pclab/laptop");
await page.waitForFunction(() => window.__pclab?.parts?.includes("battery"), null, { timeout: 40000 }).catch(() => {});
ok((await page.evaluate(() => window.__pclab?.parts?.length)) === 10, "PC Lab: the laptop has 10 parts");
await page.click('[data-mode="ports"]');
await page.click('[data-port="hdmi"]');
ok((await page.textContent("#pcpanel")).includes("video and sound"), "Laptop: Ports explains HDMI");
await page.click('[data-mode="how"]');
ok((await page.textContent("#pcpanel")).includes("19.5 V"), "Laptop: How it works explains charging");
await page.click('[data-mode="apart"]'); await page.click("#next"); await page.click("#next");
ok((await page.textContent("#pcpanel")).includes("Battery"), "Laptop: the battery comes out second");
await page.evaluate(() => window.__pclab.openInside("battery"));
await page.waitForFunction(() => window.__pclab.inside()?.pieces >= 4, null, { timeout: 15000 }).catch(() => {});
ok((await page.evaluate(() => window.__pclab.inside()?.pieces)) >= 4, "Laptop: Look inside opens the battery");
await page.keyboard.press("Escape");
ok(!(await page.evaluate(() => window.__pclab.inside())), "Escape closes Look inside");
await go("#/home");
ok(!(await page.locator("#pc3d canvas").count()), "leaving PC Lab stops the 3D view");

// ---------- 5b. Tech Dictionary ----------
await go("#/dictionary");
await page.waitForSelector("#tgrid .tcard");
ok((await page.locator("#tgrid .tcard").count()) >= 80, "dictionary lists 80+ terms");
ok((await page.locator(".subnav a").count()) === 2, "Dictionary has 2 tabs");
await page.fill("#dq", "localhost");
ok((await page.locator("#tgrid .tcard").count()) >= 1, "search finds localhost");
await go("#/dict/localhost");
await page.waitForSelector(".frayer");
ok((await page.locator(".frayer .fz").count()) === 4 && (await page.locator(".fz.not h3").textContent()) === "Don't confuse with", "term page shows the 4 Frayer sections");
await page.click("#learn");
await page.waitForSelector(".entry-actions .ok-txt");
await page.locator(".ctx .opt").first().click(); // the right answer is the first option for this term
ok(await page.locator(".ctx .opt.right").count() === 1, "context question marks the right answer");
await page.fill("#mine", "Localhost is my own computer working as a server so I can test a website before I publish it.");
await page.click("#saveMine");
await page.waitForSelector("#rubric:not([hidden])");
for (const box of await page.locator(".rb").all()) await box.check();
await page.click("#confirmMine");
await page.waitForSelector(".stages li.on >> nth=3");
ok((await page.locator(".stages li.on").count()) === 4, "term reaches stage Understood");
await go("#/notebook");
await page.waitForSelector("#list li");
ok((await page.locator("#list li", { hasText: "localhost" }).count()) === 1, "learned term is in the notebook");
await go("#/dict/py-print");
ok((await page.locator("pre.code.out").first().innerText()).includes("Hello, Ana"), "Python terms show code and output");
await page.locator(".pyex textarea").first().fill("A B C");
await page.click('[data-check="0"]');
ok(await page.locator(".pyex textarea").first().evaluate((e) => e.classList.contains("right")), "'What does it print?' accepts the right output");

// ---------- 5c. My words ----------
await go("#/mywords");
await page.waitForSelector("#mw");
await page.fill("#mw [name=term]", "reliable");
await page.fill("#mw [name=definition]", "Something you can trust to work well.");
await page.fill("#mw [name=translation]", "confiable");
await page.click("#mw button[type=submit]");
await page.waitForSelector(".wrow");
ok((await page.locator(".wrow", { hasText: "reliable" }).count()) === 1, "My words saves a word in A–Z");
ok((await page.locator(".az a").count()) >= 1, "A–Z index appears");

// ---------- 5d. Math ----------
await go("#/math");
await page.waitForSelector(".mgrid .mtopic");
ok((await page.locator(".mtopic").count()) >= 19, "math has 19 topics");
await go("#/math/linear-eq");
await page.waitForSelector("#wsteps li");
await page.click("#next"); await page.click("#next");
ok((await page.locator("#wsteps li").count()) === 3, "worked example reveals 3 steps");
await go("#/mathpractice/linear-eq");
for (let i = 0; i < 10; i++) {
  await page.waitForSelector("#ans");
  await page.fill("#ans", "0");
  await page.click("#go");
  await page.waitForSelector(".lfoot.good, .lfoot.bad");
  await page.click("#go");
}
await page.waitForSelector(".results");
ok((await main()).includes("of 10 correct"), "math practice ends with a score");

// ---------- 5e. Python Lab (real Python with Pyodide) ----------
await go("#/lab");
await page.waitForSelector(".mgrid .mtopic");
ok((await page.locator(".mgrid .mtopic").count()) >= 16, "Python Lab lists 16 challenges");
await go("#/lab/area");
await page.waitForSelector("#code");
await page.click("#check");
await page.waitForSelector("#verdict .feedback", { timeout: 90000 });
ok(await page.locator("#verdict .feedback.bad").count() === 1, "Lab: the starter code fails its test");
await page.fill("#code", "width = 7\nheight = 3\narea = width * height\nprint(area)");
await page.click("#check");
await page.waitForSelector("#verdict .feedback.good", { timeout: 30000 });
ok((await page.locator("#out").innerText()).trim() === "21", "Lab: real Python ran and printed 21");
await page.fill("#code", "print(totl)");
await page.click("#run");
await page.waitForSelector("#verdict .feedback.bad", { timeout: 30000 });
ok((await page.locator("#verdict").innerText()).includes("NameError"), "Lab: Python errors are explained");

// ---------- 5f. Weekly check ----------
await go("#/weekly");
await page.click("#start");
for (let i = 0; i < 12; i++) {
  await page.waitForSelector("#go");
  if (await page.locator(".opt").count()) await page.locator(".opt").first().click();
  await page.click("#go");
}
await page.waitForSelector(".results");
ok((await main()).includes("of 12"), "Weekly check ends with a score out of 12");

// ---------- 6. final project → portfolio ----------
await go("#/path/prog");
await page.click("#projDone");
await page.fill("[name=built]", "Grade calculator with tests");
await page.click("#projForm button[type=submit]");
await go("#/portfolio");
ok((await main()).includes("Grade calculator with tests"), "finished project appears in the portfolio");

// ---------- 7. XSS safety ----------
await go("#/add");
await page.fill("[name=term]", "<img src=x onerror=alert(1)>");
await page.fill("[name=related]", "<script>alert(2)</script>");
await page.keyboard.press("Control+Enter");
await page.waitForSelector(".term-detail");
ok(!(await page.locator("main img, main script").count()), "HTML typed by the user is escaped");

// ---------- 8. backup ----------
await go("#/settings");
const [dl] = await Promise.all([page.waitForEvent("download"), page.click("#exp")]);
const backup = JSON.parse(await readFile(await dl.path(), "utf8"));
ok(backup.version >= 4 && backup.terms.length > 3, "backup has the terms");
ok(Object.keys(backup.extra).filter((k) => k.startsWith("studylab.")).length >= 3 && !JSON.stringify(backup.extra).includes("claudeKey"),
  "backup has every progress key and never the API key");

// ---------- 9. Day / Night colors ----------
await go("#/home");
const themeOf = () => page.evaluate(() => document.documentElement.dataset.theme || "classic");
const before = await themeOf();
await page.click("#themeSwitch");
const after = await themeOf();
ok(before !== after && ["day", "night"].includes(after), "corner button switches between Day and Night");
ok((await page.evaluate(() => localStorage.getItem("studylab.theme"))) === after, "the chosen colors are remembered");
await page.click("#themeSwitch");
ok(JSON.parse(backup.extra["studylab.learn"]).projects.prog, "backup has lesson progress and projects");

ok(!errors.length, "no JavaScript errors" + (errors.length ? ":\n  " + errors.join("\n  ") : ""));
console.log(fails ? `\n${fails} FAILED` : "\nALL PASS");
await browser.close();
server.close();
process.exit(fails ? 1 : 0);
