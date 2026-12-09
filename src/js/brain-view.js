// brain-view.js — #/brain: your knowledge as a 3D graph (like Obsidian's graph, but 3D).
// Uses the 3d-force-graph library (MIT), saved in src/vendor so it works without internet.

import { PATHS } from "./paths/index.js";
import { loadProgress } from "./learn.js";
import { getAllTerms } from "./db.js";
import { buildGraph, neighborMap, buildSummary, SUBJECT_COLORS, BRAIN_PALETTES } from "./brain.js";
import { writeBrainFile } from "./content.js";
import { esc, subnavHtml } from "./ui.js";

const TYPE_LABEL = { path: "Path", unit: "Unit", lesson: "Lesson", term: "Term", subject: "Subject" };

// Load the 3D library only the first time you open the Brain.
let libPromise = null;
function loadLib() {
  if (window.ForceGraph3D) return Promise.resolve();
  libPromise ||= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "vendor/3d-force-graph.min.js";
    s.onload = resolve;
    s.onerror = () => reject(new Error("Could not load the 3D library."));
    document.head.appendChild(s);
  });
  return libPromise;
}

// Save brain.md (called when the app opens and after each lesson).
export async function refreshBrainFile() {
  const text = buildSummary({ paths: PATHS, progress: loadProgress(), terms: await getAllTerms() });
  await writeBrainFile(text);
}

export async function viewBrain(app) {
  const graph = buildGraph({ paths: PATHS, progress: loadProgress(), terms: await getAllTerms() });
  document.body.classList.add("brain-mode");

  const count = (t) => graph.nodes.filter((n) => n.type === t).length;
  // Each theme remembers its own Brain palette; Night starts with the warm "Ember" one.
  const night = document.documentElement.dataset.theme === "night";
  const palStore = night ? "studylab.brainPalette.night" : "studylab.brainPalette";
  const palDefault = night ? "ember" : "neon";
  let paletteKey = localStorage.getItem(palStore) || palDefault;
  if (!BRAIN_PALETTES[paletteKey]) paletteKey = palDefault;
  const subjects = [...new Set(graph.nodes.filter((n) => n.type === "subject").map((n) => n.name))];

  app.innerHTML = `
    <div class="brain">
      <div class="brain-canvas" id="graph"></div>
      <div class="brain-labels" id="labels" aria-hidden="true"></div>
      <div class="brain-top">
        <div>
          ${subnavHtml("brain")}
          <p class="eyebrow">Brain</p>
          <h1>What you know</h1>
          <p class="muted small mono">${count("lesson")} lessons · ${count("term")} terms · ${graph.links.length} connections</p>
        </div>
        <div class="brain-tools">
          <div class="row tight"><input id="bq" type="search" placeholder="Find a topic…" autocomplete="off">
            <select id="pal" title="Color palette">${Object.entries(BRAIN_PALETTES).map(([k, p]) => `<option value="${k}" ${k === paletteKey ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</select>
            <button class="btn small-btn" id="dim" title="Switch between 3D and a flat 2D map">2D</button></div>
          <div class="brain-filters">
            <button class="tag active" data-f="">All</button>
            ${subjects.map((s) => `<button class="tag" data-f="${esc(s)}"><span class="dot" style="background:${SUBJECT_COLORS[s] || SUBJECT_COLORS.Other}"></span>${esc(s)}</button>`).join("")}
          </div>
        </div>
      </div>
      <aside class="brain-panel" id="panel" hidden></aside>
      <div class="brain-legend small">
        <span><i class="lg lg-path"></i>Path</span><span><i class="lg lg-unit"></i>Unit</span><span><i class="lg lg-lesson"></i>Lesson</span>
        <span><i class="lg lg-term"></i>Term (brighter = better known)</span>
        <span class="muted">Drag to rotate · scroll to zoom · click a node</span>
      </div>
      ${graph.nodes.length ? "" : `
        <div class="brain-empty card">
          <h2>Your brain is still empty</h2>
          <p class="muted">Finish your first lesson or add terms to your Notebook. Every topic you learn becomes a node here, connected to the others.</p>
          <div class="row center"><a class="btn primary" href="#/learn">Go to Learn</a></div>
        </div>`}
    </div>`;

  if (!graph.nodes.length) return;

  try { await loadLib(); } catch (err) {
    document.getElementById("graph").innerHTML = `<p class="muted pad">${esc(err.message)}</p>`;
    return;
  }

  const el = document.getElementById("graph");
  const panel = document.getElementById("panel");
  const near = neighborMap(graph);
  let hover = null;
  let selected = null;
  let filter = "";
  let query = "";

  // A node is "lit" when it matches the search/filter, or is next to the hovered/selected node.
  const matches = (n) => {
    if (filter && !(n.subject === filter || n.name === filter || (n.type !== "term" && n.type !== "subject"))) return false;
    if (query && !n.name.toLowerCase().includes(query)) return false;
    return true;
  };
  const focus = () => hover || selected;
  const lit = (n) => {
    const f = focus();
    if (f) return n.id === f.id || near.get(f.id)?.has(n.id);
    return matches(n);
  };
  const alpha = (hex, a) => {
    const v = parseInt(hex.slice(1), 16);
    return `rgba(${(v >> 16) & 255},${(v >> 8) & 255},${v & 255},${a})`;
  };
  // Paint every node with the chosen palette (by subject).
  let pal = BRAIN_PALETTES[paletteKey];
  const paint = () => {
    for (const n of graph.nodes) n.color = pal.subjects[n.subject] || pal.subjects.Other;
    app.querySelectorAll("[data-f] .dot").forEach((d) => { d.style.background = pal.subjects[d.parentElement.dataset.f] || pal.subjects.Other; });
  };
  paint();
  const nodeColor = (n) => {
    if (!lit(n)) return "rgba(90,100,115,0.18)";
    if (n.type === "term") return alpha(n.color, n.due ? 0.45 : 0.55 + n.mastery * 0.45);
    return n.color;
  };
  const linkLit = (l) => {
    const f = focus();
    if (!f) return !query && !filter;
    return l.source.id === f.id || l.target.id === f.id;
  };

  const Graph = new window.ForceGraph3D(el, { controlType: "orbit" })
    .backgroundColor("rgba(0,0,0,0)")
    .showNavInfo(false)
    .width(el.clientWidth)
    .height(el.clientHeight)
    .graphData(graph)
    .nodeVal("val")
    .nodeRelSize(1.7)
    .nodeOpacity(0.95)
    .nodeResolution(16)
    .nodeColor(nodeColor)
    .nodeLabel((n) => `<div class="brain-tip"><b>${esc(n.name)}</b><span>${TYPE_LABEL[n.type]}${n.text ? " · " + esc(n.text) : ""}</span></div>`)
    .linkOpacity(0.8)
    .linkColor((l) => (linkLit(l) ? (focus() ? pal.accent : pal.link) : (pal.dim || "#263140")))
    .linkWidth((l) => (focus() && linkLit(l) ? 0.9 : linkLit(l) ? 0.35 : 0.15)) // thin tubes: visible from any angle
    .linkDirectionalParticles((l) => (focus() && linkLit(l) ? 3 : 0))
    .linkDirectionalParticleWidth(1.2)
    .linkDirectionalParticleColor(() => pal.accent)
    .cooldownTicks(160)
    .onNodeHover((n) => {
      el.style.cursor = n ? "pointer" : "grab";
      if (hover === n) return;
      hover = n || null;
      refresh();
    })
    .onNodeClick((n) => select(n))
    .onBackgroundClick(() => select(null));

  // Spread nodes a bit more than the default, so labels and links breathe.
  Graph.d3Force("charge")?.strength(-60);
  Graph.d3Force("link")?.distance((l) => (l.kind === "related" ? 28 : l.kind === "subject" ? 46 : 22));

  const refresh = () => Graph.nodeColor(Graph.nodeColor()).linkColor(Graph.linkColor())
    .linkWidth(Graph.linkWidth()).linkDirectionalParticles(Graph.linkDirectionalParticles());

  function select(n) {
    selected = n || null;
    refresh();
    if (!n) { panel.hidden = true; return; }
    const d = 140;
    const r = 1 + d / Math.hypot(n.x || 1, n.y || 1, n.z || 1);
    Graph.cameraPosition({ x: (n.x || 0) * r, y: (n.y || 0) * r, z: (n.z || 0) * r }, n, 1200);
    const nb = [...(near.get(n.id) || [])].map((id) => graph.nodes.find((x) => x.id === id)).filter(Boolean)
      .sort((a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name));
    panel.hidden = false;
    panel.innerHTML = `
      <button class="icon close" id="pclose" title="Close">✕</button>
      <span class="eyebrow" style="color:${n.color}">${TYPE_LABEL[n.type]}${n.subject ? " · " + esc(n.subject) : ""}</span>
      <h2>${esc(n.name)}</h2>
      ${n.text ? `<p class="muted">${esc(n.text)}</p>` : ""}
      ${n.type === "term" ? `<div class="mastery"><span class="bar"><span style="width:${Math.round(n.mastery * 100)}%;--c:${n.color}"></span></span>
        <span class="small mono muted">${n.due ? "due for review" : n.mastery >= 0.5 ? "solid" : n.mastery > 0 ? "learning" : "new"}</span></div>` : ""}
      ${n.ref ? `<a class="btn primary" href="${n.ref}">${n.type === "lesson" ? "Practice lesson" : n.type === "term" ? "Open term" : "Open path"}</a>` : ""}
      <h3>Connected (${nb.length})</h3>
      <ul class="nb-list">${nb.map((x) => `<li><button class="link" data-go="${esc(x.id)}"><i style="background:${x.color}"></i>${esc(x.name)}</button>
        <span class="muted small">${TYPE_LABEL[x.type]}</span></li>`).join("")}</ul>`;
    document.getElementById("pclose").onclick = () => select(null);
    panel.querySelectorAll("[data-go]").forEach((b) => (b.onclick = () => select(graph.nodes.find((x) => x.id === b.dataset.go))));
  }

  // 2D / 3D switch (the flat map is easier to read; 3D shows more at once).
  let dims = 3;
  document.getElementById("dim").onclick = (e) => {
    dims = dims === 3 ? 2 : 3;
    e.currentTarget.textContent = dims === 3 ? "2D" : "3D";
    spin = dims === 3 && spin;
    Graph.numDimensions(dims);
    setTimeout(() => Graph.zoomToFit(800, 70), 1200);
  };

  // Palette switch.
  document.getElementById("pal").onchange = (e) => {
    paletteKey = e.target.value;
    pal = BRAIN_PALETTES[paletteKey];
    localStorage.setItem(palStore, paletteKey);
    paint();
    refresh();
  };

  // Search and filters.
  const q = document.getElementById("bq");
  q.oninput = () => {
    query = q.value.trim().toLowerCase();
    refresh();
    const hit = query && graph.nodes.find((n) => n.name.toLowerCase().includes(query));
    if (hit) Graph.zoomToFit(600, 80, (n) => n.name.toLowerCase().includes(query) || n.id === hit.id);
  };
  q.onkeydown = (e) => {
    if (e.key === "Enter") { const hit = graph.nodes.find((n) => n.name.toLowerCase().includes(query)); if (hit) select(hit); }
    e.stopPropagation();
  };
  app.querySelectorAll("[data-f]").forEach((b) => (b.onclick = () => {
    filter = b.dataset.f;
    app.querySelectorAll("[data-f]").forEach((x) => x.classList.toggle("active", x === b));
    select(null);
    if (filter) Graph.zoomToFit(700, 80, (n) => n.subject === filter || n.name === filter);
    else Graph.zoomToFit(700, 60);
  }));

  // Fit the camera once the layout settles; keep the canvas the right size.
  let fitted = false;
  let spinReady = false;
  const fit = () => {
    if (fitted) return;
    fitted = true;
    Graph.zoomToFit(900, 70);
    setTimeout(() => { spinReady = true; }, 1000); // start rotating after the zoom finishes
  };
  Graph.onEngineStop(fit);
  const fitTimer = setTimeout(fit, 1800); // don't wait for the whole layout to settle

  // Labels (like Obsidian): names of paths, units, lessons and subjects; terms when they are close
  // to what you are looking at. They are HTML on top of the 3D canvas, moved every frame.
  const layer = document.getElementById("labels");
  const labels = new Map(graph.nodes.map((n) => {
    const s = document.createElement("span");
    s.className = `blabel ${n.type}`;
    s.textContent = n.name;
    layer.appendChild(s);
    return [n.id, s];
  }));
  let raf = 0;
  const drawLabels = () => {
    raf = requestAnimationFrame(drawLabels);
    const cam = Graph.camera();
    const f = focus();
    const camDist = Math.hypot(cam.position.x, cam.position.y, cam.position.z) || 1;
    const dir = cam.getWorldDirection(cam.position.clone()); // where the camera looks
    for (const n of graph.nodes) {
      const s = labels.get(n.id);
      if (n.x === undefined) { s.style.opacity = 0; continue; }
      const near = f ? (n.id === f.id || neighborMapHas(f, n)) : false;
      const show = f ? near : (n.type !== "term" || query && n.name.toLowerCase().includes(query)) && matches(n);
      const d = Math.hypot(cam.position.x - n.x, cam.position.y - n.y, cam.position.z - n.z);
      const behind = (n.x - cam.position.x) * dir.x + (n.y - cam.position.y) * dir.y + (n.z - cam.position.z) * dir.z < 0;
      if (!show || behind) { s.style.opacity = 0; continue; }
      const p = Graph.graph2ScreenCoords(n.x, n.y, n.z);
      s.style.transform = `translate(-50%, 0) translate(${p.x}px, ${p.y + 8}px)`;
      s.style.opacity = Math.max(0.25, Math.min(1, (camDist * 1.4) / d)).toFixed(2);
    }
  };
  const neighborMapHas = (f, n) => near.get(f.id)?.has(n.id);
  drawLabels();
  const ro = new ResizeObserver(() => Graph.width(el.clientWidth).height(el.clientHeight));
  ro.observe(el);

  // Slow rotation until you touch it.
  let spin = true;
  let angle = 0;
  const stopSpin = () => { spin = false; };
  el.addEventListener("pointerdown", stopSpin, { once: true });
  el.addEventListener("wheel", stopSpin, { once: true });
  const timer = setInterval(() => {
    if (!spin || !spinReady || selected || hover) return;
    const cam = Graph.cameraPosition();
    const dist = Math.hypot(cam.x, cam.z);
    angle += 0.0025;
    Graph.cameraPosition({ x: dist * Math.sin(angle), z: dist * Math.cos(angle) });
  }, 30);

  document.onkeydown = (e) => { if (e.key === "Escape") select(null); };

  // Called by the router when you leave the Brain: stop the 3D engine.
  window.__viewCleanup = () => {
    clearInterval(timer);
    clearTimeout(fitTimer);
    cancelAnimationFrame(raf);
    ro.disconnect();
    try { Graph.pauseAnimation(); Graph._destructor?.(); } catch { /* ignore */ }
    el.innerHTML = "";
  };
}
