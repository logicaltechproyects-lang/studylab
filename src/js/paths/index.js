// paths/index.js — every learning path in StudyLab (the official map, agreed on 2026-12-07).
// "ready" paths have lessons. The others show on the map as "coming soon", so you can see the big plan.
// A "coming soon" path opens when Claude sends its first lesson (kind "path" + "lesson" packs, see content.js).

import { WEB_PATH } from "./web.js";

export const PATHS = [
  WEB_PATH,
  { id: "prog", title: "Programming", es: "Programación", icon: "{ }", color: "#22d3ee",
    goal: "Think like a programmer: logic, Python, data and small programs that solve real problems.", soon: true },
  { id: "hw", title: "Hardware & Software", es: "Hardware y software", icon: "HW", color: "#f97316",
    goal: "How a computer works inside: parts, operating systems, installing, fixing and optimizing PCs.", soon: true },
  { id: "net", title: "Networks", es: "Redes", icon: "⇄", color: "#38bdf8",
    goal: "How networks, IP addresses, routers, Wi-Fi and the internet really work.", soon: true },
  { id: "sec", title: "Cybersecurity", es: "Ciberseguridad", icon: "#", color: "#fb7185",
    goal: "Protect people, businesses and websites: passwords, phishing, malware, encryption and backups.", soon: true },
  { id: "tools", title: "Developer Tools", es: "Herramientas", icon: ">_", color: "#a3e635",
    goal: "Work like a professional: terminal (CMD and Linux), Git and GitHub, VS Code.", soon: true },
  { id: "math", title: "Math for IT", es: "Matemática para informática", icon: "∑", color: "#facc15",
    goal: "Logic, Boolean algebra, binary and hexadecimal, functions and statistics.", soon: true },
  { id: "ai", title: "AI for Work", es: "IA para el trabajo", icon: "AI", color: "#f472b6",
    goal: "Use AI tools and APIs to build smart features for clients.", soon: true },
  { id: "auto", title: "Automation", es: "Automatización", icon: "⟳", color: "#a78bfa",
    goal: "Save hours for a business: forms, spreadsheets, bots and workflows.", soon: true },
  { id: "econ", title: "Economy & Business", es: "Economía y negocios", icon: "₡", color: "#4ade80",
    goal: "Personal finance in colones, interest, inflation, prices and starting a business.", soon: true },
  { id: "eng", title: "Tech English", es: "Inglés técnico", icon: "Aa", color: "#60a5fa",
    goal: "Read docs, write to clients and talk about tech in English.", soon: true },
];

export const getPath = (id) => PATHS.find((p) => p.id === id);
