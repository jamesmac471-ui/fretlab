// Circle of fifths wheel (majors outside, relative minors inside).
// Optionally highlights a key with its IV and V neighbours, and a "now playing" chord.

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
 * key: a major key name to highlight (with IV and V), or null.
 * Returns { el, setCurrent(pitchClass | null) } to light up the chord being played.
 */
export function circleOfFifths({ key = null } = {}) {
  const el = svg('svg', { viewBox: '-160 -160 320 320', class: 'circle', role: 'img', 'aria-label': 'Circle of fifths' });
  const keyIndex = key ? CIRCLE_MAJORS.findIndex((k) => pc(k) === pc(key)) : -1;
  const roles = keyIndex < 0 ? {} : {
    [keyIndex]: 'I',
    [(keyIndex + 11) % 12]: 'IV',
    [(keyIndex + 1) % 12]: 'V',
  };
  const wedges = [];

  CIRCLE_MAJORS.forEach((major, i) => {
    const deg = i * 30;
    const role = roles[i];
    const wedge = svg('path', { class: `wedge${role ? ' in-key' : ''}${role === 'I' ? ' home' : ''}`, d: wedgePath(R_MID, R_OUTER, deg) });
    wedges.push(wedge);
    const [mx, my] = polar(120, deg);
    const [nx, ny] = polar(78, deg);
    el.append(
      wedge,
      svg('path', { class: 'wedge inner', d: wedgePath(R_INNER, R_MID, deg) }),
      svg('text', { class: 'major', x: mx, y: my }, pretty(major)),
      svg('text', { class: 'minor', x: nx, y: ny }, `${pretty(CIRCLE_MINORS[i])}m`));
    if (role) {
      const [rx, ry] = polar(141, deg);
      el.append(svg('text', { class: 'roman', x: rx, y: ry }, role));
    }
  });

  return {
    el,
    setCurrent(pitchClass) {
      wedges.forEach((w, i) => w.classList.toggle('now', pitchClass != null && pc(CIRCLE_MAJORS[i]) === pitchClass));
    },
  };
}
