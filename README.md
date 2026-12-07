# StudyLab ▓ >_

My personal study notebook + flashcards for informatics, English, math, economy and more.
Version 1: **Term Notebook** — write down every new term, and the app turns it into a flashcard.

## How to open it
1. Double-click **StudyLab.bat** on the Desktop (or `start-studylab.bat` in this folder).
2. A black window opens (the server) — leave it open. The browser opens at **http://localhost:5173**.
3. Install it as an app: in Chrome/Edge, click the install icon in the address bar (or menu → "Install StudyLab").

⚠ Always use the same address `http://localhost:5173`. Your terms are saved for that address only.
Make a backup sometimes: Settings → Export backup.

## How to use it
| Key | Action |
|---|---|
| `N` | new term |
| `R` | review flashcards |
| `/` | search the notebook |
| `Space` | show answer |
| `1` `2` `3` `4` | Again / Hard / Good / Easy |
| `Ctrl+Enter` | save the term |

## AI fill (optional)
⚙ Settings → choose:
- **Ollama** (offline, free): install from ollama.com, run `ollama pull llama3.2`, keep Ollama open.
- **Claude** (online): paste an API key from console.anthropic.com. Never share the app with your key inside.

## How the code works (read this to learn!)
| File | What it does | What you learn |
|---|---|---|
| `index.html` | the page skeleton | HTML |
| `css/style.css` | the dark theme | CSS, variables, grid, flexbox |
| `js/app.js` | screens, buttons, shortcuts | DOM, events, routing |
| `js/db.js` | saves terms in the browser | databases (IndexedDB), Promises |
| `js/srs.js` | decides when a card comes back | algorithms (spaced repetition) |
| `js/ai.js` | asks the AI to fill a term | APIs, JSON, fetch |
| `sw.js` | makes it work offline | service workers, cache |
| `tests/e2e.mjs` | robot that clicks the app to test it | automated testing |

Plan for next versions: see `PLAN.md`.
