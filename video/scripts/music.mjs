/**
 * Synthesises an original, royalty-free background track (public/music.wav):
 * a warm pad, a soft plucked arpeggio and a quiet pulse, so the video needs no
 * licensed music. Length follows the voiceover manifest.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const manifestPath = join(root, "public", "voice", "manifest.json");
const seconds = existsSync(manifestPath)
  ? Object.values(JSON.parse(readFileSync(manifestPath, "utf8")).durations).reduce((a, b) => a + Math.max(b + 1.2, 6), 0) + 2
  : 75;

const SR = 44100;
const BPM = 88;
const beat = 60 / BPM;
const n = Math.ceil(seconds * SR);
const L = new Float32Array(n);
const R = new Float32Array(n);

const midi = (m) => 440 * 2 ** ((m - 69) / 12);
// Am – F – C – G, two bars each; the progression darkens to D minor once (tension) then resolves.
const chords = [
  [57, 60, 64], [53, 57, 60], [48, 55, 64], [55, 59, 62],
  [57, 60, 64], [53, 57, 60], [50, 53, 57], [55, 59, 62],
];
const barLen = beat * 4;
const chordLen = barLen * 2;

function addTone(start, dur, freq, amp, { attack = 0.01, release = 0.3, shape = "sine", pan = 0 } = {}) {
  const s0 = Math.floor(start * SR);
  const len = Math.floor((dur + release) * SR);
  const gl = amp * Math.cos(((pan + 1) * Math.PI) / 4);
  const gr = amp * Math.sin(((pan + 1) * Math.PI) / 4);
  for (let i = 0; i < len && s0 + i < n; i += 1) {
    const t = i / SR;
    const env = t < attack ? t / attack : t < dur ? 1 : Math.max(0, 1 - (t - dur) / release);
    const ph = 2 * Math.PI * freq * t;
    const v = shape === "tri" ? (2 / Math.PI) * Math.asin(Math.sin(ph)) : Math.sin(ph) + 0.18 * Math.sin(2 * ph);
    L[s0 + i] += v * env * gl;
    R[s0 + i] += v * env * gr;
  }
}

for (let c = 0, t = 0; t < seconds; c += 1, t += chordLen) {
  const chord = chords[c % chords.length];
  // Pad: detuned pairs, slow swell.
  for (const note of chord) {
    addTone(t, chordLen, midi(note), 0.045, { attack: 1.6, release: 1.4, pan: -0.4 });
    addTone(t, chordLen, midi(note) * 1.004, 0.045, { attack: 1.8, release: 1.4, pan: 0.4 });
  }
  addTone(t, chordLen, midi(chord[0] - 12), 0.06, { attack: 0.8, release: 1 });
  // Arpeggio: eighth notes after the intro.
  if (t > 6) {
    const arp = [...chord, chord[1] + 12, chord[2] + 12, chord[1] + 12];
    for (let k = 0; k < 16 && t + (k * beat) / 2 < seconds; k += 1) {
      addTone(t + (k * beat) / 2, 0.08, midi(arp[k % arp.length] + 12), 0.035, { attack: 0.004, release: 0.45, shape: "tri", pan: k % 2 ? 0.5 : -0.5 });
    }
  }
}

// Soft pulse on every beat after the logo reveal.
for (let b = 0; b * beat < seconds; b += 1) {
  const t = b * beat;
  if (t < 18) continue;
  const s0 = Math.floor(t * SR);
  for (let i = 0; i < SR * 0.25 && s0 + i < n; i += 1) {
    const tt = i / SR;
    const v = Math.sin(2 * Math.PI * (55 + 60 * Math.exp(-tt * 30)) * tt) * Math.exp(-tt * 14) * 0.12;
    L[s0 + i] += v;
    R[s0 + i] += v;
  }
}

// Fade in/out and normalise.
let peak = 0;
for (let i = 0; i < n; i += 1) {
  const t = i / SR;
  const fade = Math.min(1, t / 2, (seconds - t) / 3);
  L[i] *= Math.max(0, fade);
  R[i] *= Math.max(0, fade);
  peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
}
const gain = 0.8 / (peak || 1);

const data = Buffer.alloc(n * 4);
for (let i = 0; i < n; i += 1) {
  data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * gain)) * 32767), i * 4);
  data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] * gain)) * 32767), i * 4 + 2);
}
const header = Buffer.alloc(44);
header.write("RIFF", 0);
header.writeUInt32LE(36 + data.length, 4);
header.write("WAVEfmt ", 8);
header.writeUInt32LE(16, 16);
header.writeUInt16LE(1, 20);
header.writeUInt16LE(2, 22);
header.writeUInt32LE(SR, 24);
header.writeUInt32LE(SR * 4, 28);
header.writeUInt16LE(4, 32);
header.writeUInt16LE(16, 34);
header.write("data", 36);
header.writeUInt32LE(data.length, 40);
writeFileSync(join(root, "public", "music.wav"), Buffer.concat([header, data]));
console.log(`music.wav written (${seconds.toFixed(1)}s)`);
