// pclab-models.js — PC parts built in code with three.js (no downloaded model needed).
// Units are millimeters, with real sizes: a DDR4 stick is 133.35 × 31.25 mm, a big graphics card ~285 mm long.
// Every builder returns { root, parts, update(dt) }:
//   parts = the pieces you can click / pull apart. Each one has userData.part, .es, .info and .dir
//   (where it moves in the exploded view, in mm).

import * as THREE from "three";

// ---------- helpers ----------
function rng(seed) { // small seeded random, so the board looks the same every time
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function canvasTex(w, h, draw) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function rrect(x0, y0, w, h, r) {
  const s = new THREE.Shape();
  s.moveTo(x0 + r, y0); s.lineTo(x0 + w - r, y0); s.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r);
  s.lineTo(x0 + w, y0 + h - r); s.quadraticCurveTo(x0 + w, y0 + h, x0 + w - r, y0 + h);
  s.lineTo(x0 + r, y0 + h); s.quadraticCurveTo(x0, y0 + h, x0, y0 + h - r);
  s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0);
  return s;
}
function rectPath(x, y, w, h) {
  const p = new THREE.Path(); p.moveTo(x, y); p.lineTo(x + w, y); p.lineTo(x + w, y + h); p.lineTo(x, y + h); p.lineTo(x, y);
  return p;
}
function circlePath(x, y, r) { const p = new THREE.Path(); p.absarc(x, y, r, 0, Math.PI * 2, true); return p; }
function extrude(shape, depth, bevel = 0, curve = 24) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, curveSegments: curve, bevelEnabled: bevel > 0,
    bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3 });
  g.translate(0, 0, -depth / 2);
  return g;
}
// Map a texture onto an extruded shape whose x/y are in mm (ExtrudeGeometry uses x/y as UV).
function fitTex(tex, x0, y0, w, h) { tex.repeat.set(1 / w, 1 / h); tex.offset.set(-x0 / w, -y0 / h); return tex; }
function instances(geo, mat, list) { // list of [x,y,z, rx?, ry?, rz?]
  const m = new THREE.InstancedMesh(geo, mat, list.length);
  const o = new THREE.Object3D();
  list.forEach(([x, y, z, rx = 0, ry = 0, rz = 0], i) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  return m;
}
// Printed-circuit-board look: traces, vias, solder pads and white silkscreen text.
function drawPCB(ctx, w, h, { base, trace, pad, silk, texts = [], seed = 7, n = 320 }) {
  const r = rng(seed);
  const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, base[0]); g.addColorStop(1, base[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  for (let i = 0; i < n; i++) {
    let x = r() * w, y = r() * h;
    ctx.strokeStyle = trace; ctx.lineWidth = (r() < 0.15 ? 3 : 1.2) * w / 1024;
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let k = 0; k < 4; k++) { // traces only turn at 0° / 45° / 90°, like real boards
      const d = (r() < 0.5 ? 1 : -1) * (0.02 + r() * 0.1) * w;
      const kind = r();
      if (kind < 0.4) x += d; else if (kind < 0.75) y += d * 0.6; else { x += d * 0.4; y += d * 0.4; }
      ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.fillStyle = pad; ctx.beginPath(); ctx.arc(x, y, 2.2 * w / 1024, 0, 7); ctx.fill(); // via
  }
  for (let i = 0; i < 90; i++) { ctx.fillStyle = pad; ctx.fillRect(r() * w, r() * h, 5 * w / 1024, 3 * w / 1024); } // pads
  ctx.fillStyle = silk;
  texts.forEach(([t, x, y, size]) => { ctx.font = `600 ${size * h}px "JetBrains Mono", monospace`; ctx.fillText(t, x * w, y * h); });
}
// Animated rainbow light strip (RGB).
function rgbTexture() {
  const t = canvasTex(512, 8, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    ["#ff2bd6", "#7b5cff", "#21d4fd", "#3dfcb4", "#ffd84a", "#ff2bd6"].forEach((c, i, a) => g.addColorStop(i / (a.length - 1), c));
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
  t.wrapS = THREE.RepeatWrapping;
  return t;
}
function labelTex(lines, { w = 512, h = 256, bg = null, color = "#e9edf2", font = "Space Grotesk, sans-serif" } = {}) {
  return canvasTex(w, h, (ctx) => {
    if (bg) { ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h); }
    ctx.fillStyle = color; ctx.textBaseline = "middle";
    lines.forEach(([t, x, y, size, weight = 700, c]) => { ctx.fillStyle = c || color; ctx.font = `${weight} ${size}px ${font}`; ctx.fillText(t, x, y); });
  });
}

// ---------- materials ----------
const MAT = {
  gold: new THREE.MeshStandardMaterial({ color: 0xe0b35a, metalness: 1, roughness: 0.18 }),
  chip: new THREE.MeshPhysicalMaterial({ color: 0x15161a, roughness: 0.55, clearcoat: 0.3 }),
  alu: new THREE.MeshStandardMaterial({ color: 0xc4c9d1, metalness: 1, roughness: 0.3 }),
  gun: new THREE.MeshPhysicalMaterial({ color: 0x2b2f37, metalness: 0.9, roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.25 }),
  copper: new THREE.MeshStandardMaterial({ color: 0xd07a3c, metalness: 1, roughness: 0.22 }),
  nickel: new THREE.MeshStandardMaterial({ color: 0xd9dde3, metalness: 1, roughness: 0.14 }),
  plastic: new THREE.MeshPhysicalMaterial({ color: 0x0b0c0f, roughness: 0.55, metalness: 0.2, clearcoat: 0.25, clearcoatRoughness: 0.5, envMapIntensity: 0.6 }),
  blade: new THREE.MeshPhysicalMaterial({ color: 0x101216, roughness: 0.35, clearcoat: 0.6, envMapIntensity: 0.5, side: THREE.DoubleSide }),
  black: new THREE.MeshStandardMaterial({ color: 0x08090b, roughness: 0.8 }),
  ceramic: new THREE.MeshStandardMaterial({ color: 0xb39a72, roughness: 0.6 }),
  smd: new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.5 }),
  choke: new THREE.MeshStandardMaterial({ color: 0x3c3f45, metalness: 0.6, roughness: 0.5 }),
  silverDie: new THREE.MeshPhysicalMaterial({ color: 0xa9b0ba, metalness: 1, roughness: 0.08, clearcoat: 1 }),
  substrate: new THREE.MeshPhysicalMaterial({ color: 0x2b6b3f, roughness: 0.5, clearcoat: 0.6 }),
};

function kit(name) {
  const root = new THREE.Group(); root.name = name;
  const parts = [];
  const add = (part, es, info, obj, dir) => {
    obj.userData = { ...obj.userData, part, es, info, dir: new THREE.Vector3(...dir), rest: obj.position.clone() };
    root.add(obj); parts.push(obj);
    return obj;
  };
  return { root, parts, add };
}
const shadows = (root) => root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

// =====================================================================
// RAM — a DDR5 desktop stick (DIMM) with heat spreaders and an RGB bar
// =====================================================================
export function buildRAM() {
  const { root, parts, add } = kit("RAM");
  const W = 133.35, H = 31.25, T = 1.27, x0 = -W / 2, x1 = W / 2;
  const notchX = x0 + 65.0; // DDR5 key notch: near the middle (DDR4 is further right), so they never mix

  // --- PCB with the key notch and the two side notches the clips grab ---
  const s = new THREE.Shape();
  s.moveTo(x0, 0); s.lineTo(notchX - 0.75, 0); s.lineTo(notchX - 0.75, 3.6); s.absarc(notchX, 3.6, 0.75, Math.PI, 0, true);
  s.lineTo(notchX + 0.75, 0); s.lineTo(x1, 0); s.lineTo(x1, 14.2);
  s.absarc(x1, 16.2, 2, -Math.PI / 2, Math.PI / 2, true); s.lineTo(x1, H); s.lineTo(x0, H); s.lineTo(x0, 18.2);
  s.absarc(x0, 16.2, 2, Math.PI / 2, -Math.PI / 2, true); s.lineTo(x0, 0);
  const pcbTex = fitTex(canvasTex(1024, 256, (c, w, h) => drawPCB(c, w, h, {
    base: ["#0b3a27", "#0f4a31"], trace: "#1d7a50", pad: "#c9a24f", silk: "#e8f0ea", seed: 11,
    texts: [["DDR5-6000  32GB  2Rx8  PC5-48000", 0.05, 0.62, 0.07], ["SL-D5U32G  CL30  1.1V", 0.6, 0.62, 0.07]] })), x0, 0, W, H);
  const pcbGroup = new THREE.Group();
  pcbGroup.add(new THREE.Mesh(extrude(s, T), new THREE.MeshPhysicalMaterial({ map: pcbTex, roughness: 0.4, clearcoat: 0.7, clearcoatRoughness: 0.25 })));

  // --- 288 gold contacts (144 per side), 0.85 mm apart ---
  const pins = [];
  for (let i = 0; i < 160 && pins.length < 288; i++) {
    const x = x0 + 4.2 + i * 0.85;
    if (Math.abs(x - notchX) < 1.3 || x > x1 - 3.5) continue;
    pins.push([x, 2.1, T / 2 + 0.02], [x, 2.1, -T / 2 - 0.02]);
  }
  pcbGroup.add(instances(new THREE.BoxGeometry(0.58, 3.8, 0.04), MAT.gold, pins));

  // --- tiny capacitors and resistors along the board ---
  const r = rng(3), caps = [], res = [];
  for (let i = 0; i < 70; i++) {
    const side = i % 2 ? 1 : -1, x = x0 + 6 + r() * (W - 12), y = 6.2 + r() * 2.2;
    (r() < 0.6 ? caps : res).push([x, y, side * (T / 2 + 0.22), 0, 0, r() < 0.5 ? 0 : Math.PI / 2]);
  }
  pcbGroup.add(instances(new THREE.BoxGeometry(1.0, 0.5, 0.45), MAT.ceramic, caps));
  pcbGroup.add(instances(new THREE.BoxGeometry(0.6, 0.3, 0.3), MAT.smd, res));
  add("Circuit board (PCB)", "Placa de circuito", "Thin layers of fiberglass and copper. The traces carry data between the memory chips and the 288 gold contacts that touch the motherboard slot.", pcbGroup, [0, 0, 0]);

  // --- 16 memory chips (8 per side) with printed labels ---
  const chipLabel = labelTex([["SL", 28, 60, 54, 800], ["D9WFJ", 28, 130, 48, 600], ["2241 · 16Gb", 28, 200, 40, 500, "#9aa3ad"]],
    { w: 256, h: 256, color: "#cfd5dc", font: "JetBrains Mono, monospace" });
  const makeChips = (side) => {
    const g = new THREE.Group();
    const geo = new THREE.BoxGeometry(9.6, 11.6, 0.95);
    const lab = new THREE.MeshStandardMaterial({ map: chipLabel, transparent: true, roughness: 0.6 });
    for (let i = 0; i < 8; i++) {
      const x = x0 + 9.5 + i * 15.6 + (i >= 4 ? 4.5 : 0) - 2;
      const chip = new THREE.Mesh(geo, MAT.chip); chip.position.set(x, 19.2, side * (T / 2 + 0.48));
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 8.6), lab);
      plate.position.set(x, 19.2, side * (T / 2 + 0.96)); if (side < 0) plate.rotation.y = Math.PI;
      g.add(chip, plate);
    }
    if (side > 0) { // SPD chip (tells the PC the stick's speed and size) + PMIC (DDR5 manages its own power)
      const spd = new THREE.Mesh(new THREE.BoxGeometry(3, 2.2, 0.6), MAT.chip); spd.position.set(notchX + 9, 9.5, T / 2 + 0.3); g.add(spd);
      const pmic = new THREE.Mesh(new THREE.BoxGeometry(4.5, 4.5, 0.8), MAT.chip); pmic.position.set(notchX - 8, 9.5, T / 2 + 0.4); g.add(pmic);
    }
    return g;
  };
  add("Memory chips (DRAM)", "Chips de memoria", "Each chip holds 2 GB (16 Gb). 16 chips work together, so the stick gives the processor 32 GB of very fast short-term memory.", makeChips(1), [0, 0, 14]);
  add("Memory chips (back)", "Chips de memoria (atrás)", "The other 8 chips. Data is spread over all of them at the same time, which makes RAM fast.", makeChips(-1), [0, 0, -14]);

  // --- heat spreaders: aluminum plates with angled slots ---
  const hs = new THREE.Shape();
  hs.moveTo(-65.5, 7); hs.lineTo(65.5, 7); hs.lineTo(65.5, 35); hs.lineTo(60, 41.5); hs.lineTo(10, 41.5); hs.lineTo(4, 37.5);
  hs.lineTo(-58, 37.5); hs.lineTo(-65.5, 31); hs.lineTo(-65.5, 7);
  for (let i = 0; i < 7; i++) { // slanted slots
    const p = new THREE.Path(), bx = -54 + i * 6.2;
    p.moveTo(bx, 11); p.lineTo(bx + 2.4, 11); p.lineTo(bx + 9.4, 31); p.lineTo(bx + 7, 31); p.lineTo(bx, 11); hs.holes.push(p);
  }
  const hsGeo = extrude(hs, 1.1, 0.35);
  const brand = new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.4, metalness: 0.6,
    map: labelTex([["STUDYLAB", 20, 70, 64, 800, "#e9edf2"], ["DDR5 · 6000 MT/s · 32 GB", 22, 150, 30, 500, "#3dfcb4"]], { w: 512, h: 220 }) });
  const makeSpreader = (side) => {
    const g = new THREE.Group();
    const plate = new THREE.Mesh(hsGeo, MAT.gun); plate.position.z = side * (T / 2 + 2.0); if (side < 0) plate.rotation.y = Math.PI;
    const edge = new THREE.Mesh(new THREE.BoxGeometry(50, 0.8, 0.5), MAT.nickel); edge.position.set(35, 41.2, side * (T / 2 + 2.7));
    const logo = new THREE.Mesh(new THREE.PlaneGeometry(52, 22.3), brand); logo.position.set(30, 22, side * (T / 2 + 2.95)); if (side < 0) logo.rotation.y = Math.PI;
    const pad = new THREE.Mesh(new THREE.BoxGeometry(124, 12, 0.5), new THREE.MeshStandardMaterial({ color: 0x8e9aa6, roughness: 0.9 }));
    pad.position.set(0, 19.2, side * (T / 2 + 1.2)); // thermal pad: soft, passes heat from the chips to the metal
    g.add(plate, edge, logo, pad);
    return g;
  };
  add("Heat spreader", "Disipador", "An aluminum cover glued to the chips with a soft thermal pad. It spreads the heat over a bigger surface so the chips stay cool.", makeSpreader(1), [0, 0, 30]);
  add("Heat spreader (back)", "Disipador (atrás)", "Same cover on the other side. Good RAM runs fine without it, but it helps when you overclock.", makeSpreader(-1), [0, 0, -30]);

  // --- RGB light bar on top ---
  const rgbTex = rgbTexture();
  const bar = new THREE.Group();
  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(122, 4.2, 5.2), new THREE.MeshBasicMaterial({ map: rgbTex, toneMapped: false }));
  diffuser.position.set(0, 43.4, 0);
  const cap = new THREE.Mesh(extrude(rrect(-62, -1, 124, 2, 0.8), 6.6, 0.2), MAT.gun); cap.rotation.x = -Math.PI / 2; cap.position.set(0, 46.2, 0);
  bar.add(diffuser, cap);
  add("RGB light bar", "Barra de luces RGB", "Tiny LEDs under a frosted plastic cover. It is only for looks: it does not make the RAM faster.", bar, [0, 26, 0]);

  shadows(root);
  return { root, parts, update: (dt) => { rgbTex.offset.x = (rgbTex.offset.x + dt * 0.15) % 1; } };
}

// =====================================================================
// GPU — a triple-fan graphics card
// =====================================================================
export function buildGPU() {
  const { root, parts, add } = kit("GPU");
  const T = 1.6;

  // --- PCB with the PCIe x16 edge connector ---
  const s = new THREE.Shape();
  s.moveTo(-140, 0); s.lineTo(-121, 0); s.lineTo(-121, -8.5); s.lineTo(-109.5, -8.5); s.lineTo(-109.5, 0);
  s.lineTo(-107.5, 0); s.lineTo(-107.5, -8.5); s.lineTo(-30, -8.5); s.lineTo(-30, 0); s.lineTo(110, 0);
  s.lineTo(110, 100); s.lineTo(-140, 100); s.lineTo(-140, 0);
  s.holes.push(circlePath(-133, 92, 1.6), circlePath(104, 92, 1.6), circlePath(104, 8, 1.6)); // screw holes
  const pcbTex = fitTex(canvasTex(1024, 512, (c, w, h) => drawPCB(c, w, h, {
    base: ["#0c0f13", "#151a20"], trace: "#24303b", pad: "#b48b3f", silk: "#dfe6ee", seed: 5, n: 520,
    texts: [["SL-8 GPU  PG-140  REV 1.02", 0.62, 0.18, 0.035], ["PCIe 4.0 x16", 0.12, 0.9, 0.035], ["MADE FOR LEARNING", 0.62, 0.95, 0.03]] })), -140, -8.5, 250, 108.5);
  const pcb = new THREE.Group();
  pcb.add(new THREE.Mesh(extrude(s, T), new THREE.MeshPhysicalMaterial({ map: pcbTex, roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.2 })));
  const pins = [];
  for (let x = -120.3; x < -31; x += 1.0) { if (x > -110.2 && x < -106.8) continue; pins.push([x, -4.6, T / 2 + 0.02], [x, -4.6, -T / 2 - 0.02]); }
  pcb.add(instances(new THREE.BoxGeometry(0.7, 7, 0.04), MAT.gold, pins));
  // power delivery (VRM): chokes + solid capacitors + hundreds of tiny parts
  const chokes = [], capsList = [];
  for (let i = 0; i < 8; i++) chokes.push([14 + i * 8.5, 80, T / 2 + 2.6]);
  for (let i = 0; i < 10; i++) capsList.push([12 + i * 7.2, 68, T / 2 + 2.6]);
  pcb.add(instances(new THREE.BoxGeometry(7, 7, 5), MAT.choke, chokes));
  pcb.add(instances(new THREE.CylinderGeometry(2.4, 2.4, 5, 20).rotateX(Math.PI / 2), MAT.nickel, capsList));
  const r = rng(9), tiny = [];
  for (let i = 0; i < 420; i++) {
    const x = -136 + r() * 242, y = 3 + r() * 94;
    if (Math.abs(x + 30) < 46 && Math.abs(y - 50) < 40) continue; // keep the GPU area clear
    tiny.push([x, y, T / 2 + 0.25, 0, 0, r() < 0.5 ? 0 : Math.PI / 2]);
  }
  pcb.add(instances(new THREE.BoxGeometry(1.0, 0.5, 0.5), MAT.ceramic, tiny.filter((_, i) => i % 3)));
  pcb.add(instances(new THREE.BoxGeometry(1.6, 0.8, 0.5), MAT.smd, tiny.filter((_, i) => !(i % 3))));
  add("Circuit board (PCB)", "Placa de circuito", "A 12-layer board. It carries power and data, and the gold PCIe x16 edge plugs into the long slot of the motherboard.", pcb, [0, 0, 0]);

  // --- the GPU chip itself ---
  const core = new THREE.Group();
  const sub = new THREE.Mesh(new THREE.BoxGeometry(42, 42, 1.2), MAT.substrate); sub.position.set(-30, 50, T / 2 + 0.6);
  const die = new THREE.Mesh(new THREE.BoxGeometry(22, 18, 0.8), MAT.silverDie); die.position.set(-30, 50, T / 2 + 1.6);
  const smdCore = []; for (let i = 0; i < 24; i++) smdCore.push([-48 + (i % 12) * 3.3, i < 12 ? 33 : 67, T / 2 + 1.4]);
  core.add(sub, die, instances(new THREE.BoxGeometry(1.2, 0.6, 0.4), MAT.ceramic, smdCore));
  add("GPU chip", "Chip gráfico (GPU)", "The graphics processor: thousands of small cores that calculate the color of millions of pixels at the same time. The shiny square is the silicon die.", core, [0, 0, 24]);

  // --- video memory (VRAM) around the chip ---
  const vram = new THREE.Group();
  const vramLabel = new THREE.MeshStandardMaterial({ transparent: true, map: labelTex([["SL", 24, 70, 70, 800], ["GDDR6X", 24, 160, 52, 600]], { w: 256, h: 256, color: "#cfd5dc", font: "JetBrains Mono, monospace" }) });
  [[-62, 66], [-62, 34], [2, 66], [2, 34], [-46, 84], [-14, 84], [-46, 16], [-14, 16]].forEach(([x, y]) => {
    const vertical = Math.abs(x + 30) > 25;
    const m = new THREE.Mesh(new THREE.BoxGeometry(vertical ? 12 : 14, vertical ? 14 : 12, 1.1), MAT.chip); m.position.set(x, y, T / 2 + 0.55);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), vramLabel); p.position.set(x, y, T / 2 + 1.12);
    vram.add(m, p);
  });
  add("Video memory (VRAM)", "Memoria de video", "8 very fast memory chips just for the GPU. Textures and the image being drawn live here. This card has 16 GB.", vram, [0, 0, 18]);

  // --- 8-pin power connectors ---
  const power = new THREE.Group();
  const holes = [];
  [64, 88].forEach((x) => {
    const body = new THREE.Mesh(new THREE.BoxGeometry(21, 13, 9.5), MAT.plastic); body.position.set(x, 106, T / 2 + 4.75);
    const latch = new THREE.Mesh(new THREE.BoxGeometry(4, 6, 2), MAT.plastic); latch.position.set(x, 107, T / 2 + 10.2);
    power.add(body, latch);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) holes.push([x - 7.5 + i * 5, 112.6, T / 2 + 2.5 + j * 4.5]);
  });
  power.add(instances(new THREE.BoxGeometry(3.6, 0.4, 3.6), MAT.black, holes));
  add("Power connectors (8-pin)", "Conectores de energía", "The motherboard slot gives only 75 W. Two 8-pin cables from the power supply add 300 W more, because a big GPU can use 320 W.", power, [0, 30, 0]);

  // --- heatsink: copper base, 5 heat pipes and 120 aluminum fins ---
  const hsk = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(52, 52, 3), MAT.nickel); base.position.set(-30, 50, 4.6);
  hsk.add(base);
  const fins = []; for (let x = -136; x <= 140; x += 2.3) fins.push([x, 55, 17.8]);
  hsk.add(instances(new THREE.BoxGeometry(0.35, 96, 23), MAT.alu, fins));
  for (let i = 0; i < 5; i++) {
    const off = (i - 2) * 9.5, zA = 11 + (i % 2) * 9, zB = 20 - (i % 2) * 9;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-134, 18 + i * 15, zA), new THREE.Vector3(-80, 18 + i * 15, zA), new THREE.Vector3(-50, 50 + off, 7.5),
      new THREE.Vector3(-10, 50 + off, 7.5), new THREE.Vector3(25, 92 - i * 15, zB), new THREE.Vector3(138, 92 - i * 15, zB)]);
    hsk.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 160, 3, 14), MAT.copper));
    [-137, 141].forEach((x) => { // shiny pipe ends sticking out of the fins
      const end = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 2, 14).rotateZ(Math.PI / 2), MAT.copper);
      end.position.copy(curve.getPoint(x < 0 ? 0 : 1)); end.position.x = x; hsk.add(end);
    });
  }
  add("Heatsink and heat pipes", "Disipador y tubos de calor", "Copper pipes with a little liquid inside carry heat away from the GPU chip in seconds. 120 thin aluminum fins give the heat a huge surface to escape.", hsk, [0, 0, 48]);

  // --- shroud (the plastic cover) with RGB and logo ---
  const shroud = new THREE.Group();
  const sh = rrect(-142, 2, 285, 112, 10);
  const centers = [-94, 0, 94];
  centers.forEach((cx) => sh.holes.push(circlePath(cx, 58, 41.5)));
  const shroudMat = new THREE.MeshPhysicalMaterial({ color: 0x07080a, roughness: 0.42, metalness: 0.1, clearcoat: 0.5, clearcoatRoughness: 0.35, envMapIntensity: 0.3 }); // near black, so it never looks gray under the light
  const shroudMesh = new THREE.Mesh(extrude(sh, 4, 0.8, 64), shroudMat); shroudMesh.position.z = 32;
  shroud.add(shroudMesh);
  centers.forEach((cx) => { const ring = new THREE.Mesh(new THREE.TorusGeometry(41.6, 0.9, 8, 64), MAT.nickel); ring.position.set(cx, 58, 35.2); shroud.add(ring); });
  [[-47, 1], [47, -1]].forEach(([x, k]) => { // angled metal accents between the fans
    const a = new THREE.Mesh(new THREE.BoxGeometry(3, 60, 1), MAT.gun); a.position.set(x, 58, 35.4); a.rotation.z = k * 0.35; shroud.add(a);
  });
  const rgbTex = rgbTexture();
  const strip = new THREE.Mesh(new THREE.BoxGeometry(150, 2.4, 3.2), new THREE.MeshBasicMaterial({ map: rgbTex, toneMapped: false }));
  strip.position.set(55, 114.6, 32); shroud.add(strip);
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(100, 12.5), new THREE.MeshStandardMaterial({ transparent: true,
    map: labelTex([["STUDYLAB  SL-8", 10, 32, 44, 800, "#e9edf2"]], { w: 512, h: 64 }) }));
  logo.rotation.x = -Math.PI / 2; logo.position.set(-80, 115.3, 32); shroud.add(logo);
  add("Shroud", "Cubierta", "The plastic cover. It holds the fans and pushes their air straight through the fins. It also carries the logo and the lights.", shroud, [0, 0, 80]);

  // --- three fans with 11 curved blades each ---
  const blade = new THREE.Shape();
  { const n = 14, lead = [], trail = [];
    for (let i = 0; i <= n; i++) { const t = i / n, rr = 12 + 28.5 * t, a = t * 0.6, w = 0.44 - 0.1 * t;
      lead.push([rr * Math.cos(a), rr * Math.sin(a)]); trail.push([rr * Math.cos(a + w), rr * Math.sin(a + w)]); }
    blade.moveTo(...lead[0]); lead.slice(1).forEach((p) => blade.lineTo(...p));
    for (let i = n; i >= 0; i--) blade.lineTo(...trail[i]); }
  const bladeGeo = extrude(blade, 0.9, 0, 12);
  const hubTex = labelTex([["SL", 74, 128, 110, 800, "#3dfcb4"]], { w: 256, h: 256, bg: "#14161b" });
  const fans = new THREE.Group(), rotors = [];
  centers.forEach((cx, k) => {
    const fan = new THREE.Group(); fan.position.set(cx, 58, 31);
    const rotor = new THREE.Group();
    for (let i = 0; i < 11; i++) {
      const pivot = new THREE.Group(); pivot.rotation.z = (i / 11) * Math.PI * 2;
      const b = new THREE.Mesh(bladeGeo, MAT.blade); b.rotation.x = 0.42; pivot.add(b); rotor.add(pivot);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(12.5, 13, 6, 48).rotateX(Math.PI / 2), MAT.plastic);
    const sticker = new THREE.Mesh(new THREE.CircleGeometry(10, 48), new THREE.MeshStandardMaterial({ map: hubTex, roughness: 0.4 })); sticker.position.z = 3.05;
    rotor.add(hub, sticker);
    const motor = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 3, 32).rotateX(Math.PI / 2), MAT.gun); motor.position.z = -4.5;
    const arms = []; for (let i = 0; i < 4; i++) arms.push([0, 0, -4.5, 0, 0, (i / 4) * Math.PI * 2 + 0.4]);
    const armGeo = new THREE.BoxGeometry(2, 33, 1.2); armGeo.translate(0, 25.5, 0);
    fan.add(rotor, motor, instances(armGeo, MAT.gun, arms));
    rotor.userData.speed = 9 + k * 0.7;
    rotors.push(rotor); fans.add(fan);
  });
  add("Fans", "Ventiladores", "Three fans with 11 curved blades each. They push cool air down through the fins. When the GPU is cool they stop completely (0 dB mode).", fans, [0, 0, 110]);

  // --- backplate ---
  const bp = rrect(-142, 0, 285, 114, 5);
  for (let i = 0; i < 18; i++) for (let j = 0; j < 3; j++) { if (i > 5 && i < 12 && j === 1) continue; bp.holes.push(rectPath(-126 + i * 14, 14 + j * 30, 6, 20)); }
  const backplate = new THREE.Group();
  const plate = new THREE.Mesh(extrude(bp, 1.2, 0.3), MAT.gun); plate.position.z = -4.2;
  const blogo = new THREE.Mesh(new THREE.PlaneGeometry(80, 20), new THREE.MeshStandardMaterial({ transparent: true,
    map: labelTex([["STUDYLAB", 26, 64, 72, 800, "#e9edf2"]], { w: 512, h: 128 }) }));
  blogo.rotation.y = Math.PI; blogo.position.set(-5, 58, -5.2);
  backplate.add(plate, blogo);
  add("Backplate", "Placa trasera", "A metal plate on the back. It stops the long board from bending under the heavy cooler and helps a bit with cooling.", backplate, [0, 0, -40]);

  // --- I/O bracket with 3 DisplayPort + 1 HDMI ---
  const br = new THREE.Shape(); br.moveTo(-6, -14); br.lineTo(38, -14); br.lineTo(38, 121); br.lineTo(-6, 121); br.lineTo(-6, -14);
  const ports = [[10, 16, "dp"], [32, 16, "dp"], [54, 16, "dp"], [76, 15, "hdmi"]];
  ports.forEach(([v, len]) => br.holes.push(rectPath(1.5, v, 7, len)));
  for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) br.holes.push(rectPath(14 + j * 7.5, 6 + i * 11, 5, 8)); // exhaust vents
  const bracket = new THREE.Group();
  const brGeo = extrude(br, 0.9); brGeo.rotateY(-Math.PI / 2);
  const brMesh = new THREE.Mesh(brGeo, MAT.nickel); brMesh.position.x = -143; bracket.add(brMesh);
  const tab = new THREE.Mesh(new THREE.BoxGeometry(12, 0.9, 44), MAT.nickel); tab.position.set(-149, 120.5, 16); bracket.add(tab);
  ports.forEach(([v, len, kind]) => {
    const shell = new THREE.Mesh(new THREE.BoxGeometry(15, len, 6.8), MAT.nickel); shell.position.set(-135, v + len / 2, 5);
    const hole = new THREE.Mesh(new THREE.BoxGeometry(0.4, len - 1.6, 5.2), MAT.black); hole.position.set(-142.7, v + len / 2, 5);
    const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.6, len - 5, 1.2), MAT.plastic); tongue.position.set(-142.9, v + len / 2, kind === "dp" ? 4 : 5);
    bracket.add(shell, hole, tongue);
  });
  add("I/O bracket (video ports)", "Soporte con puertos de video", "The metal plate screwed to the case. Your monitor plugs in here: 3 DisplayPort and 1 HDMI. Hot air also leaves through the vents.", bracket, [-45, 0, 0]);

  shadows(root);
  return {
    root, parts,
    update: (dt) => {
      rgbTex.offset.x = (rgbTex.offset.x + dt * 0.15) % 1;
      rotors.forEach((rt) => (rt.rotation.z -= dt * rt.userData.speed));
    },
  };
}

// =====================================================================
// FULL PC — a mid-tower with liquid cooling, built from the parts above.
// World axes (mm): x = depth (front +x, rear -x), y = up, z = width (glass side +z).
// Part ids match pclab-parts.js (glass, gpu, ram, fans, cooling, cpu, ssd, psu, board, case).
// =====================================================================
let hubTexCache = null;
function bladeGeo(r0, r1, sweep = 0.6, width = 0.44, depth = 1.2) {
  const s = new THREE.Shape(), n = 14, lead = [], trail = [];
  for (let i = 0; i <= n; i++) { const t = i / n, rr = r0 + (r1 - r0) * t, a = t * sweep, w = width - 0.1 * t;
    lead.push([rr * Math.cos(a), rr * Math.sin(a)]); trail.push([rr * Math.cos(a + w), rr * Math.sin(a + w)]); }
  s.moveTo(...lead[0]); lead.slice(1).forEach((p) => s.lineTo(...p));
  for (let i = n; i >= 0; i--) s.lineTo(...trail[i]);
  return extrude(s, depth, 0, 12);
}
// A 120 mm case fan facing +z: square frame, 9 blades, RGB ring.
function makeFan(rgbTex, size = 120, depth = 25) {
  hubTexCache ||= labelTex([["SL", 74, 128, 110, 800, "#3dfcb4"]], { w: 256, h: 256, bg: "#14161b" });
  const g = new THREE.Group(), half = size / 2;
  const fr = rrect(-half, -half, size, size, 6);
  fr.holes.push(circlePath(0, 0, half - 3));
  [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => fr.holes.push(circlePath(a * (half - 7.5), b * (half - 7.5), 2.3)));
  g.add(new THREE.Mesh(extrude(fr, depth, 0.6, 24), MAT.plastic));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(half - 3.4, 1.4, 8, 48), rgbTex ? new THREE.MeshBasicMaterial({ map: rgbTex, toneMapped: false }) : MAT.plastic); // no RGB = plain ring
  ring.position.z = depth / 2 - 1.5; g.add(ring);
  const rotor = new THREE.Group(), bg = bladeGeo(19, half - 5);
  for (let i = 0; i < 9; i++) { const p = new THREE.Group(); p.rotation.z = (i / 9) * Math.PI * 2; const b = new THREE.Mesh(bg, MAT.blade); b.rotation.x = 0.45; p.add(b); rotor.add(p); }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(19, 19, 14, 40).rotateX(Math.PI / 2), MAT.plastic);
  const sticker = new THREE.Mesh(new THREE.CircleGeometry(15, 40), new THREE.MeshStandardMaterial({ map: hubTexCache, roughness: 0.4 })); sticker.position.z = 7.05;
  rotor.add(hub, sticker); g.add(rotor);
  const armGeo = new THREE.BoxGeometry(2.4, half * 1.32, 2); armGeo.translate(0, half * 0.66, 0);
  const arms = []; for (let i = 0; i < 4; i++) arms.push([0, 0, -depth / 2 + 1.5, 0, 0, Math.PI / 4 + (i * Math.PI) / 2]);
  g.add(instances(armGeo, MAT.plastic, arms));
  return { group: g, rotor };
}
function hexAlpha(cols = 40, rows = 40) { // honeycomb mesh: white = metal, black = hole
  const t = canvasTex(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, h); ctx.fillStyle = "#000";
    const r = w / cols / 1.8;
    for (let j = 0; j < rows * 1.2; j++) for (let i = 0; i < cols + 1; i++) {
      const cx = i * r * 1.8 + (j % 2) * r * 0.9, cy = j * r * 1.56;
      ctx.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + (k * Math.PI) / 3; ctx.lineTo(cx + r * 0.82 * Math.cos(a), cy + r * 0.82 * Math.sin(a)); } ctx.fill();
    }
  });
  t.colorSpace = THREE.NoColorSpace;
  return t;
}
const box = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; };

export function buildPC() {
  const root = new THREE.Group(); root.name = "PC";
  const parts = [], updates = [];
  const add = (id, obj, dir) => { obj.userData = { ...obj.userData, id, dir: new THREE.Vector3(...dir), rest: obj.position.clone() }; root.add(obj); parts.push(obj); return obj; };
  const rgbTex = rgbTexture();
  updates.push((dt) => { rgbTex.offset.x = (rgbTex.offset.x + dt * 0.12) % 1; });
  const steel = new THREE.MeshPhysicalMaterial({ color: 0x15171b, metalness: 0.7, roughness: 0.45, clearcoat: 0.3 });
  const rgbMat = new THREE.MeshBasicMaterial({ map: rgbTex, toneMapped: false });

  // ---------------- CASE ----------------
  const kase = new THREE.Group();
  kase.add(box(440, 460, 1.5, steel, 0, 230, -105.75));         // back side panel (behind the motherboard)
  kase.add(box(290, 1.5, 212, steel, 75, 0.75, 0));            // bottom...
  const floorVent = new THREE.Mesh(new THREE.PlaneGeometry(150, 212), new THREE.MeshStandardMaterial({ color: 0x1d2026, metalness: 0.6, roughness: 0.5, alphaMap: hexAlpha(20, 28), alphaTest: 0.5, side: THREE.DoubleSide }));
  floorVent.rotation.x = -Math.PI / 2; floorVent.position.set(-145, 0.5, 0); kase.add(floorVent); // ...with a vent + dust filter under the PSU fan
  const hexMat = new THREE.MeshStandardMaterial({ color: 0x1d2026, metalness: 0.6, roughness: 0.5, alphaMap: hexAlpha(), alphaTest: 0.5, side: THREE.DoubleSide });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(210, 456), hexMat); front.rotation.y = Math.PI / 2; front.position.set(220, 230, 0); kase.add(front);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(436, 210), hexMat); top.rotation.x = -Math.PI / 2; top.position.set(0, 460, 0); kase.add(top);
  // frame: the 12 edges of the box
  [[0, 460, 105], [0, 460, -105], [0, 0, 105]].forEach(([x, y, z]) => kase.add(box(440, 4, 4, steel, x, y, z)));
  [[220, 105], [-220, 105], [220, -105], [-220, -105]].forEach(([x, z]) => kase.add(box(4, 460, 4, steel, x, 230, z)));
  [[220, 460], [-220, 460], [220, 0], [-220, 0]].forEach(([x, y]) => kase.add(box(4, 4, 212, steel, x, y, 0)));
  // front RGB strips
  [-102, 102].forEach((z) => kase.add(box(3, 420, 3, rgbMat, 222, 230, z)));
  // rear panel: I/O opening, fan opening and 7 expansion slots
  const rp = new THREE.Shape(); rp.moveTo(-105, 0); rp.lineTo(105, 0); rp.lineTo(105, 460); rp.lineTo(-105, 460); rp.lineTo(-105, 0);
  rp.holes.push(rectPath(-80, 297, 46, 150), circlePath(20, 380, 57));
  for (let i = 0; i < 7; i++) rp.holes.push(rectPath(-62, 255 - i * 20.3, 120, 13));
  rp.holes.push(rectPath(-78, 6, 156, 86)); // power supply opening
  const rgeo = extrude(rp, 1.2); rgeo.rotateY(-Math.PI / 2);
  const rear = new THREE.Mesh(rgeo, steel); rear.position.x = -220; kase.add(rear);
  for (let i = 1; i < 7; i++) kase.add(box(1, 18, 124, MAT.nickel, -221, 261.5 - i * 20.3, 0)); // slot covers (slot 1 = graphics card)
  // PSU shroud + logo
  const shroudMat = new THREE.MeshPhysicalMaterial({ color: 0x111317, metalness: 0.5, roughness: 0.5, clearcoat: 0.4 });
  kase.add(box(395, 3, 192, shroudMat, -22.5, 106.5, 9), box(395, 105, 2, shroudMat, -22.5, 53, 104));
  const sLogo = new THREE.Mesh(new THREE.PlaneGeometry(150, 30), new THREE.MeshStandardMaterial({ transparent: true,
    map: labelTex([["STUDYLAB", 20, 70, 84, 800, "#e9edf2"], ["BUILT IN CODE", 24, 150, 36, 600, "#3dfcb4"]], { w: 512, h: 200 }) }));
  sLogo.position.set(-60, 55, 105.1); kase.add(sLogo);
  [[-60, -45], [20, -45], [-150, -45]].forEach(([x, z]) => kase.add(box(30, 1, 14, MAT.black, x, 108.2, z))); // rubber cable holes
  [[180, 90], [-180, 90], [180, -90], [-180, -90]].forEach(([x, z]) => kase.add(box(50, 8, 30, MAT.black, x, -4, z))); // feet
  add("case", kase, [0, 0, 0]);

  // ---------------- MOTHERBOARD ----------------
  const BX0 = -200, BY0 = 140, BW = 244, BH = 305, zt = -78.2; // ATX board: 244 × 305 mm
  const board = new THREE.Group();
  const bs = rrect(BX0, BY0, BW, BH, 2);
  const holesXY = [[-193, 438], [-193, 250], [-193, 150], [-60, 438], [-60, 250], [-60, 150], [37, 438], [37, 250], [37, 150]];
  holesXY.forEach(([x, y]) => bs.holes.push(circlePath(x, y, 1.8)));
  const bTex = fitTex(canvasTex(1024, 1280, (c, w, h) => drawPCB(c, w, h, {
    base: ["#0e1013", "#16191e"], trace: "#252b33", pad: "#a98540", silk: "#d6dde5", seed: 21, n: 700,
    texts: [["SL-Z790  GAMING WIFI", 0.42, 0.62, 0.028], ["ATX  REV 1.0", 0.42, 0.66, 0.02], ["PCIEX16_1", 0.06, 0.32, 0.018], ["M2_1", 0.2, 0.47, 0.018],
      ["DDR5_A1  A2  B1  B2", 0.56, 0.09, 0.016], ["CPU_FAN", 0.3, 0.04, 0.016], ["ATX_PWR", 0.8, 0.5, 0.016]] })), BX0, BY0, BW, BH);
  const pcb = new THREE.Mesh(extrude(bs, 1.6), new THREE.MeshPhysicalMaterial({ map: bTex, roughness: 0.55, clearcoat: 0.4 })); pcb.position.z = -79;
  board.add(pcb);
  board.add(instances(new THREE.CylinderGeometry(3, 3, 5.5, 6).rotateX(Math.PI / 2), MAT.nickel, holesXY.map(([x, y]) => [x, y, -82.5])));
  // CPU socket (LGA1700) with load plate and lever
  const SX = -110, SY = 350;
  board.add(box(52, 60, 3, new THREE.MeshStandardMaterial({ color: 0x1b1c20, roughness: 0.6 }), SX, SY, zt + 1.5));
  const lp = rrect(-27, -31, 54, 62, 3); lp.holes.push(rectPath(-20, -24, 40, 48));
  const plate = new THREE.Mesh(extrude(lp, 1), MAT.nickel); plate.position.set(SX, SY, zt + 3.3); board.add(plate);
  board.add(new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 62, 10), MAT.nickel).translateX(SX + 31).translateY(SY).translateZ(zt + 3));
  // VRM heatsinks around the socket (finned metal blocks)
  const vrmMat = new THREE.MeshPhysicalMaterial({ color: 0x2c3038, metalness: 0.9, roughness: 0.35, clearcoat: 0.6 });
  board.add(box(110, 18, 24, vrmMat, -115, 412, zt + 12), box(18, 105, 24, vrmMat, -172, 360, zt + 12));
  const vfins = []; for (let i = 0; i < 18; i++) vfins.push([-166 + i * 6, 412, zt + 25]); for (let i = 0; i < 16; i++) vfins.push([-172, 312 + i * 6.3, zt + 25]);
  board.add(instances(new THREE.BoxGeometry(2.4, 2.4, 3), vrmMat, vfins));
  // rear I/O cover with a light strip
  board.add(box(24, 140, 34, vrmMat, -188, 370, zt + 17), box(1.5, 110, 2, rgbMat, -175.5, 370, zt + 30));
  // 4 DDR5 slots
  const slotMat = new THREE.MeshStandardMaterial({ color: 0x1f2227, roughness: 0.5 });
  [-60, -50, -40, -30].forEach((x) => {
    board.add(box(6, 140, 7, slotMat, x, 357, zt + 3.5), box(5, 0.6, 7.5, MAT.black, x, 357, zt + 7.1));
    board.add(box(6, 6, 10, MAT.plastic, x, 290, zt + 5), box(6, 6, 10, MAT.plastic, x, 424, zt + 5)); // clips
  });
  // PCIe slots: armored x16 for the graphics card, a second x16 and an x1
  board.add(box(96, 7.5, 11, MAT.nickel, -137, 250, zt + 5.5), box(92, 2, 11.5, MAT.black, -137, 250, zt + 5.7));
  board.add(box(96, 7.5, 11, slotMat, -137, 170, zt + 5.5), box(28, 7.5, 11, slotMat, -171, 210, zt + 5.5));
  // M.2 slot + chipset heatsink + battery + power connectors
  board.add(box(6, 22, 5, slotMat, -170, 288, zt + 2.5), box(4, 4, 3, MAT.nickel, -86, 288, zt + 1.5));
  const chip = box(40, 40, 8, vrmMat, 10, 180, zt + 4);
  const chipLogo = new THREE.Mesh(new THREE.PlaneGeometry(34, 12), new THREE.MeshStandardMaterial({ transparent: true, map: labelTex([["SL-Z790", 20, 60, 90, 800, "#3dfcb4"]], { w: 512, h: 128 }) }));
  chipLogo.position.set(10, 180, zt + 8.1); board.add(chip, chipLogo);
  board.add(new THREE.Mesh(new THREE.CylinderGeometry(10, 10, 3, 32).rotateX(Math.PI / 2), MAT.nickel).translateX(-20).translateY(300).translateZ(zt + 1.6));
  board.add(box(9, 52, 14, MAT.plastic, 36, 330, zt + 7), box(18, 9, 12, MAT.plastic, -185, 438, zt + 6));
  const atxHoles = []; for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) atxHoles.push([33.5 + j * 4.5, 307 + i * 4.2, zt + 14.1]);
  board.add(instances(new THREE.BoxGeometry(3, 3, 0.4), MAT.black, atxHoles));
  // SATA ports, front panel headers, capacitors and lots of tiny parts
  for (let i = 0; i < 4; i++) board.add(box(9, 7, 6, MAT.black, 38, 230 - i * 10, zt + 3));
  const r = rng(77), tiny = [], capsB = [];
  for (let i = 0; i < 260; i++) {
    const x = BX0 + 4 + r() * (BW - 8), y = BY0 + 4 + r() * (BH - 8);
    if (Math.abs(x - SX) < 30 && Math.abs(y - SY) < 34) continue;
    tiny.push([x, y, zt + 0.25, 0, 0, r() < 0.5 ? 0 : Math.PI / 2]);
  }
  for (let i = 0; i < 12; i++) capsB.push([-150 + (i % 6) * 8, i < 6 ? 395 : 300, zt + 3]);
  board.add(instances(new THREE.BoxGeometry(1.2, 0.6, 0.5), MAT.smd, tiny));
  board.add(instances(new THREE.CylinderGeometry(2.5, 2.5, 6, 18).rotateX(Math.PI / 2), MAT.nickel, capsB));
  add("board", board, [0, 0, 60]);

  // ---------------- CPU ----------------
  const cpu = new THREE.Group();
  cpu.add(box(37.5, 45, 1.2, MAT.substrate, SX, SY, zt + 3.6));
  const ihs = rrect(-16, -18.5, 32, 37, 2);
  const ihsMesh = new THREE.Mesh(extrude(ihs, 2.4, 0.3), MAT.nickel); ihsMesh.position.set(SX, SY, zt + 5.4); cpu.add(ihsMesh);
  const cpuLab = new THREE.Mesh(new THREE.PlaneGeometry(28, 14), new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.3, metalness: 0.5,
    map: labelTex([["STUDYLAB", 16, 40, 52, 800, "#2b2f36"], ["SL-14700K", 16, 100, 40, 600, "#2b2f36"], ["20 cores · 5.6 GHz", 16, 150, 30, 500, "#4a515b"]], { w: 512, h: 256 }) }));
  cpuLab.position.set(SX, SY, zt + 6.95); cpu.add(cpuLab);
  cpu.add(box(3, 3, 0.4, MAT.gold, SX - 16, SY - 20, zt + 4.3)); // gold triangle = pin 1 marker
  add("cpu", cpu, [0, 30, 115]);

  // ---------------- SSD (M.2 NVMe) ----------------
  const ssd = new THREE.Group();
  const ssdTex = fitTex(canvasTex(1024, 256, (c, w, h) => drawPCB(c, w, h, { base: ["#0c3020", "#0e3a26"], trace: "#1b6b45", pad: "#c9a24f", silk: "#e8f0ea", seed: 4, n: 120 })), -40, -11, 80, 22);
  const sp = new THREE.Mesh(extrude(rrect(-40, -11, 80, 22, 1), 0.8), new THREE.MeshPhysicalMaterial({ map: ssdTex, roughness: 0.4, clearcoat: 0.7 }));
  ssd.add(sp);
  ssd.add(box(11, 11, 1.2, MAT.chip, -18, 0, 1), box(14, 16, 1.2, MAT.chip, 2, 0, 1), box(14, 16, 1.2, MAT.chip, 21, 0, 1), box(6, 8, 1, MAT.chip, -30, 0, 0.9));
  const sticker = new THREE.Mesh(new THREE.PlaneGeometry(62, 18), new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.96,
    map: labelTex([["STUDYLAB", 24, 60, 60, 800, "#0b0c0f"], ["NVMe PCIe 4.0 · 1 TB", 26, 140, 38, 600, "#0b0c0f"]], { w: 512, h: 190, bg: "#e9edf2" }) }));
  sticker.position.set(5, 0, 1.7); ssd.add(sticker);
  const sPins = []; for (let i = 0; i < 30; i++) if (i !== 24) sPins.push([-38.8, -9 + i * 0.6, 0.42]);
  ssd.add(instances(new THREE.BoxGeometry(2.4, 0.35, 0.04), MAT.gold, sPins));
  ssd.position.set(-126, 288, zt + 3.4);
  add("ssd", ssd, [-80, -40, 110]);

  // ---------------- RAM: two of the sticks from buildRAM ----------------
  const ram = new THREE.Group();
  const toSlot = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0));
  const stick = buildRAM(); updates.push(stick.update); // the second stick is a clone: same geometry and textures
  [-50, -30].forEach((x, i) => {
    const s2 = i ? stick.root.clone() : stick.root;
    s2.quaternion.setFromRotationMatrix(toSlot); s2.position.set(x, 357, zt + 3);
    ram.add(s2);
  });
  add("ram", ram, [60, 90, 150]);

  // ---------------- GRAPHICS CARD: buildGPU, plugged into the first PCIe slot ----------------
  const gpu = buildGPU(); updates.push(gpu.update);
  gpu.root.rotation.x = Math.PI / 2; gpu.root.position.set(-62, 250, -69.5);
  add("gpu", gpu.root, [0, -80, 200]);

  // ---------------- LIQUID COOLING: pump on the CPU + 360 mm radiator on top ----------------
  const cool = new THREE.Group();
  cool.add(box(56, 56, 4, MAT.copper, SX, SY, zt + 8.6));
  const pump = new THREE.Mesh(new THREE.CylinderGeometry(31, 33, 30, 64).rotateX(Math.PI / 2), MAT.plastic); pump.position.set(SX, SY, zt + 25.6); cool.add(pump);
  const pring = new THREE.Mesh(new THREE.TorusGeometry(30, 1.6, 8, 48), rgbMat); pring.position.set(SX, SY, zt + 40.6); cool.add(pring);
  const pcap = new THREE.Mesh(new THREE.CircleGeometry(28, 64), new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.4,
    map: labelTex([["SL", 70, 120, 120, 800, "#3dfcb4"], ["LIQUID", 62, 200, 34, 600, "#8b96a3"]], { w: 256, h: 256, bg: "#0d0f12" }) }));
  pcap.position.set(SX, SY, zt + 40.7); cool.add(pcap);
  [-9, 9].forEach((dy) => cool.add(new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 14, 20).rotateZ(Math.PI / 2), MAT.nickel).translateX(SX + 36).translateY(SY + dy).translateZ(zt + 28)));
  // radiator: 16 flat tubes with thousands of tiny folded fins between them
  const RY = 438.5, RZ = 45;
  cool.add(box(12, 30, 124, vrmMat, 186, RY, RZ), box(12, 30, 124, vrmMat, -186, RY, RZ));
  const tubes = [], rfins = [];
  for (let i = 0; i < 16; i++) { const z = RZ - 56 + i * 7.5; tubes.push([0, RY, z]); if (i < 15) for (let x = -178; x <= 178; x += 1.6) rfins.push([x, RY, z + 3.75]); }
  cool.add(instances(new THREE.BoxGeometry(360, 27, 1.8), MAT.gun, tubes));
  cool.add(instances(new THREE.BoxGeometry(0.15, 26, 5.6), MAT.alu, rfins));
  const rlab = new THREE.Mesh(new THREE.PlaneGeometry(120, 20), new THREE.MeshStandardMaterial({ transparent: true, map: labelTex([["STUDYLAB  360", 16, 64, 70, 800, "#e9edf2"]], { w: 512, h: 128 }) }));
  cool.add(box(372, 30, 1.5, vrmMat, 0, RY, RZ + 62.5)); rlab.position.set(0, RY, RZ + 63.4); cool.add(rlab);
  // the two tubes from the pump to the radiator
  [-9, 9].forEach((dy, k) => {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(SX + 43, SY + dy, zt + 28), new THREE.Vector3(SX + 90, SY + dy + 10, zt + 55), new THREE.Vector3(60, 360 + k * 12, 20 + k * 18),
      new THREE.Vector3(150, 395, 30 + k * 30), new THREE.Vector3(186, 412, 30 + k * 30), new THREE.Vector3(186, 424, 30 + k * 30)]);
    cool.add(new THREE.Mesh(new THREE.TubeGeometry(c, 140, 5, 14), new THREE.MeshPhysicalMaterial({ color: 0x0b0c0f, roughness: 0.75, sheen: 1, sheenColor: 0x334 })));
  });
  [-120, 0, 120].forEach((x) => {
    const f = makeFan(rgbTex); f.group.rotation.x = -Math.PI / 2; f.group.position.set(x, 412, RZ); cool.add(f.group);
    updates.push((dt) => (f.rotor.rotation.z -= dt * 8));
  });
  add("cooling", cool, [0, 130, 170]);

  // ---------------- CASE FANS: 3 in front (air in) + 1 at the back (air out) ----------------
  const fans = new THREE.Group();
  [[205.5, 145, 0], [205.5, 268, 0], [205.5, 391, 0], [-207, 380, 20]].forEach(([x, y, z], i) => {
    const f = makeFan(rgbTex); f.group.rotation.y = -Math.PI / 2; f.group.position.set(x, y, z); fans.add(f.group);
    updates.push((dt) => (f.rotor.rotation.z -= dt * (7 + i * 0.4)));
  });
  add("fans", fans, [170, 0, 60]);

  // ---------------- POWER SUPPLY + cables ----------------
  const psu = new THREE.Group();
  const psuMat = new THREE.MeshPhysicalMaterial({ color: 0x1c1f25, metalness: 0.8, roughness: 0.4, clearcoat: 0.5 });
  psu.add(box(140, 86, 150, psuMat, -145, 46, 0));
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(120, 60), new THREE.MeshStandardMaterial({ transparent: true, metalness: 0.4, roughness: 0.4,
    map: labelTex([["STUDYLAB", 24, 70, 76, 800, "#e9edf2"], ["850 W · 80 PLUS GOLD", 26, 150, 40, 600, "#ffd84a"], ["FULLY MODULAR", 26, 205, 30, 500, "#8b96a3"]], { w: 512, h: 256 }) }));
  pl.position.set(-145, 46, 75.1); psu.add(pl);
  const grill = new THREE.Mesh(new THREE.PlaneGeometry(132, 142), new THREE.MeshStandardMaterial({ color: 0x2a2e35, metalness: 0.7, roughness: 0.4, alphaMap: hexAlpha(24, 24), alphaTest: 0.5, side: THREE.DoubleSide }));
  grill.rotation.x = Math.PI / 2; grill.position.set(-145, 2.8, 0); psu.add(grill);
  const pf = makeFan(rgbTex, 120, 15); pf.group.rotation.x = Math.PI / 2; pf.group.position.set(-145, 12, 0); psu.add(pf.group);
  updates.push((dt) => (pf.rotor.rotation.z -= dt * 5));
  psu.add(box(1, 70, 130, MAT.black, -74.4, 46, 0)); // modular panel
  const sockets = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) sockets.push([-73.6, 25 + j * 30, -48 + i * 30]);
  psu.add(instances(new THREE.BoxGeometry(1.5, 12, 22), MAT.plastic, sockets));
  psu.add(box(2, 18, 28, MAT.black, -216, 60, -40), box(3, 10, 12, new THREE.MeshStandardMaterial({ color: 0x8a1c1c }), -217, 60, 10)); // power plug + switch
  const cableMat = new THREE.MeshPhysicalMaterial({ color: 0x0a0b0d, roughness: 0.8, sheen: 1, sheenColor: 0x3a3f4a });
  const cable = (pts, rad) => psu.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 120, rad, 12), cableMat));
  [2, 26].forEach((cx, k) => cable([[cx, 245, 50], [cx, 238, 72], [cx + 25, 175, 86 - k * 6], [cx + 30, 118, 80], [cx + 20, 95, 60 - k * 10], [-73, 55, 30 - k * 30]], 4.2));
  cable([[45, 330, -70], [70, 318, -55], [85, 200, -55], [80, 118, -60], [40, 95, -50], [-73, 70, -30]], 7);
  add("psu", psu, [0, -160, 220]);

  // ---------------- TEMPERED GLASS side panel ----------------
  const glass = new THREE.Group();
  glass.add(box(438, 456, 4, new THREE.MeshPhysicalMaterial({ color: 0x8fa3b8, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.14, depthWrite: false, clearcoat: 1 }), 0, 230, 108));
  const tint = new THREE.MeshStandardMaterial({ color: 0x050607, roughness: 0.3 }); // black printed border
  glass.add(box(438, 14, 0.6, tint, 0, 453, 110.3), box(438, 14, 0.6, tint, 0, 7, 110.3), box(14, 432, 0.6, tint, 212, 230, 110.3), box(14, 432, 0.6, tint, -212, 230, 110.3));
  [[205, 446], [-205, 446], [205, 14], [-205, 14]].forEach(([x, y]) => glass.add(new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 6, 24).rotateX(Math.PI / 2), MAT.nickel).translateX(x).translateY(y).translateZ(113)));
  glass.userData.seeThrough = true; // clicks go through it to the parts behind
  add("glass", glass, [-470, 0, 80]);

  return { root, parts, update: (dt) => updates.forEach((u) => u(dt)) };
}

// Shared helpers for the other model files (pclab-inside.js, pclab-laptop.js).
// Shared materials and textures: never dispose them when one opened part is closed.
export const isShared = (x) => Object.values(MAT).includes(x) || (x && x === hubTexCache);
export const H = { rng, canvasTex, rrect, rectPath, circlePath, extrude, fitTex, instances, drawPCB, rgbTexture, labelTex, MAT, kit, shadows, makeFan, bladeGeo };
