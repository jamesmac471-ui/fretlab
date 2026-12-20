// Circle of fifths wheel (majors outside, relative minors inside).
// Optionally highlights a key's six chords: I, IV and V on the outer ring, and their
// relative minors vi, ii and iii right underneath on the inner ring. Plus a "now playing" chord.

import { svg } from './ui.js';
import { CIRCLE_MAJORS, CIRCLE_MINORS, pc, pretty } from './music.js';

const R_OUTER = 150;
const R_MID = 100;     // between majors and minors
const R_INNER = 55;

const polar = (r, deg) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [r * Math.cos(a), r * Math.sin(a)];
};

// Ring segment from r1 to r2 centred on the angle `deg`, 30° wide.
function wedgePath(r1, r2, deg) {
  const [a, b] = [deg - 15, deg + 15];
  const [x1, y1] = polar(r2, a), [x2, y2] = polar(r2, b);
  const [x3, y3] = polar(r1, b), [x4, y4] = polar(r1, a);
  return `M${x1} ${y1} A${r2} ${r2} 0 0 1 ${x2} ${y2} L${x3} ${y3} A${r1} ${r1} 0 0 0 ${x4} ${y4} Z`;
}

/**
 * key: a major key name to highlight (its six chords), or null.
 * Returns { el, setCurrent(pitchClass | null) } to light up the chord being played.
 */
export function circleOfFifths({ key = null } = {}) {
  const el = svg('svg', { viewBox: '-160 -160 320 320', class: 'circle', role: 'img', 'aria-label': 'Circle of fifths' });
  const keyIndex = key ? CIRCLE_MAJORS.findIndex((k) => pc(k) === pc(key)) : -1;
  // Numbers by wedge position: [outer ring (major), inner ring (relative minor)].
  const roles = keyIndex < 0 ? {} : {
    [(keyIndex + 11) % 12]: ['IV', 'ii'],
    [keyIndex]: ['I', 'vi'],
    [(keyIndex + 1) % 12]: ['V', 'iii'],
  };
  const wedges = [];

  CIRCLE_MAJORS.forEach((major, i) => {
    const deg = i * 30;
    const [outerRole, innerRole] = roles[i] ?? [];
    const wedge = svg('path', { class: `wedge${outerRole ? ' in-key' : ''}${outerRole === 'I' ? ' home' : ''}`, d: wedgePath(R_MID, R_OUTER, deg) });
    wedges.push(wedge);
    const [mx, my] = polar(120, deg);
    const [nx, ny] = polar(innerRole ? 83 : 78, deg);
    el.append(
      wedge,
      svg('path', { class: `wedge inner${innerRole ? ' in-key' : ''}`, d: wedgePath(R_INNER, R_MID, deg) }),
      svg('text', { class: 'major', x: mx, y: my }, pretty(major)),
      svg('text', { class: 'minor', x: nx, y: ny }, `${pretty(CIRCLE_MINORS[i])}m`));
    if (outerRole) {
      const [rx, ry] = polar(141, deg);
      const [ix, iy] = polar(66, deg);
      el.append(
        svg('text', { class: 'roman', x: rx, y: ry }, outerRole),
        svg('text', { class: 'roman', x: ix, y: iy }, innerRole));
    }
  });

  return {
    el,
    setCurrent(pitchClass) {
      wedges.forEach((w, i) => w.classList.toggle('now', pitchClass != null && pc(CIRCLE_MAJORS[i]) === pitchClass));
    },
  };
}
