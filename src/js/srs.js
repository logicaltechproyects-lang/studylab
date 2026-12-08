// srs.js — Spaced Repetition System.
// Since StudyLab 4.1 the schedule uses FSRS (Free Spaced Repetition Scheduler), the modern algorithm
// that Anki adopted. It models your memory with two numbers per card — stability (how long you keep it)
// and difficulty — and shows the card when your chance of remembering drops to about 90%.
// FSRS needs fewer reviews than the old SM-2 for the same memory.
// Library: ts-fsrs 5.4.2 (MIT, https://github.com/open-spaced-repetition/ts-fsrs), saved in src/vendor.
//
// A StudyLab card keeps the old simple fields (due, interval, reps, lapses) so the rest of the app
// works as before, plus `fsrs` with the memory state. Old SM-2 cards are converted on their next review.

import { fsrs, createEmptyCard, Rating, State } from "../vendor/ts-fsrs.js";

const DAY = 24 * 60 * 60 * 1000;
const MIN = 60 * 1000;
const scheduler = fsrs({ request_retention: 0.9, enable_fuzz: false, enable_short_term: true });
const RATINGS = { 1: Rating.Again, 2: Rating.Hard, 3: Rating.Good, 4: Rating.Easy };
export const LEECH_LAPSES = 4; // forgotten 4+ times = a "leech" (Anki's name): it needs a new way to learn it

// A brand-new card is due right now.
export function newCard(now = Date.now()) {
  return { due: now, interval: 0, ease: 2.5, reps: 0, lapses: 0 };
}

// Turn a StudyLab card into the shape ts-fsrs expects.
function toFsrs(card, now) {
  if (card.fsrs) {
    return { ...card.fsrs, due: new Date(card.due), last_review: card.fsrs.last_review ? new Date(card.fsrs.last_review) : undefined, reps: card.reps, lapses: card.lapses };
  }
  if (!card.reps) return createEmptyCard(new Date(card.due || now));
  // Old SM-2 card: start FSRS from what we know (its interval is about how long you kept it).
  const interval = Math.max(1, card.interval || 1);
  return {
    due: new Date(card.due), stability: interval, difficulty: 5, elapsed_days: 0, scheduled_days: interval,
    learning_steps: 0, reps: card.reps, lapses: card.lapses || 0, state: State.Review,
    last_review: new Date(card.due - interval * DAY),
  };
}

// rating: 1 = Again (forgot), 2 = Hard, 3 = Good, 4 = Easy
export function review(card, rating, now = Date.now()) {
  const next = scheduler.next(toFsrs(card, now), new Date(now), RATINGS[rating]).card;
  return {
    due: next.due.getTime(),
    interval: next.scheduled_days,
    ease: card.ease ?? 2.5,
    reps: next.reps,
    lapses: next.lapses,
    fsrs: {
      stability: next.stability, difficulty: next.difficulty, elapsed_days: next.elapsed_days,
      scheduled_days: next.scheduled_days, learning_steps: next.learning_steps, state: next.state,
      last_review: next.last_review ? next.last_review.getTime() : now,
    },
  };
}

export const isDue = (card, now = Date.now()) => card.due <= now;
export const isLeech = (card) => (card?.lapses || 0) >= LEECH_LAPSES;

// Text for the grade buttons, e.g. "Good · 3d"
export function previewInterval(card, rating, now = Date.now()) {
  const ms = review(card, rating, now).due - now;
  if (ms < 60 * MIN) return Math.max(1, Math.round(ms / MIN)) + "m";
  if (ms < DAY) return Math.round(ms / (60 * MIN)) + "h";
  if (ms < 60 * DAY) return Math.round(ms / DAY) + "d";
  return Math.round(ms / (30 * DAY)) + "mo";
}
