// Fretboard quiz: "Name the note" and "Find every X" within a chosen set of strings and frets.

import { h, segmented, progressBar, range, select } from '../ui.js';
import { createFretboard } from '../fretboard.js';
import { STRINGS, MAX_FRET, notePc, pcName, pretty } from '../music.js';
import { pick, record, summarize } from '../srs.js';
import { getState, update } from '../store.js';

const CAT = 'fretboard';
const MODES = [['name', 'Name the note'], ['find', 'Find every X']];

/** Every item this quiz can track (used for progress on the Home page). */
export function allKeys() {
  const keys = [];
  for (let s = 0; s < 6; s++) for (let f = 0; f <= MAX_FRET; f++) keys.push(`pos:${s}:${f}`);
  for (let p = 0; p < 12; p++) keys.push(`find:${p}`);
  return keys;
}

let ui = null;      // DOM pieces of the current page
let q = null;       // current question
let lastKey = null;

const setup = () => getState().settings.fretQuiz;
const naming = () => getState().settings.noteNaming;
const label = (p) => pretty(pcName(p, naming()));
const shortLabel = (p) => pretty(pcName(p, naming() === 'flats' ? 'flats' : 'sharps'));

function positionsInRange() {
  const { strings, from, to } = setup();
  const list = [];
  for (const s of strings) for (let f = from; f <= to; f++) list.push({ s, f });
  return list;
}

export function render(root) {
  ui = {
    board: createFretboard({ onTap }),
    prompt: h('div', { class: 'prompt' }),
    answers: h('div'),
    feedback: h('div', { class: 'feedback' }),
    progress: h('div'),
    setupPanel: h('div', { class: 'card' }),
  };
  root.append(
    h('h1', {}, 'Fretboard'),
    segmented(MODES, setup().mode, (mode) => changeSetup({ mode })),
    ui.setupPanel,
    h('div', { class: 'card' }, ui.prompt, ui.board.el, ui.answers, ui.feedback),
    ui.progress);
  renderSetup();
  restart();
}

export function cleanup() {
  q = null;
}

function changeSetup(patch) {
  update((st) => Object.assign(st.settings.fretQuiz, patch));
  renderSetup();
  restart();
}

function renderSetup() {
  const { strings, from, to } = setup();
  const toggleString = (s) => {
    const next = strings.includes(s) ? strings.filter((x) => x !== s) : [...strings, s];
    if (next.length) changeSetup({ strings: next.sort() });
  };
  const fretOptions = range(0, MAX_FRET).map((f) => [f, String(f)]);
  ui.setupPanel.replaceChildren(
    h('div', { class: 'row' },
      h('span', { class: 'muted small' }, 'Strings'),
      STRINGS.map((str, s) => h('button', { class: `chip${strings.includes(s) ? ' on' : ''}`, onclick: () => toggleString(s) }, str.name))),
    h('div', { class: 'row', style: { marginTop: '8px' } },
      h('span', { class: 'muted small' }, 'Frets'),
      select(fretOptions, from, (v) => changeSetup({ from: Math.min(Number(v), to) })),
      h('span', { class: 'muted' }, 'to'),
      select(fretOptions, to, (v) => changeSetup({ to: Math.max(Number(v), from) }))));
}

function restart() {
  const { strings, from, to } = setup();
  ui.board.setActive((s, f) => strings.includes(s) && f >= from && f <= to);
  ui.board.scrollToFret(Math.max(0, from - 1));
  lastKey = null;
  next();
}

function next() {
  ui.feedback.replaceChildren();
  if (setup().mode === 'name') nextName();
  else nextFind();
  renderProgress();
}

function renderProgress() {
  const keys = setup().mode === 'name'
    ? positionsInRange().map((p) => `pos:${p.s}:${p.f}`)
    : range(0, 11).map((p) => `find:${p}`);
  ui.progress.replaceChildren(progressBar(summarize(CAT, keys), setup().mode === 'name' ? 'This area:' : 'Notes:'));
}

// ---------- Name the note ----------

function nextName() {
  const key = pick(CAT, positionsInRange().map((p) => `pos:${p.s}:${p.f}`), lastKey);
  lastKey = key;
  const [, s, f] = key.split(':').map(Number);
  q = { mode: 'name', key, s, f, pc: notePc(s, f), started: performance.now(), done: false };

  ui.prompt.textContent = 'Which note is this?';
  ui.board.setMarks({ [`${s}:${f}`]: { cls: 'now', label: '?' } });
  ui.answers.replaceChildren(h('div', { class: 'note-grid' },
    range(0, 11).map((p) => h('button', { class: 'btn', onclick: (e) => answerName(p, e.currentTarget) }, label(p)))));
}

function answerName(p, button) {
  if (!q || q.done) return;
  q.done = true;
  const correct = p === q.pc;
  record(CAT, q.key, correct, performance.now() - q.started);

  button.classList.add(correct ? 'correct' : 'wrong');
  ui.answers.querySelectorAll('.btn')[q.pc].classList.add('correct');
  ui.board.setMarks({ [`${q.s}:${q.f}`]: { cls: correct ? 'correct' : 'wrong', label: shortLabel(q.pc) } });

  const name = label(q.pc);
  if (correct) {
    ui.feedback.replaceChildren(h('span', { class: 'good' }, `✓ ${name}`));
    const current = q;
    setTimeout(() => { if (q === current) next(); }, 700);
  } else {
    ui.feedback.replaceChildren(
      h('span', { class: 'bad' }, `It's ${name}.`),
      h('span', { class: 'muted small' }, hintFor(q.s, q.f)),
      h('button', { class: 'btn primary', onclick: next }, 'Next'));
  }
  renderProgress();
}

// A "why" for wrong answers: count up from the open string or the nearest marker.
function hintFor(s, f) {
  const open = label(notePc(s, 0));
  if (f === 0) return `Open ${STRINGS[s].name} string.`;
  if (f === 12) return `Fret 12 is the open string an octave up (${open}).`;
  const anchor = f > 12 ? 12 : 0;
  return `${f - anchor} half step${f - anchor === 1 ? '' : 's'} up from ${anchor ? 'fret 12' : 'the open string'} (${open}).`;
}

// ---------- Find every X ----------

function nextFind() {
  const present = [...new Set(positionsInRange().map((p) => notePc(p.s, p.f)))];
  const key = pick(CAT, present.map((p) => `find:${p}`), lastKey);
  lastKey = key;
  const pc = Number(key.split(':')[1]);
  q = { mode: 'find', key, pc, selected: new Set(), started: performance.now(), done: false };

  ui.prompt.textContent = `Tap every ${label(pc)} in the lit area`;
  ui.board.setMarks({});
  ui.answers.replaceChildren(h('div', { class: 'row', style: { marginTop: '10px' } },
    h('button', { class: 'btn primary', onclick: checkFind }, 'Check')));
}

function onTap(s, f) {
  if (!q || q.mode !== 'find' || q.done) return;
  const key = `${s}:${f}`;
  if (q.selected.has(key)) q.selected.delete(key);
  else q.selected.add(key);
  ui.board.setMarks(Object.fromEntries([...q.selected].map((k) => [k, { cls: 'sel' }])));
}

function checkFind() {
  if (!q || q.done) return;
  q.done = true;
  const targets = new Set(positionsInRange().filter((p) => notePc(p.s, p.f) === q.pc).map((p) => `${p.s}:${p.f}`));
  const marks = {};
  let missed = 0, extra = 0;
  for (const k of targets) {
    const found = q.selected.has(k);
    if (!found) missed++;
    marks[k] = { cls: found ? 'correct' : 'missed', label: shortLabel(q.pc) };
  }
  for (const k of q.selected) {
    if (!targets.has(k)) { extra++; marks[k] = { cls: 'extra', label: '✕' }; }
  }
  ui.board.setMarks(marks);

  const perfect = missed === 0 && extra === 0;
  record(CAT, q.key, perfect, performance.now() - q.started, 20000);
  const found = targets.size - missed;
  ui.feedback.replaceChildren(
    h('span', { class: perfect ? 'good' : 'bad' },
      perfect ? `✓ All ${targets.size} found` : `Found ${found} of ${targets.size}${extra ? ` · ${extra} wrong` : ''}`),
    h('span', { class: 'muted small' }, 'Tip: a note repeats 5 frets higher on the next string down in pitch (4 frets going from B to G), and 12 frets higher on the same string.'),
    h('button', { class: 'btn primary', onclick: next }, 'Next'));
  renderProgress();
}
