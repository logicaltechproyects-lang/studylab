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
