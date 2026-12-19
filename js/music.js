// Music theory and guitar geometry. Pure functions, no DOM.
// Note names are stored with ASCII accidentals ('Bb', 'F#'); pretty() turns them into ♭/♯ for display.

export const mod12 = (n) => ((n % 12) + 12) % 12;

export const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const LETTER_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
// The usual name for each pitch class as a key/root (by pitch class index).
export const ROOT_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

/** Pitch class (0-11) of a note name like 'Bb' or 'F#'. */
export function pc(name) {
  let value = LETTER_PC[name[0]];
  for (const ch of name.slice(1)) {
    if (ch === '#') value++;
    else if (ch === 'b') value--;
  }
  return mod12(value);
}

/** Display form: 'Bb' → 'B♭', 'b3' → '♭3'. (Letters are uppercase, so 'b' is always a flat.) */
export const pretty = (text) => text.replace(/#/g, '♯').replace(/b/g, '♭');

/** Name for a pitch class using the user's naming preference. */
export function pcName(pitchClass, naming = 'sharps') {
  const p = mod12(pitchClass);
  if (naming === 'flats') return FLAT_NAMES[p];
  if (naming === 'both' && SHARP_NAMES[p] !== FLAT_NAMES[p]) return `${SHARP_NAMES[p]}/${FLAT_NAMES[p]}`;
  return SHARP_NAMES[p];
}

// Spell a pitch class using a given letter: spell('A', 10) → 'A#', spell('B', 10) → 'Bb'.
function spell(letter, targetPc) {
  let diff = mod12(targetPc - LETTER_PC[letter]);
  if (diff > 6) diff -= 12;
  return letter + (diff > 0 ? '#'.repeat(diff) : 'b'.repeat(-diff));
}

// ---------- Keys ----------

const MAJOR_STEPS = [0, 2, 4, 5, 7, 9, 11];

/**
 * Major scale spelled correctly: each letter used once, accidentals from the semitone pattern.
 * majorScale('F') → ['F','G','A','Bb','C','D','E'] (the 4th is Bb, not A#).
 */
export function majorScale(key) {
  const rootPc = pc(key);
  const start = LETTERS.indexOf(key[0]);
  return MAJOR_STEPS.map((step, i) => spell(LETTERS[(start + i) % 7], rootPc + step));
}

/** Semitones above the root for a degree label like '5', 'b3', '#4'. */
export function degreeSemis(label) {
  const [, accidentals, number] = label.match(/^([b#]*)(\d+)$/);
  const shift = [...accidentals].reduce((sum, ch) => sum + (ch === '#' ? 1 : -1), 0);
  return MAJOR_STEPS[(Number(number) - 1) % 7] + shift;
}

/** The note for a degree in a key, spelled by letter: degreeNote('A', 'b5') → 'Eb'. */
export function degreeNote(key, label) {
  const number = Number(label.match(/\d+/)[0]);
  const letter = LETTERS[(LETTERS.indexOf(key[0]) + number - 1) % 7];
  return spell(letter, pc(key) + degreeSemis(label));
}

// Circle of fifths, clockwise from C. Index i in both lists are relative major/minor.
export const CIRCLE_MAJORS = ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'Db', 'Ab', 'Eb', 'Bb', 'F'];
export const CIRCLE_MINORS = ['A', 'E', 'B', 'F#', 'C#', 'G#', 'D#', 'Bb', 'F', 'C', 'G', 'D'];

export const relativeMinor = (major) => CIRCLE_MINORS[CIRCLE_MAJORS.indexOf(major)] + 'm';

const SHARP_ORDER = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];
const FLAT_ORDER = [...SHARP_ORDER].reverse();

/** Key signature: { type: 'sharps' | 'flats' | 'none', notes: ['F#', 'C#'] } in standard order. */
export function keySignature(key) {
  const notes = majorScale(key).filter((n) => n.length > 1);
  if (!notes.length) return { type: 'none', notes };
  const type = notes[0].includes('#') ? 'sharps' : 'flats';
  const order = type === 'sharps' ? SHARP_ORDER : FLAT_ORDER;
  notes.sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]));
  return { type, notes };
}

// Chords built by stacking thirds on each degree of a major key.
export const ROMANS = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'];
const QUALITIES = ['', 'm', 'm', '', '', 'm', '°'];

export function chordInKey(key, roman) {
  const i = ROMANS.indexOf(roman);
  return majorScale(key)[i] + QUALITIES[i];
}

// ---------- Guitar ----------

// Tab order: high e first. midi = pitch of the open string.
export const STRINGS = [
  { name: 'e', midi: 64 },
  { name: 'B', midi: 59 },
  { name: 'G', midi: 55 },
  { name: 'D', midi: 50 },
  { name: 'A', midi: 45 },
  { name: 'E', midi: 40 },
];
export const STRING_INDEX = { e: 0, B: 1, G: 2, D: 3, A: 4, E: 5 };
export const MAX_FRET = 17;
const LOW_E = 5;

export const notePc = (string, fret) => mod12(STRINGS[string].midi + fret);
export const noteMidi = (string, fret) => STRINGS[string].midi + fret;

// ---------- Scales and boxes ----------

export const SCALES = {
  minorPent: { name: 'minor pentatonic', degrees: ['1', 'b3', '4', '5', 'b7'], boxes: [1, 2, 3, 4, 5] },
  majorPent: { name: 'major pentatonic', degrees: ['1', '2', '3', '5', '6'], boxes: [1] },
  blues: { name: 'blues scale', degrees: ['1', 'b3', '4', 'b5', '5', 'b7'], boxes: [1, 2, 3, 4, 5] },
};

// Keep a shape on frets 0-17 by moving it an octave.
function fitToNeck(positions) {
  const frets = positions.map((p) => p.f);
  const min = Math.min(...frets), max = Math.max(...frets);
  let shift = 0;
  if (min < 0) shift = 12;
  else if (max > MAX_FRET && min - 12 >= 0) shift = -12;
  return positions.map((p) => ({ ...p, f: p.f + shift }));
}

/**
 * Minor pentatonic box, using the spec's rule:
 * f = root fret on low E. On each string list scale notes ascending from f.
 * Box n = the nth and (n+1)th notes; box 5 = the note just below f plus the first at/above f.
 */
export function minorPentBox(root, box) {
  const rootPc = pc(root);
  const f = mod12(rootPc - STRINGS[LOW_E].midi);
  const scalePcs = [0, 3, 5, 7, 10].map((s) => mod12(rootPc + s));
  const positions = [];
  STRINGS.forEach((_, s) => {
    const frets = [];
    for (let fret = f - 12; fret <= f + 24; fret++) {
      if (scalePcs.includes(notePc(s, fret))) frets.push(fret);
    }
    const i = frets.findIndex((fret) => fret >= f);
    const pair = box === 5 ? [frets[i - 1], frets[i]] : [frets[i + box - 1], frets[i + box]];
    for (const fret of pair) positions.push({ s, f: fret });
  });
  return fitToNeck(positions);
}

const degreeOf = (root, scaleId, pitchClass) =>
  SCALES[scaleId].degrees.find((d) => mod12(pc(root) + degreeSemis(d)) === pitchClass);

/**
 * Positions of a scale shape, each labelled with its degree: [{ s, f, degree }].
 * - Major pentatonic uses the relative minor's box 2 (puts the major root on low E).
 * - Blues adds every ♭5 inside the minor box's fret span.
 */
export function scaleShape(scaleId, root, box) {
  let positions;
  if (scaleId === 'majorPent') {
    positions = minorPentBox(SHARP_NAMES[mod12(pc(root) + 9)], 2);
  } else {
    positions = minorPentBox(root, box);
    if (scaleId === 'blues') {
      const frets = positions.map((p) => p.f);
      const lo = Math.min(...frets), hi = Math.max(...frets);
      const flat5 = mod12(pc(root) + 6);
      for (let s = 0; s < 6; s++) {
        for (let fret = lo; fret <= hi; fret++) {
          if (notePc(s, fret) === flat5) positions.push({ s, f: fret });
        }
      }
    }
  }
  return positions.map((p) => ({ ...p, degree: degreeOf(root, scaleId, notePc(p.s, p.f)) }));
}

/** Display label for a degree: '1' → 'R', 'b3' → '♭3'. */
export const degreeLabel = (d) => (d === '1' ? 'R' : pretty(d));

// Degree label for each number of semitones above the root (0-11).
export const DEGREE_BY_SEMITONES = ['1', 'b2', '2', 'b3', '3', '4', 'b5', '5', 'b6', '6', 'b7', '7'];

/** Long name for a degree: 'b3' → '♭3 (minor 3rd)'. */
export const DEGREE_NAMES = {
  '1': 'root', 'b2': '♭2', '2': '2nd (9th)', 'b3': '♭3 (minor 3rd)', '3': '3rd (major 3rd)', '4': '4th',
  'b5': '♭5 (blue note)', '5': '5th', 'b6': '♭6', '6': '6th', 'b7': '♭7', '7': '7th (major 7th)',
};

/** Degree of a pitch class measured from a root pitch class: degreeFrom(9, 4) → '5' (E in A). */
export const degreeFrom = (rootPc, pitchClass) => DEGREE_BY_SEMITONES[mod12(pitchClass - rootPc)];

// Step patterns (in semitones) for the step quiz. degrees line up with the notes the steps land on.
export const STEP_PATTERNS = {
  major: { name: 'major scale', steps: [2, 2, 1, 2, 2, 2, 1], degrees: ['1', '2', '3', '4', '5', '6', '7'] },
  naturalMinor: { name: 'natural minor scale', steps: [2, 1, 2, 2, 1, 2, 2], degrees: ['1', '2', 'b3', '4', '5', 'b6', 'b7'] },
  minorPent: { name: 'minor pentatonic', steps: [3, 2, 2, 3, 2], degrees: ['1', 'b3', '4', '5', 'b7'] },
  majorPent: { name: 'major pentatonic', steps: [2, 2, 3, 2, 3], degrees: ['1', '2', '3', '5', '6'] },
  blues: { name: 'blues scale', steps: [3, 2, 1, 1, 3, 2], degrees: ['1', 'b3', '4', 'b5', '5', 'b7'] },
};
