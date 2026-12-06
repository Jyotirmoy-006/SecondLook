/**
 * Composes an original background score (public/music.wav), so the video needs
 * no licensed music. Sections follow the scene timings from the voiceover manifest:
 *
 *   hook + problem   tense: low pad, sparse felt-piano, heartbeat pulse
 *   reveal           lift: swell into the key change, santoor-style arpeggio enters
 *   web → android    groove: tabla-style keherwa pattern, bass, arpeggio
 *   recover          calm: groove drops out, piano and pad
 *   end              resolve and fade
 *
 * Instruments are synthesised: Karplus-Strong plucked strings (santoor), additive
 * piano with per-partial decay, filtered detuned-saw pad, pitch-bent membrane
 * drums (tabla), all through a stereo Schroeder reverb.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const FPS = 30;
const SR = 44100;

// ── Timeline (mirrors sceneFrames() in src/SecondLookAd.tsx) ──────────────────────
const source = readFileSync(join(root, "src", "script.ts"), "utf8");
const scenes = [...source.matchAll(/id: "([a-z]+)",\s*minSeconds: ([\d.]+)/g)].map((m) => ({ id: m[1], min: Number(m[2]) }));
const manifestPath = join(root, "public", "voice", "manifest.json");
const durations = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, "utf8")).durations : {};
const TRANSITION = 12 / FPS; // must match TRANSITION_FRAMES in src/SecondLookAd.tsx
let t = 0;
const at = {};
for (const s of scenes) {
  const len = Math.ceil(Math.max(s.min, (durations[s.id] ?? 0) + 1.1) * FPS) / FPS;
  at[s.id] = { start: t, end: t + len };
  t += len - TRANSITION;
}
const TOTAL = t + TRANSITION + 0.5;
const N = Math.ceil(TOTAL * SR);
const L = new Float32Array(N);
const R = new Float32Array(N);

// ── Helpers ─────────────────────────────────────────────────────────────────────
const midi = (m) => 440 * 2 ** ((m - 69) / 12);
let seed = 7;
const rand = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff) * 2 - 1;

function mix(buf, start, gain, pan) {
  const s0 = Math.floor(start * SR);
  const gl = gain * Math.cos(((pan + 1) * Math.PI) / 4);
  const gr = gain * Math.sin(((pan + 1) * Math.PI) / 4);
  for (let i = 0; i < buf.length && s0 + i < N; i += 1) {
    if (s0 + i < 0) continue;
    L[s0 + i] += buf[i] * gl;
    R[s0 + i] += buf[i] * gr;
  }
}

/** Karplus-Strong plucked string: bright, metallic attack like a santoor. */
function pluck(freq, dur, brightness = 0.6) {
  const len = Math.floor(dur * SR);
  const period = Math.max(2, Math.round(SR / freq));
  const ring = new Float32Array(period);
  for (let i = 0; i < period; i += 1) ring[i] = rand() * (0.5 + 0.5 * brightness);
  const out = new Float32Array(len);
  let idx = 0;
  const decay = 0.996;
  for (let i = 0; i < len; i += 1) {
    const next = (idx + 1) % period;
    const v = ring[idx];
    ring[idx] = decay * (brightness * v + (1 - brightness) * 0.5 * (v + ring[next]));
    out[i] = v;
    idx = next;
  }
  // Short fade-out to avoid clicks.
  for (let i = Math.max(0, len - 400); i < len; i += 1) out[i] *= (len - i) / 400;
  return out;
}

/** Felt piano: harmonic partials with faster decay for higher partials and a soft hammer. */
function piano(freq, dur) {
  const len = Math.floor((dur + 1.5) * SR);
  const out = new Float32Array(len);
  const partials = [1, 0.45, 0.22, 0.12, 0.06, 0.03];
  for (let i = 0; i < len; i += 1) {
    const tt = i / SR;
    const attack = Math.min(1, tt / 0.006);
    const release = tt > dur ? Math.exp(-(tt - dur) * 4) : 1;
    let v = 0;
    partials.forEach((a, k) => {
      const f = freq * (k + 1) * (1 + 0.0004 * (k + 1) ** 2);
      v += a * Math.sin(2 * Math.PI * f * tt) * Math.exp(-tt * (0.9 + k * 1.1));
    });
    out[i] = v * attack * release;
  }
  return out;
}

/** Warm pad: detuned saws through a slowly opening one-pole low-pass filter. */
function pad(freqs, dur, open = 0.08) {
  const len = Math.floor((dur + 2) * SR);
  const out = new Float32Array(len);
  const phases = freqs.flatMap(() => [(rand() + 1) / 2, (rand() + 1) / 2]);
  let lp = 0;
  for (let i = 0; i < len; i += 1) {
    const tt = i / SR;
    let v = 0;
    freqs.forEach((f, k) => {
      for (let d = 0; d < 2; d += 1) {
        const idx = k * 2 + d;
        phases[idx] = (phases[idx] + (f * (d ? 1.006 : 0.994)) / SR) % 1;
        v += phases[idx] * 2 - 1;
      }
    });
    const cutoff = open * (0.6 + 0.4 * Math.sin(tt * 0.7));
    lp += cutoff * (v - lp);
    const env = Math.min(1, tt / 1.6) * (tt > dur ? Math.max(0, 1 - (tt - dur) / 2) : 1);
    out[i] = lp * env * 0.18;
  }
  return out;
}

/** Tabla-like strokes: "dha" (bass glide + ring), "na" (high ring), "ka" (dry slap). */
function drum(stroke) {
  const len = Math.floor(0.45 * SR);
  const out = new Float32Array(len);
  for (let i = 0; i < len; i += 1) {
    const tt = i / SR;
    let v = 0;
    if (stroke === "dha" || stroke === "ge") {
      const f = 90 + 70 * Math.exp(-tt * 9); // bayan pitch bend
      v += Math.sin(2 * Math.PI * f * tt) * Math.exp(-tt * 6) * 0.9;
    }
    if (stroke === "dha" || stroke === "na" || stroke === "tin") {
      const f = stroke === "tin" ? 520 : 410;
      v += (Math.sin(2 * Math.PI * f * tt) + 0.4 * Math.sin(2 * Math.PI * f * 2.02 * tt)) * Math.exp(-tt * 18) * 0.5;
    }
    if (stroke === "ka") v += rand() * Math.exp(-tt * 70) * 0.5;
    v += rand() * Math.exp(-tt * 120) * 0.15; // finger click
    out[i] = v;
  }
  return out;
}

// ── Score ───────────────────────────────────────────────────────────────────────
const BPM = 84;
const beat = 60 / BPM;
const bar = beat * 4;
// D major hopeful progression after the reveal; B minor colour before it.
const tense = [[47, 54, 59, 62], [43, 50, 55, 59]]; // Bm, G
const hopeful = [[50, 57, 62, 66], [47, 54, 59, 62], [43, 55, 59, 62], [45, 52, 57, 61]]; // D Bm G A

const reveal = at.reveal.start;
const grooveStart = at.paste.start;
const grooveEnd = at.recover.start;
const endStart = at.end.start;

// Pads and piano chords.
for (let b = 0; b * bar < TOTAL; b += 1) {
  const start = b * bar;
  const before = start < reveal - 0.01;
  const chord = before ? tense[b % 2] : hopeful[b % 4];
  const level = before ? 0.7 : start >= grooveEnd && start < endStart ? 0.8 : 1;
  mix(pad(chord.map(midi), bar, before ? 0.04 : 0.08), start, 0.55 * level, 0);
  // Piano: chord on the downbeat, a melody note on beat 3.
  chord.slice(1).forEach((n, k) => mix(piano(midi(n + 12), bar * 0.9), start + k * 0.012, 0.05 * level, -0.2 + k * 0.2));
  if (!before) mix(piano(midi(chord[3] + 12), beat * 1.5), start + beat * 2, 0.06 * level, 0.25);
  // Bass.
  if (start >= reveal) mix(piano(midi(chord[0] - 12), bar * 0.8), start, 0.11 * level, 0);
}

// Heartbeat pulse under the hook and problem.
for (let tt = 0.6; tt < reveal - 0.3; tt += 60 / 64) {
  mix(drum("ge"), tt, 0.35, 0);
  mix(drum("ge"), tt + 0.22, 0.2, 0);
}

// Reveal swell: rising filtered noise into the downbeat.
{
  const len = Math.floor(1.6 * SR);
  const sw = new Float32Array(len);
  let lp = 0;
  for (let i = 0; i < len; i += 1) {
    const p = i / len;
    lp += (0.02 + p * 0.3) * (rand() - lp);
    sw[i] = lp * p * p * 0.8;
  }
  mix(sw, reveal - 1.6, 0.5, 0);
}

// Santoor arpeggio from the reveal to the end.
for (let s = Math.ceil(reveal / (beat / 2)); s * (beat / 2) < TOTAL - 2; s += 1) {
  const tt = s * (beat / 2);
  const b = Math.floor(tt / bar);
  const chord = hopeful[b % 4];
  const pattern = [chord[1], chord[2], chord[3], chord[2] + 12, chord[3] + 12, chord[2] + 12, chord[3], chord[2]];
  const note = pattern[s % pattern.length] + 12;
  const calm = tt >= grooveEnd && tt < endStart;
  const gain = (calm ? 0.05 : 0.08) * (s % 2 ? 0.75 : 1);
  mix(pluck(midi(note), 1.2, 0.55), tt, gain, s % 2 ? 0.45 : -0.45);
  if (s % 8 === 0) mix(pluck(midi(note + 12), 0.6, 0.7), tt + 0.035, gain * 0.5, 0.1); // santoor double strike
}

// Keherwa groove (dha ge na ti | na ka dhi na) through the demo scenes.
const keherwa = ["dha", "ge", "na", "tin", "na", "ka", "dha", "na"];
for (let s = Math.ceil(grooveStart / (beat / 2)); s * (beat / 2) < grooveEnd; s += 1) {
  const tt = s * (beat / 2);
  const fadeIn = Math.min(1, (tt - grooveStart) / 2);
  mix(drum(keherwa[s % 8]), tt, 0.32 * fadeIn, s % 2 ? 0.15 : -0.1);
}

// ── Reverb (Schroeder: 4 combs + 2 all-passes per side) and master ─────────────
function reverb(input, offsets) {
  const out = new Float32Array(input.length);
  const combs = offsets.map((d) => ({ buf: new Float32Array(d), i: 0, fb: 0.78 }));
  for (let n = 0; n < input.length; n += 1) {
    let acc = 0;
    for (const c of combs) {
      const y = c.buf[c.i];
      c.buf[c.i] = input[n] + y * c.fb;
      c.i = (c.i + 1) % c.buf.length;
      acc += y;
    }
    out[n] = acc / combs.length;
  }
  for (const d of [556, 441]) {
    const buf = new Float32Array(d);
    let i = 0;
    for (let n = 0; n < out.length; n += 1) {
      const y = buf[i];
      const x = out[n];
      buf[i] = x + y * 0.5;
      out[n] = y - x * 0.5;
      i = (i + 1) % d;
    }
  }
  return out;
}
const wetL = reverb(L, [1557, 1617, 1491, 1422]);
const wetR = reverb(R, [1580, 1640, 1514, 1445]);

let peak = 0;
for (let i = 0; i < N; i += 1) {
  const tt = i / SR;
  const fade = Math.min(1, tt / 1.5, (TOTAL - tt) / 3);
  L[i] = (L[i] * 0.8 + wetL[i] * 0.45) * Math.max(0, fade);
  R[i] = (R[i] * 0.8 + wetR[i] * 0.45) * Math.max(0, fade);
  peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
}
const gain = 0.85 / (peak || 1);
const data = Buffer.alloc(N * 4);
for (let i = 0; i < N; i += 1) {
  // Gentle tanh limiter.
  data.writeInt16LE(Math.round(Math.tanh(L[i] * gain * 1.1) * 32767 * 0.9), i * 4);
  data.writeInt16LE(Math.round(Math.tanh(R[i] * gain * 1.1) * 32767 * 0.9), i * 4 + 2);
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
console.log(`music.wav written (${TOTAL.toFixed(1)}s); sections:`, Object.fromEntries(Object.entries(at).map(([k, v]) => [k, v.start.toFixed(1)])));
