// Local-first persistence. All app data lives in one object saved to localStorage.
// Shape matches the spec's data model: songs, licks, srs, rhythm, practiceDays, settings.

const STORAGE_KEY = 'guitar-practice-v1';
const MAX_PRACTICE_DAYS = 400;

function defaults() {
  return {
    songs: [],
    deletedSongs: [],                            // ids, so a sync merge doesn't bring deleted songs back
    licks: {},                                   // lickId -> { status, bestTempo, lastPracticed }
    srs: { fretboard: {}, scales: {}, theory: {}, keys: {}, ear: {} },
    rhythm: { levels: {}, calibrationMs: 0 },    // level -> { best, attempts, recent: [] }
    practiceDays: [],                            // 'YYYY-MM-DD' strings
    settings: {
      noteNaming: 'sharps',                      // 'sharps' | 'flats' | 'both'
      fretQuiz: { mode: 'name', strings: [4, 5], from: 0, to: 5 },
      scaleQuiz: { mode: 'tap', scale: 'minorPent', key: 'A', box: 'any' },
      rhythm: { level: 1, bpm: 80, bars: 1, view: 'staff', showTaps: false },   // view: 'staff' | 'tab'
      jam: { key: 'A', bpm: 90 },
      ear: { set: 'chord', key: 'A' },
      metronome: { bpm: 80, beatsPerBar: 4 },
      showCircle: false,
    },
  };
}

const isPlainObject = (v) => v && typeof v === 'object' && !Array.isArray(v);

// Copy saved values over the defaults, so new settings added later get default values.
function merge(base, saved) {
  for (const [key, value] of Object.entries(saved)) {
    if (isPlainObject(value) && isPlainObject(base[key])) merge(base[key], value);
    else base[key] = value;
  }
  return base;
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return merge(defaults(), saved || {});
  } catch {
    return defaults();
  }
}

let data = load();
const listeners = new Set();

function persist() {
  data.updatedAt = Date.now();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  for (const fn of listeners) fn();
}

export const getState = () => data;

/** Change state inside fn, then save. */
export function update(fn) {
  fn(data);
  persist();
}

/** Call fn after every saved change (used by cloud sync). Returns an unsubscribe function. */
export function onChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Replace everything with a copy from the cloud, keeping its timestamp (so it doesn't look like a new local change). */
export function replaceFromCloud(cloudData) {
  data = merge(defaults(), cloudData);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

/** Local date as YYYY-MM-DD. */
export function todayStr(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function markPracticed() {
  const today = todayStr();
  if (data.practiceDays.includes(today)) return;
  update((st) => {
    st.practiceDays.push(today);
    st.practiceDays = st.practiceDays.slice(-MAX_PRACTICE_DAYS);
  });
}

/** Consecutive practice days ending today (or yesterday, so the streak survives until you play). */
export function streak() {
  const days = new Set(data.practiceDays);
  const d = new Date();
  if (!days.has(todayStr(d))) d.setDate(d.getDate() - 1);
  let count = 0;
  while (days.has(todayStr(d))) {
    count++;
    d.setDate(d.getDate() - 1);
  }
  return count;
}

export const exportData = () => JSON.stringify(data, null, 2);

export function importData(text) {
  const parsed = JSON.parse(text);           // throws on bad JSON; caller shows the error
  if (!isPlainObject(parsed)) throw new Error('Not a backup file');
  data = merge(defaults(), parsed);
  persist();
}
