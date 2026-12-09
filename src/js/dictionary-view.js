// dictionary-view.js — the screens of the Dictionary section:
//   #/dictionary         → Tech Dictionary: term of the day, search, categories
//   #/dict/ID            → one term: what it is, analogy, example, how to use it, don't confuse,
//                          read it in context, explain it in your own words, "Learn it"
//   #/mywords            → My words: your personal English dictionary (A–Z), with Look up and AI help

import { TERMS, CATEGORIES, CAT_INFO, STAGES, loadDict, saveDict, stage, findTerm, relatedEntry, termOfTheDay, dictStats } from "./dictionary/index.js";
import { getAllTerms, saveTerm } from "./db.js";
import { newCard, isDue } from "./srs.js";
import { aiFill, aiOn } from "./ai.js";
import { POS, isEnglish } from "./english.js";
import { esc, uid, toast, speak, guard } from "./ui.js";
import { icon } from "./icons.js";
import { SUBJECT_COLORS } from "./brain.js";
import { PY_PRACTICE } from "./dictionary/python-practice.js";

const showEs = () => localStorage.getItem("studylab.es") === "1";
const catColor = { Concept: "#38bdf8", Tool: "#a3e635", Python: "#facc15", Work: "#f472b6" };
const dots = (level) => `<span class="lvl-dots" title="Level ${level} of 3">${[1, 2, 3].map((k) => `<i class="${k <= level ? "on" : ""}"></i>`).join("")}</span>`;
const stageTag = (s) => `<span class="stage-tag st-${s}">${STAGES[s]}</span>`;

// The card used in lists and on Today.
export function termCard(t, d, big = false) {
  const s = stage(t.id, d);
  return `<a class="tcard ${big ? "big" : ""}" href="#/dict/${t.id}" style="--c:${catColor[t.cat]}">
    <span class="tcard-top"><span class="tag cat">${esc(t.cat)}</span>${dots(t.level)}${stageTag(s)}</span>
    <b class="tcard-term">${esc(t.term)}</b>
    <span class="tcard-short">${esc(t.short)}</span>
  </a>`;
}

// ---------- #/dictionary ----------
export function viewDictionary(app, h) {
  const d = loadDict();
  const st = dictStats(d);
  const today = termOfTheDay(d);
  let cat = sessionStorage.getItem("studylab.dictCat") || "";
  let only = "";

  app.innerHTML = `
    <section class="dict-hero">
      <div>
        <p class="eyebrow">Tech Dictionary</p>
        <h1>Understand the words of technology.</h1>
        <p class="muted lead">${st.total} terms, from basic to advanced. For each one: what it is, how it's used, and how to explain it in your own words.</p>
        <div class="dict-stats">
          <span><b>${st.learned}</b> learned</span>
          <span><b>${st.counts[2] + st.counts[3]}</b> explained in your words</span>
          <span><b>${st.understood}</b> fully understood</span>
          <span class="bar"><span style="width:${Math.round((st.learned / st.total) * 100)}%"></span></span>
        </div>
      </div>
      <div class="totd">
        <span class="eyebrow">${icon("sparkles", 14)} Term of the day</span>
        ${termCard(today, d, true)}
      </div>
    </section>

    <div class="toolbar dict-tools">
      <input id="dq" type="search" placeholder="Search a term: localhost, GitHub, print()…" autocomplete="off">
      <select id="donly"><option value="">All stages</option>${STAGES.map((s, k) => `<option value="${k}">${s}</option>`).join("")}</select>
    </div>
    <div class="cat-chips">
      <button class="tag ${!cat ? "active" : ""}" data-cat="">All</button>
      ${CATEGORIES.map((c) => `<button class="tag ${cat === c ? "active" : ""}" data-cat="${c}" title="${esc(CAT_INFO[c])}"><span class="dot" style="--c:${catColor[c]};background:var(--cf)"></span>${c}</button>`).join("")}
    </div>
    <p class="muted small" id="dcount"></p>
    <div class="tgrid" id="tgrid"></div>`;

  const draw = () => {
    const q = document.getElementById("dq").value.trim().toLowerCase();
    const list = TERMS
      .filter((t) => (!cat || t.cat === cat) && (only === "" || stage(t.id, d) === +only))
      .filter((t) => !q || [t.term, t.short, t.what, t.es].some((x) => String(x || "").toLowerCase().includes(q)))
      .sort((a, b) => a.level - b.level || a.term.localeCompare(b.term));
    document.getElementById("dcount").textContent = `${list.length} of ${TERMS.length} terms${cat ? ` · ${CAT_INFO[cat]}` : ""}`;
    document.getElementById("tgrid").innerHTML = list.map((t) => termCard(t, d)).join("") ||
      `<p class="muted">No term matches. The daily material adds new terms — you can also suggest one in the Learn inbox.</p>`;
  };
  document.getElementById("dq").oninput = draw;
  document.getElementById("donly").onchange = (e) => { only = e.target.value; draw(); };
  app.querySelectorAll("[data-cat]").forEach((b) => (b.onclick = () => {
    cat = b.dataset.cat;
    sessionStorage.setItem("studylab.dictCat", cat);
    app.querySelectorAll("[data-cat]").forEach((x) => x.classList.toggle("active", x === b));
    draw();
  }));
  draw();
  void h;
}

// ---------- #/dict/ID ----------
export async function viewTermEntry(app, h, id) {
  const t = findTerm(id);
  if (!t) { location.hash = "#/dictionary"; return; }
  const d = loadDict();
  const mine = d[t.id] || {};
  const s = stage(t.id, d);
  const list = [...TERMS].sort((a, b) => a.level - b.level || a.term.localeCompare(b.term));
  const k = list.indexOf(t);
  const prev = list[k - 1];
  const next = list[k + 1];
  const isCode = t.cat === "Python" || t.output !== undefined || t.use.includes("\n");

  const rel = t.related.map((r) => {
    const e = relatedEntry(r);
    return e && e.id !== t.id ? `<a class="tag link" href="#/dict/${e.id}">${esc(e.term)}</a>` : `<span class="tag ghost" title="Not in the dictionary yet">${esc(r)}</span>`;
  }).join("");

  app.innerHTML = `
    <a class="back" href="#/dictionary">${icon("chevron-right", 14, "flip")} Tech Dictionary</a>
    <article class="entry" style="--c:${catColor[t.cat]}">
      <header class="entry-head">
        <div class="tags"><span class="tag cat">${esc(t.cat)}</span><span class="tag" style="--c:${SUBJECT_COLORS[t.subject] || "#94a3b8"}"><span class="dot"></span>${esc(t.subject)}</span>${dots(t.level)}</div>
        <h1>${esc(t.term)} <button class="icon" id="say" title="Listen to the pronunciation">${icon("volume-2", 20)}</button></h1>
        <p class="lead">${esc(t.short)}</p>
        ${showEs() && t.es ? `<p class="es-help"><span class="lang">ES</span>${esc(t.es)}</p>` : ""}
        <ol class="stages">${STAGES.map((name, i) => `<li class="${i <= s ? "on" : ""}">${name}</li>`).join("")}</ol>
      </header>

      <section class="frayer">
        <div class="fz what"><h3>What it is</h3><p>${esc(t.what)}</p></div>
        <div class="fz like"><h3>Think of it like</h3><p>${esc(t.analogy)}</p></div>
        <div class="fz ex"><h3>Real example</h3><p>${esc(t.example)}</p></div>
        <div class="fz not"><h3>Don't confuse with</h3><p>${esc(t.notThis)}</p></div>
      </section>

      <section class="use">
        <h3>How to use it</h3>
        ${isCode || t.output !== undefined ? `<pre class="code">${esc(t.use)}</pre>` : `<p>${esc(t.use)}</p>`}
        ${t.output !== undefined ? `<p class="muted small">Output</p><pre class="code out">${esc(t.output)}</pre>` : ""}
      </section>

      ${rel ? `<section><h3>Related terms</h3><div class="tags">${rel}</div></section>` : ""}

      <section class="ctx card-in">
        <h3>Read it in context</h3>
        <blockquote>${esc(t.context.text)}</blockquote>
        <p><b>${esc(t.context.q)}</b></p>
        <div class="opts small-opts">${t.context.options.map((o, i) => `<button class="opt" data-i="${i}"><span>${esc(o)}</span></button>`).join("")}</div>
        <p id="ctxFb" class="small"></p>
      </section>

      ${PY_PRACTICE[t.id] ? `
      <section class="card-in pypractice">
        <h3>What does it print?</h3>
        <p class="muted small">Read the code and write exactly what Python shows. Reading code is how you learn what each instruction does.</p>
        ${PY_PRACTICE[t.id].map((ex, i) => `
          <div class="pyex" data-i="${i}">
            <pre class="code">${esc(ex.code)}</pre>
            <textarea rows="${ex.output.split("\n").length}" class="mono" placeholder="output…" spellcheck="false"></textarea>
            <div class="row"><button class="btn small-btn" data-check="${i}">Check</button><span class="small" data-fb="${i}"></span></div>
          </div>`).join("")}
      </section>` : ""}

      <section class="explain card-in">
        <h3>Explain it in your own words</h3>
        <p class="muted small">Imagine a friend who knows nothing about computers. Write 2–3 sentences. If you can explain it simply, you understand it (Feynman technique).</p>
        <textarea id="mine" rows="4" placeholder="${esc(t.term)} is…">${esc(mine.explained || "")}</textarea>
        <div class="row"><button class="btn" id="saveMine">Check my explanation</button><span class="muted small" id="mineMsg"></span></div>
        <div class="rubric" id="rubric" hidden>
          <p><b>Compare with this model explanation:</b></p>
          <blockquote>${esc(t.short)} ${esc(t.analogy)}</blockquote>
          <p class="muted small">Tick what YOUR explanation has. You need at least 3 of 4 — if something is missing, add it and check again.</p>
          <label class="ob-opt"><input type="checkbox" class="rb"> It says what ${esc(t.term)} is</label>
          <label class="ob-opt"><input type="checkbox" class="rb"> It says what it's for or when it's used</label>
          <label class="ob-opt"><input type="checkbox" class="rb"> It has an example</label>
          <label class="ob-opt"><input type="checkbox" class="rb"> It says how it's different from something similar</label>
          <div class="row"><button class="btn primary" id="confirmMine">Save my explanation</button></div>
        </div>
      </section>

      <div class="entry-actions">
        ${s >= 1 ? `<span class="ok-txt">${icon("check", 16)} In your flashcards</span>` : `<button class="btn primary big" id="learn">${icon("plus", 16)} Learn it — add to my flashcards</button>`}
        <span class="spacer"></span>
        ${prev ? `<a class="btn ghost" href="#/dict/${prev.id}">← ${esc(prev.term)}</a>` : ""}
        ${next ? `<a class="btn" href="#/dict/${next.id}">${esc(next.term)} →</a>` : ""}
      </div>
    </article>`;

  document.getElementById("say").onclick = () => speak(t.term);
  const update = (patch) => { const dd = loadDict(); dd[t.id] = { ...(dd[t.id] || {}), ...patch }; saveDict(dd); };

  // Learn it → becomes a flashcard (and a node in the Brain).
  document.getElementById("learn")?.addEventListener("click", async (e) => {
    e.currentTarget.disabled = true; // a double click must not make two cards
    const all = await getAllTerms();
    if (!all.some((x) => x.term.toLowerCase() === t.term.toLowerCase())) {
      const now = Date.now();
      await saveTerm({
        id: uid(), createdAt: now, updatedAt: now, card: newCard(),
        term: t.term, subject: t.subject, pos: "",
        definition: `${t.short} ${t.what}`, translation: t.es || "", definitionEs: "",
        example: t.context.text, related: t.related, questions: [{ q: t.context.q, a: t.context.options[t.context.answer] }],
        sentences: [], notes: `From the Tech Dictionary (${t.cat}).`,
      });
    }
    update({ learned: Date.now() });
    toast(`"${t.term}" is in your flashcards now.`);
    h.updateSidebar();
    viewTermEntry(app, h, id);
  });

  // Read it in context.
  app.querySelectorAll(".ctx .opt").forEach((b) => (b.onclick = () => {
    const i = +b.dataset.i;
    const right = i === t.context.answer;
    app.querySelectorAll(".ctx .opt").forEach((x) => { x.disabled = true; x.classList.toggle("right", +x.dataset.i === t.context.answer); });
    if (!right) b.classList.add("wrong");
    document.getElementById("ctxFb").innerHTML = right
      ? `<span class="ok-txt">${icon("check", 14)} Correct — you recognized it in a real text.</span>`
      : `<span class="bad-txt">Not quite. Read "What it is" again and try the next term — this one stays marked.</span>`;
    if (right) update({ checked: true, learned: (loadDict()[t.id] || {}).learned || Date.now() });
    else update({ ctxWrong: ((loadDict()[t.id] || {}).ctxWrong || 0) + 1 });
  }));

  // Explain it in your own words.
  // Explain it → compare with a model → self-check with a 4-point rubric (Feynman technique).
  document.getElementById("saveMine").onclick = () => {
    const text = document.getElementById("mine").value.trim();
    const words = text.split(/\s+/).filter(Boolean).length;
    if (words < 8) { document.getElementById("mineMsg").textContent = "Write at least one or two full sentences (8+ words)."; return; }
    document.getElementById("mineMsg").textContent = "";
    document.getElementById("rubric").hidden = false;
  };
  document.getElementById("confirmMine").onclick = () => {
    const ticks = app.querySelectorAll(".rb:checked").length;
    if (ticks < 3) { toast("Add what's missing to your explanation, then check again.", "err"); return; }
    update({ explained: document.getElementById("mine").value.trim(), learned: (loadDict()[t.id] || {}).learned || Date.now() });
    toast("Saved. Read it again tomorrow — can you still explain it?");
    viewTermEntry(app, h, id);
  };

  // What does it print?
  app.querySelectorAll("[data-check]").forEach((b) => (b.onclick = () => {
    const i = +b.dataset.check;
    const box = app.querySelector(`.pyex[data-i="${i}"] textarea`);
    const clean = (s) => String(s).replace(/\r/g, "").split("\n").map((l) => l.trimEnd()).join("\n").trim();
    const want = PY_PRACTICE[t.id][i].output;
    const ok = clean(box.value) === clean(want);
    box.classList.toggle("right", ok);
    box.classList.toggle("wrong", !ok);
    app.querySelector(`[data-fb="${i}"]`).innerHTML = ok
      ? `<span class="ok-txt">${icon("check", 14)} Exactly right.</span>`
      : `<span class="bad-txt">Python prints:</span><pre class="code out">${esc(want)}</pre>`;
    if (ok) update({ pyRight: ((loadDict()[t.id] || {}).pyRight || 0) + 1 });
  }));
}

// ---------- #/mywords — your personal English dictionary ----------
export async function viewMyWords(app, h) {
  const words = (await getAllTerms()).filter(isEnglish).sort((a, b) => a.term.localeCompare(b.term, "en", { sensitivity: "base" }));
  const letters = [...new Set(words.map((w) => w.term[0].toUpperCase()))];

  app.innerHTML = `
    <p class="eyebrow">My words</p>
    <h1>Your English dictionary</h1>
    <p class="muted">Every English word you look up goes here, in A–Z order. Look it up online, fix it in your own words, and it becomes a flashcard.</p>

    <form class="card form quick" id="mw" autocomplete="off">
      <div class="grid3">
        <label>Word or expression *<input name="term" required placeholder="e.g. reliable, set up, throughput"></label>
        <label>Type of word<select name="pos"><option value="">—</option>${POS.map((p) => `<option>${p}</option>`).join("")}</select></label>
      </div>
      <div class="row tight-row">
        <button class="btn" type="button" id="lookup">${icon("search", 16)} Look up</button>
        <button class="btn ai" type="button" id="aiBtn" ${aiOn() ? "" : "disabled"} title="${aiOn() ? "Let the AI complete the fields" : "Turn on AI in Settings"}">AI fill</button>
        <span class="muted small" id="lkMsg">Look up uses a free online English dictionary.</span>
      </div>
      <label>Meaning (English)<textarea name="definition" rows="2"></textarea></label>
      <div class="grid2">
        <label>Spanish<input name="translation" placeholder="your translation"></label>
        <label>Pronunciation<input name="phonetic" placeholder="/rɪˈlaɪəbl/"></label>
      </div>
      <label>A sentence that uses it<input name="example"></label>
      <label>My notes<input name="notes" placeholder="Where did you see it? A trick to remember it?"></label>
      <div class="row"><button class="btn primary" type="submit">Save word <span class="muted small">Ctrl+Enter</span></button></div>
    </form>

    <div class="toolbar"><input id="wq" type="search" placeholder="Search your words…"></div>
    <div class="az">${letters.map((L) => `<a href="#L-${L}" data-l="${L}">${L}</a>`).join("") || ""}</div>
    <div id="wlist" class="wlist"></div>`;

  const form = document.getElementById("mw");
  const f = (n) => form.elements[n];
  const msg = document.getElementById("lkMsg");

  const draw = () => {
    const q = document.getElementById("wq").value.trim().toLowerCase();
    const list = words.filter((w) => !q || [w.term, w.definition, w.translation, w.notes].some((x) => String(x || "").toLowerCase().includes(q)));
    const groups = {};
    for (const w of list) (groups[w.term[0].toUpperCase()] ||= []).push(w);
    document.getElementById("wlist").innerHTML = Object.keys(groups).sort().map((L) => `
      <section class="wgroup" id="L-${L}"><h2 class="wletter">${L}</h2>
        ${groups[L].map((w) => `<a class="wrow" href="#/term/${w.id}">
          <b>${esc(w.term)}</b>${w.pos ? `<span class="tag pos">${esc(w.pos)}</span>` : ""}
          <span class="wdef">${esc(w.definition || "")}</span>${findTerm(w.term) ? `<span class="tag link" title="Also explained in the Tech Dictionary">Tech</span>` : ""}
          <span class="muted small">${esc(w.translation || "")}</span>
          ${isDue(w.card) ? `<span class="tag due">review</span>` : ""}</a>`).join("")}
      </section>`).join("") || `<p class="muted">No words yet. When you find an English word you don't know, write it above and press Look up.</p>`;
  };
  document.getElementById("wq").oninput = draw;
  app.querySelectorAll(".az a").forEach((a) => (a.onclick = (e) => { e.preventDefault(); document.getElementById(`L-${a.dataset.l}`)?.scrollIntoView({ behavior: "smooth" }); }));
  draw();

  // Look up: free English dictionary (dictionaryapi.dev). Only fills EMPTY fields.
  document.getElementById("lookup").onclick = async () => {
    const word = f("term").value.trim();
    if (!word) { f("term").focus(); return; }
    msg.textContent = "Looking up…";
    try {
      const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`);
      if (res.status === 404) { msg.textContent = "Not found in the dictionary — check the spelling, or write the meaning yourself."; return; }
      if (!res.ok) throw new Error(`error ${res.status}`);
      const data = await res.json();
      const e = data[0] || {};
      const m = (e.meanings || [])[0] || {};
      const def = (m.definitions || [])[0] || {};
      const example = (e.meanings || []).flatMap((x) => x.definitions || []).find((x) => x.example)?.example || "";
      const put = (n, v) => { if (v && !f(n).value.trim()) f(n).value = v; };
      put("definition", def.definition);
      put("example", example);
      put("phonetic", e.phonetic || (e.phonetics || []).find((p) => p.text)?.text);
      const pos = POS.find((p) => p === m.partOfSpeech);
      if (pos && !f("pos").value) f("pos").value = pos;
      msg.textContent = "Done — read it, and change anything into your own words.";
    } catch {
      msg.textContent = "Can't reach the online dictionary (no internet?). Write it yourself or use AI fill.";
    }
  };

  document.getElementById("aiBtn").onclick = async () => {
    const word = f("term").value.trim();
    if (!word) return;
    msg.textContent = "AI is thinking…";
    try {
      const r = await aiFill(word, "English");
      const put = (n, v) => { if (v && !f(n).value.trim()) f(n).value = v; };
      put("definition", r.definition); put("translation", r.translation); put("example", r.example);
      if (!f("pos").value && POS.includes(r.pos)) f("pos").value = r.pos;
      msg.textContent = "Done — check it.";
    } catch (err) { msg.textContent = ""; toast(err.message, "err"); }
  };

  form.onsubmit = guard(async (e) => {
    e.preventDefault();
    const name = f("term").value.trim();
    if (!name) return;
    const all = await getAllTerms();
    const dup = all.find((x) => x.term.toLowerCase() === name.toLowerCase());
    if (dup) { toast(`"${dup.term}" is already in your dictionary.`, "err"); return; }
    const now = Date.now();
    const notes = [f("phonetic").value.trim() && `Pronunciation: ${f("phonetic").value.trim()}`, f("notes").value.trim()].filter(Boolean).join("\n");
    await saveTerm({
      id: uid(), createdAt: now, updatedAt: now, card: newCard(),
      term: name, subject: "English", pos: f("pos").value,
      definition: f("definition").value.trim(), translation: f("translation").value.trim(), definitionEs: "",
      example: f("example").value.trim(), related: [], questions: [], sentences: [], notes,
    });
    toast(`"${name}" saved in your dictionary.`);
    h.updateSidebar();
    viewMyWords(app, h);
  });
  document.onkeydown = (e) => { if (e.key === "Enter" && e.ctrlKey) form.requestSubmit(); };
}
