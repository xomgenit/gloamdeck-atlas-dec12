// WebAudio synth: no audio files, every sound is a few oscillators.
// M toggles mute. Context is created lazily on first user gesture.
let ctx = null;
let muted = false;
export function isMuted() { return muted; }
export function toggleMute() { muted = !muted; return muted; }

function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t = a.currentTime + delay;
  const osc = a.createOscillator(), gain = a.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain).connect(a.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}
export const sfx = {
  click: () => tone(660, 0.06, 'triangle', 0.06),
  card: () => { tone(520, 0.09, 'triangle', 0.1, 780); },
  attack: () => tone(220, 0.16, 'sawtooth', 0.1, 70),
  block: () => tone(180, 0.14, 'square', 0.06, 120),
  hurt: () => tone(160, 0.2, 'sawtooth', 0.12, 60),
  heal: () => { tone(523, 0.14, 'sine', 0.1); tone(784, 0.18, 'sine', 0.1, null, 0.09); },
  coin: () => { tone(988, 0.08, 'square', 0.05); tone(1319, 0.14, 'square', 0.05, null, 0.07); },
  draft: () => { tone(587, 0.12, 'triangle', 0.1); tone(880, 0.16, 'triangle', 0.1, null, 0.1); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.12, null, i * 0.13)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'triangle', 0.12, null, i * 0.18)),
  turn: () => tone(440, 0.08, 'triangle', 0.07),
};
