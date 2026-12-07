// ai.js — "AI fill": you type a term, the AI suggests the rest.
// Two options (chosen in Settings):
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

const SYSTEM_PROMPT = `You help a Costa Rican high-school student (technical school, informatics) build a study glossary.
The student gives a term and a subject. Reply with ONLY a JSON object, no other text, with these keys:
- "definition": clear definition in simple English (1-3 sentences, B1-B2 level)
- "translation": the term in Spanish
- "definitionEs": the same definition in Spanish
- "example": one example sentence in English using the term in a real tech/school context
- "related": array of 2-4 related terms (short strings)
- "questions": array of 2 objects {"q": question in English, "a": short answer} to quiz the student
Be accurate. If the term has several meanings, use the one that fits the subject.`;

function userPrompt(term, subject) {
  return `Term: "${term}"\nSubject: ${subject}`;
}

// The AI sometimes wraps JSON in ```json ... ```. Take the part between { and }.
function parseJson(text) {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("The AI did not return JSON.");
  const data = JSON.parse(text.slice(start, end + 1));
  return {
    definition: String(data.definition || ""),
    translation: String(data.translation || ""),
    definitionEs: String(data.definitionEs || ""),
    example: String(data.example || ""),
    related: Array.isArray(data.related) ? data.related.map(String) : [],
    questions: Array.isArray(data.questions)
      ? data.questions.filter((x) => x && x.q).map((x) => ({ q: String(x.q), a: String(x.a || "") }))
      : [],
  };
}

async function fillWithOllama(term, subject, s) {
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
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userPrompt(term, subject) },
        ],
      }),
    });
  } catch {
    throw new Error("Can't reach Ollama. Is it installed and running? (see Settings)");
  }
  if (!res.ok) throw new Error(`Ollama error ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return parseJson(data.message?.content || "");
}

async function fillWithClaude(term, subject, s) {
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
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: userPrompt(term, subject) }],
  });
  if (response.stop_reason === "refusal") throw new Error("Claude declined this request.");
  const text = response.content.filter((b) => b.type === "text").map((b) => b.text).join("");
  return parseJson(text);
}

export async function aiFill(term, subject) {
  const s = loadSettings();
  if (s.provider === "ollama") return fillWithOllama(term, subject, s);
  if (s.provider === "claude") return fillWithClaude(term, subject, s);
  throw new Error("AI is off. Choose Ollama or Claude in Settings.");
}
