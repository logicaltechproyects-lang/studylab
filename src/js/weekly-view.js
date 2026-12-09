// weekly-view.js — #/weekly: the Weekly check. A cumulative test WITHOUT hints that mixes
// math, Tech Dictionary terms read in context, and Python "what does it print?".
// It measures what you can do on your own, not the points you collected (round-3 critique).

import { TOPICS, rng, checkMath, showAnswer, diagnose } from "./math.js";
import { TERMS, loadDict, stage } from "./dictionary/index.js";
import { PY_PRACTICE } from "./dictionary/python-practice.js";
import { esc } from "./ui.js";
import { icon } from "./icons.js";

const KEY = "studylab.weekly";
export const weekKey = (d = new Date()) => {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y = t.getUTCFullYear();
  const wk = Math.ceil(((t - Date.UTC(y, 0, 1)) / 86400000 + 1) / 7);
  return `${y}-W${String(wk).padStart(2, "0")}`;
};
export function loadWeekly() { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch { return {}; } }
export const weeklyDone = () => !!loadWeekly()[weekKey()];

function buildQuestions() {
  const r = rng(Date.now());
  const pick = (list, n) => { const a = [...list]; const out = []; while (a.length && out.length < n) out.push(a.splice(Math.floor(r() * a.length), 1)[0]); return out; };
  const d = loadDict();
  const learned = TERMS.filter((t) => stage(t.id, d) >= 1);
  const termPool = learned.length >= 4 ? learned : TERMS.filter((t) => t.level === 1);
  const pyPool = Object.entries(PY_PRACTICE).flatMap(([id, list]) => list.map((ex) => ({ id, ...ex })));
  const qs = [
    ...pick(TOPICS.filter((t) => t.level <= 2), 4).map((t) => ({ area: "Math", kind: "math", topic: t, p: t.gen(r) })),
    ...pick(termPool, 4).map((t) => ({ area: "Terms", kind: "ctx", term: t })),
    ...pick(pyPool, 4).map((ex) => ({ area: "Python", kind: "py", ex })),
  ];
  return pick(qs, qs.length); // mixed order (interleaving)
}

export function viewWeekly(app, h) {
  const history = loadWeekly();
  const done = history[weekKey()];
  const past = Object.entries(history).sort().reverse().slice(0, 6);

  app.innerHTML = `
    <section class="math-hero">
      <div>
        <p class="eyebrow">Weekly check · ${weekKey()}</p>
        <h1>What can you do on your own?</h1>
        <p class="muted lead">12 mixed questions — math, tech terms in context and Python — with no hints. It shows real progress, not points. Mistakes are explained at the end.</p>
        <a class="btn primary big" href="#" id="start">${done ? "Take it again" : "Start the weekly check"}</a>
      </div>
      <div class="card math-side">
        <h2>Your history</h2>
        ${past.length ? `<ul class="wk-history">${past.map(([w, x]) => `<li><span class="mono">${w}</span><b>${x.score}/${x.total}</b>
          <span class="muted small">${Object.entries(x.areas).map(([a, v]) => `${a} ${v.right}/${v.total}`).join(" · ")}</span></li>`).join("")}</ul>`
          : `<p class="muted small">No checks yet. Take one every week and compare.</p>`}
      </div>
    </section>`;
  document.getElementById("start").onclick = (e) => { e.preventDefault(); run(app, h); };
}

function run(app, h) {
  const qs = buildQuestions();
  const answers = [];
  let k = 0;
  document.body.classList.add("focus");

  const show = () => {
    if (k >= qs.length) return end();
    const q = qs[k];
    let body = "";
    if (q.kind === "math") body = `<span class="kicker">Math · ${esc(q.topic.title)}</span><h2 class="q mq-big">${esc(q.p.q)}</h2>
      <input class="answer big-in" id="ans" autocomplete="off" spellcheck="false" placeholder="your answer">`;
    if (q.kind === "ctx") body = `<span class="kicker">Tech term in context</span><blockquote class="wk-quote">${esc(q.term.context.text)}</blockquote>
      <h2 class="q">${esc(q.term.context.q)}</h2>
      <div class="opts">${q.term.context.options.map((o, i) => `<button class="opt" data-i="${i}"><kbd>${i + 1}</kbd><span>${esc(o)}</span></button>`).join("")}</div>`;
    if (q.kind === "py") body = `<span class="kicker">Python · what does it print?</span><pre class="code">${esc(q.ex.code)}</pre>
      <textarea id="ans" class="mono" rows="${q.ex.output.split("\n").length}" spellcheck="false" placeholder="output…"></textarea>`;
    app.innerHTML = `
      <div class="player">
        <div class="player-top"><a class="icon quit" href="#/weekly">${icon("x", 18)}</a>
          <div class="progress lesson-bar"><span style="width:${(k / qs.length) * 100}%"></span></div><span class="mono small muted">${k + 1}/${qs.length}</span></div>
        <div class="stage in"><div class="lstep">${body}</div></div>
      </div>
      <footer class="lfoot" id="foot"><div class="lfoot-in"><div class="lfoot-msg muted small">No hints in the weekly check. Answer, then continue.</div>
        <button class="btn primary big" id="go">Next</button></div></footer>`;
    let choice = null;
    app.querySelectorAll(".opt").forEach((b) => (b.onclick = () => {
      choice = +b.dataset.i;
      app.querySelectorAll(".opt").forEach((x) => x.classList.toggle("sel", x === b));
    }));
    document.getElementById("ans")?.focus();
    // Next starts disabled for a moment, so the second click of a double click
    // cannot also answer the new question.
    const goBtn = document.getElementById("go");
    goBtn.disabled = true;
    setTimeout(() => { goBtn.disabled = false; }, 350);
    const next = () => {
      if (goBtn.disabled) return;
      goBtn.disabled = true;
      const input = document.getElementById("ans")?.value ?? "";
      const clean = (s) => String(s).replace(/\r/g, "").split("\n").map((l) => l.trimEnd()).join("\n").trim();
      let ok = false;
      if (q.kind === "math") ok = checkMath(q.p, input);
      if (q.kind === "ctx") ok = choice === q.term.context.answer;
      if (q.kind === "py") ok = clean(input) === clean(q.ex.output);
      answers.push({ q, ok, input: q.kind === "ctx" ? (choice === null ? "" : q.term.context.options[choice]) : input });
      k++;
      show();
    };
    document.getElementById("go").onclick = next;
    document.onkeydown = (e) => {
      if (e.key === "Enter" && !(e.target.tagName === "TEXTAREA" && !e.ctrlKey)) { e.preventDefault(); next(); }
      if (/^[1-4]$/.test(e.key) && e.target.tagName !== "TEXTAREA" && e.target.tagName !== "INPUT") app.querySelector(`.opt[data-i="${+e.key - 1}"]`)?.click();
    };
  };

  const end = () => {
    document.onkeydown = null;
    document.body.classList.remove("focus");
    const areas = {};
    for (const a of answers) { const x = (areas[a.q.area] ||= { right: 0, total: 0 }); x.total++; if (a.ok) x.right++; }
    const score = answers.filter((a) => a.ok).length;
    const hist = loadWeekly();
    hist[weekKey()] = { score, total: answers.length, areas, at: Date.now() };
    localStorage.setItem(KEY, JSON.stringify(hist));
    h.updateSidebar();
    const wrong = answers.filter((a) => !a.ok);
    app.innerHTML = `
      <section class="results">
        <span class="node big done ${score === answers.length ? "perfect" : ""}">${score === answers.length ? "★" : "✓"}</span>
        <p class="eyebrow">Weekly check · ${weekKey()}</p>
        <h1>${score} of ${answers.length}</h1>
        <div class="res-stats three">${Object.entries(areas).map(([a, v]) => `<div class="stat ${v.right === v.total ? "good" : ""}"><b>${v.right}/${v.total}</b><span>${a}</span></div>`).join("")}</div>
        ${wrong.length ? `<div class="card wk-review"><h3>Learn from your mistakes</h3>${wrong.map((a) => {
          if (a.q.kind === "math") { const why = diagnose(a.q.p, a.input); return `<div class="wk-item"><b>${esc(a.q.p.q)}</b><p>Answer: <code>${esc(showAnswer(a.q.p))}</code>${a.input ? ` — you wrote <code>${esc(a.input)}</code>` : ""}</p>${why ? `<p class="mis small">${esc(why)}</p>` : ""}<ol class="msteps small-steps">${a.q.p.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol><a class="small" href="#/math/${a.q.topic.id}">Practice ${esc(a.q.topic.title)} →</a></div>`; }
          if (a.q.kind === "ctx") return `<div class="wk-item"><b>${esc(a.q.term.context.q)}</b><p>Answer: ${esc(a.q.term.context.options[a.q.term.context.answer])}</p><a class="small" href="#/dict/${a.q.term.id}">Study "${esc(a.q.term.term)}" again →</a></div>`;
          return `<div class="wk-item"><pre class="code">${esc(a.q.ex.code)}</pre><p>Python prints:</p><pre class="code out">${esc(a.q.ex.output)}</pre><a class="small" href="#/dict/${a.q.ex.id}">Read the term →</a></div>`;
        }).join("")}</div>` : `<p class="muted">Perfect week. Next week, try to keep it.</p>`}
        <div class="row center"><a class="btn primary" href="#/home">Back to Today</a><a class="btn" href="#/weekly">See history</a></div>
      </section>`;
  };
  show();
}
