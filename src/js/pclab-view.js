// pclab-view.js — #/pclab: take a real 3D computer apart and build it again. Click a part to learn what it is.
// The computer is built 100% in code (pclab-models.js) with three.js (MIT, saved in src/vendor/three).

import { PARTS, NEEDS, MY_LAPTOP, takeApartOrder, buildOrder, checkBuildStep, LAPTOP_PARTS, LAPTOP_NEEDS, laptopTakeApartOrder, laptopBuildOrder, PORTS } from "./pclab-parts.js";
import { esc, subnavHtml, toast } from "./ui.js";

const INSIDE_IDS = ["ram", "gpu", "cpu", "ssd", "psu", "fans"]; // parts with a "Look inside" view (pclab-inside.js)
const LAPTOP_INSIDE_IDS = ["battery", "ram", "wifi", "ssd"];

export const CREDITS = [
  { what: "3D computer", who: "built in code for StudyLab (pclab-models.js)", url: "", license: "made for StudyLab" },
  { what: "three.js (3D engine)", who: "three.js authors", url: "https://threejs.org", license: "MIT" },
];

// Turn **bold** into <b> and blank lines into paragraphs (same light markup as the lessons).
const md = (s) => esc(s).split(/\n\s*\n/).map((p) => `<p>${p.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")}</p>`).join("");

export async function viewPcLab(app, device) {
  const LAP = device === "laptop"; // #/pclab/laptop
  const DEV = LAP
    ? { list: LAPTOP_PARTS, apart: laptopTakeApartOrder, build: laptopBuildOrder, needs: LAPTOP_NEEDS, title: "Inside a laptop", noun: "laptop" }
    : { list: PARTS, apart: takeApartOrder, build: buildOrder, needs: NEEDS, title: "Inside a computer", noun: "PC" };
  const token = (window.__pclabSeq = (window.__pclabSeq || 0) + 1); // a newer visit makes this one stop
  const alive = () => token === window.__pclabSeq && location.hash.startsWith("#/pclab") && document.getElementById("pc3d")?.isConnected;
  document.body.classList.add("pclab-mode");
  app.innerHTML = `
    <div class="pclab">
      <div class="pclab-canvas" id="pc3d"><button class="btn small-btn pc-reset" id="pcreset" title="Reset view (or double-tap empty space)">⟲ Reset view</button></div>
      <div class="pclab-top">
        <div>
          ${subnavHtml("pclab")}
          <p class="eyebrow">PC Lab</p>
          <h1>${DEV.title}</h1>
          <p class="muted small" id="pchint">Drag (or one finger) to turn · scroll or pinch to zoom · two fingers to move · tap a part to learn what it is</p>
        </div>
        <div class="pclab-tools">
          <div class="seg devices" aria-label="Device">
            <a class="tag ${LAP ? "" : "active"}" href="#/pclab">Desktop PC</a><a class="tag ${LAP ? "active" : ""}" href="#/pclab/laptop">Laptop</a>
          </div>
          <div class="seg" role="tablist" aria-label="PC Lab mode" id="modes">
            <button class="tag active" role="tab" aria-selected="true" data-mode="explore">Explore</button>
            <button class="tag" role="tab" aria-selected="false" data-mode="apart">Take apart</button>
            <button class="tag" role="tab" aria-selected="false" data-mode="exploded">Exploded view</button>
            <button class="tag" role="tab" aria-selected="false" data-mode="build">Build</button>
            ${LAP ? `<button class="tag" role="tab" aria-selected="false" data-mode="ports">Ports</button><button class="tag" role="tab" aria-selected="false" data-mode="how">How it works</button>` : ""}
          </div>
          <div class="row tight" id="modebar" aria-live="polite"></div>
          <details class="pc-list"><summary>Parts list</summary><div class="pc-list-btns" id="partlist"></div></details>
          <div class="row tight">
            <button class="btn small-btn" id="mylaptop">Your laptop</button>
            <button class="btn small-btn" id="credits">Credits</button>
          </div>
        </div>
      </div>
      <aside class="brain-panel pclab-panel" id="pcpanel" aria-live="polite" hidden></aside>
      <div class="pclab-status card" id="pcstatus"><p class="muted">Loading the 3D computer…</p></div>
    </div>`;

  const el = document.getElementById("pc3d");
  const panel = document.getElementById("pcpanel");
  const status = document.getElementById("pcstatus");
  let lastFocus = null; // where the keyboard was before the panel opened
  const showPanel = (html) => {
    panel.hidden = false;
    if (innerWidth > 760) { // start below the controls band, never on top of it
      const top = app.querySelector(".pclab-top").offsetHeight + 12;
      panel.style.top = `${top}px`; panel.style.maxHeight = `calc(100% - ${top + 12}px)`;
    }
    panel.innerHTML = `<button class="icon close" id="pcclose" title="Close" aria-label="Close">✕</button>${html}`;
    document.getElementById("pcclose").onclick = () => closeAll();
    panel.tabIndex = -1; if (panel.contains(document.activeElement) === false && lastFocus === null) lastFocus = document.activeElement; panel.focus({ preventScroll: true });
  };

  // "Your laptop" and "Credits" work even if the 3D model is missing.
  document.getElementById("mylaptop").onclick = () => showPanel(`
    <span class="eyebrow">Your laptop</span><h2>${esc(MY_LAPTOP.name)}</h2>
    <p class="muted">${esc(MY_LAPTOP.kind)} · <span lang="es">tu computadora, leída de Windows</span></p>
    <ul class="pc-specs">${MY_LAPTOP.parts.map(([k, v]) => `<li><b>${esc(k)}</b><span>${esc(v)}</span></li>`).join("")}</ul>
    <h3>How to open it (HP's official order)</h3>
    <ol class="pc-steps">${MY_LAPTOP.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>
    <p class="muted small">Source: HP EliteBook 840 G5 Maintenance and Service Guide. Never open a laptop that is plugged in.</p>`);
  document.getElementById("credits").onclick = () => showPanel(`
    <span class="eyebrow">Credits</span><h2>Thanks to</h2>
    <ul class="pc-specs">${CREDITS.map((c) => `<li><b>${esc(c.what)}</b><span>by ${esc(c.who)} · ${esc(c.license)}${c.url ? `<br><a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.url)}</a>` : ""}</span></li>`).join("")}</ul>`);

  // ✕ or Escape: inside a part = back to the computer; otherwise close the panel.
  let closeAll = () => { panel.hidden = true; };
  let THREE, OrbitControls, RoomEnvironment, buildPC, isShared;
  try {
    THREE = await import("three");
    ({ OrbitControls } = await import("three/addons/controls/OrbitControls.js"));
    ({ RoomEnvironment } = await import("three/addons/environments/RoomEnvironment.js"));
    ({ buildPC, isShared } = await import("./pclab-models.js"));
    if (LAP) ({ buildLaptop: buildPC } = await import("./pclab-laptop.js"));
  } catch (err) {
    status.innerHTML = `<p class="muted">Could not load the 3D engine: ${esc(err.message)}</p>`;
    return;
  }
  if (!alive()) return;

  // ---------- scene ----------
  const renderer = new THREE.WebGLRenderer({ antialias: devicePixelRatio <= 1, alpha: true }); // sharp screens don't need antialias (saves a lot on weak GPUs)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5)); // sharp but not too heavy on a laptop GPU
  renderer.setSize(el.clientWidth, el.clientHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  el.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  scene.environment = pmrem.fromScene(room, 0.04).texture;
  room.dispose();
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(400, 900, 700);
  scene.add(sun, new THREE.HemisphereLight(0xbfe3ff, 0x101418, 0.4));
  const camera = new THREE.PerspectiveCamera(38, el.clientWidth / el.clientHeight, 1, 10000);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.zoomToCursor = true; // pinch or scroll zooms toward the fingers / the mouse

  let raf = 0;
  const cleanups = [];
  // Leaving PC Lab frees everything: geometries, materials, textures (~30 MB) and the WebGL context.
  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return; // safe to call twice
    cleaned = true;
    cancelAnimationFrame(raf);
    cleanups.forEach((f) => f());
    controls.dispose();
    const seen = new Set();
    scene.traverse((o) => {
      if (o.geometry && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); }
      for (const m of [].concat(o.material || [])) {
        if (seen.has(m)) continue;
        seen.add(m);
        for (const t of [m.map, m.alphaMap]) if (t && !seen.has(t)) { seen.add(t); t.dispose(); }
        m.dispose();
      }
    });
    scene.environment?.dispose();
    pmrem.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    el.innerHTML = "";
    delete window.__pclab;
  };
  window.__viewCleanup = cleanup;

  // ---------- model: a whole PC built in code (pclab-models.js) ----------
  const pc = buildPC();
  if (!alive()) { cleanup(); return; }
  status.remove();
  const model = pc.root;
  scene.add(model);
  if (pc.extras) scene.add(pc.extras); // laptop: charger and router for "How it works"

  // Fit the camera to the model (front-right, a bit from above, glass side facing you).
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const radius = size.length() / 2;
  controls.target.copy(center);
  const tall = camera.aspect < 1; // a phone held upright: step back so the whole PC fits
  camera.position.copy(center).add(new THREE.Vector3(0.55, 0.3, 1).normalize().multiplyScalar(radius * (tall ? 5 : 2.6)));

  const home = { target: controls.target.clone(), pos: camera.position.clone() }; // where "Reset view" goes back to
  controls.minDistance = radius * 0.3; controls.maxDistance = radius * 6;

  // One group per part. Each mesh gets its own material copy, so only the chosen part glows.
  const groups = new Map();
  for (const obj of pc.parts) {
    const part = DEV.list.find((p) => p.id === obj.userData.id);
    if (!part) continue;
    const meshes = [];
    obj.traverse((o) => {
      if (!o.isMesh) return;
      o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone();
      o.userData.partId = part.id;
      meshes.push(o);
    });
    const c0 = new THREE.Box3().setFromObject(obj).getCenter(new THREE.Vector3()); // center when the part is in place
    groups.set(part.id, { part, obj, meshes, amount: 0, target: 0, c0 });
  }
  const centerOf = (g, v = new THREE.Vector3()) => v.copy(g.c0).add(g.obj.position).sub(g.obj.userData.rest);

  // Ghosts: in Build mode, a see-through copy shows where each missing part goes.
  const ghostMat = new THREE.MeshBasicMaterial({ color: 0x3dfcb4, transparent: true, opacity: 0.22, depthWrite: false });
  for (const g of groups.values()) {
    const ghost = g.obj.clone(true); // shares the geometry, so it costs little memory
    ghost.traverse((o) => {
      if (o.isInstancedMesh && o.count > 64) o.visible = false; // skip fins and pins: too many tiny pieces
      if (o.isMesh) { o.material = ghostMat; o.castShadow = false; o.raycast = () => {}; }
    });
    ghost.position.copy(g.obj.userData.rest);
    ghost.visible = false;
    g.obj.parent.add(ghost);
    g.ghost = ghost;
  }

  // Floating name labels for the exploded view.
  const labelBox = document.createElement("div");
  labelBox.className = "pc-labels";
  el.appendChild(labelBox);
  // Names sit in two columns beside the computer, with a thin line to their part: they never cover the parts.
  const SVGNS = "http://www.w3.org/2000/svg";
  const lines = document.createElementNS(SVGNS, "svg"); lines.setAttribute("class", "pc-lines"); labelBox.appendChild(lines);
  for (const g of groups.values()) {
    g.label = document.createElement("span");
    g.label.textContent = g.part.name.replace(/ \(.*\)$/, ""); // "Graphics card (GPU)" → "Graphics card"
    labelBox.appendChild(g.label);
    g.line = document.createElementNS(SVGNS, "polyline"); g.dot = document.createElementNS(SVGNS, "circle"); g.dot.setAttribute("r", "3");
    lines.append(g.line, g.dot);
  }
  let namesOn = true; // the "Names" switch in the exploded view
  const placeLabels = () => {
    const w = el.clientWidth, h = el.clientHeight, pts = [];
    for (const g of groupList) {
      const v = centerOf(g, tmpV).project(camera);
      const ok = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05;
      for (const x of [g.label, g.line, g.dot]) x.style.display = ok ? "" : "none";
      if (ok) pts.push({ g, x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h });
    }
    if (!pts.length) return;
    let minX = Infinity, maxX = -Infinity, sum = 0;
    for (const p of pts) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); sum += p.x; }
    const cx = sum / pts.length, panelOpen = !panel.hidden && innerWidth > 760;
    const cols = { left: [], right: [] };
    for (const p of pts) (panelOpen || p.x < cx ? cols.left : cols.right).push(p); // the panel covers the right side
    const place = (list, side) => {
      list.sort((a, b) => a.y - b.y);
      const gap = 26, colX = side === "left" ? Math.max(8 + 150, minX - 50) : Math.min(w - 8 - 150, maxX + 50);
      let y = 16;
      for (const p of list) { p.ly = Math.max(p.y, y); y = p.ly + gap; }
      const over = y - gap - (h - 16); // pushed off the bottom? move the whole column up
      if (over > 0) for (const p of list) p.ly = Math.max(16, p.ly - over);
      for (const p of list) {
        const { g } = p, ex = side === "left" ? colX + 6 : colX - 6;
        g.label.style.transform = `translate(${colX}px, ${p.ly}px) translate(${side === "left" ? "-100%" : "0"}, -50%)`;
        g.line.setAttribute("points", `${p.x},${p.y} ${(ex + p.x) / 2},${p.ly} ${ex},${p.ly}`);
        g.dot.setAttribute("cx", p.x); g.dot.setAttribute("cy", p.y);
        const on = g.part.id === selected;
        g.label.classList.toggle("on", on); g.line.classList.toggle("on", on); g.dot.classList.toggle("on", on);
      }
    };
    place(cols.left, "left"); place(cols.right, "right");
  };
  let showLabels = false;
  // Not pickable: the clear glass (you click what is behind it; the glass is picked by its frame and screws)
  // and big batches of tiny copies (fins, pins), which would make every mouse move slow.
  const pickable = [...groups.values()].flatMap((g) => g.meshes)
    .filter((m) => !(m.material.transparent && m.material.opacity < 0.5) && !(m.isInstancedMesh && m.count > 64));

  // ---------- state ----------
  let mode = "explore";
  let selected = null, hovered = null;
  const out = new Set(); // parts taken out (take apart / build)
  const accent = new THREE.Color(), black = new THREE.Color(0);
  const setGlow = (id, on) => {
    accent.set(getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#3dfcb4"); // follows Day/Night
    for (const m of groups.get(id)?.meshes || []) {
      for (const mat of [].concat(m.material)) if (mat.emissive) { mat.emissive.copy(on ? accent : black); mat.emissiveIntensity = on ? 0.6 : 1; }
    }
  };
  // Dim every other part so the chosen one stands out (Explore and Exploded view).
  const saved = new Map(); // material → its own transparent/opacity/depthWrite
  function dimOthers(id) {
    for (const [m, v] of saved) { Object.assign(m, v); m.needsUpdate = true; } // three.js rebuilds the shader when transparency changes
    saved.clear();
    if (!id) return;
    for (const g of groups.values()) {
      if ([].concat(id).includes(g.part.id)) continue; // id can be one part or a list
      for (const mesh of g.meshes) for (const m of [].concat(mesh.material)) {
        saved.set(m, { transparent: m.transparent, opacity: m.opacity, depthWrite: m.depthWrite });
        m.transparent = true; m.opacity = Math.min(m.opacity, 0.14); m.depthWrite = false; m.needsUpdate = true;
      }
    }
  }
  // Fly the camera to the part; dragging the view stops the flight.
  let fly = null;
  function flyTo(id) {
    const g = groups.get(id);
    const c = centerOf(g);
    const r = new THREE.Box3().setFromObject(g.obj).getSize(new THREE.Vector3()).length() / 2;
    const dir = camera.position.clone().sub(controls.target).normalize();
    const dist = THREE.MathUtils.clamp(r * 4, radius * 1.7, radius * 2.6) * (camera.aspect < 1 ? 1.6 : 1);
    // on a wide screen the info panel covers the right side, so look a bit to the right of the part (it shows left of center)
    const side = camera.aspect < 1 ? 0 : dist * 0.22;
    const right = new THREE.Vector3().crossVectors(dir, camera.up).normalize().multiplyScalar(-side);
    const target = c.clone().add(right);
    fly = { target, pos: target.clone().addScaledVector(dir, dist), frames: 0 };
  }
  const flyHome = () => { fly = { target: home.target.clone(), pos: home.pos.clone(), frames: 0 }; };
  controls.addEventListener("start", () => (fly = null));

  function select(id, move = true) {
    if (selected) setGlow(selected, false);
    const was = selected;
    selected = id;
    if (id) setGlow(id, true);
    if (mode === "explore" || mode === "exploded") dimOthers(id);
    if (!id) { if (was && mode !== "build") flyHome(); return; }
    if (mode !== "build" && move) flyTo(id);
    const p = groups.get(id).part;
    showPanel(`
      <span class="eyebrow">${mode === "build" ? "Part" : out.has(id) ? "Taken out" : `In the ${DEV.noun}`}</span>
      <h2>${esc(p.name)}</h2><p class="muted" lang="es">${esc(p.es)}</p>
      ${md(p.what)}
      <h3>How it connects</h3>${md(p.connects)}
      <div class="pc-mine"><b>Your laptop</b>${md(p.laptop)}</div>
      <div class="row tight">${(LAP ? LAPTOP_INSIDE_IDS : INSIDE_IDS).includes(id) ? `<button class="btn primary" id="lookin">Look inside</button>` : ""}
      ${p.term ? `<a class="btn" href="#/dict/${esc(p.term)}">Open "${esc(p.term.toUpperCase())}" in the dictionary</a>` : ""}</div>`);
    document.getElementById("lookin")?.addEventListener("click", () => openInside(id));
  }

  // ---------- modes ----------
  const modebar = document.getElementById("modebar");
  const hint = document.getElementById("pchint");
  const available = () => DEV.apart().filter((p) => groups.has(p.id));
  const placed = [];
  // ---------- look inside one part ----------
  let inside = null; // { id, m, amount, target, meshes, cam }
  async function openInside(id) {
    const { INSIDE, LAPTOP_INSIDE } = await import("./pclab-inside.js");
    if (!alive()) return;
    const prevCam = inside?.cam, prevMin = inside?.min; // switching from one opened part to another keeps the way back
    closeInside(false);
    const def = (LAP ? LAPTOP_INSIDE : INSIDE)[id];
    const m = def.build();
    const meshes = [];
    m.root.traverse((o) => { if (o.isMesh) meshes.push(o); });
    for (const p of m.parts) p.position.copy(p.userData.rest).addScaledVector(p.userData.dir, 0.85);
    const b = new THREE.Box3().setFromObject(m.root), c = b.getCenter(new THREE.Vector3()), r = b.getSize(new THREE.Vector3()).length() / 2;
    for (const p of m.parts) p.position.copy(p.userData.rest);
    inside = { id, m, title: def.title, amount: 0, target: 0.85, meshes, cam: prevCam || { target: controls.target.clone(), pos: camera.position.clone() }, min: prevMin ?? controls.minDistance };
    model.visible = false; labelBox.hidden = true;
    scene.add(m.root);
    controls.minDistance = r * 0.3;
    const dirV = new THREE.Vector3(0.6, 0.55, 1).normalize(), dist = r * (camera.aspect < 1 ? 4.2 : 2.6);
    const shift = camera.aspect < 1 ? new THREE.Vector3() : new THREE.Vector3().crossVectors(dirV, camera.up).normalize().multiplyScalar(-dist * 0.2); // the panel is on the right
    const tgt = c.clone().add(shift);
    fly = { target: tgt, pos: tgt.clone().addScaledVector(dirV, dist) };
    inside.home = { target: fly.target.clone(), pos: fly.pos.clone() }; // for "Reset view"
    hint.textContent = "Click a piece to learn what it does. Use the slider to open and close it.";
    modebar.innerHTML = `<b class="small">${esc(def.title)}</b><label class="small muted">Closed</label><input type="range" id="openamt" min="0" max="100" value="85"><label class="small muted">Open</label><button class="btn primary small-btn" id="backpc">← Back to the ${DEV.noun}</button>`;
    document.getElementById("openamt").oninput = (e) => (inside.target = e.target.value / 100);
    document.getElementById("backpc").onclick = () => closeInside(true);
    showPanel(`<span class="eyebrow">Look inside</span><h2>${esc(def.title)}</h2>
      <p>This is the <b>${esc(groups.get(id).part.name)}</b> opened up, piece by piece. Click any piece to see what it does.</p>
      <ul class="pc-specs">${m.parts.map((p, k) => `<li><button class="tag" data-sub="${k}">${esc(p.userData.part)}</button></li>`).join("")}</ul>`);
    panel.querySelectorAll("[data-sub]").forEach((bt) => (bt.onclick = () => showSub(m.parts[+bt.dataset.sub])));
  }
  function showSub(p) {
    showPanel(`<span class="eyebrow">${esc(DEF_TITLE())}</span><h2>${esc(p.userData.part)}</h2><p class="muted" lang="es">${esc(p.userData.es || "")}</p>${md(p.userData.info || "")}
      <button class="btn" id="sublist">All the pieces</button>`);
    document.getElementById("sublist").onclick = () => openInsideList();
  }
  const DEF_TITLE = () => inside?.title || "Look inside";
  function openInsideList() {
    if (!inside) return;
    const m = inside.m;
    showPanel(`<span class="eyebrow">Look inside</span><h2>${esc(DEF_TITLE())}</h2>
      <ul class="pc-specs">${m.parts.map((p, k) => `<li><button class="tag" data-sub="${k}">${esc(p.userData.part)}</button></li>`).join("")}</ul>`);
    panel.querySelectorAll("[data-sub]").forEach((bt) => (bt.onclick = () => showSub(m.parts[+bt.dataset.sub])));
  }
  function closeInside(back) {
    if (!inside) return;
    const seen = new Set();
    inside.m.root.traverse((o) => {
      if (o.geometry && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); }
      for (const mt of [].concat(o.material || [])) if (!seen.has(mt)) {
        seen.add(mt);
        if (isShared(mt)) continue; // shared with the main computer: keep it
        if (mt.map && !isShared(mt.map)) mt.map.dispose();
        mt.dispose();
      }
    });
    scene.remove(inside.m.root);
    model.visible = true;
    controls.minDistance = inside.min;
    const { id, cam } = inside;
    inside = null;
    fly = { target: cam.target.clone(), pos: cam.pos.clone(), time: 0 }; // always go back to where the camera was
    if (back) { renderBar(mode); select(id, false); } // keep the progress of Take apart / Build / Exploded
  }
  const pickPort = (e) => { // the tiny ports have big invisible boxes on layer 1
    const r = renderer.domElement.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    ray.layers.enable(1);
    const hit = ray.intersectObjects(pc.ports, true)[0]?.object;
    ray.layers.disable(1);
    return hit?.userData.port || null;
  };
  let portHover = null;
  const hoverPort = (e) => {
    const id = pickPort(e);
    renderer.domElement.style.cursor = id ? "pointer" : "grab";
    if (id === portHover) return;
    const mesh = (x) => pc.ports.find((m) => m.userData.port === x);
    if (portHover && mesh(portHover) !== portOn) setPortGlow(mesh(portHover), true);
    portHover = id;
    if (id && mesh(id) !== portOn) setPortGlow(mesh(id), true, true);
  };
  const pickInside = (e) => {
    const r = renderer.domElement.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    let o = ray.intersectObjects(inside.meshes, false)[0]?.object;
    while (o && !o.userData.dir) o = o.parent;
    return o || null;
  };

  // ---------- laptop: ports and "how it works" ----------
  let portOn = null;
  const look = (target, pos) => { // fly there, with the subject a bit left of center (the panel is on the right)
    const t = target.clone(), p = pos.clone();
    if (camera.aspect >= 1) {
      const dir = p.clone().sub(t), right = new THREE.Vector3().crossVectors(dir, camera.up).normalize().multiplyScalar(-dir.length() * 0.2);
      t.add(right); p.add(right);
    }
    fly = { target: t, pos: p, time: 0 };
  };
  function setPortGlow(pt, on, strong = false) {
    accent.set(getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#3dfcb4");
    for (const mat of [].concat(pt.material)) if (mat.emissive) { mat.emissive.copy(on ? accent : black); mat.emissiveIntensity = on ? (strong ? 1.6 : 0.5) : 1; }
  }
  function showPortList() {
    showPanel(`<span class="eyebrow">Ports</span><h2>Ports and connectors</h2>
      <p>The holes on the sides are <b>connectors soldered to the motherboard</b>. Each one has a job.</p>
      <ul class="pc-specs">${PORTS.map((p) => `<li><button class="tag" data-port="${p.id}">${esc(p.name)}</button><span>${esc(p.side)}</span></li>`).join("")}</ul>`);
    panel.querySelectorAll("[data-port]").forEach((b) => (b.onclick = () => showPort(b.dataset.port)));
  }
  function showPort(id) {
    const info = PORTS.find((p) => p.id === id), mesh = pc.ports.find((m) => m.userData.port === id);
    if (!info || !mesh) return;
    if (portOn) setPortGlow(portOn, true);
    portOn = mesh; setPortGlow(mesh, true, true);
    const at = mesh.getWorldPosition(new THREE.Vector3());
    const side = at.x > 0 ? 1 : -1;
    look(at, at.clone().add(new THREE.Vector3(side * 230, 90, 150)));
    showPanel(`<span class="eyebrow">Port · ${esc(info.side)}</span><h2>${esc(info.name)}</h2><p class="muted" lang="es">${esc(info.es)}</p>${md(info.what)}
      <div class="pc-mine"><b>Tip</b><p>${esc(info.tip)}</p></div><button class="btn" id="allports">All the ports</button>`);
    document.getElementById("allports").onclick = showPortList;
  }
  function showHow(kind) {
    pc.setDemo?.(kind);
    dimOthers(kind === "charge" ? ["battery", "display"] : "wifi"); // see-through body: the part that matters stays solid
    app.querySelectorAll("#howcharge, #howwifi").forEach((b) => b.classList.toggle("primary", b.id === (kind === "charge" ? "howcharge" : "howwifi")));
    if (kind === "charge") {
      look(new THREE.Vector3(150, 10, -40), new THREE.Vector3(560, 360, 520));
      hint.textContent = "Charging: yellow dots = energy going from the wall, through the charger, into the battery.";
      showPanel(`<span class="eyebrow">How it works</span><h2>How a laptop charges</h2>
        <p><b>1. The wall</b> gives <b>AC</b> power: it goes back and forth 60 times per second (<b>60 Hz</b>) at <b>120 V</b>.</p>
        <p><b>2. The charger</b> (the brick) turns it into <b>DC</b> — steady power at <b>19.5 V</b>. That's why it gets warm.</p>
        <p><b>3. The charger port</b> sends it to the <b>motherboard</b>. A charging chip there decides: power the laptop, fill the battery, or both.</p>
        <p><b>4. The battery</b> fills fast up to about 80 %, then slower to protect it. Watch the % on the screen.</p>
        <div class="pc-mine"><b>Good habits</b><p>Heat is the battery's enemy: don't charge it on a bed or pillow. Keeping it between 20 % and 80 % makes it last longer.</p></div>`);
    } else {
      look(new THREE.Vector3(-190, 70, -110), new THREE.Vector3(250, 520, 820));
      hint.textContent = "Internet: green rings = radio waves from the router; green dots = data going down the antenna wires to the Wi-Fi card.";
      showPanel(`<span class="eyebrow">How it works</span><h2>How the laptop gets internet</h2>
        <p><b>1. The router</b> gets internet from your provider's cable or fiber and sends it out as <b>radio waves</b> (Wi-Fi).</p>
        <p><b>2. The antennas</b> hidden at the top of the screen catch the waves. The top is the highest point, so the signal is best there.</p>
        <p><b>3. Two thin wires</b> carry the signal down through the hinge to the <b>Wi-Fi card</b>.</p>
        <p><b>4. The Wi-Fi card</b> turns waves into data (0s and 1s) and passes them to the CPU. Sending works the same way, backwards.</p>
        <div class="pc-mine"><b>Try it</b><p>Walls and distance weaken Wi-Fi. <b>5 GHz</b> is faster but reaches less than <b>2.4 GHz</b>. For the best connection, use the <b>Ethernet</b> port.</p></div>`);
    }
  }

  function setMode(m) {
    if (inside) closeInside(false);
    pc.setDemo?.(null); portHover = null;
    if (pc.ports) { for (const pt of pc.ports) setPortGlow(pt, false); portOn = null; }
    mode = m;
    app.querySelectorAll("[data-mode]").forEach((b) => { b.classList.toggle("active", b.dataset.mode === m); b.setAttribute("aria-selected", b.dataset.mode === m); });
    out.clear(); placed.length = 0;
    dimOthers(null);
    showLabels = m === "exploded";
    for (const g of groups.values()) { g.target = 0; g.ghost.visible = false; }
    renderBar(m, true);
  }
  // The bar of buttons for a mode. fresh = the mode just started (false = coming back from Look inside: keep everything).
  function renderBar(m, fresh = false) {
    app.querySelector(".pc-list").hidden = m === "ports" || m === "how"; // the parts list belongs to the other modes
    if (m === "explore") {
      modebar.innerHTML = "";
      hint.textContent = "Drag (or one finger) to turn · scroll or pinch to zoom · two fingers to move · tap a part to learn what it is";
    } else if (m === "exploded") {
      const now = fresh ? 60 : Math.round(([...groups.values()][0]?.target || 0.6) * 100);
      modebar.innerHTML = `<label class="small muted" for="boom">Together</label><input type="range" id="boom" min="0" max="100" value="${now}" aria-label="Together or apart"><label class="small muted">Apart</label><label class="small pc-names"><input type="checkbox" id="names" ${namesOn ? "checked" : ""}> Names</label>`;
      document.getElementById("names").onchange = (e) => (namesOn = e.target.checked);
      const boom = document.getElementById("boom");
      const apply = () => { for (const g of groups.values()) g.target = boom.value / 100; };
      boom.oninput = apply; apply();
      if (LAP && fresh) fly = { target: home.target.clone().add(new THREE.Vector3(0, -20, 0)), pos: home.target.clone().add(home.pos.clone().sub(home.target).multiplyScalar(1.45)), time: 0 };
      hint.textContent = "Move the slider to separate every part at once.";
    } else if (m === "apart") {
      modebar.innerHTML = `<button class="btn primary small-btn" id="next">Take out next part</button><button class="btn small-btn" id="reset">Put all back</button>`;
      document.getElementById("next").onclick = () => {
        const p = available().find((x) => !out.has(x.id));
        if (!p) return toast(`The ${DEV.noun} is fully apart. Try Build mode!`);
        out.add(p.id); groups.get(p.id).target = 1; select(p.id);
      };
      document.getElementById("reset").onclick = () => setMode("apart");
      hint.textContent = LAP ? "First: shut down, unplug the charger, close the lid and turn it over. Inside, disconnect the battery before anything else. Parts come out in HP's official order."
        : "First: shut down, switch off and unplug the PSU, hold power 5 s, touch the metal case (static). Then parts come out in a technician's order.";
    } else if (m === "build") {
      if (fresh) for (const p of available()) { out.add(p.id); groups.get(p.id).target = 1; groups.get(p.id).ghost.visible = true; }
      ghostMat.color.set(getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#3dfcb4");
      modebar.innerHTML = `<span class="small muted" id="buildmsg">${fresh || !placed.length ? "Click the part that goes in first." : `${placed.length}/${available().length} in. Click the next part.`}</span>`;
      hint.textContent = `Build the ${DEV.noun}: click a part (or use the Parts list) when it can go in. Wrong moment? You get a hint.`;
    } else if (m === "ports") {
      for (const pt of pc.ports) setPortGlow(pt, true);
      modebar.innerHTML = `<span class="small muted">${PORTS.length} ports: click one on the laptop or in the list.</span>`;
      hint.textContent = "Every glowing spot is a port. Click one to see what plugs in there.";
      showPortList();
      look(new THREE.Vector3(60, 10, -10), new THREE.Vector3(560, 220, 330));
    } else if (m === "how") {
      modebar.innerHTML = `<button class="btn primary small-btn" id="howcharge">Charging</button><button class="btn small-btn" id="howwifi">Internet (Wi-Fi)</button>`;
      document.getElementById("howcharge").onclick = () => showHow("charge");
      document.getElementById("howwifi").onclick = () => showHow("wifi");
      showHow("charge");
    }
  }
  app.querySelectorAll("[data-mode]").forEach((b) => (b.onclick = () => { select(null); panel.hidden = true; setMode(b.dataset.mode); }));

  let mistakes = 0;
  function tryPlace(id) {
    const order = DEV.build().filter((p) => groups.has(p.id)).map((p) => p.id);
    const r = checkBuildStep(placed, id, order, DEV.list, DEV.needs);
    const msg = document.getElementById("buildmsg");
    if (!r.ok) {
      mistakes++;
      if (mistakes >= 3) { // after 3 mistakes, show a part that can go in now
        const ok = order.find((x) => !placed.includes(x) && checkBuildStep(placed, x, order, DEV.list, DEV.needs).ok);
        if (ok) { setGlow(ok, true); setTimeout(() => ok !== selected && setGlow(ok, false), 1800); }
      }
      if (msg) msg.textContent = r.why; toast(r.why); return;
    }
    mistakes = 0;
    placed.push(id); out.delete(id); groups.get(id).target = 0; groups.get(id).ghost.visible = false;
    if (msg) msg.textContent = placed.length === order.length ? `Done! You built the whole ${DEV.noun}.` : `${placed.length}/${order.length} parts in. Next one?`;
    if (placed.length === order.length) toast(`You built the whole ${DEV.noun}!`);
  }

  // ---------- picking ----------
  const ray = new THREE.Raycaster();
  const ptr = new THREE.Vector2();
  const pick = (e) => {
    const r = renderer.domElement.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    return ray.intersectObjects(pickable, false)[0]?.object.userData.partId || null;
  };
  // Taps and clicks. With a touch screen a finger moves a little, and a pinch uses two fingers:
  // only one finger (or the mouse) that barely moved, quickly, counts as a tap.
  const fingers = new Set();
  let gesture = null, lastTap = null;
  const onDown = (e) => {
    fingers.add(e.pointerId);
    if (fingers.size === 1) gesture = { x: e.clientX, y: e.clientY, t: performance.now(), multi: false };
    else if (gesture) gesture.multi = true;
  };
  const onCancel = (e) => { fingers.delete(e.pointerId); gesture = null; };
  const resetView = () => {
    if (inside?.home) fly = { target: inside.home.target.clone(), pos: inside.home.pos.clone(), time: 0 };
    else flyHome();
  };
  const onUp = (e) => {
    fingers.delete(e.pointerId);
    const g = gesture;
    if (fingers.size === 0) gesture = null;
    if (!g || g.multi || fingers.size) return; // a pinch or a two-finger move, not a tap
    const tol = e.pointerType === "mouse" ? 5 : 14;
    if (Math.hypot(e.clientX - g.x, e.clientY - g.y) > tol || performance.now() - g.t > 700) return; // it was a drag
    if (e.pointerType !== "mouse") renderer.domElement.style.cursor = "grab";
    const now = performance.now(), dbl = lastTap && now - lastTap.t < 380 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 30;
    lastTap = { t: now, x: e.clientX, y: e.clientY };
    const id = pick(e);
    if (inside) { const sp = pickInside(e); if (sp) showSub(sp); else if (dbl) resetView(); return; }
    if (mode === "ports") {
      const id = pickPort(e);
      if (id) showPort(id);
      return;
    }
    if (mode === "how") { if (dbl) resetView(); return; }
    if (id) handlePart(id);
    else if (dbl) resetView(); // double-tap on empty space: back to the start view
    else { select(null); panel.hidden = true; }
  };
  let lastMove = null;
  const onMove = (e) => { if (e.pointerType !== "touch") lastMove = e; }; // a finger has no hover // the raycast runs once per frame in the loop, not on every mouse event
  const hover = (e) => {
    const id = pick(e);
    if (id === hovered) return;
    if (hovered && hovered !== selected) setGlow(hovered, false);
    hovered = id;
    if (id && id !== selected) setGlow(id, true);
    renderer.domElement.style.cursor = id ? "pointer" : "grab";
  };
  renderer.domElement.addEventListener("pointerdown", onDown);
  renderer.domElement.addEventListener("pointerup", onUp);
  renderer.domElement.addEventListener("pointercancel", onCancel);
  document.getElementById("pcreset").onclick = resetView;
  // Touchpad pinch arrives as Ctrl + wheel: zoom the 3D view, never the whole app.
  const noPageZoom = (e) => { if (e.ctrlKey) e.preventDefault(); };
  document.addEventListener("wheel", noPageZoom, { passive: false });
  cleanups.push(() => document.removeEventListener("wheel", noPageZoom));
  renderer.domElement.addEventListener("pointermove", onMove);
  closeAll = () => {
    if (inside) return closeInside(true);
    panel.hidden = true; select(null);
    if (lastFocus?.isConnected) lastFocus.focus({ preventScroll: true }); lastFocus = null;
  };
  const onKey = (e) => { if (e.key === "Escape") closeAll(); };
  document.addEventListener("keydown", onKey);
  cleanups.push(() => document.removeEventListener("keydown", onKey));
  renderer.domElement.addEventListener("pointerleave", () => { lastMove = null; if (hovered && hovered !== selected) setGlow(hovered, false); hovered = null; });

  // Parts list: the same actions with Tab/Enter, for keyboard and screen readers.
  const handlePart = (id) => { if (mode === "build" && out.has(id)) tryPlace(id); select(id); };
  document.getElementById("partlist").innerHTML = DEV.apart().filter((p) => groups.has(p.id))
    .map((p) => `<button class="tag" data-pid="${p.id}">${esc(p.name)}</button>`).join("");
  app.querySelectorAll("[data-pid]").forEach((b) => (b.onclick = () => handlePart(b.dataset.pid)));

  const ro = new ResizeObserver(() => {
    camera.aspect = el.clientWidth / Math.max(1, el.clientHeight);
    camera.updateProjectionMatrix();
    renderer.setSize(el.clientWidth, el.clientHeight);
  });
  ro.observe(el);
  cleanups.push(() => ro.disconnect());

  // ---------- loop ----------
  const clock = new THREE.Clock();
  const tmpV = new THREE.Vector3();
  const groupList = [...groups.values()]; // made once, not every frame
  const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches; // no spinning fans if the OS asks for less motion
  let slow = 0;
  const loop = () => {
    if (!el.isConnected) return cleanup(); // the page changed without the router (safety net)
    raf = requestAnimationFrame(loop);
    const raw = clock.getDelta(), dt = Math.min(raw, 0.05);
    // weak GPU (like an Intel UHD 620)? after ~60 slow frames, draw fewer pixels
    if (raw > 0.028) { if (++slow === 60 && renderer.getPixelRatio() > 1) renderer.setPixelRatio(1); } else slow = Math.max(0, slow - 1);
    if (lastMove) {
      if (inside) renderer.domElement.style.cursor = pickInside(lastMove) ? "pointer" : "grab"; // the hidden PC can't be hovered
      else if (mode === "ports") hoverPort(lastMove);
      else if (mode !== "how") hover(lastMove); // in "How it works" the parts don't light up
      lastMove = null;
    }
    for (const g of groups.values()) {
      if (Math.abs(g.amount - g.target) < 0.001) { if (g.amount !== g.target) { g.amount = g.target; g.obj.position.copy(g.obj.userData.rest).addScaledVector(g.obj.userData.dir, g.amount); } continue; }
      g.amount += (g.target - g.amount) * (1 - Math.exp(-raw * 6)); // smooth slide, same speed on any PC
      g.obj.position.copy(g.obj.userData.rest).addScaledVector(g.obj.userData.dir, g.amount);
    }
    if (!still) pc.update(dt); // fans spin, RGB lights move
    if (inside) {
      if (Math.abs(inside.amount - inside.target) > 0.001) {
        inside.amount += (inside.target - inside.amount) * (1 - Math.exp(-raw * 5));
        for (const p of inside.m.parts) p.position.copy(p.userData.rest).addScaledVector(p.userData.dir, inside.amount);
      }
      if (!still) inside.m.update(dt);
    }
    if (fly) { // smooth camera flight
      const k = still ? 1 : 1 - Math.exp(-raw * 5); // same speed on a fast or a slow PC
      controls.target.lerp(fly.target, k); camera.position.lerp(fly.pos, k);
      fly.time = (fly.time || 0) + raw;
      if (camera.position.distanceTo(fly.pos) < 4 || fly.time > 2.5) fly = null; // arrived (or 2.5 s passed)
    }
    controls.update();
    // labels follow their part on screen (only in the exploded view, once the parts are apart)
    let labelsOn = false;
    if (showLabels && namesOn && !inside) for (const g of groupList) if (g.amount > 0.25) { labelsOn = true; break; }
    labelBox.hidden = !labelsOn;
    if (labelsOn) placeLabels();
    renderer.render(scene, camera);
  };
  setMode("explore");
  loop();
  window.__pclab = { parts: [...groups.keys()], select, setMode, tryPlace, openInside, inside: () => inside && { id: inside.id, pieces: inside.m.parts.length }, ghosts: () => [...groups.values()].filter((g) => g.ghost.visible).length, view: () => ({ dist: Math.round(camera.position.distanceTo(controls.target)), radius: Math.round(radius), flying: !!fly }), labels: () => !labelBox.hidden, dimmed: () => saved.size }; // used by the tests
}
