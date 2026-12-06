/**
 * Renders one sample line with several Kokoro voices so they can be compared.
 * Kokoro (Apache-2.0) runs locally on the CPU, so there is no quota.
 *   node scripts/kokoro-audition.mjs
 */
import { mkdirSync } from "node:fs";
import { KokoroTTS } from "kokoro-js";

const LINE =
  "This message looks real. Your bank's name, a deadline, a link. SecondLook shows you every trick inside it, in plain words, before you tap.";
const VOICES = (process.env.VOICES ?? "af_heart,af_bella,af_nicole,am_michael,am_fenrir,bf_emma,bm_george,bm_fable").split(",");

mkdirSync("out/audition", { recursive: true });
const tts = await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", { dtype: "fp32", device: "cpu" });
for (const voice of VOICES) {
  const t = Date.now();
  const audio = await tts.generate(LINE, { voice, speed: 1 });
  await audio.save(`out/audition/${voice}.wav`);
  console.log(voice, `${((Date.now() - t) / 1000).toFixed(1)}s`);
}
