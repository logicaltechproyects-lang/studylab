# StudyLab — Personal study app (plan v1, 2026-12-06)

Personal, offline study app for the CTPR San Carlos informática year.
Owner: only me. Device: Windows PC. Language: English first, Spanish as helper.

## Decisions
- **Type:** installable browser app (PWA), runs offline in Chrome/Edge with its own icon.
- **Look:** dark "hacker" theme — dark background, neon accents, monospace font for code.
- **Language:** English UI; every term can carry a Spanish translation.
- **AI:** both — Ollama (offline, free) and Claude API (online), chosen in settings. Optional; the app works without AI.
- **Data:** stays on the PC (IndexedDB), with export/import to a JSON file for backups.

## Core idea: the Term Notebook
When I learn a new term I write it down. Each term has:
- term, subject tag (Programming, Hardware, Tools, AI, Math, English, Economy), related terms (links)
- definition in English + Spanish, an example sentence, pronunciation (the app speaks it)
- "AI fill": I type the word, the AI suggests definition/example/quiz questions, and I edit them
- it becomes a **flashcard** automatically (spaced repetition: the app shows it again right before I would forget it)

## Modules (by priority)
1. **Term Notebook + Flashcards** (version 1)
2. **Notes** — class notes in Markdown with code blocks, images, search, links to terms
3. **Practice** — Python editor in the browser (Pyodide) with exercises that check themselves, binary/hex drills, CMD/Linux terminal simulator
4. Later: quizzes + "Prueba nacional" mode, progress dashboard (review history, per-subject progress), planner, AI tutor chat

## Subjects covered
Programming · Hardware & Software · Tools (Git, VS Code, terminal, networks) · AI ·
Math (logic, Boolean algebra, number systems, functions, statistics) · Advanced + Technical English ·
Economy (personal finance in colones, interest, inflation, entrepreneurship).

## Tech stack (we learn it as we build)
- Phase 1: HTML + CSS + JavaScript, IndexedDB, Web Speech API (speech)
- Phase 2: Vite (+ maybe React), service worker for offline/installable, Git + GitHub
- Phase 3: Pyodide (Python), Ollama / Claude API connection

## Roadmap
- **Dec–Jan:** set up tools (Node.js, VS Code, Git) → build version 1: app shell, dark theme, Term Notebook, flashcards, export/import
- **Feb–Apr:** Notes module, installable/offline, GitHub repo, AI fill
- **May–Aug:** Practice module (Python, binary, terminal simulator)
- **Sep–Nov:** quizzes, exam mode, dashboard, AI tutor

## Way of working
Claude works as teacher + programmer: explains each step, I write part of the code,
Claude reviews it. No copying answers without understanding them.
