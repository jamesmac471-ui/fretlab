// Keys drill: 60-second rounds of generated 4-choice questions about major keys.
// Notes are spelled by letter (see music.js), so F major's 4th is B♭, never A♯.

import { h, setChildren, progressBar, shuffle } from '../ui.js';
import { circleOfFifths } from '../circle.js';
import { whyButton } from '../why.js';
import {
  CIRCLE_MAJORS, majorScale, degreeNote, keySignature, relativeMinor,
  chordInKey, pretty, pc, SHARP_NAMES, FLAT_NAMES,
} from '../music.js';
import { pick, record, summarize, SLOW_MS } from '../srs.js';
import { getState, update } from '../store.js';

const CAT = 'keys';
const ROUND_SECONDS = 60;
const ORDINALS = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th'];
const DEGREES = ['2', '3', '4', '5', '6', '7', 'b3', 'b7'];
const CHORD_ROMANS = ['I', 'IV', 'V', 'ii', 'vi'];

// Item ids: type|key|param
const ALL_IDS = (() => {
  const ids = [];
  for (const key of CIRCLE_MAJORS) {
    for (const d of DEGREES) ids.push(`deg|${key}|${d}`);
    for (let i = 1; i < 7; i++) ids.push(`which|${key}|${i}`);
    ids.push(`relmin|${key}`, `relmaj|${key}`, `count|${key}`, `cw|${key}`, `ccw|${key}`);
    if (key !== 'C') ids.push(`accs|${key}`);
    for (const r of CHORD_ROMANS) ids.push(`chord|${key}|${r}`);
  }
  return ids;
})();
export const allKeys = () => ALL_IDS;

// ---------- Question generation ----------

const neighbour = (key, step) => CIRCLE_MAJORS[(CIRCLE_MAJORS.indexOf(key) + step + 12) % 12];

// The same pitch spelled the other way (B♭ ↔ A♯), a classic spelling trap.
function enharmonic(name) {
  const p = pc(name);
  if (name.includes('#')) return FLAT_NAMES[p];
  if (name.includes('b')) return SHARP_NAMES[p];
  return null;
}

/** 4 unique options: the answer plus distractors in order of preference, shuffled. */
function options(answer, distractors) {
  const out = [answer];
  for (const d of distractors) {
    if (d && !out.includes(d) && out.length < 4) out.push(d);
  }
  const fallback = shuffle(FLAT_NAMES.map(pretty));
  while (out.length < 4) {
    const d = fallback.pop();
    if (!out.includes(d)) out.push(d);
  }
  return shuffle(out);
}

function signatureText(key) {
  const { type, notes } = keySignature(key);
  if (type === 'none') return 'None';
  return `${notes.length} ${notes.length === 1 ? type.slice(0, -1) : type}`;
}
const countText = (n, type) => (n === 0 ? 'None' : `${n} ${n === 1 ? type.slice(0, -1) : type}`);
const listText = (key) => keySignature(key).notes.map(pretty).join(' ');

export function makeQuestion(id) {
  const [type, key, param] = id.split('|');
  const K = pretty(key);

  switch (type) {
    case 'deg': {
      const answer = degreeNote(key, param);
      const name = param.startsWith('b') ? pretty(param) : ORDINALS[Number(param) - 1];
      const distractors = [enharmonic(answer), param.startsWith('b') ? degreeNote(key, param.slice(1)) : null,
        ...shuffle(majorScale(key).filter((n) => n !== answer))];
      return {
        prompt: `What's the ${name} in ${K} major?`,
        answer: pretty(answer),
        options: options(pretty(answer), distractors.filter(Boolean).map(pretty)),
        why: `${K} major: ${majorScale(key).map(pretty).join(' ')}.`,
      };
    }
    case 'which': {
      const i = Number(param);
      const note = majorScale(key)[i];
      return {
        prompt: `Which degree is ${pretty(note)} in ${K} major?`,
        answer: ORDINALS[i],
        options: options(ORDINALS[i], shuffle(ORDINALS.filter((o) => o !== ORDINALS[i]))),
        why: `${K} major: ${majorScale(key).map(pretty).join(' ')}.`,
      };
    }
    case 'relmin': {
      const answer = pretty(relativeMinor(key));
      return {
        prompt: `Relative minor of ${K} major?`,
        answer,
        options: options(answer, [`${K}m`, pretty(relativeMinor(neighbour(key, 1))), pretty(relativeMinor(neighbour(key, -1))), pretty(relativeMinor(neighbour(key, 3)))]),
        why: `The relative minor starts on the 6th note of the major scale (3 frets down from the root). Same notes, different home.`,
      };
    }
    case 'relmaj': {
      const minor = relativeMinor(key);
      return {
        prompt: `Relative major of ${pretty(minor)}?`,
        answer: K,
        options: options(K, [pretty(minor.slice(0, -1)), pretty(neighbour(key, 1)), pretty(neighbour(key, -1)), pretty(neighbour(key, -3))]),
        why: `The relative major is 3 half steps (3 frets) above the minor's root.`,
      };
    }
    case 'count': {
      const { type: t, notes } = keySignature(key);
      const n = notes.length;
      const kind = t === 'none' ? 'sharps' : t;
      const other = kind === 'sharps' ? 'flats' : 'sharps';
      return {
        prompt: `How many sharps or flats in ${K} major?`,
        answer: signatureText(key),
        options: options(signatureText(key), [countText(n + 1, kind), countText(Math.max(0, n - 1), kind), countText(n || 1, other), countText(n + 2, kind)]),
        why: `${K} major: ${majorScale(key).map(pretty).join(' ')}.`,
      };
    }
    case 'accs': {
      const { type: t, notes } = keySignature(key);
      const sameType = CIRCLE_MAJORS.filter((k) => k !== key && keySignature(k).type === t);
      const near = sameType.sort((a, b) => Math.abs(keySignature(a).notes.length - notes.length) - Math.abs(keySignature(b).notes.length - notes.length));
      const otherSameCount = CIRCLE_MAJORS.find((k) => keySignature(k).type !== t && keySignature(k).notes.length === notes.length);
      return {
        prompt: `Which ${t} are in ${K} major?`,
        answer: listText(key),
        options: options(listText(key), [...near.slice(0, 2).map(listText), otherSameCount && listText(otherSameCount), near[2] && listText(near[2])]),
        why: `Sharps are added in the order F C G D A E B; flats in the reverse order B E A D G C F.`,
      };
    }
    case 'cw':
    case 'ccw': {
      const step = type === 'cw' ? 1 : -1;
      const answer = pretty(neighbour(key, step));
      return {
        prompt: `Next key ${type === 'cw' ? 'clockwise' : 'counterclockwise'} from ${K} on the circle of fifths?`,
        answer,
        options: options(answer, [pretty(neighbour(key, -step)), pretty(neighbour(key, step * 2)), pretty(neighbour(key, 6))]),
        why: `Clockwise goes up a 5th and adds a sharp (or removes a flat). Counterclockwise goes up a 4th.`,
      };
    }
    case 'chord': {
      const answer = chordInKey(key, param);
      const flipped = answer.endsWith('m') ? answer.slice(0, -1) : `${answer}m`;
      const others = CHORD_ROMANS.filter((r) => r !== param).map((r) => chordInKey(key, r));
      return {
        prompt: `What's the ${param} chord in ${K} major?`,
        answer: pretty(answer),
        options: options(pretty(answer), [pretty(flipped), ...shuffle(others).map(pretty)]),
        why: `Chords in ${K}: ${['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'].map((r) => pretty(chordInKey(key, r))).join(' ')}. Uppercase = major, lowercase = minor.`,
      };
    }
    default:
      throw new Error(`Unknown question type ${type}`);
  }
}

// ---------- Round ----------

let ui = null;
let round = null;
let q = null;
let lastId = null;

export function render(root) {
  ui = { stage: h('div', { class: 'card' }), progress: h('div'), circle: h('div') };
  root.append(h('h1', {}, 'Keys'), ui.stage, ui.circle, ui.progress);
  renderIdle();
}

export function cleanup() {
  if (round) clearInterval(round.timer);
  round = null;
  q = null;
}

function renderProgress() {
  ui.progress.replaceChildren(progressBar(summarize(CAT, ALL_IDS), 'Key questions:'));
}

function renderCircle() {
  const shown = getState().settings.showCircle && !round;
  setChildren(ui.circle,
    h('div', { class: 'row' }, h('button', {
      class: 'btn',
      onclick: () => { update((st) => { st.settings.showCircle = !st.settings.showCircle; }); renderCircle(); },
      disabled: Boolean(round),
    }, shown ? 'Hide circle of fifths' : 'Show circle of fifths')),
    shown ? h('div', { class: 'card' }, circleOfFifths().el,
      h('div', { class: 'row' },
        h('span', { class: 'muted small' }, 'Majors outside, relative minors inside.'),
        whyButton('circle'))) : null);
}

function renderIdle(summary) {
  ui.stage.replaceChildren(
    summary || h('p', {}, '60 seconds, as many as you can. Slow answers (over 4 s) count as weak and come back sooner.'),
    h('button', { class: 'btn primary wide', onclick: startRound }, summary ? 'Go again' : 'Start round'));
  renderCircle();
  renderProgress();
}

function startRound() {
  round = { endsAt: performance.now() + ROUND_SECONDS * 1000, correct: 0, total: 0, slow: 0, misses: [] };
  round.timer = setInterval(tick, 100);
  renderCircle();
  nextQuestion();
}

function tick() {
  const left = Math.max(0, round.endsAt - performance.now());
  const bar = ui.stage.querySelector('.timer span');
  if (bar) bar.style.width = `${(100 * left) / (ROUND_SECONDS * 1000)}%`;
  if (left === 0) endRound();
}

function nextQuestion() {
  if (!round) return;
  const id = pick(CAT, ALL_IDS, lastId);
  lastId = id;
  q = { id, ...makeQuestion(id), started: performance.now(), done: false };
  ui.stage.replaceChildren(
    h('div', { class: 'timer' }, h('span', { style: { width: '100%' } })),
    h('div', { class: 'row spread' }, h('span', { class: 'muted' }, `Score ${round.correct}/${round.total}`)),
    h('div', { class: 'prompt' }, q.prompt),
    h('div', { class: 'choices four' }, q.options.map((opt) =>
      h('button', { class: 'btn', onclick: (e) => answer(opt, e.currentTarget) }, opt))),
    h('div', { class: 'feedback' }));
  tick();
}

function answer(option, button) {
  if (!q || q.done || !round) return;
  q.done = true;
  const ms = performance.now() - q.started;
  const correct = option === q.answer;
  record(CAT, q.id, correct, ms);
  round.total++;
  if (correct) round.correct++;
  if (correct && ms > SLOW_MS) round.slow++;
  if (!correct) round.misses.push(q);

  button.classList.add(correct ? 'correct' : 'wrong');
  for (const b of ui.stage.querySelectorAll('.choices .btn')) {
    if (b.textContent === q.answer) b.classList.add('correct');
  }
  if (!correct) ui.stage.querySelector('.feedback').replaceChildren(h('span', { class: 'muted small' }, q.why));
  setTimeout(nextQuestion, correct ? 350 : 1800);
}

function endRound() {
  clearInterval(round.timer);
  const r = round;
  round = null;
  q = null;
  const pct = r.total ? Math.round((100 * r.correct) / r.total) : 0;
  renderIdle(h('div', {},
    h('div', { class: 'prompt' }, `${r.correct} / ${r.total} correct (${pct}%)`),
    r.slow ? h('p', { class: 'muted' }, `${r.slow} correct but slow: they'll come back sooner.`) : null,
    r.misses.length ? h('div', {},
      h('h3', {}, 'Review'),
      r.misses.slice(0, 6).map((m) => h('p', { class: 'small' }, h('strong', {}, `${m.prompt} `), `${m.answer}. `, h('span', { class: 'muted' }, m.why)))) : null));
}
