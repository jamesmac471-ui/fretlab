// Rhythm sight-reading: read one bar, hear it (optional), count in, tap each note onset.

import { h, segmented, clamp } from '../ui.js';
import { getCtx, createBus, click, wood, atAudioTime } from '../audio.js';
import { generateBar, renderBar, onsets, drawTaps, LEVEL_NAMES } from '../notation.js';
import { getState, update, markPracticed } from '../store.js';

const LEVEL_UP_SCORE = 90;
const CALIBRATION_BPM = 90;
const CALIBRATION_CLICKS = 8;

let pageRoot = null;
let ui = null;
let bar = null;
let bus = null;
let timers = [];
let phase = 'idle';       // idle | listening | tapping | calibrating
let taps = [];            // audio-clock times of taps
let barStart = 0;

const settings = () => getState().settings.rhythm;
const rhythmData = () => getState().rhythm;
const beatSec = () => 60 / settings().bpm;

/** Hit window grows at slow tempos: 15% of a beat, kept between 50 and 140 ms. */
export const hitWindow = (bpm) => clamp((60 / bpm) * 0.15, 0.05, 0.14);

/**
 * Match taps to note onsets (both in seconds from the bar start).
 * Each onset takes the closest unused tap inside the window.
 */
export function scoreTaps(onsetTimes, tapTimes, windowSec) {
  const used = new Set();
  const results = onsetTimes.map((onset) => {
    let best = -1;
    tapTimes.forEach((t, i) => {
      if (used.has(i) || Math.abs(t - onset) > windowSec) return;
      if (best < 0 || Math.abs(t - onset) < Math.abs(tapTimes[best] - onset)) best = i;
    });
    if (best < 0) return { hit: false };
    used.add(best);
    return { hit: true, offset: tapTimes[best] - onset };
  });
  const hits = results.filter((r) => r.hit);
  const extras = tapTimes.filter((_, i) => !used.has(i));
  return {
    results,
    hits: hits.length,
    misses: onsetTimes.length - hits.length,
    extras: extras.length,
    extraTimes: extras,
    avgOffsetMs: hits.length ? Math.round((1000 * hits.reduce((s, r) => s + r.offset, 0)) / hits.length) : 0,
    score: Math.round((100 * hits.length) / (onsetTimes.length + extras.length)),
  };
}

export function render(root) {
  pageRoot = root;
  ui = {
    notation: h('div', { class: 'card' }),
    status: h('div', { class: 'prompt', style: { textAlign: 'center' } }, 'Tap Start, then tap each note after the count-in'),
    pad: h('button', { class: 'tap-pad', onpointerdown: (e) => { e.preventDefault(); tap(); } }, 'TAP (or spacebar)'),
    result: h('div'),
    stats: h('div', { class: 'card' }),
    tempoLabel: h('span', { class: 'muted' }),
  };

  const tempo = h('input', {
    type: 'range', min: 50, max: 140, step: 1, value: settings().bpm,
    oninput: (e) => { update((st) => { st.settings.rhythm.bpm = Number(e.target.value); }); showTempo(); },
  });

  root.append(
    h('h1', {}, 'Rhythm'),
    segmented([1, 2, 3, 4].map((l) => [l, `Level ${l}`]), settings().level, setLevel),
    h('p', { class: 'muted small', id: 'level-desc' }, LEVEL_NAMES[settings().level]),
    h('div', { class: 'row' }, h('span', { class: 'muted small' }, 'Tempo'), tempo, ui.tempoLabel),
    ui.notation,
    h('div', { class: 'row' },
      h('button', { class: 'btn', onclick: hearIt }, '▶ Hear it'),
      h('button', { class: 'btn primary', onclick: startTapping }, 'Start'),
      h('button', { class: 'btn', onclick: newBar }, 'New rhythm')),
    ui.status,
    ui.pad,
    ui.result,
    ui.stats);

  document.addEventListener('keydown', onKey);
  showTempo();
  newBar();
}

export function cleanup() {
  stopAudio();
  document.removeEventListener('keydown', onKey);
  ui = null;
}

function onKey(e) {
  if (e.code !== 'Space' || e.repeat) return;
  if (e.target.closest('input, textarea, select')) return;
  e.preventDefault();
  tap();
}

function showTempo() {
  ui.tempoLabel.textContent = `${settings().bpm} BPM`;
}

function setLevel(level) {
  update((st) => { st.settings.rhythm.level = level; });
  document.getElementById('level-desc').textContent = LEVEL_NAMES[level];
  newBar();
}

function newBar() {
  stopAudio();
  bar = generateBar(settings().level);
  drawNotation();
  ui.result.replaceChildren();
  renderStats();
}

function drawNotation() {
  const drawn = renderBar(bar);
  bar.noteEls = drawn.noteEls;
  bar.svg = drawn.el;
  ui.notation.replaceChildren(drawn.el);
}

function stopAudio() {
  timers.forEach(clearTimeout);
  timers = [];
  bus?.stop();
  bus = null;
  phase = 'idle';
  ui?.pad.classList.remove('armed');
}

// Count-in of 4 clicks starting at t0; returns the time the bar starts.
function scheduleCountIn(t0) {
  for (let i = 0; i < 4; i++) click(bus.node, t0 + i * beatSec(), i === 0);
  for (let i = 0; i < 4; i++) timers.push(atAudioTime(t0 + i * beatSec(), () => { ui.status.textContent = `${i + 1}…`; }));
  return t0 + 4 * beatSec();
}

function hearIt() {
  stopAudio();
  bus = createBus();
  phase = 'listening';
  const start = scheduleCountIn(getCtx().currentTime + 0.15);
  for (let i = 0; i < 4; i++) click(bus.node, start + i * beatSec(), i === 0);
  for (const beat of onsets(bar)) wood(bus.node, start + beat * beatSec());
  timers.push(atAudioTime(start, () => { ui.status.textContent = 'Listen…'; }));
  timers.push(atAudioTime(start + 4 * beatSec(), () => { ui.status.textContent = 'Your turn: tap Start'; phase = 'idle'; }));
}

function startTapping() {
  stopAudio();
  drawNotation();                      // clear colours from the last attempt
  ui.result.replaceChildren();
  bus = createBus();
  taps = [];
  barStart = scheduleCountIn(getCtx().currentTime + 0.15);
  for (let i = 0; i < 4; i++) click(bus.node, barStart + i * beatSec(), i === 0);
  phase = 'tapping';
  ui.pad.classList.add('armed');
  timers.push(atAudioTime(barStart, () => { ui.status.textContent = 'Tap!'; }));
  timers.push(atAudioTime(barStart + 4 * beatSec() + hitWindow(settings().bpm), finishTapping));
}

function tap() {
  if (phase !== 'tapping' && phase !== 'calibrating') return;
  taps.push(getCtx().currentTime);
  ui.pad.classList.add('flash');
  setTimeout(() => ui?.pad.classList.remove('flash'), 80);
}

function finishTapping() {
  phase = 'idle';
  ui.pad.classList.remove('armed');
  const calibration = rhythmData().calibrationMs / 1000;
  const tapTimes = taps.map((t) => t - barStart - calibration);
  const onsetTimes = onsets(bar).map((b) => b * beatSec());
  const result = scoreTaps(onsetTimes, tapTimes, hitWindow(settings().bpm));

  // Colour the notes and draw the taps.
  const noteEvents = bar.events.filter((e) => !e.rest);
  noteEvents.forEach((ev, i) => bar.noteEls[ev.index].classList.add(result.results[i].hit ? 'hit' : 'miss'));
  drawTaps(bar.svg, tapTimes.map((t) => ({ beat: t / beatSec(), hit: !result.extraTimes.includes(t) })));

  saveResult(result.score);
  showResult(result);
  renderStats();
  markPracticed();
  ui.status.textContent = result.score >= LEVEL_UP_SCORE ? 'Nice!' : 'Try again, or tap New rhythm';
}

function timingText(ms) {
  if (Math.abs(ms) < 15) return 'Right in the pocket.';
  return ms < 0 ? `You rush by ~${-ms} ms.` : `You drag by ~${ms} ms.`;
}

function showResult(r) {
  const level = settings().level;
  const recent = rhythmData().levels[level]?.recent || [];
  const readyToLevelUp = level < 4 && recent.length >= 3 && recent.slice(-3).every((s) => s >= LEVEL_UP_SCORE);
  ui.result.replaceChildren(h('div', { class: 'card' },
    h('div', { class: 'stat-grid' },
      h('div', { class: 'stat' }, h('b', {}, `${r.score}%`), h('span', {}, 'score')),
      h('div', { class: 'stat' }, h('b', {}, r.hits), h('span', {}, 'hits')),
      h('div', { class: 'stat' }, h('b', {}, r.misses), h('span', {}, 'missed')),
      h('div', { class: 'stat' }, h('b', {}, r.extras), h('span', {}, 'extra'))),
    r.hits ? h('p', {}, timingText(r.avgOffsetMs)) : null,
    readyToLevelUp ? h('div', { class: 'row' },
      h('span', { class: 'good' }, `3 rounds in a row at ${LEVEL_UP_SCORE}%+.`),
      h('button', { class: 'btn primary', onclick: () => levelUp(level + 1) }, `Level ${level + 1} →`)) : null));
}

// Re-render the whole page so the level buttons show the new level.
function levelUp(level) {
  update((st) => { st.settings.rhythm.level = level; });
  const root = pageRoot;
  cleanup();
  root.replaceChildren();
  render(root);
}

function saveResult(score) {
  update((st) => {
    const entry = (st.rhythm.levels[st.settings.rhythm.level] ||= { best: 0, attempts: 0, recent: [] });
    entry.attempts++;
    entry.best = Math.max(entry.best, score);
    entry.recent = [...entry.recent, score].slice(-10);
  });
}

function renderStats() {
  const level = settings().level;
  const entry = rhythmData().levels[level];
  ui.stats.replaceChildren(
    h('div', { class: 'row spread' },
      h('span', {}, entry ? `Level ${level}: best ${entry.best}% · ${entry.attempts} attempts` : `Level ${level}: no attempts yet`),
      h('button', { class: 'btn', onclick: calibrate }, 'Calibrate')),
    h('p', { class: 'muted small' },
      `Timing offset: ${rhythmData().calibrationMs} ms. Calibrate once per device/headphones (Bluetooth adds delay).`));
}

// ---------- Calibration: tap along to 8 clicks, store the average offset ----------

function calibrate() {
  stopAudio();
  bus = createBus();
  taps = [];
  phase = 'calibrating';
  ui.pad.classList.add('armed');
  const beat = 60 / CALIBRATION_BPM;
  const t0 = getCtx().currentTime + 0.4;
  const clicks = Array.from({ length: CALIBRATION_CLICKS }, (_, i) => t0 + i * beat);
  clicks.forEach((t, i) => click(bus.node, t, i % 4 === 0));
  ui.status.textContent = 'Tap along with all 8 clicks';
  timers.push(atAudioTime(clicks.at(-1) + beat, () => finishCalibration(clicks, beat)));
}

function finishCalibration(clicks, beat) {
  phase = 'idle';
  ui.pad.classList.remove('armed');
  const offsets = [];
  for (const t of taps) {
    const nearest = clicks.reduce((a, b) => (Math.abs(b - t) < Math.abs(a - t) ? b : a));
    if (Math.abs(nearest - t) < beat / 2) offsets.push(t - nearest);
  }
  if (offsets.length < 5) {
    ui.status.textContent = `Only ${offsets.length} taps matched. Try calibrating again.`;
    return;
  }
  const avgMs = Math.round((1000 * offsets.reduce((a, b) => a + b, 0)) / offsets.length);
  update((st) => { st.rhythm.calibrationMs = avgMs; });
  ui.status.textContent = `Calibrated: ${avgMs} ms. This is subtracted from every tap.`;
  renderStats();
}
