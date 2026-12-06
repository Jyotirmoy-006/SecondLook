/**
 * Asks a Gemini audio-capable text model to transcribe and rate each audition take.
 *   node scripts/rate-voices.mjs   (needs GEMINI_API_KEY)
 */
import { readdirSync, readFileSync } from "node:fs";
import { critique } from "./gemini.mjs";
import { wordAccuracy } from "./words.mjs";

const MODEL = process.env.REVIEW_MODEL ?? "gemini-3.5-flash-lite";
const SCRIPT =
  "This message looks real. Your bank's name, a deadline, a link. SecondLook shows you every trick inside it, in plain words, before you tap.";
const PROMPT = `You are a casting director for a premium product commercial. Listen to this voiceover take.
Reply with JSON only: {"transcript": string, "naturalness": 1-10, "warmth": 1-10, "artifacts": string, "verdict": string}.
naturalness 10 = indistinguishable from a professional human voice actor; penalise robotic prosody, odd stress, glitches, clipped words.`;

const dir = process.env.DIR ?? "out/audition";
const rows = [];
for (const f of readdirSync(dir).filter((x) => x.endsWith(".wav"))) {
  try {
    const raw = await critique(MODEL, "audio/wav", readFileSync(`${dir}/${f}`).toString("base64"), PROMPT);
    const j = JSON.parse(String(raw).replace(/^```(?:json)?|```$/g, "").trim());
    rows.push({ voice: f.replace(".wav", ""), nat: j.naturalness, warm: j.warmth, acc: wordAccuracy(SCRIPT, j.transcript).toFixed(2), notes: j.artifacts });
  } catch (e) {
    rows.push({ voice: f, error: String(e).slice(0, 120) });
  }
}
rows.sort((a, b) => (b.nat ?? 0) + (b.warm ?? 0) - ((a.nat ?? 0) + (a.warm ?? 0)));
for (const r of rows) console.log(JSON.stringify(r));
