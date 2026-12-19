// Rhythm sight-reading: read 1, 2 or 4 bars, hear them (optional), count in, tap each note onset.

import { h, segmented, clamp } from '../ui.js';
import { getCtx, createBus, click, wood, atAudioTime } from '../audio.js';
import { generateBar, renderBar, onsets, drawTaps, LEVEL_NAMES } from '../notation.js';
import { getState, update, markPracticed, todayStr } from '../store.js';
import { openNotationGuide } from '../notation-guide.js';

const LEVEL_UP_SCORE = 90;
const CALIBRATION_BPM = 90;
const CALIBRATION_CLICKS = 8;
const BEATS_PER_BAR = 4;

let pageRoot = null;
let ui = null;
let bars = [];            // the current rhythm: [{ events, svg, noteEls }]
let bus = null;
let timers = [];
let phase = 'idle';       // idle | listening | tapping | calibrating
let taps = [];            // audio-clock times of taps
let rhythmStart = 0;      // audio-clock time of beat 1 of bar 1
let heardThisRhythm = false; // did you press Hear it before tapping? (saved with each attempt)

const settings = () => getState().settings.rhythm;
const rhythmData = () => getState().rhythm;
const beatSec = () => 60 / settings().bpm;
const totalBeats = () => bars.length * BEATS_PER_BAR;

/** Onsets of every note across all bars, in beats from the start of bar 1. */
const allOnsets = () => bars.flatMap((bar, i) => onsets(bar).map((b) => b + i * BEATS_PER_BAR));

/** Hit window grows at slow tempos: 15% of a beat, kept between 50 and 140 ms. */
export const hitWindow = (bpm) => clamp((60 / bpm) * 0.15, 0.05, 0.14);

/**
 * Match taps to note onsets (both in seconds from the start).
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
    notation: h('div', { class: 'card staves' }),
    status: h('div', { class: 'prompt', style: { textAlign: 'center' } }, 'Tap Start, then tap each note after the count-in'),
    pad: h('button', { class: 'tap-pad', onpointerdown: (e) => { e.preventDefault(); tap(); } }, 'TAP (or spacebar)'),
    startBtn: h('button', { class: 'btn primary', onclick: () => (phase === 'idle' ? startTapping() : stopRound()) }, 'Start'),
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
    segmented([[1, '1 bar'], [2, '2 bars'], [4, '4 bars']], settings().bars, setBars),
    h('div', { class: 'row' },
      segmented([['staff', 'Staff'], ['tab', 'Tab']], settings().view, setView),
      h('button', { class: 'why-btn', type: 'button', onclick: openNotationGuide }, '? How to read it')),
    h('div', { class: 'row' }, h('span', { class: 'muted small' }, 'Tempo'), tempo, ui.tempoLabel),
    h('label', { class: 'row muted small' },
      h('input', {
        type: 'checkbox', checked: settings().showTaps,
        onchange: (e) => update((st) => { st.settings.rhythm.showTaps = e.target.checked; }),
      }),
      'Show my taps as I play'),
    ui.notation,
    h('div', { class: 'row' },
      h('button', { class: 'btn', onclick: hearIt }, '▶ Hear it'),
      ui.startBtn,
      h('button', { class: 'btn', onclick: newRhythm }, 'New rhythm')),
    ui.status,
    ui.pad,
    ui.result,
    ui.stats);

  document.addEventListener('keydown', onKey);
  showTempo();
  newRhythm();
}

export function cleanup() {
  stopAudio();
  document.removeEventListener('keydown', onKey);
  ui = null;
}

function onKey(e) {
  if (e.code !== 'Space' || e.repeat) return;
  if (e.target.closest?.('input, textarea, select')) return;
  e.preventDefault();
  tap();
}

function showTempo() {
  ui.tempoLabel.textContent = `${settings().bpm} BPM`;
}

// The Start button doubles as Stop while anything is playing.
function setPhase(next) {
  phase = next;
  if (ui) ui.startBtn.textContent = phase === 'idle' ? 'Start' : '■ Stop';
}

function setLevel(level) {
  update((st) => { st.settings.rhythm.level = level; });
  document.getElementById('level-desc').textContent = LEVEL_NAMES[level];
  newRhythm();
}

function setBars(count) {
  update((st) => { st.settings.rhythm.bars = count; });
  newRhythm();
}

// Same rhythm, redrawn in the other notation style.
function setView(view) {
  update((st) => { st.settings.rhythm.view = view; });
  stopAudio();
  drawNotation();
  ui.result.replaceChildren();
}

function newRhythm() {
  stopAudio();
  bars = Array.from({ length: settings().bars }, () => generateBar(settings().level));
  heardThisRhythm = false;
  drawNotation();
  ui.result.replaceChildren();
  ui.status.textContent = 'Tap Start, then tap each note after the count-in';
  renderStats();
}

function drawNotation() {
  ui.notation.replaceChildren(...bars.map((bar, i) => {
    const drawn = renderBar(bar, settings().view, { first: i === 0 });
    bar.noteEls = drawn.noteEls;
    bar.svg = drawn.el;
    return drawn.el;
  }));
}

// Draw one tap mark on whichever bar it falls in (a tap just before a barline counts for the next bar).
function markTap(beat, props) {
  const i = clamp(Math.floor((beat + 0.25) / BEATS_PER_BAR), 0, bars.length - 1);
  drawTaps(bars[i].svg, [{ ...props, beat: beat - i * BEATS_PER_BAR }]);
}

function stopAudio() {
  timers.forEach(clearTimeout);
  timers = [];
  bus?.stop();
  bus = null;
  setPhase('idle');
  ui?.pad.classList.remove('armed');
}

function stopRound() {
  stopAudio();
  drawNotation();                      // drop half-drawn tap marks
  ui.status.textContent = 'Stopped. Tap Start to try again';
}

// Count-in of 4 clicks starting at t0; returns the time bar 1 starts.
function scheduleCountIn(t0) {
  for (let i = 0; i < 4; i++) click(bus.node, t0 + i * beatSec(), i === 0);
  for (let i = 0; i < 4; i++) timers.push(atAudioTime(t0 + i * beatSec(), () => { ui.status.textContent = `${i + 1}…`; }));
  return t0 + 4 * beatSec();
}

// A click on every beat while the rhythm plays, accented on each bar's beat 1.
function scheduleClicks(start) {
  for (let i = 0; i < totalBeats(); i++) click(bus.node, start + i * beatSec(), i % BEATS_PER_BAR === 0);
}

function hearIt() {
  stopAudio();
  bus = createBus();
  setPhase('listening');
  heardThisRhythm = true;
  const start = scheduleCountIn(getCtx().currentTime + 0.15);
  scheduleClicks(start);
  for (const beat of allOnsets()) wood(bus.node, start + beat * beatSec());
  timers.push(atAudioTime(start, () => { ui.status.textContent = 'Listen…'; }));
  timers.push(atAudioTime(start + totalBeats() * beatSec(), () => {
    ui.status.textContent = 'Your turn: tap Start';
    setPhase('idle');
  }));
}

function startTapping() {
  stopAudio();
  drawNotation();                      // clear colours from the last attempt
  ui.result.replaceChildren();
  bus = createBus();
  taps = [];
  rhythmStart = scheduleCountIn(getCtx().currentTime + 0.15);
  scheduleClicks(rhythmStart);
  setPhase('tapping');
  ui.pad.classList.add('armed');
  timers.push(atAudioTime(rhythmStart, () => { ui.status.textContent = 'Tap!'; }));
  timers.push(atAudioTime(rhythmStart + totalBeats() * beatSec() + hitWindow(settings().bpm), finishTapping));
}

function tap() {
  if (phase !== 'tapping' && phase !== 'calibrating') return;
  const now = getCtx().currentTime;
  taps.push(now);
  if (phase === 'tapping' && settings().showTaps) {
    markTap((now - rhythmStart - rhythmData().calibrationMs / 1000) / beatSec(), { live: true });
  }
  ui.pad.classList.add('flash');
  setTimeout(() => ui?.pad.classList.remove('flash'), 80);
}

function finishTapping() {
  setPhase('idle');
  ui.pad.classList.remove('armed');
  const calibration = rhythmData().calibrationMs / 1000;
  const tapTimes = taps.map((t) => t - rhythmStart - calibration);
  const onsetTimes = allOnsets().map((b) => b * beatSec());
  const result = scoreTaps(onsetTimes, tapTimes, hitWindow(settings().bpm));

  // Colour the notes (results are in the same order as allOnsets) and redraw the taps scored.
  let k = 0;
  for (const bar of bars) {
    bar.svg.querySelectorAll('.tap-live').forEach((el) => el.remove());
    for (const ev of bar.events.filter((e) => !e.rest)) {
      bar.noteEls[ev.index].classList.add(result.results[k++].hit ? 'hit' : 'miss');
    }
  }
  for (const t of tapTimes) markTap(t / beatSec(), { hit: !result.extraTimes.includes(t) });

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

// Per level: overall best/attempts, plus a split of attempts where you used Hear it first
// (heard) versus reading it cold (sightAttempts / sightBest). log keeps the last 50 attempts.
function saveResult(score) {
  update((st) => {
    const entry = (st.rhythm.levels[st.settings.rhythm.level] ||= { best: 0, attempts: 0, recent: [] });
    entry.attempts++;
    entry.best = Math.max(entry.best, score);
    entry.recent = [...entry.recent, score].slice(-10);
    if (heardThisRhythm) {
      entry.heard = (entry.heard || 0) + 1;
    } else {
      entry.sightAttempts = (entry.sightAttempts || 0) + 1;
      entry.sightBest = Math.max(entry.sightBest || 0, score);
    }
    entry.log = [...(entry.log || []),
      { t: Date.now(), date: todayStr(), score, heard: heardThisRhythm, bars: bars.length, bpm: settings().bpm }].slice(-50);
  });
}

function renderStats() {
  const level = settings().level;
  const entry = rhythmData().levels[level];
  const summary = entry
    ? `Level ${level}: best ${entry.best}% · ${entry.attempts} attempts` +
      (entry.sightAttempts ? ` · sight-read best ${entry.sightBest}%` : '') +
      (entry.heard ? ` · used Hear it ${entry.heard}×` : '')
    : `Level ${level}: no attempts yet`;
  ui.stats.replaceChildren(
    h('div', { class: 'row spread' },
      h('span', {}, summary),
      h('button', { class: 'btn', onclick: calibrate }, 'Calibrate')),
    h('p', { class: 'muted small' },
      `Timing offset: ${rhythmData().calibrationMs} ms. Calibrate once per device/headphones (Bluetooth adds delay).`));
}

// ---------- Calibration: tap along to 8 clicks, store the average offset ----------

function calibrate() {
  stopAudio();
  bus = createBus();
  taps = [];
  setPhase('calibrating');
  ui.pad.classList.add('armed');
  const beat = 60 / CALIBRATION_BPM;
  const t0 = getCtx().currentTime + 0.4;
  const clicks = Array.from({ length: CALIBRATION_CLICKS }, (_, i) => t0 + i * beat);
  clicks.forEach((t, i) => click(bus.node, t, i % 4 === 0));
  ui.status.textContent = 'Tap along with all 8 clicks';
  timers.push(atAudioTime(clicks.at(-1) + beat, () => finishCalibration(clicks, beat)));
}

function finishCalibration(clicks, beat) {
  setPhase('idle');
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
