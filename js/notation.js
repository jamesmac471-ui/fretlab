// Rhythm notation: generate one bar of 4/4 from a pattern pool, and draw it as SVG,
// either on a one-line rhythm staff or as tab with rhythm stems underneath.

import { svg } from './ui.js';

// ---------- Patterns ----------
// A pattern fills 1, 2 or 4 beats. Each event: [duration in beats, isRest, isTriplet].

const pattern = (beats, ...events) => ({
  beats,
  events: events.map(([dur, rest = false, triplet = false]) => ({ dur, rest, triplet })),
});
const T = 1 / 3;

const POOL = {
  1: [
    pattern(1, [1]),                          // quarter
    pattern(1, [1, true]),                    // quarter rest
    pattern(2, [2]),                          // half
    pattern(2, [2, true]),                    // half rest
    pattern(4, [4]),                          // whole
  ],
  2: [
    pattern(1, [0.5], [0.5]),                 // eighth pair
    pattern(1, [0.5], [0.5, true]),           // eighth + eighth rest
    pattern(1, [0.5, true], [0.5]),           // offbeat eighth
  ],
  3: [
    pattern(1, [0.25], [0.25], [0.25], [0.25]),  // four sixteenths
    pattern(1, [0.5], [0.25], [0.25]),           // eighth + two sixteenths
    pattern(1, [0.25], [0.25], [0.5]),           // two sixteenths + eighth
    pattern(2, [1.5], [0.5]),                    // dotted quarter + eighth
  ],
  4: [
    pattern(1, [0.75], [0.25]),                  // dotted eighth + sixteenth
    pattern(1, [0.25], [0.5], [0.25]),           // sixteenth-eighth-sixteenth
    pattern(1, [T, false, true], [T, false, true], [T, false, true]),  // eighth-note triplet
  ],
};

export const LEVEL_NAMES = {
  1: 'Whole, half, quarter notes and rests',
  2: '+ eighths and offbeats',
  3: '+ sixteenths and dotted quarters',
  4: '+ dotted eighths, syncopation, triplets',
};

function weightedPick(items) {
  let roll = Math.random() * items.reduce((s, i) => s + i.weight, 0);
  for (const item of items) {
    roll -= item.weight;
    if (roll <= 0) return item.pattern;
  }
  return items[items.length - 1].pattern;
}

/**
 * Build one bar beat by beat. Patterns from the current level are favoured,
 * long notes are rarer at higher levels. Returns { events: [{ start, dur, rest, triplet, index, group }] }.
 */
export function generateBar(level) {
  for (;;) {
    const events = [];
    let beat = 0;
    let group = 0;
    while (beat < 4) {
      const options = [];
      for (let l = 1; l <= level; l++) {
        for (const p of POOL[l]) {
          const fits = p.beats <= 4 - beat && (p.beats === 1 || beat % p.beats === 0);
          if (!fits) continue;
          let weight = l === level ? 3 : 1;
          if (level > 1 && p.beats > 1 && l === 1) weight = 0.3;
          options.push({ pattern: p, weight });
        }
      }
      const p = weightedPick(options);
      let t = beat;
      for (const e of p.events) {
        events.push({ ...e, start: t, group, index: events.length });
        t += e.dur;
      }
      beat += p.beats;
      group++;
    }
    const notes = events.filter((e) => !e.rest).length;
    if (notes >= (level === 1 ? 2 : 3)) return { events };
  }
}

/** Onset times (in beats) of the notes that should be tapped. */
export const onsets = (bar) => bar.events.filter((e) => !e.rest).map((e) => e.start);

// ---------- Drawing ----------
// Two styles of the same bar:
//   staff  one-line rhythm staff: note heads with stems up, beams on top.
//   tab    like Guitar Pro / Ultimate Guitar tab: an x on the string, stems hanging down,
//          beams at the bottom; half notes get a short stem and whole notes none.

const WIDTH = 360;
const LEFT = 48;
const BAR_WIDTH = 286;
const TAP_LENGTH = 12;

// Vertical positions for each style. tapY is where tap marks go (under everything else).
// top is the highest point anything reaches; the drawing is cropped from there to the bottom of the tap marks.
const LAYOUTS = {
  staff: { top: 12, line: 64, stemX: 5.8, beamY: 32.5, beamStep: 7.5, tupletY: 24, tickY: 86, tapY: 96 },
  tab: { top: 18, line: 40, stemX: 0, stemTop: 49, beamY: 77.5, beamStep: -7.5, tupletY: 92, tickY: 22, tapY: 98 },
};

/** x position of a time in beats (0-4). */
export const xAt = (beat) => LEFT + (beat / 4) * BAR_WIDTH + 8;

const isDotted = (dur) => [1.5, 0.75, 3].includes(dur);

function drawRest(g, x, dur, y) {
  if (dur >= 4) {
    g.append(svg('rect', { class: 'rest-fill', x: x - 6, y, width: 12, height: 6 }));
  } else if (dur >= 2) {
    g.append(svg('rect', { class: 'rest-fill', x: x - 6, y: y - 6, width: 12, height: 6 }));
  } else if (dur >= 1) {
    g.append(svg('path', { class: 'rest-line', d: `M${x - 1} ${y - 16} l5 7 l-6 7 l6 7 q-8 -3 -5 6` }));
  } else {
    // Eighth rest: one flag; sixteenth rest: two.
    const flags = dur <= 0.25 ? 2 : 1;
    g.append(svg('path', { class: 'rest-line', d: `M${x + 4} ${y - 9} L${x - 1} ${y + 9}` }));
    for (let i = 0; i < flags; i++) {
      const fy = y - 9 + i * 7;
      g.append(svg('circle', { class: 'rest-fill', cx: x - 3 + i * -1.5, cy: fy - 1, r: 2.6 }));
      g.append(svg('path', { class: 'rest-line', d: `M${x - 3 - i * 1.5} ${fy} Q${x} ${fy + 1} ${x + 4 - i * 1.5} ${fy - 2}` }));
    }
  }
}

const flagCount = (dur) => (dur <= 0.25 ? 2 : 1);

function drawStaffNote(g, x, ev, flagged, L) {
  const open = ev.dur >= 2;
  g.append(svg('ellipse', {
    class: open ? 'head open' : 'head',
    cx: x, cy: L.line, rx: 6.5, ry: 4.6, transform: `rotate(-20 ${x} ${L.line})`,
  }));
  const top = L.beamY - 2.5;
  if (ev.dur < 4) g.append(svg('line', { class: 'stem', x1: x + L.stemX, y1: L.line - 2, x2: x + L.stemX, y2: top }));
  if (isDotted(ev.dur)) g.append(svg('circle', { class: 'aug', cx: x + 12, cy: L.line - 3, r: 1.9 }));
  if (flagged && ev.dur < 1) {
    for (let i = 0; i < flagCount(ev.dur); i++) {
      g.append(svg('path', { class: 'flag', d: `M${x + L.stemX} ${top + i * 7} q2 6 8 9 q3 3 0 9` }));
    }
  }
}

function drawTabNote(g, x, ev, flagged, L) {
  // A gap in the string line behind the x, like a fret number in real tab.
  g.append(svg('rect', { class: 'tab-gap', x: x - 6, y: L.line - 7, width: 12, height: 14 }));
  g.append(svg('text', { class: 'tab-x', x, y: L.line }, 'x'));
  const bottom = L.beamY + 2.5;
  const stemEnd = ev.dur >= 2 ? L.stemTop + 14 : bottom;     // half note: short stem
  if (ev.dur < 4) g.append(svg('line', { class: 'stem', x1: x, y1: L.stemTop, x2: x, y2: stemEnd }));
  if (isDotted(ev.dur)) g.append(svg('circle', { class: 'aug', cx: x + 6, cy: stemEnd - 3, r: 1.9 }));
  if (flagged && ev.dur < 1) {
    for (let i = 0; i < flagCount(ev.dur); i++) {
      g.append(svg('path', { class: 'flag', d: `M${x} ${bottom - i * 7} q2 -6 8 -9 q3 -3 0 -9` }));
    }
  }
}

// Beam all short notes in one beat group: a primary beam, plus 16th beams or stubs.
function drawBeams(root, notes, L) {
  const sx = (n) => xAt(n.start) + L.stemX;
  root.append(svg('line', { class: 'beam', x1: sx(notes[0]) - 0.7, y1: L.beamY, x2: sx(notes.at(-1)) + 0.7, y2: L.beamY }));
  const y = L.beamY + L.beamStep;
  notes.forEach((n, i) => {
    if (n.dur > 0.25 + 1e-6) return;
    const next = notes[i + 1], prev = notes[i - 1];
    if (next && next.dur <= 0.25 + 1e-6) {
      root.append(svg('line', { class: 'beam', x1: sx(n) - 0.7, y1: y, x2: sx(next) + 0.7, y2: y }));
    } else if (!(prev && prev.dur <= 0.25 + 1e-6)) {
      // Lone sixteenth: a stub pointing toward its neighbour.
      const [x1, x2] = i === 0 ? [sx(n), sx(n) + 9] : [sx(n) - 9, sx(n)];
      root.append(svg('line', { class: 'beam', x1, y1: y, x2, y2: y }));
    }
  });
  if (notes[0].triplet) {
    const mid = (sx(notes[0]) + sx(notes.at(-1))) / 2;
    root.append(svg('text', { class: 'tuplet', x: mid, y: L.tupletY }, '3'));
  }
}

/** Returns { el, noteEls } where noteEls[event.index] is that event's <g>. style: 'staff' | 'tab'. */
export function renderBar(bar, style = 'staff') {
  const L = LAYOUTS[style];
  const y = L.line;
  const root = svg('svg', { class: `notation ${style}`, viewBox: `0 ${L.top} ${WIDTH} ${L.tapY + TAP_LENGTH + 2 - L.top}`, role: 'img', 'aria-label': 'One bar of rhythm', 'data-tap-y': L.tapY },
    svg('line', { class: 'staff', x1: 14, y1: y, x2: WIDTH - 10, y2: y }),
    svg('line', { class: 'barline', x1: 14, y1: y - 14, x2: 14, y2: y + 14 }),
    svg('line', { class: 'barline', x1: WIDTH - 10, y1: y - 14, x2: WIDTH - 10, y2: y + 14 }),
    svg('text', { class: 'timesig', x: 30, y: y - 3 }, '4'),
    svg('text', { class: 'timesig', x: 30, y: y + 15 }, '4'));

  // Faint beat ticks help you see where each beat falls.
  for (let b = 0; b < 4; b++) {
    root.append(svg('line', { class: 'beat-tick', x1: xAt(b), y1: L.tickY, x2: xAt(b), y2: L.tickY + 6 }));
  }

  const drawNote = style === 'tab' ? drawTabNote : drawStaffNote;
  const noteEls = [];
  for (const events of groupByBeatGroup(bar.events).values()) {
    const beamable = events.filter((e) => !e.rest && e.dur < 1);
    const beamed = beamable.length >= 2;
    for (const ev of events) {
      const g = svg('g', {});
      if (ev.rest) drawRest(g, xAt(ev.start), ev.dur, y);
      else drawNote(g, xAt(ev.start), ev, !beamed, L);
      root.append(g);
      noteEls[ev.index] = g;
    }
    if (beamed) drawBeams(root, beamable, L);
  }
  return { el: root, noteEls };
}

function groupByBeatGroup(events) {
  const map = new Map();
  for (const e of events) {
    if (!map.has(e.group)) map.set(e.group, []);
    map.get(e.group).push(e);
  }
  return map;
}

/** Draw tap marks under the bar. taps: [{ beat, hit }], or [{ beat, live: true }] for an unscored mark while tapping. */
export function drawTaps(svgEl, taps) {
  const y = Number(svgEl.dataset.tapY);
  for (const t of taps) {
    if (t.beat < -0.5 || t.beat > 4.5) continue;
    const x = xAt(t.beat);
    const cls = t.live ? 'tap-live' : t.hit ? 'tap-hit' : 'tap-extra';
    svgEl.append(svg('line', { class: cls, x1: x, y1: y, x2: x, y2: y + TAP_LENGTH }));
  }
}
