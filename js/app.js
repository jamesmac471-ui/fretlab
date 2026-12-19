// Entry point: top bar and hash router (#/songs, #/licks?lick=u2-root-bend …).
// Each section module exports render(root, params) and, if it plays audio, cleanup().
// Home shows every section as a tile; the top bar only holds a Home button and the metronome.

import { h } from './ui.js';
import { unlockAudio } from './audio.js';
import { mountMetronome } from './metronome.js';
import { initSync } from './sync.js';
import * as home from './sections/home.js';
import * as songs from './sections/songs.js';
import * as rhythm from './sections/rhythm.js';
import * as fretboard from './sections/fretboard-quiz.js';
import * as scales from './sections/scales.js';
import * as ear from './sections/ear.js';
import * as theory from './sections/theory.js';
import * as keys from './sections/keys.js';
import * as licks from './sections/licks.js';
import * as glossary from './sections/glossary.js';
import { initTerms } from './terms.js';

const ROUTES = [
  { id: 'home', label: 'Today', module: home },
  { id: 'licks', label: 'Licks & Jam', module: licks },
  { id: 'fretboard', label: 'Fretboard', module: fretboard },
  { id: 'scales', label: 'Scales', module: scales },
  { id: 'ear', label: 'Ear', module: ear },
  { id: 'rhythm', label: 'Rhythm', module: rhythm },
  { id: 'keys', label: 'Keys', module: keys },
  { id: 'theory', label: 'Theory', module: theory },
  { id: 'songs', label: 'Songs', module: songs },
  { id: 'glossary', label: 'Dictionary', module: glossary },
];

const main = document.getElementById('main');
const nav = document.getElementById('nav');
let active = null;

function route() {
  const [path, query = ''] = location.hash.replace(/^#\/?/, '').split('?');
  const next = ROUTES.find((r) => r.id === path) || ROUTES[0];
  active?.module.cleanup?.();
  active = next;
  main.replaceChildren();
  window.scrollTo(0, 0);
  next.module.render(main, new URLSearchParams(query));
  nav.replaceChildren(
    next.id === 'home'
      ? h('span', { class: 'brand' }, 'Fretlab')
      : h('a', { class: 'home-link', href: '#/home' }, '‹ Home'),
    h('a', { class: 'dict-link', href: '#/glossary', 'aria-label': 'Dictionary' }, '📚'));
}

mountMetronome(document.getElementById('metronome'), document.getElementById('metronome-panel'));
initTerms();
window.addEventListener('hashchange', route);
route();

// iOS starts audio only from a user gesture, so unlock on the first touches.
for (const type of ['touchend', 'click', 'keydown']) {
  document.addEventListener(type, unlockAudio, { passive: true });
}

initSync();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
