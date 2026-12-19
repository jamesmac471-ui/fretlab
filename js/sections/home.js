// Home / Today: streak, a suggested short session built from weak spots, progress, settings and backup.

import { h, progressBar, select, setChildren, toast } from '../ui.js';
import { getState, update, streak, exportData, importData, todayStr } from '../store.js';
import * as sync from '../sync.js';
import { summarize, weakCount } from '../srs.js';
import { LICKS, UNITS } from '../data/licks.js';
import * as fretboard from './fretboard-quiz.js';
import * as scales from './scales.js';
import * as ear from './ear.js';
import * as theory from './theory.js';
import * as keys from './keys.js';

const QUIZZES = [
  { cat: 'fretboard', label: 'Fretboard', route: 'fretboard', keys: fretboard.allKeys, noun: 'notes' },
  { cat: 'scales', label: 'Scales', route: 'scales', keys: scales.allKeys, noun: 'scale tasks' },
  { cat: 'ear', label: 'Ear', route: 'ear', keys: ear.allKeys, noun: 'degrees by ear' },
  { cat: 'keys', label: 'Keys', route: 'keys', keys: keys.allKeys, noun: 'key questions' },
  { cat: 'theory', label: 'Theory', route: 'theory', keys: theory.allKeys, noun: 'questions' },
];

// The app-style grid at the top of Home. `cat` adds a badge with how many items are due for review.
const TILES = [
  { route: 'licks', label: 'Licks & Jam', icon: '🎸' },
  { route: 'fretboard', label: 'Fretboard', icon: '🎯', cat: 'fretboard' },
  { route: 'scales', label: 'Scales', icon: '🪜', cat: 'scales' },
  { route: 'ear', label: 'Ear', icon: '👂', cat: 'ear' },
  { route: 'rhythm', label: 'Rhythm', icon: '🥁' },
  { route: 'keys', label: 'Keys', icon: '🔑', cat: 'keys' },
  { route: 'theory', label: 'Theory', icon: '📖', cat: 'theory' },
  { route: 'songs', label: 'Songs', icon: '🎵' },
  { route: 'glossary', label: 'Dictionary', icon: '📚' },
];

function tileGrid() {
  return h('nav', { class: 'tiles' }, TILES.map((t) => {
    const quiz = t.cat && QUIZZES.find((q) => q.cat === t.cat);
    const due = quiz ? weakCount(quiz.cat, quiz.keys()) : 0;
    return h('a', { class: 'tile', href: `#/${t.route}` },
      due ? h('span', { class: 'badge', title: `${due} to review` }, due) : null,
      h('span', { class: 'icon', 'aria-hidden': 'true' }, t.icon),
      h('span', { class: 'name' }, t.label));
  }));
}

const isClean = (id) => ['clean', 'jam'].includes(getState().licks[id]?.status);

/** 3-4 short blocks: the weakest quiz areas, the next lick, and rhythm. */
function buildSession() {
  const items = [];
  const weak = QUIZZES
    .map((q) => ({ ...q, weak: weakCount(q.cat, q.keys()), seen: summarize(q.cat, q.keys()) }))
    .sort((a, b) => b.weak - a.weak);

  for (const q of weak.slice(0, 2)) {
    const started = q.seen.mastered + q.seen.learning > 0;
    items.push({
      title: q.label,
      why: q.weak ? `${q.weak} ${q.noun} need review (missed, slow or due)` : started ? 'Keep it fresh: a few minutes' : 'Not started yet: one tap to begin',
      href: `#/${q.route}`,
    });
  }

  // Lick: one you're learning that you haven't played for the longest time, else the next new one.
  const learning = LICKS.filter((l) => getState().licks[l.id]?.status === 'learning')
    .sort((a, b) => (getState().licks[a.id].lastPracticed || '').localeCompare(getState().licks[b.id].lastPracticed || ''));
  const nextNew = LICKS.find((l) => !getState().licks[l.id] || getState().licks[l.id].status === 'new');
  const lick = learning[0] || nextNew;
  if (lick) {
    items.push({
      title: `Lick: ${lick.name}`,
      why: learning[0] ? `Learning, last played ${getState().licks[lick.id].lastPracticed || 'never'}` : `Next in Unit ${lick.unit}: ${lick.teaches}`,
      href: `#/licks?lick=${lick.id}`,
    });
  }

  const level = getState().settings.rhythm.level;
  const best = getState().rhythm.levels[level]?.best;
  items.push({ title: `Rhythm level ${level}`, why: best ? `Best so far ${best}%` : 'Read and tap one bar', href: '#/rhythm' });
  return items;
}

export function render(root) {
  const days = streak();
  const practicedToday = getState().practiceDays.includes(todayStr());

  root.append(
    h('div', { class: 'card streak' },
      h('b', {}, days),
      h('span', {}, `day${days === 1 ? '' : 's'} streak`),
      h('span', { class: 'muted small' }, practicedToday ? ' · practiced today ✓' : ' · answer anything to count today')),

    tileGrid(),

    h('h2', {}, "Today's session"),
    h('div', { class: 'card' }, buildSession().map((item) =>
      h('div', { class: 'session-item' },
        h('div', {}, h('strong', {}, item.title), h('div', { class: 'why' }, item.why)),
        h('a', { class: 'btn primary', href: item.href }, 'Go')))),

    h('h2', {}, 'Progress'),
    h('div', { class: 'card' },
      QUIZZES.map((q) => progressBar(summarize(q.cat, q.keys()), `${q.label}:`)),
      h('div', { class: 'progress-legend', style: { marginTop: '10px' } },
        Object.entries(UNITS).map(([unit, name]) => {
          const licks = LICKS.filter((l) => l.unit === Number(unit));
          return h('div', {}, `Licks Unit ${unit} (${name}): ${licks.filter((l) => isClean(l.id)).length} of ${licks.length} clean`);
        }))),

    sync.isConfigured() ? syncCard() : null,
    settingsCard());
}

let unsubscribeSync = null;
export function cleanup() { unsubscribeSync?.(); unsubscribeSync = null; }

/** Sign in / out of cloud sync and show when it last synced. */
function syncCard() {
  const card = h('div', { class: 'card' });
  const ago = (t) => {
    if (!t) return 'not yet';
    const mins = Math.round((Date.now() - t) / 60000);
    return mins < 1 ? 'just now' : mins < 60 ? `${mins} min ago` : new Date(t).toLocaleString();
  };

  const draw = (s) => {
    if (s.state === 'signed-in') {
      setChildren(card,
        h('strong', {}, 'Sync: on'),
        h('p', { class: 'muted small' }, `Signed in as ${s.email}. Last synced ${ago(s.lastSynced)}.`),
        s.error ? h('p', { class: 'bad small' }, s.error) : null,
        h('div', { class: 'row' },
          h('button', { class: 'btn', onclick: () => sync.syncNow() }, 'Sync now'),
          h('button', { class: 'btn', onclick: () => sync.signOut() }, 'Sign out')));
      return;
    }
    const email = h('input', { type: 'email', placeholder: 'Email', autocomplete: 'email' });
    const password = h('input', { type: 'password', placeholder: 'Password (6+ characters)', autocomplete: 'current-password' });
    const message = h('p', { class: 'muted small' }, 'Sign in to keep your progress the same on your phone and computer.');
    const attempt = (fn) => async () => {
      try {
        const result = await fn(email.value.trim(), password.value);
        if (typeof result === 'string') message.textContent = result;
      } catch (err) {
        message.textContent = err.message;
      }
    };
    setChildren(card,
      h('strong', {}, 'Sync'),
      message,
      h('div', { class: 'stack' }, email, password),
      h('div', { class: 'row', style: { marginTop: '8px' } },
        h('button', { class: 'btn primary', onclick: attempt(sync.signIn) }, 'Sign in'),
        h('button', { class: 'btn', onclick: attempt(sync.signUp) }, 'Create account')));
  };

  draw(sync.getStatus());
  cleanup();
  unsubscribeSync = sync.onStatus(draw);
  return card;
}

function settingsCard() {
  const fileInput = h('input', {
    type: 'file', accept: 'application/json,.json', class: 'hidden',
    onchange: async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        importData(await file.text());
        toast('Backup restored');
        location.hash = '#/home';
        location.reload();
      } catch (err) {
        toast(`Could not restore: ${err.message}`);
      }
    },
  });

  const download = () => {
    const blob = new Blob([exportData()], { type: 'application/json' });
    const link = h('a', { href: URL.createObjectURL(blob), download: `guitar-practice-${todayStr()}.json` });
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };

  return h('details', { class: 'card' },
    h('summary', {}, h('strong', {}, 'Settings & backup')),
    h('div', { class: 'stack', style: { marginTop: '10px' } },
      h('label', { class: 'field' }, 'Note names',
        select([['sharps', 'Sharps (C♯)'], ['flats', 'Flats (D♭)'], ['both', 'Both (C♯/D♭)']],
          getState().settings.noteNaming, (v) => update((st) => { st.settings.noteNaming = v; }))),
      h('p', { class: 'muted small' },
        'Progress is saved on this device (and in the cloud if Sync is on). A backup file is a manual copy you can restore anywhere.'),
      h('div', { class: 'row' },
        h('button', { class: 'btn', onclick: download }, 'Download backup'),
        h('button', { class: 'btn', onclick: () => fileInput.click() }, 'Restore backup'),
        fileInput)));
}
