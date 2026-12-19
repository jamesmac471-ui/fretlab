// The dictionary. Each entry:
//   id     unique slug (used in links: #/glossary?term=id)
//   term   the name shown
//   cat    which section of the dictionary it sits in (see CATEGORIES)
//   short  one line: what it is
//   body   a few sentences: how to think about it, with a guitar example
//   also   other spellings that should link to this entry (optional)
//   see    related entry ids (optional)
//   link   false = don't auto-underline it in other text (for very common words) (optional)
//
// To add a word: append an entry. Any text in an explanation that contains `term` or one of `also`
// becomes tappable automatically.

export const CATEGORIES = [
  ['notes', 'Notes & intervals'],
  ['scales', 'Scales & keys'],
  ['chords', 'Chords & harmony'],
  ['rhythm', 'Rhythm & time'],
  ['technique', 'Guitar technique'],
  ['guitar', 'The guitar'],
];

export const GLOSSARY = [
  // ---------- Notes & intervals ----------
  {
    id: 'note', term: 'Note', cat: 'notes', link: false,
    short: 'One pitch, named with a letter A to G (plus ♯ or ♭).',
    body: 'Music uses 12 different notes, then they repeat higher and lower. The letters run A B C D E F G, and the in-between notes get a sharp or flat name (C♯ = D♭).',
    see: ['semitone', 'sharp', 'octave'],
  },
  {
    id: 'semitone', term: 'Semitone', cat: 'notes', also: ['half step', 'half steps', 'semitones'],
    short: 'The smallest step: one fret.',
    body: 'Move one fret up or down and you have moved a semitone. There are 12 semitones in an octave. In step patterns it is written as 1.',
    see: ['tone', 'step-pattern', 'interval'],
  },
  {
    id: 'tone', term: 'Whole step', cat: 'notes', also: ['whole steps', 'whole tone'],
    short: 'Two semitones: two frets.',
    body: 'A whole step is two frets on the same string. In step patterns it is written as 2. The major scale is mostly whole steps with two half steps.',
    see: ['semitone', 'step-pattern'],
  },
  {
    id: 'interval', term: 'Interval', cat: 'notes', also: ['intervals'],
    short: 'The distance between two notes.',
    body: 'Intervals are counted in semitones and named by scale degree: a minor 3rd is 3 frets, a major 3rd is 4, a perfect 5th is 7, an octave is 12. Each interval has its own sound, which is what ear training teaches you to hear.',
    see: ['scale-degree', 'major-third', 'minor-third', 'perfect-fifth'],
  },
  {
    id: 'octave', term: 'Octave', cat: 'notes', also: ['octaves'],
    short: 'The same note, 12 frets (semitones) higher or lower.',
    body: 'Two notes an octave apart share a name and sound like the same note in a higher voice. On guitar: 12 frets up the same string, or two strings over and two frets up (with an extra fret when you cross the B string).',
    see: ['root'],
  },
  {
    id: 'sharp', term: 'Sharp (♯)', cat: 'notes', also: ['sharp', 'sharps'],
    short: 'One semitone higher. F♯ is one fret above F.',
    body: 'A sharp raises a note by one fret. Every in-between note has two names: F♯ and G♭ are the same fret. Which name you use depends on the key.',
    see: ['flat', 'enharmonic', 'key-signature'],
  },
  {
    id: 'flat', term: 'Flat (♭)', cat: 'notes', also: ['flat', 'flats'],
    short: 'One semitone lower. B♭ is one fret below B.',
    body: 'A flat lowers a note by one fret. In degree names, a flat means "lowered from the major-scale version": ♭3 is a minor 3rd, ♭7 a minor 7th.',
    see: ['sharp', 'enharmonic', 'scale-degree'],
  },
  {
    id: 'enharmonic', term: 'Enharmonic', cat: 'notes',
    short: 'Two names for the same pitch, like C♯ and D♭.',
    body: 'Same fret, different spelling. Keys pick one so every letter appears once: F major uses B♭, not A♯, because it already has an A.',
    see: ['sharp', 'flat'],
  },
  {
    id: 'accidental', term: 'Accidental', cat: 'notes', also: ['accidentals'],
    short: 'A sharp, flat or natural sign on a note.',
    body: 'Accidentals change a note away from what the key signature says, or mark the sharps and flats in a key.',
    see: ['sharp', 'flat', 'key-signature'],
  },
  {
    id: 'root', term: 'Root', cat: 'notes', link: false,
    short: 'The home note of a chord or scale: the one it is named after.',
    body: 'The root of an A7 chord is A; the root of A minor pentatonic is A. Ending a phrase on the root sounds finished and settled.',
    see: ['chord-tone', 'tonic', 'scale-degree'],
  },
  {
    id: 'scale-degree', term: 'Scale degree', cat: 'notes', also: ['scale degrees', 'degree', 'degrees'],
    short: 'A note\'s number counting up from the root: 1 (root), 2, 3, 4, 5, 6, 7.',
    body: 'Degrees let you talk about notes in any key at once. The 5th of A is E, the 5th of C is G, but both feel the same against their root. ♭3 and ♭7 mean the lowered (minor) versions.',
    see: ['root', 'interval', 'major-scale'],
  },
  {
    id: 'major-third', term: 'Major 3rd', cat: 'notes', also: ['major third', 'major 3rds'],
    short: 'Four semitones above the root. Makes a chord sound major (bright).',
    body: 'The 3rd is the note that decides major or minor. A major 3rd is 4 frets above the root, or one string higher and one fret back (same fret when crossing from G to B). In A it is C♯.',
    see: ['minor-third', 'major-chord', 'chord-tone'],
  },
  {
    id: 'minor-third', term: 'Minor 3rd', cat: 'notes', also: ['minor third', '♭3', 'b3', 'flat 3'],
    short: 'Three semitones above the root. Makes a chord sound minor (darker).',
    body: 'A minor 3rd is 3 frets above the root. In A it is C. It is in the minor pentatonic, which is why that scale sounds bluesy over major chords: the ♭3 rubs against the chord\'s major 3rd.',
    see: ['major-third', 'minor-chord', 'blue-note'],
  },
  {
    id: 'perfect-fifth', term: 'Perfect 5th', cat: 'notes', also: ['perfect fifth', 'the 5th', 'fifth'],
    short: 'Seven semitones above the root. The most stable note after the root.',
    body: 'On guitar the 5th is one string higher, two frets up from the root (the power chord shape). In A it is E. It sounds strong and open, but neither happy nor sad.',
    see: ['power-chord', 'interval'],
  },
  {
    id: 'flat-seven', term: 'Minor 7th (♭7)', cat: 'notes', also: ['♭7', 'b7', 'flat 7', 'minor 7th', 'minor seventh'],
    short: 'Ten semitones above the root, two frets below the octave.',
    body: 'The ♭7 is what turns a major chord into a dominant 7 chord. In A it is G. It adds a bluesy, unfinished pull.',
    see: ['dominant-seventh', 'seventh-chord'],
  },
  {
    id: 'tritone', term: 'Tritone', cat: 'notes', also: ['♭5', 'b5', 'flat 5', 'flat five', 'diminished 5th'],
    short: 'Six semitones: exactly half an octave. The tense "blue note" in the blues scale.',
    body: 'The ♭5 sits between the 4 and the 5. On its own it sounds unstable, so blues players slide through it rather than land on it. In A it is E♭.',
    see: ['blues-scale', 'blue-note', 'tension'],
  },

  // ---------- Scales & keys ----------
  {
    id: 'scale', term: 'Scale', cat: 'scales', link: false,
    short: 'A set of notes in order, starting from a root.',
    body: 'A scale is a palette: the notes that sound "right" in a key. What makes each scale different is its step pattern, the gaps between neighbouring notes.',
    see: ['step-pattern', 'major-scale', 'minor-pentatonic'],
  },
  {
    id: 'step-pattern', term: 'Step pattern', cat: 'scales', also: ['step patterns'],
    short: 'The gaps between a scale\'s notes, in frets: e.g. major = 2-2-1-2-2-2-1.',
    body: 'Start on any root and follow the pattern and you get that scale in that key. 1 = one fret (semitone), 2 = two frets (whole step), 3 = three frets. The numbers always add up to 12.',
    see: ['semitone', 'tone', 'major-scale', 'natural-minor'],
  },
  {
    id: 'major-scale', term: 'Major scale', cat: 'scales', also: ['major scales'],
    short: 'The do-re-mi scale. Steps 2-2-1-2-2-2-1. Bright and happy.',
    body: 'Seven notes, and the yardstick everything else is measured against: degree names like ♭3 mean "the 3rd of the major scale, lowered". C major is all the white keys on a piano.',
    see: ['step-pattern', 'scale-degree', 'natural-minor'],
  },
  {
    id: 'natural-minor', term: 'Natural minor', cat: 'scales', also: ['minor scale', 'natural minor scale'],
    short: 'The sad-sounding seven-note scale. Steps 2-1-2-2-1-2-2.',
    body: 'Same notes as its relative major, started from the 6th degree: A minor has the same notes as C major. Degrees: 1 2 ♭3 4 5 ♭6 ♭7.',
    see: ['relative-minor', 'major-scale'],
  },
  {
    id: 'pentatonic', term: 'Pentatonic', cat: 'scales', also: ['pentatonics', 'pentatonic scale'],
    short: 'Any five-note scale. Penta = five.',
    body: 'Pentatonics leave out the two notes most likely to clash, which is why they are the go-to for improvising: hard to hit a wrong note.',
    see: ['minor-pentatonic', 'major-pentatonic'],
  },
  {
    id: 'minor-pentatonic', term: 'Minor pentatonic', cat: 'scales', also: ['minor pent', 'minor pentatonic scale'],
    short: 'The rock and blues scale. Degrees 1 ♭3 4 5 ♭7, steps 3-2-2-3-2.',
    body: 'Five notes, five box shapes, and the first scale most guitarists learn. A minor pentatonic box 1 sits at the 5th fret: A C D E G.',
    see: ['box', 'blues-scale', 'major-pentatonic'],
  },
  {
    id: 'major-pentatonic', term: 'Major pentatonic', cat: 'scales', also: ['major pent', 'major pentatonic scale'],
    short: 'The sweet, country-ish five-note scale. Degrees 1 2 3 5 6, steps 2-2-3-2-3.',
    body: 'It has the same shapes as the minor pentatonic, just three frets lower (its relative minor). C major pentatonic uses the A minor pentatonic box 2 shape.',
    see: ['relative-minor', 'minor-pentatonic'],
  },
  {
    id: 'blues-scale', term: 'Blues scale', cat: 'scales', also: ['blues scales'],
    short: 'Minor pentatonic plus the ♭5. Degrees 1 ♭3 4 ♭5 5 ♭7.',
    body: 'The extra ♭5 is a passing note: slide or bend through it between the 4 and the 5 rather than holding it.',
    see: ['tritone', 'blue-note', 'minor-pentatonic'],
  },
  {
    id: 'blue-note', term: 'Blue note', cat: 'scales', also: ['blue notes'],
    short: 'A note bent or played between major and minor: mainly ♭3, ♭5 and ♭7.',
    body: 'Blues lives in the cracks. Bending the ♭3 a little sharp, toward the major 3rd, is the classic blues sound.',
    see: ['minor-third', 'tritone', 'bend'],
  },
  {
    id: 'box', term: 'Box (position)', cat: 'scales', also: ['box shape', 'box shapes', 'boxes'],
    short: 'A scale shape that fits under your hand in about four frets.',
    body: 'The pentatonic has five boxes that link up along the neck; box 1 starts on the root on the low E string. Learning where the roots sit inside each box is what lets you play in any key.',
    see: ['minor-pentatonic', 'root'],
  },
  {
    id: 'key', term: 'Key', cat: 'scales', link: false,
    short: 'The home base of a song: a tonic note plus its scale.',
    body: 'A song "in A" keeps returning to A and mostly uses notes of the A scale. Knowing the key tells you which scale to solo with and which chords to expect.',
    see: ['tonic', 'key-signature', 'diatonic'],
  },
  {
    id: 'tonic', term: 'Tonic', cat: 'scales', also: ['home chord'],
    short: 'Degree 1 of the key: the home note or chord (the I).',
    body: 'Everything in a song pulls back toward the tonic. In the key of A, the tonic is A and the tonic chord is A (or A7 in a blues).',
    see: ['dominant-function', 'subdominant', 'root'],
  },
  {
    id: 'key-signature', term: 'Key signature', cat: 'scales', also: ['key signatures'],
    short: 'The sharps or flats that belong to a key.',
    body: 'G major has one sharp (F♯); F major has one flat (B♭). Going clockwise round the circle of fifths adds one sharp per step.',
    see: ['circle-of-fifths', 'sharp', 'flat'],
  },
  {
    id: 'relative-minor', term: 'Relative minor', cat: 'scales', also: ['relative major', 'relative minors'],
    short: 'The minor key that shares a major key\'s notes, three frets lower.',
    body: 'A minor is the relative minor of C major: same notes, different home. That is why minor and major pentatonic share their shapes.',
    see: ['natural-minor', 'major-pentatonic'],
  },
  {
    id: 'circle-of-fifths', term: 'Circle of fifths', cat: 'scales', also: ['circle of 5ths'],
    short: 'All 12 keys in a ring, each a 5th from its neighbours.',
    body: 'Neighbours share all but one note, so they sound related. Any key\'s IV and V chords sit right beside it, which is why the 12-bar blues uses the I and its two neighbours.',
    see: ['key-signature', 'primary-chords'],
  },
  {
    id: 'diatonic', term: 'Diatonic', cat: 'scales',
    short: 'Using only notes from the key\'s scale.',
    body: 'Diatonic chords are the ones built from the key\'s own notes. In C: C, Dm, Em, F, G, Am, B°.',
    see: ['key', 'roman-numerals'],
  },

  // ---------- Chords & harmony ----------
  {
    id: 'chord', term: 'Chord', cat: 'chords', link: false,
    short: 'Three or more notes played together.',
    body: 'Most chords are built by stacking 3rds from a root: root, 3rd, 5th (and sometimes 7th). The 3rd decides whether it is major or minor.',
    see: ['triad', 'chord-tone', 'seventh-chord'],
  },
  {
    id: 'triad', term: 'Triad', cat: 'chords', also: ['triads'],
    short: 'A three-note chord: root, 3rd and 5th.',
    body: 'Major triad = 1 3 5. Minor triad = 1 ♭3 5. Every bigger chord is a triad with extras.',
    see: ['major-chord', 'minor-chord'],
  },
  {
    id: 'major-chord', term: 'Major chord', cat: 'chords', also: ['major chords'],
    short: 'Root, major 3rd, 5th. Sounds bright.',
    body: 'A major = A, C♯, E. Written with just the letter: "A".',
    see: ['major-third', 'triad'],
  },
  {
    id: 'minor-chord', term: 'Minor chord', cat: 'chords', also: ['minor chords'],
    short: 'Root, minor 3rd, 5th. Sounds darker.',
    body: 'A minor = A, C, E. Written with an m: "Am". Lower-case roman numerals (ii, vi) mean minor chords.',
    see: ['minor-third', 'triad'],
  },
  {
    id: 'power-chord', term: 'Power chord', cat: 'chords', also: ['power chords', '5 chord'],
    short: 'Just root and 5th (no 3rd), written A5.',
    body: 'Without a 3rd it is neither major nor minor, which is why it works over anything and sounds huge with distortion.',
    see: ['perfect-fifth'],
  },
  {
    id: 'seventh-chord', term: 'Seventh chord', cat: 'chords', also: ['seventh chords', '7th chord', '7th chords', '7 chord', '7 chords'],
    short: 'A triad plus a 7th: four notes.',
    body: 'Which 7th you add sets the flavour. A7 (dominant) adds the ♭7; Amaj7 adds the major 7th (dreamy); Am7 is a minor triad plus ♭7 (mellow).',
    see: ['dominant-seventh', 'flat-seven'],
  },
  {
    id: 'dominant-seventh', term: 'Dominant 7', cat: 'chords', also: ['dominant 7th', 'dominant seventh', 'dominant 7 chord', 'dominant 7 chords', 'dom7'],
    short: 'A major chord plus the ♭7: 1 3 5 ♭7. Written A7. The blues chord.',
    body: 'Normally a dominant 7 is tense and wants to move to another chord. The blues breaks that rule: every chord is a dominant 7 (A7, D7, E7), which gives the music its gritty, restless sound. The 3rd says "major", the ♭7 adds the bluesy edge.',
    see: ['seventh-chord', 'flat-seven', 'twelve-bar', 'dominant-function'],
  },
  {
    id: 'chord-tone', term: 'Chord tone', cat: 'chords', also: ['chord tones'],
    short: 'A note that belongs to the chord playing right now: its root, 3rd, 5th or 7th.',
    body: 'Landing a phrase on a chord tone sounds intentional. Targeting the 3rd of each new chord as the progression changes is the fastest way to sound like you are following the music.',
    see: ['root', 'major-third', 'target-note'],
  },
  {
    id: 'target-note', term: 'Target note', cat: 'chords', also: ['target notes', 'targeting'],
    short: 'A note you aim your phrase to land on, usually a chord tone.',
    body: 'Instead of wandering the scale, pick where you will end (say, the 3rd of the next chord) and steer there as the chord changes.',
    see: ['chord-tone', 'resolution'],
  },
  {
    id: 'roman-numerals', term: 'Roman numerals', cat: 'chords', also: ['roman numeral'],
    short: 'Chord names by degree: I, IV, V instead of A, D, E.',
    body: 'Upper case = major, lower case = minor. A I-IV-V in A is A-D-E; in G it is G-C-D. Numerals let you learn a progression once and play it in every key.',
    see: ['primary-chords', 'diatonic', 'scale-degree'],
  },
  {
    id: 'primary-chords', term: 'I, IV and V', cat: 'chords', also: ['I IV V', 'I-IV-V', 'one four five'],
    short: 'The three main chords of a key: built on degrees 1, 4 and 5.',
    body: 'They contain every note of the major scale between them, so they can harmonise almost any melody. Blues, rock, country and folk lean on them.',
    see: ['tonic', 'subdominant', 'dominant-function', 'twelve-bar'],
  },
  {
    id: 'subdominant', term: 'Subdominant (IV)', cat: 'chords', also: ['subdominant'],
    short: 'The IV chord: a step away from home that feels like going somewhere.',
    body: 'In A it is D. Moving I to IV lifts the music; it is the first change in a 12-bar blues (bar 5).',
    see: ['primary-chords', 'tonic'],
  },
  {
    id: 'dominant-function', term: 'Dominant (V)', cat: 'chords', also: ['dominant chord', 'the V chord', 'V chord'],
    short: 'The V chord: the most tension, pulling back home to the I.',
    body: 'In A it is E. The V-to-I move is the strongest resolution in music. "Dominant 7" chords get their name because the V usually has that ♭7.',
    see: ['dominant-seventh', 'resolution', 'turnaround'],
  },
  {
    id: 'progression', term: 'Chord progression', cat: 'chords', also: ['progression', 'progressions', 'chord progressions'],
    short: 'The order of chords in a song.',
    body: 'Written in numerals so it works in any key: I-IV-V, I-V-vi-IV, and so on.',
    see: ['roman-numerals', 'twelve-bar'],
  },
  {
    id: 'twelve-bar', term: '12-bar blues', cat: 'chords', also: ['12 bar blues', 'twelve-bar blues', '12-bar'],
    short: 'A 12-bar loop of I, IV and V: the backbone of blues and rock\'n\'roll.',
    body: 'Standard form: I I I I | IV IV I I | V IV I V, then repeat. In A: A7 ×4, D7 ×2, A7 ×2, E7, D7, A7, E7. The last bar (V) is the turnaround that sends you back to the top.',
    see: ['primary-chords', 'dominant-seventh', 'turnaround'],
  },
  {
    id: 'turnaround', term: 'Turnaround', cat: 'chords', also: ['turnarounds'],
    short: 'The end of a progression that leads back to the start, usually on the V.',
    body: 'In a 12-bar blues, bar 12 jumps to the V chord to build tension, which resolves when bar 1 lands on the I again.',
    see: ['twelve-bar', 'dominant-function'],
  },
  {
    id: 'tension', term: 'Tension', cat: 'chords',
    short: 'A sound that feels unsettled and wants to move.',
    body: 'Music is tension and release. The V chord, the ♭5 and notes that clash with the chord all add tension; landing on the root or a chord tone releases it.',
    see: ['resolution', 'tritone'],
  },
  {
    id: 'resolution', term: 'Resolution', cat: 'chords', also: ['resolve', 'resolves', 'resolving'],
    short: 'Tension settling: moving from an unstable sound to a stable one.',
    body: 'V to I is the classic resolution. In a solo, bending up to the root or ending on a chord tone resolves the line.',
    see: ['tension', 'target-note'],
  },

  // ---------- Rhythm & time ----------
  {
    id: 'beat', term: 'Beat', cat: 'rhythm', link: false,
    short: 'The steady pulse you tap your foot to.',
    body: 'Tempo says how fast the beats go; the time signature says how they are grouped into bars.',
    see: ['tempo', 'bar', 'time-signature'],
  },
  {
    id: 'tempo', term: 'Tempo', cat: 'rhythm', also: ['BPM', 'beats per minute'],
    short: 'How fast the beat goes, in beats per minute (BPM).',
    body: '60 BPM is one beat per second. Practise slow enough to be clean, then speed up a few BPM at a time.',
    see: ['metronome', 'beat'],
  },
  {
    id: 'bar', term: 'Bar (measure)', cat: 'rhythm', also: ['measure', 'measures'], link: false,
    short: 'A group of beats, marked off by lines on the staff. In 4/4, four beats.',
    body: 'Bars let you count where you are: "the change comes in bar 5". Beat 1 of each bar (the downbeat) usually feels strongest.',
    see: ['time-signature', 'downbeat'],
  },
  {
    id: 'time-signature', term: 'Time signature', cat: 'rhythm', also: ['4/4', 'time signatures', 'common time'],
    short: 'The two numbers at the start: beats per bar, and what kind of note gets one beat.',
    body: '4/4 means 4 beats per bar, each a quarter note. Almost all blues and rock is in 4/4.',
    see: ['bar', 'quarter-note'],
  },
  {
    id: 'whole-note', term: 'Whole note', cat: 'rhythm', also: ['whole notes'],
    short: 'Lasts 4 beats: a whole bar of 4/4. Drawn as an open note head with no stem.',
    body: 'Tap once on beat 1 and let it ring through beat 4.',
    see: ['half-note', 'note-values'],
  },
  {
    id: 'half-note', term: 'Half note', cat: 'rhythm', also: ['half notes'],
    short: 'Lasts 2 beats. Open note head with a stem.',
    body: 'Two half notes fill a bar of 4/4, landing on beats 1 and 3.',
    see: ['whole-note', 'quarter-note'],
  },
  {
    id: 'quarter-note', term: 'Quarter note', cat: 'rhythm', also: ['quarter notes', 'crotchet'],
    short: 'Lasts 1 beat. Filled note head with a stem.',
    body: 'Four quarter notes fill a bar of 4/4: one per click of the metronome.',
    see: ['eighth-note', 'half-note'],
  },
  {
    id: 'eighth-note', term: 'Eighth note', cat: 'rhythm', also: ['eighth notes', 'eighths', 'quaver', 'quavers'],
    short: 'Half a beat. Count "1 and 2 and…". Has one flag or one beam.',
    body: 'Two eighth notes per beat. The note on the "and" is the offbeat.',
    see: ['offbeat', 'sixteenth-note', 'beam'],
  },
  {
    id: 'sixteenth-note', term: 'Sixteenth note', cat: 'rhythm', also: ['sixteenth notes', 'sixteenths', '16th notes', 'semiquaver'],
    short: 'A quarter of a beat. Count "1 e and a". Two flags or two beams.',
    body: 'Four per beat. Common in funk strumming and fast licks.',
    see: ['eighth-note', 'beam'],
  },
  {
    id: 'note-values', term: 'Note values', cat: 'rhythm', also: ['note value', 'note lengths'],
    short: 'How long notes last: whole 4, half 2, quarter 1, eighth ½, sixteenth ¼ beats.',
    body: 'Each value is half the one before. Dots and triplets fill in the in-between lengths.',
    see: ['dotted-note', 'triplet'],
  },
  {
    id: 'rest', term: 'Rest', cat: 'rhythm', also: ['rests'], link: false,
    short: 'A silence that lasts a set number of beats.',
    body: 'Rests have the same values as notes. In the rhythm game you don\'t tap on rests, but you still count through them.',
    see: ['note-values'],
  },
  {
    id: 'dotted-note', term: 'Dotted note', cat: 'rhythm', also: ['dotted', 'dotted quarter', 'dotted eighth', 'dotted notes'],
    short: 'A dot adds half the note\'s length again.',
    body: 'Dotted quarter = 1½ beats; dotted eighth = ¾ beat. A dotted eighth plus a sixteenth gives the "long-short" skip feel.',
    see: ['note-values'],
  },
  {
    id: 'triplet', term: 'Triplet', cat: 'rhythm', also: ['triplets', 'eighth-note triplet'],
    short: 'Three notes squeezed evenly into the space of two. Marked with a 3.',
    body: 'Eighth-note triplets put three notes in one beat: count "1-trip-let 2-trip-let". The shuffle feel of blues comes from triplets.',
    see: ['shuffle', 'eighth-note'],
  },
  {
    id: 'shuffle', term: 'Shuffle', cat: 'rhythm', also: ['swing', 'swung'],
    short: 'A bouncing long-short feel: each beat split like the first and last of a triplet.',
    body: 'Instead of even eighths, the first note is longer and the second shorter. Most slow blues and a lot of rock is played with a shuffle.',
    see: ['triplet'],
  },
  {
    id: 'downbeat', term: 'Downbeat', cat: 'rhythm', also: ['downbeats', 'on the beat'],
    short: 'A note on the beat itself, especially beat 1 of the bar.',
    body: 'The click you hear is the downbeat. The metronome flashes green on beat 1.',
    see: ['offbeat', 'beat'],
  },
  {
    id: 'offbeat', term: 'Offbeat', cat: 'rhythm', also: ['offbeats', 'upbeat'],
    short: 'Between the beats: the "and" in "1 and 2 and".',
    body: 'Offbeat notes make rhythms push and groove. If you rush offbeats, count the "and" out loud.',
    see: ['syncopation', 'eighth-note'],
  },
  {
    id: 'syncopation', term: 'Syncopation', cat: 'rhythm', also: ['syncopated'],
    short: 'Accenting the offbeats instead of the main beats.',
    body: 'It makes a rhythm feel like it is leaning forward. Keep tapping your foot on the beat while your hand plays the offbeats.',
    see: ['offbeat'],
  },
  {
    id: 'beam', term: 'Beam', cat: 'rhythm', also: ['beams', 'flag', 'flags'],
    short: 'The bar joining stems of short notes; a flag does the same for a single note.',
    body: 'One beam = eighth notes, two beams = sixteenth notes. Beams group notes by beat so you can read where each beat starts.',
    see: ['eighth-note', 'sixteenth-note'],
  },
  {
    id: 'count-in', term: 'Count-in', cat: 'rhythm', also: ['count in'],
    short: 'The clicks before the music starts, so you lock into the tempo.',
    body: 'The rhythm game gives you four clicks ("1, 2, 3, 4") then the bar starts.',
    see: ['metronome'],
  },
  {
    id: 'metronome', term: 'Metronome', cat: 'rhythm',
    short: 'A click that keeps perfect time.',
    body: 'Practising with one builds steady timing. The ▶ in the top bar runs one on every page; tap the BPM to change speed or tap a tempo.',
    see: ['tempo'],
  },

  // ---------- Guitar technique ----------
  {
    id: 'bend', term: 'Bend', cat: 'technique', also: ['bends', 'bending', 'full bend', 'half bend'],
    short: 'Pushing a string sideways to raise its pitch.',
    body: 'A half bend raises it one fret\'s worth, a full bend two. Always bend to a target: play the target note first, then bend up until it matches. Use two or three fingers to push.',
    see: ['release', 'vibrato', 'blue-note'],
  },
  {
    id: 'release', term: 'Release', cat: 'technique', also: ['bend and release'],
    short: 'Letting a bent string come back down to its normal pitch while it rings.',
    body: 'Bend up, then lower it slowly. It is a classic crying blues sound.',
    see: ['bend'],
  },
  {
    id: 'vibrato', term: 'Vibrato', cat: 'technique',
    short: 'Wobbling a held note\'s pitch slightly to make it sing.',
    body: 'Small repeated bends, driven from the wrist, not the fingers. Good vibrato is even and in time. It is often what makes a player sound like themselves.',
    see: ['bend'],
  },
  {
    id: 'hammer-on', term: 'Hammer-on', cat: 'technique', also: ['hammer-ons', 'hammer on'],
    short: 'Sounding a note by slamming a finger onto the fret, without picking.',
    body: 'Pick a note, then hammer a higher fret on the same string. Smooth and fast. Written "h" in tab.',
    see: ['pull-off', 'legato'],
  },
  {
    id: 'pull-off', term: 'Pull-off', cat: 'technique', also: ['pull-offs', 'pull off'],
    short: 'Plucking the string with your fretting finger as you lift it, to sound a lower note.',
    body: 'Flick the finger slightly downward as it leaves the string. The reverse of a hammer-on. Written "p" in tab.',
    see: ['hammer-on', 'legato'],
  },
  {
    id: 'slide', term: 'Slide', cat: 'technique', also: ['slides', 'sliding'],
    short: 'Moving to another fret while keeping pressure so the note glides.',
    body: 'Written "/" (up) or "\\" (down) in tab. Great for moving between boxes.',
    see: ['legato'],
  },
  {
    id: 'legato', term: 'Legato', cat: 'technique',
    short: 'Smooth, connected notes, usually with few picked notes.',
    body: 'Hammer-ons, pull-offs and slides are legato techniques.',
    see: ['hammer-on', 'pull-off', 'slide'],
  },
  {
    id: 'lick', term: 'Lick', cat: 'technique', also: ['licks'],
    short: 'A short melodic phrase you can drop into a solo.',
    body: 'Learn licks like vocabulary: get one clean, then use it over a jam, then change it. Most solos are licks joined together with intent.',
    see: ['phrasing', 'call-and-response'],
  },
  {
    id: 'phrasing', term: 'Phrasing', cat: 'technique', also: ['phrase', 'phrases'],
    short: 'How you shape and space your notes: where you start, stop and breathe.',
    body: 'Leaving space matters as much as playing notes. Think in sentences: a short phrase, a pause, an answer.',
    see: ['call-and-response', 'lick'],
  },
  {
    id: 'call-and-response', term: 'Call and response', cat: 'technique',
    short: 'A phrase followed by an answering phrase.',
    body: 'Straight from blues singing: play a "question" lick, leave space, then an "answer" that ends on the root.',
    see: ['phrasing'],
  },
  {
    id: 'double-stop', term: 'Double stop', cat: 'technique', also: ['double stops', 'double-stops'],
    short: 'Two notes played together, usually on neighbouring strings.',
    body: 'A Chuck Berry staple. In the pentatonic box, grab two notes on the G and B or B and E strings with one finger.',
  },

  // ---------- The guitar ----------
  {
    id: 'fret', term: 'Fret', cat: 'guitar', also: ['frets'], link: false,
    short: 'The metal strips on the neck; each fret raises the note by one semitone.',
    body: '"Fret 5" means press just behind the 5th metal strip. Fret 12 is the octave of the open string.',
    see: ['semitone', 'open-string'],
  },
  {
    id: 'open-string', term: 'Open string', cat: 'guitar', also: ['open strings'],
    short: 'A string played without fretting: fret 0.',
    body: 'Standard tuning, low to high: E A D G B E. Mnemonic: Eddie Ate Dynamite, Good Bye Eddie.',
    see: ['standard-tuning', 'nut'],
  },
  {
    id: 'standard-tuning', term: 'Standard tuning', cat: 'guitar',
    short: 'E A D G B E, low (thickest) to high.',
    body: 'Neighbouring strings are a 4th apart (5 frets), except G to B, which is a major 3rd (4 frets). That one odd pair is why shapes shift by a fret when they cross the B string.',
    see: ['open-string'],
  },
  {
    id: 'nut', term: 'Nut', cat: 'guitar',
    short: 'The slotted bar at the top of the neck where the strings start.',
    body: 'On the fretboard diagrams it is the thick line before fret 1.',
  },
  {
    id: 'inlay', term: 'Fret markers', cat: 'guitar', also: ['inlays', 'inlay', 'fret marker'],
    short: 'The dots on frets 3, 5, 7, 9, 12 (double), 15, 17.',
    body: 'Use them as landmarks: A minor pentatonic box 1 starts at the 5th-fret dot.',
  },
  {
    id: 'tab', term: 'Tab', cat: 'guitar', also: ['tablature'],
    short: 'Guitar notation: six lines for the strings, numbers for the frets.',
    body: 'The top line is the high E string. Tab shows where to play but not rhythm, which is why the rhythm reading practice matters.',
  },
];

export const GLOSSARY_BY_ID = Object.fromEntries(GLOSSARY.map((g) => [g.id, g]));
