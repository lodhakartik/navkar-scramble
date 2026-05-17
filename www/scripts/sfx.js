// Web Audio synthesized sound effects. No MP3 files.
//
// API: setMuted(bool), click(), ding(), buzz(), chime(), unlock()
// The AudioContext is lazily created and resumed on the first user gesture.

let ctx = null;
let muted = false;

function ensureCtx() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  try { ctx = new AC(); } catch { ctx = null; }
  return ctx;
}

export function setMuted(v) { muted = !!v; }
export function isMuted() { return muted; }

export async function unlock() {
  const c = ensureCtx();
  if (!c) return;
  if (c.state === "suspended") {
    try { await c.resume(); } catch {}
  }
}

function tone({ freq, duration, type = "sine", gain = 0.18, attack = 0.005, release = 0.08, startAt = 0 }) {
  const c = ensureCtx();
  if (!c || muted) return;
  const t0 = c.currentTime + startAt;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + attack);
  g.gain.setValueAtTime(gain, t0 + Math.max(attack, duration - release));
  g.gain.linearRampToValueAtTime(0, t0 + duration);
  osc.connect(g).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

export function click() {
  // Short bright tick — tile pickup.
  tone({ freq: 880, duration: 0.05, type: "sine", gain: 0.10 });
}

export function ding() {
  // Two-tone bell — correct drop. C5 -> E5.
  tone({ freq: 523.25, duration: 0.20, type: "sine", gain: 0.14, release: 0.14 });
  tone({ freq: 659.25, duration: 0.24, type: "sine", gain: 0.12, release: 0.18, startAt: 0.04 });
}

export function buzz() {
  // Low soft buzz — wrong drop. Sawtooth filtered short.
  tone({ freq: 180, duration: 0.15, type: "sawtooth", gain: 0.08, attack: 0.01, release: 0.06 });
  tone({ freq: 140, duration: 0.15, type: "sawtooth", gain: 0.06, attack: 0.01, release: 0.06, startAt: 0.02 });
}

export function chime() {
  // Three-tone arpeggio — level complete. C5 -> E5 -> G5.
  tone({ freq: 523.25, duration: 0.30, type: "sine", gain: 0.16, release: 0.20 });
  tone({ freq: 659.25, duration: 0.32, type: "sine", gain: 0.15, release: 0.22, startAt: 0.12 });
  tone({ freq: 783.99, duration: 0.50, type: "sine", gain: 0.18, release: 0.36, startAt: 0.26 });
}

export function bell() {
  // Long temple-bell-ish tone — final level. Layered partials.
  tone({ freq: 392.00, duration: 1.6, type: "sine",     gain: 0.20, attack: 0.01, release: 1.4 });
  tone({ freq: 587.33, duration: 1.4, type: "sine",     gain: 0.10, attack: 0.01, release: 1.3, startAt: 0.02 });
  tone({ freq: 783.99, duration: 1.2, type: "triangle", gain: 0.06, attack: 0.02, release: 1.0, startAt: 0.05 });
}
