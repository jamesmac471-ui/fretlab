// Scale quiz: tap a whole box, find a degree inside a box, name a highlighted degree,
// or learn the step patterns (see steps-quiz.js).

import { h, setChildren, segmented, progressBar, select, choice } from '../ui.js';
import { createFretboard } from '../fretboard.js';
import { SCALES, ROOT_NAMES, scaleShape, degreeLabel, degreeNote, pretty } from '../music.js';
import { pick, record, summarize } from '../srs.js';
import { getState, update } from '../store.js';
import { whyButton } from '../why.js';
import { stepKeys, startStepQuestion } from '../steps-quiz.js';

const CAT = 'scales';
const MODES = [['tap', 'Tap the box'], ['find', 'Find the degree'], ['name', 'Name the degree'], ['steps', 'Steps']];
const SCALE_OPTIONS = [['minorPent', 'Minor pent'], ['majorPent', 'Major pent'], ['blues', 'Blues']];
export const ROOTS = ROOT_NAMES;

const DEGREE_WHY = {
  '1': 'the root: home base, where phrases resolve',
  'b3': 'the minor 3rd: what makes it sound minor',
  '3': 'the major 3rd: what makes it sound major',
  '2': 'the 2nd: a step above the root, open and bright',
  '4': 'the 4th: tension that wants to fall to the 3rd or rise to the 5th',
  'b5': 'the blue note: pass through it, don\'t park on it',
  '5': 'the 5th: strong and neutral',
  '6': 'the 6th: sweet, country and B.B. King flavour',
  'b7': 'the ♭7: bluesy, the note that makes a dominant 7 chord',
};

// Item keys: tap|scale|root|box   find|scale|box|degree   name|scale|box|degree
export function allKeys() {
  const keys = [];
  for (const [id, scale] of Object.entries(SCALES)) {
    for (const box of scale.boxes) {
      for (const root of ROOTS) keys.push(`tap|${id}|${root}|${box}`);
      for (const d of scale.degrees) keys.push(`find|${id}|${box}|${d}`, `name|${id}|${box}|${d}`);
    }
  }
  return [...keys, ...stepKeys()];
}

let ui = null;
let q = null;
let lastKey = null;

const setup = () => getState().settings.scaleQuiz;
const scaleTitle = (scaleId, root, box) => scaleId === 'majorPent'
  ? `${pretty(root)} major pentatonic`
  : `${pretty(root)} ${SCALES[scaleId].name}, box ${box}`;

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
    h('h1', {}, 'Scales'),
    segmented(MODES, setup().mode, (mode) => changeSetup({ mode })),
    ui.setupPanel,
    h('div', { class: 'card' }, ui.prompt, ui.board.el, ui.answers, ui.feedback),
    ui.progress);
  renderSetup();
  next();
}

export function cleanup() {
  q = null;
}

function changeSetup(patch) {
  update((st) => Object.assign(st.settings.scaleQuiz, patch));
  renderSetup();
  lastKey = null;
  next();
}

function renderSetup() {
  const { scale, key, box, mode } = setup();
  if (mode === 'steps') {
    ui.setupPanel.replaceChildren(h('div', { class: 'row' },
      h('span', { class: 'muted small' }, 'Major, natural minor, both pentatonics and the blues scale. 1 = one fret, 2 = two frets.'),
      whyButton('steps')));
    return;
  }
  const boxOptions = [['any', 'Any box'], ...SCALES[scale].boxes.map((b) => [b, `Box ${b}`])];
  ui.setupPanel.replaceChildren(h('div', { class: 'row' },
    select(SCALE_OPTIONS, scale, (v) => changeSetup({ scale: v, box: 'any' })),
    select([['any', 'Any key'], ...ROOTS.map((r) => [r, pretty(r)])], key, (v) => changeSetup({ key: v })),
    scale === 'majorPent'
      ? h('span', { class: 'muted small' }, 'Shape: relative minor\'s box 2 (root on low E)')
      : select(boxOptions, box, (v) => changeSetup({ box: v === 'any' ? 'any' : Number(v) }))));
}

// Candidate item keys that match the current setup.
function candidates(mode) {
  if (mode === 'steps') return stepKeys();
  const { scale, key, box } = setup();
  const boxes = box === 'any' ? SCALES[scale].boxes : [box];
  const keys = [];
  for (const b of boxes) {
    if (mode === 'tap') {
      for (const root of key === 'any' ? ROOTS : [key]) keys.push(`tap|${scale}|${root}|${b}`);
    } else {
      for (const d of SCALES[scale].degrees) keys.push(`${mode}|${scale}|${b}|${d}`);
    }
  }
  return keys;
}

function next() {
  const { mode, scale, key } = setup();
  const itemKey = pick(CAT, candidates(mode), lastKey);
  lastKey = itemKey;
  ui.feedback.replaceChildren();
  ui.board.el.classList.remove('hidden');

  if (mode === 'steps') {
    ui.board.setActive(() => true);
    const stepQuestion = startStepQuestion(itemKey, ui, {
      onAnswer: (correct, ms, slowMs) => { record(CAT, itemKey, correct, ms, slowMs ?? 15000); renderProgress(); },
      onNext: next,
    });
    q = { mode, itemKey, onTap: stepQuestion.onTap };
    renderProgress();
    return;
  }

  const parts = itemKey.split('|');
  const box = Number(mode === 'tap' ? parts[3] : parts[2]);
  const root = mode === 'tap' ? parts[2] : (key === 'any' ? choice(ROOTS) : key);
  const shape = scaleShape(scale, root, box);

  q = { mode, itemKey, scale, root, box, shape, degree: parts[3], selected: new Set(), started: performance.now(), done: false };
  ui.board.setActive(() => true);
  ui.board.scrollToFret(Math.min(...shape.map((p) => p.f)) - 1);

  if (mode === 'tap') startTap();
  else if (mode === 'find') startFind();
  else startName();
  renderProgress();
}

function renderProgress() {
  ui.progress.replaceChildren(progressBar(summarize(CAT, candidates(setup().mode)), 'This setup:'));
}

const posKey = (p) => `${p.s}:${p.f}`;
const ghostMarks = (shape) => Object.fromEntries(shape.map((p) => [posKey(p), { cls: 'ghost' }]));

function onTap(s, f) {
  if (q?.mode === 'steps') return q.onTap(s, f);
  if (!q || q.done || q.mode === 'name') return;
  const key = `${s}:${f}`;
  if (q.mode === 'find' && !q.shape.some((p) => posKey(p) === key)) return;   // only box notes count
  if (q.selected.has(key)) q.selected.delete(key);
  else q.selected.add(key);
  const base = q.mode === 'find' ? ghostMarks(q.shape) : {};
  for (const k of q.selected) base[k] = { cls: 'sel' };
  ui.board.setMarks(base);
}

function checkButton() {
  return h('div', { class: 'row', style: { marginTop: '10px' } }, h('button', { class: 'btn primary', onclick: check }, 'Check'));
}

// ---------- Tap the box ----------

function startTap() {
  ui.prompt.textContent = `Tap every note of ${scaleTitle(q.scale, q.root, q.box)}`;
  ui.board.setMarks({});
  ui.answers.replaceChildren(checkButton());
}

// ---------- Find the degree ----------

function startFind() {
  const name = q.degree === '1' ? 'root' : pretty(q.degree);
  ui.prompt.textContent = `${scaleTitle(q.scale, q.root, q.box)}: tap every ${name}`;
  ui.board.setMarks(ghostMarks(q.shape));
  ui.answers.replaceChildren(checkButton());
}

// Shared check for tap + find: show correct, missed and extra.
function check() {
  if (!q || q.done) return;
  q.done = true;
  const targets = q.mode === 'tap' ? q.shape : q.shape.filter((p) => p.degree === q.degree);
  const targetKeys = new Set(targets.map(posKey));
  const marks = q.mode === 'find' ? ghostMarks(q.shape) : {};
  let missed = 0, extra = 0;
  for (const p of targets) {
    const hit = q.selected.has(posKey(p));
    if (!hit) missed++;
    marks[posKey(p)] = { cls: hit ? 'correct' : 'missed', label: degreeLabel(p.degree) };
  }
  for (const k of q.selected) {
    if (!targetKeys.has(k)) { extra++; marks[k] = { cls: 'extra', label: '✕' }; }
  }
  ui.board.setMarks(marks);

  const perfect = missed === 0 && extra === 0;
  record(CAT, q.itemKey, perfect, performance.now() - q.started, 30000);
  const summary = perfect ? `✓ All ${targets.length} correct` : `${targets.length - missed} of ${targets.length} found${extra ? ` · ${extra} extra` : ''}`;
  const why = q.mode === 'find'
    ? `${pretty(degreeNote(q.root, q.degree))} is ${DEGREE_WHY[q.degree]}.`
    : 'Dashed = missed. Labels show each note\'s degree.';
  setChildren(ui.feedback,
    h('span', { class: perfect ? 'good' : 'bad' }, summary),
    h('span', { class: 'muted small' }, why),
    q.mode === 'find' ? whyButton(`deg-${q.degree}`) : null,
    h('button', { class: 'btn primary', onclick: next }, 'Next'));
  renderProgress();
}

// ---------- Name the degree ----------

function startName() {
  const target = choice(q.shape.filter((p) => p.degree === q.degree));
  if (!target) return next();          // this degree isn't in this shape; pick again
  q.target = target;
  const marks = ghostMarks(q.shape);
  marks[posKey(target)] = { cls: 'now', label: '?' };
  ui.board.setMarks(marks);
  ui.prompt.textContent = `${scaleTitle(q.scale, q.root, q.box)}: which degree is lit?`;
  const degrees = SCALES[q.scale].degrees;
  ui.answers.replaceChildren(h('div', { class: 'note-grid' },
    degrees.map((d) => h('button', { class: 'btn', 'data-degree': d, onclick: (e) => answerName(d, e.currentTarget) }, d === '1' ? 'Root' : pretty(d)))));
}

function answerName(d, button) {
  if (!q || q.done) return;
  q.done = true;
  const correct = d === q.degree;
  record(CAT, q.itemKey, correct, performance.now() - q.started);
  button.classList.add(correct ? 'correct' : 'wrong');
  ui.answers.querySelector(`[data-degree="${q.degree}"]`).classList.add('correct');

  const marks = Object.fromEntries(q.shape.map((p) => [posKey(p), { cls: 'ghost', label: degreeLabel(p.degree) }]));
  marks[posKey(q.target)] = { cls: correct ? 'correct' : 'wrong', label: degreeLabel(q.degree) };
  ui.board.setMarks(marks);

  const note = pretty(degreeNote(q.root, q.degree));
  const text = `${note} is ${DEGREE_WHY[q.degree]}.`;
  if (correct) {
    ui.feedback.replaceChildren(h('span', { class: 'good' }, '✓'), h('span', { class: 'muted small' }, text));
    const current = q;
    setTimeout(() => { if (q === current) next(); }, 1400);
  } else {
    setChildren(ui.feedback, h('span', { class: 'bad' }, `It's the ${degreeLabel(q.degree)}.`), h('span', { class: 'muted small' }, text),
      whyButton(`deg-${q.degree}`),
      h('button', { class: 'btn primary', onclick: next }, 'Next'));
  }
  renderProgress();
}
