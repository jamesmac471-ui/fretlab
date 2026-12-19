// "Why?" cards. Each card is a title plus a few short sections: [heading, text].
// Degree cards are keyed deg-<label> (deg-b3, deg-5 …) so any screen can link to them.
// Neck shapes assume the root is on the low E or A string (on the B string, shapes shift up a fret).

const degree = (title, feel, song, find, use) => ({
  title,
  sections: [
    ['How it feels', feel],
    ['Sounds like', song],
    ['Find it from the root', find],
    ['How to use it', use],
  ],
});

export const EXPLAIN = {
  'deg-1': degree('Root (1)',
    'Home. Calm, finished, nothing left to say. Every other note is heard in relation to this one.',
    'The end of almost any song.',
    'It\'s the note the key is named after. In the A box: low E fret 5, D string fret 7, high e fret 5. Two strings over and 2 frets up is the octave.',
    'End phrases here when you want a full stop. Over the I chord it\'s the most resolved note there is.'),

  'deg-b2': degree('♭2 (half step above the root)',
    'Harsh and tense. It rubs right against the root.',
    'The "Jaws" theme: two notes a half step apart.',
    '1 fret above the root.',
    'Don\'t hold it. Use it as a quick chromatic step into the root. (This is why D clashes over C♯m7.)'),

  'deg-2': degree('2 (also called the 9th)',
    'Open, floaty, smooth. Adds colour without tension.',
    'The first move in "Happy Birthday" (hap-py → BIRTH).',
    '2 frets above the root on the same string.',
    'Great passing note. Held over a 7 chord it becomes the sweet 9th (B over A7).'),

  'deg-b3': degree('♭3 (minor 3rd)',
    'Dark and sad over a minor chord. Over a major or 7 chord it\'s gritty and bluesy, the sound of the blues.',
    'The first two notes of the "Smoke on the Water" riff.',
    '3 frets above the root, or one string over and 2 frets down. In A: C, at A string fret 3, G string fret 5 or B string fret 1.',
    'Over minor chords, land on it. Over major/7 chords, bend it a little toward the 3rd (the "curl"), or hammer ♭3→3.'),

  'deg-3': degree('3 (major 3rd)',
    'Bright and happy. It\'s the single note that makes a chord major.',
    'The first two notes of "When the Saints Go Marching In".',
    '4 frets above the root, or one string over and 1 fret down. In A: C♯, at A string fret 4 or G string fret 6.',
    'Land on it when the chord changes and your solo will sound like it\'s following the band. It isn\'t in minor pentatonic, which is why it stands out.'),

  'deg-4': degree('4 (perfect 4th)',
    'Hanging, suspended. It wants to fall to the 3rd or climb to the 5th.',
    '"Here Comes the Bride" (here → COMES).',
    'One string over, same fret. In A: D, at A string fret 5.',
    'Pass through it. In a blues it\'s also the root of the IV chord, so it sounds great held over the IV.'),

  'deg-b5': degree('♭5 (the blue note)',
    'Tense, crying, unstable. Halfway between the 4 and the 5.',
    'The first two notes of "The Simpsons" theme.',
    'One string over, 1 fret up. In A: E♭, at A string fret 6 or G string fret 8.',
    'Slide or bend through it on the way to the 5th or the 4th. Parking on it sounds like a mistake; passing through sounds like the blues.'),

  'deg-5': degree('5 (perfect 5th)',
    'Strong, open, stable. Neutral: neither happy nor sad.',
    'The opening leap of the "Star Wars" main theme.',
    'One string over (toward the floor), 2 frets up: the power chord shape. Or the same fret on the next string up toward the ceiling. In A: E, at A string fret 7.',
    'A safe landing note over almost any chord built on the root. Less final than the root, so it sounds like a comma, not a full stop.'),

  'deg-b6': degree('♭6 (minor 6th)',
    'Dark, dramatic, a bit sad: the moody note of natural minor.',
    'Think of the haunting minor-key ballad sound.',
    'One string over, 3 frets up. In A: F, at A string fret 8.',
    'Lovely over minor chords in a minor key. Over a major I chord it clashes, so pass through it.'),

  'deg-6': degree('6 (major 6th)',
    'Sweet, warm, a bit country. The B.B. King sound.',
    'The NBC chime (first two notes).',
    '3 frets BELOW the root on the same string. That\'s the relative minor\'s root! In A: F♯, at low E fret 2 or B string fret 7.',
    'Add it to minor pentatonic over a blues I chord for instant sweetness. It\'s a core note of major pentatonic.'),

  'deg-b7': degree('♭7 (minor 7th)',
    'Bluesy and unresolved. It\'s what turns a major chord into a 7 chord.',
    'The first leap of the original "Star Trek" theme.',
    'Two strings over, same fret, or 2 frets below the root. In A: G, at D string fret 5.',
    'Over 7 chords it\'s a chord tone, so it\'s safe to hold. Sliding ♭7 → root is a classic blues ending.'),

  'deg-7': degree('7 (major 7th)',
    'Pulls hard up to the root, just a half step away. Dreamy over major 7 chords.',
    'Think of the tension right before a melody resolves home.',
    '1 fret below the root. In A: G♯, at low E fret 4.',
    'Over blues 7 chords it clashes with the ♭7, so only pass through it. Over the V chord in A (E7), G♯ is the 3rd and sounds great.'),

  'chord-tones': {
    title: 'Why land on the root and 3rd?',
    sections: [
      ['The idea', 'Every chord is built from a root, 3rd and 5th (and a 7th for 7 chords). When the chord changes, the notes that "belong" change too.'],
      ['Root', 'The chord\'s home. Landing on it sounds finished.'],
      ['3rd', 'The chord\'s colour: the one note that tells your ear major or minor. Landing on it makes your solo sound like it\'s following the changes instead of ignoring them.'],
      ['Why this matters in a blues', 'A minor pentatonic contains the roots of all three chords (A, D, E), so roots are easy. But the 3rds (C♯, F♯, G♯) are NOT in the box. Hitting them on the change is what makes a solo sound intentional.'],
      ['How to practise', 'When the chord changes, aim the last note of your phrase at the new chord\'s root. Once that\'s easy, aim for the 3rd. Tap any dot on the board to hear it over the band.'],
    ],
  },

  'circle': {
    title: 'The circle of fifths',
    sections: [
      ['What it is', 'All 12 keys in a ring. Each step clockwise goes up a 5th (C → G → D …) and adds one sharp. Each step counterclockwise goes up a 4th and adds one flat.'],
      ['Why neighbours matter', 'Keys next to each other share 6 of their 7 notes. So the chords of a key cluster together: the I sits in the middle, the IV one step counterclockwise and the V one step clockwise.'],
      ['The inner ring', 'Each major\'s relative minor: same notes, different home. Am sits inside C, which is why A minor pentatonic = C major pentatonic.'],
      ['How to use it', 'Find the song\'s key, then look one step left and right: that\'s the IV and V, the three chords of the blues and of most rock and country songs.'],
    ],
  },

  'twelve-bar': {
    title: 'The 12-bar blues',
    sections: [
      ['The form', 'I I I I | IV IV I I | V IV I V. In A: A7 ×4, D7 ×2, A7 ×2, E7, D7, A7, E7.'],
      ['Why it works', 'The I is home. The IV (bar 5) is a trip away. The V (bar 9) is the strongest pull back home, and the V in bar 12 (the turnaround) sends you round again.'],
      ['How to use it', 'Count bars in your head. Bar 5 is the big moment: land on the IV\'s root or 3rd right as it arrives and it sounds great.'],
    ],
  },

  'steps': {
    title: 'Steps: how scales are built',
    sections: [
      ['Half and whole steps', 'A half step (1) is one fret. A whole step (2) is two frets. A 3 is a step and a half: three frets.'],
      ['Major and minor', 'Major: 2-2-1-2-2-2-1. Natural minor: 2-1-2-2-1-2-2. That\'s the same pattern started from the major scale\'s 6th note, which is why every major key has a relative minor.'],
      ['Pentatonics', 'Minor pentatonic is 3-2-2-3-2 and major pentatonic is 2-2-3-2-3: again the same pattern, rotated. They drop the half steps, which is where the tension lives, so nothing clashes.'],
      ['Why it matters', 'If you know the pattern, you can build any scale from any fret just by counting. Try it on one string.'],
    ],
  },

  'hearing-degrees': {
    title: 'How to hear degrees',
    sections: [
      ['The trick', 'Don\'t hear notes on their own; hear them against home. Keep the root in your head (hum it), then ask how far away and how tense the new note feels.'],
      ['Feelings to listen for', 'Root: home. 5: strong and open. 3: bright. ♭3: sad or bluesy. 4: hanging. ♭7: bluesy, unfinished. 6: sweet. 2: floaty. 7: pulling hard up to home.'],
      ['Sing it home', 'Hum from the note back down to the root. If it falls naturally by a step or two, it\'s close (2, ♭3, 3). If it wants to jump, it\'s further away.'],
      ['Start small', 'Begin with just 1, 3 and 5 (the chord tones). Add the rest once those are automatic.'],
    ],
  },
};
