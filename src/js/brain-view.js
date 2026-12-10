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
  // If you leave the Brain while it is still loading, stop (don't draw over the next screen).
  const alive = () => location.hash.startsWith("#/brain") && document.body.contains(app);
  const graph = buildGraph({ paths: PATHS, progress: loadProgress(), terms: await getAllTerms() });
  if (!alive()) return;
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
  if (!alive()) return;

  const el = document.getElementById("graph");
  const panel = document.getElementById("panel");
  const near = neighborMap(graph);
  let hover = null;
  let selected = null;
  let filter = "";
  let query = "";

  // A node is "lit" when it matches the search/filter, or is next to the hovered/selected node.
  const matches = (n) => {
    if (filter && n.subject !== filter) return false; // paths, units and lessons follow the filter too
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

  const REL_SIZE = 1.7;
  const Graph = new window.ForceGraph3D(el, { controlType: "orbit" })
    .backgroundColor("rgba(0,0,0,0)")
    .showNavInfo(false)
    .width(el.clientWidth)
    .height(el.clientHeight)
    .graphData(graph)
    .nodeVal("val")
    .nodeRelSize(REL_SIZE)
    .nodeOpacity(0.95)
    .nodeResolution(16)
    .nodeColor(nodeColor)
    .nodeLabel((n) => `<div class="brain-tip"><b>${esc(n.name)}</b><span>${TYPE_LABEL[n.type]}${n.text ? " · " + esc(n.text) : ""}</span></div>`)
    .linkOpacity(0.8)
    .linkColor((l) => (linkLit(l) ? (focus() ? pal.accent : pal.link) : (pal.dim || "#263140")))
    // Width depends only on the clicked node (changing it rebuilds every link, too slow for hover).
    .linkWidth((l) => (selected && (l.source.id === selected.id || l.target.id === selected.id) ? 0.9 : 0.3))
    .linkDirectionalParticles((l) => (focus() && linkLit(l) ? 3 : 0))
    .linkDirectionalParticleWidth(1.2)
    .linkDirectionalParticleColor(() => pal.accent)
    .warmupTicks(120) // lay the graph out before the first frame, so it opens already in place
    .cooldownTicks(120)
    .onNodeHover((n) => {
      el.style.cursor = n ? "pointer" : "grab";
      if (hover === n) return;
      hover = n || null;
      refresh(false);
    })
    .onNodeClick((n) => select(n))
    .onBackgroundClick(() => select(null));

  // Spread nodes a bit more than the default, so labels and links breathe.
  Graph.d3Force("charge")?.strength(-60);
  Graph.d3Force("link")?.distance((l) => (l.kind === "related" ? 28 : l.kind === "subject" ? 46 : 22));

  const refresh = (widths = true) => {
    Graph.nodeColor(Graph.nodeColor()).linkColor(Graph.linkColor()).linkDirectionalParticles(Graph.linkDirectionalParticles());
    if (widths) Graph.linkWidth(Graph.linkWidth());
    setSpin();
    labelsDirty = true;
  };

  // ---------- camera ----------
  const controls = Graph.controls();
  let dims = 3;
  let spin = true; // slow rotation until you touch the graph
  function setSpin() {
    if (!controls || !("autoRotate" in controls)) return;
    // The controls' own auto-rotate turns around the center of the graph (not the origin)
    // and never fights the mouse.
    controls.autoRotate = spin && dims === 3 && !selected && !hover;
    controls.autoRotateSpeed = 0.6;
  }
  const stopSpin = () => { spin = false; setSpin(); };
  controls?.addEventListener?.("start", stopSpin);

  // Fit the whole brain (or some nodes) in view. Big nodes and the side panel need extra room.
  const fit = (ms = 800, only) => {
    const pad = panel.hidden ? 70 : 140;
    if (dims === 2) {
      // Look straight down at the flat map, then fit.
      const b = Graph.getGraphBbox(only);
      if (!b) return;
      const cx = (b.x[0] + b.x[1]) / 2, cy = (b.y[0] + b.y[1]) / 2;
      const z = Math.max(80, Math.abs(Graph.cameraPosition().z) || 300);
      Graph.cameraPosition({ x: cx, y: cy, z }, { x: cx, y: cy, z: 0 }, 0);
    }
    Graph.zoomToFit(ms, pad, only);
  };

  const timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));

  function panelHtml(n) {
    const nb = [...(near.get(n.id) || [])].map((id) => graph.nodes.find((x) => x.id === id)).filter(Boolean)
      .sort((a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name));
    return `
      <button class="icon close" id="pclose" title="Close">✕</button>
      <span class="eyebrow" style="color:${n.color}">${TYPE_LABEL[n.type]}${n.subject ? " · " + esc(n.subject) : ""}</span>
      <h2>${esc(n.name)}</h2>
      ${n.text ? `<p class="muted">${esc(n.text)}</p>` : ""}
      ${n.type === "term" ? `<div class="mastery"><span class="bar"><span style="width:${Math.round(n.mastery * 100)}%;--c:${n.color}"></span></span>
        <span class="small mono muted">${n.due ? "due for review" : n.mastery >= 0.5 ? "solid" : n.mastery > 0 ? "learning" : "new"}</span></div>` : ""}
      ${n.ref ? `<a class="btn primary" href="${esc(n.ref)}">${n.type === "lesson" ? "Practice lesson" : n.type === "term" ? "Open term" : "Open path"}</a>` : ""}
      <h3>Connected (${nb.length})</h3>
      <ul class="nb-list">${nb.map((x) => `<li><button class="link" data-go="${esc(x.id)}"><i style="background:${x.color}"></i>${esc(x.name)}</button>
        <span class="muted small">${TYPE_LABEL[x.type]}</span></li>`).join("")}</ul>`;
  }
  function drawPanel(n) {
    panel.innerHTML = panelHtml(n);
    document.getElementById("pclose").onclick = () => select(null);
    panel.querySelectorAll("[data-go]").forEach((b) => (b.onclick = () => select(graph.nodes.find((x) => x.id === b.dataset.go))));
  }

  function select(n, move = true) {
    selected = n || null;
    if (n) stopSpin(); // after you pick a node, the view stays where you put it
    refresh();
    if (!n) { panel.hidden = true; return; }
    panel.hidden = false;
    drawPanel(n);
    if (!move || n.x === undefined) return;
    const d = 140;
    if (dims === 2) {
      Graph.cameraPosition({ x: n.x, y: n.y, z: d }, { x: n.x, y: n.y, z: 0 }, 1200);
    } else {
      // Move toward the node along the line from where the camera looks now.
      const cam = Graph.cameraPosition();
      const t = controls?.target || { x: 0, y: 0, z: 0 };
      let vx = cam.x - t.x, vy = cam.y - t.y, vz = cam.z - t.z;
      const len = Math.hypot(vx, vy, vz) || 1;
      vx /= len; vy /= len; vz /= len;
      Graph.cameraPosition({ x: n.x + vx * d, y: n.y + vy * d, z: (n.z || 0) + vz * d }, n, 1200);
    }
  }

  // 2D / 3D switch (the flat map is easier to read; 3D shows more at once).
  document.getElementById("dim").onclick = (e) => {
    dims = dims === 3 ? 2 : 3;
    e.currentTarget.textContent = dims === 3 ? "2D" : "3D";
    Graph.numDimensions(dims);
    setSpin();
    refitOnStop = true; // fit again when the new layout settles
    later(() => (selected ? select(selected) : fit()), 1200);
  };

  // Palette switch.
  document.getElementById("pal").onchange = (e) => {
    paletteKey = e.target.value;
    pal = BRAIN_PALETTES[paletteKey];
    localStorage.setItem(palStore, paletteKey);
    paint();
    refresh(false);
    if (selected) drawPanel(selected); // repaint the side panel with the new colors
  };

  // Search and filters.
  const q = document.getElementById("bq");
  const hits = () => graph.nodes.filter((n) => n.name.toLowerCase().includes(query));
  q.oninput = () => {
    query = q.value.trim().toLowerCase();
    refresh(false);
    if (!query) return;
    const found = hits();
    if (found.length) { stopSpin(); fit(600, (n) => found.includes(n)); }
  };
  q.onkeydown = (e) => {
    if (e.key === "Enter" && query) { const hit = hits()[0]; if (hit) select(hit); }
    e.stopPropagation();
  };
  app.querySelectorAll("[data-f]").forEach((b) => (b.onclick = () => {
    filter = b.dataset.f;
    app.querySelectorAll("[data-f]").forEach((x) => x.classList.toggle("active", x === b));
    select(null);
    if (filter) { stopSpin(); fit(700, (n) => n.subject === filter); }
    else fit(700);
  }));

  // Fit the camera early (the layout is still moving) and again when it settles.
  let refitOnStop = true;
  later(() => fit(900), 1800);
  Graph.onEngineStop(() => {
    labelsDirty = true;
    if (!refitOnStop) return;
    refitOnStop = false;
    if (!selected && !query && !filter) fit(900);
  });
  Graph.onEngineTick(() => { labelsDirty = true; });

  // ---------- labels ----------
  // Names on top of the canvas (like Obsidian). The most important ones win when they would overlap:
  // path > unit > lesson > subject > term. Terms show only when you search them or focus a node.
  const PRIORITY = { path: 0, unit: 1, lesson: 2, subject: 3, term: 4 };
  const order = [...graph.nodes].sort((a, b) => PRIORITY[a.type] - PRIORITY[b.type] || b.val - a.val);
  const layer = document.getElementById("labels");
  const TMP = Graph.camera().position.clone(); // reused every frame (no garbage)
  const labels = new Map(graph.nodes.map((n) => {
    const s = document.createElement("span");
    s.className = `blabel ${n.type}`;
    s.textContent = n.name;
    s.style.opacity = "0";
    layer.appendChild(s);
    return [n.id, { s, w: 0, h: 0, op: "0", tr: "" }];
  }));
  const MAX_LABELS = 70;
  let labelsDirty = true;
  let lastCam = "";
  let raf = 0;
  const drawLabels = () => {
    raf = requestAnimationFrame(drawLabels);
    const cam = Graph.camera();
    const camKey = cam.position.toArray().concat(cam.quaternion.toArray()).map((v) => v.toFixed(2)).join(",") + el.clientWidth + "x" + el.clientHeight;
    if (!labelsDirty && camKey === lastCam) return; // nothing moved: skip the work
    lastCam = camKey;
    labelsDirty = false;

    const f = focus();
    const W = el.clientWidth, H = el.clientHeight;
    const pxPerUnit = H / 2 / Math.tan(((cam.fov || 50) * Math.PI) / 360);
    const placed = [];
    let shown = 0;
    for (const n of order) {
      const L = labels.get(n.id);
      let want = n.x !== undefined && shown < MAX_LABELS;
      if (want) {
        want = f ? (n.id === f.id || near.get(f.id)?.has(n.id))
          : (n.type !== "term" || (query && n.name.toLowerCase().includes(query))) && matches(n)
            && !(n.type === "subject" && filter);
      }
      let op = "0", tr = L.tr;
      if (want) {
        const dx = n.x - cam.position.x, dy = n.y - cam.position.y, dz = (n.z || 0) - cam.position.z;
        const d = Math.hypot(dx, dy, dz) || 1;
        const p = Graph.graph2ScreenCoords(n.x, n.y, n.z || 0);
        const inFront = p && Number.isFinite(p.x) && cam.getWorldDirection(TMP).dot({ x: dx, y: dy, z: dz }) > 0;
        if (inFront && p.x > -50 && p.x < W + 50 && p.y > -20 && p.y < H + 20) {
          if (!L.w) { L.w = L.s.offsetWidth || n.name.length * 7; L.h = L.s.offsetHeight || 14; }
          const r = Math.cbrt(n.val) * REL_SIZE * (pxPerUnit / d); // node radius on screen
          const box = { x: p.x - L.w / 2, y: p.y + r + 3, w: L.w, h: L.h };
          const hit = placed.some((o) => box.x < o.x + o.w && o.x < box.x + box.w && box.y < o.y + o.h && o.y < box.y + box.h);
          if (!hit || (f && n.id === f.id)) {
            placed.push(box);
            shown++;
            op = Math.max(0.35, Math.min(1, 260 / d)).toFixed(2);
            tr = `translate(${box.x.toFixed(1)}px, ${box.y.toFixed(1)}px)`;
          }
        }
      }
      if (op !== L.op) { L.s.style.opacity = op; L.op = op; }
      if (tr !== L.tr) { L.s.style.transform = tr; L.tr = tr; }
    }
  };
  drawLabels();
  const ro = new ResizeObserver(() => { Graph.width(el.clientWidth).height(el.clientHeight); labelsDirty = true; });
  ro.observe(el);
  setSpin();

  document.onkeydown = (e) => { if (e.key === "Escape") select(null); };

  // Called by the router when you leave the Brain: stop the 3D engine.
  window.__viewCleanup = () => {
    timers.forEach(clearTimeout);
    cancelAnimationFrame(raf);
    ro.disconnect();
    document.onkeydown = null;
    try { controls?.removeEventListener?.("start", stopSpin); Graph.pauseAnimation(); Graph._destructor?.(); } catch { /* ignore */ }
    el.innerHTML = "";
  };
}
