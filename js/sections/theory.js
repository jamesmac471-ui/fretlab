// Theory quiz: multiple choice from the question bank, with an explanation after each answer.

import { h, progressBar, shuffle } from '../ui.js';
import { pick, record, summarize } from '../srs.js';
import { THEORY } from '../data/theory.js';

const CAT = 'theory';
const READING_SLOW_MS = 15000;   // reading takes longer than tapping a note

export const allKeys = () => THEORY.map((item) => item.id);

let ui = null;
let q = null;
let lastId = null;

export function render(root) {
  ui = { card: h('div', { class: 'card' }), progress: h('div') };
  root.append(h('h1', {}, 'Theory'), ui.card, ui.progress);
  next();
}

export function cleanup() {
  q = null;
}

function next() {
  const id = pick(CAT, allKeys(), lastId);
  lastId = id;
  const item = THEORY.find((t) => t.id === id);
  q = { item, started: performance.now(), done: false };

  const choices = shuffle(item.choices.map((text, i) => ({ text, correct: i === 0 })));
  const buttons = choices.map((c) => h('button', { class: 'btn', onclick: (e) => answer(c, e.currentTarget, buttons, choices) }, c.text));
  ui.card.replaceChildren(
    h('div', { class: 'prompt' }, item.q),
    h('div', { class: 'choices' }, buttons),
    h('div', { class: 'feedback-slot' }));
  ui.progress.replaceChildren(progressBar(summarize(CAT, allKeys()), 'Questions:'));
}

function answer(choice, button, buttons, choices) {
  if (!q || q.done) return;
  q.done = true;
  record(CAT, q.item.id, choice.correct, performance.now() - q.started, READING_SLOW_MS);
  button.classList.add(choice.correct ? 'correct' : 'wrong');
  buttons[choices.findIndex((c) => c.correct)].classList.add('correct');
  ui.card.querySelector('.feedback-slot').replaceChildren(
    h('div', { class: 'explain' }, h('strong', {}, choice.correct ? '✓ Right. ' : 'Not quite. '), q.item.why),
    h('div', { class: 'row', style: { marginTop: '10px' } }, h('button', { class: 'btn primary', onclick: next }, 'Next')));
  ui.progress.replaceChildren(progressBar(summarize(CAT, allKeys()), 'Questions:'));
}
