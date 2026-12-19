// "How to read it" guide for the Rhythm page: every rhythm value drawn as staff and as tab
// (with the same renderer the game uses), then a cheat sheet for plain-text tab symbols.

import { h } from './ui.js';
import { renderBar } from './notation.js';

const T = 1 / 3;

// Each example fills one 4/4 bar by repeating `groups` (a group = notes beamed together).
// A note is [beats, isRest, isTriplet].
const EXAMPLES = [
  { name: 'Whole note', beats: '4 beats', count: '1 (2 3 4)', groups: [[[4]]] },
  { name: 'Half notes', beats: '2 beats each', count: '1 (2) 3 (4)', groups: [[[2]]] },
  { name: 'Quarter notes', beats: '1 beat each', count: '1 2 3 4', groups: [[[1]]] },
  { name: 'Eighth notes', beats: '½ beat each', count: '1 & 2 & 3 & 4 &', groups: [[[0.5], [0.5]]] },
  { name: 'Sixteenth notes', beats: '¼ beat each', count: '1 e & a 2 e & a…', groups: [[[0.25], [0.25], [0.25], [0.25]]] },
  { name: 'Dotted quarter + eighth', beats: '1½ + ½ beats', count: '1 (2) & 3 (4) &', groups: [[[1.5], [0.5]]] },
  { name: 'Dotted eighth + sixteenth', beats: '¾ + ¼ beat', count: '1 (e &) a 2 (e &) a…', groups: [[[0.75], [0.25]]] },
  { name: 'Eighth-note triplets', beats: '3 notes per beat', count: '1-trip-let 2-trip-let…', groups: [[[T, false, true], [T, false, true], [T, false, true]]] },
  {
    name: 'Quarter and eighth rests', beats: 'silence', count: '1 (2) (3) & 4 (&)',
    groups: [[[1]], [[1, true]], [[0.5, true], [0.5]], [[0.5], [0.5, true]]],
    note: 'Quarter rest = squiggle; eighth rest = a flag on a slash. Count through rests, don\'t tap.',
  },
  {
    name: 'Half rest', beats: 'silence for 2 beats', count: '(1 2) 3 (4)',
    groups: [[[2, true]], [[2]]],
    note: 'A small block sitting on the line. (A whole rest, a full bar of silence, is a block hanging under the line.)',
  },
];

/** Build a bar object (the shape generateBar returns) by repeating groups until 4 beats are full. */
function exampleBar(groups) {
  const events = [];
  let beat = 0;
  let group = 0;
  for (let i = 0; beat < 4 - 1e-6; i++) {
    for (const [dur, rest = false, triplet = false] of groups[i % groups.length]) {
      events.push({ dur, rest, triplet, start: beat, group, index: events.length });
      beat += dur;
    }
    group++;
  }
  return { events };
}

const TAB_EXAMPLE = [
  'e|------------------------|',
  'B|------------5-8b10r8-5--|',
  'G|--------5h7-------------|',
  'D|----5/7-----------------|',
  'A|-5----------------------|',
  'E|------------------------|',
].join('\n');

const TAB_SYMBOLS = [
  ['5', 'Fret number: play this fret on this string. 0 = open string.'],
  ['Numbers stacked', 'Played at the same time (a chord or double stop).'],
  ['h', 'Hammer-on: 5h7 = pick fret 5, hammer fret 7.'],
  ['p', 'Pull-off: 7p5 = pick fret 7, pull off to fret 5.'],
  ['/ \\', 'Slide up / down: 5/7 = slide from fret 5 to 7.'],
  ['b', 'Bend: 8b10 = fret 8, bent up until it sounds like fret 10 (a full bend).'],
  ['r', 'Release: let the bend back down. 8b10r8.'],
  ['~', 'Vibrato on the note before it: 7~~~.'],
  ['x', 'Dead note: mute the string with your fretting hand and pick it for a click. (In this app\'s tab view, x just marks "play here".)'],
  ['PM', 'Palm mute: rest the side of your picking hand on the strings by the bridge.'],
];

function section(title, ...children) {
  return h('div', { class: 'why-section' }, h('h3', {}, title), ...children);
}

export function openNotationGuide() {
  const examples = EXAMPLES.map((ex) => {
    const bar = exampleBar(ex.groups);
    return h('div', { class: 'guide-row' },
      h('div', {}, h('strong', {}, ex.name), h('span', { class: 'muted small' }, ` · ${ex.beats}`)),
      h('div', { class: 'muted small' }, `Count: ${ex.count}`),
      ex.note ? h('p', { class: 'small' }, ex.note) : null,
      h('div', { class: 'guide-pair' },
        h('div', {}, h('span', { class: 'guide-label' }, 'Staff'), renderBar(bar, 'staff').el),
        h('div', {}, h('span', { class: 'guide-label' }, 'Tab'), renderBar(bar, 'tab').el)));
  });

  const dialog = h('dialog', { class: 'why' },
    h('div', { class: 'why-inner' },
      h('h2', { style: { marginTop: 0 } }, 'How to read rhythm'),
      section('Staff vs tab',
        h('p', {}, 'Both show the same rhythm. On the staff, each note has a head and a stem; short notes are joined by beams on top. In tab (Guitar Pro / Ultimate Guitar style), the note sits on a string line and the stems hang underneath, with beams at the bottom. Half notes get a short stem, whole notes none.'),
        h('p', {}, 'One beam = eighth notes, two beams = sixteenth notes. A dot adds half the note\'s length again. A 3 means triplets.')),
      section('Rhythm values', ...examples),
      section('Reading tab',
        h('p', {}, 'Six lines = six strings. The TOP line is the high e string (thinnest) and the bottom is the low E, so it\'s upside down compared to looking down at your guitar. Read left to right.'),
        h('pre', { class: 'tab-sample' }, TAB_EXAMPLE),
        h('p', { class: 'small muted' }, 'Above: A string 5, slide 5 to 7 on D, hammer-on 5 to 7 on G, then on B: 5, bend 8 up to sound like 10, release, back to 5. That\'s an A minor pentatonic run.'),
        h('div', { class: 'tab-symbols' }, TAB_SYMBOLS.map(([sym, meaning]) =>
          h('div', { class: 'tab-symbol' }, h('code', {}, sym), h('span', {}, meaning)))),
        h('p', {}, 'Plain text tab (like most free tabs online) shows where to play but not when. That\'s why Ultimate Guitar\'s "official" tabs and Guitar Pro add the stems underneath: that part is exactly what the Tab view here trains.')),
      h('button', { class: 'btn primary wide', onclick: () => dialog.close() }, 'Got it')));

  dialog.addEventListener('close', () => dialog.remove());
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  document.body.append(dialog);
  dialog.showModal();
}
