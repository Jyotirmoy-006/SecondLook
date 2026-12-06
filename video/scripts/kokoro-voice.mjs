/**
 * Narration with Kokoro-82M (Apache-2.0), run locally, so there is no quota.
 * One WAV per scene from src/script.ts, trimmed with tidyWav, plus
 * public/voice/manifest.json with each duration.
 *   node scripts/kokoro-voice.mjs   (optional: VOICE=am_fenrir SPEED=1 ONLY=hook,end)
 * The voice was picked with scripts/kokoro-audition.mjs and scripts/rate-voices.mjs.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { KokoroTTS } from "kokoro-js";
import { pcmToWav, tidyWav, wavDurationSeconds } from "./gemini.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "public", "voice");
mkdirSync(outDir, { recursive: true });
const VOICE = process.env.VOICE ?? "am_fenrir";
const SPEED = Number(process.env.SPEED ?? "1");
const only = process.env.ONLY?.split(",");

const source = readFileSync(join(root, "src", "script.ts"), "utf8");
const scenes = [...source.matchAll(/id: "([a-z]+)",\s*minSeconds: [\d.]+,\s*line:\s*"([^"]+)"/g)].map((m) => ({ id: m[1], line: m[2] }));
// Kokoro says "SecondLook" as one odd word; spacing it gives a natural "Second Look".
const spoken = (s) => s.replace(/SecondLook/g, "Second Look");

const manifestPath = join(outDir, "manifest.json");
const manifest = { engine: "kokoro", voice: VOICE, durations: {} };
if (existsSync(manifestPath)) {
  const prev = JSON.parse(readFileSync(manifestPath, "utf8"));
  if (prev.engine === "kokoro" && prev.voice === VOICE) manifest.durations = prev.durations ?? {};
}

const tts = await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", { dtype: "fp32", device: "cpu" });
for (const s of scenes) {
  if (only && !only.includes(s.id)) continue;
  const audio = await tts.generate(spoken(s.line), { voice: VOICE, speed: SPEED });
  // Kokoro returns float samples; the helpers expect 16-bit PCM.
  const pcm = Buffer.alloc(audio.audio.length * 2);
  audio.audio.forEach((v, i) => pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), i * 2));
  const wav = tidyWav(pcmToWav(pcm, audio.sampling_rate));
  writeFileSync(join(outDir, `${s.id}.wav`), wav);
  manifest.durations[s.id] = Math.round(wavDurationSeconds(wav) * 100) / 100;
  console.log(s.id, manifest.durations[s.id]);
}
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
