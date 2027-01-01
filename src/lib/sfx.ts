/** Звуковые эффекты на Web Audio API — без внешних mp3. */

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'triangle', vol = 0.2): void {
  const c = audio();
  if (!c) return;
  const t0 = c.currentTime + start;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(start: number, dur: number, freqFrom: number, freqTo: number, vol = 0.25): void {
  const c = audio();
  if (!c) return;
  const t0 = c.currentTime + start;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = 1.2;
  filter.frequency.setValueAtTime(freqFrom, t0);
  filter.frequency.exponentialRampToValueAtTime(freqTo, t0 + dur);
  const gain = c.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(gain).connect(c.destination);
  src.start(t0);
  src.stop(t0 + dur + 0.05);
}

export function click(): void {
  tone(1400, 0, 0.05, 'square', 0.05);
}

export function fanfare(): void {
  [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.25, 'square', 0.07));
  tone(1047, 0.5, 0.7, 'triangle', 0.15);
  tone(784, 0.5, 0.7, 'triangle', 0.1);
}

export function buzz(): void {
  tone(140, 0, 0.45, 'sawtooth', 0.11);
  tone(116, 0.05, 0.45, 'square', 0.05);
}

export function laugh(): void {
  for (let i = 0; i < 9; i++) tone(320 + (i % 2) * 120, i * 0.1, 0.09, 'sawtooth', 0.07);
}

export function firework(): void {
  for (let i = 0; i < 5; i++) {
    noise(i * 0.22, 0.6, 2500, 400, 0.18);
    tone(600 + Math.random() * 900, i * 0.22 + 0.05, 0.5, 'sine', 0.06);
  }
}

export function whoosh(): void {
  noise(0, 0.7, 400, 4000, 0.3);
}
