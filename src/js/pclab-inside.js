// pclab-inside.js — "Look inside": single parts opened up into their own pieces, built in code.
// Same rules as pclab-models.js: millimeters, and every builder returns { root, parts, update(dt) }
// where each part has userData.part (name), .es, .info and .dir (how far it moves when you open it).

import * as THREE from "three";
import { H, buildRAM, buildGPU } from "./pclab-models.js";

const { rng, canvasTex, rrect, rectPath, circlePath, extrude, instances, drawPCB, rgbTexture, labelTex, MAT, kit, makeFan } = H;

// =====================================================================
// CPU — a desktop processor (LGA, 45 × 37.5 mm), lying flat
// =====================================================================
export function buildCPU() {
  const { root, parts, add } = kit("CPU");
  const W = 45, D = 37.5;

  // substrate: the small green board that carries the die
  const sub = new THREE.Group();
  const subTex = canvasTex(512, 512, (c, w, h) => drawPCB(c, w, h, { base: ["#1e5a33", "#24683c"], trace: "#3c8f58", pad: "#c9a24f", silk: "#dfe9e2", seed: 5, n: 120 }));
  sub.add(new THREE.Mesh(new THREE.BoxGeometry(W, 1.1, D), new THREE.MeshPhysicalMaterial({ map: subTex, roughness: 0.45, clearcoat: 0.6 })));
  const r = rng(9), caps = [];
  for (let i = 0; i < 60; i++) caps.push([-W / 2 + 2 + r() * (W - 4), 0.75, (r() < 0.5 ? -1 : 1) * (D / 2 - 1.2 - r() * 2.5)]);
  sub.add(instances(new THREE.BoxGeometry(1, 0.4, 0.5), MAT.ceramic, caps));
  // the two side notches that stop you putting it in the wrong way
  [-1, 1].forEach((s) => { const n = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.12, 1.6), MAT.black); n.position.set(s * 8, 0, -D / 2 + 0.7); sub.add(n); });
  add("Substrate", "Sustrato", "A small green circuit board. It connects the tiny wires of the silicon die to the much bigger contacts underneath. The two little cuts on the side are the **key**: the CPU only fits one way.", sub, [0, 0, 0]);

  // contact pads (land grid) underneath
  const pads = [];
  for (let i = 0; i < 42; i++) for (let j = 0; j < 34; j++) {
    const x = -W / 2 + 2.5 + i * 0.97, z = -D / 2 + 2.6 + j * 0.97;
    if (Math.abs(x) < 7 && Math.abs(z) < 5) continue; // empty center, like the real ones
    pads.push([x, -0.6, z]);
  }
  add("Contact pads (LGA)", "Contactos (LGA)", `About **1700** flat gold pads — that's what **LGA1700** means. They touch springy pins in the motherboard socket. Never touch them with your fingers: grease and static can ruin them.`,
    instances(new THREE.CylinderGeometry(0.32, 0.32, 0.1, 6), MAT.gold, pads), [0, -16, 0]);

  // silicon die
  const dieTex = canvasTex(512, 384, (c, w, h) => {
    c.fillStyle = "#1a2433"; c.fillRect(0, 0, w, h);
    const cols = 4, rows = 2, cw = w * 0.62 / cols, ch = h * 0.7 / rows; // 6 big P-cores + 2 blocks of 4 small E-cores
    for (let k = 0; k < 8; k++) {
      const i = k % cols, j = Math.floor(k / cols), e = k >= 6;
      c.fillStyle = e ? "#3a7a8a" : ["#3b5a8a", "#4a6ea3"][(i + j) % 2]; c.fillRect(12 + i * cw, 20 + j * ch, cw - 8, ch - 8);
      c.fillStyle = "#e8eef7"; c.font = "700 20px monospace"; c.fillText(e ? "4 E-CORES" : `P-CORE ${k}`, 20 + i * cw, 50 + j * ch);
    }
    c.fillStyle = "#7a5aa3"; c.fillRect(w * 0.68, 20, w * 0.29, h * 0.7 - 8); c.fillStyle = "#fff"; c.fillText("GPU", w * 0.75, h * 0.35);
    c.fillStyle = "#3a8a6a"; c.fillRect(12, h * 0.78, w - 24, h * 0.18); c.fillStyle = "#fff"; c.fillText("CACHE · MEMORY CONTROLLER", 24, h * 0.88);
  });
  const die = new THREE.Mesh(new THREE.BoxGeometry(20, 0.8, 11), [MAT.silverDie, MAT.silverDie, new THREE.MeshPhysicalMaterial({ map: dieTex, roughness: 0.2, metalness: 0.4, clearcoat: 1 }), MAT.silverDie, MAT.silverDie, MAT.silverDie]);
  die.position.y = 1;
  add("Silicon die", "Chip de silicio", "The real processor: a piece of silicon smaller than a stamp with **billions of transistors**. Here you can see the **cores** (each one runs a task), the built-in graphics and the **cache**, a tiny super-fast memory.", die, [0, 14, 0]);

  // solder thermal material
  const tim = new THREE.Mesh(new THREE.BoxGeometry(20, 0.25, 11), new THREE.MeshStandardMaterial({ color: 0xb8bcc4, metalness: 0.8, roughness: 0.5 }));
  tim.position.y = 1.5;
  add("Thermal material (solder)", "Material térmico (soldadura)", "A thin layer of metal solder between the die and the lid. It moves heat out of the die very fast. (Thermal paste goes **on top** of the lid, under the cooler.)", tim, [0, 26, 0]);

  // integrated heat spreader (the metal lid) with its printed label
  const ihs = new THREE.Group();
  const lidTex = labelTex([["STUDYLAB", 30, 70, 54, 800, "#3a3f47"], ["SL-i5 14600", 30, 140, 40, 600, "#4a5059"], ["6 P-CORES · 8 E-CORES", 30, 200, 30, 500, "#5a6069"], ["3.5 GHz · 125 W", 30, 248, 30, 500, "#5a6069"]],
    { w: 512, h: 320, bg: "#c9ced6", font: "JetBrains Mono, monospace" });
  const top = new THREE.Mesh(extrude(rrect(-16, -14, 32, 28, 2.5), 1.6, 0.4, 16).rotateX(-Math.PI / 2), [new THREE.MeshPhysicalMaterial({ map: lidTex, metalness: 0.9, roughness: 0.25 }), MAT.nickel]);
  top.position.y = 2.6;
  // fix the texture to the top face
  lidTex.repeat.set(1 / 32, 1 / 28); lidTex.offset.set(0.5, 0.5);
  const wings = new THREE.Mesh(new THREE.BoxGeometry(40, 0.8, 20), MAT.nickel); wings.position.y = 1.8;
  ihs.add(top, wings);
  add("Heat spreader (lid)", "Tapa disipadora (IHS)", "The metal lid. It protects the fragile die and spreads its heat over a bigger area, so the cooler can take it away. It also shows the model and speed.", ihs, [0, 42, 0]);

  return { root, parts, update: () => {} };
}

// =====================================================================
// M.2 SSD — 2280 NVMe (22 × 80 mm), lying flat
// =====================================================================
export function buildSSD({ sata = false } = {}) {
  const { root, parts, add } = kit("SSD");
  const W = 80, D = 22;
  const pcb = new THREE.Group();
  const s = rectPath(-W / 2, -D / 2, W, D);
  const shape = new THREE.Shape(s.getPoints());
  shape.holes.push(circlePath(W / 2 - 1.5, 0, 1.6)); // half moon for the screw
  const tex = canvasTex(1024, 288, (c, w, h) => drawPCB(c, w, h, { base: ["#101418", "#151a20"], trace: "#2a3540", pad: "#c9a24f", silk: "#cfd6de", seed: 21, n: 160 }));
  tex.repeat.set(1 / W, 1 / D); tex.offset.set(0.5, 0.5);
  pcb.add(new THREE.Mesh(extrude(shape, 0.8).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.4, clearcoat: 0.6 })));
  const r = rng(4), caps = [];
  for (let i = 0; i < 40; i++) caps.push([-W / 2 + 8 + r() * (W - 14), 0.95, -D / 2 + 1 + r() * (D - 2)]);
  pcb.add(instances(new THREE.BoxGeometry(0.9, 0.35, 0.5), MAT.ceramic, caps));
  add("Circuit board", "Placa", "A thin board, 22 mm wide and 80 mm long — that's what **2280** means. One screw holds it flat on the motherboard.", pcb, [0, 0, 0]);

  // M key edge connector
  const fingers = [];
  for (let i = 0; i < 33; i++) { const z = -D / 2 + 1.6 + i * 0.58; if (z > 5.9 && z < 7.6) continue; if (sata && z > -7.6 && z < -5.9) continue; /* M gap (+ B gap on SATA) */ fingers.push([-W / 2 + 2, 0.82, z], [-W / 2 + 2, -0.02, z]); }
  add(sata ? "Connector (B+M key)" : "Connector (M key)", sata ? "Conector (llaves B+M)" : "Conector (llave M)", sata ? "Gold contacts that slide into the M.2 slot. **Two gaps** (B+M) mean a **SATA** drive: up to about **550 MB/s**. It fits the same slot as NVMe, but it is about 6 times slower." : "Gold contacts that slide into the M.2 slot. One gap (the **M key**) usually means **NVMe** with 4 PCIe lanes — up to **7000 MB/s**, about 13 times a SATA SSD. SATA M.2 drives have **two** gaps (B+M).",
    instances(new THREE.BoxGeometry(3.6, 0.04, 0.35), MAT.gold, fingers), [-24, 0, 0]);

  const chip = (w, d, label, x, sub) => {
    const t = labelTex([[label, 20, 60, 46, 800, "#d7dde4"], [sub, 20, 130, 30, 500, "#8d96a1"]], { w: 512, h: 192, bg: "#16181c", font: "JetBrains Mono, monospace" });
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1.1, d), [MAT.chip, MAT.chip, new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.5, clearcoat: 0.3 }), MAT.chip, MAT.chip, MAT.chip]);
    m.position.set(x, 1.35, 0); return m;
  };
  add("Controller", "Controlador", "The SSD's own little processor. It decides where each piece of data is saved, spreads the wear evenly and fixes errors. It gets warm: that's why some SSDs have a heatsink.", chip(12, 12, "SL-C7", -24, sata ? "SATA III" : "NVMe 2.0"), [0, 16, -6]);
  add("DRAM cache", "Caché DRAM", "A small memory chip that keeps the **map** of where everything is. Without it, a cheaper SSD is slower when it gets full.", chip(8, 10, "D4 1GB", -11, "cache"), [0, 22, 4]);
  const nand = new THREE.Group();
  const cap = sata ? "NAND 256GB" : "NAND 1TB";
  nand.add(chip(15, 14, cap, 5, "TLC"), chip(15, 14, cap, 23, "TLC"));
  add("NAND flash (storage)", "Memoria flash NAND", "Where your files really live. Each chip has hundreds of layers of cells that keep electric charge **even without power** — that's why files don't disappear when you turn the PC off.", nand, [0, 28, 0]);

  const label = new THREE.Mesh(new THREE.BoxGeometry(56, 0.1, 18), new THREE.MeshStandardMaterial({ map: labelTex(sata ? [["STUDYLAB SL-500", 20, 60, 44, 800, "#111"], ["480 GB · SATA · M.2 2280", 20, 130, 30, 600, "#333"]] : [["STUDYLAB SL-990", 20, 60, 44, 800, "#111"], ["2 TB · NVMe Gen4 · M.2 2280", 20, 130, 30, 600, "#333"]], { w: 512, h: 160, bg: "#e9ecef" }), roughness: 0.7 }));
  label.position.set(4, 2.0, 0);
  add("Sticker (and thin heatsink)", "Etiqueta", "The sticker has the model and capacity. It often has a copper layer inside that spreads the heat a little.", label, [0, 40, 0]);
  return { root, parts, update: () => {} };
}

// =====================================================================
// POWER SUPPLY (PSU) — 150 × 86 × 160 mm ATX, fan on top
// =====================================================================
export function buildPSU() {
  const { root, parts, add } = kit("PSU");
  const W = 150, Hh = 86, D = 160;
  const steel = new THREE.MeshPhysicalMaterial({ color: 0x16181c, metalness: 0.6, roughness: 0.45, clearcoat: 0.3 });

  const shell = new THREE.Group();
  const side = (w, h, x, y, z, ry = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 1.2), steel); m.position.set(x, y, z); m.rotation.y = ry; shell.add(m); };
  side(W, Hh, 0, Hh / 2, D / 2); side(W, Hh, 0, Hh / 2, -D / 2); side(D, Hh, -W / 2, Hh / 2, 0, Math.PI / 2); side(D, Hh, W / 2, Hh / 2, 0, Math.PI / 2);
  const topShape = rectPath(-W / 2, -D / 2, W, D); const ts = new THREE.Shape(topShape.getPoints()); ts.holes.push(circlePath(0, 0, 62));
  const topM = new THREE.Mesh(extrude(ts, 1.2).rotateX(-Math.PI / 2), steel); topM.position.y = Hh; shell.add(topM);
  const grill = new THREE.Mesh(new THREE.TorusGeometry(62, 1, 6, 48).rotateX(Math.PI / 2), MAT.gun); grill.position.y = Hh + 1; shell.add(grill);
  const sticker = new THREE.Mesh(new THREE.PlaneGeometry(90, 60), new THREE.MeshStandardMaterial({ map: labelTex([["STUDYLAB", 20, 50, 46, 800, "#e9edf2"], ["850 W · 80 PLUS GOLD", 20, 110, 30, 600, "#e8c35a"], ["AC 100-240V ~ 50/60Hz", 20, 160, 24, 500, "#9aa3ad"], ["DANGER: high voltage inside", 20, 205, 24, 700, "#ff6b6b"]], { w: 512, h: 256, bg: "#14161b" }) }));
  sticker.position.set(0, Hh / 2, D / 2 + 0.7); shell.add(sticker);
  add("Steel case", "Carcasa de acero", "The metal box. It blocks electrical noise and keeps fingers away: inside, the big capacitor can hold a **dangerous charge even when unplugged**. Never open a PSU.", shell, [0, 210, 0]);

  const fan = makeFan(null, 120, 25);
  fan.group.rotation.x = -Math.PI / 2; fan.group.position.y = Hh - 14;
  add("Fan (120 mm)", "Ventilador", "Pulls cool air in and pushes the heat out the back. Many PSUs stop the fan completely when the load is low, so they're silent.", fan.group, [0, 140, 0]);

  const board = new THREE.Group();
  const pcbTex = canvasTex(512, 512, (c, w, h) => drawPCB(c, w, h, { base: ["#6b5a2a", "#7a6832"], trace: "#a08b4a", pad: "#c9a24f", silk: "#f0ead8", seed: 31, n: 90 }));
  board.add(new THREE.Mesh(new THREE.BoxGeometry(W - 8, 1.6, D - 10), new THREE.MeshStandardMaterial({ map: pcbTex, roughness: 0.6 })));
  board.position.y = 4;
  add("Main circuit board", "Placa principal", "Holds everything else. It switches the power on and off **tens of thousands of times per second** — that's how a small PSU can convert so much energy.", board, [0, 0, 0]);

  const trafo = new THREE.Group();
  const core = new THREE.Mesh(new THREE.BoxGeometry(28, 30, 22), new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.7 }));
  const coil = new THREE.Mesh(new THREE.CylinderGeometry(13, 13, 18, 32), new THREE.MeshStandardMaterial({ color: 0xe8c35a, roughness: 0.5 })); coil.rotation.z = Math.PI / 2;
  trafo.add(core, coil); trafo.position.set(5, 21, 10);
  add("Transformer", "Transformador", "Turns the high voltage into **12 V** — what the CPU and GPU use most. Small converters then make the **5 V** and **3.3 V**. It works at high frequency, that's why it is so small. It also separates the wall power from the parts, for safety.", trafo, [0, 50, 40]);

  const cap = new THREE.Group();
  const can = new THREE.Mesh(new THREE.CylinderGeometry(15, 15, 40, 32), new THREE.MeshStandardMaterial({ color: 0x1d2a4a, roughness: 0.4 }));
  const capTop = new THREE.Mesh(new THREE.CylinderGeometry(15.2, 15.2, 1, 32), MAT.alu); capTop.position.y = 20.5;
  cap.add(can, capTop); cap.position.set(-45, 25, 35);
  add("Big capacitor", "Capacitor principal", "A can that stores energy to smooth the power. It can stay charged **for minutes after you unplug** the PSU — the main reason you never open one.", cap, [-50, 50, 40]);

  const sinks = new THREE.Group();
  [-40, 40].forEach((z) => {
    const fins = []; for (let i = 0; i < 14; i++) fins.push([-W / 2 + 25 + i * 3.4, 0, 0]);
    const g = instances(new THREE.BoxGeometry(1.2, 34, 30), MAT.alu, fins); g.position.set(0, 22, z); sinks.add(g);
  });
  add("Heatsinks", "Disipadores", "Aluminum fins on the transistors that do the switching. They heat up, and the fan blows the heat away.", sinks, [0, 30, -60]);

  const inlet = new THREE.Group();
  const plug = new THREE.Mesh(new THREE.BoxGeometry(2, 22, 28), MAT.black); plug.position.set(-W / 2 - 1, 40, -40);
  const sw = new THREE.Mesh(new THREE.BoxGeometry(3, 14, 9), new THREE.MeshStandardMaterial({ color: 0x0c0d10 })); sw.position.set(-W / 2 - 1.5, 40, -8);
  inlet.add(plug, sw);
  add("Power socket and switch", "Enchufe y botón", "The cable from the wall goes here. The **I/O switch** cuts the power completely: switch it to **O** before working inside a PC.", inlet, [-60, 0, 0]);

  const mods = new THREE.Group();
  for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(2, 12, 18), MAT.black); m.position.set(W / 2 + 1, 25 + (i % 2) * 22, -55 + Math.floor(i / 2) * 32); mods.add(m); }
  add("Modular connectors", "Conectores modulares", "Here you plug in only the cables you need: **24-pin** for the motherboard, **8-pin** for the CPU and GPU, **SATA** for drives. Fewer cables = better air flow.", mods, [60, 0, 0]);
  return { root, parts, update: (dt) => { fan.rotor.rotation.z -= dt * 6; } };
}

// =====================================================================
// CASE FAN — 120 mm, opened up
// =====================================================================
export function buildFanDetail() {
  const { root, parts, add } = kit("Fan");
  const rgbTex = rgbTexture();
  const fan = makeFan(rgbTex, 120, 25);
  // makeFan returns one group; split it so each piece can be opened
  const frame = new THREE.Group(), ring = new THREE.Group();
  [...fan.group.children].forEach((c) => {
    if (c === fan.rotor) return;
    if (c.geometry?.type === "TorusGeometry") ring.add(c); else frame.add(c);
  });
  add("Frame", "Marco", "The square plastic frame with four screw holes. 120 mm is the most common size. The arrow on the side shows which way the air goes.", frame, [0, 0, -40]);
  add("RGB ring", "Anillo RGB", "Small LEDs that change color. They are only for looks — they don't move any air.", ring, [0, 0, 70]);
  add("Blades (rotor)", "Aspas (rotor)", "Nine curved blades. Their shape pushes air from the front to the back. More speed (RPM) = more air, but also more noise.", fan.rotor, [0, 0, 40]);

  const motor = new THREE.Group();
  const stator = new THREE.Mesh(new THREE.CylinderGeometry(10, 10, 8, 24).rotateX(Math.PI / 2), MAT.gun);
  const coils = []; for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; coils.push([Math.cos(a) * 7, Math.sin(a) * 7, 0]); }
  motor.add(stator, instances(new THREE.CylinderGeometry(3, 3, 9, 16).rotateX(Math.PI / 2), MAT.copper, coils));
  const chipM = new THREE.Mesh(new THREE.BoxGeometry(5, 5, 1), MAT.chip); chipM.position.set(0, -14, 0); motor.add(chipM);
  add("Motor (copper coils)", "Motor (bobinas de cobre)", "Copper coils become magnets when current flows. A tiny chip switches them one after another, so the magnet ring in the hub keeps turning. No brushes: it lasts years.", motor, [0, 0, -12]);

  const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(45, -45, -10), new THREE.Vector3(70, -70, -10), new THREE.Vector3(95, -60, -10)]), 20, 1.4, 8), MAT.black);
  const plug = new THREE.Mesh(new THREE.BoxGeometry(8, 4, 5), MAT.black); plug.position.set(98, -60, -10);
  const cab = new THREE.Group(); cab.add(cable, plug);
  add("4-pin PWM cable", "Cable PWM de 4 pines", "Power, ground, a **speed sensor** and a **PWM** wire. Through PWM the motherboard tells the fan how fast to spin, so it's quiet when the PC is cool.", cab, [30, -20, 0]);
  return { root, parts, update: (dt) => { fan.rotor.rotation.z -= dt * 4; rgbTex.offset.x = (rgbTex.offset.x + dt * 0.15) % 1; } };
}

// Which parts can be opened, and how. Keys are part ids from pclab-parts.js.
export const INSIDE = {
  ram: { title: "Inside a RAM stick", build: buildRAM },
  gpu: { title: "Inside a graphics card", build: buildGPU },
  cpu: { title: "Inside a processor", build: buildCPU },
  ssd: { title: "Inside an M.2 SSD", build: buildSSD },
  psu: { title: "Inside a power supply", build: buildPSU },
  fans: { title: "Inside a case fan", build: buildFanDetail },
};

// =====================================================================
// LAPTOP PARTS — the ones you can see inside the student's 14-inch laptop
// =====================================================================

// Laptop battery: 3 flat cells in series + protection board, 190 × 7 × 62 mm
export function buildLaptopBattery() {
  const { root, parts, add } = kit("LaptopBattery");
  const W = 190, D = 62;
  const shellMat = new THREE.MeshStandardMaterial({ color: 0x1b1d22, roughness: 0.7 });
  const cover = new THREE.Mesh(new THREE.BoxGeometry(W, 0.8, D), shellMat); cover.position.y = 7.2;
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(110, 40), new THREE.MeshStandardMaterial({ map: labelTex([["Li-ion battery", 20, 56, 40, 800, "#e9edf2"], ["11.55 V · 4330 mAh · 50 Wh", 20, 112, 28, 600, "#9aa3ad"], ["Do not puncture · keep away from heat", 20, 160, 22, 600, "#ff8a8a"]], { w: 512, h: 192, bg: "#1b1d22" }) }));
  lab.rotation.x = -Math.PI / 2; lab.position.set(-20, 0.45, 0); cover.add(lab);
  add("Cover and label", "Cubierta y etiqueta", "A thin plastic shell. The label says the important numbers: **11.55 V** × **4330 mAh** ≈ **50 Wh**. Wh is the real size of the tank: how much energy it holds.", cover, [0, 60, 0]);

  const cells = new THREE.Group();
  const cellMat = new THREE.MeshStandardMaterial({ color: 0xb8bcc2, metalness: 0.5, roughness: 0.35 });
  [-62, -2, 58].forEach((x) => {
    const c = new THREE.Mesh(new THREE.BoxGeometry(56, 5.6, 58), cellMat); c.position.set(x, 3.6, 0); cells.add(c);
    const tab = new THREE.Mesh(new THREE.BoxGeometry(4, 0.3, 6), MAT.alu); tab.position.set(x + 20, 3.6, -31); cells.add(tab);
    const tab2 = tab.clone(); tab2.position.x = x - 20; cells.add(tab2);
  });
  const strip = new THREE.Mesh(new THREE.BoxGeometry(150, 0.3, 4), MAT.copper); strip.position.set(-4, 3.6, -33); cells.add(strip);
  add("3 lithium-ion cells", "3 celdas de litio", "Three flat **pouch cells** of about **3.85 V** each. They are joined in **series** (one after another), so their voltages add up: 3 × 3.85 V ≈ **11.55 V**.\n\nA cell that **swells** (puffs up) is damaged: stop using it and never puncture it — it can catch fire.", cells, [0, 25, 0]);

  const bms = new THREE.Group();
  const bTex = canvasTex(512, 128, (c, w, h) => drawPCB(c, w, h, { base: ["#123b2a", "#174a34"], trace: "#2a7a52", pad: "#c9a24f", silk: "#dce8e0", seed: 12, n: 50 }));
  bms.add(new THREE.Mesh(new THREE.BoxGeometry(70, 1, 8), new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.5 })));
  [-20, -6, 8, 22].forEach((x, k) => { const ch = new THREE.Mesh(new THREE.BoxGeometry(k === 0 ? 6 : 3.5, 0.9, 4), MAT.chip); ch.position.set(x, 0.9, 0); bms.add(ch); });
  bms.position.set(-10, 3.6, -38);
  add("Protection board (BMS)", "Tarjeta de protección (BMS)", "The battery's brain (**Battery Management System**). It checks every cell's voltage and temperature, cuts the power if something goes wrong, and counts the charge cycles.\n\nIt is also what tells Windows the **%** you see on the screen.", bms, [0, 18, -30]);

  const con = new THREE.Group();
  const flat = new THREE.Mesh(new THREE.BoxGeometry(12, 0.4, 26), new THREE.MeshStandardMaterial({ color: 0xc98a2a, roughness: 0.6 })); flat.position.set(0, 0, -13); con.add(flat);
  const plug = new THREE.Mesh(new THREE.BoxGeometry(16, 3, 5), MAT.black); plug.position.set(0, 1, -27); con.add(plug);
  con.position.set(40, 3.6, -38);
  add("Connector to the motherboard", "Conector a la tarjeta madre", "A flat cable and plug. When technicians open a laptop, this is the **first thing they disconnect**, so no part inside has power while they work.", con, [30, 8, -45]);
  return { root, parts, update: () => {} };
}

// Laptop RAM: DDR4 SO-DIMM, 69.6 × 30 mm, lying flat, contacts toward +z
export function buildSODIMM() {
  const { root, parts, add } = kit("SODIMM");
  const W = 69.6, D = 30;
  const sh = new THREE.Shape();
  sh.moveTo(-W / 2, -D / 2); sh.lineTo(4.2, -D / 2); sh.lineTo(4.2, -D / 2 + 3); sh.lineTo(5.8, -D / 2 + 3); sh.lineTo(5.8, -D / 2); sh.lineTo(W / 2, -D / 2);
  sh.lineTo(W / 2, 1); sh.absarc(W / 2, 3, 2, -Math.PI / 2, Math.PI / 2, true); sh.lineTo(W / 2, D / 2);
  sh.lineTo(-W / 2, D / 2); sh.lineTo(-W / 2, 5); sh.absarc(-W / 2, 3, 2, Math.PI / 2, -Math.PI / 2, true); sh.lineTo(-W / 2, -D / 2);
  const tex = canvasTex(1024, 448, (c, w, h) => drawPCB(c, w, h, { base: ["#123b2a", "#174a34"], trace: "#2a7a52", pad: "#c9a24f", silk: "#dce8e0", seed: 61, n: 140 }));
  tex.repeat.set(1 / W, 1 / D); tex.offset.set(0.5, 0.5);
  const pcb = new THREE.Mesh(extrude(sh, 1.2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 }));
  add("Circuit board and notches", "Placa y muescas", "A short board: **69.6 mm**, about half a desktop stick. The small gap between the gold contacts is the **key** (it only fits one way, and only in a DDR4 slot). The two half-moons on the sides are where the **clips** hold it down.", pcb, [0, 0, 0]);

  const pins = [];
  for (let i = 0; i < 65; i++) { const x = -W / 2 + 2 + i * 1.0; if (x > 3.8 && x < 6.2) continue; pins.push([x, 1.22, D / 2 - 2], [x, -0.02, D / 2 - 2]); }
  add("260 gold contacts", "260 contactos dorados", "**130 on each side** (260 in total). They carry the data, the addresses and the power between the stick and the motherboard. Dirty contacts are a common reason a laptop won't start: a clean eraser fixes it.", instances(new THREE.BoxGeometry(0.5, 0.04, 3.6), MAT.gold, pins), [0, -10, 18]);

  const chips = new THREE.Group();
  const cTex = labelTex([["DDR4", 20, 70, 56, 800, "#d7dde4"], ["8Gb · 2400", 20, 140, 36, 500, "#8d96a1"]], { w: 384, h: 192, bg: "#16181c", font: "JetBrains Mono, monospace" });
  const cMat = new THREE.MeshStandardMaterial({ map: cTex, roughness: 0.5 });
  [-24, -8, 8, 24].forEach((x) => { const m = new THREE.Mesh(new THREE.BoxGeometry(11, 1, 9), [MAT.chip, MAT.chip, cMat, MAT.chip, MAT.chip, MAT.chip]); m.position.set(x, 1.7, -3); chips.add(m); });
  add("Memory chips", "Chips de memoria", "Each black chip holds **8 gigabits = 1 GB**. This stick has 4 on top and 4 underneath: 8 × 1 GB = **8 GB**.\n\nRAM forgets everything when the power goes off — that's why unsaved work is lost if the battery dies.", chips, [0, 14, -4]);

  const spd = new THREE.Mesh(new THREE.BoxGeometry(3, 0.8, 2), MAT.chip); spd.position.set(-12, 1.6, 9);
  add("SPD chip", "Chip SPD", "A tiny chip with the stick's **ID card**: its size, speed and timings. When the laptop turns on, it reads this chip to know how to use the memory.", spd, [-10, 22, 10]);

  const label = new THREE.Mesh(new THREE.BoxGeometry(50, 0.1, 12), new THREE.MeshStandardMaterial({ map: labelTex([["8GB 1Rx8 PC4-2400T", 20, 60, 40, 800, "#111"], ["SO-DIMM · 1.2 V", 20, 120, 28, 600, "#333"]], { w: 512, h: 160, bg: "#e9ecef" }), roughness: 0.7 }));
  label.position.set(0, 2.3, -3);
  add("Label", "Etiqueta", "**PC4-2400** = DDR4 at 2400 MT/s. **1.2 V** is its voltage. When you buy more RAM, copy these numbers so the new stick matches.", label, [0, 32, -4]);
  return { root, parts, update: () => {} };
}

// Wi-Fi card: M.2 2230 (22 × 30 mm), contacts toward -x
export function buildWifiCard() {
  const { root, parts, add } = kit("WifiCard");
  const W = 30, D = 22;
  const tex = canvasTex(512, 384, (c, w, h) => drawPCB(c, w, h, { base: ["#101418", "#151a20"], trace: "#2a3540", pad: "#c9a24f", silk: "#cfd6de", seed: 77, n: 70 }));
  const sh = new THREE.Shape(rectPath(-W / 2, -D / 2, W, D).getPoints());
  sh.holes.push(circlePath(W / 2 - 1.5, 0, 1.6));
  tex.repeat.set(1 / W, 1 / D); tex.offset.set(0.5, 0.5);
  add("Circuit board", "Placa", "A tiny board: **22 mm wide, 30 mm long** (that's **2230**). One screw holds it in its M.2 slot.", new THREE.Mesh(extrude(sh, 0.8).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 })), [0, 0, 0]);

  const pins = [];
  for (let i = 0; i < 34; i++) { const z = -D / 2 + 1.4 + i * 0.58; if ((z > -5.2 && z < -3.6) || (z > 3.6 && z < 5.2)) continue; pins.push([-W / 2 + 1.8, 0.82, z], [-W / 2 + 1.8, -0.02, z]); }
  add("Connector (A+E key)", "Conector (llaves A+E)", "Two gaps (**A+E key**): the shape used by Wi-Fi cards, so you can't put one in an SSD slot by mistake. Through it pass the data (PCIe) for Wi-Fi and USB for Bluetooth.", instances(new THREE.BoxGeometry(3.4, 0.04, 0.35), MAT.gold, pins), [-18, 0, 0]);

  const chip = new THREE.Mesh(new THREE.BoxGeometry(9, 1, 9), [MAT.chip, MAT.chip, new THREE.MeshStandardMaterial({ map: labelTex([["WIFI", 20, 70, 52, 800, "#d7dde4"], ["AC · BT", 20, 140, 36, 500, "#8d96a1"]], { w: 256, h: 192, bg: "#16181c", font: "JetBrains Mono, monospace" }) }), MAT.chip, MAT.chip, MAT.chip]);
  chip.position.set(-1, 1.3, -1);
  add("Radio chip", "Chip de radio", "Turns **data into radio waves** and back. It talks to the router at **2.4 GHz** or **5 GHz** and also does **Bluetooth** (for wireless headphones or a mouse).", chip, [0, 14, 0]);

  const shield = new THREE.Mesh(new THREE.BoxGeometry(18, 1.6, 17), new THREE.MeshStandardMaterial({ color: 0xc4c8ce, metalness: 0.85, roughness: 0.3 }));
  shield.position.set(0, 1.7, -0.5);
  add("Metal shield", "Blindaje metálico", "A thin metal lid over the chip. It keeps the card's radio noise from disturbing other parts — and theirs from disturbing it.", shield, [0, 28, 0]);

  const conns = new THREE.Group(), wires = new THREE.Group();
  [[-5, "MAIN", 0xd9d9d9], [5, "AUX", 0x222222]].forEach(([z, , col]) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 1, 16), MAT.gold); c.position.set(11, 1.3, z); conns.add(c);
    const wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(11, 2.2, z), new THREE.Vector3(18, 4, z * 1.5), new THREE.Vector3(40, 6, z * 2.5)]), 20, 0.6, 8), new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 }));
    wires.add(wire);
  });
  add("Antenna connectors (MAIN / AUX)", "Conectores de antena", "Two tiny round sockets marked **MAIN** and **AUX**. Two antennas = the card can send and receive on two paths at once (**2×2 MIMO**): faster and steadier.", conns, [8, 8, 0]);
  add("Antenna wires", "Cables de antena", "Thin cables that run through the hinge up to the antennas at the top of the screen. They just **snap on** — but gently: they break easily.", wires, [20, 4, 0]);
  return { root, parts, update: () => {} };
}

// Laptop parts that can be opened. Keys are part ids from LAPTOP_PARTS.
export const LAPTOP_INSIDE = {
  battery: { title: "Inside the laptop battery", build: buildLaptopBattery },
  ram: { title: "Inside a laptop RAM stick", build: buildSODIMM },
  wifi: { title: "Inside the Wi-Fi card", build: buildWifiCard },
  ssd: { title: "Inside a SATA M.2 SSD", build: () => buildSSD({ sata: true }) },
};
