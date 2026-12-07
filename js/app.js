// app.js — the main program: screens (views), navigation and buttons.
// Navigation uses the part of the URL after "#", e.g. #/notebook or #/term/abc123.

import { getAllTerms, getTerm, saveTerm, deleteTerm, replaceAll } from "./db.js";
import { newCard, review, isDue, previewInterval } from "./srs.js";
import { aiFill, loadSettings, saveSettings } from "./ai.js";

export const SUBJECTS = [
  "Programming", "Hardware & Software", "Tools", "Networks", "AI",
  "Math", "English", "Economy", "Other",
];

const app = document.getElementById("app");

// ---------- helpers ----------

// ALWAYS escape text before putting it in HTML. Otherwise a term like "<script>"
// would run as code. This is a basic security rule (XSS).
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
}

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

function speak(text, lang = "en-US") {
  if (!("speechSynthesis" in window) || !text) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;
  u.rate = 0.9;
  speechSynthesis.speak(u);
}

function toast(msg, kind = "ok") {
  const t = document.createElement("div");
  t.className = `toast ${kind}`;
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}

const SPEAKER = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/></svg>';

const findByName = (terms, name) =>
  terms.find((t) => t.term.toLowerCase() === name.trim().toLowerCase());

// ---------- review log (how many cards you reviewed each day) ----------

const LOG_KEY = "studylab.reviewLog"; // { "2026-12-06": 14, ... }
const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD

function readLog() {
  try { return JSON.parse(localStorage.getItem(LOG_KEY) || "{}"); } catch { return {}; }
}

function logReview() {
  const log = readLog();
  log[today()] = (log[today()] || 0) + 1;
  localStorage.setItem(LOG_KEY, JSON.stringify(log));
}

const reviewedToday = () => readLog()[today()] || 0;

// ---------- router ----------

const routes = {
  home: viewHome,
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
  document.querySelectorAll("nav a").forEach((a) =>
    a.classList.toggle("active", a.getAttribute("href") === `#/${name}`));
  document.onkeydown = null; // each view sets its own shortcuts
  await view(...params);
  window.scrollTo(0, 0);
}

window.addEventListener("hashchange", router);

// ---------- HOME ----------

async function viewHome() {
  const terms = await getAllTerms();
  const due = terms.filter((t) => isDue(t.card));
  const recent = [...terms].sort((a, b) => b.createdAt - a.createdAt).slice(0, 6);

  const tiles = SUBJECTS.map((s) => {
    const list = terms.filter((t) => t.subject === s);
    if (!list.length) return "";
    const d = list.filter((t) => isDue(t.card)).length;
    const learned = list.filter((t) => t.card.interval >= 6).length;
    const pct = Math.round((learned / list.length) * 100);
    return `
      <a class="tile" href="#/notebook/${encodeURIComponent(s)}">
        <span class="tile-name">${esc(s)}</span>
        <span class="muted">${list.length} terms · ${d} due</span>
        <span class="bar"><span style="width:${pct}%"></span></span>
        <span class="muted small">${pct}% learned</span>
      </a>`;
  }).join("");

  app.innerHTML = `
    <section class="hero">
      <p class="muted small">${new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</p>
      <h1>Today</h1>
      <div class="stats">
        <div class="stat"><b>${terms.length}</b><span>Terms</span></div>
        <div class="stat ${due.length ? "hot" : ""}"><b>${due.length}</b><span>Due for review</span></div>
        <div class="stat"><b>${reviewedToday()}</b><span>Reviewed today</span></div>
      </div>
      <div class="row">
        <a class="btn primary" href="#/review">Review ${due.length} cards</a>
        <a class="btn" href="#/add">+ New term</a>
      </div>
    </section>

    ${terms.length === 0 ? `
      <section class="card empty">
        <h2>Start here</h2>
        <p>Learned a new word in class today? Click <b>+ New term</b>, write it, and the app turns it into a flashcard.</p>
        <p class="muted">Tip: press <kbd>N</kbd> anywhere to add a term.</p>
      </section>` : `
      <h2 class="section-title">Subjects</h2>
      <div class="tiles">${tiles}</div>
      <h2 class="section-title">Recently added</h2>
      <ul class="term-list">${recent.map(termRow).join("")}</ul>`}
  `;
}

function termRow(t) {
  const dueTag = isDue(t.card) ? `<span class="tag due">due</span>` : "";
  return `
    <li><a href="#/term/${t.id}">
      <span class="term-name">${esc(t.term)}</span>
      <span class="muted">${esc(t.translation)}</span>
      <span class="tags"><span class="tag">${esc(t.subject)}</span>${dueTag}</span>
    </a></li>`;
}

// ---------- NOTEBOOK (list + search) ----------

async function viewNotebook(subject = "") {
  const terms = (await getAllTerms()).sort((a, b) => a.term.localeCompare(b.term));

  app.innerHTML = `
    <div class="toolbar">
      <input id="q" type="search" placeholder="Search terms, definitions, Spanish…" autofocus>
      <select id="subj">
        <option value="">All subjects</option>
        ${SUBJECTS.map((s) => `<option ${s === subject ? "selected" : ""}>${esc(s)}</option>`).join("")}
      </select>
      <a class="btn" href="#/add">+ New</a>
    </div>
    <p class="muted" id="count"></p>
    <ul class="term-list" id="list"></ul>
  `;

  const q = document.getElementById("q");
  const subj = document.getElementById("subj");
  const render = () => {
    const text = q.value.trim().toLowerCase();
    const list = terms.filter((t) =>
      (!subj.value || t.subject === subj.value) &&
      (!text || [t.term, t.translation, t.definition, t.definitionEs, t.example]
        .some((f) => (f || "").toLowerCase().includes(text))));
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
        <span class="tag">${esc(t.subject)}</span>
        <span class="muted small">next review: ${isDue(t.card) ? "now" : next.toLocaleDateString()}</span>
      </div>
      <h1>${esc(t.term)} <button class="icon" id="say" title="Listen">${SPEAKER}</button></h1>
      ${t.translation ? `<p class="es"><span class="lang">ES</span> ${esc(t.translation)} <button class="icon" id="sayEs" title="Escuchar">${SPEAKER}</button></p>` : ""}
      ${t.definition ? `<h3>Definition</h3><p>${esc(t.definition)}</p>` : ""}
      ${t.definitionEs ? `<h3>Definición</h3><p class="es">${esc(t.definitionEs)}</p>` : ""}
      ${t.example ? `<h3>Example</h3><p class="example">“${esc(t.example)}” <button class="icon" id="sayEx">${SPEAKER}</button></p>` : ""}
      ${t.notes ? `<h3>My notes</h3><p class="notes">${esc(t.notes)}</p>` : ""}
      ${related ? `<h3>Related</h3><div class="tags">${related}</div>` : ""}
      ${backlinks.length ? `<h3>Linked from</h3><div class="tags">${backlinks.map((o) =>
        `<a class="tag link" href="#/term/${o.id}">${esc(o.term)}</a>`).join("")}</div>` : ""}
      ${(t.questions || []).length ? `<h3>Quiz yourself</h3>${t.questions.map((x) => `
        <details class="quiz"><summary>${esc(x.q)}</summary><p>${esc(x.a)}</p></details>`).join("")}` : ""}
      <div class="row">
        <a class="btn" href="#/edit/${t.id}">Edit</a>
        <button class="btn danger" id="del">Delete</button>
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
    location.hash = "#/notebook";
  };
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
  const ai = loadSettings().provider !== "none";

  app.innerHTML = `
    <form class="card form" id="form" autocomplete="off">
      <h2>${editing ? "Edit term" : "New term"}</h2>
      <div class="grid2">
        <label>Term *<input name="term" required value="${esc(v.term)}" placeholder="e.g. API, RAM, inflation"></label>
        <label>Subject
          <select name="subject">${SUBJECTS.map((s) =>
            `<option ${s === v.subject ? "selected" : ""}>${esc(s)}</option>`).join("")}</select>
        </label>
      </div>
      <button type="button" class="btn ai" id="aiBtn" ${ai ? "" : "disabled"}
        title="${ai ? "Let the AI suggest the fields" : "Turn on AI in Settings"}">AI fill</button>
      ${ai ? "" : `<span class="muted small"> AI is off — <a href="#/settings">turn it on in Settings</a></span>`}
      <span id="aiStatus" class="muted small"></span>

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
        <button class="btn primary" type="submit">Save <span class="muted small">(Ctrl+Enter)</span></button>
        <a class="btn" href="${editing ? `#/term/${v.id}` : "#/home"}">Cancel</a>
      </div>
    </form>
  `;

  const form = document.getElementById("form");
  const f = (name) => form.elements[name];

  document.getElementById("aiBtn").onclick = async () => {
    const term = f("term").value.trim();
    if (!term) { f("term").focus(); return; }
    const status = document.getElementById("aiStatus");
    const btn = document.getElementById("aiBtn");
    btn.disabled = true;
    status.textContent = " thinking…";
    try {
      const r = await aiFill(term, f("subject").value);
      // Only fill empty fields, so the AI never deletes what you wrote.
      const put = (name, val) => { if (!f(name).value.trim() && val) f(name).value = val; };
      put("definition", r.definition);
      put("translation", r.translation);
      put("definitionEs", r.definitionEs);
      put("example", r.example);
      put("related", r.related.join(", "));
      put("questions", r.questions.map((x) => `${x.q} :: ${x.a}`).join("\n"));
      status.textContent = " done — check it and fix anything wrong!";
    } catch (e) {
      status.textContent = "";
      toast(e.message, "err");
    } finally {
      btn.disabled = false;
    }
  };

  form.onsubmit = async (e) => {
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
      ...(t || { id: uid(), createdAt: now, card: newCard() }),
      term: name,
      subject: f("subject").value,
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
  };

  document.onkeydown = (e) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) form.requestSubmit();
  };
  if (!v.term) f("term").focus();
}

// ---------- REVIEW (flashcards) ----------

async function viewReview(subject = "") {
  const all = await getAllTerms();
  const queue = all
    .filter((t) => isDue(t.card) && (!subject || t.subject === subject))
    .sort(() => Math.random() - 0.5); // shuffle
  let i = 0;
  let done = 0;

  const subjects = [...new Set(all.filter((t) => isDue(t.card)).map((t) => t.subject))];
  const filter = `
    <div class="row small">
      <a class="tag ${!subject ? "link" : ""}" href="#/review">All</a>
      ${subjects.map((s) => `<a class="tag ${s === subject ? "link" : ""}" href="#/review/${encodeURIComponent(s)}">${esc(s)}</a>`).join("")}
    </div>`;

  function showFront() {
    if (i >= queue.length) {
      app.innerHTML = `
        <section class="card empty">
          <h2>${done ? `Session complete: ${done} cards reviewed.` : "Nothing to review right now."}</h2>
          <p class="muted">Come back later — cards return when you're about to forget them.</p>
          <div class="row"><a class="btn primary" href="#/add">+ New term</a><a class="btn" href="#/home">Home</a></div>
        </section>`;
      document.onkeydown = null;
      return;
    }
    const t = queue[i];
    app.innerHTML = `
      ${filter}
      <p class="muted small">${i + 1} / ${queue.length}</p>
      <section class="card flash">
        <span class="tag">${esc(t.subject)}</span>
        <h1>${esc(t.term)} <button class="icon" id="say">${SPEAKER}</button></h1>
        <p class="muted">Recall the meaning, then check your answer.</p>
        <button class="btn primary" id="show">Show answer <kbd>Space</kbd></button>
      </section>`;
    document.getElementById("say").onclick = () => speak(t.term);
    document.getElementById("show").onclick = showBack;
    document.onkeydown = (e) => { if (e.code === "Space") { e.preventDefault(); showBack(); } };
  }

  function showBack() {
    const t = queue[i];
    const labels = ["Again", "Hard", "Good", "Easy"];
    app.innerHTML = `
      ${filter}
      <p class="muted small">${i + 1} / ${queue.length}</p>
      <section class="card flash">
        <span class="tag">${esc(t.subject)}</span>
        <h1>${esc(t.term)} <button class="icon" id="say">${SPEAKER}</button></h1>
        ${t.translation ? `<p class="es"><span class="lang">ES</span> ${esc(t.translation)}</p>` : ""}
        <p>${esc(t.definition) || `<span class="muted">(no definition yet — <a href="#/edit/${t.id}">add one</a>)</span>`}</p>
        ${t.example ? `<p class="example">“${esc(t.example)}”</p>` : ""}
        <div class="grade">
          ${labels.map((l, k) => `<button class="btn g${k + 1}" data-r="${k + 1}">
            ${l}<span class="small">${previewInterval(t.card, k + 1)} · <kbd>${k + 1}</kbd></span></button>`).join("")}
        </div>
      </section>`;
    document.getElementById("say").onclick = () => speak(t.term);
    app.querySelectorAll(".grade button").forEach((b) => (b.onclick = () => grade(+b.dataset.r)));
    document.onkeydown = (e) => { if (["1", "2", "3", "4"].includes(e.key)) grade(+e.key); };
  }

  async function grade(r) {
    const t = queue[i];
    t.card = review(t.card, r);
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

  app.innerHTML = `
    <form class="card form" id="sf">
      <h2>AI helper</h2>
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
        <p class="muted small">Get a key at console.anthropic.com. The key is saved only in this browser on this PC.</p>
      </fieldset>
      <div class="row">
        <button class="btn primary" type="submit">Save settings</button>
        <button class="btn" type="button" id="test">Test AI</button>
        <span id="testStatus" class="muted small"></span>
      </div>
    </form>

    <section class="card">
      <h2>Backup</h2>
      <p class="muted">You have ${count} terms. Save a backup file sometimes (for example to Google Drive or a USB).</p>
      <div class="row">
        <button class="btn" id="exp">Export backup</button>
        <label class="btn">Import backup<input type="file" id="imp" accept=".json" hidden></label>
      </div>
    </section>

    <section class="card">
      <h2>Keyboard shortcuts</h2>
      <p><kbd>N</kbd> new term · <kbd>R</kbd> review · <kbd>/</kbd> search · <kbd>Space</kbd> show answer · <kbd>1</kbd>–<kbd>4</kbd> grade · <kbd>Ctrl</kbd>+<kbd>Enter</kbd> save</p>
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

  document.getElementById("exp").onclick = async () => {
    const data = { app: "studylab", version: 1, exportedAt: new Date().toISOString(), terms: await getAllTerms() };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `studylab-backup-${today()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  document.getElementById("imp").onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (data.app !== "studylab" || !Array.isArray(data.terms)) throw new Error("This is not a StudyLab backup.");
      if (!confirm(`Replace your ${count} terms with ${data.terms.length} terms from the backup?`)) return;
      await replaceAll(data.terms.filter((t) => t && t.id && t.term && t.card));
      toast("Backup imported");
      router();
    } catch (err) {
      toast(err.message, "err");
    }
  };
}

// ---------- global shortcuts ----------

document.addEventListener("keydown", (e) => {
  const typing = ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName);
  if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "n" || e.key === "N") location.hash = "#/add";
  else if (e.key === "r" || e.key === "R") location.hash = "#/review";
  else if (e.key === "/") { e.preventDefault(); location.hash = "#/notebook"; }
});

// ---------- start ----------

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("./sw.js");
}
router();
