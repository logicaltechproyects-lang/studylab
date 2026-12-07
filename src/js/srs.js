// srs.js — Spaced Repetition System (a simple version of the SM-2 algorithm).
// Idea: every time you remember a card, wait longer before showing it again.
// If you forget it, show it again soon.

const DAY = 24 * 60 * 60 * 1000;
const MIN = 60 * 1000;

// A brand-new card is due right now.
export function newCard() {
  return { due: Date.now(), interval: 0, ease: 2.5, reps: 0, lapses: 0 };
}

// rating: 1 = Again (forgot), 2 = Hard, 3 = Good, 4 = Easy
export function review(card, rating, now = Date.now()) {
  const c = { ...card };
  if (rating === 1) {
    c.lapses += 1;
    c.reps = 0;
    c.interval = 0;
    c.ease = Math.max(1.3, c.ease - 0.2);
    c.due = now + 10 * MIN; // see it again in 10 minutes
    return c;
  }
  c.reps += 1;
  if (rating === 2) c.ease = Math.max(1.3, c.ease - 0.15);
  if (rating === 4) c.ease += 0.15;

  if (c.reps === 1) c.interval = rating === 4 ? 4 : 1;      // days
  else if (c.reps === 2) c.interval = rating === 2 ? 3 : 6;
  else c.interval = Math.round(c.interval * (rating === 2 ? 1.2 : c.ease) * (rating === 4 ? 1.3 : 1));

  c.due = now + c.interval * DAY;
  return c;
}

export const isDue = (card, now = Date.now()) => card.due <= now;

// Text for the buttons, e.g. "Good · 6d"
export function previewInterval(card, rating) {
  const next = review(card, rating, 0);
  const ms = next.due;
  if (ms < DAY) return Math.round(ms / MIN) + "m";
  return Math.round(ms / DAY) + "d";
}
