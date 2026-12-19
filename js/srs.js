// Shared spaced-repetition system (Leitner boxes 0-5).
// Every quiz records answers here, and asks pick() which item to show next.

import { getState, update, markPracticed } from './store.js';

export const SLOW_MS = 4000;

const MIN = 60 * 1000;
const DAY = 24 * 60 * MIN;
// How long an item rests in each box before it is "due" again.
const INTERVALS = [0, 10 * MIN, 1 * DAY, 3 * DAY, 7 * DAY, 21 * DAY];

const items = (category) => getState().srs[category] || {};

/**
 * Record one answer.
 * Correct and fast: up a box. Correct but slow: stays. Wrong: back to box 0 (or 1 if it was well learned).
 */
export function record(category, key, correct, ms, slowMs = SLOW_MS) {
  update((st) => {
    const bucket = (st.srs[category] ||= {});
    const item = (bucket[key] ||= { box: 0, seen: 0, correct: 0, avgMs: 0, lastSeen: 0 });
    item.seen++;
    item.avgMs = Math.round(item.avgMs + (ms - item.avgMs) / item.seen);
    if (correct) {
      item.correct++;
      if (ms <= slowMs) item.box = Math.min(5, item.box + 1);
    } else {
      item.box = item.box >= 3 ? 1 : 0;
    }
    item.slow = correct && ms > slowMs;
    item.lastSeen = Date.now();
  });
  markPracticed();
}

const isDue = (item) => Date.now() - item.lastSeen >= INTERVALS[item.box];

// Higher weight = more likely to be picked.
function weight(item) {
  if (!item) return 4;                       // unseen: steady trickle of new material
  let w = ((6 - item.box) ** 2) / 4;         // box 0 → 9, box 5 → 0.25
  if (isDue(item)) w *= 3;
  if (item.slow) w *= 1.5;                   // slow answers come back sooner
  return w;
}

/** Choose the next key from candidates, favouring weak and due items, never repeating `avoid`. */
export function pick(category, candidates, avoid) {
  const bucket = items(category);
  const pool = candidates.length > 1 ? candidates.filter((k) => k !== avoid) : candidates;
  const weights = pool.map((k) => weight(bucket[k]));
  let roll = Math.random() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

/** Counts of mastered (box 4-5), in progress, and unseen among `keys`. */
export function summarize(category, keys) {
  const bucket = items(category);
  let mastered = 0, learning = 0;
  for (const k of keys) {
    const item = bucket[k];
    if (!item) continue;
    if (item.box >= 4) mastered++;
    else learning++;
  }
  return { mastered, learning, unseen: keys.length - mastered - learning, total: keys.length };
}

/** Items already seen that need work: low box, due for review, or answered slowly. */
export function weakCount(category, keys) {
  const bucket = items(category);
  return keys.filter((k) => {
    const item = bucket[k];
    return item && (item.box <= 1 || isDue(item) || item.slow);
  }).length;
}
