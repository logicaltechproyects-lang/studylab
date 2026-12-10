// pclab-view.js — #/pclab: take a real 3D computer apart and build it again. Click a part to learn what it is.
// The computer is built 100% in code (pclab-models.js) with three.js (MIT, saved in src/vendor/three).

import { PARTS, MY_LAPTOP, takeApartOrder, buildOrder, checkBuildStep } from "./pclab-parts.js";
import { esc, subnavHtml, toast } from "./ui.js";

export const CREDITS = [
  { what: "3D computer", who: "built in code for StudyLab (pclab-models.js)", url: "", license: "made for StudyLab" },
  { what: "three.js (3D engine)", who: "three.js authors", url: "https://threejs.org", license: "MIT" },
];

// Turn **bold** into <b> and blank lines into paragraphs (same light markup as the lessons).
const md = (s) => esc(s).split(/\n\s*\n/).map((p) => `<p>${p.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")}</p>`).join("");

export async function viewPcLab(app) {
  const token = (window.__pclabSeq = (window.__pclabSeq || 0) + 1); // a newer visit makes this one stop
  const alive = () => token === window.__pclabSeq && location.hash.startsWith("#/pclab") && document.getElementById("pc3d")?.isConnected;
  document.body.classList.add("pclab-mode");
  app.innerHTML = `
    <div class="pclab">
      <div class="pclab-canvas" id="pc3d"></div>
      <div class="pclab-top">
        <div>
          ${subnavHtml("pclab")}
          <p class="eyebrow">PC Lab</p>
          <h1>Inside a computer</h1>
          <p class="muted small" id="pchint">Drag to turn · scroll to zoom · click a part to learn what it is</p>
        </div>
        <div class="pclab-tools">
          <div class="seg" role="tablist" aria-label="PC Lab mode" id="modes">
            <button class="tag active" role="tab" aria-selected="true" data-mode="explore">Explore</button>
            <button class="tag" role="tab" aria-selected="false" data-mode="apart">Take apart</button>
            <button class="tag" role="tab" aria-selected="false" data-mode="exploded">Exploded view</button>
            <button class="tag" role="tab" aria-selected="false" data-mode="build">Build</button>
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
  const showPanel = (html) => {
    panel.hidden = false;
    if (innerWidth > 760) { // start below the controls band, never on top of it
      const top = app.querySelector(".pclab-top").offsetHeight + 12;
      panel.style.top = `${top}px`; panel.style.maxHeight = `calc(100% - ${top + 12}px)`;
    }
    panel.innerHTML = `<button class="icon close" id="pcclose" title="Close" aria-label="Close">✕</button>${html}`;
    document.getElementById("pcclose").onclick = () => { panel.hidden = true; select(null); };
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

  let THREE, OrbitControls, RoomEnvironment, buildPC;
  try {
    THREE = await import("three");
    ({ OrbitControls } = await import("three/addons/controls/OrbitControls.js"));
    ({ RoomEnvironment } = await import("three/addons/environments/RoomEnvironment.js"));
    ({ buildPC } = await import("./pclab-models.js"));
  } catch (err) {
    status.innerHTML = `<p class="muted">Could not load the 3D engine: ${esc(err.message)}</p>`;
    return;
  }
  if (!alive()) return;

  // ---------- scene ----------
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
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
    const part = PARTS.find((p) => p.id === obj.userData.id);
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
  for (const g of groups.values()) {
    g.label = document.createElement("span");
    g.label.textContent = g.part.name.replace(/ \(.*\)$/, ""); // "Graphics card (GPU)" → "Graphics card"
    labelBox.appendChild(g.label);
  }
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
      if (g.part.id === id) continue;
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

  function select(id) {
    if (selected) setGlow(selected, false);
    const was = selected;
    selected = id;
    if (id) setGlow(id, true);
    if (mode === "explore" || mode === "exploded") dimOthers(id);
    if (!id) { if (was && mode !== "build") flyHome(); return; }
    if (mode !== "build") flyTo(id);
    const p = groups.get(id).part;
    showPanel(`
      <span class="eyebrow">${mode === "build" ? "Part" : out.has(id) ? "Taken out" : "In the PC"}</span>
      <h2>${esc(p.name)}</h2><p class="muted" lang="es">${esc(p.es)}</p>
      ${md(p.what)}
      <h3>How it connects</h3>${md(p.connects)}
      <div class="pc-mine"><b>Your laptop</b>${md(p.laptop)}</div>
      ${p.term ? `<a class="btn" href="#/dict/${esc(p.term)}">Open "${esc(p.term.toUpperCase())}" in the dictionary</a>` : ""}`);
  }

  // ---------- modes ----------
  const modebar = document.getElementById("modebar");
  const hint = document.getElementById("pchint");
  const available = () => takeApartOrder().filter((p) => groups.has(p.id));
  const placed = [];
  function setMode(m) {
    mode = m;
    app.querySelectorAll("[data-mode]").forEach((b) => { b.classList.toggle("active", b.dataset.mode === m); b.setAttribute("aria-selected", b.dataset.mode === m); });
    out.clear(); placed.length = 0;
    dimOthers(null);
    showLabels = m === "exploded";
    for (const g of groups.values()) { g.target = 0; g.ghost.visible = false; }
    if (m === "explore") {
      modebar.innerHTML = "";
      hint.textContent = "Drag to turn · scroll to zoom · click a part to learn what it is";
    } else if (m === "exploded") {
      modebar.innerHTML = `<label class="small muted">Together</label><input type="range" id="boom" min="0" max="100" value="60"><label class="small muted">Apart</label>`;
      const boom = document.getElementById("boom");
      const apply = () => { for (const g of groups.values()) g.target = boom.value / 100; };
      boom.oninput = apply; apply();
      hint.textContent = "Move the slider to separate every part at once.";
    } else if (m === "apart") {
      modebar.innerHTML = `<button class="btn primary small-btn" id="next">Take out next part</button><button class="btn small-btn" id="reset">Put all back</button>`;
      document.getElementById("next").onclick = () => {
        const p = available().find((x) => !out.has(x.id));
        if (!p) return toast("The PC is fully apart. Try Build mode!");
        out.add(p.id); groups.get(p.id).target = 1; select(p.id);
      };
      document.getElementById("reset").onclick = () => setMode("apart");
      hint.textContent = "First: shut down, switch off and unplug the PSU, hold power 5 s, touch the metal case (static). Then parts come out in a technician's order.";
    } else if (m === "build") {
      for (const p of available()) { out.add(p.id); groups.get(p.id).target = 1; groups.get(p.id).ghost.visible = true; }
      ghostMat.color.set(getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#3dfcb4");
      modebar.innerHTML = `<span class="small muted" id="buildmsg">Click the part that goes in first.</span>`;
      hint.textContent = "Build the PC: click a part (or use the Parts list) when it can go in. Wrong moment? You get a hint.";
    }
  }
  app.querySelectorAll("[data-mode]").forEach((b) => (b.onclick = () => { select(null); panel.hidden = true; setMode(b.dataset.mode); }));

  let mistakes = 0;
  function tryPlace(id) {
    const order = buildOrder().filter((p) => groups.has(p.id)).map((p) => p.id);
    const r = checkBuildStep(placed, id, order);
    const msg = document.getElementById("buildmsg");
    if (!r.ok) {
      mistakes++;
      if (mistakes >= 3) { // after 3 mistakes, show a part that can go in now
        const ok = order.find((x) => !placed.includes(x) && checkBuildStep(placed, x, order).ok);
        if (ok) { setGlow(ok, true); setTimeout(() => ok !== selected && setGlow(ok, false), 1800); }
      }
      if (msg) msg.textContent = r.why; toast(r.why); return;
    }
    mistakes = 0;
    placed.push(id); out.delete(id); groups.get(id).target = 0; groups.get(id).ghost.visible = false;
    if (msg) msg.textContent = placed.length === order.length ? "Done! You built the whole PC." : `${placed.length}/${order.length} parts in. Next one?`;
    if (placed.length === order.length) toast("You built the whole PC!");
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
  let down = null;
  const onDown = (e) => { down = [e.clientX, e.clientY]; };
  const onUp = (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return; // it was a drag, not a click
    const id = pick(e);
    if (id) handlePart(id); else { select(null); panel.hidden = true; }
  };
  let lastMove = null;
  const onMove = (e) => { lastMove = e; }; // the raycast runs once per frame in the loop, not on every mouse event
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
  renderer.domElement.addEventListener("pointermove", onMove);
  document.onkeydown = (e) => { if (e.key === "Escape") { select(null); panel.hidden = true; } };
  renderer.domElement.addEventListener("pointerleave", () => { lastMove = null; if (hovered && hovered !== selected) setGlow(hovered, false); hovered = null; });

  // Parts list: the same actions with Tab/Enter, for keyboard and screen readers.
  const handlePart = (id) => { if (mode === "build" && out.has(id)) tryPlace(id); select(id); };
  document.getElementById("partlist").innerHTML = takeApartOrder().filter((p) => groups.has(p.id))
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
  const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches; // no spinning fans if the OS asks for less motion
  let slow = 0;
  const loop = () => {
    if (!el.isConnected) return cleanup(); // the page changed without the router (safety net)
    raf = requestAnimationFrame(loop);
    const raw = clock.getDelta(), dt = Math.min(raw, 0.05);
    // weak GPU (like an Intel UHD 620)? after ~60 slow frames, draw fewer pixels
    if (raw > 0.028) { if (++slow === 60 && renderer.getPixelRatio() > 1) renderer.setPixelRatio(1); } else slow = Math.max(0, slow - 1);
    if (lastMove) { hover(lastMove); lastMove = null; }
    for (const g of groups.values()) {
      if (Math.abs(g.amount - g.target) < 0.001) { if (g.amount !== g.target) { g.amount = g.target; g.obj.position.copy(g.obj.userData.rest).addScaledVector(g.obj.userData.dir, g.amount); } continue; }
      g.amount += (g.target - g.amount) * (1 - Math.exp(-raw * 6)); // smooth slide, same speed on any PC
      g.obj.position.copy(g.obj.userData.rest).addScaledVector(g.obj.userData.dir, g.amount);
    }
    if (!still) pc.update(dt); // fans spin, RGB lights move
    if (fly) { // smooth camera flight
      const k = still ? 1 : 1 - Math.exp(-raw * 5); // same speed on a fast or a slow PC
      controls.target.lerp(fly.target, k); camera.position.lerp(fly.pos, k);
      fly.time = (fly.time || 0) + raw;
      if (camera.position.distanceTo(fly.pos) < 4 || fly.time > 2.5) fly = null; // arrived (or 2.5 s passed)
    }
    controls.update();
    // labels follow their part on screen (only in the exploded view, once the parts are apart)
    const labelsOn = showLabels && [...groups.values()].some((g) => g.amount > 0.25);
    labelBox.hidden = !labelsOn;
    if (labelsOn) {
      const w = el.clientWidth, h = el.clientHeight;
      for (const g of groups.values()) {
        const v = centerOf(g, tmpV).project(camera);
        const show = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
        g.label.style.display = show ? "" : "none";
        if (show) g.label.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px) translate(-50%, -50%)`;
        g.label.classList.toggle("on", g.part.id === selected);
      }
    }
    renderer.render(scene, camera);
  };
  setMode("explore");
  loop();
  window.__pclab = { parts: [...groups.keys()], select, setMode, tryPlace, ghosts: () => [...groups.values()].filter((g) => g.ghost.visible).length, view: () => ({ dist: Math.round(camera.position.distanceTo(controls.target)), radius: Math.round(radius), flying: !!fly }), labels: () => !labelBox.hidden, dimmed: () => saved.size }; // used by the tests
}
