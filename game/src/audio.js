// Four-Season Acres: every sound is a tiny synthesised WebAudio blip.
// No audio files, no network; a headless browser just never hears them.
let context = null;
let muted = false;

function audioContext() {
  if (context) return context;
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
  } catch {
    context = null;
  }
  return context;
}

function blip(freq, at, dur, type, vol) {
  const ctx = audioContext();
  if (!ctx || muted) return;
  try {
    if (ctx.state === 'suspended') void ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime + at);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime + at);
    gain.gain.exponentialRampToValueAtTime(vol, ctx.currentTime + at + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime + at);
    osc.stop(ctx.currentTime + at + dur + 0.05);
  } catch {
    // Sound is garnish; a failure here must never break the game.
  }
}

export const sfx = {
  plant() { blip(220, 0, 0.12, 'triangle', 0.12); blip(330, 0.05, 0.12, 'triangle', 0.1); },
  water() { blip(520, 0, 0.1, 'sine', 0.09); blip(660, 0.07, 0.12, 'sine', 0.08); blip(780, 0.14, 0.1, 'sine', 0.07); },
  harvest() { blip(523, 0, 0.1, 'triangle', 0.12); blip(659, 0.06, 0.1, 'triangle', 0.12); blip(784, 0.12, 0.16, 'triangle', 0.12); },
  coin() { blip(988, 0, 0.09, 'sine', 0.1); blip(1319, 0.07, 0.14, 'sine', 0.1); },
  error() { blip(140, 0, 0.15, 'square', 0.06); },
  squash() { blip(180, 0, 0.08, 'square', 0.09); blip(90, 0.05, 0.1, 'square', 0.08); },
  bee() { blip(880, 0, 0.08, 'sine', 0.05); blip(1175, 0.08, 0.12, 'sine', 0.05); },
  dayEnd() { blip(392, 0, 0.12, 'triangle', 0.1); blip(523, 0.1, 0.18, 'triangle', 0.1); },
  season() { blip(523, 0, 0.12, 'triangle', 0.1); blip(659, 0.1, 0.12, 'triangle', 0.1); blip(784, 0.2, 0.2, 'triangle', 0.1); },
};

export function toggleMute() {
  muted = !muted;
  return muted;
}
export function isMuted() {
  return muted;
}
