// The 16-lick curriculum, all in the A minor pentatonic box (frets 5-8).
//
// Each lick is a list of events. An event is one moment in time:
//   d:     length in beats
//   notes: what is fretted, [{ s: 'e'|'B'|'G'|'D'|'A'|'E', f: fret, bend?, h? }]
//          bend = semitones (2 full, 1 half, 0.5 quarter); h = hammer-on to this fret halfway through
//   vib:     vibrato
//   release: let the previous bend back down (no new pick attack)
//
// n() and both() keep the data short.

const n = (s, f, d, extra = {}) => {
  const { vib, release, ...noteExtra } = extra;
  return { d, notes: [{ s, f, ...noteExtra }], vib, release };
};
const both = (notes, d, extra = {}) => ({ d, notes, ...extra });

export const UNITS = {
  1: 'Box basics',
  2: 'Bends',
  3: 'Blue note',
  4: 'Major 3rd',
  5: 'Turnarounds',
  6: 'Unison & double-stops',
};

export const LICKS = [
  {
    id: 'u1-descending', unit: 1, name: 'Descending answer',
    teaches: 'Running down the box and resolving to the root',
    events: [n('e', 8, 0.5), n('e', 5, 0.5), n('B', 8, 0.5), n('B', 5, 0.5), n('G', 7, 0.5), n('G', 5, 0.5), n('D', 7, 2, { vib: true })],
  },
  {
    id: 'u1-low-climb', unit: 1, name: 'Low climb',
    teaches: 'Low-string movement up to the root',
    events: [n('E', 5, 0.5), n('E', 8, 0.5), n('A', 5, 0.5), n('A', 7, 0.5), n('D', 5, 0.5), n('D', 7, 1.5)],
  },
  {
    id: 'u1-repeat-motif', unit: 1, name: 'Repeat motif',
    teaches: 'Repeating one idea, then answering it',
    events: [n('B', 5, 0.5), n('B', 5, 0.5), n('B', 8, 0.5), n('B', 5, 1), n('e', 5, 2, { vib: true })],
  },
  {
    id: 'u2-g-whole-step', unit: 2, name: 'G-string whole step',
    teaches: 'Bending to pitch (D→E) and a controlled release',
    events: [n('G', 7, 1, { bend: 2 }), n('G', 7, 1, { release: true }), n('G', 5, 0.5), n('D', 7, 1.5)],
  },
  {
    id: 'u2-root-bend', unit: 2, name: 'Root bend',
    teaches: 'Bending to the root and holding with vibrato',
    events: [n('B', 8, 3, { bend: 2, vib: true })],
  },
  {
    id: 'u2-bend-answer', unit: 2, name: 'Bend and answer',
    teaches: 'A bend followed by a fretted reply',
    events: [n('B', 8, 1.5, { bend: 2 }), n('e', 5, 0.5), n('e', 8, 0.5), n('e', 5, 1.5, { vib: true })],
  },
  {
    id: 'u3-chromatic-climb', unit: 3, name: 'Chromatic climb',
    teaches: 'D, E♭, E passing through the ♭5',
    events: [n('A', 5, 0.5), n('A', 6, 0.5), n('A', 7, 0.5), n('D', 7, 2)],
  },
  {
    id: 'u3-half-step-bend', unit: 3, name: 'Half-step bend',
    teaches: 'Bending into the blue note',
    events: [n('G', 7, 1, { bend: 1 }), n('G', 7, 0.5, { release: true }), n('G', 5, 0.5), n('D', 7, 2)],
  },
  {
    id: 'u3-top-blues', unit: 3, name: 'Top blues',
    teaches: 'E♭, D, C descending to the root',
    events: [n('G', 8, 0.5), n('G', 7, 0.5), n('G', 5, 0.5), n('D', 7, 2, { vib: true })],
  },
  {
    id: 'u4-minor-major-hammer', unit: 4, name: 'Minor-to-major hammer',
    teaches: 'C→C♯ (♭3 to 3) over the I chord',
    events: [n('G', 5, 1, { h: 6 }), n('D', 7, 2)],
  },
  {
    id: 'u4-sweet-sixth', unit: 4, name: 'Sweet sixth',
    teaches: 'The 6th and major 3rd: B.B.-style sweetness',
    events: [n('e', 5, 0.5), n('B', 7, 0.5), n('B', 5, 0.5), n('G', 6, 0.5), n('D', 7, 2)],
  },
  {
    id: 'u4-curl', unit: 4, name: 'Curl',
    teaches: 'Nudging the ♭3 toward the major 3rd',
    events: [n('e', 8, 1, { bend: 0.5 }), n('e', 5, 2)],
  },
  {
    id: 'u5-walk-down', unit: 5, name: 'Walk-down to V',
    teaches: 'Chromatic walk-down landing on the V (E)',
    events: [n('B', 8, 0.5), n('B', 7, 0.5), n('B', 6, 0.5), n('B', 5, 0.5), n('A', 7, 2)],
  },
  {
    id: 'u5-final-ending', unit: 5, name: 'Final ending',
    teaches: 'Resolving to the root to end a song',
    events: [n('G', 7, 0.5), n('G', 5, 0.5), n('D', 7, 3, { vib: true })],
  },
  {
    id: 'u6-unison-bend', unit: 6, name: 'Unison bend',
    teaches: 'Two strings locking onto one pitch',
    events: [both([{ s: 'e', f: 5 }, { s: 'B', f: 8, bend: 2 }], 3, { vib: true })],
  },
  {
    id: 'u6-double-stop-shake', unit: 6, name: 'Double-stop shake',
    teaches: 'Chuck Berry-style double-stops',
    events: [
      both([{ s: 'B', f: 8 }, { s: 'e', f: 8 }], 0.5),
      both([{ s: 'B', f: 8 }, { s: 'e', f: 8 }], 0.5),
      both([{ s: 'B', f: 8 }, { s: 'e', f: 8 }], 0.5),
      both([{ s: 'B', f: 5 }, { s: 'e', f: 5 }], 2),
    ],
  },
];

export const LICK_STATUSES = [
  ['new', 'New'],
  ['learning', 'Learning'],
  ['clean', 'Clean at tempo'],
  ['jam', 'Used in a jam'],
];

export const TARGET_BPM = 80;   // 100% on the tempo slider
