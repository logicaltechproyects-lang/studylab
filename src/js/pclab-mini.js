// pclab-mini.js — a small PC Lab viewer for lesson steps ("pc3d"): find a part, or build the whole PC.
// Same 3D computer as #/pclab (pclab-models.js), with only what a lesson needs.

import { PARTS, buildOrder, checkBuildStep } from "./pclab-parts.js";

// Mounts the 3D PC inside `el`. Returns { pick(cb), setOut(id, out), glow(id, on), dispose }.
export async function mountPcMini(el, { allOut = false, peek = false } = {}) {
  const THREE = await import("three");
  const { OrbitControls } = await import("three/addons/controls/OrbitControls.js");
  const { RoomEnvironment } = await import("three/addons/environments/RoomEnvironment.js");
  const { buildPC } = await import("./pclab-models.js");
  if (!el.isConnected) return null; // the lesson moved on while loading

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.setSize(el.clientWidth, el.clientHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  el.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(400, 900, 700);
  scene.add(sun, new THREE.HemisphereLight(0xbfe3ff, 0x101418, 0.4));
  const camera = new THREE.PerspectiveCamera(38, el.clientWidth / Math.max(1, el.clientHeight), 1, 10000);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;

  const pc = buildPC();
  scene.add(pc.root);
  const box = new THREE.Box3().setFromObject(pc.root);
  const center = box.getCenter(new THREE.Vector3()), radius = box.getSize(new THREE.Vector3()).length() / 2;
  controls.target.copy(center);
  camera.position.copy(center).add(new THREE.Vector3(0.55, 0.3, 1).normalize().multiplyScalar(radius * (allOut ? 3.4 : 2.7)));
  controls.minDistance = radius * 0.3; controls.maxDistance = radius * 6;

  const groups = new Map();
  for (const obj of pc.parts) {
    const meshes = [];
    obj.traverse((o) => { if (!o.isMesh) return; o.material = o.material.clone(); o.userData.partId = obj.userData.id; meshes.push(o); });
    // peek: the glass and the cooler are lifted away so every part (even the CPU under the pump) can be clicked
    const lift = peek && obj.userData.id === "glass" ? 1 : peek && obj.userData.id === "cooling" ? 0.6 : 0;
    groups.set(obj.userData.id, { obj, meshes, amount: 0, target: allOut ? 0.75 : lift });
  }
  const pickable = [...groups.values()].flatMap((g) => g.meshes)
    .filter((m) => !(m.material.transparent && m.material.opacity < 0.5) && !(m.isInstancedMesh && m.count > 64));

  const accent = new THREE.Color(), black = new THREE.Color(0);
  const glow = (id, on) => {
    accent.set(getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#3dfcb4");
    for (const m of groups.get(id)?.meshes || []) if (m.material.emissive) { m.material.emissive.copy(on ? accent : black); m.material.emissiveIntensity = on ? 0.6 : 1; }
  };

  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  const partAt = (e) => {
    const r = renderer.domElement.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    return ray.intersectObjects(pickable, false)[0]?.object.userData.partId || null;
  };
  let onPick = () => {}, down = null, hovered = null, lastMove = null;
  const fingers = new Set(); // a tap = one finger (or the mouse) that barely moved; pinches don't count
  renderer.domElement.addEventListener("pointerdown", (e) => { fingers.add(e.pointerId); down = fingers.size === 1 ? [e.clientX, e.clientY] : null; });
  renderer.domElement.addEventListener("pointercancel", (e) => { fingers.delete(e.pointerId); down = null; });
  renderer.domElement.addEventListener("pointerup", (e) => {
    fingers.delete(e.pointerId);
    const tol = e.pointerType === "mouse" ? 5 : 14;
    if (!down || fingers.size || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > tol) return; // a drag or a pinch
    down = null;
    const id = partAt(e); if (id) onPick(id);
  });
  renderer.domElement.addEventListener("pointermove", (e) => { if (e.pointerType !== "touch") lastMove = e; });
  const ro = new ResizeObserver(() => { camera.aspect = el.clientWidth / Math.max(1, el.clientHeight); camera.updateProjectionMatrix(); renderer.setSize(el.clientWidth, el.clientHeight); });
  ro.observe(el);

  let raf = 0, gone = false, keep = new Set(); // keep = parts that stay lit (the chosen one)
  const clock = new THREE.Clock();
  const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const dispose = () => {
    if (gone) return; gone = true;
    cancelAnimationFrame(raf); ro.disconnect(); controls.dispose();
    const seen = new Set();
    scene.traverse((o) => {
      if (o.geometry && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); }
      const m = o.material; if (!m || seen.has(m)) return; seen.add(m);
      for (const t of [m.map, m.alphaMap]) if (t && !seen.has(t)) { seen.add(t); t.dispose(); }
      m.dispose();
    });
    scene.environment?.dispose(); pmrem.dispose(); renderer.dispose(); renderer.forceContextLoss();
    el.innerHTML = "";
  };
  const loop = () => {
    if (!el.isConnected) return dispose(); // the step or the page changed
    raf = requestAnimationFrame(loop);
    const dt = Math.min(clock.getDelta(), 0.05);
    if (lastMove) { // hover glow, once per frame
      const id = partAt(lastMove); lastMove = null;
      if (id !== hovered) { if (hovered && !keep.has(hovered)) glow(hovered, false); hovered = id; if (id) glow(id, true); }
      renderer.domElement.style.cursor = id ? "pointer" : "grab";
    }
    for (const g of groups.values()) {
      if (Math.abs(g.amount - g.target) < 0.001) continue;
      g.amount += (g.target - g.amount) * 0.1;
      g.obj.position.copy(g.obj.userData.rest).addScaledVector(g.obj.userData.dir, g.amount);
    }
    if (!still) pc.update(dt);
    controls.update();
    renderer.render(scene, camera);
  };
  loop();

  return {
    parts: [...groups.keys()],
    pick: (cb) => (onPick = cb),
    setOut: (id, out) => { const g = groups.get(id); if (g) g.target = out ? 0.75 : 0; },
    glow: (id, on) => { if (on) keep.add(id); else keep.delete(id); glow(id, on); },
    dispose,
  };
}

// The rules for a "build" step, without any 3D (so Node can test them).
export function buildGame(order = buildOrder().map((p) => p.id)) {
  const placed = [];
  let mistakes = 0;
  return {
    placed, order,
    get mistakes() { return mistakes; },
    get done() { return placed.length === order.length; },
    get next() { return order.find((id) => !placed.includes(id) && checkBuildStep(placed, id, order).ok); },
    tryPlace(id) {
      if (placed.includes(id)) return { ok: false, why: "That part is already in." };
      const r = checkBuildStep(placed, id, order);
      if (r.ok) placed.push(id); else mistakes++;
      return r;
    },
  };
}

export const partName = (id) => PARTS.find((p) => p.id === id)?.name || id;
