/**
 * Writes out/secondlook-demo.srt with the same timing as the burned-in captions.
 * Mirrors sceneFrames()/chunkTimes() in src/SecondLookAd.tsx and src/captions.tsx.
 */
import { readFileSync, writeFileSync } from "node:fs";

const FPS = 30, TRANSITION = 12, VOICE_DELAY = 8;
const src = readFileSync("src/script.ts", "utf8");
const scenes = [...src.matchAll(/id: "([a-z]+)",\s*minSeconds: ([\d.]+),\s*line:\s*"([^"]+)"/g)].map((m) => ({ id: m[1], min: Number(m[2]), line: m[3] }));
const dur = JSON.parse(readFileSync("public/voice/manifest.json", "utf8")).durations;

const display = (s) => s.replace(/Q\.R\./g, "QR").replace(/O\.T\.P\.s/g, "OTPs").replace(/U\.P\.I\./g, "UPI").replace(/A\.I\./g, "AI").replace(/nineteen thirty/g, "1930");
function chunks(line, max = 52) {
  const parts = display(line).match(/[^.!?,]+[.!?,]?/g)?.map((p) => p.trim()).filter(Boolean) ?? [line];
  const out = [];
  for (const p of parts) {
    const last = out[out.length - 1];
    if (last && last.length + p.length + 1 <= max && !/[.!?]$/.test(last)) out[out.length - 1] = `${last} ${p}`;
    else out.push(p);
  }
  return out;
}
const ts = (s) => {
  const ms = Math.round(s * 1000);
  const h = String(Math.floor(ms / 3600000)).padStart(2, "0");
  const m = String(Math.floor((ms % 3600000) / 60000)).padStart(2, "0");
  const sec = String(Math.floor((ms % 60000) / 1000)).padStart(2, "0");
  return `${h}:${m}:${sec},${String(ms % 1000).padStart(3, "0")}`;
};

let frame = 0, n = 0, out = "";
for (const s of scenes) {
  const len = Math.ceil(Math.max(s.min, (dur[s.id] ?? 0) + 1.1) * FPS);
  const base = (frame + VOICE_DELAY) / FPS;
  const cs = chunks(s.line);
  const total = cs.reduce((a, c) => a + c.length, 0);
  let t = 0;
  for (const [i, c] of cs.entries()) {
    const d = (c.length / total) * dur[s.id];
    const tail = i === cs.length - 1 ? 0.25 : 0; // linger only after the last chunk, so cues never overlap
    out += `${++n}\n${ts(base + t)} --> ${ts(base + t + d + tail)}\n${c}\n\n`;
    t += d;
  }
  frame += len - TRANSITION;
}
writeFileSync("out/secondlook-demo.srt", out);
console.log(`${n} captions written`);
