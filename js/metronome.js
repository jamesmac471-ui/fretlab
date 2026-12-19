// Global metronome in the top bar. It isn't tied to any page, so it keeps going when you switch sections.
// Tap the ▶ to start/stop, tap the BPM number for tempo, tap tempo and beats per bar.

import { h, clamp } from './ui.js';
import { createBus, click, StepLoop, atAudioTime } from './audio.js';
import { getState, update } from './store.js';

const MIN_BPM = 30;
const MAX_BPM = 240;
const BEAT_OPTIONS = [1, 2, 3, 4, 6];   // 1 = no accent

const settings = () => getState().settings.metronome;

let loop = null;
let bus = null;
let tapTimes = [];
let ui = null;

export function mountMetronome(slot, panelSlot) {
  ui = {
    play: h('button', { class: 'met-play', type: 'button', 'aria-label': 'Start metronome', onclick: toggle }, '▶'),
    bpm: h('button', { class: 'met-bpm', type: 'button', 'aria-label': 'Metronome settings', onclick: togglePanel }),
    slider: h('input', { type: 'range', min: MIN_BPM, max: MAX_BPM, step: 1, oninput: (e) => setBpm(Number(e.target.value)) }),
    big: h('div', { class: 'met-big' }),
    beats: h('div', { class: 'row' }),
  };

  const panel = h('div', { class: 'met-panel hidden' },
    h('div', { class: 'row spread' },
      ui.big,
      h('button', { class: 'btn', onclick: togglePanel }, 'Done')),
    h('div', { class: 'row' },
      h('button', { class: 'btn', onclick: () => setBpm(settings().bpm - 5) }, '−5'),
      h('button', { class: 'btn', onclick: () => setBpm(settings().bpm - 1) }, '−1'),
      ui.slider,
      h('button', { class: 'btn', onclick: () => setBpm(settings().bpm + 1) }, '+1'),
      h('button', { class: 'btn', onclick: () => setBpm(settings().bpm + 5) }, '+5')),
    h('div', { class: 'row', style: { marginTop: '8px' } },
      h('button', { class: 'btn', onclick: tapTempo }, 'Tap tempo'),
      h('span', { class: 'muted small' }, 'Beats per bar'),
      ui.beats),
    h('p', { class: 'muted small' }, 'Keeps running while you switch pages.'));
  ui.panel = panel;

  slot.append(h('div', { class: 'met' }, ui.play, ui.bpm));
  panelSlot.append(panel);
  refresh();
}

function refresh() {
  const { bpm, beatsPerBar } = settings();
  ui.bpm.textContent = `♩ ${bpm}`;
  ui.big.textContent = `${bpm} BPM`;
  ui.slider.value = bpm;
  ui.beats.replaceChildren(...BEAT_OPTIONS.map((n) =>
    h('button', { class: `chip${n === beatsPerBar ? ' on' : ''}`, onclick: () => { update((st) => { st.settings.metronome.beatsPerBar = n; }); refresh(); } }, n)));
  ui.play.textContent = loop ? '■' : '▶';
  ui.play.classList.toggle('on', Boolean(loop));
  ui.play.setAttribute('aria-label', loop ? 'Stop metronome' : 'Start metronome');
}

function setBpm(bpm) {
  update((st) => { st.settings.metronome.bpm = clamp(Math.round(bpm), MIN_BPM, MAX_BPM); });
  refresh();
}

function togglePanel() {
  ui.panel.classList.toggle('hidden');
}

// Average the gaps between the last few taps; a pause of 2 s starts over.
function tapTempo() {
  const now = performance.now();
  if (tapTimes.length && now - tapTimes.at(-1) > 2000) tapTimes = [];
  tapTimes = [...tapTimes, now].slice(-5);
  if (tapTimes.length < 2) return;
  const gaps = tapTimes.slice(1).map((t, i) => t - tapTimes[i]);
  setBpm(60000 / (gaps.reduce((a, b) => a + b, 0) / gaps.length));
}

function toggle() {
  if (loop) {
    loop.stop();
    bus.stop();
    loop = null;
    bus = null;
  } else {
    bus = createBus();
    loop = new StepLoop(() => 60 / settings().bpm, (step, time) => {
      const beats = settings().beatsPerBar;
      const downbeat = beats > 1 && step % beats === 0;
      click(bus.node, time, downbeat);
      atAudioTime(time, () => flash(downbeat));
    });
    loop.start();
  }
  refresh();
}

// Visual pulse on the play button, so you can see the beat with the sound off.
function flash(downbeat) {
  if (!loop) return;
  ui.play.classList.add(downbeat ? 'downbeat' : 'beat');
  setTimeout(() => ui.play.classList.remove('beat', 'downbeat'), 90);
}
