// A tiny WebAudio synth for garden sounds: no files, everything is an oscillator.
// The context is created on the first player gesture and every call is guarded, so a
// browser without audio (or with it blocked) just plays silent.

let context = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMuted() {
  muted = !muted;
  return muted;
}

function ensureContext() {
  if (context) return context;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    context = new AudioContext();
  } catch {
    return null;
  }
  return context;
}

export function unlockAudio() {
  const ctx = ensureContext();
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
}

function tone(freq, seconds, type, gainValue, when) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  try {
    const start = ctx.currentTime + (when || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainValue || 0.12, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  } catch {
    // Sound is garnish: never let it break the game.
  }
}

export function playPlant() {
  tone(220, 0.12, 'triangle', 0.1);
  tone(330, 0.1, 'triangle', 0.07, 0.05);
}

export function playWater() {
  tone(620, 0.18, 'sine', 0.07);
  tone(420, 0.22, 'sine', 0.06, 0.08);
}

export function playHarvest() {
  tone(880, 0.09, 'triangle', 0.1);
  tone(1318, 0.14, 'triangle', 0.1, 0.07);
}

export function playDay() {
  tone(523, 0.14, 'sine', 0.09);
  tone(659, 0.2, 'sine', 0.09, 0.1);
}

export function playDenied() {
  tone(160, 0.16, 'square', 0.05);
}

export function playOver() {
  tone(523, 0.18, 'triangle', 0.1);
  tone(659, 0.18, 'triangle', 0.1, 0.12);
  tone(784, 0.3, 'triangle', 0.1, 0.24);
}
