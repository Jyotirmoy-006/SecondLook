/**
 * Generates the narration with Gemini text-to-speech, one WAV per scene.
 * Each take is transcribed by a second Gemini model and compared with the
 * script word by word; takes that miss or add words are re-recorded.
 * Writes public/voice/manifest.json with the duration of every scene.
 *
 *   GEMINI_API_KEY=... node scripts/voiceover.mjs
 *   Optional: TTS_MODEL, TTS_VOICE, ONLY=hook,end
 *
 * The voice is an Indian English narrator from Gemini's voice library, picked
 * with scripts/audition.mjs. The text is sent as a verbatim transcript (Gemini
 * 3.8 TTS reads any instructions aloud, so there are none).
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { audioFromResponse, critique, generate, tidyWav, wavDurationSeconds } from "./gemini.mjs";
import { wordAccuracy } from "./words.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "public", "voice");
mkdirSync(outDir, { recursive: true });

const TTS_MODEL = process.env.TTS_MODEL ?? "gemini-3.8-flash-lite-tts";
const VOICE = process.env.TTS_VOICE ?? "en-in-podcaster-1";
const REVIEW_MODEL = process.env.REVIEW_MODEL ?? "gemini-3.5-flash-lite";
const MAX_TAKES = 2;
const MIN_ACCURACY = 0.92;

const source = readFileSync(join(root, "src", "script.ts"), "utf8");
const scenes = [...source.matchAll(/id: "([a-z]+)",\s*minSeconds: [\d.]+,\s*line:\s*"([^"]+)"/g)].map((m) => ({ id: m[1], line: m[2] }));
if (scenes.length === 0) throw new Error("No scenes found in src/script.ts");
const only = process.env.ONLY?.split(",");

const manifestPath = join(outDir, "manifest.json");
let manifest = { engine: "gemini", model: TTS_MODEL, voice: VOICE, durations: {} };
try {
  const prev = JSON.parse(readFileSync(manifestPath, "utf8"));
  if (prev.voice === VOICE) manifest.durations = prev.durations ?? {};
} catch {
  // first run
}

/** "A.I." reads well aloud but transcribes as "AI". */
const spoken = (s) => s.replace(/A\.I\./g, "AI").replace(/SecondLook/g, "second look").replace(/\.\.\./g, " ");

for (const scene of scenes) {
  if (only && !only.includes(scene.id)) continue;
  let best = { accuracy: -1, wav: null };
  for (let take = 1; take <= MAX_TAKES; take += 1) {
    const body = await generate(TTS_MODEL, {
      contents: [{ parts: [{ text: scene.line }] }],
      generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE } } } },
    });
    const wav = tidyWav(audioFromResponse(body));
    const heard = await critique(REVIEW_MODEL, "audio/wav", wav, "Transcribe this audio verbatim. Output only the words spoken.");
    const accuracy = wordAccuracy(spoken(scene.line), heard);
    console.log(`${scene.id.padEnd(8)} take ${take}: ${wavDurationSeconds(wav).toFixed(1)}s, word match ${accuracy.toFixed(2)}`);
    if (accuracy > best.accuracy) best = { accuracy, wav };
    if (accuracy >= MIN_ACCURACY) break;
  }
  writeFileSync(join(outDir, `${scene.id}.wav`), best.wav);
  manifest.durations[scene.id] = Math.round(wavDurationSeconds(best.wav) * 100) / 100;
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
}
console.log("durations:", manifest.durations);
