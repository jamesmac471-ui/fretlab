// Ear: hear the key's chord, then one note, and name its degree (E in the key of A = 5th).

import { h, setChildren, segmented, select, progressBar, choice } from '../ui.js';
import { getCtx, createBus, guitarVoice } from '../audio.js';
import { createFretboard } from '../fretboard.js';
import {
  ROOT_NAMES, DEGREE_BY_SEMITONES, DEGREE_NAMES, STRINGS, degreeSemis, degreeNote, notePc, pc, mod12, pretty,
} from '../music.js';
import { pick, record, summarize } from '../srs.js';
import { getState, update } from '../store.js';
import { whyButton } from '../why.js';

const CAT = 'ear';
const LISTENING_SLOW_MS = 8000;   // includes the time it takes to play the chord and note

// Start with the chord tones, then widen out.
const SETS = {
  chord: { label: '1 3 5', degrees: ['1', '3', '5'] },
  pent: { label: 'Minor pent', degrees: ['1', 'b3', '4', '5', 'b7'] },
  major: { label: 'Major scale', degrees: ['1', '2', '3', '4', '5', '6', '7'] },
  all: { label: 'All 12', degrees: DEGREE_BY_SEMITONES },
};

export const allKeys = () => DEGREE_BY_SEMITONES.map((d) => `deg|${d}`);

let ui = null;
let q = null;
let bus = null;
let lastKey = null;

const settings = () => getState().settings.ear;
const buttonLabel = (d) => (d === '1' ? 'Root' : pretty(d));

export function render(root) {
  ui = {
    prompt: h('div', { class: 'prompt' }),
    answers: h('div'),
    feedback: h('div', { class: 'feedback' }),
    boardSlot: h('div'),
    progress: h('div'),
  };
  root.append(
    h('h1', {}, 'Ear'),
    h('div', { class: 'row' },
      h('span', { class: 'muted small' }, 'You hear the key\'s chord, then one note. Which degree is it?'),
      whyButton('hearing-degrees', 'How to hear them')),
    h('div', { style: { margin: '10px 0' } },
      segmented(Object.entries(SETS).map(([id, s]) => [id, s.label]), settings().set, (v) => changeSettings({ set: v }))),
    h('div', { class: 'row' },
      h('span', { class: 'muted small' }, 'Key'),
      select([['any', 'Any key'], ...ROOT_NAMES.map((r) => [r, pretty(r)])], settings().key, (v) => changeSettings({ key: v }))),
    h('div', { class: 'card' },
      ui.prompt,
      h('div', { class: 'row' },
        h('button', { class: 'btn primary', onclick: () => play('chordThenNote') }, '▶ Chord + note'),
        h('button', { class: 'btn', onclick: () => play('rootThenNote') }, 'Root → note'),
        h('button', { class: 'btn', onclick: () => play('note') }, 'Note only')),
      ui.answers,
      ui.feedback,
      ui.boardSlot),
    ui.progress);
  next(false);
}

export function cleanup() {
  bus?.stop();
  bus = null;
  q = null;
}

function changeSettings(patch) {
  update((st) => Object.assign(st.settings.ear, patch));
  lastKey = null;
  next(false);
}

function next(autoplay = true) {
  const key = pick(CAT, SETS[settings().set].degrees.map((d) => `deg|${d}`), lastKey);
  lastKey = key;
  const degree = key.split('|')[1];
  const root = settings().key === 'any' ? choice(ROOT_NAMES) : settings().key;
  const rootMidi = 52 + mod12(pc(root) - 4);            // root between E3 and D#4
  q = { key, degree, root, rootMidi, noteMidi: rootMidi + degreeSemis(degree), started: performance.now(), done: false };

  ui.prompt.textContent = `Key of ${pretty(root)}: which degree is the note?`;
  ui.feedback.replaceChildren();
  ui.boardSlot.replaceChildren();
  ui.answers.replaceChildren(h('div', { class: 'note-grid' },
    SETS[settings().set].degrees.map((d) => h('button', { class: 'btn', 'data-degree': d, onclick: (e) => answer(d, e.currentTarget) }, buttonLabel(d)))));
  renderProgress();
  if (autoplay) play('chordThenNote');
}

function renderProgress() {
  ui.progress.replaceChildren(progressBar(summarize(CAT, SETS[settings().set].degrees.map((d) => `deg|${d}`)), 'This set:'));
}

/** mode: 'chordThenNote' | 'rootThenNote' | 'note'. extraMidi plays one more note after (for comparing). */
function play(mode, extraMidi = null) {
  if (!q) return;
  bus?.stop();
  bus = createBus();
  let t = getCtx().currentTime + 0.08;
  if (mode === 'chordThenNote') {
    [0, 4, 7].forEach((semis, i) => guitarVoice(bus.node, t + i * 0.03, 1.1, q.rootMidi + semis, [], { volume: 0.14 }));
    t += 1.4;
  } else if (mode === 'rootThenNote') {
    guitarVoice(bus.node, t, 0.8, q.rootMidi);
    t += 0.9;
  }
  guitarVoice(bus.node, t, 1.4, q.noteMidi, [], { volume: 0.26 });
  if (extraMidi != null) guitarVoice(bus.node, t + 1.6, 1.4, extraMidi, [], { volume: 0.26 });
}

function answer(d, button) {
  if (!q || q.done) return;
  q.done = true;
  const correct = d === q.degree;
  record(CAT, q.key, correct, performance.now() - q.started, LISTENING_SLOW_MS);
  button.classList.add(correct ? 'correct' : 'wrong');
  ui.answers.querySelector(`[data-degree="${q.degree}"]`).classList.add('correct');

  const note = pretty(degreeNote(q.root, q.degree));
  const guessMidi = q.rootMidi + degreeSemis(d);
  setChildren(ui.feedback,
    h('span', { class: correct ? 'good' : 'bad' },
      `${correct ? '✓ ' : ''}${note} is the ${DEGREE_NAMES[q.degree]} of ${pretty(q.root)}.`),
    correct ? null : h('button', {
      class: 'btn',
      onclick: () => { bus?.stop(); bus = createBus(); guitarVoice(bus.node, getCtx().currentTime + 0.05, 1.2, guessMidi); guitarVoice(bus.node, getCtx().currentTime + 1.5, 1.2, q.noteMidi); },
    }, `▶ Yours (${buttonLabel(d)}) vs answer`),
    whyButton(`deg-${q.degree}`),
    h('button', { class: 'btn primary', onclick: () => next() }, 'Next'));
  ui.boardSlot.replaceChildren(degreeBoard(q.root, q.degree));
  renderProgress();
}

// Mini fretboard around the root on the low E string: roots and the answer's positions.
function degreeBoard(root, degree) {
  const f = mod12(pc(root) - STRINGS[5].midi);
  const first = Math.max(0, f - 3);
  const board = createFretboard({ first, last: first + 7 });
  const marks = {};
  const targetPc = mod12(pc(root) + degreeSemis(degree));
  for (let s = 0; s < 6; s++) {
    for (let fret = first; fret <= first + 7; fret++) {
      const p = notePc(s, fret);
      if (p === targetPc) marks[`${s}:${fret}`] = { cls: 'third', label: degree === '1' ? 'R' : pretty(degree) };
      else if (p === pc(root)) marks[`${s}:${fret}`] = { cls: 'root', label: 'R' };
    }
  }
  board.setMarks(marks);
  return h('div', {}, h('p', { class: 'muted small' }, 'Where it lives on the neck:'), board.el);
}
