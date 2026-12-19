// Combine two copies of the app's progress (this device + the cloud) without losing either side.
// Pure function: takes two state objects, returns a new merged one. Used by sync.js.
//
// Rules, part by part:
//   practiceDays   union of both (your streak counts days from either device)
//   srs (quizzes)  per item: the copy answered most recently decides the box; counts take the max
//   rhythm         per level: best = max; attempt logs combined (no duplicates); counts adjusted to match
//   licks          per lick: furthest status, best tempo = max, latest practice date
//   songs          union by id; if both edited one, the later edit wins; deleted on either = deleted
//   settings       this device's (tempo, view, etc. are personal to the device), except
//                  rhythm level, which takes the higher one
//   calibration    this device's (it depends on the device's audio latency)

import { LICK_STATUSES } from './data/licks.js';

const clone = (v) => structuredClone(v ?? {});
const LICK_RANK = Object.fromEntries(LICK_STATUSES.map(([status], i) => [status, i]));

export function mergeProgress(local, remote) {
  const out = clone(local);
  remote = remote || {};

  out.practiceDays = [...new Set([...(local.practiceDays || []), ...(remote.practiceDays || [])])].sort().slice(-400);

  out.srs = mergeEach(local.srs, remote.srs, (catA, catB) => mergeEach(catA, catB, mergeSrsItem));
  out.licks = mergeEach(local.licks, remote.licks, mergeLick);
  out.rhythm = { ...clone(local.rhythm), levels: mergeEach(local.rhythm?.levels, remote.rhythm?.levels, mergeRhythmLevel) };
  out.songs = mergeSongs(local, remote);
  out.deletedSongs = [...new Set([...(local.deletedSongs || []), ...(remote.deletedSongs || [])])];

  const level = Math.max(local.settings?.rhythm?.level || 1, remote.settings?.rhythm?.level || 1);
  if (out.settings?.rhythm) out.settings.rhythm.level = level;

  out.updatedAt = Math.max(local.updatedAt || 0, remote.updatedAt || 0);
  return out;
}

/** Merge two { key: value } maps; keys in both go through mergeFn(a, b). */
function mergeEach(a = {}, b = {}, mergeFn) {
  const out = {};
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (!(key in b)) out[key] = clone(a[key]);
    else if (!(key in a)) out[key] = clone(b[key]);
    else out[key] = mergeFn(a[key], b[key]);
  }
  return out;
}

// The most recent answer reflects what you know now, so its box wins.
function mergeSrsItem(a, b) {
  const newer = (b.lastSeen || 0) > (a.lastSeen || 0) ? b : a;
  return { ...clone(newer), seen: Math.max(a.seen || 0, b.seen || 0), correct: Math.max(a.correct || 0, b.correct || 0) };
}

function mergeLick(a, b) {
  return {
    ...clone(a),
    status: (LICK_RANK[b.status] ?? 0) > (LICK_RANK[a.status] ?? 0) ? b.status : a.status,
    bestTempo: Math.max(a.bestTempo || 0, b.bestTempo || 0) || a.bestTempo || b.bestTempo,
    lastPracticed: [a.lastPracticed, b.lastPracticed].filter(Boolean).sort().at(-1) ?? a.lastPracticed,
  };
}

// An attempt's identity: its timestamp if it has one, else its whole content.
const attemptKey = (entry) => (entry.t ? `t${entry.t}` : JSON.stringify(entry));

// Start from whichever copy has more attempts, then add the other copy's attempts it doesn't have.
function mergeRhythmLevel(a, b) {
  const [base, other] = (b.attempts || 0) > (a.attempts || 0) ? [b, a] : [a, b];
  const out = clone(base);
  const known = new Set((base.log || []).map(attemptKey));
  const extra = (other.log || []).filter((entry) => !known.has(attemptKey(entry)));

  out.best = Math.max(a.best || 0, b.best || 0);
  if (a.sightBest != null || b.sightBest != null) out.sightBest = Math.max(a.sightBest || 0, b.sightBest || 0);
  if (!extra.length) return out;

  out.attempts = (base.attempts || 0) + extra.length;
  out.heard = (base.heard || 0) + extra.filter((e) => e.heard).length;
  out.sightAttempts = (base.sightAttempts || 0) + extra.filter((e) => !e.heard).length;
  out.log = [...(base.log || []), ...extra]
    .sort((x, y) => (x.t || 0) - (y.t || 0) || (x.date || '').localeCompare(y.date || ''))
    .slice(-50);
  out.recent = out.log.slice(-10).map((e) => e.score);
  return out;
}

/** True if two states hold the same progress (ignores key order and the updatedAt stamp). */
export function sameProgress(a, b) {
  const canonical = (v) => {
    if (Array.isArray(v)) return v.map(canonical);
    if (v && typeof v === 'object') {
      return Object.fromEntries(Object.keys(v).filter((k) => k !== 'updatedAt' && v[k] !== undefined).sort().map((k) => [k, canonical(v[k])]));
    }
    return v;
  };
  return JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
}

function mergeSongs(local, remote) {
  const deleted = new Set([...(local.deletedSongs || []), ...(remote.deletedSongs || [])]);
  const byId = new Map();
  for (const song of [...(local.songs || []), ...(remote.songs || [])]) {
    const current = byId.get(song.id);
    if (!current || (song.updatedAt || 0) > (current.updatedAt || 0)) byId.set(song.id, clone(song));
  }
  return [...byId.values()].filter((s) => !deleted.has(s.id));
}
