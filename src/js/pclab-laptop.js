// pclab-laptop.js — a 14-inch business laptop built in code (like the student's own: 326 × 234 × 18 mm).
// World axes (mm): x = width (right side +x), y = up, z = depth (front +z). Base sits on y = 0.
// Part ids match LAPTOP_PARTS in pclab-parts.js. Ports carry userData.port (ids in PORTS).
// Also builds a charger and a Wi-Fi router for the "How it works" mode (charging and internet).

import * as THREE from "three";
import { H } from "./pclab-models.js";

const { rng, canvasTex, rrect, extrude, instances, drawPCB, labelTex, MAT } = H;

export function buildLaptop() {
  const root = new THREE.Group(); root.name = "Laptop";
  const parts = [], ports = [], updates = [];
  const add = (id, obj, dir) => { obj.userData = { ...obj.userData, id, dir: new THREE.Vector3(...dir), rest: obj.position.clone() }; root.add(obj); parts.push(obj); return obj; };
  const W = 326, D = 234, T = 18;
  const alu = new THREE.MeshStandardMaterial({ color: 0xb9bec6, metalness: 0.85, roughness: 0.36 }); // Standard, not Physical: cheaper for a UHD 620
  const aluDark = new THREE.MeshStandardMaterial({ color: 0x8e949d, metalness: 0.85, roughness: 0.42 });
  const portBlack = new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.9 });

  // ---------------- top cover: keyboard deck with palm rest, touchpad and side walls ----------------
  const deck = new THREE.Group();
  const top = new THREE.Mesh(extrude(rrect(-W / 2, -D / 2, W, D, 9), 2, 0.6, 16).rotateX(-Math.PI / 2), alu);
  top.position.y = T - 2; deck.add(top);
  const wall = (w, h, x, z, ry) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 1.4), alu); m.position.set(x, h / 2 + 1.5, z); m.rotation.y = ry; deck.add(m); };
  wall(W - 18, T - 3.5, 0, D / 2 - 0.7, 0); wall(W - 18, T - 3.5, 0, -D / 2 + 0.7, 0);
  wall(D - 18, T - 3.5, W / 2 - 0.7, 0, Math.PI / 2); wall(D - 18, T - 3.5, -W / 2 + 0.7, 0, Math.PI / 2);
  // keyboard: 6 rows of keys
  const keyCap = new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.6 });
  const keys = [], kw = 15.5, gap = 3.4, kz0 = -78;
  const rows = [[15, 1], [14, 1], [13, 1], [13, 1], [12, 1]];
  rows.forEach(([n], r) => { const total = n * kw + (n - 1) * gap; for (let i = 0; i < n; i++) keys.push([-total / 2 + kw / 2 + i * (kw + gap), T + 0.6, kz0 + 12 + r * (kw + gap)]); });
  keys.push([0, T + 0.6, kz0 + 12 + 5 * (kw + gap)]); // the space bar is drawn as one more key, scaled below
  const keyGeo = new THREE.BoxGeometry(kw, 1.6, kw);
  deck.add(instances(keyGeo, keyCap, keys.slice(0, -1)));
  const space = new THREE.Mesh(new THREE.BoxGeometry(95, 1.6, kw), keyCap); space.position.set(0, T + 0.6, kz0 + 12 + 5 * (kw + gap)); deck.add(space);
  const fRow = []; for (let i = 0; i < 16; i++) fRow.push([-142 + i * 19, T + 0.8, kz0 - 6]); // tops level with the other keys
  deck.add(instances(new THREE.BoxGeometry(16, 1.2, 9), keyCap, fRow));
  // letters on the keys: one see-through picture laid on top of the whole keyboard
  const KB = { x0: -152, x1: 152, z0: kz0 - 12, z1: kz0 + 12 + 5 * (kw + gap) + kw / 2 + 2 };
  const LEG = [
    ["`", "1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "-", "=", "⌫", "Del"],
    ["Tab", "Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P", "[", "]", "\\"],
    ["Caps", "A", "S", "D", "F", "G", "H", "J", "K", "L", ";", "'", "Enter"],
    ["Shift", "Z", "X", "C", "V", "B", "N", "M", ",", ".", "/", "Shift", "↑"],
    ["Ctrl", "Fn", "⊞", "Alt", "", "", "", "", "Alt", "Ctrl", "←", "↓"],
  ];
  const FKEYS = ["Esc", "F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9", "F10", "F11", "F12", "Home", "End", "Ins"];
  const legTex = canvasTex(2048, 512, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    const px = (x) => ((x - KB.x0) / (KB.x1 - KB.x0)) * w, pz = (z) => ((z - KB.z0) / (KB.z1 - KB.z0)) * h;
    c.fillStyle = "#ffffff"; c.textAlign = "center"; c.textBaseline = "middle";
    let k = 0;
    LEG.forEach((row, r) => row.forEach((t) => { const [x, , z] = keys[k++]; c.font = `700 ${t.length > 2 ? 20 : 34}px Space Grotesk, sans-serif`; c.fillText(t, px(x), pz(z)); }));
    c.font = "700 18px Space Grotesk, sans-serif"; FKEYS.forEach((t, i) => c.fillText(t, px(fRow[i][0]), pz(fRow[i][2])));
  });

  const legend = new THREE.Mesh(new THREE.PlaneGeometry(KB.x1 - KB.x0, KB.z1 - KB.z0), new THREE.MeshBasicMaterial({ map: legTex, transparent: true, depthWrite: false }));
  legend.rotation.x = -Math.PI / 2; legend.position.set((KB.x0 + KB.x1) / 2, T + 1.43, (KB.z0 + KB.z1) / 2); deck.add(legend);
  // the red pointing stick between G, H and B
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 2.4, 16), new THREE.MeshStandardMaterial({ color: 0xc8202a, roughness: 0.9 }));
  stick.position.set(-1, T + 1.0, kz0 + 12 + 2.5 * (kw + gap)); deck.add(stick);
  const pad = new THREE.Mesh(new THREE.BoxGeometry(108, 0.6, 58), new THREE.MeshStandardMaterial({ color: 0x9da3ab, metalness: 0.6, roughness: 0.22 }));
  pad.position.set(0, T + 0.05, 72); deck.add(pad);
  const pointBtns = new THREE.Mesh(new THREE.BoxGeometry(108, 0.8, 9), keyCap); pointBtns.position.set(0, T + 0.2, 37); deck.add(pointBtns);
  const grill = []; for (let i = 0; i < 46; i++) grill.push([-145 + (i % 2) * 290, T + 0.1, -95 + Math.floor(i / 2) * 2.4]);
  deck.add(instances(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 6), portBlack, grill));
  const powerBtn = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 0.8, 20), new THREE.MeshStandardMaterial({ color: 0x202226, emissive: 0xffffff, emissiveIntensity: 0.15 }));
  powerBtn.position.set(140, T + 0.3, -104); deck.add(powerBtn);
  add("deck", deck, [0, 170, 0]);

  // ---------------- display (lid), opened about 110 degrees ----------------
  const display = new THREE.Group();
  const lid = new THREE.Group(); lid.position.set(0, T, -D / 2 + 4);
  const LH = 222;
  const back = new THREE.Mesh(extrude(rrect(-W / 2, 0, W, LH, 9), 4, 0.6, 16), alu); back.position.z = -4; lid.add(back);
  const bezel = new THREE.Mesh(new THREE.BoxGeometry(W - 4, LH - 4, 0.6), new THREE.MeshStandardMaterial({ color: 0x0a0b0d, roughness: 0.4 })); bezel.position.set(0, LH / 2, 0.5); lid.add(bezel);
  const screenCanvas = document.createElement("canvas"); screenCanvas.width = 512; screenCanvas.height = 288; // drawn at half size: less to upload while charging
  const screenTex = new THREE.CanvasTexture(screenCanvas); screenTex.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(W - 22, (W - 22) * 9 / 16), new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }));
  screen.position.set(0, LH / 2 + 4, 0.85); lid.add(screen);
  const cam = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.5, 16).rotateX(Math.PI / 2), MAT.nickel); cam.position.set(0, LH - 6, 0.9); lid.add(cam);
  // two Wi-Fi antennas hide at the top of the lid
  const antMat = new THREE.MeshStandardMaterial({ color: 0x8a6a2a, metalness: 0.7, roughness: 0.4 });
  [-60, 60].forEach((x) => { const a = new THREE.Mesh(new THREE.BoxGeometry(34, 6, 0.3), antMat); a.position.set(x, LH - 4, -0.6); a.userData.antenna = true; lid.add(a); });
  const hinge = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, W - 60, 24).rotateZ(Math.PI / 2), aluDark); hinge.position.set(0, 0, -2); lid.add(hinge);
  lid.rotation.x = -0.33;
  display.add(lid);
  add("display", display, [0, 120, -170]);

  // ---------------- motherboard (CPU soldered on it) with the ports on its edges ----------------
  const board = new THREE.Group();
  const bShape = new THREE.Shape();
  bShape.moveTo(-150, -100); bShape.lineTo(150, -100); bShape.lineTo(150, 15); bShape.lineTo(30, 15); bShape.lineTo(30, -20); bShape.lineTo(-150, -20); bShape.lineTo(-150, -100);
  const bTex = canvasTex(1024, 512, (c, w, h) => drawPCB(c, w, h, { base: ["#123b2a", "#174a34"], trace: "#2a7a52", pad: "#c9a24f", silk: "#dce8e0", seed: 44, n: 260, texts: [["BOARD 83B2  ·  REV A", 0.06, 0.12, 0.05]] }));
  bTex.repeat.set(1 / 300, 1 / 115); bTex.offset.set(0.5, 100 / 115);
  board.add(new THREE.Mesh(extrude(bShape, 1.2).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ map: bTex, roughness: 0.45, clearcoat: 0.5 })));
  // CPU (BGA, soldered) — the die shows under the cooler
  const cpuLabel = labelTex([["CPU", 20, 60, 44, 800, "#cfd5dc"], ["Core i5-8250U", 20, 120, 32, 600, "#cfd5dc"]], { w: 512, h: 160, bg: "#123b2a" });
  const cpuSub = new THREE.Mesh(new THREE.BoxGeometry(42, 1.2, 24), [MAT.substrate, MAT.substrate, new THREE.MeshStandardMaterial({ map: cpuLabel }), MAT.substrate, MAT.substrate, MAT.substrate]);
  cpuSub.position.set(-40, 1.8, -55); board.add(cpuSub);
  const die = new THREE.Mesh(new THREE.BoxGeometry(12, 0.8, 9), MAT.silverDie); die.position.set(-46, 2.8, -55); board.add(die);
  const r = rng(12), smd = [];
  for (let i = 0; i < 160; i++) smd.push([-145 + r() * 290, 1.6, -97 + r() * 75]);
  board.add(instances(new THREE.BoxGeometry(1.2, 0.5, 0.7), MAT.ceramic, smd));
  // power parts next to the CPU (inductors), small chips and the clock battery
  board.add(instances(new THREE.BoxGeometry(5.5, 3, 5.5), MAT.nickel, [[-72, 2.6, -40], [-72, 2.6, -48], [-72, 2.6, -56], [-72, 2.6, -64]]));
  board.add(instances(new THREE.BoxGeometry(6, 0.9, 6), MAT.chip, [[10, 1.9, -82], [24, 1.9, -82], [-110, 1.9, -30], [120, 1.9, -30]]));
  const coin = new THREE.Mesh(new THREE.CylinderGeometry(8, 8, 2.4, 28), MAT.nickel); coin.position.set(110, 2.4, -62); board.add(coin); // keeps the clock running when the laptop is off
  // RAM slots (two SO-DIMM sockets stacked) and the M.2 slots
  const sock = new THREE.Mesh(new THREE.BoxGeometry(72, 4, 6), MAT.black); sock.position.set(70, 2.5, -88); board.add(sock);
  const m2 = new THREE.Mesh(new THREE.BoxGeometry(6, 2.5, 22), MAT.black); m2.position.set(-142, 2, -40); board.add(m2);
  // ---- ports: soldered on the board, flush with the side walls ----
  const hitMat = new THREE.MeshBasicMaterial();
  const port = (id, geo, mat, x, y, z) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.userData.port = id; board.add(m); ports.push(m);
    geo.computeBoundingBox(); const sz = geo.boundingBox.getSize(new THREE.Vector3());
    const hit = new THREE.Mesh(new THREE.BoxGeometry(16, Math.max(16, sz.y + 8), Math.max(16, sz.z + 8)), hitMat); // ports are tiny: a bigger, invisible target
    hit.visible = false; hit.layers.set(1); hit.userData.port = id; m.add(hit);
    return m;
  };
  const RX = W / 2 - 0.2, LX = -W / 2 + 0.2;
  // right side, back to front
  port("power", new THREE.CylinderGeometry(2.6, 2.6, 4, 20).rotateZ(Math.PI / 2), portBlack, RX, 8, -92);
  port("usbc", extrude(rrect(-4.4, -1.6, 8.8, 3.2, 1.5), 4).rotateY(Math.PI / 2), portBlack, RX - 4, 8, -74);
  port("hdmi", extrude((() => { const s = new THREE.Shape(); s.moveTo(-7.5, 2.3); s.lineTo(7.5, 2.3); s.lineTo(7.5, -0.5); s.lineTo(5.5, -2.3); s.lineTo(-5.5, -2.3); s.lineTo(-7.5, -0.5); s.lineTo(-7.5, 2.3); return s; })(), 4).rotateY(Math.PI / 2), portBlack, RX - 4, 8.5, -50);
  port("usba", new THREE.BoxGeometry(4, 5, 12.5), portBlack, RX - 1.6, 8.5, -28);
  port("rj45", new THREE.BoxGeometry(4, 11, 14), portBlack, RX - 1.6, 8, -2);
  port("dock", new THREE.BoxGeometry(4, 3, 30), portBlack, RX - 1.6, 4, 30);
  port("audio", new THREE.CylinderGeometry(1.8, 1.8, 4, 16).rotateZ(Math.PI / 2), portBlack, RX, 8.5, 62);
  // left side
  port("lock", new THREE.BoxGeometry(4, 3.2, 7), portBlack, LX + 1.6, 8.5, -88);
  port("usba2", new THREE.BoxGeometry(4, 5, 12.5), portBlack, LX + 1.6, 8.5, -58);
  port("smartcard", new THREE.BoxGeometry(4, 1.6, 54), portBlack, LX + 1.6, 6, 30);
  // the plastic tongue inside each USB-A port
  [-28, -58].forEach((z, k) => { const t = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.6, 10.5), new THREE.MeshStandardMaterial({ color: 0x2a2d33 })); t.position.set(k ? LX + 1.5 : RX - 1.5, 9.4, z); board.add(t); });
  add("board", board, [0, -70, 0]);

  // ---------------- cooler: heat pipe + fin stack + blower fan ----------------
  const cooling = new THREE.Group();
  const plate = new THREE.Mesh(new THREE.BoxGeometry(30, 1.5, 28), MAT.copper); plate.position.set(-45, 4.2, -55); cooling.add(plate);
  const pipe = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-45, 5.5, -55), new THREE.Vector3(-90, 5.5, -60), new THREE.Vector3(-140, 5.5, -95)]), 30, 2.2, 10), MAT.copper);
  cooling.add(pipe);
  const finsList = []; for (let i = 0; i < 22; i++) finsList.push([-150, 7, -112 + i * 1.6]); // fin stack at the left vent: hot air leaves by the left side
  cooling.add(instances(new THREE.BoxGeometry(12, 10, 0.4), MAT.alu, finsList));
  const fanBox = new THREE.Mesh(new THREE.CylinderGeometry(26, 26, 8, 40), MAT.plastic); fanBox.position.set(-105, 7, -72); cooling.add(fanBox);
  const rotor = new THREE.Group(); rotor.position.set(-105, 11.3, -72);
  const bladeG = new THREE.BoxGeometry(14, 5, 0.6); bladeG.translate(13, 0, 0);
  for (let i = 0; i < 24; i++) { const b = new THREE.Mesh(bladeG, MAT.blade); b.rotation.y = (i / 24) * Math.PI * 2; b.rotation.order = "YXZ"; rotor.add(b); }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(8, 8, 5, 24), MAT.plastic); rotor.add(hub);
  cooling.add(rotor);
  updates.push((dt) => (rotor.rotation.y += dt * 9));
  add("cooling", cooling, [-40, -10, -90]);

  // ---------------- RAM: two SO-DIMM sticks lying flat, stacked ----------------
  const ram = new THREE.Group();
  const soTex = canvasTex(512, 256, (c, w, h) => drawPCB(c, w, h, { base: ["#0b3a27", "#0f4a31"], trace: "#1d7a50", pad: "#c9a24f", silk: "#e8f0ea", seed: 17, n: 90, texts: [["DDR4-2400 SO-DIMM 8GB", 0.06, 0.2, 0.09]] }));
  [0, 1].forEach((k) => {
    const st = new THREE.Group();
    st.add(new THREE.Mesh(new THREE.BoxGeometry(69.6, 1, 30), new THREE.MeshPhysicalMaterial({ map: soTex, roughness: 0.4, clearcoat: 0.6 })));
    const chips = []; for (let i = 0; i < 4; i++) chips.push([-24 + i * 14, 0.9, -2]);
    st.add(instances(new THREE.BoxGeometry(10, 0.9, 12), MAT.chip, chips));
    const gold = []; for (let i = 0; i < 40; i++) gold.push([-33 + i * 1.6, 0.52, 13.8]);
    st.add(instances(new THREE.BoxGeometry(0.9, 0.05, 2.4), MAT.gold, gold));
    st.position.set(70, 3.5 + k * 4.5, -70); st.rotation.y = Math.PI;
    ram.add(st);
  });
  add("ram", ram, [80, -20, -90]);

  // ---------------- SSD (M.2 2280 SATA) ----------------
  const ssd = new THREE.Group();
  const ssdTex = labelTex([["480 GB SSD", 20, 60, 44, 800, "#111"], ["M.2 2280 · SATA · B+M key", 20, 120, 28, 600, "#333"]], { w: 512, h: 160, bg: "#e9ecef" });
  const sPcb = new THREE.Mesh(new THREE.BoxGeometry(80, 0.8, 22), new THREE.MeshStandardMaterial({ color: 0x0f1216, roughness: 0.5 }));
  const sLab = new THREE.Mesh(new THREE.BoxGeometry(56, 0.15, 18), new THREE.MeshStandardMaterial({ map: ssdTex })); sLab.position.set(5, 0.5, 0);
  ssd.add(sPcb, sLab); ssd.position.set(-100, 3, -40);
  add("ssd", ssd, [-120, -60, 40]);

  // ---------------- Wi-Fi card (M.2 2230) with two antenna wires ----------------
  const wifi = new THREE.Group();
  const wPcb = new THREE.Mesh(new THREE.BoxGeometry(22, 0.8, 30), new THREE.MeshStandardMaterial({ color: 0x14171b }));
  const shield = new THREE.Mesh(new THREE.BoxGeometry(16, 1.4, 18), MAT.nickel); shield.position.set(0, 1, 2);
  wifi.add(wPcb, shield);
  [-5, 5].forEach((x, k) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 1, 12), MAT.gold); c.position.set(x, 1.2, -11); wifi.add(c);
    const wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(x, 1.5, -11), new THREE.Vector3(x + (k ? 30 : -20), 2, -50), new THREE.Vector3(k ? 60 : -60, 6, -112)]), 24, 0.6, 6), new THREE.MeshStandardMaterial({ color: k ? 0x222222 : 0xdddddd })); wifi.add(wire); });
  wifi.position.set(10, 3, -40);
  add("wifi", wifi, [60, -50, 70]);

  // ---------------- battery (3-cell, 50 Wh) ----------------
  const battery = new THREE.Group();
  const bat = new THREE.Mesh(new THREE.BoxGeometry(250, 6.5, 72), new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.7 }));
  const batLab = new THREE.Mesh(new THREE.PlaneGeometry(120, 40), new THREE.MeshStandardMaterial({ map: labelTex([["Li-ion BATTERY", 20, 50, 44, 800, "#e9edf2"], ["11.55 V  ·  50 Wh  ·  3 cells", 20, 110, 30, 600, "#e8c35a"], ["Do not puncture or heat", 20, 160, 24, 500, "#ff8a8a"]], { w: 512, h: 192, bg: "#15171a" }) }));
  batLab.rotation.x = Math.PI / 2; batLab.position.y = -3.3;
  battery.add(bat, batLab); battery.position.set(0, 5, 55);
  add("battery", battery, [0, -150, 120]);

  // ---------------- speakers ----------------
  const speakers = new THREE.Group();
  [-1, 1].forEach((s) => { const sp = new THREE.Mesh(new THREE.BoxGeometry(34, 5, 14), MAT.plastic); sp.position.set(s * 135, 4.5, 95); speakers.add(sp); });
  add("speakers", speakers, [0, -125, 175]);

  // ---------------- bottom cover ----------------
  const bottom = new THREE.Group();
  const bShape2 = rrect(-W / 2, -D / 2, W, D, 9);
  const plateB = new THREE.Mesh(extrude(bShape2, 1.5, 0.5, 16).rotateX(-Math.PI / 2), aluDark); bottom.add(plateB);
  const vents = []; for (let i = 0; i < 18; i++) for (let j = 0; j < 3; j++) vents.push([-120 + i * 3.2, -0.05, -95 + j * 8]);
  bottom.add(instances(new THREE.BoxGeometry(1.6, 0.4, 6), portBlack, vents));
  // screws that hold the cover (they stay in it: "captive" screws)
  const screws = [[-150, -105], [0, -105], [150, -105], [-150, 105], [-50, 105], [50, 105], [150, 105], [-150, 0], [150, 0]].map(([x, z]) => [x, -0.25, z]);
  bottom.add(instances(new THREE.CylinderGeometry(2.6, 2.6, 0.6, 16), MAT.black, screws));
  const feet = [[-140, -100], [140, -100], [-140, 100], [140, 100]].map(([x, z]) => [x, -1, z]);
  bottom.add(instances(new THREE.BoxGeometry(60, 2, 6), MAT.black, feet));
  add("bottom", bottom, [0, -230, 0]);

  // ---------------- screen picture: desktop + battery icon (redrawn while charging) ----------------
  let charge = 0.62, charging = false, wifiOn = false;
  const drawScreen = () => {
    const c = screenCanvas.getContext("2d"), w = 1024, h = 576;
    c.setTransform(0.5, 0, 0, 0.5, 0, 0);
    const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#0e2a47"); g.addColorStop(1, "#14715a"); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = "rgba(255,255,255,.9)"; c.font = "800 64px Space Grotesk, sans-serif"; c.fillText("StudyLab", 60, 120);
    c.font = "500 28px Space Grotesk, sans-serif"; c.fillStyle = "rgba(255,255,255,.7)"; c.fillText("Inside a laptop", 62, 165);
    c.fillStyle = "rgba(10,14,20,.75)"; c.fillRect(0, h - 48, w, 48);
    // battery icon
    c.strokeStyle = "#fff"; c.lineWidth = 3; c.strokeRect(w - 120, h - 36, 48, 24); c.fillStyle = "#fff"; c.fillRect(w - 72, h - 29, 5, 10);
    c.fillStyle = charge < 0.2 ? "#ff6b6b" : "#3dfcb4"; c.fillRect(w - 117, h - 33, 42 * charge, 18);
    c.fillStyle = "#fff"; c.font = "600 20px monospace"; c.fillText(`${Math.round(charge * 100)}%${charging ? " ⚡" : ""}`, w - 230, h - 17);
    // Wi-Fi icon
    c.strokeStyle = wifiOn ? "#fff" : "rgba(255,255,255,.3)"; c.lineWidth = 3;
    [10, 18, 26].forEach((rr) => { c.beginPath(); c.arc(w - 300, h - 12, rr, -Math.PI * 0.75, -Math.PI * 0.25); c.stroke(); });
    screenTex.needsUpdate = true;
  };
  drawScreen();

  // ---------------- "How it works": charger and router, with moving dots ----------------
  const extras = new THREE.Group(); extras.visible = false; // added to the scene by the view, not part of the laptop
  const brick = new THREE.Mesh(new THREE.BoxGeometry(46, 22, 100), MAT.plastic); brick.position.set(300, 11, -60); extras.add(brick);
  const brickLab = new THREE.Mesh(new THREE.PlaneGeometry(80, 30), new THREE.MeshStandardMaterial({ map: labelTex([["65 W charger", 20, 60, 48, 800, "#e9edf2"], ["IN 100-240V AC · OUT 19.5V DC", 20, 120, 26, 500, "#9aa3ad"]], { w: 512, h: 160, bg: "#0b0c0f" }) }));
  brickLab.rotation.set(-Math.PI / 2, 0, Math.PI / 2); brickLab.position.set(300, 22.2, -60); extras.add(brickLab);
  const chargeCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(300, 11, -10), new THREE.Vector3(260, 6, 20), new THREE.Vector3(205, 8, -40), new THREE.Vector3(180, 8, -92), new THREE.Vector3(W / 2 + 1, 8, -92)]);
  extras.add(new THREE.Mesh(new THREE.TubeGeometry(chargeCurve, 60, 2, 8), MAT.black));
  const inside = new THREE.CatmullRomCurve3([new THREE.Vector3(W / 2 - 5, 9, -92), new THREE.Vector3(110, 9, -70), new THREE.Vector3(40, 9, 0), new THREE.Vector3(0, 9, 55)]);
  const router = new THREE.Group();
  const rBody = new THREE.Mesh(new THREE.BoxGeometry(150, 28, 100), new THREE.MeshStandardMaterial({ color: 0xf2f3f5, roughness: 0.35 })); rBody.position.y = 14; router.add(rBody);
  [-55, -20, 20, 55].forEach((x) => { const a = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.5, 120, 12), new THREE.MeshStandardMaterial({ color: 0xe8e9ec, roughness: 0.4 })); a.position.set(x, 80, -45); router.add(a); });
  const leds = []; for (let i = 0; i < 5; i++) leds.push([-40 + i * 20, 22, 50.5]);
  router.add(instances(new THREE.BoxGeometry(5, 2, 0.5), new THREE.MeshBasicMaterial({ color: 0x3dfcb4 }), leds));
  router.position.set(-420, 0, -160); router.rotation.y = 0.5; extras.add(router);
  const rings = [];
  const ringGeo = new THREE.RingGeometry(0.96, 1, 64); // thin flat circles that grow, facing the laptop
  for (let i = 0; i < 4; i++) {
    const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0x18b884, transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide }));
    ring.position.set(-400, 110, -150); ring.lookAt(0, 150, -100); ring.userData.t = i / 4; extras.add(ring); rings.push(ring);
  }
  const antTop = new THREE.Vector3(0, T + 210, -D / 2 - 60);
  const wifiCurve = new THREE.CatmullRomCurve3([antTop.clone().add(new THREE.Vector3(60, 0, 0)), new THREE.Vector3(60, 60, -130), new THREE.Vector3(30, 12, -60), new THREE.Vector3(10, 6, -45)]);
  const dotGeo = new THREE.SphereGeometry(3.2, 12, 8);
  const powerDots = new THREE.InstancedMesh(dotGeo, new THREE.MeshBasicMaterial({ color: 0xffd23f, toneMapped: false, depthTest: false }), 22);
  const dataDots = new THREE.InstancedMesh(dotGeo, new THREE.MeshBasicMaterial({ color: 0x3dfcb4, toneMapped: false, depthTest: false }), 18);
  powerDots.renderOrder = dataDots.renderOrder = 10; // drawn on top: you see the energy and data go inside the laptop
  extras.add(powerDots, dataDots);
  const m4 = new THREE.Matrix4(), tmp = new THREE.Vector3();
  let demo = null, t = 0;
  const step = (dt) => {
    if (!demo) return;
    t += dt;
    if (demo === "charge") {
      for (let i = 0; i < 22; i++) {
        const u = (t * 0.25 + i / 22) % 1;
        (u < 0.6 ? chargeCurve.getPointAt(u / 0.6, tmp) : inside.getPointAt((u - 0.6) / 0.4, tmp));
        powerDots.setMatrixAt(i, m4.makeTranslation(tmp.x, tmp.y, tmp.z));
      }
      powerDots.instanceMatrix.needsUpdate = true;
      const before = Math.round(charge * 100);
      charge = Math.min(1, charge + dt * 0.02);
      if (Math.round(charge * 100) !== before) drawScreen();
      if (charge >= 1) charge = 0.35; // loop the show
    }
    if (demo === "wifi") {
      rings.forEach((ring) => { ring.userData.t = (ring.userData.t + dt * 0.35) % 1; const s = 15 + ring.userData.t * 300; ring.scale.set(s, s, s); ring.material.opacity = 0.7 * (1 - ring.userData.t); });
      for (let i = 0; i < 18; i++) { wifiCurve.getPointAt((t * 0.3 + i / 18) % 1, tmp); dataDots.setMatrixAt(i, m4.makeTranslation(tmp.x, tmp.y, tmp.z)); }
      dataDots.instanceMatrix.needsUpdate = true;
    }
  };
  updates.push(step);
  const setDemo = (kind) => {
    demo = kind; t = 0;
    extras.visible = !!kind;
    brick.visible = brickLab.visible = powerDots.visible = kind === "charge";
    extras.children.forEach((c) => { if (c.geometry?.type === "TubeGeometry") c.visible = kind === "charge"; });
    router.visible = dataDots.visible = kind === "wifi"; rings.forEach((x) => (x.visible = kind === "wifi"));
    charging = kind === "charge"; wifiOn = kind === "wifi" || wifiOn;
    drawScreen();
    step(0); // put the dots on their path right away (also when the OS asks for less motion)
  };

  return { root, parts, ports, extras, setDemo, update: (dt) => updates.forEach((u) => u(dt)) };
}
