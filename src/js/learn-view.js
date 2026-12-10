// learn-view.js — the screens of the Learn section:
//   #/learn          → your paths, daily goal and "continue" card
//   #/path/web       → the trail of lessons of one path (Duolingo style)
//   #/lesson/web-1-1 → the lesson player
// The rules (progress, XP, checking answers) live in learn.js.

import { mountPcMini, buildGame, partName } from "./pclab-mini.js";
import { PATHS, getPath } from "./paths/index.js";
import {
  loadProgress, saveProgress, findLesson, lessonState, nextLesson, pathProgress, unitDone, masteryLevel,
  finishLesson, xpToday, totalXp, weekXp, checkTyped, checkFill, checkOrder, runChecks, runJsTests,
  shuffle, isQuestion, GOALS, LEVELS, LEVEL_RULES, CORE_ROUTE, testHint, allLessons,
} from "./learn.js";
import { getAllTerms, saveTerm } from "./db.js";
import { newCard } from "./srs.js";
import { esc, md, mdLine, uid, toast } from "./ui.js";
import { icon } from "./icons.js";
import { listInbox, approve, reject, answerProposal, packTitle } from "./content.js";
import { refreshBrainFile } from "./brain-view.js";

// ---------- small pieces ----------

// A round progress ring (SVG). value/max → how much of the circle is filled.
function ring(value, max, size = 84, stroke = 8) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.min(1, max ? value / max : 0);
  return `<svg class="ring" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}" class="ring-bg"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}" class="ring-fg ${pct >= 1 ? "full" : ""}"
      stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - pct)}" transform="rotate(-90 ${size / 2} ${size / 2})"/>
  </svg>`;
}

// Simple line icons (no emojis).
const LOCK = `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3"/></svg>`;
const CUP = `<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 20h8"/></svg>`;

const ctp = (l) => (l.school ? `<span class="tag ctp" title="This topic is also in the CTP program">CTP</span>` : "");

// Days with XP (used by the streak in the sidebar).
export function xpDays() {
  const p = loadProgress();
  return new Set(Object.keys(p.xp).filter((d) => p.xp[d] > 0));
}

// Daily goal box for the sidebar.
export function sideGoal() {
  const p = loadProgress();
  const xp = xpToday(p);
  return `<a class="goalmini" href="#/learn" title="Daily XP goal">
    ${ring(xp, p.goal, 38, 5)}
    <span><b>${xp}</b>/${p.goal} XP<br>${xp >= p.goal ? "goal done ✓" : "today's goal"}</span></a>`;
}

// "Continue learning" card (used on Learn and on Today).
export function learnHomeCard() {
  const p = loadProgress();
  const path = PATHS.find((x) => !x.soon && nextLesson(x, p)) || null;
  if (!path) {
    return `<div class="continue done-all"><span class="node mini done">★</span>
      <div><b>You finished every lesson!</b><span class="muted small">New paths are coming soon. Keep your cards fresh in Review.</span></div></div>`;
  }
  const l = nextLesson(path, p);
  const started = pathProgress(path, p).done > 0;
  return `<a class="continue" href="#/lesson/${l.id}" style="--c:${path.color}">
    <span class="node mini current">▶</span>
    <div class="continue-text">
      <span class="eyebrow">${esc(path.title)} · Unit ${l.unitIndex + 1}: ${esc(l.unit.title)}</span>
      <b>${esc(l.title)}</b>
      <span class="muted small">${esc(l.es)} · ${l.minutes} min ${ctp(l)}</span>
    </div>
    <span class="btn primary">${started ? "Continue" : "Start"} <kbd>L</kbd></span>
  </a>`;
}

// ---------- #/learn ----------

export function viewLearn(app, h) {
  const p = loadProgress();
  const today = xpToday(p);
  const week = weekXp(p);
  const top = Math.max(p.goal, ...week.map((d) => d.xp));

  const card = (path, step) => {
    if (path.soon) {
      return `<div class="pathcard soon" style="--c:${path.color}">
        <span class="path-ico">${esc(path.icon)}</span>
        <div><b>${esc(path.title)}</b> <span class="tag">coming soon</span></div>
        <p class="muted small">${esc(path.goal)}</p>
      </div>`;
    }
    const pr = pathProgress(path, p);
    const m = masteryLevel(path, p);
    return `<a class="pathcard ${step ? "core" : ""}" href="#/path/${path.id}" style="--c:${path.color}">
      ${step ? `<span class="route-step">Step ${step}</span>` : ""}
      <span class="pathcard-top"><span class="path-ico">${esc(path.icon)}</span><span class="lvl lvl-${m.level}">${m.name}</span></span>
      <div><b>${esc(path.title)}</b> <span class="muted small">${esc(path.es)}</span></div>
      <p class="muted small">${esc(path.goal)}</p>
      <span class="bar"><span style="width:${pr.pct}%"></span></span>
      <span class="muted small mono">${pr.done}/${pr.total} lessons · ${path.units.length} units</span>
    </a>`;
  };
  const core = CORE_ROUTE.map((id) => PATHS.find((x) => x.id === id)).filter(Boolean);
  const electives = PATHS.filter((x) => !CORE_ROUTE.includes(x.id));

  app.innerHTML = `
    <section class="learn-hero">
      <div class="learn-main">
        <p class="eyebrow">Learn</p>
        <h1>Learn how computers <span class="accent">really work</span>.</h1>
        <p class="muted">Short lessons in order, with questions while you learn. Every lesson sends its key terms to your flashcards and your Brain.</p>
        ${learnHomeCard()}
      </div>
      <aside class="card goal-card">
        <div class="goal-top">
          <div class="goal-ring">${ring(today, p.goal)}<span><b>${today}</b><small>/${p.goal} XP</small></span></div>
          <div>
            <h2>Daily goal</h2>
            <p class="muted small">${today >= p.goal ? "Goal done for today." : `${p.goal - today} XP to go — about ${Math.ceil((p.goal - today) / 10)} lesson${p.goal - today > 10 ? "s" : ""}.`}</p>
          </div>
        </div>
        <div class="week" aria-label="XP in the last 7 days">
          ${week.map((d, k) => `<div class="wk ${k === 6 ? "today" : ""} ${d.xp >= p.goal ? "hit" : ""}" title="${d.date}: ${d.xp} XP">
            <span class="wk-bar"><span style="height:${Math.round((d.xp / top) * 100)}%"></span></span>
            <small>${d.label}</small></div>`).join("")}
        </div>
        <div class="goal-set">
          <span class="muted small">Goal</span>
          ${GOALS.map((g) => `<button class="tag ${g === p.goal ? "active" : ""}" data-goal="${g}">${g} XP</button>`).join("")}
        </div>
        <p class="muted small mono">${totalXp(p)} XP in total</p>
      </aside>
    </section>

    <div id="inbox"></div>
    <h2 class="section-title">Main route <span class="muted small">learn how to learn, then the foundations of computing in order</span></h2>
    <div class="paths route">${core.map((x, k) => card(x, k + 1)).join("")}</div>
    <h2 class="section-title">Electives <span class="muted small">extra skills — take them in any order</span></h2>
    <div class="paths">${electives.map((x) => card(x)).join("")}</div>
  `;

  renderInbox(app, h);
  app.querySelectorAll("[data-goal]").forEach((b) => (b.onclick = () => {
    const q = loadProgress();
    q.goal = +b.dataset.goal;
    saveProgress(q);
    viewLearn(app, h);
    h.updateSidebar();
  }));
  document.onkeydown = (e) => {
    if (e.key === "Enter" && document.activeElement === document.body) {
      const a = app.querySelector("a.continue");
      if (a) location.hash = a.getAttribute("href");
    }
  };
}

// ---------- #/path/web ----------

// The zig-zag of the trail, like a road going left and right.
const ZIG = [0, 64, 96, 64, 0, -64, -96, -64];

export function viewPath(app, h, id) {
  const path = getPath(id);
  if (!path || path.soon) { location.hash = "#/learn"; return; }
  const p = loadProgress();
  const pr = pathProgress(path, p);
  let n = 0;

  const units = path.units.map((u, ui) => {
    const done = u.lessons.filter((l) => p.done[l.id]).length;
    const stops = u.lessons.map((l) => {
      const st = lessonState(path, l.id, p);
      const x = ZIG[n++ % ZIG.length];
      const best = p.done[l.id]?.best === 0;
      const icon = st === "done" ? (best ? "★" : "✓") : st === "current" ? "▶" : LOCK;
      return `
        <div class="stop ${st}" style="--x:${x}px">
          ${st === "current" ? `<span class="start-bubble">${pr.done ? "NEXT" : "START"}</span>` : ""}
          <a class="node ${st} ${best ? "perfect" : ""}" href="#/lesson/${l.id}" data-state="${st}" aria-label="${esc(l.title)} (${st})">${icon}</a>
          <div class="stop-label">
            <b>${esc(l.title)}</b>
            <span>${esc(l.es)} · ${l.minutes} min ${ctp(l)}${l.fromInbox && st !== "done" ? ` <span class="tag new">NEW</span>` : ""}</span>
          </div>
        </div>`;
    }).join("");
    const x = ZIG[n++ % ZIG.length];
    const trophy = `<div class="stop trophy ${unitDone(u, p) ? "done" : "locked"}" style="--x:${x}px">
        <span class="node trophy">${CUP}</span>
        <div class="stop-label"><b>${unitDone(u, p) ? "Unit complete!" : "Unit trophy"}</b>
          <span>${unitDone(u, p) ? "Its words are in your flashcards." : "Finish the unit to win it."}</span></div>
      </div>`;
    return `
      <section class="unit ${done === u.lessons.length ? "complete" : ""}" style="--c:${path.color}">
        <header class="unit-head">
          <div>
            <span class="eyebrow">Unit ${ui + 1}</span>
            <h2>${esc(u.title)}</h2>
            <p class="muted small">${esc(u.es)}</p>
          </div>
          <span class="unit-count mono">${done}/${u.lessons.length}</span>
        </header>
        <div class="trail">${stops}${trophy}</div>
      </section>`;
  }).join("");

  app.innerHTML = `
    <a class="back" href="#/learn">← All paths</a>
    <header class="path-head" style="--c:${path.color}">
      <span class="path-ico big">${esc(path.icon)}</span>
      <div>
        <p class="eyebrow">Path · ${esc(path.es)}</p>
        <h1>${esc(path.title)}</h1>
        <p class="muted">${esc(path.goal)}</p>
        <div class="path-progress"><span class="bar"><span style="width:${pr.pct}%"></span></span>
          <span class="mono small">${pr.done}/${pr.total} · ${pr.pct}%</span>
          <span class="lvl lvl-${masteryLevel(path, p).level}">${masteryLevel(path, p).name}</span></div>
      </div>
    </header>
    ${path.skills ? `
      <section class="outcomes" style="--c:${path.color}">
        <div>
          <h3>What you will be able to do</h3>
          <ul>${path.skills.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>
        </div>
        ${path.project ? `<div class="project"><h3>Final project</h3><p>${esc(path.project)}</p>
          ${path.sell ? `<p class="small sell"><b>Sell it as:</b> ${esc(path.sell)}</p>` : ""}
          ${p.projects?.[path.id]
            ? `<p class="small ok-txt">${icon("check", 14)} Completed on ${new Date(p.projects[path.id].at).toLocaleDateString()} — <a href="#/portfolio">see it in your portfolio</a></p>`
            : `<button class="btn small-btn" id="projDone">I finished the project</button>`}
          <form class="proj-form" id="projForm" hidden autocomplete="off">
            <label>Link or file (optional)<input name="link" placeholder="https://… or C:\\Proyectos\\…"></label>
            <label>What did you build? *<textarea name="built" rows="2" required></textarea></label>
            <label>Hardest error you solved<textarea name="problem" rows="2"></textarea></label>
            <label>What would you do differently?<textarea name="next" rows="2"></textarea></label>
            <div class="row"><button class="btn primary small-btn" type="submit">Save to portfolio</button>
              <button class="btn ghost small-btn" type="button" id="projCancel">Cancel</button></div>
          </form></div>` : ""}
      </section>
      <details class="levels" style="--c:${path.color}"><summary>How levels work</summary>
        <ol>${LEVELS.map((name, k) => `<li><span class="lvl lvl-${k}">${name}</span> ${esc(LEVEL_RULES[k])}</li>`).join("")}</ol>
      </details>` : ""}
    ${units}
  `;

  // Final project → portfolio (reflection questions help you learn from what you built).
  const form = document.getElementById("projForm");
  document.getElementById("projDone")?.addEventListener("click", () => { form.hidden = false; form.elements.built.focus(); });
  document.getElementById("projCancel")?.addEventListener("click", () => { form.hidden = true; });
  form?.addEventListener("submit", (e) => {
    e.preventDefault();
    const q = loadProgress();
    const f = (n) => form.elements[n].value.trim();
    q.projects = { ...q.projects, [path.id]: { at: Date.now(), title: path.project, link: f("link"), built: f("built"), problem: f("problem"), next: f("next") } };
    saveProgress(q);
    toast("Saved to your portfolio.");
    viewPath(app, h, id);
  });

  app.querySelectorAll(".node[data-state=locked]").forEach((a) => (a.onclick = (e) => {
    e.preventDefault();
    toast("Finish the previous lessons first.", "err");
  }));
  // Scroll so the current lesson is visible.
  requestAnimationFrame(() => app.querySelector(".stop.current")?.scrollIntoView({ block: "center" }));
}

// ---------- #/lesson/ID — the player ----------

const PRAISE = ["Nice!", "Correct!", "Great job!", "You got it!", "Exactly!"];
const KICKER = {
  learn: "New idea", choice: "Choose the answer", type: "Type the answer", fill: "Complete the code",
  order: "Put it in order", match: "Match the pairs", build: "Build it", pc3d: "PC Lab · 3D",
};

export function viewLesson(app, h, id) {
  const found = findLesson(PATHS, id);
  if (!found) { location.hash = "#/learn"; return; }
  const { path, lesson } = found;
  const p = loadProgress();
  if (lessonState(path, id, p) === "locked") {
    toast("That lesson is still locked.", "err");
    location.hash = `#/path/${path.id}`;
    return;
  }
  playLesson(app, h, path, lesson, {});
}

// #/preview/FILE — try a lesson from the inbox BEFORE approving it (no XP, nothing is saved).
export async function viewPreview(app, h, file) {
  const item = (await listInbox()).find((x) => x.file === file);
  if (!item || item.pack?.kind !== "lesson" || item.problems.length) { location.hash = "#/learn"; return; }
  const path = PATHS.find((x) => x.id === item.pack.pathId) || PATHS[0];
  playLesson(app, h, path, item.pack.lesson, { preview: file });
}

function playLesson(app, h, path, lesson, opts) {
  const exitTo = opts.preview ? "#/learn" : `#/path/${path.id}`;
  document.body.classList.add("focus");
  const queue = lesson.steps.map((s, k) => ({ ...s, k }));
  const questions = lesson.steps.filter(isQuestion).length;
  const missed = new Set(); // steps you got wrong at least once
  const started = Date.now();
  let pos = 0;
  let mistakes = 0;
  let step = null;      // the step on screen
  let check = null;     // function that grades the current answer
  let phase = "answer"; // "answer" → waiting for your answer; "result" → showing right/wrong

  app.innerHTML = `
    <div class="player" style="--c:${path.color}">
      <div class="player-top">
        <button class="icon quit" id="quit" title="Quit lesson (Esc)">✕</button>
        <div class="progress lesson-bar"><span id="bar"></span></div>
        <span class="mono small muted" id="count"></span>
      </div>
      <div class="stage" id="stage"></div>
    </div>
    <footer class="lfoot" id="foot">
      <div class="lfoot-in">
        <div class="lfoot-msg" id="msg"></div>
        <button class="btn primary big" id="go" disabled>Check</button>
      </div>
    </footer>`;

  const stage = document.getElementById("stage");
  const foot = document.getElementById("foot");
  const msg = document.getElementById("msg");
  const go = document.getElementById("go");

  document.getElementById("quit").onclick = quit;
  function quit() {
    if (pos === 0 || confirm("Quit this lesson? You will start it again from the beginning.")) {
      location.hash = exitTo;
    }
  }

  const ready = (ok) => { if (phase === "answer") go.disabled = !ok; };

  function setFoot(kind, html, label) {
    foot.className = `lfoot ${kind}`;
    msg.innerHTML = html;
    go.textContent = label;
    go.disabled = false;
  }

  function show() {
    if (pos >= queue.length) return done();
    step = queue[pos];
    phase = "answer";
    foot.className = "lfoot";
    msg.innerHTML = "";
    go.textContent = step.type === "learn" ? "Continue" : "Check";
    go.disabled = step.type !== "learn";
    document.getElementById("bar").style.width = `${(pos / queue.length) * 100}%`;
    document.getElementById("count").textContent = `${Math.min(pos + 1, queue.length)}/${queue.length}`;
    stage.classList.remove("in");
    void stage.offsetWidth;
    stage.classList.add("in");
    check = RENDER[step.type](step);
  }

  // Grade the answer and show the colored footer.
  function grade() {
    const r = check();
    if (r === null) return; // nothing to grade yet
    if (step.type === "learn") { pos++; return show(); }
    if (r.retry) { // build steps: fix your code and try again, the step stays
      if (!missed.has(step.k)) { missed.add(step.k); mistakes++; }
      setFoot("bad", `<b>Not yet</b>${r.html}`, "Try again");
      phase = "retry";
      return;
    }
    phase = "result";
    if (r.ok) {
      if (r.mistake && !missed.has(step.k)) { missed.add(step.k); mistakes++; }
      const praise = PRAISE[Math.floor(Math.random() * PRAISE.length)];
      setFoot("good", `<b>${r.note || praise}</b>${step.why ? `<p>${mdLine(step.why)}</p>` : ""}`, "Continue");
    } else {
      if (!missed.has(step.k)) { missed.add(step.k); }
      mistakes++;
      queue.push({ ...step, again: true }); // it comes back at the end, like Duolingo
      setFoot("bad", `<b>Correct answer:</b> <span class="answer-txt">${esc(r.answer)}</span>
        ${step.why ? `<p>${mdLine(step.why)}</p>` : ""}<p class="muted small">This one will come back at the end.</p>`, "Got it");
    }
    stage.querySelectorAll("input, textarea, button.opt, .chip, .mbtn").forEach((el) => (el.disabled = true));
  }

  go.onclick = () => {
    if (phase === "answer") grade();
    else if (phase === "retry") { phase = "answer"; foot.className = "lfoot"; msg.innerHTML = ""; go.textContent = "Check"; }
    else { pos++; show(); }
  };

  document.onkeydown = (e) => {
    if (e.key === "Escape") return quit();
    const inEditor = document.activeElement?.tagName === "TEXTAREA";
    if (e.key === "Enter" && (!inEditor || e.ctrlKey)) {
      e.preventDefault();
      if (!go.disabled) go.click();
      return;
    }
    const typing = ["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName);
    if (!typing && phase === "answer" && /^[1-9]$/.test(e.key)) {
      stage.querySelector(`[data-key="${e.key}"]`)?.click();
    }
  };

  // ----- one renderer per step type. Each draws the step and returns its "check" function. -----
  // check() returns null (no answer yet) or { ok, answer, note, mistake, retry, html }.

  const head = (s) => `
    <span class="kicker">${s.again ? "↻ Try again · " : ""}${KICKER[s.type]}</span>
    ${s.q ? `<h2 class="q">${mdLine(s.q)}</h2>` : ""}`;

  const RENDER = {
    // PC Lab inside a lesson: "find" = click the part the question describes; "build" = put the whole PC together.
    pc3d(s) {
      const build = s.task === "build";
      stage.innerHTML = `<div class="lstep">${head(s)}
        <div class="pc3d-box" id="pc3dbox"><p class="muted pc3d-load">Loading the 3D computer…</p></div>
        <p class="pc3d-msg" id="pc3dmsg" aria-live="polite">${build ? "Click a part when it can go in. Drag to turn the PC." : "The glass and the cooler are lifted so you can see inside. Drag to turn · click the part"}</p>
        <details class="pc3d-keys"><summary>Use the keyboard instead</summary><div class="pc-list-btns" id="pc3dlist"></div></details>
      </div>`;
      const box = document.getElementById("pc3dbox"), msgEl = document.getElementById("pc3dmsg");
      const game = build ? buildGame() : null;
      let mini = null, chosen = null;
      const choose = (id) => {
        if (phase !== "answer") return;
        if (!build) {
          if (chosen) mini?.glow(chosen, false);
          chosen = id; mini?.glow(id, true);
          msgEl.innerHTML = `You chose: <b>${esc(partName(id))}</b>`;
          return ready(true);
        }
        const r = game.tryPlace(id);
        if (r.ok) {
          mini?.setOut(id, false);
          msgEl.innerHTML = game.done ? "<b>The PC is built!</b> Press Check." : `<b>${game.placed.length}/${game.order.length}</b> parts in. ${esc(partName(id))} is in place.`;
          if (game.done) ready(true);
        } else {
          msgEl.textContent = r.why;
          if (game.mistakes % 3 === 0 && game.next) { // every 3 mistakes, light up a part that fits now
            const hint = game.next; mini?.glow(hint, true); setTimeout(() => mini?.glow(hint, false), 1600);
          }
        }
      };
      document.getElementById("pc3dlist").innerHTML = ["case", "board", "psu", "fans", "cpu", "ram", "ssd", "gpu", "cooling", "glass"]
        .map((id) => `<button class="chip" data-pc="${id}">${esc(partName(id))}</button>`).join("");
      stage.querySelectorAll("[data-pc]").forEach((b) => (b.onclick = () => choose(b.dataset.pc)));
      mountPcMini(box, { allOut: build, peek: !build }).then((m) => {
        if (!m) return;
        mini = m; box.querySelector(".pc3d-load")?.remove();
        if (build) game.order.forEach((id) => m.setOut(id, true));
        m.pick(choose);
      }).catch((err) => { box.innerHTML = `<p class="muted pc3d-load">The 3D view could not start (${esc(err.message)}). Use the keyboard list below.</p>`; });
      return () => {
        if (build) {
          if (!game.done) return null;
          return { ok: true, mistake: game.mistakes > 0, note: game.mistakes ? `Built! (${game.mistakes} mistake${game.mistakes > 1 ? "s" : ""} on the way)` : "Perfect build, no mistakes!" };
        }
        if (!chosen) return null;
        const ok = chosen === s.target;
        if (!ok) mini?.glow(s.target, true); // show where it really is
        return { ok, answer: partName(s.target) };
      };
    },

    learn(s) {
      stage.innerHTML = `<div class="lstep learn">
        <span class="kicker">${KICKER.learn}</span>
        <h2>${esc(s.title)}</h2>
        <div class="body">${md(s.body)}</div>
        ${s.code ? `<pre class="code">${esc(s.code)}</pre>` : ""}
        ${s.es ? `<p class="es-help"><span class="lang">ES</span>${esc(s.es)}</p>` : ""}
      </div>`;
      return () => ({ ok: true });
    },

    choice(s) {
      const order = shuffle(s.options.map((_, k) => k));
      let sel = null;
      stage.innerHTML = `<div class="lstep">${head(s)}
        <div class="opts">${order.map((k, n) => `
          <button class="opt" data-k="${k}" data-key="${n + 1}"><kbd>${n + 1}</kbd><span>${esc(s.options[k])}</span></button>`).join("")}
        </div></div>`;
      stage.querySelectorAll(".opt").forEach((b) => (b.onclick = () => {
        stage.querySelectorAll(".opt").forEach((x) => x.classList.toggle("sel", x === b));
        sel = +b.dataset.k;
        ready(true);
      }));
      return () => {
        if (sel === null) return null;
        stage.querySelector(`.opt[data-k="${s.answer}"]`).classList.add("right");
        if (sel !== s.answer) stage.querySelector(`.opt[data-k="${sel}"]`).classList.add("wrong");
        return { ok: sel === s.answer, answer: s.options[s.answer] };
      };
    },

    type(s) {
      stage.innerHTML = `<div class="lstep">${head(s)}
        <input class="answer big-in" id="ans" placeholder="${esc(s.placeholder || "type your answer…")}" autocomplete="off" spellcheck="false">
      </div>`;
      const input = document.getElementById("ans");
      input.oninput = () => ready(!!input.value.trim());
      input.focus();
      return () => {
        if (!input.value.trim()) return null;
        const res = checkTyped(input.value, s.answers);
        input.classList.add(res === "wrong" ? "wrong" : "right");
        return { ok: res !== "wrong", answer: s.answers[0], note: res === "almost" ? `Almost! It's “${s.answers[0]}”` : "" };
      };
    },

    fill(s) {
      const [before, after = ""] = s.code.split("___");
      const w = Math.max(4, ...s.answers.map((a) => a.length)) + 1;
      stage.innerHTML = `<div class="lstep">${head(s)}
        <pre class="code fill">${esc(before)}<input class="blank-in" id="ans" style="width:${w}ch" autocomplete="off" spellcheck="false">${esc(after)}</pre>
      </div>`;
      const input = document.getElementById("ans");
      input.oninput = () => ready(!!input.value.trim());
      input.focus();
      return () => {
        if (!input.value.trim()) return null;
        const ok = checkFill(input.value, s.answers);
        input.classList.add(ok ? "right" : "wrong");
        return { ok, answer: s.answers[0] };
      };
    },

    order(s) {
      const bank = shuffle(s.items);
      const picked = [];
      stage.innerHTML = `<div class="lstep">${head(s)}
        <div class="order-line" id="line"><span class="muted small">Tap the pieces below in order…</span></div>
        <div class="order-bank" id="bank"></div>
      </div>`;
      const line = document.getElementById("line");
      const bankEl = document.getElementById("bank");
      const draw = () => {
        line.innerHTML = picked.length
          ? picked.map((x, k) => `<button class="chip on" data-k="${k}"><span class="n">${k + 1}</span>${esc(x)}</button>`).join("")
          : `<span class="muted small">Tap the pieces below in order…</span>`;
        bankEl.innerHTML = bank.map((x, k) => `<button class="chip ${picked.includes(x) ? "used" : ""}" data-b="${k}" data-key="${k + 1}" ${picked.includes(x) ? "disabled" : ""}>${esc(x)}</button>`).join("");
        line.querySelectorAll("[data-k]").forEach((b) => (b.onclick = () => { picked.splice(+b.dataset.k, 1); draw(); }));
        bankEl.querySelectorAll("[data-b]").forEach((b) => (b.onclick = () => { picked.push(bank[+b.dataset.b]); draw(); }));
        ready(picked.length === s.items.length);
      };
      draw();
      return () => {
        if (picked.length !== s.items.length) return null;
        const ok = checkOrder(picked, s.items);
        line.classList.add(ok ? "right" : "wrong");
        return { ok, answer: s.items.join("  →  ") };
      };
    },

    match(s) {
      const left = shuffle(s.pairs.map((x) => x[0]));
      const right = shuffle(s.pairs.map((x) => x[1]));
      const pairOf = new Map(s.pairs);
      let selL = null;
      let selR = null;
      let matched = 0;
      let hadWrong = false;
      stage.innerHTML = `<div class="lstep">${head(s)}
        <div class="match">
          <div class="mcol">${left.map((x, k) => `<button class="mbtn" data-side="L" data-v="${esc(x)}" data-key="${k + 1}"><kbd>${k + 1}</kbd>${esc(x)}</button>`).join("")}</div>
          <div class="mcol">${right.map((x) => `<button class="mbtn" data-side="R" data-v="${esc(x)}">${esc(x)}</button>`).join("")}</div>
        </div></div>`;
      const btns = [...stage.querySelectorAll(".mbtn")];
      const tryPair = () => {
        if (!selL || !selR) return;
        const a = selL; const b = selR;
        selL = selR = null;
        if (pairOf.get(a.dataset.v) === b.dataset.v) {
          [a, b].forEach((x) => { x.classList.remove("sel"); x.classList.add("matched"); x.disabled = true; });
          matched++;
          if (matched === s.pairs.length) { ready(true); go.click(); }
        } else {
          hadWrong = true;
          [a, b].forEach((x) => { x.classList.remove("sel"); x.classList.add("shake"); });
          setTimeout(() => [a, b].forEach((x) => x.classList.remove("shake")), 450);
        }
      };
      btns.forEach((b) => (b.onclick = () => {
        const side = b.dataset.side;
        btns.filter((x) => x.dataset.side === side).forEach((x) => x.classList.toggle("sel", x === b));
        if (side === "L") selL = b; else selR = b;
        tryPair();
      }));
      return () => (matched === s.pairs.length
        ? { ok: true, mistake: hadWrong, note: hadWrong ? "All matched! (with a slip — practice makes perfect)" : "" }
        : null);
    },

    build(s) {
      const js = s.mode === "js";
      stage.innerHTML = `<div class="lstep build">${head(s)}
        <div class="build-grid">
          <div class="editor">
            <div class="pane-bar"><span>${js ? "script.js" : "index.html"}</span>
              <span><button class="link" id="reset" type="button">reset</button>
              <button class="link" id="sol" type="button" hidden>show solution</button></span></div>
            <textarea id="code" spellcheck="false" autocomplete="off"></textarea>
          </div>
          <div class="preview">
            <div class="pane-bar"><span>${js ? "tests" : "preview"}</span><span class="dot-live">live</span></div>
            ${js ? `<ul class="tests" id="tests"></ul>` : `<iframe id="frame" sandbox="allow-scripts" title="Preview"></iframe>`}
          </div>
        </div>
        <p class="muted small">Tip: <kbd>Tab</kbd> adds spaces · <kbd>Ctrl</kbd>+<kbd>Enter</kbd> checks your code</p>
      </div>`;
      const code = document.getElementById("code");
      code.value = s.starter;
      const sol = document.getElementById("sol");
      const drawTests = (results) => {
        document.getElementById("tests").innerHTML = s.tests.map((t, k) => {
          const r = results?.[k];
          const st = !r ? "" : r.ok ? "ok" : "bad";
          return `<li class="${st}"><code>${esc(t.call)}</code><span>→ expected <code>${esc(JSON.stringify(t.expect))}</code></span>
            ${r && !r.ok ? `<span class="got">${r.error ? `error: ${esc(r.error)}` : `got <code>${esc(JSON.stringify(r.got) ?? "undefined")}</code>`}</span>
              <span class="hint">${esc(testHint(r))}</span>` : ""}</li>`;
        }).join("");
      };
      let timer = 0;
      const refresh = () => {
        if (js) return;
        clearTimeout(timer);
        timer = setTimeout(() => {
          const frame = document.getElementById("frame");
          if (!frame) return; // you already left this step
          frame.srcdoc =
            `<!doctype html><meta charset="utf-8"><style>body{font-family:system-ui,sans-serif;padding:14px;color:#111}</style>${code.value}`;
        }, 200);
      };
      code.oninput = () => { ready(code.value.trim() !== s.starter.trim()); refresh(); };
      code.onkeydown = (e) => {
        if (e.key === "Tab") {
          e.preventDefault();
          const a = code.selectionStart;
          code.setRangeText("  ", a, code.selectionEnd, "end");
          code.oninput();
        }
      };
      document.getElementById("reset").onclick = () => { code.value = s.starter; code.oninput(); code.focus(); };
      sol.onclick = () => {
        code.value = s.solution;
        if (!missed.has(step.k)) { missed.add(step.k); mistakes++; }
        code.oninput();
        toast("Read the solution carefully, then press Check");
      };
      if (js) drawTests(); else refresh();
      code.focus();
      code.setSelectionRange(code.value.length, code.value.length);
      ready(false);
      return () => {
        if (js) {
          const results = runJsTests(code.value, s.tests);
          drawTests(results);
          const fails = results.filter((r) => !r.ok).length;
          if (!fails) return { ok: true };
          sol.hidden = false;
          return { retry: true, html: `<p>${fails} of ${results.length} tests failed. Look at the red ones and fix your code.</p>` };
        }
        const fails = runChecks(code.value, s.checks);
        if (!fails.length) return { ok: true };
        sol.hidden = false;
        return { retry: true, html: `<ul class="fails">${fails.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>` };
      };
    },
  };

  // ----- the end of the lesson -----
  async function done() {
    document.onkeydown = null;
    if (opts.preview) return previewEnd();
    const prog = loadProgress();
    const first = !prog.done[lesson.id];
    const xp = finishLesson(prog, lesson.id, mistakes);
    saveProgress(prog);
    const added = await addTerms(path, lesson);
    refreshBrainFile();
    const secs = Math.round((Date.now() - started) / 1000);
    const acc = questions ? Math.round(((questions - missed.size) / questions) * 100) : 100;
    const today = xpToday(prog);
    const next = nextLesson(path, prog);
    h.updateSidebar();
    foot.remove();
    document.body.classList.remove("focus");

    app.innerHTML = `
      <section class="results" style="--c:${path.color}">
        <div class="burst" aria-hidden="true">${Array.from({ length: 14 }, (_, k) => `<i style="--a:${k * 25.7}deg;--d:${k % 3}"></i>`).join("")}</div>
        <span class="node big done ${acc === 100 ? "perfect" : ""}">${acc === 100 ? "★" : "✓"}</span>
        <p class="eyebrow">${first ? "Lesson complete" : "Practice complete"}</p>
        <h1>${acc === 100 ? "Perfect lesson!" : acc >= 70 ? "Well done!" : "Done — practice makes perfect."}</h1>
        <p class="muted">${esc(lesson.title)} · ${esc(path.title)}</p>
        <div class="res-stats">
          <div class="stat good"><b>+${xp}</b><span>XP${acc === 100 && first ? " (perfect bonus!)" : ""}</span></div>
          <div class="stat"><b>${acc}%</b><span>Right the first time</span></div>
          <div class="stat"><b>${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}</b><span>Time</span></div>
          <div class="stat ${today >= prog.goal ? "good" : ""}"><b>${today}/${prog.goal}</b><span>Daily goal${today >= prog.goal ? " ✓" : ""}</span></div>
        </div>
        ${added.length ? `<div class="card new-words">
          <h3>New in your notebook</h3>
          <div class="tags">${added.map((t) => `<a class="tag link" href="#/term/${t.id}">${esc(t.term)}</a>`).join("")}</div>
          <p class="muted small">They are flashcards now — they'll come back in Review right before you forget them.</p>
        </div>` : ""}
        <div class="card reflect">
          <h3>Use it</h3>
          <p class="muted small">Where would you use what you just learned — in a program, at school or in a job? One or two sentences. (It goes to your portfolio.)</p>
          <textarea id="reflect" rows="2" placeholder="I could use this when…">${esc(prog.reflections?.[lesson.id]?.text || "")}</textarea>
          <div class="row"><button class="btn small-btn" id="saveReflect">Save</button><span class="muted small" id="reflectMsg"></span></div>
        </div>
        <div class="row center">
          ${next ? `<a class="btn primary big" href="#/lesson/${next.id}" id="nextBtn">Next lesson <kbd>Enter</kbd></a>` : ""}
          <a class="btn ${next ? "" : "primary big"}" href="#/path/${path.id}">Back to the path</a>
          ${added.length ? `<a class="btn" href="#/review">Review new cards</a>` : ""}
        </div>
      </section>`;
    document.onkeydown = (e) => { if (e.key === "Enter" && document.activeElement?.id !== "reflect") document.getElementById("nextBtn")?.click(); };
    document.getElementById("saveReflect").onclick = () => {
      const text = document.getElementById("reflect").value.trim();
      if (text.split(/\s+/).filter(Boolean).length < 5) { document.getElementById("reflectMsg").textContent = "Write a full sentence."; return; }
      const q = loadProgress();
      q.reflections = { ...(q.reflections || {}), [lesson.id]: { text, at: Date.now(), title: lesson.title, path: path.title } };
      saveProgress(q);
      document.getElementById("reflectMsg").textContent = "Saved to your portfolio.";
    };
  }

  // End of a PREVIEW: nothing was saved. Now you decide.
  function previewEnd() {
    foot.remove();
    document.body.classList.remove("focus");
    const acc = questions ? Math.round(((questions - missed.size) / questions) * 100) : 100;
    app.innerHTML = `
      <section class="results" style="--c:${path.color}">
        <span class="node big current">?</span>
        <p class="eyebrow">Preview finished · nothing was saved</p>
        <h1>Do you want this lesson?</h1>
        <p class="muted">${esc(lesson.title)} · you got ${acc}% right the first time</p>
        <div class="row center">
          <button class="btn primary big" id="ap">✓ Approve</button>
          <button class="btn ghost danger" id="rj">✕ Reject</button>
          <a class="btn" href="#/learn">Decide later</a>
        </div>
      </section>`;
    document.getElementById("ap").onclick = async () => {
      try { await approve(opts.preview); toast("Approved — it's in your path now ✓"); location.hash = `#/path/${path.id}`; h.updateSidebar(); }
      catch (err) { toast(err.message, "err"); }
    };
    document.getElementById("rj").onclick = async () => {
      const reason = prompt("Why don't you want it? (optional — it helps Claude make better lessons)", "");
      if (reason === null) return;
      await reject(opts.preview, reason.trim());
      toast("Rejected. Claude will read your reason.");
      location.hash = "#/learn";
      h.updateSidebar();
    };
  }

  show();
}

// ---------- the inbox: new material from Claude, waiting for your OK ----------

async function renderInbox(app, h) {
  const box = app.querySelector("#inbox");
  if (!box) return;
  let items;
  try { items = await listInbox(); } catch { return; }
  if (!items.length) { box.innerHTML = ""; return; }
  items.sort((x, y) => (x.pack?.kind === "proposals") - (y.pack?.kind === "proposals")); // lessons first, ideas last

  const lessonCard = ({ file, pack, problems }) => {
    const l = pack?.lesson;
    const path = PATHS.find((x) => x.id === pack?.pathId);
    const qs = l ? l.steps.filter(isQuestion).length : 0;
    return `<div class="inbox-item ${problems.length ? "broken" : ""}" style="--c:${path?.color || "var(--accent)"}">
      <div class="inbox-text">
        <span class="eyebrow">${pack?.kind === "path" ? "New path" : pack?.kind === "term" ? "Tech Dictionary" : `${esc(path?.title || pack?.pathId || "?")} · ${esc(pack?.unit?.title || "")}`}</span>
        <b>${esc(packTitle(pack))}</b>
        ${l ? `<span class="muted small">${esc(l.es)} · ${l.minutes} min · ${qs} questions · ${(l.terms || []).length} new words ${ctp(l)}</span>` : ""}
        ${pack?.kind === "path" ? `<span class="muted small">${esc(pack.path.goal)}</span>` : ""}
        ${pack?.kind === "term" ? `<span class="muted small">${esc(pack.term.cat)} · level ${pack.term.level} — ${esc(pack.term.short)}</span>` : ""}
        ${pack?.why ? `<p class="why small">${mdLine(pack.why)}</p>` : ""}
        ${problems.length ? `<p class="small bad-txt">Problems: ${esc(problems.join("; "))}</p>` : ""}
      </div>
      <div class="inbox-actions">
        ${l && !problems.length ? `<a class="btn" href="#/preview/${encodeURIComponent(file)}">▶ Try it</a>` : ""}
        ${!problems.length ? `<button class="btn primary" data-approve="${esc(file)}">✓ Approve</button>` : ""}
        <button class="btn ghost danger" data-reject="${esc(file)}">✕ ${problems.length ? "Remove" : "Reject"}</button>
      </div>
    </div>`;
  };

  const proposalCard = ({ file, pack }) => `
    <div class="inbox-item ideas">
      <div class="inbox-text" style="flex:1">
        <span class="eyebrow">Ideas for what's next${pack.date ? ` · ${esc(pack.date)}` : ""}</span>
        <ul class="ideas-list">${pack.items.map((i) => `
          <li class="${i.answer ? `answered ${i.answer}` : ""}">
            <div><b>${esc(i.title)}</b>${i.type ? ` <span class="tag">${esc(i.type)}</span>` : ""}
              ${i.why ? `<p class="muted small">${mdLine(i.why)}</p>` : ""}</div>
            ${i.answer ? `<span class="small mono">${i.answer === "yes" ? "Accepted" : "Declined"}</span>` : `
            <span class="yn"><button class="btn small-btn" data-yes="${esc(i.id)}" data-file="${esc(file)}">Yes</button>
              <button class="btn small-btn ghost" data-no="${esc(i.id)}" data-file="${esc(file)}">No</button></span>`}
          </li>`).join("")}</ul>
      </div>
    </div>`;

  const n = items.length;
  box.innerHTML = `
    <section class="inbox">
      <h2 class="section-title">New from Claude <span class="muted small">${n} waiting for your OK</span></h2>
      <p class="muted small">Claude prepares new material every day. Try it, then approve it to add it to your path — or reject it and say why.</p>
      ${items.map((x) => (x.pack?.kind === "proposals" && !x.problems.length ? proposalCard(x) : lessonCard(x))).join("")}
    </section>`;

  const again = () => { renderInbox(app, h); h.updateSidebar(); };
  box.querySelectorAll("[data-approve]").forEach((b) => (b.onclick = async () => {
    try { await approve(b.dataset.approve); toast("Approved — it's in your path now ✓"); viewLearn(app, h); h.updateSidebar(); }
    catch (err) { toast(err.message, "err"); }
  }));
  box.querySelectorAll("[data-reject]").forEach((b) => (b.onclick = async () => {
    const reason = prompt("Why don't you want it? (optional — it helps Claude make better lessons)", "");
    if (reason === null) return;
    await reject(b.dataset.reject, reason.trim());
    toast("Rejected. Claude will read your reason.");
    again();
  }));
  const answer = (b, ans) => async () => {
    const note = ans === "no" ? (prompt("Any comment? (optional)", "") || "") : "";
    await answerProposal(b.dataset.file, b.dataset.yes || b.dataset.no, ans, note.trim());
    toast(ans === "yes" ? "Accepted. Claude will work on it." : "Declined.");
    again();
  };
  box.querySelectorAll("[data-yes]").forEach((b) => (b.onclick = answer(b, "yes")));
  box.querySelectorAll("[data-no]").forEach((b) => (b.onclick = answer(b, "no")));
}

// Put the lesson's key words in the Notebook (skips words you already have).
async function addTerms(path, lesson) {
  const all = await getAllTerms();
  const have = new Set(all.map((t) => t.term.toLowerCase()));
  const added = [];
  for (const w of lesson.terms || []) {
    if (have.has(w.term.toLowerCase())) continue;
    const now = Date.now();
    const t = {
      id: uid(), createdAt: now, updatedAt: now, card: newCard(),
      term: w.term, subject: lesson.subject || "Other", pos: "",
      definition: w.definition || "", translation: w.translation || "", definitionEs: "",
      example: w.example || "",
      related: (lesson.terms || []).filter((x) => x !== w).map((x) => x.term),
      questions: [], sentences: [],
      notes: `From the lesson “${lesson.title}” (${path.title}).`,
    };
    await saveTerm(t);
    added.push(t);
  }
  return added;
}


// ---------- #/portfolio — the projects you finished ----------
export function viewPortfolio(app) {
  const p = loadProgress();
  const items = PATHS.filter((x) => p.projects?.[x.id]).map((x) => ({ path: x, ...p.projects[x.id] }));
  const asText = (it) => [
    `## ${it.path.title} — final project`, it.title, "",
    `- Date: ${new Date(it.at).toLocaleDateString("en-CA")}`, it.link ? `- Link: ${it.link}` : "",
    `- What I built: ${it.built}`, it.problem ? `- Hardest error I solved: ${it.problem}` : "",
    it.next ? `- Next time I would: ${it.next}` : "", `- Skills: ${(it.path.skills || []).join("; ")}`, "",
  ].filter((l) => l !== "").join("\n");

  const refl = Object.values(p.reflections || {}).sort((a, b) => b.at - a.at);
  const reflHtml = refl.length ? `
    <h2 class="section-title">How you would use what you learned <span class="muted small">${refl.length} notes</span></h2>
    <ul class="refl-list">${refl.map((r) => `<li><span class="eyebrow">${esc(r.path)} · ${esc(r.title)}</span><p>${esc(r.text)}</p></li>`).join("")}</ul>` : "";

  app.innerHTML = `
    <p class="eyebrow">Portfolio</p>
    <h1>What you can show</h1>
    <p class="muted">Every path ends with a real project. When you finish one, it appears here with what you learned — ready to show a client or a teacher.</p>
    ${items.length ? `
      <div class="row"><button class="btn" id="copyAll">${icon("layers", 16)} Copy all as text</button></div>
      <div class="portfolio">${items.map((it, k) => `
        <article class="card pf" style="--c:${it.path.color}">
          <span class="eyebrow" style="--c:${it.path.color};color:var(--ct)">${esc(it.path.title)} · ${new Date(it.at).toLocaleDateString()}</span>
          <h2>${esc(it.title)}</h2>
          ${it.link ? `<p class="small mono">${esc(it.link)}</p>` : ""}
          <h3>What I built</h3><p>${esc(it.built)}</p>
          ${it.problem ? `<h3>Hardest error I solved</h3><p>${esc(it.problem)}</p>` : ""}
          ${it.next ? `<h3>Next time I would</h3><p>${esc(it.next)}</p>` : ""}
          <h3>Skills shown</h3><div class="tags">${(it.path.skills || []).map((s) => `<span class="tag">${esc(s)}</span>`).join("")}</div>
          <div class="row"><button class="btn small-btn" data-copy="${k}">Copy as text</button></div>
        </article>`).join("")}</div>` : `
      <section class="card empty">
        <h2>No projects yet</h2>
        <p class="muted">Open a path, finish its lessons and build its final project. Then press "I finished the project".</p>
        <div class="row"><a class="btn primary" href="#/learn">Go to Learn</a></div>
      </section>`}
    ${reflHtml}`;

  const copy = async (text) => {
    try { await navigator.clipboard.writeText(text); toast("Copied. Paste it in a document or a message."); }
    catch { toast("Could not copy.", "err"); }
  };
  document.getElementById("copyAll")?.addEventListener("click", () => copy(items.map(asText).join("\n")));
  app.querySelectorAll("[data-copy]").forEach((b) => (b.onclick = () => copy(asText(items[+b.dataset.copy]))));
}
