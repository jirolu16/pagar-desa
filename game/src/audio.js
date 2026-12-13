// Synthesized sound: gamelan-ish plucks, drums, hits. No audio files.
let ctx = null;
export function ensureAudio() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', vol = 0.16, slide = 0, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol = 0.12, freq = 900, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f).connect(g).connect(ctx.destination); src.start(t);
}
export const sfx = {
  select: () => tone(660, 0.09, 'triangle', 0.12),
  move: () => { noise(0.12, 0.05, 500); tone(220, 0.1, 'sine', 0.05, 60); },
  sword: () => { noise(0.16, 0.16, 2600); tone(180, 0.14, 'square', 0.06, -90); },
  bow: () => { noise(0.2, 0.1, 1800); tone(900, 0.16, 'sine', 0.07, -500); },
  hit: () => { tone(120, 0.18, 'sine', 0.22, -60); noise(0.12, 0.14, 700); },
  miss: () => noise(0.18, 0.07, 3200),
  heal: () => [523, 659, 784].forEach((f, i) => tone(f, 0.24, 'sine', 0.11, 0, i * 0.09)),
  shield: () => tone(392, 0.3, 'triangle', 0.13, 180),
  poison: () => tone(300, 0.3, 'sawtooth', 0.06, -160),
  stun: () => { tone(1100, 0.2, 'square', 0.07, -700); },
  death: () => { tone(220, 0.4, 'triangle', 0.16, -140); noise(0.3, 0.1, 400); },
  horn: () => { tone(196, 0.5, 'sawtooth', 0.1); tone(294, 0.5, 'sawtooth', 0.08, 0, 0.05); },
  win: () => [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.42, 'triangle', 0.15, 0, i * 0.14)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.45, 'triangle', 0.14, 0, i * 0.18)),
  coin: () => { tone(1318, 0.12, 'square', 0.07); tone(1760, 0.2, 'square', 0.07, 0, 0.08); },
};
