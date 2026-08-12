// Tiny synthesized sound helper — no audio files. Self-contained WebAudio blips
// so the pet game stays fully asset-free like the rest of the project.

let ctx: AudioContext | null = null;
let enabled = true;

export function setSound(on: boolean) {
  enabled = on;
}

export function unlockAudio() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    } catch {
      ctx = null;
    }
  }
  if (ctx?.state === 'suspended') void ctx.resume();
}

function blip(freq: number, dur = 0.14, type: OscillatorType = 'sine', gain = 0.06) {
  if (!enabled || !ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

/** A cluster of ascending notes. */
function arp(freqs: number[], step = 0.08, type: OscillatorType = 'sine') {
  freqs.forEach((f, i) => setTimeout(() => blip(f, 0.16, type), i * step * 1000));
}

export const sfx = {
  tap: () => blip(520, 0.1, 'sine', 0.05),
  happy: () => arp([523, 659, 784], 0.07, 'triangle'),
  eat: () => {
    blip(300, 0.08, 'sine', 0.05);
    setTimeout(() => blip(360, 0.08, 'sine', 0.05), 90);
  },
  pat: () => blip(660, 0.09, 'sine', 0.045),
  coin: () => arp([784, 1046], 0.06, 'square'),
  gift: () => arp([523, 659, 784, 1046], 0.08, 'triangle'),
  sleep: () => blip(220, 0.4, 'sine', 0.04),
  level: () => arp([523, 659, 784, 1046, 1318], 0.09, 'triangle'),
  pop: () => blip(880, 0.07, 'square', 0.05),
  sad: () => {
    blip(392, 0.16, 'sine', 0.05);
    setTimeout(() => blip(294, 0.22, 'sine', 0.05), 140);
  },
};
