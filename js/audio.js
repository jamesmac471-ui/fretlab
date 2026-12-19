// Web Audio: one shared AudioContext, simple synth voices, and a lookahead scheduler.
// Every sound is scheduled on the AudioContext clock (ctx.currentTime), never with setTimeout.

import { toast } from './ui.js';

let ctx = null;
let master = null;
let unlocked = false;
let silentHintShown = false;

export function getCtx() {
  if (!ctx) {
    // 'playback' = behave like a music app: keep sounding when the iPhone is on silent (Safari 17+).
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);
  }
  if (ctx.state !== 'running') ctx.resume();
  return ctx;
}

/** iOS only lets audio start inside a user gesture: call this from a tap. */
export function unlockAudio() {
  if (unlocked && ctx?.state === 'running') return;
  const c = getCtx();
  const src = c.createBufferSource();
  src.buffer = c.createBuffer(1, 1, 22050);
  src.connect(c.destination);
  src.start(0);
  unlocked = true;
}

const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/** On iPhone the ring/silent switch mutes web audio. Remind once per visit. */
export function silentSwitchHint() {
  if (silentHintShown || !isIOS() || navigator.audioSession) return;   // audioSession already handles silent mode
  silentHintShown = true;
  toast('No sound? Flip the ring/silent switch off and turn the volume up.', { ms: 6000 });
}

/**
 * A gain node that a player routes all its sounds through, so stop() can silence
 * everything it has already scheduled.
 */
export function createBus(volume = 1) {
  const c = getCtx();
  const node = c.createGain();
  node.gain.value = volume;
  node.connect(master);
  silentSwitchHint();
  return {
    node,
    stop() {
      const t = c.currentTime;
      node.gain.cancelScheduledValues(t);
      node.gain.setValueAtTime(node.gain.value, t);
      node.gain.linearRampToValueAtTime(0, t + 0.03);
      setTimeout(() => node.disconnect(), 100);
    },
  };
}

export const midiToHz = (midi) => 440 * 2 ** ((midi - 69) / 12);

// Fast attack, exponential decay.
function percussiveEnvelope(param, time, peak, decay) {
  param.setValueAtTime(0.0001, time);
  param.exponentialRampToValueAtTime(peak, time + 0.003);
  param.exponentialRampToValueAtTime(0.0001, time + decay);
}

let noiseBuffer = null;
function noise() {
  const c = getCtx();
  if (!noiseBuffer) {
    noiseBuffer = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const src = c.createBufferSource();
  src.buffer = noiseBuffer;
  return src;
}

// ---------- Sounds. Each takes the destination node and a start time. ----------

export function click(out, time, accent = false) {
  const c = getCtx();
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.frequency.value = accent ? 1760 : 1100;
  osc.connect(gain).connect(out);
  percussiveEnvelope(gain.gain, time, accent ? 0.7 : 0.45, 0.05);
  osc.start(time);
  osc.stop(time + 0.06);
}

/** Woodblock-like tick used to play a rhythm back. */
export function wood(out, time) {
  const c = getCtx();
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = 'triangle';
  osc.frequency.value = 620;
  osc.connect(gain).connect(out);
  percussiveEnvelope(gain.gain, time, 0.8, 0.12);
  osc.start(time);
  osc.stop(time + 0.13);
}

export function hat(out, time, accent = false) {
  const c = getCtx();
  const src = noise();
  const filter = c.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = 7000;
  const gain = c.createGain();
  src.connect(filter).connect(gain).connect(out);
  percussiveEnvelope(gain.gain, time, accent ? 0.22 : 0.12, 0.05);
  src.start(time);
  src.stop(time + 0.06);
}

export function kick(out, time) {
  const c = getCtx();
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.frequency.setValueAtTime(140, time);
  osc.frequency.exponentialRampToValueAtTime(45, time + 0.12);
  osc.connect(gain).connect(out);
  percussiveEnvelope(gain.gain, time, 0.9, 0.28);
  osc.start(time);
  osc.stop(time + 0.3);
}

export function snare(out, time) {
  const c = getCtx();
  const src = noise();
  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1800;
  const gain = c.createGain();
  src.connect(filter).connect(gain).connect(out);
  percussiveEnvelope(gain.gain, time, 0.35, 0.16);
  src.start(time);
  src.stop(time + 0.18);
}

export function bass(out, time, midi, dur) {
  const c = getCtx();
  const osc = c.createOscillator();
  osc.type = 'triangle';
  osc.frequency.value = midiToHz(midi);
  const filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 700;
  const gain = c.createGain();
  osc.connect(filter).connect(gain).connect(out);
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.exponentialRampToValueAtTime(0.55, time + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.2, time + dur * 0.9);
  gain.gain.linearRampToValueAtTime(0, time + dur);
  osc.start(time);
  osc.stop(time + dur + 0.02);
}

/** Short chord hit (the backing's stabs on 2 and 4). */
export function stab(out, time, midis, dur = 0.16) {
  const c = getCtx();
  const filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 1800;
  const gain = c.createGain();
  filter.connect(gain).connect(out);
  percussiveEnvelope(gain.gain, time, 0.14, dur);
  for (const midi of midis) {
    const osc = c.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = midiToHz(midi);
    osc.connect(filter);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }
}

/**
 * Plucked-synth guitar note with pitch automation for bends, releases and hammer-ons.
 * points: [{ at: seconds after start, cents: offset from midi, ramp: glide there (true) or jump (false) }]
 */
export function guitarVoice(out, time, dur, midi, points = [], { vibrato = false, volume = 0.22 } = {}) {
  const c = getCtx();
  const osc = c.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.value = midiToHz(midi);
  osc.detune.setValueAtTime(0, time);
  for (const p of points) {
    if (p.ramp) osc.detune.linearRampToValueAtTime(p.cents, time + p.at);
    else osc.detune.setValueAtTime(p.cents, time + p.at);
  }

  if (vibrato) {
    const lfo = c.createOscillator();
    const depth = c.createGain();
    lfo.frequency.value = 5.5;
    depth.gain.setValueAtTime(0, time);
    depth.gain.setValueAtTime(0, time + Math.min(0.3, dur * 0.4));
    depth.gain.linearRampToValueAtTime(35, time + Math.min(0.5, dur * 0.7));
    lfo.connect(depth).connect(osc.detune);
    lfo.start(time);
    lfo.stop(time + dur + 0.1);
  }

  const filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(3500, time);
  filter.frequency.exponentialRampToValueAtTime(1100, time + 0.35);
  const gain = c.createGain();
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.exponentialRampToValueAtTime(volume, time + 0.005);
  gain.gain.exponentialRampToValueAtTime(volume * 0.35, time + Math.max(0.05, dur * 0.9));
  gain.gain.linearRampToValueAtTime(0, time + dur + 0.05);

  osc.connect(filter).connect(gain).connect(out);
  osc.start(time);
  osc.stop(time + dur + 0.1);
}

// ---------- Scheduling ----------

/**
 * Lookahead step sequencer. A setInterval wakes up every 25 ms and schedules any
 * steps that fall in the next 150 ms on the audio clock. stepSeconds(step) can change
 * between steps, so tempo and swing can be live.
 */
export class StepLoop {
  constructor(stepSeconds, onStep) {
    this.stepSeconds = stepSeconds;
    this.onStep = onStep;
    this.timer = null;
  }

  start(at = getCtx().currentTime + 0.1) {
    this.stop();
    this.step = 0;
    this.next = at;
    this.timer = setInterval(() => this.tick(), 25);
    this.tick();
  }

  tick() {
    const horizon = getCtx().currentTime + 0.15;
    while (this.next < horizon) {
      this.onStep(this.step, this.next);
      this.next += this.stepSeconds(this.step);
      this.step++;
    }
  }

  stop() {
    clearInterval(this.timer);
    this.timer = null;
  }

  get running() {
    return this.timer !== null;
  }
}

/** Run a UI update when the audio clock reaches `time` (visual only; sound is already scheduled). */
export function atAudioTime(time, fn) {
  return setTimeout(fn, Math.max(0, (time - getCtx().currentTime) * 1000));
}
