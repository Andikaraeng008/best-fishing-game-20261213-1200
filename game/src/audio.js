// Synthesized Web Audio: every sound is an oscillator, no asset files,
// no network. The context wakes on the first key or click (autoplay rules).
let ctx = null;
let muted = false;

export function wakeAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}
export function toggleMute() { muted = !muted; return muted; }
export const isMuted = () => muted;

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  cast: () => { tone(520, 0.28, 'sine', 0.08, 140); tone(190, 0.2, 'triangle', 0.1, 70, 0.16); },
  splash: () => tone(300, 0.16, 'triangle', 0.07, 90),
  bite: () => { tone(1180, 0.12, 'square', 0.06); tone(1560, 0.16, 'square', 0.06, null, 0.1); },
  hook: () => tone(240, 0.18, 'sawtooth', 0.09, 520),
  reel: () => tone(880, 0.05, 'square', 0.025),
  surge: () => tone(160, 0.3, 'sawtooth', 0.07, 90),
  snap: () => { tone(1400, 0.1, 'square', 0.09, 200); tone(180, 0.3, 'triangle', 0.1, 60, 0.05); },
  sting: () => tone(980, 0.22, 'sawtooth', 0.08, 420),
  caught: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.11, null, i * 0.09)),
  coin: () => { tone(1320, 0.09, 'square', 0.05); tone(1760, 0.14, 'square', 0.05, null, 0.07); },
  denied: () => tone(220, 0.18, 'square', 0.06, 170),
  dayEnd: () => [392, 523, 659].forEach((f, i) => tone(f, 0.3, 'sine', 0.1, null, i * 0.14)),
};
