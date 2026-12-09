// theme.js — Day / Night / Classic colors for the whole app.
import { icon } from "./icons.js";

export const THEMES = {
  day: { name: "Day", note: "Light graphite. Clean and formal, for studying in daylight.",
    swatch: ["#fafafa", "#ffffff", "#171717", "#2563eb"], bar: "#fafafa" },
  night: { name: "Night", note: "Dark and warm amber, with almost no blue light. Easy on the eyes before sleep.",
    swatch: ["#13110e", "#1b1712", "#f0b44c", "#eadcc0"], bar: "#13110e" },
  classic: { name: "Classic", note: "The original StudyLab neon on dark.",
    swatch: ["#0a0d12", "#10151c", "#3dfcb4", "#38bdf8"], bar: "#0a0d12" },
};

export const getTheme = () => {
  const t = localStorage.getItem("studylab.theme") || "day";
  return THEMES[t] ? t : "day";
};

export function setTheme(t, { quiet = false } = {}) {
  if (!THEMES[t]) t = "day";
  localStorage.setItem("studylab.theme", t);
  if (t === "classic") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = t;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEMES[t].bar);
  paintSwitch();
  if (!quiet) window.dispatchEvent(new CustomEvent("themechange", { detail: t }));
}

// The button in the top-right corner: Day <-> Night in one click.
function paintSwitch() {
  const b = document.getElementById("themeSwitch");
  if (!b) return;
  const night = getTheme() === "night";
  b.innerHTML = night ? `${icon("sun", 16)}<span>Day</span>` : `${icon("moon", 16)}<span>Night</span>`;
  b.title = night ? "Switch to Day colors" : "Switch to Night colors (warm, easy on the eyes before sleep)";
  b.setAttribute("aria-label", b.title);
}

export function mountThemeSwitch() {
  if (document.getElementById("themeSwitch")) return;
  const b = document.createElement("button");
  b.id = "themeSwitch";
  b.className = "theme-switch";
  b.type = "button";
  b.onclick = () => setTheme(getTheme() === "night" ? "day" : "night");
  document.body.appendChild(b);
  paintSwitch();
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEMES[getTheme()].bar);
}
