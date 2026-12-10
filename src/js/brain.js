// brain.js — the "brain": everything you already studied, as a graph (nodes + links).
// No screens here (so it can be tested with Node). brain-view.js draws it in 3D.
//
// Nodes:  subject · path · unit · lesson (only the ones you finished) · term (your Notebook)
// Links:  path–unit, unit–lesson, lesson–term (words of that lesson), term–subject, term–term (related terms)
//
// It also writes a short text summary (brain.md) so Claude can see what you know
// without reading the whole app.

export const SUBJECT_COLORS = {
  "Programming": "#3dfcb4", "Hardware & Software": "#f97316", "Tools": "#a78bfa", "Networks": "#38bdf8", "Security": "#fb7185",
  "AI": "#f472b6", "Math": "#facc15", "English": "#60a5fa", "Economy": "#4ade80", "Other": "#94a3b8",
};
export const subjectColor = (s) => SUBJECT_COLORS[s] || SUBJECT_COLORS.Other;

// Color palettes for the 3D Brain (chosen in the Brain toolbar, saved per computer).
// Each one colors nodes by subject and has its own link and highlight colors.
export const BRAIN_PALETTES = {
  neon: { name: "Neon lab", note: "The original StudyLab colors: bright and high contrast.",
    link: "#8fb3c9", accent: "#3dfcb4", subjects: { ...SUBJECT_COLORS } },
  aurora: { name: "Aurora", note: "Soft pastel colors: calm, easy on the eyes for long sessions.",
    link: "#a9b8d6", accent: "#f0abfc",
    subjects: { "Programming": "#5eead4", "Hardware & Software": "#fdba74", "Tools": "#c4b5fd", "Networks": "#7dd3fc", "Security": "#fda4af",
      "AI": "#f0abfc", "Math": "#fde68a", "English": "#93c5fd", "Economy": "#86efac", "Other": "#cbd5e1" } },
  ocean: { name: "Deep ocean", note: "Blues and teals only, with warm links: the connections stand out most.",
    link: "#f6c177", accent: "#ffd166",
    subjects: { "Programming": "#22d3ee", "Hardware & Software": "#0ea5e9", "Tools": "#2dd4bf", "Networks": "#38bdf8", "Security": "#818cf8",
      "AI": "#a5b4fc", "Math": "#67e8f9", "English": "#60a5fa", "Economy": "#5eead4", "Other": "#94a3b8" } },
  sunset: { name: "Sunset", note: "Warm oranges, pinks and purples: energetic and very visible.",
    link: "#c4a7e7", accent: "#ffb86b",
    subjects: { "Programming": "#ff9e64", "Hardware & Software": "#f7768e", "Tools": "#bb9af7", "Networks": "#e0af68", "Security": "#ff5c8a",
      "AI": "#f5a3d3", "Math": "#ffd166", "English": "#c792ea", "Economy": "#f6c177", "Other": "#a9b1d6" } },
  ember: { name: "Ember (night)", note: "Warm ambers and reds only: no blue light, made for the Night theme.",
    link: "#c9a27a", accent: "#ffc966", dim: "#3a2f22",
    subjects: { "Programming": "#f0b44c", "Hardware & Software": "#e2775d", "Tools": "#d9a6a0", "Networks": "#e4a368", "Security": "#ff8a65",
      "AI": "#f2a7a0", "Math": "#f3d27a", "English": "#d8b48a", "Economy": "#c8c46a", "Other": "#a89880" } },
  clear: { name: "Colorblind-safe", note: "Okabe-Ito colors: every subject stays distinguishable for any kind of color vision.",
    link: "#b8c4d0", accent: "#f0e442",
    subjects: { "Programming": "#009e73", "Hardware & Software": "#e69f00", "Tools": "#cc79a7", "Networks": "#56b4e9", "Security": "#d55e00",
      "AI": "#f0e442", "Math": "#ffffff", "English": "#0072b2", "Economy": "#7fd18b", "Other": "#999999" } },
};

// How well you know a term, from 0 (new) to 1 (solid). Based on the flashcard interval.
export function mastery(card) {
  if (!card || !card.reps) return 0;
  return Math.min(1, (card.interval || 0) / 21);
}

const key = (s) => String(s || "").trim().toLowerCase();

export function buildGraph({ paths, progress, terms, now = Date.now() }) {
  const nodes = new Map();
  const links = [];
  const linkSet = new Set();
  const add = (n) => { if (!nodes.has(n.id)) nodes.set(n.id, { ...n, degree: 0 }); return nodes.get(n.id); };
  const link = (a, b, kind) => {
    if (!nodes.has(a) || !nodes.has(b) || a === b) return;
    const k = [a, b].sort().join("|");
    if (linkSet.has(k)) return;
    linkSet.add(k);
    links.push({ source: a, target: b, kind });
    nodes.get(a).degree++;
    nodes.get(b).degree++;
  };

  // Terms from the Notebook, and their subjects.
  const byName = new Map();
  for (const t of terms || []) {
    if (!t?.term) continue;
    // The same word saved twice: keep one node and join their related words.
    const dup = byName.get(key(t.term));
    if (dup) { dup.related = [...new Set([...dup.related, ...(t.related || [])])]; continue; }
    const subject = t.subject || "Other";
    add({ id: `subject:${subject}`, type: "subject", name: subject, color: subjectColor(subject), subject });
    const node = add({
      id: `term:${key(t.term)}`, type: "term", name: t.term, color: subjectColor(subject),
      subject, ref: `#/term/${t.id}`, text: t.translation || t.definition || "",
      mastery: mastery(t.card), due: !!t.card && t.card.due <= now,
    });
    byName.set(key(t.term), { node, t, related: [...(t.related || [])] });
    link(node.id, `subject:${subject}`, "subject");
  }
  for (const { node, related } of byName.values()) {
    for (const r of related) if (byName.has(key(r))) link(node.id, byName.get(key(r)).node.id, "related");
  }

  // Finished lessons, with their unit and path.
  for (const path of paths || []) {
    for (const unit of path.units || []) {
      const done = (unit.lessons || []).filter((l) => progress?.done?.[l.id]);
      if (!done.length) continue;
      const pathSubject = path.units[0]?.lessons[0]?.subject || "Other"; // a path takes the color of its main subject
      add({ id: `path:${path.id}`, type: "path", name: path.title, color: path.color, subject: pathSubject, ref: `#/path/${path.id}`, text: path.goal });
      // Tie each path to its subject, so lessons and terms form one connected brain (no loose islands).
      add({ id: `subject:${pathSubject}`, type: "subject", name: pathSubject, color: subjectColor(pathSubject), subject: pathSubject });
      link(`path:${path.id}`, `subject:${pathSubject}`, "subject");
      add({ id: `unit:${unit.id}`, type: "unit", name: unit.title, color: path.color, subject: pathSubject, ref: `#/path/${path.id}`, text: unit.es });
      link(`path:${path.id}`, `unit:${unit.id}`, "unit");
      for (const l of done) {
        add({ id: `lesson:${l.id}`, type: "lesson", name: l.title, color: path.color, subject: l.subject || pathSubject, ref: `#/lesson/${l.id}`, text: l.es, school: !!l.school });
        link(`unit:${unit.id}`, `lesson:${l.id}`, "lesson");
        for (const w of l.terms || []) if (byName.has(key(w.term))) link(`lesson:${l.id}`, byName.get(key(w.term)).node.id, "taught");
      }
    }
  }

  // Size: bigger = more connected (paths and subjects are always a bit bigger).
  const base = { path: 6, subject: 4.5, unit: 3, lesson: 2.2, term: 1 };
  for (const n of nodes.values()) n.val = base[n.type] + Math.min(4, n.degree * 0.35);
  return { nodes: [...nodes.values()], links };
}

// Neighbors of each node (used to highlight on hover).
export function neighborMap(graph) {
  const m = new Map(graph.nodes.map((n) => [n.id, new Set()]));
  for (const l of graph.links) {
    const a = typeof l.source === "object" ? l.source.id : l.source;
    const b = typeof l.target === "object" ? l.target.id : l.target;
    m.get(a)?.add(b);
    m.get(b)?.add(a);
  }
  return m;
}

// ---------- brain.md: a short summary for Claude ----------

export function buildSummary({ paths, progress, terms, now = Date.now() }) {
  const date = new Date(now).toLocaleDateString("en-CA");
  const lines = [`# StudyLab brain — ${date}`, "", "Generated by the app. What the student already knows. Read this first.", ""];

  lines.push("## Paths");
  for (const p of paths || []) {
    if (p.soon) { lines.push(`- ${p.title} (${p.id}): coming soon`); continue; }
    const all = (p.units || []).flatMap((u) => (u.lessons || []).map((l) => ({ ...l, unit: u })));
    const done = all.filter((l) => progress?.done?.[l.id]);
    const next = all.find((l) => !progress?.done?.[l.id]);
    lines.push(`- ${p.title} (${p.id}): ${done.length}/${all.length} lessons done` +
      (next ? `; next: ${next.id} "${next.title}" (unit ${next.unit.id})` : "; finished"));
  }

  const doneLessons = (paths || []).flatMap((p) => (p.units || []).flatMap((u) => u.lessons || []))
    .filter((l, i, a) => progress?.done?.[l.id] && a.findIndex((x) => x.id === l.id) === i);
  lines.push("", `## Lessons done (${doneLessons.length})`);
  for (const l of doneLessons) {
    const d = progress.done[l.id];
    lines.push(`- ${l.id} ${l.title} — best mistakes: ${d.best}, times: ${d.times}`);
  }

  const list = (terms || []).filter((t) => t?.term);
  const strong = list.filter((t) => mastery(t.card) >= 0.5);
  const weak = list.filter((t) => t.card && (t.card.lapses > 0 || (t.card.reps > 0 && mastery(t.card) < 0.3)));
  const due = list.filter((t) => t.card && t.card.due <= now);
  const bySubject = {};
  for (const t of list) bySubject[t.subject || "Other"] = (bySubject[t.subject || "Other"] || 0) + 1;

  lines.push("", `## Terms (${list.length})`);
  lines.push(`- by subject: ${Object.entries(bySubject).map(([s, n]) => `${s} ${n}`).join(", ") || "none"}`);
  lines.push(`- solid (${strong.length}): ${strong.map((t) => t.term).slice(0, 60).join(", ") || "none yet"}`);
  lines.push(`- weak, forgotten before (${weak.length}): ${weak.map((t) => t.term).slice(0, 40).join(", ") || "none"}`);
  lines.push(`- due for review now: ${due.length}`);

  const xpDays = Object.entries(progress?.xp || {}).filter(([, x]) => x > 0).sort();
  const last = xpDays.slice(-7).map(([d, x]) => `${d}: ${x}`).join(", ");
  lines.push("", "## Activity", `- daily goal: ${progress?.goal ?? 20} XP`, `- last days with XP: ${last || "none yet"}`);
  return lines.join("\n") + "\n";
}

