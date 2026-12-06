/**
 * Voice audition: renders one line in several voices, transcribes each take to
 * confirm the words, and asks a Gemini model to rate the delivery.
 * Usage: VOICES=a,b,c node scripts/audition.mjs
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { audioFromResponse, critique, generate, tidyWav, wavDurationSeconds } from "./gemini.mjs";
import { wordAccuracy } from "./words.mjs";

const TTS_MODEL = process.env.TTS_MODEL ?? "gemini-3.8-flash-lite-tts";
const REVIEW_MODEL = process.env.REVIEW_MODEL ?? "gemini-3.5-flash-lite";
const voices = (process.env.VOICES ?? "en-in-podcaster-1,en-in-storyteller-10,en-in-storyteller-7").split(",");
const line = "Messages like this reach millions of phones in India every day. And it only takes... one tap.";

mkdirSync("out/audition", { recursive: true });
for (const voice of voices) {
  const body = await generate(TTS_MODEL, {
    contents: [{ parts: [{ text: line }] }],
    generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } },
  });
  const wav = tidyWav(audioFromResponse(body));
  writeFileSync(join("out/audition", `${voice}.wav`), wav);
  const heard = await critique(REVIEW_MODEL, "audio/wav", wav, "Transcribe this audio verbatim. Output only the words spoken.");
  const rating = await critique(
    REVIEW_MODEL,
    "audio/wav",
    wav,
    "You are a harsh casting director for a TV advert in India. Rate this narrator 1-10 for sounding like a real human (not text-to-speech), warmth and pacing. Most TTS deserves 4-6. Reply: SCORE: <n> | <reason>",
  );
  console.log(`${voice.padEnd(22)} ${wavDurationSeconds(wav).toFixed(1)}s words=${wordAccuracy(line, heard).toFixed(2)} ${rating.trim().slice(0, 150)}`);
}
