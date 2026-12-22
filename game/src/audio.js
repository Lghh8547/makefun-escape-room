// audio.js — tiny WebAudio bleeps, generated in code, no sound files.
// Created lazily on the first user gesture so browsers allow it.
let context = null;
let muted = false;

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function ensureContext() {
  if (context) return context;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    context = new AudioContext();
  } catch {
    context = null;
  }
  return context;
}

function tone(freq, startAt, duration, type = 'sine', volume = 0.12) {
  const ctx = ensureContext();
  if (!ctx || muted) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, ctx.currentTime + startAt);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + startAt + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(ctx.currentTime + startAt);
    osc.stop(ctx.currentTime + startAt + duration);
  } catch {
    // Audio is decoration; a failure must never break the game.
  }
}

export const sfx = {
  click() { tone(660, 0, 0.07, 'triangle', 0.08); },
  tick() { tone(440, 0, 0.05, 'square', 0.05); },
  error() { tone(160, 0, 0.18, 'sawtooth', 0.08); tone(120, 0.12, 0.22, 'sawtooth', 0.08); },
  unlock() { tone(523, 0, 0.12); tone(659, 0.1, 0.12); tone(784, 0.2, 0.2); },
  door() { tone(220, 0, 0.3, 'triangle', 0.1); tone(330, 0.25, 0.4, 'triangle', 0.1); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.14, 0.3)); },
};
