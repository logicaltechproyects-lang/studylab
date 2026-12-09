// lab-view.js — Python Lab (inside Learn): write real Python, run it and check it with tests.
//   #/lab        → the challenges, by level (complete → fix → write a function → mini project)
//   #/lab/ID     → editor, Run, Check, hint, error help, solution

import { CHALLENGES, LAB_LEVELS, ERROR_HELP, loadLab, saveLab } from "./lab.js";
import { runPython, warmUp } from "./python-runner.js";
import { loadProgress, saveProgress } from "./learn.js";
import { findTerm } from "./dictionary/index.js";
import { esc, toast } from "./ui.js";
import { icon } from "./icons.js";

const levelColor = ["#3dfcb4", "#fbbf24", "#38bdf8", "#c084fc"];

export function viewLab(app) {
  warmUp(); // start loading Python in the background
  const lab = loadLab();
  const solved = CHALLENGES.filter((c) => lab[c.id]?.solved).length;
  app.innerHTML = `
    <section class="math-hero">
      <div>
        <p class="eyebrow">Python Lab</p>
        <h1>Write real Python.</h1>
        <p class="muted lead">Real Python runs inside StudyLab, without internet. Each challenge is checked by tests: first complete code, then fix bugs, then write functions from scratch, then mini projects.</p>
      </div>
      <div class="card math-side">
        <h2>${solved} / ${CHALLENGES.length} solved</h2>
        <span class="bar"><span style="width:${Math.round((solved / CHALLENGES.length) * 100)}%;background:var(--accent)"></span></span>
        <p class="muted small">Each new challenge solved = 5 XP. Stuck? Use the hint, then read the Python terms in the Dictionary.</p>
      </div>
    </section>
    ${LAB_LEVELS.map((name, lv) => `
      <h2 class="section-title"><span><span class="dot-lg" style="--c:${levelColor[lv]};background:var(--cf)"></span>${lv + 1}. ${name}</span>
        <span class="muted small">${CHALLENGES.filter((c) => c.level === lv && lab[c.id]?.solved).length}/${CHALLENGES.filter((c) => c.level === lv).length}</span></h2>
      <div class="mgrid">${CHALLENGES.filter((c) => c.level === lv).map((c) => `
        <a class="mtopic ${lab[c.id]?.solved ? "solved" : ""}" href="#/lab/${c.id}" style="--c:${levelColor[lv]}">
          <span class="mtopic-top"><span class="lvl ${lab[c.id]?.solved ? "lvl-3" : ""}">${lab[c.id]?.solved ? "Solved" : "To do"}</span></span>
          <b>${esc(c.title)}</b>
          <span class="muted small">${esc(c.task)}</span>
        </a>`).join("")}</div>`).join("")}`;
}

export function viewLabChallenge(app, h, id) {
  const c = CHALLENGES.find((x) => x.id === id);
  if (!c) { location.hash = "#/lab"; return; }
  warmUp();
  const lab = loadLab();
  const k = CHALLENGES.indexOf(c);
  const next = CHALLENGES[k + 1];
  const saved = lab[c.id]?.code;
  let fails = 0;

  app.innerHTML = `
    <a class="back" href="#/lab">${icon("chevron-right", 14, "flip")} Python Lab</a>
    <article class="labpage" style="--c:${levelColor[c.level]}">
      <p class="eyebrow">${LAB_LEVELS[c.level]} · ${k + 1} of ${CHALLENGES.length}</p>
      <h1>${esc(c.title)}</h1>
      <p class="lead">${esc(c.task)}</p>
      <div class="tags">${c.terms.map((t) => findTerm(t)).filter(Boolean).map((t) => `<a class="tag link" href="#/dict/${t.id}">${esc(t.term)}</a>`).join("")}</div>
      <div class="build-grid lab-grid">
        <div class="editor">
          <div class="pane-bar"><span>main.py</span><span>
            <button class="link" id="reset" type="button">reset</button>
            <button class="link" id="sol" type="button" hidden>show solution</button></span></div>
          <textarea id="code" spellcheck="false" autocomplete="off"></textarea>
        </div>
        <div class="preview">
          <div class="pane-bar"><span>output and tests</span><span class="muted" id="pyState">starting Python…</span></div>
          <pre class="lab-out" id="out">Press Run to see what your program prints.</pre>
          <ul class="tests" id="tests">${c.tests.map((t) => `<li><code>${esc(t.call || "screen output")}</code><span>→ expected <code>${esc(t.out ?? t.expect)}</code></span></li>`).join("")}</ul>
        </div>
      </div>
      <div class="row">
        <button class="btn" id="run">${icon("play", 15)} Run <kbd>Ctrl+Enter</kbd></button>
        <button class="btn primary" id="check">${icon("check", 15)} Check</button>
        <button class="btn ghost" id="hintBtn">${icon("circle-help", 15)} Hint</button>
        <span class="spacer"></span>
        ${next ? `<a class="btn ghost" href="#/lab/${next.id}">Next: ${esc(next.title)} →</a>` : ""}
      </div>
      <p class="hint-box" id="hint" hidden>${esc(c.hint)}</p>
      <div id="verdict"></div>
    </article>`;

  const code = document.getElementById("code");
  code.value = saved || c.starter;
  const out = document.getElementById("out");
  const state = document.getElementById("pyState");
  const save = () => { const l = loadLab(); l[c.id] = { ...(l[c.id] || {}), code: code.value }; saveLab(l); };
  code.oninput = save;
  code.onkeydown = (e) => {
    if (e.key === "Tab") { e.preventDefault(); code.setRangeText("    ", code.selectionStart, code.selectionEnd, "end"); save(); }
    if (e.key === "Enter" && e.ctrlKey) { e.preventDefault(); document.getElementById("run").click(); }
  };
  document.getElementById("reset").onclick = () => { code.value = c.starter; save(); };
  document.getElementById("hintBtn").onclick = () => { document.getElementById("hint").hidden = false; };
  document.getElementById("sol").onclick = () => { code.value = c.solution; save(); toast("Read it line by line, then press Check."); };

  const errorBox = (err) => {
    if (!err) return "";
    let help = ERROR_HELP[err.type] || "";
    if (/\binput\s*\(/.test(code.value) && /I\/O error|EOF|stdin/i.test(err.msg || "")) {
      help = "The Lab cannot ask you questions while it runs, so input() does not work here. Put the value in a variable instead, for example: name = \"Ana\".";
    }
    return `<div class="feedback bad"><p><b>${esc(err.type)}${err.line ? ` on line ${err.line}` : ""}:</b> ${esc(err.msg)}</p>${help ? `<p class="small">${esc(help)}</p>` : ""}</div>`;
  };

  async function execute(checking) {
    state.textContent = "running…";
    out.textContent = "";
    const r = await runPython(code.value, c.tests);
    if (!code.isConnected) return; // you left this challenge while it was running: show nothing
    state.textContent = "ready";
    out.textContent = r.out || (r.error ? "" : "(nothing printed)");
    const verdict = document.getElementById("verdict");
    if (!checking) { verdict.innerHTML = errorBox(r.error); return; }
    const items = document.querySelectorAll("#tests li");
    r.results.forEach((res, i) => {
      items[i].className = res.ok ? "ok" : "bad";
      items[i].querySelector(".got")?.remove();
      if (!res.ok) items[i].insertAdjacentHTML("beforeend", `<span class="got">got <code>${esc(res.got)}</code></span>`);
    });
    const allOk = r.results.length && r.results.every((x) => x.ok) && !r.error;
    if (allOk) {
      const l = loadLab();
      const first = !l[c.id]?.solved;
      l[c.id] = { ...(l[c.id] || {}), solved: l[c.id]?.solved || Date.now(), code: code.value };
      saveLab(l);
      if (first) {
        const p = loadProgress();
        const day = new Date().toLocaleDateString("en-CA");
        p.xp[day] = (p.xp[day] || 0) + 5;
        saveProgress(p);
        h.updateSidebar();
      }
      verdict.innerHTML = `<div class="feedback good"><p><b>All tests passed.</b> ${first ? "+5 XP." : ""} ${next ? `<a href="#/lab/${next.id}">Next challenge →</a>` : "You finished the Lab!"}</p></div>`;
    } else {
      fails++;
      if (fails >= 2) document.getElementById("sol").hidden = false;
      verdict.innerHTML = errorBox(r.error) || `<div class="feedback bad"><p><b>Not yet.</b> Look at the red tests: what did your code give, and what was expected?</p></div>`;
    }
  }
  document.getElementById("run").onclick = () => execute(false);
  document.getElementById("check").onclick = () => execute(true);

  // Tell when Python is ready (the first load takes a few seconds).
  runPython("", [], 30000).then(() => { if (state.textContent.startsWith("starting")) state.textContent = "ready"; });
}
