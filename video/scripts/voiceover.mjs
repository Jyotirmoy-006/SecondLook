/**
 * Generates one voiceover WAV per scene into public/voice/ and a manifest with
 * durations that the video uses for timing.
 *
 *  - With GEMINI_API_KEY set: uses Gemini text-to-speech (TTS_MODEL, TTS_VOICE).
 *  - Otherwise (Windows): uses the built-in offline System.Speech voice.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "public", "voice");
mkdirSync(outDir, { recursive: true });

// Read the lines from src/script.ts without a TypeScript toolchain.
const source = readFileSync(join(root, "src", "script.ts"), "utf8");
const scenes = [...source.matchAll(/id: "([a-z]+)",\s*minSeconds: [\d.]+,\s*line:\s*"([^"]+)"/g)].map((m) => ({ id: m[1], line: m[2] }));
if (scenes.length === 0) throw new Error("No scenes found in src/script.ts");

function wavDurationSeconds(buf) {
  // Walk RIFF chunks to find "fmt " and "data".
  let offset = 12;
  let byteRate = 0;
  let dataSize = 0;
  while (offset + 8 <= buf.length) {
    const id = buf.toString("ascii", offset, offset + 4);
    const size = buf.readUInt32LE(offset + 4);
    if (id === "fmt ") byteRate = buf.readUInt32LE(offset + 16);
    if (id === "data") dataSize = size;
    offset += 8 + size + (size % 2);
  }
  return byteRate ? dataSize / byteRate : 0;
}

function pcmToWav(pcm, sampleRate = 24000, channels = 1, bits = 16) {
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE((sampleRate * channels * bits) / 8, 28);
  header.writeUInt16LE((channels * bits) / 8, 32);
  header.writeUInt16LE(bits, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

async function gemini(line, file) {
  const model = process.env.TTS_MODEL ?? "gemini-3.8-flash-lite-tts";
  const voice = process.env.TTS_VOICE ?? "Kore";
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
    body: JSON.stringify({
      contents: [{ parts: [{ text: `Say warmly and clearly, like a calm, trustworthy Indian narrator in a short public-safety advert: ${line}` }] }],
      generationConfig: {
        responseModalities: ["AUDIO"],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } },
      },
    }),
  });
  if (!res.ok) throw new Error(`Gemini TTS ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const body = await res.json();
  const data = body.candidates?.[0]?.content?.parts?.find((p) => p.inlineData)?.inlineData?.data;
  if (!data) throw new Error("Gemini TTS returned no audio");
  writeFileSync(file, pcmToWav(Buffer.from(data, "base64")));
}

function windows(line, file) {
  const ps = `Add-Type -AssemblyName System.Speech
$s = New-Object System.Speech.Synthesis.SpeechSynthesizer
$v = $s.GetInstalledVoices() | Where-Object { $_.VoiceInfo.Culture.Name -eq 'en-IN' } | Select-Object -First 1
if (-not $v) { $v = $s.GetInstalledVoices() | Where-Object { $_.VoiceInfo.Gender -eq 'Female' } | Select-Object -First 1 }
if ($v) { $s.SelectVoice($v.VoiceInfo.Name) }
$s.Rate = -1
$s.SetOutputToWaveFile($env:SECONDLOOK_OUT)
$s.Speak($env:SECONDLOOK_LINE)
$s.Dispose()`;
  execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", ps], {
    env: { ...process.env, SECONDLOOK_OUT: file, SECONDLOOK_LINE: line },
    stdio: "inherit",
  });
}

const manifest = {};
let engine = process.env.GEMINI_API_KEY ? "gemini" : "windows";
for (const scene of scenes) {
  const file = join(outDir, `${scene.id}.wav`);
  if (engine === "gemini") {
    try {
      await gemini(scene.line, file);
    } catch (e) {
      console.warn(`Gemini TTS failed (${e.message}); using the Windows voice instead.`);
      engine = "windows";
    }
  }
  if (engine === "windows") windows(scene.line, file);
  manifest[scene.id] = Math.round(wavDurationSeconds(readFileSync(file)) * 100) / 100;
  console.log(`${scene.id.padEnd(8)} ${manifest[scene.id]}s`);
}
writeFileSync(join(outDir, "manifest.json"), JSON.stringify({ engine, durations: manifest }, null, 2));
console.log(`Voiceover written with ${engine} voice.`);
