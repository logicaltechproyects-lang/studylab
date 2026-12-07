import { chromium } from "playwright-core";
const URL = "http://localhost:5173/index.html";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const ctx = await browser.newContext({ acceptDownloads: true, viewport: { width: 1100, height: 800 } });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
page.on("console", (m) => m.type() === "error" && errors.push("console: " + m.text()));
let dialogs = [];
page.on("dialog", (d) => { dialogs.push(d.message()); d.message().includes("already") ? d.dismiss() : d.accept(); });
const ok = (cond, msg) => console.log((cond ? "PASS " : "FAIL ") + msg);
const main = () => page.locator("main").innerText();

await page.goto(URL);
ok((await main()).includes("Start here"), "home shows empty state");

await page.keyboard.press("n");
await page.waitForSelector("#form");
ok(true, "N shortcut opens new term form");
await page.fill("[name=term]", "API");
await page.fill("[name=definition]", "A way for programs to talk to each other.");
await page.fill("[name=translation]", "interfaz de programación");
await page.fill("[name=related]", "JSON, <img src=x onerror=alert(1)>");
await page.fill("[name=questions]", "What does API mean? :: Application Programming Interface");
await page.keyboard.press("Control+Enter");
await page.waitForSelector(".term-detail");
ok((await main()).includes("A way for programs"), "term saved and detail page shown");
ok(await page.locator("main img").count() === 0, "HTML in related terms is escaped (no XSS)");

await page.click("a.tag.ghost >> text=JSON");
ok(await page.inputValue("[name=term]") === "JSON", "clicking a missing related term prefills the form");
await page.fill("[name=definition]", "A text format for data.");
await page.click("button[type=submit]");
await page.waitForSelector(".term-detail");
ok(/linked from/i.test(await main()), "backlinks shown on JSON");

await page.goto(URL + "#/add");
await page.fill("[name=term]", "api");
await page.click("button[type=submit]");
await page.waitForTimeout(300);
ok(dialogs.some((d) => d.includes("already")), "duplicate term is detected");

await page.goto(URL + "#/home");
await page.waitForSelector(".stats");
const homeTxt = await main();
ok(/3\s*terms|terms/.test(homeTxt) && homeTxt.includes("Review 2 cards"), "home counts 2 due cards: " + homeTxt.match(/Review \d+ cards/));
await page.screenshot({ path: "home.png" });

await page.goto(URL + "#/review");
await page.waitForSelector(".flash");
await page.keyboard.press("Space");
await page.waitForSelector(".grade");
await page.screenshot({ path: "review.png" });
await page.keyboard.press("1"); // forgot -> comes back
for (let k = 0; k < 10; k++) {
  if ((await main()).includes("Session complete")) break;
  await page.keyboard.press("Space");
  await page.waitForSelector(".grade");
  await page.keyboard.press("3");
  await page.waitForTimeout(100);
}
const done = await main();
ok(done.includes("3 cards reviewed"), "review session: 'Again' card repeats, session ends — " + done.split("\n")[0]);

await page.goto(URL + "#/home");
await page.waitForSelector(".stats");
ok((await main()).includes("Review 1 cards") || (await main()).includes("Review 0 cards"), "due count drops after review: " + (await main()).match(/Review \d+ cards/));
ok(/3\s*Reviewed today/i.test(await main()), "reviewed-today count is 3");

await page.goto(URL + "#/notebook");
await page.fill("#q", "text format");
await page.waitForTimeout(100);
ok((await page.locator("#list li").count()) === 1, "search finds by definition");

await page.goto(URL + "#/settings");
const [dl] = await Promise.all([page.waitForEvent("download"), page.click("#exp")]);
const file = "backup.json";
await dl.saveAs(file);
await page.setInputFiles("#imp", file);
await page.waitForTimeout(500);
ok(dialogs.some((d) => d.startsWith("Replace your 2 terms with 2")), "export + import backup works");

await page.selectOption("[name=provider]", "ollama");
ok(await page.locator("fieldset[data-for=ollama]").isVisible(), "settings shows Ollama fields");
await page.click("#test");
await page.waitForTimeout(1500);
const toastTxt = await page.locator(".toast").last().innerText().catch(() => "(no toast)");
console.log("INFO AI test without Ollama running ->", toastTxt);

console.log(errors.length ? "ERRORS:\n" + errors.join("\n") : "PASS no JS errors");
await browser.close();
