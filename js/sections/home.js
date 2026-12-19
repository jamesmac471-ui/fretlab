// Home / Today: streak, a suggested short session built from weak spots, progress, settings and backup.

import { h, progressBar, select, toast } from '../ui.js';
import { getState, update, streak, exportData, importData, todayStr } from '../store.js';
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

    settingsCard());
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
        'Progress is saved on this device. To move it to another device, download a backup here and restore it there.'),
      h('div', { class: 'row' },
        h('button', { class: 'btn', onclick: download }, 'Download backup'),
        h('button', { class: 'btn', onclick: () => fileInput.click() }, 'Restore backup'),
        fileInput)));
}
