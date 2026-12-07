// ai.js — the AI helper. Two jobs:
//   1. aiFill(term, subject): you type a term, the AI suggests the rest.
//   2. aiCheckSentence(word, meaning, sentence): checks a sentence YOU wrote with an English word.
// Two providers (chosen in Settings):
//   - Ollama: an AI that runs on your own PC. Free and offline.
//   - Claude: Anthropic's API. Online, needs an API key, costs a little.

export const SETTINGS_KEY = "studylab.settings";

export const DEFAULT_SETTINGS = {
  provider: "none",          // "none" | "ollama" | "claude"
  ollamaUrl: "http://localhost:11434",
  ollamaModel: "llama3.2",
  claudeKey: "",
  claudeModel: "claude-opus-5-5",
};

export function loadSettings() {
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}") };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(s) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
}

export const aiOn = () => loadSettings().provider !== "none";

// ---------- prompts ----------

const FILL_PROMPT = `You help a Costa Rican high-school student (technical school, informatics) build a study glossary.
The student gives a term and a subject. Reply with ONLY a JSON object, no other text, with these keys:
- "definition": clear definition in simple English (1-3 sentences, B1-B2 level)
- "translation": the term in Spanish
- "definitionEs": the same definition in Spanish
- "pos": part of speech in English, one of: noun, verb, adjective, adverb, phrasal verb, expression, other
- "example": one natural example sentence in English that uses the exact term
- "related": array of 2-4 related terms (short strings)
- "questions": array of 2 objects {"q": question in English, "a": short answer} to quiz the student
Be accurate. If the term has several meanings, use the one that fits the subject.
If the subject is English, the student is learning advanced and technical English vocabulary:
explain the everyday meaning, and make the example sound like real English (work, technology or daily life).`;

const CHECK_PROMPT = `You are a friendly English teacher for a Spanish-speaking high-school student (B1-B2 level).
The student wrote ONE sentence to practice a word. Check grammar, spelling and whether the word is used correctly.
Reply with ONLY a JSON object, no other text, with these keys:
- "correct": true if the sentence is correct and natural, false otherwise
- "feedback": 1-2 short sentences in simple English explaining what is good or what to fix
- "feedbackEs": the same feedback in Spanish
- "improved": the corrected or more natural version of the sentence (same idea)`;

// ---------- calling the AI ----------

// The AI sometimes wraps JSON in ```json ... ```. Take the part between { and }.
function parseJson(text) {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("The AI did not return JSON.");
  return JSON.parse(text.slice(start, end + 1));
}

async function askOllama(system, user, s) {
  let res;
  try {
    res = await fetch(`${s.ollamaUrl.replace(/\/$/, "")}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: s.ollamaModel,
        stream: false,
        format: "json",
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
    });
  } catch {
    throw new Error("Can't reach Ollama. Is it installed and running? (see Settings)");
  }
  if (!res.ok) throw new Error(`Ollama error ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return data.message?.content || "";
}

async function askClaude(system, user, s) {
  if (!s.claudeKey) throw new Error("Add your Claude API key in Settings first.");
  // The official Anthropic SDK, loaded from a CDN (needs internet, like the API itself).
  const { default: Anthropic } = await import("https://esm.sh/@anthropic-ai/sdk");
  const client = new Anthropic({
    apiKey: s.claudeKey,
    // Normally an API key must never be in a web page. It is OK here only because
    // this app runs on YOUR PC and only you use it. Never publish the app with a key inside.
    dangerouslyAllowBrowser: true,
  });
  const response = await client.beta.messages.create({
    model: s.claudeModel,
    max_tokens: 2000,
    output_config: { effort: "low" },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default", // if the model declines, the API retries on a fallback model
    system,
    messages: [{ role: "user", content: user }],
  });
  if (response.stop_reason === "refusal") throw new Error("Claude declined this request.");
  return response.content.filter((b) => b.type === "text").map((b) => b.text).join("");
}

async function askJson(system, user) {
  const s = loadSettings();
  if (s.provider === "ollama") return parseJson(await askOllama(system, user, s));
  if (s.provider === "claude") return parseJson(await askClaude(system, user, s));
  throw new Error("AI is off. Choose Ollama or Claude in Settings.");
}

// ---------- public functions ----------

export async function aiFill(term, subject) {
  const data = await askJson(FILL_PROMPT, `Term: "${term}"\nSubject: ${subject}`);
  return {
    definition: String(data.definition || ""),
    translation: String(data.translation || ""),
    definitionEs: String(data.definitionEs || ""),
    pos: String(data.pos || "").toLowerCase(),
    example: String(data.example || ""),
    related: Array.isArray(data.related) ? data.related.map(String) : [],
    questions: Array.isArray(data.questions)
      ? data.questions.filter((x) => x && x.q).map((x) => ({ q: String(x.q), a: String(x.a || "") }))
      : [],
  };
}

export async function aiCheckSentence(word, meaning, sentence) {
  const data = await askJson(CHECK_PROMPT,
    `Word: "${word}"\nMeaning: ${meaning || "(not given)"}\nStudent's sentence: "${sentence}"`);
  return {
    correct: data.correct === true || data.correct === "true",
    feedback: String(data.feedback || ""),
    feedbackEs: String(data.feedbackEs || ""),
    improved: String(data.improved || ""),
  };
}
