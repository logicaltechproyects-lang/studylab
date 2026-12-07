// paths/index.js — every learning path in StudyLab.
// "ready" paths have lessons. The others show on the map as "coming soon", so you can see the big plan.

import { WEB_PATH } from "./web.js";

export const PATHS = [
  WEB_PATH,
  { id: "auto", title: "Automation", es: "Automatización", icon: "⚙", color: "#a78bfa",
    goal: "Save hours for a business: forms, spreadsheets, bots and workflows.", soon: true },
  { id: "ai", title: "AI for Work", es: "IA para el trabajo", icon: "✦", color: "#f472b6",
    goal: "Use AI tools and APIs to build smart features for clients.", soon: true },
  { id: "net", title: "Networks", es: "Redes", icon: "⇄", color: "#38bdf8",
    goal: "How networks, IPs, routers and Wi-Fi really work (great for the CTP).", soon: true },
  { id: "hw", title: "Hardware & PCs", es: "Hardware y PCs", icon: "▣", color: "#f97316",
    goal: "Build, fix and optimize computers — a service you can sell too.", soon: true },
  { id: "eng", title: "Tech English", es: "Inglés técnico", icon: "Aa", color: "#60a5fa",
    goal: "Read docs, write to clients and talk about tech in English.", soon: true },
];

export const getPath = (id) => PATHS.find((p) => p.id === id);
