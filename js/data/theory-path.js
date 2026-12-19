// The theory "waterfall": how the music theory terms in glossary.js build on each other.
//
// THEORY_PATH orders the concepts from the ground up, in steps. Each concept in THEORY has:
//   why     one or two sentences: why this matters to you as a player
//   builds  the concepts it is made from (shown as "Built from", one level down)
// "Leads to" (one level up) is worked out automatically: every concept that lists this one in `builds`.

export const THEORY_PATH = [
  { title: '1. The raw material', ids: ['note', 'semitone', 'tone', 'octave', 'sharp', 'flat', 'enharmonic'] },
  { title: '2. Measuring distance', ids: ['root', 'interval'] },
  { title: '3. Scales', ids: ['scale', 'step-pattern', 'major-scale', 'scale-degree', 'natural-minor', 'pentatonic', 'minor-pentatonic', 'major-pentatonic', 'relative-minor', 'blues-scale', 'blue-note', 'box'] },
  { title: '4. The intervals that matter', ids: ['perfect-fifth', 'major-third', 'minor-third', 'major-minor', 'flat-seven', 'tritone'] },
  { title: '5. Chords', ids: ['chord', 'triad', 'major-chord', 'minor-chord', 'power-chord', 'seventh-chord', 'dominant-seventh', 'chord-tone', 'target-note'] },
  { title: '6. Keys', ids: ['key', 'tonic', 'diatonic', 'key-signature', 'circle-of-fifths'] },
  { title: '7. Progressions', ids: ['roman-numerals', 'primary-chords', 'subdominant', 'dominant-function', 'tension', 'resolution', 'progression', 'twelve-bar', 'turnaround'] },
];

export const THEORY = {
  // 1. The raw material
  note: {
    why: 'Everything else is built from these 12 notes. Once you can name them on the neck, every other idea has something to hang on.',
    builds: [],
  },
  semitone: {
    why: 'It is the ruler for everything: intervals, scales and chords are all measured in semitones, and on guitar a semitone is simply one fret.',
    builds: ['note'],
  },
  tone: {
    why: 'Scales are recipes of half steps and whole steps. This is the second ingredient.',
    builds: ['semitone'],
  },
  octave: {
    why: 'It is why there are only 12 note names: after 12 frets they repeat. Any shape you learn also works an octave up.',
    builds: ['note', 'semitone'],
  },
  sharp: {
    why: 'Sharps and flats name the five in-between notes, so every fret has a name.',
    builds: ['note', 'semitone'],
  },
  flat: {
    why: 'Besides naming notes, the flat shows up in degree names: ♭3 and ♭7 are the notes that make things minor and bluesy.',
    builds: ['note', 'semitone'],
  },
  enharmonic: {
    why: 'Explains why the same fret is called F♯ in one key and G♭ in another, so note names in different keys stop looking random.',
    builds: ['sharp', 'flat'],
  },

  // 2. Measuring distance
  root: {
    why: 'Every chord, scale and key is named after its root and measured from it. Find the root and everything else is just a distance from it.',
    builds: ['note'],
  },
  interval: {
    why: 'Intervals are what you actually hear. A chord or melody sounds the way it does because of the distances between its notes, not their names.',
    builds: ['semitone', 'root'],
  },

  // 3. Scales
  scale: {
    why: 'A scale is the set of notes that fit. Knowing it tells you which frets will sound right in a solo.',
    builds: ['note', 'interval'],
  },
  'step-pattern': {
    why: 'The pattern is what makes a scale major, minor or pentatonic. Know it and you can build the scale from any root.',
    builds: ['scale', 'semitone', 'tone'],
  },
  'major-scale': {
    why: 'It is the reference point for all of theory: degree numbers, chord names and keys are all defined against it.',
    builds: ['step-pattern'],
  },
  'scale-degree': {
    why: 'Degrees let one idea work in every key: "land on the 3rd" means C♯ over A and B over G. This is the language the rest of theory speaks.',
    builds: ['root', 'major-scale'],
  },
  'natural-minor': {
    why: 'The dark counterpart of major. Its ♭3, ♭6 and ♭7 are what "minor" means.',
    builds: ['major-scale', 'step-pattern'],
  },
  pentatonic: {
    why: 'Five notes with no clashing half steps: the safest scale to improvise with.',
    builds: ['scale'],
  },
  'minor-pentatonic': {
    why: 'It is the sound of blues and rock soloing, and the shapes most of your licks live in.',
    builds: ['pentatonic', 'natural-minor'],
  },
  'major-pentatonic': {
    why: 'Same shapes as the minor pentatonic with a different home note: an easy second sound to add.',
    builds: ['pentatonic', 'major-scale', 'relative-minor'],
  },
  'relative-minor': {
    why: 'Explains why a major and a minor key can share every note, and why major and minor pentatonic share shapes.',
    builds: ['major-scale', 'natural-minor'],
  },
  'blues-scale': {
    why: 'One extra note on the minor pentatonic gives you the gritty passing sound of the blues.',
    builds: ['minor-pentatonic', 'tritone'],
  },
  'blue-note': {
    why: 'These in-between notes are the emotion of the blues; bending into them is what makes a guitar cry.',
    builds: ['minor-third', 'tritone'],
  },
  box: {
    why: 'Boxes turn a scale into hand shapes you can actually play anywhere on the neck.',
    builds: ['minor-pentatonic', 'root'],
  },

  // 4. The intervals that matter
  'perfect-fifth': {
    why: 'After the root, the 5th is the most stable note. It is in almost every chord and is half of a power chord. Think of it as the frame of the chord; the 3rd decides the mood.',
    builds: ['interval', 'scale-degree'],
  },
  'major-third': {
    why: 'The 3rd is the note that makes a chord sound happy or sad. The major 3rd is the happy one.',
    builds: ['interval', 'scale-degree'],
  },
  'minor-third': {
    why: 'The sad 3rd. Playing it over a major chord is the classic bluesy rub.',
    builds: ['interval', 'scale-degree'],
  },
  'major-minor': {
    why: 'It is the first thing your ear notices about any chord or key, and it all comes down to a single note: the 3rd.',
    builds: ['major-third', 'minor-third'],
  },
  'flat-seven': {
    why: 'Adding the ♭7 to a major chord gives the dominant 7, the sound of every chord in a blues.',
    builds: ['interval', 'scale-degree'],
  },
  tritone: {
    why: 'The most tense interval. Used briefly it adds bite, and it is the extra note in the blues scale.',
    builds: ['interval'],
  },

  // 5. Chords
  chord: {
    why: 'Chords are the harmony you solo over. Knowing which notes are in the chord tells you which notes will sound best right now.',
    builds: ['note', 'interval', 'root'],
  },
  triad: {
    why: 'Root, 3rd and 5th is the recipe for nearly every chord. Major and minor chords are just the two flavours of triad.',
    builds: ['chord', 'perfect-fifth', 'major-third', 'minor-third'],
  },
  'major-chord': {
    why: 'The bright chord: a triad with a major 3rd. The I, IV and V chords of a major key are all major.',
    builds: ['triad', 'major-third', 'major-minor'],
  },
  'minor-chord': {
    why: 'The dark chord: a triad with a minor 3rd. Same frame as major, one note different.',
    builds: ['triad', 'minor-third', 'major-minor'],
  },
  'power-chord': {
    why: 'Leaving out the 3rd removes the mood, which is why a power chord fits under almost anything.',
    builds: ['root', 'perfect-fifth'],
  },
  'seventh-chord': {
    why: 'A fourth note on top of the triad adds colour, and which 7th you add changes the whole feel.',
    builds: ['triad', 'flat-seven'],
  },
  'dominant-seventh': {
    why: 'It is the blues chord: every chord in a 12-bar is one. Its ♭7 is also in the minor pentatonic, which is why that scale sounds so right over it.',
    builds: ['major-chord', 'flat-seven', 'seventh-chord'],
  },
  'chord-tone': {
    why: 'Landing on a chord tone is how a solo sounds like it is following the chord changes instead of ignoring them.',
    builds: ['chord', 'triad'],
  },
  'target-note': {
    why: 'Targets turn noodling up and down a scale into phrases that go somewhere.',
    builds: ['chord-tone'],
  },

  // 6. Keys
  key: {
    why: 'The key tells you the home note, the scale to solo with, and which chords to expect.',
    builds: ['root', 'major-scale'],
  },
  tonic: {
    why: 'Home. A song feels finished when it gets back here.',
    builds: ['key', 'scale-degree'],
  },
  diatonic: {
    why: 'Tells you which chords naturally belong in a key, so you can guess a song\'s chords before you hear them.',
    builds: ['key', 'major-scale'],
  },
  'key-signature': {
    why: 'The sharps or flats tell you the key at a glance.',
    builds: ['key', 'sharp', 'flat'],
  },
  'circle-of-fifths': {
    why: 'A map of which keys and chords are related. Any key\'s I, IV and V sit side by side on it.',
    builds: ['perfect-fifth', 'key', 'key-signature'],
  },

  // 7. Progressions
  'roman-numerals': {
    why: 'Learn a progression once as numbers and you can play it in every key.',
    builds: ['scale-degree', 'chord', 'key'],
  },
  'primary-chords': {
    why: 'These three chords hold up most blues, rock and folk songs.',
    builds: ['roman-numerals', 'major-chord'],
  },
  subdominant: {
    why: 'The "going somewhere" chord, and the first change in a 12-bar blues.',
    builds: ['primary-chords'],
  },
  'dominant-function': {
    why: 'The most tension in a key, pulling hard back to home. Feeling that pull helps you know where you are in a song.',
    builds: ['primary-chords', 'tension'],
  },
  tension: {
    why: 'Music moves by building tension and releasing it. Knowing which sounds are tense lets you use them on purpose.',
    builds: ['interval'],
  },
  resolution: {
    why: 'The release that makes a phrase or a song feel complete.',
    builds: ['tension', 'tonic'],
  },
  progression: {
    why: 'The chords under a song. Know the progression and you know what to play and when.',
    builds: ['chord', 'roman-numerals'],
  },
  'twelve-bar': {
    why: 'The form of most blues and early rock\'n\'roll. The Jam page plays it.',
    builds: ['primary-chords', 'dominant-seventh', 'progression'],
  },
  turnaround: {
    why: 'It signals "back to the top", so you can feel where you are in the form without counting.',
    builds: ['twelve-bar', 'dominant-function'],
  },
};

/** Concepts that list `id` in their builds: one level up the waterfall. */
export const leadsTo = (id) => Object.keys(THEORY).filter((other) => THEORY[other].builds.includes(id));
