// Theory question bank. To add a question, append an object:
//   id:      unique, never change it once used (progress is stored under it)
//   q:       the question
//   choices: the FIRST choice is the correct one (the app shuffles them)
//   why:     explanation shown after answering

export const THEORY = [
  {
    id: 'minor-pent-formula',
    q: 'What is the formula of the minor pentatonic scale?',
    choices: ['1 ♭3 4 5 ♭7', '1 2 3 5 6', '1 ♭3 5 ♭7', '1 2 ♭3 4 5'],
    why: 'Minor pentatonic is 1 ♭3 4 5 ♭7. In A that is A C D E G. The ♭3 (C) is what makes it sound minor.',
  },
  {
    id: 'major-pent-formula',
    q: 'What is the formula of the major pentatonic scale?',
    choices: ['1 2 3 5 6', '1 ♭3 4 5 ♭7', '1 2 3 4 5', '1 3 5 6 ♭7'],
    why: 'Major pentatonic is 1 2 3 5 6: the major scale with the 4 and 7 removed. In C that is C D E G A.',
  },
  {
    id: 'minor-pent-gaps',
    q: 'Counting semitones between neighbouring notes, what is the minor pentatonic pattern?',
    choices: ['3-2-2-3-2', '2-2-3-2-3', '2-1-2-2-1', '3-3-2-2-2'],
    why: 'A→C is 3, C→D 2, D→E 2, E→G 3, G→A 2. Pentatonic scales have no 1-semitone gaps, which is why they rarely clash.',
  },
  {
    id: 'pent-gaps-rotated',
    q: 'Major pentatonic gaps are 2-2-3-2-3, minor are 3-2-2-3-2. What does that tell you?',
    choices: [
      "They're the same pattern, just starting from a different note",
      'They have no notes in common',
      'Major pentatonic has more notes',
      'Minor pentatonic is the major scale backwards',
    ],
    why: 'Rotate 2-2-3-2-3 to start on its last gap and you get 3-2-2-3-2. Same shape, different home note. That is the relative major/minor idea.',
  },
  {
    id: 'relative-a-c',
    q: 'A minor pentatonic shares all its notes with which major pentatonic?',
    choices: ['C major pentatonic', 'A major pentatonic', 'E major pentatonic', 'G major pentatonic'],
    why: 'A minor pent = A C D E G. C major pent = C D E G A. Same five notes; which one sounds like "home" depends on the chords underneath.',
  },
  {
    id: 'slide-down-3',
    q: 'You slide your A minor pentatonic box 1 down 3 frets (to fret 2). Over an A chord, what are you now playing?',
    choices: ['A major pentatonic', 'F♯ major pentatonic', 'A blues scale', 'D minor pentatonic'],
    why: 'At fret 2 the shape is F♯ minor pentatonic, and F♯ minor is the relative minor of A major, so it has the same notes as A major pentatonic. Same shape, 3 frets lower = major sound.',
  },
  {
    id: 'blue-note-a',
    q: 'What is the blue note (♭5) in A?',
    choices: ['E♭', 'F♯', 'F', 'D'],
    why: 'The 5th of A is E, so the ♭5 is E♭. F♯ is the 6th, a sweet note, not the blue one.',
  },
  {
    id: 'pent-vs-natural-minor',
    q: 'Natural minor is 1 2 ♭3 4 5 ♭6 ♭7. Which two notes does minor pentatonic drop?',
    choices: ['The 2 and the ♭6', 'The ♭3 and the ♭7', 'The 4 and the 5', 'The 1 and the 5'],
    why: 'Dropping the 2 and ♭6 removes the two half-step gaps (2→♭3 and 5→♭6). What is left is five notes that are hard to get wrong.',
  },
  {
    id: 'degrees-vs-major',
    q: 'When we call C the "♭3" of A, what is it being compared to?',
    choices: ['The A major scale', 'The A minor scale', 'The C major scale', 'The open strings'],
    why: 'Degrees are always measured against the major scale of the root. A major has C♯ as its 3rd, so C is the ♭3.',
  },
  {
    id: 'a7-between-a-and-c-sweet',
    q: 'Over an A7 chord, which note between A and C sounds sweet when you hold it?',
    choices: ['B (the 9th)', 'A♯ (the ♭2)', 'C (the ♭3)', 'None of them'],
    why: 'B is the 9th of A7, a smooth, jazzy colour. A♯ is a ♭2 (pass through it only), and C is the bluesy ♭3 that wants to bend or slide up to C♯.',
  },
  {
    id: 'a7-sharp-a',
    q: 'Over A7, how should you treat A♯ (B♭)?',
    choices: ['Pass through it quickly, never hold it', 'Hold it as a landing note', 'It is the root, so land on it', 'Avoid the whole fret area'],
    why: 'A♯ is a half step above the root (♭2), so it rubs hard against the chord. Use it as a chromatic passing note on the way to A or B.',
  },
  {
    id: 'key-chord-qualities',
    q: 'In any major key, what are the qualities of the I ii iii IV V vi vii° chords?',
    choices: [
      'major, minor, minor, major, major, minor, diminished',
      'major, major, minor, minor, major, minor, major',
      'all major',
      'minor, major, major, minor, minor, major, diminished',
    ],
    why: 'Stacking thirds from each note of the major scale gives that pattern every time. In C: C Dm Em F G Am B°.',
  },
  {
    id: 'vi-of-c',
    q: 'What is the vi chord in C major?',
    choices: ['A minor', 'A major', 'F major', 'E minor'],
    why: 'The 6th note of C major is A. Stacking thirds from A using only C-major notes gives A C E, a minor triad.',
  },
  {
    id: 'stacking-thirds',
    q: 'How do you build a triad from a scale?',
    choices: [
      'Take a note, skip one, take one, skip one, take one',
      'Take three notes in a row',
      'Take the root, 4th and 5th',
      'Take every note on one string',
    ],
    why: 'Skipping one scale note each time stacks thirds: 1-3-5. Add another skip and you get the 7th: 1-3-5-7.',
  },
  {
    id: 'landing-root',
    q: 'Which landing note sounds most resolved, like the end of a sentence?',
    choices: ['The root', 'The 3rd', 'The 5th', 'The 7th'],
    why: 'The root sounds finished. The 3rd says major or minor, the 5th is neutral, and the 7th adds colour and wants to move.',
  },
  {
    id: 'landing-third',
    q: 'Which chord tone tells your ear if a chord is major or minor?',
    choices: ['The 3rd', 'The root', 'The 5th', 'The 7th'],
    why: 'Major and minor chords share the root and 5th; only the 3rd changes (major 3rd = 4 semitones, minor 3rd = 3). Landing on it makes your solo follow the chords.',
  },
  {
    id: 'landing-seventh',
    q: 'Landing on the 7th of the chord tends to sound…',
    choices: ['Colourful and a bit unresolved', 'Completely finished', 'Wrong', 'Exactly like the root'],
    why: 'The 7th adds colour (bluesy ♭7, dreamy major 7) but pulls toward a resolution. Good mid-phrase, less final than the root.',
  },
  {
    id: 'd-over-csm7',
    q: 'In "Footsteps in the Dark", why does D clash over the C♯m7 chord?',
    choices: ['It is a ♭2, one half step above the root C♯', 'It is the 5th', 'D is not in any key', 'It is the 3rd of the chord'],
    why: 'D sits a half step above C♯. A half step against the root is the harshest rub there is, so leave D out while C♯m7 is playing.',
  },
  {
    id: 'chord-not-key',
    q: 'Is a note "good" or "bad" because of the key, or the chord?',
    choices: ['The chord playing right now', 'Only the key', 'Only the scale', 'Neither, all notes are equal'],
    why: 'The same note can be sweet over one chord and clash over the next. The key narrows your choices; the current chord decides what sounds good.',
  },
  {
    id: 'genre-major-minor',
    q: 'Country and bluegrass leads lean mostly on…',
    choices: ['Major pentatonic', 'Minor pentatonic', 'The blues scale only', 'The chromatic scale'],
    why: 'Major pentatonic (with its 2, 3 and 6) gives the bright, twangy sound. Blues and rock lean on minor pentatonic.',
  },
  {
    id: 'dorian',
    q: 'Dorian sounds like minor pentatonic plus which two notes?',
    choices: ['The 2 and the 6', 'The ♭2 and the ♭6', 'The 3 and the 7', 'The ♭5 and the 7'],
    why: 'Dorian is 1 2 ♭3 4 5 6 ♭7. Add the 2 and the natural 6 to minor pentatonic and you have it: think Santana, soul jams.',
  },
  {
    id: 'twelve-bar-chords',
    q: 'A 12-bar blues uses which three chords?',
    choices: ['I7, IV7 and V7', 'I, ii and V', 'i, iv and v', 'I, vi and IV'],
    why: 'All three are dominant 7 chords built on degrees 1, 4 and 5. In A: A7, D7, E7.',
  },
  {
    id: 'twelve-bar-in-a',
    q: 'In a 12-bar blues in A, what are the I7, IV7 and V7 chords?',
    choices: ['A7, D7, E7', 'A7, C7, D7', 'A7, E7, F♯7', 'Am, Dm, Em'],
    why: 'Count up the A major scale: 1 = A, 4 = D, 5 = E. A minor pentatonic works over all three; it is the classic blues sound.',
  },
  {
    id: 'no-half-steps',
    q: 'Why does minor pentatonic rarely sound "wrong" over a blues?',
    choices: ['It has no half steps between its notes', 'It has the most notes', 'It is the same as the major scale', 'It only uses open strings'],
    why: 'Without half steps, no two scale notes rub against each other, and its ♭3 and ♭7 fit the bluesy sound of dominant 7 chords.',
  },
  {
    id: 'half-step-down-bends',
    q: 'SRV and Guns N\' Roses tune down a half step. What does that do for bends?',
    choices: ['Lower string tension makes bends easier', 'Bends become impossible', 'It only changes the tone, not the feel', 'It makes strings tighter'],
    why: 'Tuning down a half step lowers the string tension, so you can bend further with less effort (and use heavier strings for a fatter tone).',
  },
  {
    id: 'half-step-down-sound',
    q: 'Tuned down a half step, you play an E shape. What chord comes out?',
    choices: ['E♭', 'E', 'F', 'D'],
    why: 'Every note sounds a half step lower than its shape. That is why "Pride and Joy" is played with E shapes but sounds in E♭.',
  },
];
