// Licks (tab + synth playback with real bends) and Jam mode (12-bar shuffle backing).

import { h, setChildren, segmented, select } from '../ui.js';
import { getCtx, createBus, guitarVoice, StepLoop, atAudioTime, hat, kick, snare, bass, stab } from '../audio.js';
import {
  STRINGS, STRING_INDEX, noteMidi, pc, mod12, pretty, minorPentBox, degreeFrom, degreeNote, DEGREE_NAMES,
} from '../music.js';
import { createFretboard } from '../fretboard.js';
import { circleOfFifths } from '../circle.js';
import { whyButton } from '../why.js';
import { LICKS, UNITS, LICK_STATUSES, TARGET_BPM } from '../data/licks.js';
import { getState, update, todayStr, markPracticed } from '../store.js';
import { ROOTS } from './scales.js';

let ui = null;
let view = 'licks';
let openId = null;
let player = null;     // { bus, timers }
let jam = null;        // { bus, loop, timers }

export function render(root, params) {
  if (params.get('lick')) { view = 'licks'; openId = params.get('lick'); }
  ui = { body: h('div') };
  root.append(
    h('h1', {}, 'Licks & Jam'),
    segmented([['licks', 'Licks'], ['jam', 'Jam']], view, (v) => { view = v; stopAll(); draw(); }),
    ui.body);
  draw();
}

export function cleanup() {
  stopAll();
  ui = null;
}

function stopAll() {
  stopLick();
  stopJam();
}

function draw() {
  if (view === 'licks') drawLicks();
  else drawJam();
}

// ---------- Lick state ----------

const lickState = (id) => getState().licks[id] || { status: 'new', bestTempo: 0, lastPracticed: '' };

function setLickState(id, patch) {
  update((st) => { st.licks[id] = { ...lickState(id), ...patch }; });
}

// ---------- Compile a lick into synth voices ----------

/**
 * Turn events into voices: { start, dur, midi, points, vibrato } in seconds.
 * A release event extends the previous (bent) voice instead of plucking again.
 */
export function compileLick(lick, bpm) {
  const spb = 60 / bpm;
  const voices = [];
  const columns = [];           // start time of each event, for highlighting the tab
  let t = 0;
  let previous = [];
  for (const ev of lick.events) {
    const dur = ev.d * spb;
    columns.push(t);
    if (ev.release) {
      for (const v of previous) {
        const at = t - v.start;
        v.points.push({ at, cents: v.bentCents }, { at: at + Math.min(0.15, dur * 0.6), cents: 0, ramp: true });
        v.dur += dur;
      }
    } else {
      previous = ev.notes.map((note) => {
        const v = { start: t, dur, midi: noteMidi(STRING_INDEX[note.s], note.f), points: [], vibrato: Boolean(ev.vib) };
        if (note.bend) {
          v.bentCents = note.bend * 100;
          v.points.push({ at: 0.03, cents: 0 }, { at: Math.min(0.18, dur * 0.5), cents: v.bentCents, ramp: true });
        }
        if (note.h != null) v.points.push({ at: dur / 2, cents: (note.h - note.f) * 100 });
        voices.push(v);
        return v;
      });
    }
    t += dur;
  }
  return { voices, columns, length: t };
}

// ---------- Tab display ----------

const BEND_TEXT = { 2: 'full', 1: '½', 0.5: '¼' };

function noteText(note, ev) {
  let text = String(note.f);
  if (ev.release) text = `r${note.f}`;
  if (note.bend === 2 || note.bend === 1) text += `b${note.f + note.bend}`;
  if (note.bend === 0.5) text += 'b';
  if (note.h != null) text += `h${note.h}`;
  if (ev.vib) text += '~';
  return text;
}

function tabView(lick) {
  const labels = h('div', { class: 'tab-col labels' }, STRINGS.map((s) => h('div', { class: 'tab-cell' }, s.name)));
  const columns = lick.events.map((ev) => {
    const byString = Object.fromEntries(ev.notes.map((note) => [STRING_INDEX[note.s], note]));
    const bend = ev.notes.find((note) => note.bend)?.bend;
    return h('div', { class: 'tab-col', style: { minWidth: `${Math.max(40, ev.d * 34)}px` } },
      bend && !ev.release ? h('div', { class: 'tab-tech' }, BEND_TEXT[bend]) : null,
      STRINGS.map((_, s) => h('div', { class: 'tab-cell' }, byString[s] ? h('span', {}, noteText(byString[s], ev)) : null)));
  });
  return { el: h('div', { class: 'tab' }, labels, columns), columns };
}

// ---------- Lick list ----------

function drawLicks() {
  stopLick();            // redrawing replaces the play button and tab, so stop any playback
  const units = Object.entries(UNITS).map(([unit, name]) => {
    const licks = LICKS.filter((l) => l.unit === Number(unit));
    const clean = licks.filter((l) => ['clean', 'jam'].includes(lickState(l.id).status)).length;
    return h('section', {},
      h('h2', {}, `Unit ${unit}: ${name} `, h('span', { class: 'muted small' }, `${clean} of ${licks.length} clean`)),
      licks.map(lickCard));
  });
  ui.body.replaceChildren(...units);
  if (openId) document.getElementById(`lick-${openId}`)?.scrollIntoView({ block: 'center' });
}

function lickCard(lick) {
  const state = lickState(lick.id);
  const isOpen = openId === lick.id;
  const statusLabel = LICK_STATUSES.find(([v]) => v === state.status)[1];
  return h('div', { class: 'card lick', id: `lick-${lick.id}` },
    h('button', {
      class: 'lick-head',
      onclick: () => { openId = isOpen ? null : lick.id; drawLicks(); },
    },
      h('span', { class: 'name' }, lick.name),
      h('span', { class: `pill ${state.status}` }, statusLabel)),
    isOpen ? lickDetail(lick, state) : null);
}

function lickDetail(lick, state) {
  const tab = tabView(lick);
  let tempoPct = state.bestTempo ? Math.min(100, state.bestTempo) : 60;
  let loop = false;
  const tempoLabel = h('span', { class: 'muted' });
  const showTempo = () => { tempoLabel.textContent = `${tempoPct}% · ${Math.round((TARGET_BPM * tempoPct) / 100)} BPM`; };
  showTempo();

  const playButton = h('button', {
    class: 'btn primary',
    onclick: () => {
      if (player) { stopLick(); playButton.textContent = '▶ Play'; return; }
      playLick(lick, () => (TARGET_BPM * tempoPct) / 100, () => loop, tab.columns, () => { playButton.textContent = '▶ Play'; });
      playButton.textContent = '■ Stop';
    },
  }, '▶ Play');

  return h('div', { class: 'lick-body' },
    h('p', { class: 'muted' }, lick.teaches),
    tab.el,
    h('div', { class: 'row', style: { marginTop: '10px' } },
      playButton,
      h('label', { class: 'row' },
        h('input', { type: 'checkbox', checked: loop, onchange: (e) => { loop = e.target.checked; } }), 'Loop')),
    h('div', { class: 'row', style: { marginTop: '8px' } },
      h('span', { class: 'muted small' }, 'Tempo'),
      h('input', { type: 'range', min: 40, max: 100, step: 5, value: tempoPct, oninput: (e) => { tempoPct = Number(e.target.value); showTempo(); } }),
      tempoLabel),
    h('div', { class: 'row', style: { marginTop: '8px' } },
      select(LICK_STATUSES, state.status, (v) => { setLickState(lick.id, { status: v }); drawLicks(); }),
      h('button', {
        class: 'btn',
        onclick: () => {
          const s = lickState(lick.id);
          setLickState(lick.id, {
            bestTempo: Math.max(s.bestTempo, tempoPct),
            status: s.status === 'jam' ? 'jam' : 'clean',
            lastPracticed: todayStr(),
          });
          markPracticed();
          drawLicks();
        },
      }, 'Played it clean at this tempo')),
    h('p', { class: 'muted small' },
      state.bestTempo ? `Best clean tempo: ${state.bestTempo}%` : 'No clean tempo yet.',
      state.lastPracticed ? ` · Last practiced ${state.lastPracticed}` : ''));
}

function playLick(lick, getBpm, getLoop, tabColumns, onEnd) {
  stopLick();
  player = { bus: createBus(), timers: [] };
  if (lickState(lick.id).status === 'new') setLickState(lick.id, { status: 'learning' });
  setLickState(lick.id, { lastPracticed: todayStr() });
  markPracticed();

  const playFrom = (t0) => {
    if (!player) return;
    const bpm = getBpm();
    const { voices, columns, length } = compileLick(lick, bpm);
    for (const v of voices) guitarVoice(player.bus.node, t0 + v.start, v.dur, v.midi, v.points, { vibrato: v.vibrato });
    columns.forEach((start, i) => player.timers.push(atAudioTime(t0 + start, () => {
      tabColumns.forEach((c, j) => c.classList.toggle('playing', i === j));
    })));
    const end = t0 + length;
    player.timers.push(atAudioTime(end - 0.2, () => {
      if (getLoop()) playFrom(end + 60 / bpm);           // one beat of space between loops
      else player.timers.push(atAudioTime(end + 0.3, () => { tabColumns.forEach((c) => c.classList.remove('playing')); stopLick(); onEnd(); }));
    }));
  };
  playFrom(getCtx().currentTime + 0.1);
}

function stopLick() {
  if (!player) return;
  player.timers.forEach(clearTimeout);
  player.bus.stop();
  player = null;
}

// ---------- Jam mode ----------

const TWELVE_BAR = ['I', 'I', 'I', 'I', 'IV', 'IV', 'I', 'I', 'V', 'IV', 'I', 'V'];
const DEGREE_SEMIS = { I: 0, IV: 5, V: 7 };
const BOOGIE = [0, 4, 7, 9, 10, 9, 7, 4];   // 1-3-5-6-♭7-6-5-3 as semitones
const SWING = 2 / 3;                          // first eighth of each beat takes 2/3 of the beat

const jamSettings = () => getState().settings.jam;
let tapBus = null;      // for notes tapped on the board while the band is stopped

function chordName(keyRoot, degree) {
  const p = mod12(pc(keyRoot) + DEGREE_SEMIS[degree]);
  return ROOTS[p];
}

function drawJam() {
  const { key, bpm } = jamSettings();
  const f = mod12(pc(key) - STRINGS[5].midi);
  const first = Math.max(0, f - 1);
  let currentRoot = key;
  const caption = h('div', { class: 'tap-caption muted small' }, 'Tap any spot on the board to hear it over the band.');
  const board = createFretboard({ first, last: first + 6, onTap: (s, fret) => hearNote(s, fret) });
  const circle = circleOfFifths({ key });
  const chordEl = h('div', { class: 'chord-now' }, `${pretty(key)}7`, h('small', {}, ' I'));
  const bars = h('div', { class: 'bars' }, TWELVE_BAR.map((d) => h('div', {}, d)));
  const tempoLabel = h('span', { class: 'muted' }, `${bpm} BPM`);

  const showChord = (barIndex) => {
    const degree = TWELVE_BAR[barIndex];
    currentRoot = chordName(key, degree);
    chordEl.replaceChildren(`${pretty(currentRoot)}7`, h('small', {}, ` ${degree}`));
    [...bars.children].forEach((b, i) => b.classList.toggle('now', i === barIndex));
    board.setMarks(chordToneMarks(key, currentRoot, first, first + 6));
    circle.setCurrent(pc(currentRoot));
  };

  // Play the tapped note and say what it is against the current chord and the key.
  const hearNote = (s, fret) => {
    tapBus ||= createBus();
    guitarVoice((jam?.bus || tapBus).node, getCtx().currentTime + 0.01, 1.2, noteMidi(s, fret));
    const notePc = mod12(STRINGS[s].midi + fret);
    const vsChord = degreeFrom(pc(currentRoot), notePc);
    const vsKey = degreeFrom(pc(key), notePc);
    setChildren(caption,
      h('strong', {}, pretty(degreeNote(currentRoot, vsChord))),
      `: the ${DEGREE_NAMES[vsChord]} of ${pretty(currentRoot)}7`,
      vsKey !== vsChord ? ` (the ${DEGREE_NAMES[vsKey]} of the key)` : '',
      ' ', whyButton(`deg-${vsChord}`));
  };

  const startButton = h('button', {
    class: 'btn primary wide',
    onclick: () => {
      if (jam) { stopJam(); startButton.textContent = '▶ Start jam'; return; }
      startJam(showChord);
      startButton.textContent = '■ Stop';
    },
  }, '▶ Start jam');

  ui.body.replaceChildren(
    h('div', { class: 'card' },
      h('div', { class: 'row' },
        h('span', { class: 'muted small' }, 'Key'),
        select(ROOTS.map((r) => [r, pretty(r)]), key, (v) => { stopJam(); update((st) => { st.settings.jam.key = v; }); drawJam(); })),
      h('div', { class: 'row', style: { marginTop: '8px' } },
        h('span', { class: 'muted small' }, 'Tempo'),
        h('input', {
          type: 'range', min: 60, max: 160, step: 2, value: bpm,
          oninput: (e) => { update((st) => { st.settings.jam.bpm = Number(e.target.value); }); tempoLabel.textContent = `${e.target.value} BPM`; },
        }),
        tempoLabel)),
    startButton,
    h('div', { class: 'card' },
      chordEl,
      bars,
      board.el,
      caption,
      h('div', { class: 'legend' },
        h('span', {}, h('span', { class: 'dot root' }, 'R'), 'chord root'),
        h('span', {}, h('span', { class: 'dot third' }, '3'), 'chord\'s major 3rd'),
        h('span', {}, h('span', { class: 'dot ghost' }), 'minor pentatonic box')),
      h('p', { class: 'muted small' },
        'Drill: when the chord changes, land on its root or 3rd.'),
      h('div', { class: 'row' }, whyButton('chord-tones', 'Why root & 3rd?'), whyButton('twelve-bar', 'Why this order?'))),
    h('div', { class: 'card' },
      h('h3', {}, 'Circle of fifths'),
      circle.el,
      h('div', { class: 'row' },
        h('span', { class: 'muted small' }, `The six chords of ${pretty(key)}: I, IV and V side by side, their minors ii, iii and vi right underneath. The chord playing now lights up.`),
        whyButton('circle'))));
  showChord(0);
}

// Root and major 3rd of the current chord, over the key's minor box as faint dots.
function chordToneMarks(key, chordRoot, first, last) {
  const marks = {};
  for (const p of minorPentBox(key, 1)) {
    if (p.f >= first && p.f <= last) marks[`${p.s}:${p.f}`] = { cls: 'ghost' };
  }
  const rootPc = pc(chordRoot);
  for (let s = 0; s < 6; s++) {
    for (let f = first; f <= last; f++) {
      const p = mod12(STRINGS[s].midi + f);
      if (p === rootPc) marks[`${s}:${f}`] = { cls: 'root', label: 'R' };
      else if (p === mod12(rootPc + 4)) marks[`${s}:${f}`] = { cls: 'third', label: '3' };
    }
  }
  return marks;
}

function startJam(showChord) {
  stopJam();
  const keyPc = pc(jamSettings().key);
  const beat = () => 60 / jamSettings().bpm;
  const bus = createBus();
  const timers = [];
  markPracticed();

  // 8 swung eighths per bar.
  const loop = new StepLoop(
    (step) => beat() * (step % 2 === 0 ? SWING : 1 - SWING),
    (step, time) => {
      const barIndex = Math.floor(step / 8) % 12;
      const eighth = step % 8;
      const chordPc = mod12(keyPc + DEGREE_SEMIS[TWELVE_BAR[barIndex]]);
      const stepDur = beat() * (eighth % 2 === 0 ? SWING : 1 - SWING);

      hat(bus.node, time, eighth % 2 === 0);
      if (eighth === 0 || eighth === 4) kick(bus.node, time);
      if (eighth === 2 || eighth === 6) {
        snare(bus.node, time);
        const r = 52 + mod12(chordPc - 4);                   // chord root between E3 and D#4
        stab(bus.node, time, [r, r + 4, r + 7, r + 10]);      // dominant 7
      }
      bass(bus.node, time, 45 + mod12(chordPc - 9) + BOOGIE[eighth], stepDur * 0.95);   // root between A2 and G#3

      if (eighth === 0) {
        timers.push(atAudioTime(time, () => showChord(barIndex)));
        if (timers.length > 24) clearTimeout(timers.shift());
      }
    });
  loop.start();
  jam = { bus, loop, timers };
}

function stopJam() {
  if (!jam) return;
  jam.loop.stop();
  jam.timers.forEach(clearTimeout);
  jam.bus.stop();
  jam = null;
}
