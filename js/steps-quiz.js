// Step-pattern questions for the Scales page:
//   steps-name|<scale>   pick the right step pattern (2-2-1-2-2-2-1 …) out of 4
//   steps-build|<scale>  build the scale on one string by counting frets up from the root

import { h, shuffle, choice, range } from './ui.js';
import { STEP_PATTERNS, STRINGS, ROOT_NAMES, notePc, pretty } from './music.js';
import { whyButton } from './why.js';

export const stepKeys = () =>
  Object.keys(STEP_PATTERNS).flatMap((id) => [`steps-name|${id}`, `steps-build|${id}`]);

const format = (steps) => steps.join('-');
const rotations = (steps) => steps.map((_, i) => [...steps.slice(i), ...steps.slice(0, i)]);

// Wrong answers that teach: other scales with the same number of notes, then rotations of this one.
function distractors(pattern) {
  const answer = format(pattern.steps);
  const pool = [
    ...Object.values(STEP_PATTERNS).filter((p) => p !== pattern && p.steps.length === pattern.steps.length).map((p) => format(p.steps)),
    ...shuffle(rotations(pattern.steps).slice(1).map(format)),
  ];
  return [...new Set(pool)].filter((p) => p !== answer).slice(0, 3);
}

function explanation(pattern) {
  return h('div', { class: 'explain' },
    h('strong', {}, `${pattern.name}: ${format(pattern.steps)}. `),
    `Degrees: ${pattern.degrees.map((d) => (d === '1' ? 'R' : pretty(d))).join(' ')}. `,
    'Each number is how many frets to the next note.');
}

/**
 * Start one step question.
 * ui: { board, prompt, answers, feedback }. onAnswer(correct, ms, slowMs) records it; onNext() moves on.
 * Returns { onTap(string, fret) } for the board.
 */
export function startStepQuestion(itemKey, ui, { onAnswer, onNext }) {
  const [kind, id] = itemKey.split('|');
  const pattern = STEP_PATTERNS[id];
  const started = performance.now();
  let done = false;

  const finish = (correct, slowMs) => {
    done = true;
    onAnswer(correct, performance.now() - started, slowMs);
    ui.feedback.replaceChildren(
      h('span', { class: correct ? 'good' : 'bad' }, correct ? '✓ Right' : 'Not quite'),
      whyButton('steps'),
      h('button', { class: 'btn primary', onclick: onNext }, 'Next'));
    ui.answers.append(explanation(pattern));
  };

  if (kind === 'steps-name') {
    ui.board.el.classList.add('hidden');
    ui.prompt.textContent = `What's the step pattern of the ${pattern.name}?`;
    const answer = format(pattern.steps);
    const options = shuffle([answer, ...distractors(pattern)]);
    const buttons = options.map((opt) => h('button', {
      class: 'btn',
      onclick: (e) => {
        if (done) return;
        e.currentTarget.classList.add(opt === answer ? 'correct' : 'wrong');
        buttons[options.indexOf(answer)].classList.add('correct');
        finish(opt === answer);
      },
    }, opt));
    ui.answers.replaceChildren(h('div', { class: 'choices' }, buttons));
    return { onTap: () => {} };
  }

  // Build it on one string: root somewhere in frets 0-5 of the low E or A string, up to the octave.
  const string = choice([4, 5]);
  const rootFret = choice(range(0, 5));
  const rootName = pretty(ROOT_NAMES[notePc(string, rootFret)]);
  const targets = [];               // frets of every note between root and octave
  let fret = rootFret;
  for (const step of pattern.steps.slice(0, -1)) {
    fret += step;
    targets.push(fret);
  }
  const selected = new Set();
  const fixed = { [`${string}:${rootFret}`]: { cls: 'root', label: 'R' }, [`${string}:${rootFret + 12}`]: { cls: 'root', label: 'R' } };
  const draw = () => ui.board.setMarks({ ...fixed, ...Object.fromEntries([...selected].map((f) => [`${string}:${f}`, { cls: 'sel' }])) });

  ui.board.el.classList.remove('hidden');
  ui.board.setActive((s, f) => s === string && f > rootFret && f < rootFret + 12);
  ui.board.scrollToFret(Math.max(0, rootFret - 1));
  ui.prompt.textContent = `Build ${rootName} ${pattern.name} on the ${STRINGS[string].name} string: tap every note between the two roots.`;
  draw();

  const check = () => {
    if (done) return;
    const marks = { ...fixed };
    let ok = selected.size === targets.length;
    targets.forEach((f, i) => {
      const hit = selected.has(f);
      if (!hit) ok = false;
      marks[`${string}:${f}`] = { cls: hit ? 'correct' : 'missed', label: pretty(pattern.degrees[i + 1]) };
    });
    for (const f of selected) {
      if (!targets.includes(f)) marks[`${string}:${f}`] = { cls: 'extra', label: '✕' };
    }
    ui.board.setMarks(marks);
    finish(ok, 30000);
  };
  ui.answers.replaceChildren(h('div', { class: 'row', style: { marginTop: '10px' } },
    h('button', { class: 'btn primary', onclick: check }, 'Check')));

  return {
    onTap(s, f) {
      if (done || s !== string) return;
      if (selected.has(f)) selected.delete(f);
      else selected.add(f);
      draw();
    },
  };
}
