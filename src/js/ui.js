import { icon } from "./icons.js";

// ui.js — small helpers used by every screen.

// ALWAYS escape text before putting it in HTML. Otherwise a term like "<script>"
// would run as code. This is a basic security rule (XSS).
export function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
}

// Tiny text formatting for lessons: **bold**, `code`, and blank lines = new paragraph.
// The text is escaped FIRST, so lesson text can never inject HTML.
export function md(text) {
  const inline = (s) => esc(s)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
  return String(text || "").split(/\n\s*\n/).map((p) => `<p>${inline(p).replace(/\n/g, "<br>")}</p>`).join("");
}

// Same, but for one line (no <p>).
export const mdLine = (text) => md(text).replace(/^<p>|<\/p>$/g, "");

// Wraps a click or submit handler so a double click runs it only once at a time.
export const guard = (fn) => {
  let busy = false;
  return async (...args) => {
    if (busy) { args[0]?.preventDefault?.(); return; }
    busy = true;
    try { return await fn(...args); } finally { busy = false; }
  };
};

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export function speak(text, lang = "en-US") {
  if (!("speechSynthesis" in window) || !text) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;
  u.rate = 0.9;
  speechSynthesis.speak(u);
}

export function toast(msg, kind = "ok") {
  const t = document.createElement("div");
  t.className = `toast ${kind}`;
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3200);
}

// ---------- navigation: 5 sections, some with tabs inside ----------

export const NAV = [
  { id: "home", label: "Today", href: "#/home", icon: "house", key: "H", hint: "Your plan for today" },
  { id: "dictionary", label: "Dictionary", href: "#/dictionary", icon: "notebook-text", key: "D", hint: "Tech terms and your English words" },
  { id: "learn", label: "Learn", href: "#/learn", icon: "graduation-cap", key: "L", hint: "Paths, lessons and Math", badge: "inboxBadge" },
  { id: "practice", label: "Practice", href: "#/review", icon: "rotate-ccw", key: "R", hint: "Review cards and English", badge: "dueBadge" },
  { id: "knowledge", label: "Knowledge", href: "#/notebook", icon: "brain-circuit", key: "K", hint: "Notebook and Brain" },
  { id: "settings", label: "Settings", href: "#/settings", icon: "settings", hint: "AI, backups, shortcuts" },
];

// Which section each screen belongs to.
export const SECTION_OF = {
  home: "home", learn: "learn", path: "learn", lesson: "learn", preview: "learn",
  math: "learn", mathpractice: "learn", lab: "learn", dictionary: "dictionary", dict: "dictionary", mywords: "dictionary", weekly: "practice",
  review: "practice", english: "practice",
  notebook: "knowledge", brain: "knowledge", pclab: "knowledge", add: "knowledge", edit: "knowledge", term: "knowledge", portfolio: "knowledge",
  settings: "settings",
};

const TABS = {
  dictionary: [
    { id: "dictionary", label: "Tech terms", href: "#/dictionary", icon: "notebook-text" },
    { id: "mywords", label: "My words", href: "#/mywords", icon: "languages" },
  ],
  learn: [
    { id: "learn", label: "Paths", href: "#/learn", icon: "route" },
    { id: "math", label: "Math", href: "#/math", icon: "calculator" },
    { id: "lab", label: "Python Lab", href: "#/lab", icon: "play" },
  ],
  practice: [
    { id: "review", label: "Review cards", href: "#/review", icon: "rotate-ccw" },
    { id: "english", label: "English words", href: "#/english", icon: "languages" },
    { id: "weekly", label: "Weekly check", href: "#/weekly", icon: "target" },
  ],
  knowledge: [
    { id: "notebook", label: "Notebook", href: "#/notebook", icon: "layers" },
    { id: "brain", label: "Brain", href: "#/brain", icon: "brain-circuit" },
    { id: "pclab", label: "PC Lab", href: "#/pclab", icon: "cpu" },
    { id: "portfolio", label: "Portfolio", href: "#/portfolio", icon: "briefcase" },
    { id: "add", label: "New term", href: "#/add", icon: "plus" },
  ],
};

export function navHtml() {
  return NAV.map((n) => `
    <a href="${n.href}" data-route="${n.id}" title="${n.hint}">${icon(n.icon, 18, "ico")}<span>${n.label}</span>
      ${n.badge ? `<span class="badge ${n.badge === "inboxBadge" ? "new" : ""}" id="${n.badge}" hidden></span>` : ""}
      ${n.key ? `<kbd>${n.key}</kbd>` : ""}</a>`).join("");
}

// The tabs shown at the top of Practice and Knowledge.
export function subnavHtml(screen) {
  if (["lesson", "preview", "mathpractice"].includes(screen)) return ""; // full-screen players have no tabs
  const tabs = TABS[SECTION_OF[screen]];
  if (!tabs) return "";
  const active = { term: "notebook", edit: "notebook", dict: "dictionary", path: "learn", mathpractice: "math" }[screen] || screen;
  return `<div class="subnav">${tabs.map((t) => `
    <a href="${t.href}" class="${t.id === active ? "active" : ""}">${icon(t.icon, 15)}${t.label}</a>`).join("")}</div>`;
}
