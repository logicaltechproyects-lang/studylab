// math-view.js — the Math screens (inside Learn):
//   #/math            → topics grouped (Algebra, Math for IT, Trigonometry & Statistics) with your level
//   #/math/ID         → one topic: concept → worked example (reveal step by step) → complete the last
//                       step → practice 10 problems with instant feedback and the full solution
//   #/math/mixed      → mixed practice: problems from the topics you already practiced (interleaving)

import { TOPICS, GROUPS, getTopic, checkMath, showAnswer, loadMath, saveMath, recordAnswer, topicLevel, MATH_LEVELS, rng, diagnose } from "./math.js";
import { loadProgress, saveProgress } from "./learn.js";
import { esc, toast } from "./ui.js";
import { icon } from "./icons.js";

const groupColor = { "Algebra": "#facc15", "Math for IT": "#38bdf8", "Trigonometry & Statistics": "#f472b6" };

// Each right answer gives 1 XP (it counts for the daily goal and the streak).
function addXp(n) {
  const p = loadProgress();
  const day = new Date().toLocaleDateString("en-CA");
  p.xp[day] = (p.xp[day] || 0) + n;
  saveProgress(p);
}

export function viewMath(app, h) {
  const m = loadMath();
  const practiced = TOPICS.filter((t) => m[t.id]);
  // Mixed practice works from the start: practiced topics, or the level-1 topics if you practiced fewer than 2.
  const card = (t) => {
    const lv = topicLevel(m[t.id]);
    const s = m[t.id];
    return `<a class="mtopic" href="#/math/${t.id}" style="--c:${groupColor[t.group]}">
      <span class="mtopic-top"><span class="lvl lvl-${lv}">${MATH_LEVELS[lv]}</span><span class="lvl-dots">${[1, 2, 3].map((k) => `<i class="${k <= t.level ? "on" : ""}"></i>`).join("")}</span></span>
      <b>${esc(t.title)}</b>
      <span class="muted small">${esc(t.why)}</span>
      <span class="muted small mono">${s ? `${s.right} right · best streak ${s.best}` : "not practiced yet"}</span>
    </a>`;
  };
  app.innerHTML = `
    <section class="math-hero">
      <div>
        <p class="eyebrow">Math</p>
        <h1>Algebra and the math of computers.</h1>
        <p class="muted lead">Each topic: the idea and why it matters in computing, a solved example step by step, one example you complete, then unlimited practice that checks your answer and shows the solution.</p>
      </div>
      <div class="card math-side">
        <h2>Mixed practice</h2>
        <p class="muted small">Mixing topics is harder but you remember more (interleaving). It uses the topics you already practiced.</p>
        <a class="btn primary" href="#/mathpractice/mixed">Start mixed practice</a>
        <p class="muted small">${practiced.length >= 2 ? `Mixes your ${practiced.length} practiced topics.` : "Starts with the basic topics of each group."}</p>
      </div>
    </section>
    ${GROUPS.map((g) => `
      <h2 class="section-title"><span><span class="dot-lg" style="--c:${groupColor[g]};background:var(--cf)"></span>${g}</span>
        <span class="muted small">${TOPICS.filter((t) => t.group === g).length} topics</span></h2>
      <div class="mgrid">${TOPICS.filter((t) => t.group === g).map(card).join("")}</div>`).join("")}`;
  void h;
}

export function viewMathTopic(app, h, id) {
  if (id === "mixed") return practice(app, h, null);
  const t = getTopic(id);
  if (!t) { location.hash = "#/math"; return; }
  const ex = t.gen(rng(Date.now()));
  const faded = t.gen(rng(Date.now() + 99));
  let shown = 0;

  app.innerHTML = `
    <a class="back" href="#/math">${icon("chevron-right", 14, "flip")} All math topics</a>
    <article class="mtopic-page" style="--c:${groupColor[t.group]}">
      <p class="eyebrow">${esc(t.group)}</p>
      <h1>${esc(t.title)}</h1>

      <section class="frayer two">
        <div class="fz what"><h3>The idea</h3><p>${esc(t.concept)}</p></div>
        <div class="fz like"><h3>Why it matters in computing</h3><p>${esc(t.why)}</p></div>
      </section>
      <div class="formula mono">${esc(t.formula)}</div>

      <section class="card-in">
        <h3>1 · Worked example</h3>
        <p class="mq">${esc(ex.q)}</p>
        <ol class="msteps" id="wsteps"></ol>
        <button class="btn" id="next">Show next step</button>
      </section>

      <section class="card-in">
        <h3>2 · Your turn: complete the last step</h3>
        <p class="mq">${esc(faded.q)}</p>
        <ol class="msteps">${faded.steps.slice(0, 2).map((s) => `<li>${esc(s)}</li>`).join("")}<li class="blank-step">?</li></ol>
        <div class="row"><input id="fadedIn" class="answer-in" placeholder="your answer" autocomplete="off" spellcheck="false">
          <button class="btn" id="fadedGo">Check</button></div>
        <p id="fadedFb" class="small"></p>
      </section>

      <section class="card-in">
        <h3>3 · Practice</h3>
        <p class="muted small">10 problems, all different. Each right answer = 1 XP.</p>
        <a class="btn primary big" href="#/mathpractice/${t.id}">Start practice</a>
      </section>
    </article>`;

  const wsteps = document.getElementById("wsteps");
  const nextBtn = document.getElementById("next");
  nextBtn.onclick = () => {
    wsteps.insertAdjacentHTML("beforeend", `<li class="in">${esc(ex.steps[shown])}</li>`);
    shown++;
    if (shown >= ex.steps.length) { nextBtn.disabled = true; nextBtn.textContent = "Done — now try one yourself"; }
  };
  nextBtn.click();

  const fIn = document.getElementById("fadedIn");
  document.getElementById("fadedGo").onclick = () => {
    const ok = checkMath(faded, fIn.value);
    fIn.classList.toggle("right", ok);
    fIn.classList.toggle("wrong", !ok);
    document.getElementById("fadedFb").innerHTML = ok
      ? `<span class="ok-txt">${icon("check", 14)} Correct. ${esc(faded.steps[2])}</span>`
      : `<span class="bad-txt">Not yet. The last step is: ${esc(faded.steps[2])}</span>`;
  };
  fIn.onkeydown = (e) => { if (e.key === "Enter") document.getElementById("fadedGo").click(); };
  void h;
}

// #/mathpractice/ID (or mixed) — 10 problems, one at a time.
export function viewMathPractice(app, h, id) { practice(app, h, id === "mixed" ? null : getTopic(id)); }

function practice(app, h, topic) {
  const m = loadMath();
  const practicedTopics = TOPICS.filter((t) => m[t.id]);
  const pool = topic ? [topic] : practicedTopics.length >= 2 ? practicedTopics : TOPICS.filter((t) => t.level === 1);
  if (!pool.length) { location.hash = "#/math"; return; }
  const r = rng(Date.now());
  const N = 10;
  let k = 0;
  let right = 0;
  let current = null;
  let answered = false;
  let xpGot = 0; // XP really earned in this practice (hints give none)
  let hinted = false; // a hint was used: the answer still counts for your level, but gives no XP

  document.body.classList.add("focus");
  app.innerHTML = `
    <div class="player" style="--c:${topic ? groupColor[topic.group] : "#a78bfa"}">
      <div class="player-top">
        <a class="icon quit" href="#/math" title="Stop (Esc)">${icon("x", 18)}</a>
        <div class="progress lesson-bar"><span id="bar"></span></div>
        <span class="mono small muted" id="count"></span>
      </div>
      <div class="stage" id="stage"></div>
    </div>
    <footer class="lfoot" id="foot"><div class="lfoot-in"><div class="lfoot-msg" id="msg"></div>
      <button class="btn primary big" id="go">Check</button></div></footer>`;
  const stage = document.getElementById("stage");
  const foot = document.getElementById("foot");
  const msg = document.getElementById("msg");
  const go = document.getElementById("go");

  function show() {
    if (k >= N) return end();
    const t = topic || pool[Math.floor(r() * pool.length)];
    current = { t, p: t.gen(r) };
    answered = false;
    foot.className = "lfoot";
    msg.innerHTML = "";
    go.textContent = "Check";
    document.getElementById("bar").style.width = `${(k / N) * 100}%`;
    document.getElementById("count").textContent = `${k + 1}/${N}`;
    stage.classList.remove("in"); void stage.offsetWidth; stage.classList.add("in");
    stage.innerHTML = `<div class="lstep">
      <span class="kicker">${esc(t.title)}</span>
      <h2 class="q mq-big">${esc(current.p.q)}</h2>
      <input class="answer big-in" id="ans" placeholder="your answer" autocomplete="off" spellcheck="false">
      <div class="row"><button class="btn ghost small-btn" id="hint" type="button">${icon("circle-help", 15)} Hint</button>
        <span class="muted small">Write fractions like 3/5 and negative numbers like -4. A hint costs the XP of this problem.</span></div>
      <p class="hint-box" id="hintBox" hidden></p>
    </div>`;
    hinted = false;
    document.getElementById("hint").onclick = () => {
      hinted = true;
      const box = document.getElementById("hintBox");
      box.hidden = false;
      box.textContent = "First step: " + current.p.steps[0];
      document.getElementById("hint").disabled = true;
      document.getElementById("ans").focus();
    };
    document.getElementById("ans").focus();
  }

  function check() {
    const input = document.getElementById("ans");
    if (!input.value.trim()) return;
    const ok = checkMath(current.p, input.value);
    answered = true;
    input.disabled = true;
    input.classList.add(ok ? "right" : "wrong");
    const mm = loadMath();
    recordAnswer(mm, current.t.id, ok);
    saveMath(mm);
    if (ok) { right++; if (!hinted) { addXp(1); xpGot++; } }
    const why = ok ? "" : diagnose(current.p, input.value);
    foot.className = `lfoot ${ok ? "good" : "bad"}`;
    msg.innerHTML = `<b>${ok ? (hinted ? "Correct (with a hint)" : "Correct") : `The answer is ${esc(showAnswer(current.p))}`}</b>
      ${why ? `<p class="mis">Common mistake: ${esc(why)}</p>` : ""}
      <ol class="msteps small-steps">${current.p.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>`;
    go.textContent = "Continue";
  }

  function end() {
    foot.remove();
    document.body.classList.remove("focus");
    h.updateSidebar();
    const pct = Math.round((right / N) * 100);
    app.innerHTML = `
      <section class="results" style="--c:${topic ? groupColor[topic.group] : "#a78bfa"}">
        <span class="node big ${pct === 100 ? "done perfect" : "done"}">${pct === 100 ? "★" : "✓"}</span>
        <p class="eyebrow">${topic ? esc(topic.title) : "Mixed practice"}</p>
        <h1>${right} of ${N} correct</h1>
        <p class="muted">${pct >= 80 ? "Great — you can move to a harder topic." : pct >= 50 ? "Good progress. Read the worked example again and practice once more." : "Study the worked example step by step, then try again."}</p>
        <div class="res-stats three">
          <div class="stat good"><b>+${xpGot}</b><span>XP</span></div>
          <div class="stat"><b>${pct}%</b><span>Accuracy</span></div>
          <div class="stat"><b>${topic ? MATH_LEVELS[topicLevel(loadMath()[topic.id])] : "—"}</b><span>Your level</span></div>
        </div>
        <div class="row center">
          <a class="btn primary big" href="#/mathpractice/${topic ? topic.id : "mixed"}" id="again">Practice again</a>
          <a class="btn" href="#/math">All topics</a>
        </div>
      </section>`;
    // The same URL would not reload the screen, so "again" restarts it directly.
    document.getElementById("again").onclick = (e) => { e.preventDefault(); practice(app, h, topic); };
  }

  go.onclick = () => { if (!answered) check(); else { k++; show(); } };
  document.onkeydown = (e) => {
    if (e.key === "Enter") { e.preventDefault(); go.click(); }
    if (e.key === "Escape") location.hash = "#/math";
  };
  show();
}
