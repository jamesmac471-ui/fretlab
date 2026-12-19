// Interactive fretboard: 6 strings (high e on top, like tab), frets 0-17, scrolls sideways.
// Built once; setMarks() and setActive() update it in place so scroll position is kept.

import { h, range } from './ui.js';
import { STRINGS, MAX_FRET } from './music.js';

const SINGLE_INLAYS = [3, 5, 7, 9, 15, 17];
const MARKER_FRETS = [...SINGLE_INLAYS, 12];

// Inlay dots sit on the bottom edge of a row: single dots between G and D, the 12th's pair between B/G and D/A.
function hasInlay(string, fret) {
  if (fret === 12) return string === 1 || string === 3;
  return string === 2 && SINGLE_INLAYS.includes(fret);
}

/**
 * options.onTap(string, fret) is called for taps on active cells.
 * options.first / options.last limit which frets are drawn (for the mini board in jam mode).
 */
export function createFretboard({ onTap, first = 0, last = MAX_FRET } = {}) {
  const cells = new Map();
  let isActive = () => true;

  const rows = STRINGS.map((str, s) =>
    h('div', { class: 'fb-row' },
      h('div', { class: 'fb-label' }, str.name),
      range(first, last).map((f) => {
        const classes = ['fb-cell', f === 0 && 'open', hasInlay(s, f) && 'inlay'].filter(Boolean).join(' ');
        const cell = h('button', {
          class: classes,
          type: 'button',
          'aria-label': `${str.name} string, fret ${f}`,
          onclick: () => isActive(s, f) && onTap?.(s, f),
        }, h('span', { class: 'fb-string' }));
        cells.set(`${s}:${f}`, cell);
        return cell;
      })));

  const numbers = h('div', { class: 'fb-row fb-nums' },
    h('div', { class: 'fb-label' }),
    range(first, last).map((f) =>
      h('div', { class: `fb-num${f === 0 ? ' open' : ''}${MARKER_FRETS.includes(f) ? ' marker' : ''}` }, f)));

  const board = h('div', { class: `fb-board${onTap ? '' : ' readonly'}` }, rows, numbers);
  const scroller = h('div', { class: 'fb-scroll' }, board);

  return {
    el: scroller,

    /** marks: { 'string:fret': { cls: 'correct' | 'wrong' | 'missed' | 'sel' | 'ghost' | 'now' | …, label } } */
    setMarks(marks) {
      for (const [key, cell] of cells) {
        cell.querySelector('.dot')?.remove();
        const mark = marks[key];
        if (mark) cell.append(h('span', { class: `dot ${mark.cls || ''}` }, mark.label ?? ''));
      }
    },

    /** Dim cells outside the quiz area; fn(string, fret) → boolean. */
    setActive(fn) {
      isActive = fn;
      for (const [key, cell] of cells) {
        const [s, f] = key.split(':').map(Number);
        cell.classList.toggle('dim', !fn(s, f));
      }
    },

    scrollToFret(fret) {
      requestAnimationFrame(() => {
        const cell = cells.get(`0:${Math.max(first, fret)}`);
        if (cell) scroller.scrollLeft = cell.offsetLeft - 30;
      });
    },
  };
}
