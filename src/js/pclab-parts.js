// pclab-parts.js — PC Lab: what each part of the 3D computer is, in plain English (+ one line in Spanish),
// the student's own laptop (HP EliteBook 840 G5, read from Windows on 2026-12-10) and the real order to
// take a desktop PC apart. No screens here, so it can be tested with Node.
//
// `order`: lower = comes out first when you take the PC apart (assembling is the reverse).

export const MY_LAPTOP = {
  name: "HP EliteBook 840 G5",
  kind: "14-inch business laptop (2018)",
  parts: [
    ["Processor (CPU)", "Intel Core i5-8250U — 4 cores, 8 threads, 1.6 GHz (up to 3.4 GHz)"],
    ["Memory (RAM)", "12 GB DDR4-2400 SO-DIMM: 8 GB Kingston + 4 GB Samsung (2 slots)"],
    ["Storage", "480 GB M.2 SSD (SATA)"],
    ["Graphics", "Intel UHD Graphics 620 — built into the processor"],
    ["Network", "Intel Wi-Fi AC 8265 + Bluetooth, Intel Ethernet I219-V"],
    ["Motherboard", "HP 83B2"],
  ],
  // Official order from HP's Maintenance and Service Guide for this model (customer + service parts).
  steps: [
    "Shut down, unplug the charger and disconnect everything.",
    "Remove the bottom cover (it is held by screws on the bottom).",
    "Disconnect the battery cable from the motherboard — always first, so nothing has power.",
    "Remove the battery (screws).",
    "Remove the M.2 SSD (one screw).",
    "Remove the RAM: open the two side clips and the module pops up.",
    "Remove the WLAN (Wi-Fi) card and the fan.",
    "Remove the keyboard (two screws, then release it from the top).",
    "Remove the motherboard last: many cables and screws hold it.",
  ],
};

export const PARTS = [
  {
    id: "glass", name: "Side panel", es: "Panel lateral (vidrio)", order: 1, term: null,
    what: "The side panel is the clear wall of the case. It protects the parts from dust and fingers and lets you see inside.\n\nIt is always the first thing you remove and the last thing you put back.\n\n**Before you open any PC:** shut it down, switch off the power supply (the switch at the back), unplug it, hold the power button 5 seconds to drain the last power, and touch bare metal of the case to get rid of static electricity (**ESD**), which can kill chips.",
    connects: "Held by four thumb screws on the corners of the case.",
    laptop: "A laptop has a **bottom cover** instead: you turn the laptop over and remove screws.",
  },
  {
    id: "gpu", name: "Graphics card (GPU)", es: "Tarjeta de video", order: 2, term: null,
    what: "The graphics card makes the images you see on the screen. It has its own processor (the **GPU**) and its own fast memory (**VRAM**).\n\nA GPU is great at doing thousands of small calculations at the same time, so it is used for games, video editing and AI.",
    connects: "Goes into the long **PCIe x16** slot of the motherboard and takes extra power from the power supply.",
    laptop: "Your laptop has **no separate graphics card**: the Intel UHD 620 is built into the processor. That is why it is light and uses little battery, but it is not made for heavy games.",
  },
  {
    id: "ram", name: "Memory (RAM)", es: "Memoria RAM", order: 4, term: "ram",
    what: "RAM is the computer's **short-term memory**. Programs and files you have open live here while you use them, because RAM is much faster than the SSD.\n\nWhen you turn the computer off, RAM forgets everything. More RAM = more programs open at the same time without slowing down.",
    connects: "Long sticks (DIMM) that click into slots next to the processor. Clips on the ends hold them. With two sticks, use slots **A2 and B2** (the 2nd and 4th): that turns on **dual-channel**, which doubles the speed of the path to the CPU.",
    laptop: "Yours: **12 GB DDR4-2400** in two short modules (SO-DIMM): 8 GB Kingston + 4 GB Samsung. Laptop RAM lies flat; desktop RAM stands up. This PC uses newer **DDR5**: the notch is in a different place, so DDR4 and DDR5 can never be mixed.",
  },
  {
    id: "fans", name: "Case fans", es: "Ventiladores", order: 7, term: null,
    what: "Fans move air through the case: cool air comes **in at the front**, hot air goes **out at the back and the top**. Without airflow, the parts get too hot and the computer slows itself down (**thermal throttling**) or shuts off.",
    connects: "Screwed to the case or the radiator, with a small cable to the motherboard so it can control their speed.",
    laptop: "Your laptop has **one small blower fan** next to the processor that pushes hot air out of the side vent.",
  },
  {
    id: "cooling", name: "Liquid cooling", es: "Enfriamiento líquido", order: 3, term: null,
    what: "This PC uses an **AIO** (all-in-one) liquid cooler. The round block on top of the processor has a tiny **pump inside**: it pushes the liquid through two tubes to the **radiator** on top, where three fans blow the heat out of the case. It comes sealed and filled, so you never add water.\n\nMost computers use a simpler **air cooler**: a metal heatsink with a fan. Both do the same job: take heat away from the chips.",
    connects: "The pump block sits on the CPU with **thermal paste** in between; the radiator is screwed under the top of the case. Remove it before the CPU.",
    laptop: "Your laptop uses a **heat pipe**: a flat copper pipe that carries heat from the processor to the fan.",
  },
  {
    id: "cpu", name: "Processor (CPU)", es: "Procesador", order: 5, term: "cpu",
    what: "The CPU is the **brain** of the computer: it runs the instructions of every program, one tiny step after another, billions of times per second.\n\n**Cores** are like workers inside the CPU: more cores = more tasks at the same time. **GHz** is how fast each worker goes.",
    connects: "Sits in the **socket** of the motherboard. A small lever holds it; the cooler goes on top.",
    laptop: "Yours: **Intel Core i5-8250U** — 4 cores, 8 threads, up to 3.4 GHz. In laptops the CPU is **soldered** to the motherboard: you cannot remove it.",
  },
  {
    id: "ssd", name: "M.2 SSD", es: "Disco SSD M.2", order: 6, term: "ssd",
    what: "The SSD is the **long-term storage**: Windows, your programs and your files stay here even when the computer is off.\n\nIt has no moving parts (it uses flash memory chips), so it is much faster and tougher than an old hard drive (**HDD**).",
    connects: "Goes into the small **M.2 slot** on the motherboard and is held by one screw.",
    laptop: "Yours: **480 GB M.2 SATA** SSD. It looks almost the same, but it has **two notches** (B+M key) and reads about **550 MB/s**. This one is **NVMe**, with one notch (M key), and reads about **7000 MB/s**: more than 10 times faster. Check which kind your laptop's slot accepts before you buy an upgrade.",
  },
  {
    id: "psu", name: "Power supply (PSU)", es: "Fuente de poder", order: 8, term: null,
    what: "The power supply changes the electricity from the wall (**AC**, 110–120 V in Costa Rica) into the low, steady voltages the parts need (**DC**: 12 V, 5 V and 3.3 V).\n\nIts size is measured in **watts** (W). A cheap, weak PSU is one of the most common causes of a PC that turns off by itself.",
    connects: "Sits at the bottom of the case. Cables go to the motherboard, the CPU and the graphics card.",
    laptop: "Your laptop uses an **external charger** (the power brick) and a **battery** instead of a PSU.",
  },
  {
    id: "board", name: "Motherboard", es: "Placa madre", order: 9, term: null,
    what: "The motherboard is the big board that **connects everything**. It has the sockets and slots for the CPU, RAM, SSD and graphics card, and the tiny wires (**traces**) that carry data between them.\n\nIt also has the **BIOS/UEFI** chip, the small program that starts the computer before Windows.",
    connects: "Screwed to the case on small posts (**standoffs**) so it never touches the metal.",
    laptop: "Yours: **HP 83B2**. It is the last part you remove in your laptop, because almost everything is connected to it.",
  },
  {
    id: "case", name: "Case", es: "Gabinete (case)", order: 10, term: null,
    what: "The case is the box that holds and protects all the parts. It also guides the airflow and has the front buttons and USB ports.",
    connects: "Everything is screwed to it. It is the first thing you start with when you build a PC.",
    laptop: "In your laptop the case is the aluminum body: top cover, keyboard deck and bottom cover.",
  },
];

// Take apart in this order; the build order is the reverse.
export const takeApartOrder = () => [...PARTS].sort((a, b) => a.order - b.order);
export const buildOrder = () => takeApartOrder().reverse();


// What must already be in the PC before each part can go in. A technician may install CPU, RAM and SSD
// in any order (often on the board before it goes into the case), so Build accepts every valid order.
export const NEEDS = {
  case: [], board: ["case"], psu: ["case"], fans: ["case"],
  cpu: ["board"], ram: ["board"], ssd: ["board"], gpu: ["board"],
  cooling: ["cpu", "fans"], glass: ["gpu", "ram", "cooling", "psu", "ssd", "fans"],
};

// Practice: can `partId` go in now, given the parts already placed? `order` = the parts this PC has.
// Returns { ok, why } — why explains the mistake (the app's lessons always explain errors).
export function checkBuildStep(placed, partId, order = buildOrder().map((p) => p.id), list = PARTS, needs = NEEDS) {
  const missing = (needs[partId] || []).filter((id) => order.includes(id) && !placed.includes(id));
  if (!missing.length) return { ok: true, why: "" };
  const name = (id) => list.find((p) => p.id === id)?.name || id;
  const first = list.find((p) => p.id === missing[0]);
  const tip = (first?.connects || "").replace(/\*\*/g, ""); // plain text: it is shown in toasts too
  return { ok: false, why: `Not yet: the ${name(partId)} needs the ${missing.map(name).join(" and the ")} first. ${tip}`.trim() };
}


// =====================================================================
// LAPTOP — the same kind of laptop as the student's (14-inch business laptop).
// `laptop` here = what the student's own HP EliteBook 840 G5 has.
// =====================================================================
export const LAPTOP_PARTS = [
  { id: "bottom", name: "Bottom cover", es: "Tapa inferior", order: 1, term: null,
    what: "The metal plate under the laptop. It has the **vents** where cool air comes in and the rubber feet that keep it off the table.\n\nOn most laptops it's the only thing you open to upgrade RAM or the SSD.",
    connects: "Held by screws underneath (they stay in the cover so you don't lose them), then clips around the edges.",
    laptop: "Your 840 G5: captive screws (they stay in the cover). Use a plastic tool, never a metal knife, to release the clips." },
  { id: "battery", name: "Battery", es: "Batería", order: 2, term: "battery",
    what: "A **lithium-ion** pack with 3 cells. It stores energy as chemistry and gives it back as electricity when you unplug the charger.\n\n**Wh** (watt-hours) says how much it holds: more Wh = more hours away from the wall.",
    connects: "A flat cable to the motherboard. **Disconnect it first**, before touching anything else: then nothing inside has power.",
    laptop: "Your 840 G5: 3 cells, 50 Wh. A swollen battery is dangerous: if the bottom cover bulges, stop using it." },
  { id: "ssd", name: "M.2 SSD", es: "Disco SSD M.2", order: 3, term: "ssd",
    what: "Where Windows and your files live. No moving parts, so it is fast and survives bumps.",
    connects: "Slides into an **M.2 slot** at an angle, then one small screw holds it flat.",
    laptop: "Your 840 G5: 480 GB **SATA** M.2 (about 550 MB/s). The slot also takes **NVMe** drives (up to ~3500 MB/s here): a cheap, big upgrade." },
  { id: "ram", name: "Memory (SO-DIMM)", es: "Memoria RAM (SO-DIMM)", order: 4, term: "ram",
    what: "Laptop RAM is a shorter stick called **SO-DIMM** (69.6 mm instead of 133 mm). It lies flat to save space.",
    connects: "Push it in at an angle, then press down until the **two side clips** click. To remove it, open the clips and it pops up.",
    laptop: "Your 840 G5: 2 slots, **8 GB + 4 GB = 12 GB** DDR4-2400. With 8 + 4, only 8 GB run in fast **dual-channel**; two equal sticks (8 + 8) make all of it dual-channel." },
  { id: "wifi", name: "Wi-Fi card", es: "Tarjeta Wi-Fi", order: 5, term: "wi-fi",
    what: "A tiny M.2 card (22 × 30 mm) that talks to your router by radio. It also does **Bluetooth**.",
    connects: "M.2 slot with one screw, plus **two antenna wires** that run up to the top of the screen, where the signal is best.",
    laptop: "Your 840 G5: Intel Wireless-AC 8265 (Wi-Fi 5 + Bluetooth 4.2)." },
  { id: "cooling", name: "Cooler (fan and heat pipe)", es: "Enfriamiento (ventilador y tubo de calor)", order: 6, term: null,
    what: "A copper plate sits on the CPU. A **heat pipe** carries the heat to thin aluminum fins, and a small **blower fan** pushes it out of the side vent.\n\nDust on those fins is the #1 reason a laptop gets hot and slow.",
    connects: "Screwed over the CPU with **thermal paste** in between. The fan has a small cable to the motherboard.",
    laptop: "Your 840 G5: one fan and one heat pipe — enough for its 15 W processor." },
  { id: "speakers", name: "Speakers", es: "Parlantes", order: 7, term: null,
    what: "Two small speakers near the front. The sound comes out through the tiny holes beside the keyboard.",
    connects: "One thin cable to the motherboard.",
    laptop: "Your 840 G5: stereo speakers tuned by Bang & Olufsen." },
  { id: "board", name: "Motherboard (CPU on it)", es: "Tarjeta madre (con el CPU)", order: 8, term: "motherboard",
    what: "The main board. In a laptop the **CPU is soldered on it** (it can't be changed), and the **ports** are on its edges: when you plug in a USB, you touch the motherboard.",
    connects: "Many screws and cables: battery, screen, keyboard, fan, speakers. It comes out last.",
    laptop: "Your 840 G5: board 83B2 with an **Intel Core i5-8250U** (4 cores, 15 W) and **UHD Graphics 620** inside the same chip." },
  { id: "display", name: "Display (screen)", es: "Pantalla", order: 9, term: null,
    what: "The lid holds the **screen panel**, the **webcam** and — hidden at the top — the two **Wi-Fi antennas**. Two hinges let it open.",
    connects: "Two hinges screwed to the base and one video cable (eDP) to the motherboard.",
    laptop: "Your 840 G5: 14-inch screen, HD (1366 × 768) or Full HD (1920 × 1080) depending on the model. Windows shows yours in Settings → Display." },
  { id: "deck", name: "Top cover and keyboard", es: "Cubierta superior y teclado", order: 10, term: null,
    what: "The top half of the body: palm rest, **touchpad**, keyboard and the side walls with the port holes. Everything else is mounted on it.",
    connects: "It is the base: all the other parts screw into it.",
    laptop: "Your 840 G5: aluminum body, a keyboard that may be backlit, and a pointing stick in the middle of the keys." },
];
export const laptopTakeApartOrder = () => [...LAPTOP_PARTS].sort((a, b) => a.order - b.order);
export const laptopBuildOrder = () => laptopTakeApartOrder().reverse();
export const LAPTOP_NEEDS = {
  deck: [], display: ["deck"], board: ["deck"], speakers: ["deck"],
  cooling: ["board"], wifi: ["board"], ram: ["board"], ssd: ["board"], battery: ["board"],
  bottom: ["battery", "ram", "ssd", "wifi", "cooling", "speakers", "display"],
};

// Every port of the laptop, as in the student's 840 G5. `side`: where it is.
export const PORTS = [
  { id: "power", name: "Charger port", es: "Entrada del cargador", side: "Right, back",
    what: "The round connector for the original charger. The charger turns the wall's **AC** into **19.5 V DC** and the laptop uses it to run and to fill the battery.", tip: "45 W or more works (65 W charges faster). Use an HP charger: the center pin tells the laptop how many watts it gives, so a generic one may show \"charger not supported\"." },
  { id: "usbc", name: "USB-C (Thunderbolt 3)", es: "USB-C (Thunderbolt 3)", side: "Right",
    what: "The small oval port that fits **both ways**. This one does everything: data up to **40 Gb/s**, a second **monitor**, and it can also **charge** the laptop with a USB-C charger.", tip: "Look for the lightning-bolt icon: that means Thunderbolt." },
  { id: "hdmi", name: "HDMI", es: "HDMI", side: "Right",
    what: "Sends **video and sound** to a TV, monitor or projector. Perfect for school presentations.", tip: "Windows key + P chooses: duplicate the screen or extend it." },
  { id: "usba", name: "USB-A (USB 3.1)", es: "USB-A", side: "Right",
    what: "The classic rectangular USB, for mice, keyboards and flash drives. The **SS** logo (SuperSpeed) next to it means USB 3 (5 Gb/s), about 10 times faster than old USB 2. Some brands also make the inside blue.", tip: "It only goes in one way: if it doesn't fit, turn it over." },
  { id: "rj45", name: "Ethernet (RJ-45)", es: "Red por cable (RJ-45)", side: "Right",
    what: "The network cable port. Wired internet is the most **stable**: no drops, lower ping. Its jaw opens to fit the big plug.", tip: "On a slow Wi-Fi day, a cable to the router fixes most problems." },
  { id: "dock", name: "Docking connector", es: "Conector de base", side: "Right",
    what: "A wide connector for an office **dock**: one click connects monitors, keyboard, network and power at once.", tip: "Business laptops have it; most home laptops don't." },
  { id: "audio", name: "Headphone / mic jack", es: "Audífonos / micrófono", side: "Right, front",
    what: "A **3.5 mm** jack for wired headphones. It's a combo: it carries the microphone too.", tip: "Wired headphones have zero delay — good for music practice and games." },
  { id: "lock", name: "Security lock slot", es: "Ranura de seguridad", side: "Left, back",
    what: "A small slot for a **steel cable lock**, so nobody can walk away with the laptop in a library or office.", tip: "It's for theft — it doesn't lock any data." },
  { id: "usba2", name: "USB-A (charging)", es: "USB-A (carga)", side: "Left",
    what: "Another USB 3.1 port. This one can **charge your phone** even when the laptop is asleep.", tip: "Look for the small battery icon next to it." },
  { id: "smartcard", name: "Smart card reader", es: "Lector de tarjeta inteligente", side: "Left, front",
    what: "Reads ID cards with a chip, used by companies and governments to **log in** securely.", tip: "Not for SD memory cards: those are a different, thinner slot." },
];
