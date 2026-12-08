// english.js — helpers for learning English words: how to USE them, not only what they mean.
// Flashcards for English words come in 3 modes:
//   "meaning" → you see the word, recall what it means (classic card)
//   "recall"  → you see the meaning, TYPE the word
//   "cloze"   → you see a sentence with a blank, TYPE the missing word

export const POS = ["noun", "verb", "adjective", "adverb", "phrasal verb", "expression", "other"];

export const isEnglish = (t) => t.subject === "English";

// Escape special regex characters so a word like "C++" doesn't break the search.
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Find the word inside a sentence, also with common endings:
// "deploy" matches "deployed", "deploys", "deploying"; "commit" matches "committed".
export function findWord(sentence, word) {
  if (!sentence || !word) return null;
  const w = word.trim();
  const base = w.replace(/e$/i, ""); // "use" → "us" so "using" matches
  const re = new RegExp(`\\b(${reEsc(w)}|${reEsc(base)}\\w{0,4})\\b`, "i");
  const m = re.exec(sentence);
  return m ? { index: m.index, text: m[0] } : null;
}

// Split a sentence into the part before the word, the word, and the part after.
export function makeCloze(sentence, word) {
  const m = findWord(sentence, word);
  if (!m) return null;
  return {
    before: sentence.slice(0, m.index),
    answer: m.text,
    after: sentence.slice(m.index + m.text.length),
  };
}

// Distance between two words = how many letters you must change (Levenshtein).
function distance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return d[a.length][b.length];
}

const norm = (s) => String(s || "").toLowerCase().trim().replace(/[.,!?;:"“”]/g, "").replace(/\s+/g, " ");

// Returns "right", "almost" (1 typo in a long word) or "wrong".
export function checkAnswer(input, answers) {
  const x = norm(input);
  if (!x) return "wrong";
  const list = answers.map(norm).filter(Boolean);
  if (list.includes(x)) return "right";
  if (list.some((a) => a.length >= 5 && distance(a, x) <= 1)) return "almost";
  return "wrong";
}

// Which kind of card to show today. New words start with "meaning";
// once you know them a bit, the app mixes in typing and fill-in-the-blank.
// Since 4.1 every term (not only English words) can be asked in the 3 ways: recalling the word
// from its meaning and completing a real sentence are stronger practice than only reading the answer.
export function pickMode(t) {
  const modes = ["meaning"];
  if (t.definition || t.translation) modes.push("recall");
  const sentences = [t.example, ...(t.sentences || []).map((s) => s.text)].filter(Boolean);
  if (sentences.some((s) => findWord(s, t.term))) modes.push("cloze", "cloze");
  if (t.card.reps === 0 && modes.length > 1) return "meaning";
  return modes[Math.floor(Math.random() * modes.length)];
}

// A random sentence that contains the word (for cloze cards).
export function sentenceFor(t) {
  const all = [t.example, ...(t.sentences || []).map((s) => s.text)].filter((s) => s && findWord(s, t.term));
  return all[Math.floor(Math.random() * all.length)] || "";
}
