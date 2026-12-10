// app.js — the main program: screens (views), navigation and buttons.
// Navigation uses the part of the URL after "#", e.g. #/notebook or #/term/abc123.

import { getAllTerms, getTerm, saveTerm, deleteTerm, replaceAll } from "./db.js";
import { newCard, review, isDue, previewInterval, isLeech } from "./srs.js";
import { aiFill, aiCheckSentence, aiOn, loadSettings, saveSettings } from "./ai.js";
import { POS, isEnglish, findWord, makeCloze, checkAnswer, pickMode, sentenceFor } from "./english.js";
import { isDesktop, autoBackup, exportBackup, backupFolder, today, restoreExtra } from "./backup.js";
import { esc, uid, speak, toast, guard, navHtml, subnavHtml, SECTION_OF } from "./ui.js";
import { icon } from "./icons.js";
import { PATHS } from "./paths/index.js";
import { loadProgress, saveProgress, nextLesson, masteryLevel, xpToday, allLessons } from "./learn.js";
import { viewLearn, viewPath, viewLesson, viewPreview, viewPortfolio, learnHomeCard, sideGoal, xpDays } from "./learn-view.js";
import { loadContent, inboxCount, restoreApproved } from "./content.js";
import { viewBrain, refreshBrainFile } from "./brain-view.js";
import { viewPcLab } from "./pclab-view.js";
import { viewDictionary, viewTermEntry, viewMyWords, termCard } from "./dictionary-view.js";
import { viewMath, viewMathTopic, viewMathPractice } from "./math-view.js";
import { viewLab, viewLabChallenge } from "./lab-view.js";
import { viewWeekly, weeklyDone } from "./weekly-view.js";
import { loadDict, termOfTheDay, dictStats, findTerm as findDictEntry } from "./dictionary/index.js";
import { loadMath, TOPICS as MATH_TOPICS } from "./math.js";
import { SUBJECT_COLORS } from "./brain.js";
import { THEMES, getTheme, setTheme, mountThemeSwitch } from "./theme.js";
import { openVault, replacingOnPurpose, vaultProblem } from "./vault.js";

export const SUBJECTS = [
  "Programming", "Hardware & Software", "Tools", "Networks", "AI",
  "Security", "Math", "English", "Economy", "Other",
];

// One color per subject (used in tiles, tags and the Brain).
const color = (s) => SUBJECT_COLORS[s] || SUBJECT_COLORS.Other;

const app = document.getElementById("app");

// ---------- helpers ----------

// Show a sentence with the word highlighted: "I <mark>deployed</mark> the app".
function highlight(sentence, word) {
  const c = makeCloze(sentence, word);
  if (!c) return esc(sentence);
  return `${esc(c.before)}<mark>${esc(c.answer)}</mark>${esc(c.after)}`;
}

const SPEAKER = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/></svg>';
const sayBtn = (id, title = "Listen") => `<button class="icon" id="${id}" title="${title}" type="button">${SPEAKER}</button>`;

const subjectTag = (s) => `<span class="tag" style="--c:${color(s)}"><span class="dot"></span>${esc(s)}</span>`;
const posTag = (t) => (t.pos ? `<span class="tag pos">${esc(t.pos)}</span>` : "");

const findByName = (terms, name) =>
  terms.find((t) => t.term.toLowerCase() === name.trim().toLowerCase());

// ---------- review log (how many cards you reviewed each day) ----------

const LOG_KEY = "studylab.reviewLog"; // { "2026-12-06": 14, ... }

function readLog() {
  try { return JSON.parse(localStorage.getItem(LOG_KEY) || "{}"); } catch { return {}; }
}

function logReview() {
  const log = readLog();
  log[today()] = (log[today()] || 0) + 1;
  localStorage.setItem(LOG_KEY, JSON.stringify(log));
}

const reviewedToday = () => readLog()[today()] || 0;

// Streak = how many days in a row you studied (reviewed a card or did a lesson).
function streak() {
  // A day counts if you reviewed cards OR earned XP in a lesson.
  const log = readLog();
  const xp = xpDays();
  const active = (date) => !!log[date] || xp.has(date);
  const d = new Date();
  if (!active(today())) d.setDate(d.getDate() - 1); // today not done yet: count from yesterday
  // One rest day per 7 days doesn't break the streak (like Duolingo's streak freeze, but automatic).
  let n = 0;
  let lastRest = -99;
  for (let i = 0; i < 3650; i++) {
    if (active(d.toLocaleDateString("en-CA"))) n++;
    else if (n > 0 && i - lastRest > 7) lastRest = i;
    else break;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

async function updateSidebar() {
  const due = (await getAllTerms()).filter((t) => isDue(t.card)).length;
  const badge = document.getElementById("dueBadge");
  badge.hidden = !due;
  badge.textContent = due;
  const s = streak();
  const studied = reviewedToday() || xpDays().has(today());
  const el = document.getElementById("streak");
  el.className = `streak ${s ? "" : "off"}`;
  el.innerHTML = `<b>${s}</b><span>${s === 1 ? "day" : "days"} in a row<br>${studied ? "done today ✓" : "1 rest day a week is OK"}</span>`;
  document.getElementById("goal").innerHTML = sideGoal();
  const inbox = await inboxCount();
  const ib = document.getElementById("inboxBadge");
  ib.hidden = !inbox;
  ib.textContent = inbox;
}

// ---------- router ----------

// Learn screens live in learn-view.js; they get the page and a way to refresh the sidebar.
const hooks = { updateSidebar: () => updateSidebar() };

const routes = {
  home: viewHome,
  learn: () => viewLearn(app, hooks),
  path: (id) => viewPath(app, hooks, id),
  lesson: (id) => viewLesson(app, hooks, id),
  preview: (file) => viewPreview(app, hooks, file),
  brain: () => viewBrain(app),
  pclab: (device) => viewPcLab(app, device),
  dictionary: () => viewDictionary(app, hooks),
  dict: (id) => viewTermEntry(app, hooks, id),
  mywords: () => viewMyWords(app, hooks),
  math: (id) => (id ? viewMathTopic(app, hooks, id) : viewMath(app, hooks)),
  mathpractice: (id) => viewMathPractice(app, hooks, id),
  lab: (id) => (id ? viewLabChallenge(app, hooks, id) : viewLab(app)),
  weekly: () => viewWeekly(app, hooks),
  portfolio: () => viewPortfolio(app),
  english: viewEnglish,
  notebook: viewNotebook,
  term: viewTerm,
  add: viewEdit,
  edit: viewEdit,
  review: viewReview,
  settings: viewSettings,
};

async function router() {
  const [name = "home", ...params] = location.hash.replace(/^#\/?/, "").split("/").map(decodeURIComponent);
  const view = routes[name] || viewHome;
  const section = SECTION_OF[name] || "home";
  document.querySelectorAll("#nav a").forEach((a) => a.classList.toggle("active", a.dataset.route === section));
  document.onkeydown = null; // each view sets its own shortcuts
  document.body.classList.remove("focus", "brain-mode", "pclab-mode"); // lesson player and Brain change the layout
  if (window.__viewCleanup) { window.__viewCleanup(); window.__viewCleanup = null; } // e.g. stop the 3D engine
  document.getElementById("foot")?.remove(); // leftover lesson footer
  await view(...params);
  if (name !== "brain" && name !== "pclab") app.insertAdjacentHTML("afterbegin", subnavHtml(name)); // tabs of Practice / Knowledge
  app.classList.remove("enter");
  void app.offsetWidth; // restart the fade-in animation
  app.classList.add("enter");
  window.scrollTo(0, 0);
  updateSidebar();
}

// Nothing reacts to clicks or keys until your saved progress has been loaded (see "start" below).
let started = false;
window.addEventListener("hashchange", () => { if (started) router(); });
mountThemeSwitch();
// The Brain draws its colors in JavaScript, so it is redrawn when the theme changes.
window.addEventListener("themechange", () => { if (location.hash.startsWith("#/brain")) router(); });

// ---------- HOME ----------

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 19 ? "Good afternoon" : "Good evening";
}

async function viewHome() {
  const terms = await getAllTerms();
  const due = terms.filter((t) => isDue(t.card));
  const recent = [...terms].sort((a, b) => b.createdAt - a.createdAt).slice(0, 5);
  const prog = loadProgress();
  const xp = xpToday(prog);
  const inbox = await inboxCount();
  const next = PATHS.map((p) => ({ p, l: nextLesson(p, prog) })).find((x) => x.l);
  const reviewedNow = reviewedToday();

  // Today's plan: three clear steps (learn → practice → decide).
  const step = (n, done, title, text, href, cta) => `
    <a class="plan-step ${done ? "done" : ""}" href="${href}">
      <span class="plan-n">${done ? icon("check", 16) : n}</span>
      <span class="plan-text"><b>${title}</b><span class="muted small">${text}</span></span>
      <span class="plan-cta">${done ? "Done" : cta} ${icon("chevron-right", 16)}</span>
    </a>`;
  const dict = loadDict();
  const totd = termOfTheDay(dict);
  const todayKey = today();
  const isToday = (ms) => ms && new Date(ms).toLocaleDateString("en-CA") === todayKey;
  const termsToday = Object.values(dict).filter((x) => isToday(x.learned)).length;
  const lessonToday = Object.values(prog.done).some((x) => isToday(x.at));
  const mathState = loadMath();
  const mathToday = Object.values(mathState).some((x) => isToday(x.at));
  // Weak spots: what you get wrong most (math accuracy, cards you keep forgetting, terms you misread).
  const weakMath = MATH_TOPICS.map((t) => ({ t, s: mathState[t.id] }))
    .filter(({ s }) => s && s.right + s.wrong >= 5 && s.right / (s.right + s.wrong) < 0.6)
    .sort((a, b) => a.s.right / (a.s.right + a.s.wrong) - b.s.right / (b.s.right + b.s.wrong));
  const weakCards = terms.filter((t) => isLeech(t.card)).slice(0, 2);
  const weakTerms = Object.entries(dict).filter(([, v]) => v.ctxWrong && !v.checked).map(([id]) => findDictEntry(id)).filter(Boolean).slice(0, 2);
  // Math: fix the weakest topic first; otherwise continue with a new one.
  const nextMath = weakMath[0]?.t || MATH_TOPICS.find((t) => !mathState[t.id]) || MATH_TOPICS[0];

  // The plan adapts to the time you have today (20, 40 or 60 minutes).
  const minutes = +(localStorage.getItem("studylab.planTime") || 60);
  const nTerms = minutes <= 20 ? 1 : minutes <= 40 ? 2 : 3;
  const steps = [
    { id: "terms", done: termsToday >= nTerms, title: `Learn ${nTerms} new ${nTerms === 1 ? "term" : "terms"}`,
      text: termsToday ? `${Math.min(termsToday, nTerms)}/${nTerms} today · next: ${esc(totd.term)}` : `Start with the term of the day: ${esc(totd.term)}`,
      href: `#/dict/${totd.id}`, cta: "Open dictionary" },
    { id: "lesson", done: lessonToday, title: "Do one lesson",
      text: next ? `${esc(next.p.title)} · ${esc(next.l.title)} · ${next.l.minutes} min` : "You finished every lesson",
      href: next ? `#/lesson/${next.l.id}` : "#/learn", cta: "Start lesson" },
    { id: "math", done: mathToday, title: weakMath.length ? "Fix a weak math topic" : "Practice math",
      text: `${esc(nextMath.title)} — a worked example and 10 problems`, href: `#/math/${nextMath.id}`, cta: "Practice" },
    { id: "review", done: !due.length, title: "Review your cards",
      text: due.length ? `${due.length} ${due.length === 1 ? "card is" : "cards are"} ready — about ${Math.max(1, Math.round(due.length / 6))} min`
        : reviewedNow ? `${reviewedNow} reviewed today` : "Nothing due right now",
      href: "#/review", cta: "Review" },
  ];
  const chosen = { 20: ["terms", "review"], 40: ["terms", "math", "review"], 60: ["terms", "lesson", "math", "review"] }[minutes] || ["terms", "lesson", "math", "review"];
  const plan = steps.filter((x) => chosen.includes(x.id)).map((x, k) => step(k + 1, x.done, x.title, x.text, x.href, x.cta)).join("");
  const weakList = [
    ...weakMath.slice(0, 2).map(({ t, s }) => `<a href="#/math/${t.id}">${icon("calculator", 14)} ${esc(t.title)} <span class="muted small">${Math.round((s.right / (s.right + s.wrong)) * 100)}% right</span></a>`),
    ...weakCards.map((t) => `<a href="#/term/${t.id}">${icon("flame", 14)} ${esc(t.term)} <span class="muted small">forgotten ${t.card.lapses} times</span></a>`),
    ...weakTerms.map((t) => `<a href="#/dict/${t.id}">${icon("notebook-text", 14)} ${esc(t.term)} <span class="muted small">misread in context</span></a>`),
  ];
  // Skills: your level in each path you started (competence, not just XP).
  const started = PATHS.filter((p) => allLessons(p).some((l) => prog.done[l.id]));
  const skillList = (started.length ? started : PATHS.slice(0, 4)).map((p) => {
    const m = masteryLevel(p, prog);
    return `<a class="skill" href="#/path/${p.id}" style="--c:${p.color}">
      <span class="skill-top"><span class="path-ico sm">${esc(p.icon)}</span><b>${esc(p.title)}</b></span>
      <span class="lvl lvl-${m.level}">${m.name}</span>
      <span class="bar"><span style="width:${m.pct}%"></span></span>
    </a>`;
  }).join("");

  const welcome = !localStorage.getItem("studylab.welcomed");

  // Activity calendar: the last 12 weeks (a day counts if you did a lesson or reviewed cards).
  const log = readLog();
  const days = [];
  const start = new Date();
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7) - 7 * 11); // Monday, 11 weeks ago
  for (let i = 0; i < 84; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const key = d.toLocaleDateString("en-CA");
    const score = (prog.xp[key] || 0) / 10 + (log[key] || 0) / 10;
    days.push({ key, future: d > new Date(), lvl: score === 0 ? 0 : score < 1.5 ? 1 : score < 3 ? 2 : 3 });
  }
  const thisWeek = days.slice(-7).filter((x) => x.lvl > 0).length;

  app.innerHTML = `
    <section class="hero home-hero">
      <p class="eyebrow">${new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</p>
      <h1>${greeting()}.</h1>
      <p class="muted lead">${steps.filter((x) => chosen.includes(x.id)).every((x) => x.done) ? "Today's plan is done. Good work." : `Your plan for today: ${chosen.length} steps, about ${minutes} minutes. Weak spots come first.`}</p>
      ${goalLine()}
    </section>

    ${welcome ? onboardingHtml() : ""}


    <section class="plan card">
      <div class="plan-head"><h2>Today's plan</h2>
        <span class="plan-time">${[20, 40, 60].map((m) => `<button class="tag ${m === minutes ? "active" : ""}" data-min="${m}">${m} min</button>`).join("")}</span>
        <span class="muted small mono">${xp}/${prog.goal} XP today</span></div>
      ${plan}
      ${weakList.length ? `<div class="weak"><b>Weak spots</b> ${weakList.join("")}</div>` : ""}
      ${!weeklyDone() ? `<a class="plan-extra" href="#/weekly">${icon("target", 16)} This week's check is waiting: 12 mixed questions, no hints</a>` : ""}
      ${inbox ? `<a class="plan-extra" href="#/learn">${icon("inbox", 16)} ${inbox} new ${inbox === 1 ? "item waits" : "items wait"} for your OK in Learn</a>` : ""}
    </section>

    <h2 class="section-title">Term of the day <a href="#/dictionary">Tech Dictionary →</a></h2>
    <div class="totd-home">${termCard(totd, dict, true)}
      <div class="card dict-mini"><b>${dictStats(dict).learned}</b><span>of ${dictStats(dict).total} terms learned</span>
        <b>${dictStats(dict).understood}</b><span>fully understood</span></div></div>

    <section class="card habit">
      <div class="habit-head"><h2>Your habit</h2>
        <span class="muted small">${thisWeek}/5 active days this week · missed days don't erase your progress</span></div>
      <div class="heat" aria-label="Activity in the last 12 weeks">${days.map((x) =>
        `<i class="h${x.lvl} ${x.future ? "fut" : ""}" title="${x.key}"></i>`).join("")}</div>
    </section>

    <h2 class="section-title">${started.length ? "Your skills" : "Start with one of these"} <a href="#/learn">All paths →</a></h2>
    <div class="skills">${skillList}</div>

    ${recent.length ? `
      <h2 class="section-title">Recently learned <a href="#/notebook">Notebook →</a></h2>
      <ul class="term-list">${recent.map(termRow).join("")}</ul>` : ""}
  `;
  bindOnboarding();
  app.querySelectorAll("[data-min]").forEach((b) => (b.onclick = () => { localStorage.setItem("studylab.planTime", b.dataset.min); viewHome(); }));
}

// One clear goal on top of Today, from the first-run diagnosis.
function goalLine() {
  let pr = null;
  try { pr = JSON.parse(localStorage.getItem("studylab.profile") || "null"); } catch { /* ignore */ }
  if (!pr) return "";
  const text = { understand: "Your goal: understand how technology really works — one term, one lesson, one math topic a day.",
    work: "Your goal: understand how technology really works — one term, one lesson, one math topic a day.",
    school: "Your goal: master the CTP topics this year — with real practice, not just reading.",
    both: "Your goal: do well in the CTP and understand technology deeply." }[pr.goal];
  return text ? `<p class="goal-line">${icon("target", 16)} ${text}</p>` : "";
}

// ---------- first-run diagnosis: 3 questions → where to start ----------
function onboardingHtml() {
  const q = (name, title, opts) => `
    <fieldset class="ob-q"><legend>${title}</legend>
      ${opts.map(([v, label], k) => `<label class="ob-opt"><input type="radio" name="${name}" value="${v}" ${k === 0 ? "checked" : ""}><span>${label}</span></label>`).join("")}
    </fieldset>`;
  return `
    <section class="card onboarding">
      <p class="eyebrow">Welcome to StudyLab · 1 minute</p>
      <h2>Let's find your first step</h2>
      <p class="muted">Three questions. You can change everything later.</p>
      <form id="ob">
        ${q("goal", "What do you want most right now?", [["understand", "Understand how technology works"], ["school", "Do well in the CTP"], ["both", "Both"]])}
        ${q("level", "What do you already know?", [["none", "I'm starting from zero"], ["basic", "The basics of computers"], ["code", "I already program a little"]])}
        ${q("time", "How much time per day?", [["60", "About 1 hour"], ["30", "30 minutes"], ["15", "15 minutes"]])}
        <div class="row"><button class="btn primary" type="submit">Show my plan</button>
          <button class="btn ghost" type="button" id="obSkip">Skip</button></div>
      </form>
      <div class="ob-legend muted small">
        ${icon("notebook-text", 15)} Dictionary: tech terms and your English words · ${icon("graduation-cap", 15)} Learn: paths and math ·
        ${icon("rotate-ccw", 15)} Practice: your flashcards · ${icon("brain-circuit", 15)} Knowledge: notebook, Brain, portfolio
      </div>
    </section>`;
}

function bindOnboarding() {
  const form = document.getElementById("ob");
  if (!form) return;
  document.getElementById("obSkip").onclick = () => { localStorage.setItem("studylab.welcomed", "1"); viewHome(); };
  form.onsubmit = (e) => {
    e.preventDefault();
    const v = (n) => form.elements[n].value;
    const first = "study"; // everyone starts by learning how to learn — it makes every other path faster
    const p = loadProgress();
    p.goal = { 15: 20, 30: 30, 60: 50 }[v("time")] || 30;
    saveProgress(p);
    localStorage.setItem("studylab.profile", JSON.stringify({ goal: v("goal"), level: v("level"), time: v("time"), first }));
    localStorage.setItem("studylab.welcomed", "1");
    localStorage.setItem("studylab.planTime", String({ 15: 20, 30: 40, 60: 60 }[v("time")] || 40)); // Today's plan uses the time you chose (20/40/60 min)
    const path = PATHS.find((x) => x.id === first);
    form.closest(".onboarding").innerHTML = `
      <p class="eyebrow">Your plan</p>
      <h2>Start with ${esc(path.title)}</h2>
      <p class="muted">${esc(path.goal)} Daily goal: ${p.goal} XP (about ${p.goal / 10} ${p.goal === 10 ? "lesson" : "lessons"} a day).</p>
      <div class="row"><a class="btn primary" href="#/lesson/${allLessons(path)[0].id}">Start: ${esc(allLessons(path)[0].title)}</a>
        <a class="btn" href="#/path/${path.id}">See the whole path</a></div>`;
    updateSidebar();
  };
}

function termRow(t) {
  const dueTag = isDue(t.card) ? `<span class="tag due">due</span>` : "";
  return `
    <li><a href="#/term/${t.id}">
      <span class="term-name">${esc(t.term)}</span>
      <span class="muted">${esc(t.translation || t.definition)}</span>
      <span class="tags">${posTag(t)}${subjectTag(t.subject)}${dueTag}</span>
    </a></li>`;
}

// ---------- ENGLISH (quick add + word cards) ----------

async function viewEnglish() {
  const ai = aiOn();
  app.innerHTML = `
    <section class="hero">
      <p class="eyebrow">Advanced &amp; technical English</p>
      <h1>Learn a word. <span class="accent">Use it.</span></h1>
      <p class="muted">Write the word, what it means and a sentence with it. Your cards will ask you the meaning,
        the word, and to complete sentences — so you learn how to <b>use</b> it, not only translate it.</p>
      <div class="row"><a class="btn primary" id="practice" href="#/review/English">Practice English</a></div>
    </section>

    <form class="card form quick" id="qf" autocomplete="off">
      <h2><span class="accent mono">+</span> New word</h2>
      <div class="grid3">
        <label>Word or expression *<input name="term" required placeholder="e.g. deploy, reliable, set up"></label>
        <label>Type of word<select name="pos"><option value="">—</option>${POS.map((p) => `<option>${p}</option>`).join("")}</select></label>
      </div>
      <div class="grid2">
        <label>Meaning (English)<textarea name="definition" rows="2" placeholder="Explain it with simple words"></textarea></label>
        <label>Spanish<textarea name="translation" rows="2" placeholder="desplegar, publicar"></textarea></label>
      </div>
      <label>A sentence that uses the word<input name="example" placeholder="We deploy the new version every Friday."></label>
      <p class="hint">Tip: a sentence about your own life or a real tech situation is easier to remember.</p>
      <div class="row">
        <button class="btn primary" type="submit">Save word <span class="muted small">Ctrl+Enter</span></button>
        <button class="btn ai" type="button" id="aiBtn" ${ai ? "" : "disabled"}
          title="${ai ? "Let the AI suggest meaning, Spanish and a sentence" : "Turn on AI in Settings"}">✦ AI fill</button>
        <span id="aiStatus" class="muted small">${ai ? "" : `AI is off — <a href="#/settings">turn it on</a>`}</span>
      </div>
    </form>

    <div class="toolbar">
      <input id="q" type="search" placeholder="Search your English words…">
      <select id="posF"><option value="">All types</option>${POS.map((p) => `<option>${p}</option>`).join("")}</select>
    </div>
    <p class="muted small" id="count"></p>
    <div class="word-grid" id="words"></div>
  `;

  const form = document.getElementById("qf");
  const f = (n) => form.elements[n];
  let words = [];

  async function load() {
    words = (await getAllTerms()).filter(isEnglish).sort((a, b) => b.createdAt - a.createdAt);
    const due = words.filter((t) => isDue(t.card)).length;
    document.getElementById("practice").textContent = due ? `Practice English · ${due} due` : "Practice English";
    render();
  }

  function render() {
    const text = document.getElementById("q").value.trim().toLowerCase();
    const pos = document.getElementById("posF").value;
    const list = words.filter((t) => (!pos || t.pos === pos) &&
      (!text || [t.term, t.translation, t.definition, t.example].some((x) => (x || "").toLowerCase().includes(text))));
    document.getElementById("count").textContent = `${list.length} of ${words.length} words`;
    document.getElementById("words").innerHTML = list.map((t) => `
      <a class="word" href="#/term/${t.id}">
        <span class="top"><span class="w">${esc(t.term)}</span><span class="tags">${posTag(t)}${isDue(t.card) ? `<span class="tag due">due</span>` : ""}</span></span>
        ${t.definition ? `<p>${esc(t.definition)}</p>` : ""}
        ${t.translation ? `<p class="es"><span class="lang">ES</span>${esc(t.translation)}</p>` : ""}
        ${t.example ? `<p class="ex">${highlight(t.example, t.term)}</p>` : ""}
      </a>`).join("") || `<p class="muted">No words yet. Add your first one above.</p>`;
  }

  document.getElementById("q").oninput = render;
  document.getElementById("posF").onchange = render;

  document.getElementById("aiBtn").onclick = () => runAiFill(form, "English");

  form.onsubmit = guard(async (e) => {
    e.preventDefault();
    const name = f("term").value.trim();
    if (!name) return;
    const all = await getAllTerms();
    const dup = findByName(all, name);
    if (dup) {
      if (confirm(`"${dup.term}" is already in your notebook. Open it?`)) location.hash = `#/term/${dup.id}`;
      return;
    }
    const example = f("example").value.trim();
    if (example && !findWord(example, name) &&
      !confirm(`Your sentence doesn't seem to use "${name}". Save it anyway?`)) return;
    const now = Date.now();
    await saveTerm({
      id: uid(), createdAt: now, updatedAt: now, card: newCard(),
      term: name, subject: "English", pos: f("pos").value,
      definition: f("definition").value.trim(), translation: f("translation").value.trim(),
      definitionEs: form.dataset.definitionEs || "", example,
      related: [], questions: [], sentences: [], notes: "",
    });
    toast(`"${name}" saved — it's now a flashcard`);
    form.reset();
    delete form.dataset.definitionEs;
    document.getElementById("aiStatus").textContent = "";
    f("term").focus();
    await load();
    updateSidebar();
  });

  document.onkeydown = (e) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) form.requestSubmit();
  };
  f("term").focus();
  await load();
}

// AI fill used by both the English quick form and the full term form.
// Only fills EMPTY fields, so the AI never deletes what you wrote.
async function runAiFill(form, subject) {
  const f = (n) => form.elements[n];
  const term = f("term").value.trim();
  if (!term) { f("term").focus(); return; }
  const status = document.getElementById("aiStatus");
  const btn = document.getElementById("aiBtn");
  btn.disabled = true;
  status.textContent = "thinking…";
  try {
    const r = await aiFill(term, subject);
    const put = (name, val) => { if (f(name) && !f(name).value.trim() && val) f(name).value = val; };
    put("definition", r.definition);
    put("translation", r.translation);
    put("definitionEs", r.definitionEs);
    put("example", r.example);
    put("related", r.related.join(", "));
    put("questions", r.questions.map((x) => `${x.q} :: ${x.a}`).join("\n"));
    if (f("pos") && !f("pos").value && POS.includes(r.pos)) f("pos").value = r.pos;
    if (!f("definitionEs")) form.dataset.definitionEs = r.definitionEs; // quick form keeps it hidden
    status.textContent = "done — check it and fix anything wrong!";
  } catch (e) {
    status.textContent = "";
    toast(e.message, "err");
  } finally {
    btn.disabled = false;
  }
}

// ---------- NOTEBOOK (list + search) ----------

async function viewNotebook(subject = "") {
  const terms = (await getAllTerms()).sort((a, b) => a.term.localeCompare(b.term));

  app.innerHTML = `
    <p class="eyebrow">Notebook</p>
    <h1>Everything you've learned</h1>
    <div class="toolbar">
      <input id="q" type="search" placeholder="Search terms, definitions, Spanish…" autofocus>
      <select id="subj">
        <option value="">All subjects</option>
        ${SUBJECTS.map((s) => `<option ${s === subject ? "selected" : ""}>${esc(s)}</option>`).join("")}
      </select>
      <a class="btn" href="#/add">+ New</a>
    </div>
    <p class="muted small" id="count"></p>
    <ul class="term-list" id="list"></ul>
  `;

  const q = document.getElementById("q");
  const subj = document.getElementById("subj");
  const render = () => {
    const text = q.value.trim().toLowerCase();
    const list = terms.filter((t) =>
      (!subj.value || t.subject === subj.value) &&
      (!text || [t.term, t.translation, t.definition, t.definitionEs, t.example]
        .some((x) => (x || "").toLowerCase().includes(text))));
    document.getElementById("list").innerHTML = list.map(termRow).join("") ||
      `<li class="muted pad">Nothing here yet.</li>`;
    document.getElementById("count").textContent = `${list.length} of ${terms.length} terms`;
  };
  q.oninput = render;
  subj.onchange = render;
  render();
}

// ---------- TERM DETAIL ----------

async function viewTerm(id) {
  const t = await getTerm(id);
  if (!t) { app.innerHTML = `<p>Term not found. <a href="#/notebook">Back</a></p>`; return; }
  const all = await getAllTerms();
  const english = isEnglish(t);
  t.sentences = t.sentences || [];

  const related = (t.related || []).map((name) => {
    const other = findByName(all, name);
    return other
      ? `<a class="tag link" href="#/term/${other.id}">${esc(name)}</a>`
      : `<a class="tag ghost" href="#/add/${encodeURIComponent(name)}" title="Not in your notebook yet — click to add">+ ${esc(name)}</a>`;
  }).join("");

  // "Backlinks": other terms that link to this one.
  const backlinks = all.filter((o) => o.id !== t.id &&
    (o.related || []).some((n) => n.toLowerCase() === t.term.toLowerCase()));

  const next = new Date(t.card.due);
  app.innerHTML = `
    <article class="card term-detail">
      <div class="row between">
        <span class="tags">${subjectTag(t.subject)}${posTag(t)}</span>
        <span class="muted small mono">next review: ${isDue(t.card) ? "now" : next.toLocaleDateString()}</span>
      </div>
      <h1>${esc(t.term)} ${sayBtn("say")}</h1>
      ${t.translation ? `<p class="es"><span class="lang">ES</span>${esc(t.translation)} ${sayBtn("sayEs", "Escuchar")}</p>` : ""}
      ${t.definition ? `<h3>Definition</h3><p>${esc(t.definition)}</p>` : ""}
      ${t.definitionEs ? `<h3>Definición</h3><p class="es">${esc(t.definitionEs)}</p>` : ""}
      ${t.example ? `<h3>Example</h3><p class="example">${highlight(t.example, t.term)} ${sayBtn("sayEx")}</p>` : ""}

      ${english ? `
        <h3>Use it — your sentences</h3>
        <ul class="sentences" id="sentences"></ul>
        <form id="sf" class="row" autocomplete="off">
          <input name="s" placeholder="Write your own sentence with “${esc(t.term)}”…" style="flex:1;min-width:240px">
          <button class="btn primary" type="submit">${aiOn() ? "✦ Check & save" : "Save sentence"}</button>
        </form>
        <div id="fb"></div>` : ""}

      ${t.notes ? `<h3>My notes</h3><p class="notes">${esc(t.notes)}</p>` : ""}
      ${related ? `<h3>Related</h3><div class="tags">${related}</div>` : ""}
      ${backlinks.length ? `<h3>Linked from</h3><div class="tags">${backlinks.map((o) =>
        `<a class="tag link" href="#/term/${o.id}">${esc(o.term)}</a>`).join("")}</div>` : ""}
      ${(t.questions || []).length ? `<h3>Quiz yourself</h3>${t.questions.map((x) => `
        <details class="quiz"><summary>${esc(x.q)}</summary><p>${esc(x.a)}</p></details>`).join("")}` : ""}
      <div class="row" style="margin-top:1.6rem">
        <a class="btn" href="#/edit/${t.id}">Edit</a>
        <button class="btn danger" id="del">Delete</button>
        <a class="btn ghost" href="${english ? "#/english" : "#/notebook"}">← Back</a>
      </div>
    </article>
  `;
  document.getElementById("say").onclick = () => speak(t.term);
  document.getElementById("sayEs")?.addEventListener("click", () => speak(t.translation, "es-ES"));
  document.getElementById("sayEx")?.addEventListener("click", () => speak(t.example));
  document.getElementById("del").onclick = async () => {
    if (!confirm(`Delete "${t.term}"?`)) return;
    await deleteTerm(t.id);
    toast("Deleted");
    location.hash = english ? "#/english" : "#/notebook";
  };

  if (!english) return;

  // ----- "Use it": your own sentences, checked by the AI if it's on -----
  const list = document.getElementById("sentences");
  const fb = document.getElementById("fb");
  const renderSentences = () => {
    list.innerHTML = t.sentences.map((s, k) => `
      <li><span title="${s.checked ? (s.ok ? "checked: correct" : "checked: had mistakes") : "not checked"}">${s.checked ? (s.ok ? "✓" : "✎") : "·"}</span>
        <p>${highlight(s.text, t.term)}</p>
        <button class="icon" data-say="${k}" title="Listen">${SPEAKER}</button>
        <button class="icon" data-del="${k}" title="Remove">✕</button></li>`).join("") ||
      `<li class="muted"><p>No sentences yet. Writing your own is the best way to remember a word.</p></li>`;
    list.querySelectorAll("[data-say]").forEach((b) => (b.onclick = () => speak(t.sentences[+b.dataset.say].text)));
    list.querySelectorAll("[data-del]").forEach((b) => (b.onclick = async () => {
      t.sentences.splice(+b.dataset.del, 1);
      await saveTerm(t);
      renderSentences();
    }));
  };
  renderSentences();

  const addSentence = async (text, checked, ok) => {
    t.sentences.push({ text, checked, ok, at: Date.now() });
    t.updatedAt = Date.now();
    await saveTerm(t);
    renderSentences();
  };

  const sf = document.getElementById("sf");
  sf.onsubmit = guard(async (e) => {
    e.preventDefault();
    const text = sf.elements.s.value.trim();
    if (!text) return;
    if (!findWord(text, t.term)) { toast(`Use the word "${t.term}" in your sentence.`, "err"); return; }
    if (!aiOn()) {
      await addSentence(text, false, false);
      sf.reset();
      toast("Sentence saved — it can appear in your fill-in-the-blank cards");
      return;
    }
    const btn = sf.querySelector("button");
    btn.disabled = true;
    fb.innerHTML = `<p class="muted small">checking…</p>`;
    try {
      const r = await aiCheckSentence(t.term, t.definition, text);
      fb.innerHTML = `
        <div class="feedback ${r.correct ? "good" : "bad"}">
          <p><b>${r.correct ? "✓ Correct!" : "✎ Almost there"}</b> ${esc(r.feedback)}</p>
          ${r.feedbackEs ? `<p class="es small"><span class="lang">ES</span>${esc(r.feedbackEs)}</p>` : ""}
          ${!r.correct && r.improved ? `<p>Better: <i>${highlight(r.improved, t.term)}</i></p>` : ""}
          <div class="row">
            ${!r.correct && r.improved ? `<button class="btn primary" id="useBetter">Save the better version</button>` : ""}
            <button class="btn ${r.correct ? "primary" : ""}" id="useMine">Save mine</button>
          </div>
        </div>`;
      const done = () => { fb.innerHTML = ""; sf.reset(); };
      document.getElementById("useMine").onclick = async () => { await addSentence(text, true, r.correct); done(); };
      document.getElementById("useBetter")?.addEventListener("click", async () => { await addSentence(r.improved, true, true); done(); });
    } catch (err) {
      fb.innerHTML = "";
      toast(err.message, "err");
    } finally {
      btn.disabled = false;
    }
  });
}

// ---------- ADD / EDIT ----------

// #/add            → new empty term
// #/add/SomeWord   → new term with the word already written
// #/edit/ID        → edit an existing term
async function viewEdit(param = "") {
  const editing = location.hash.startsWith("#/edit");
  const t = editing ? await getTerm(param) : null;
  if (editing && !t) { app.innerHTML = `<p>Term not found.</p>`; return; }
  const v = t || { term: editing ? "" : param, subject: localStorage.getItem("studylab.lastSubject") || "Programming" };
  const ai = aiOn();

  app.innerHTML = `
    <form class="card form" id="form" autocomplete="off">
      <p class="eyebrow">${editing ? "Edit" : "New"}</p>
      <h2>${editing ? esc(v.term) : "New term"}</h2>
      <div class="grid2">
        <label>Term *<input name="term" required value="${esc(v.term)}" placeholder="e.g. API, RAM, inflation"></label>
        <div class="grid2">
          <label>Subject
            <select name="subject">${SUBJECTS.map((s) =>
              `<option ${s === v.subject ? "selected" : ""}>${esc(s)}</option>`).join("")}</select>
          </label>
          <label>Type of word
            <select name="pos"><option value="">—</option>${POS.map((p) =>
              `<option ${p === v.pos ? "selected" : ""}>${p}</option>`).join("")}</select>
          </label>
        </div>
      </div>
      <div class="row">
        <button type="button" class="btn ai" id="aiBtn" ${ai ? "" : "disabled"}
          title="${ai ? "Let the AI suggest the fields" : "Turn on AI in Settings"}">✦ AI fill</button>
        <span id="aiStatus" class="muted small">${ai ? "" : `AI is off — <a href="#/settings">turn it on in Settings</a>`}</span>
      </div>

      <label>Definition (English)<textarea name="definition" rows="3">${esc(v.definition)}</textarea></label>
      <div class="grid2">
        <label>Spanish translation<input name="translation" value="${esc(v.translation)}"></label>
        <label>Related terms <span class="muted small">(comma separated)</span>
          <input name="related" value="${esc((v.related || []).join(", "))}"></label>
      </div>
      <label>Definición (español)<textarea name="definitionEs" rows="2">${esc(v.definitionEs)}</textarea></label>
      <label>Example sentence<input name="example" value="${esc(v.example)}"></label>
      <label>Quiz questions <span class="muted small">(one per line: question :: answer)</span>
        <textarea name="questions" rows="3">${esc((v.questions || []).map((x) => `${x.q} :: ${x.a}`).join("\n"))}</textarea></label>
      <label>My notes<textarea name="notes" rows="2" placeholder="Where did you learn it? Any trick to remember it?">${esc(v.notes)}</textarea></label>

      <div class="row">
        <button class="btn primary" type="submit">Save <span class="muted small">Ctrl+Enter</span></button>
        <a class="btn" href="${editing ? `#/term/${v.id}` : "#/home"}">Cancel</a>
      </div>
    </form>
  `;

  const form = document.getElementById("form");
  const f = (name) => form.elements[name];

  document.getElementById("aiBtn").onclick = () => runAiFill(form, f("subject").value);

  form.onsubmit = guard(async (e) => {
    e.preventDefault();
    const name = f("term").value.trim();
    if (!name) return;
    const all = await getAllTerms();
    const dup = findByName(all, name);
    if (dup && dup.id !== v.id) {
      if (confirm(`"${dup.term}" is already in your notebook. Open it?`)) location.hash = `#/term/${dup.id}`;
      return;
    }
    const now = Date.now();
    const term = {
      ...(t || { id: uid(), createdAt: now, card: newCard(), sentences: [] }),
      term: name,
      subject: f("subject").value,
      pos: f("pos").value,
      definition: f("definition").value.trim(),
      translation: f("translation").value.trim(),
      definitionEs: f("definitionEs").value.trim(),
      example: f("example").value.trim(),
      related: f("related").value.split(",").map((s) => s.trim()).filter(Boolean),
      questions: f("questions").value.split("\n").map((line) => {
        const [q, ...a] = line.split("::");
        return { q: q.trim(), a: a.join("::").trim() };
      }).filter((x) => x.q),
      notes: f("notes").value.trim(),
      updatedAt: now,
    };
    await saveTerm(term);
    localStorage.setItem("studylab.lastSubject", term.subject);
    toast(editing ? "Saved" : `"${term.term}" added — it's now a flashcard`);
    location.hash = `#/term/${term.id}`;
  });

  document.onkeydown = (e) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) form.requestSubmit();
  };
  if (!v.term) f("term").focus();
}

// ---------- REVIEW (flashcards) ----------

// Hide the word inside its own definition, so "recall" cards don't give the answer away.
function maskTerm(text, term) {
  const base = String(term).replace(/\(\)$/, "").trim();
  if (!base) return text;
  const re = new RegExp(base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
  return String(text).replace(re, "_____");
}

const MODE_LABEL = { meaning: "What does it mean?", recall: "Type the word", cloze: "Complete the sentence" };

async function viewReview(subject = "") {
  const all = await getAllTerms();
  const queue = all
    .filter((t) => isDue(t.card) && (!subject || t.subject === subject))
    .sort(() => Math.random() - 0.5); // shuffle
  let i = 0;
  let done = 0;
  const total = queue.length;

  const subjects = [...new Set(all.filter((t) => isDue(t.card)).map((t) => t.subject))];
  const head = () => `
    <div class="review-head">
      <div class="tags">
        <a class="tag ${!subject ? "active" : ""}" href="#/review">All</a>
        ${subjects.map((s) => `<a class="tag ${s === subject ? "active" : ""}" href="#/review/${encodeURIComponent(s)}">${esc(s)}</a>`).join("")}
      </div>
      <span class="muted small mono">${Math.min(i + 1, queue.length)} / ${queue.length}</span>
    </div>
    <div class="progress"><span style="width:${total ? Math.min(100, (done / total) * 100) : 0}%"></span></div>`;

  function finish() {
    app.innerHTML = `
      <section class="card empty">
        <p class="big">${done ? "✓" : "∅"}</p>
        <h2>${done ? `Session complete: ${done} cards reviewed.` : "Nothing to review right now."}</h2>
        <p class="muted">Come back later — cards return right before you would forget them.</p>
        <div class="row"><a class="btn primary" href="#/english">Add English words</a><a class="btn" href="#/home">Home</a></div>
      </section>`;
    document.onkeydown = null;
    updateSidebar();
  }

  function showFront() {
    if (i >= queue.length) return finish();
    const t = queue[i];
    const mode = pickMode(t);
    let cloze = null;
    if (mode === "cloze") cloze = makeCloze(sentenceFor(t), t.term);

    if (mode === "meaning" || (mode === "cloze" && !cloze)) {
      app.innerHTML = `${head()}
        <section class="card flash">
          <span class="mode">${MODE_LABEL.meaning}</span>
          <h1>${esc(t.term)} ${sayBtn("say")}</h1>
          <span class="tags">${subjectTag(t.subject)}${posTag(t)}</span>
          <p class="muted">Recall the meaning, then check your answer.</p>
          <button class="btn primary" id="show">Show answer <kbd>Space</kbd></button>
        </section>`;
      document.getElementById("say").onclick = () => speak(t.term);
      document.getElementById("show").onclick = () => showBack(t, null);
      document.onkeydown = (e) => { if (e.code === "Space") { e.preventDefault(); showBack(t, null); } };
      return;
    }

    // Typing modes: "recall" (meaning → word) and "cloze" (sentence with a blank).
    const prompt = mode === "recall"
      ? `<p class="prompt">${esc(maskTerm(t.definition || t.translation, t.term))}</p>
         ${t.definition && t.translation ? `<p class="es"><span class="lang">ES</span>${esc(t.translation)}</p>` : ""}`
      : `<p class="cloze">${esc(cloze.before)}<span class="blank">${"_".repeat(Math.max(4, cloze.answer.length))}</span>${esc(cloze.after)}</p>
         <p class="muted small">${t.translation ? `<span class="lang">ES</span>${esc(t.translation)}` : esc(t.definition)}</p>`;
    const answers = mode === "recall" ? [t.term, t.term.replace(/\(\)$/, "")] : [cloze.answer, t.term];

    app.innerHTML = `${head()}
      <section class="card flash">
        <span class="mode">${MODE_LABEL[mode]}</span>
        ${prompt}
        <span class="tags">${posTag(t)}</span>
        <input class="answer" id="ans" placeholder="type the word…" autocomplete="off" spellcheck="false">
        <button class="btn primary" id="check">Check <kbd>Enter</kbd></button>
        <button class="btn ghost small" id="skip">I don't know</button>
      </section>`;
    const input = document.getElementById("ans");
    input.focus();
    const check = (giveUp = false) => {
      const res = giveUp ? "wrong" : checkAnswer(input.value, answers);
      showBack(t, { res, typed: input.value.trim(), answer: answers[0], sentence: cloze ? cloze.before + cloze.answer + cloze.after : "" });
    };
    document.getElementById("check").onclick = () => check();
    document.getElementById("skip").onclick = () => check(true);
    // stopPropagation: otherwise this same Enter would reach the next screen and grade the card.
    input.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); check(); } };
  }

  function showBack(t, typed) {
    const labels = ["Again", "Hard", "Good", "Easy"];
    // After typing, suggest a grade: wrong → Again, almost → Hard, right → Good.
    const suggest = typed ? { wrong: 1, almost: 2, right: 3 }[typed.res] : 0;
    const result = typed ? {
      right: `<p class="result ok">✓ Correct — ${esc(typed.answer)}</p>`,
      almost: `<p class="result ok">≈ Almost! You wrote “${esc(typed.typed)}” — it's <b>${esc(typed.answer)}</b></p>`,
      wrong: `<p class="result bad">✗ ${typed.typed ? `You wrote “${esc(typed.typed)}” — ` : ""}the answer is <b>${esc(typed.answer)}</b></p>`,
    }[typed.res] : "";

    // A "leech" (Anki's name): forgotten many times. Repeating it the same way won't help — change the method.
    const entry = findDictEntry(t.term);
    const leech = isLeech(t.card) ? `<p class="leech">${icon("flame", 15)} You forgot this card ${t.card.lapses} times. Try a new way:
      ${entry ? `<a href="#/dict/${entry.id}">explain it in your own words</a>` : `<a href="#/edit/${t.id}">rewrite the definition in your own words</a>`} or write your own example.</p>` : "";

    app.innerHTML = `${head()}
      <section class="card flash">
        ${result}${leech}
        <h1>${esc(t.term)} ${sayBtn("say")}</h1>
        <span class="tags">${subjectTag(t.subject)}${posTag(t)}</span>
        ${t.translation ? `<p class="es"><span class="lang">ES</span>${esc(t.translation)}</p>` : ""}
        <p class="prompt">${esc(t.definition) || `<span class="muted">(no definition yet — <a href="#/edit/${t.id}">add one</a>)</span>`}</p>
        ${typed?.sentence ? `<p class="example">${highlight(typed.sentence, t.term)}</p>`
          : t.example ? `<p class="example">${highlight(t.example, t.term)}</p>` : ""}
        <div class="grade">
          ${labels.map((l, k) => `<button class="btn g${k + 1} ${suggest === k + 1 ? "suggest" : ""}" data-r="${k + 1}">
            ${l}<span class="small">${previewInterval(t.card, k + 1)} · <kbd>${k + 1}</kbd></span></button>`).join("")}
        </div>
      </section>`;
    document.getElementById("say").onclick = () => speak(t.term);
    if (typed && typed.res !== "right") speak(t.term); // hear the right word when you missed it
    app.querySelectorAll(".grade button").forEach((b) => (b.onclick = () => grade(+b.dataset.r)));
    document.onkeydown = (e) => {
      if (["1", "2", "3", "4"].includes(e.key)) grade(+e.key);
      else if (e.key === "Enter" && suggest) grade(suggest);
    };
  }

  let grading = false; // a double click on a grade button counts once
  async function grade(r) {
    if (grading) return;
    grading = true;
    try { await gradeNow(r); } finally { grading = false; }
  }
  async function gradeNow(r) {
    const t = queue[i];
    t.card = review(t.card, r);
    t.reviewedAt = Date.now(); // lets a merge between two copies of the app keep the newest review
    await saveTerm(t);
    logReview();
    done++;
    if (r === 1) queue.push(t); // forgot it → see it again at the end of this session
    i++;
    showFront();
  }

  showFront();
}

// ---------- SETTINGS ----------

async function viewSettings() {
  const s = loadSettings();
  const count = (await getAllTerms()).length;
  const folder = await backupFolder();

  app.innerHTML = `
    <p class="eyebrow">Settings</p>
    <h1>Settings</h1>
    <form class="card form" id="sf">
      <h2>✦ AI helper</h2>
      <p class="muted small">Optional. It fills definitions, translations and examples, and checks the sentences you write.</p>
      <label>Provider
        <select name="provider">
          <option value="none" ${s.provider === "none" ? "selected" : ""}>Off</option>
          <option value="ollama" ${s.provider === "ollama" ? "selected" : ""}>Ollama — offline, free (runs on your PC)</option>
          <option value="claude" ${s.provider === "claude" ? "selected" : ""}>Claude API — online, small cost</option>
        </select>
      </label>
      <fieldset data-for="ollama">
        <legend>Ollama</legend>
        <div class="grid2">
          <label>URL<input name="ollamaUrl" value="${esc(s.ollamaUrl)}"></label>
          <label>Model<input name="ollamaModel" value="${esc(s.ollamaModel)}"></label>
        </div>
        <p class="muted small">Install from ollama.com, then run <code>ollama pull ${esc(s.ollamaModel)}</code> once.</p>
      </fieldset>
      <fieldset data-for="claude">
        <legend>Claude</legend>
        <label>API key<input name="claudeKey" type="password" value="${esc(s.claudeKey)}" placeholder="sk-ant-…"></label>
        <label>Model<input name="claudeModel" value="${esc(s.claudeModel)}"></label>
        <p class="muted small">Get a key at console.anthropic.com. The key is saved only on this PC.</p>
      </fieldset>
      <div class="row">
        <button class="btn primary" type="submit">Save settings</button>
        <button class="btn" type="button" id="test">Test AI</button>
        <span id="testStatus" class="muted small"></span>
      </div>
    </form>

    <section class="card">
      <h2>Colors</h2>
      <p class="muted small">Pick the colors for the whole app. The button in the top-right corner switches between Day and Night in one click.</p>
      <div class="theme-pick" id="themePick">
        ${Object.entries(THEMES).map(([k, t]) => `
          <button type="button" class="theme-opt ${getTheme() === k ? "on" : ""}" data-theme-opt="${k}">
            <span class="sw">${t.swatch.map((c) => `<i style="background:${c}"></i>`).join("")}</span>
            <b>${esc(t.name)}</b><small>${esc(t.note)}</small>
          </button>`).join("")}
      </div>
    </section>

    <section class="card">
      <h2>Language</h2>
      <p class="muted small">StudyLab is in English. Spanish help adds a short line in Spanish under explanations, lessons and dictionary terms.</p>
      <label class="switch"><input type="checkbox" id="esToggle" ${localStorage.getItem("studylab.es") === "1" ? "checked" : ""}> Show Spanish help</label>
    </section>

    <section class="card">
      <h2>Backup</h2>
      <p class="muted">You have ${count} terms.
        ${isDesktop() ? `The app saves an automatic copy every day (last 14 days) in:<br><code>${esc(folder)}</code>` : ""}</p>
      <p class="muted small">Save an extra copy sometimes, for example to Google Drive or a USB.</p>
      <div class="row">
        <button class="btn" id="exp">Export backup</button>
        <label class="btn">Import backup<input type="file" id="imp" accept=".json" hidden></label>
      </div>
    </section>

    <section class="card">
      <h2>Keyboard shortcuts</h2>
      <p><kbd>H</kbd> today · <kbd>D</kbd> dictionary · <kbd>L</kbd> learn / next lesson · <kbd>M</kbd> math · <kbd>K</kbd> knowledge · <kbd>B</kbd> brain · <kbd>E</kbd> English · <kbd>N</kbd> new term · <kbd>R</kbd> review · <kbd>/</kbd> search ·
        <kbd>Space</kbd> show answer · <kbd>Enter</kbd> check / accept suggested grade · <kbd>1</kbd>–<kbd>4</kbd> grade ·
        <kbd>Ctrl</kbd>+<kbd>Enter</kbd> save</p>
    </section>
  `;

  const form = document.getElementById("sf");
  const toggle = () => form.querySelectorAll("fieldset").forEach((fs) =>
    (fs.hidden = fs.dataset.for !== form.elements.provider.value));
  form.elements.provider.onchange = toggle;
  toggle();

  const read = () => Object.fromEntries(
    ["provider", "ollamaUrl", "ollamaModel", "claudeKey", "claudeModel"]
      .map((k) => [k, form.elements[k].value.trim()]));

  form.onsubmit = (e) => { e.preventDefault(); saveSettings(read()); toast("Settings saved"); };

  document.getElementById("test").onclick = async () => {
    saveSettings(read());
    const st = document.getElementById("testStatus");
    st.textContent = "testing…";
    try {
      const r = await aiFill("variable", "Programming");
      st.textContent = `Working: "${r.definition.slice(0, 60)}…"`;
    } catch (err) {
      st.textContent = "";
      toast(err.message, "err");
    }
  };

  document.getElementById("themePick").onclick = (e) => {
    const b = e.target.closest("[data-theme-opt]");
    if (!b) return;
    setTheme(b.dataset.themeOpt);
    document.querySelectorAll("[data-theme-opt]").forEach((x) => x.classList.toggle("on", x === b));
  };
  window.addEventListener("themechange", () =>
    document.querySelectorAll("[data-theme-opt]").forEach((x) => x.classList.toggle("on", x.dataset.themeOpt === getTheme())));

  document.getElementById("esToggle").onchange = (e) => {
    localStorage.setItem("studylab.es", e.target.checked ? "1" : "0");
    document.body.classList.toggle("show-es", e.target.checked);
    toast(e.target.checked ? "Spanish help on" : "Spanish help off — everything in English");
  };

  document.getElementById("exp").onclick = async () => {
    try {
      if (await exportBackup()) toast("Backup saved");
    } catch (err) {
      toast(String(err.message || err), "err");
    }
  };

  document.getElementById("imp").onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (data.app !== "studylab" || !Array.isArray(data.terms)) throw new Error("This is not a StudyLab backup.");
      if (!confirm(`Replace your ${count} terms with ${data.terms.length} terms from the backup?`)) return;
      replacingOnPurpose(); // importing a backup may leave fewer words, and that is intended
      await replaceAll(data.terms.filter((t) => t && t.id && t.term && t.card));
      restoreExtra(data); // lesson progress and review history (backups from v3 on)
      await restoreApproved(data.content); // lessons you approved
      toast("Backup imported");
      router();
    } catch (err) {
      toast(err.message, "err");
    }
  };
}

// ---------- global shortcuts ----------

document.addEventListener("keydown", (e) => {
  if (!started) return;
  if (document.body.classList.contains("focus")) return; // inside a lesson or practice: letters never leave it
  const typing = ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName);
  if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === "n") location.hash = "#/add";
  else if (k === "b") location.hash = "#/brain";
  else if (k === "k") location.hash = "#/notebook";
  else if (k === "d") location.hash = "#/dictionary";
  else if (k === "m") location.hash = "#/math";
  else if (k === "l") location.hash = document.querySelector("a.continue")?.getAttribute("href") || "#/learn";
  else if (k === "r") location.hash = "#/review";
  else if (k === "e") location.hash = "#/english";
  else if (k === "h") location.hash = "#/home";
  else if (e.key === "/") { e.preventDefault(); location.hash = "#/notebook"; }
});

// ---------- start ----------

// The service worker makes the BROWSER version work offline. The desktop app doesn't need it.
if (!isDesktop() && "serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("./sw.js").catch(() => {}); // offline mode is a bonus, not required
}
document.getElementById("nav").innerHTML = navHtml();

// First read your progress file (Documents\2-Apps\StudyLab-datos\progress.json), then add the lessons
// you approved, then show the screen.
openVault().then(() => {
  document.body.classList.toggle("show-es", localStorage.getItem("studylab.es") === "1"); // Spanish help is off by default
  setTheme(getTheme(), { quiet: true });
}).then(() => loadContent()).finally(() => {
  started = true;
  router();
  if (vaultProblem()) toast("Your progress file could not be read, so it is not being updated. Your work is still kept in the app. Close StudyLab and open it again.", "err");
  autoBackup();
  refreshBrainFile(); // brain.md: a summary of what you know, for Claude
});
