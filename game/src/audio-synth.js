// audio-synth.js — tiny WebAudio synth: shots, hits, misses, victory (no assets)
let ctx = null;
function ac() { if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } } return ctx; }
function tone(freq, dur, type = 'sine', vol = 0.12, slide = 0) {
  const a = ac(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), a.currentTime + dur);
  g.gain.setValueAtTime(vol, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
  o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + dur);
}
export const sfx = {
  select: () => tone(660, 0.07, 'triangle', 0.06),
  move: () => tone(330, 0.1, 'triangle', 0.07, 120),
  shoot: () => tone(900, 0.16, 'sawtooth', 0.08, -650),
  hit: () => { tone(160, 0.18, 'square', 0.12, -80); tone(80, 0.22, 'sine', 0.14); },
  crit: () => { tone(1200, 0.2, 'square', 0.1, -500); tone(160, 0.25, 'square', 0.13, -90); },
  miss: () => tone(500, 0.18, 'sine', 0.07, 350),
  heal: () => { tone(523, 0.15, 'sine', 0.09); setTimeout(() => tone(784, 0.2, 'sine', 0.09), 110); },
  push: () => tone(220, 0.2, 'square', 0.1, -120),
  victory: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.32, 'triangle', 0.12), i * 150)),
  defeat: () => [392, 330, 262].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.11), i * 220)),
};
