/** Small helpers for calling the Gemini API from the video scripts. */
const BASE = "https://generativelanguage.googleapis.com/v1beta/models";

export function apiKey() {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("Set GEMINI_API_KEY (free key from https://aistudio.google.com/apikey)");
  return key;
}

export async function generate(model, body, { retries = 6 } = {}) {
  for (let attempt = 0; ; attempt += 1) {
    const res = await fetch(`${BASE}/${model}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": apiKey() },
      body: JSON.stringify(body),
    });
    if (res.ok) return res.json();
    const text = await res.text();
    if ((res.status === 429 || res.status >= 500) && attempt < retries) {
      const wait = 15000 * (attempt + 1);
      console.warn(`${model} ${res.status}, retrying in ${wait / 1000}s`);
      await new Promise((r) => setTimeout(r, wait));
      continue;
    }
    throw new Error(`${model} ${res.status}: ${text.slice(0, 300)}`);
  }
}

/** Wraps raw 16-bit PCM in a WAV header. */
export function pcmToWav(pcm, sampleRate = 24000, channels = 1) {
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVEfmt ", 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * channels * 2, 28);
  header.writeUInt16LE(channels * 2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

/** Returns a WAV buffer from a TTS response (handles both WAV and raw PCM replies). */
export function audioFromResponse(body) {
  const part = body.candidates?.[0]?.content?.parts?.find((p) => p.inlineData);
  if (!part) throw new Error("No audio in response");
  const buf = Buffer.from(part.inlineData.data, "base64");
  if (buf.toString("ascii", 0, 4) === "RIFF") return buf;
  const rate = Number(/rate=(\d+)/.exec(part.inlineData.mimeType ?? "")?.[1] ?? 24000);
  return pcmToWav(buf, rate);
}

export function wavDurationSeconds(buf) {
  let offset = 12;
  let byteRate = 0;
  let dataSize = 0;
  while (offset + 8 <= buf.length) {
    const id = buf.toString("ascii", offset, offset + 4);
    const size = buf.readUInt32LE(offset + 4);
    if (id === "fmt ") byteRate = buf.readUInt32LE(offset + 16);
    if (id === "data") {
      dataSize = Math.min(size, buf.length - offset - 8);
      break;
    }
    offset += 8 + size + (size % 2);
  }
  return byteRate ? dataSize / byteRate : 0;
}

/**
 * Trims leading/trailing silence from a 16-bit mono WAV and shortens any internal
 * pause longer than maxGap seconds. Gemini TTS sometimes pads takes with long silence.
 */
export function tidyWav(buf, { threshold = 0.02, pad = 0.12, maxGap = 0.7 } = {}) {
  const rate = buf.readUInt32LE(24);
  let offset = 12;
  let dataStart = 44;
  let dataLen = buf.length - 44;
  while (offset + 8 <= buf.length) {
    const id = buf.toString("ascii", offset, offset + 4);
    const size = buf.readUInt32LE(offset + 4);
    if (id === "data") {
      dataStart = offset + 8;
      dataLen = Math.min(size, buf.length - dataStart);
      break;
    }
    offset += 8 + size + (size % 2);
  }
  const n = Math.floor(dataLen / 2);
  const samples = new Int16Array(n);
  for (let i = 0; i < n; i += 1) samples[i] = buf.readInt16LE(dataStart + i * 2);

  // Loudness per 10 ms window.
  const win = Math.floor(rate / 100);
  const loud = [];
  for (let w = 0; w * win < n; w += 1) {
    let peak = 0;
    for (let i = w * win; i < Math.min(n, (w + 1) * win); i += 1) peak = Math.max(peak, Math.abs(samples[i]) / 32768);
    loud.push(peak > threshold);
  }
  const first = loud.indexOf(true);
  const last = loud.lastIndexOf(true);
  if (first < 0) return buf;

  const keep = [];
  const padW = Math.round(pad * 100);
  const gapW = Math.round(maxGap * 100);
  let silentRun = 0;
  for (let w = Math.max(0, first - padW); w <= Math.min(loud.length - 1, last + padW); w += 1) {
    if (loud[w]) silentRun = 0;
    else silentRun += 1;
    if (silentRun <= gapW) keep.push(w);
  }
  const out = Buffer.alloc(keep.length * win * 2);
  let o = 0;
  for (const w of keep) {
    for (let i = w * win; i < Math.min(n, (w + 1) * win); i += 1) {
      out.writeInt16LE(samples[i], o);
      o += 2;
    }
  }
  return pcmToWav(out.subarray(0, o), rate, 1);
}

/** Asks a Gemini model to critique media (audio or video). */
export async function critique(model, mimeType, data, prompt) {
  const body = await generate(model, {
    contents: [{ parts: [{ inlineData: { mimeType, data: data.toString("base64") } }, { text: prompt }] }],
  });
  return body.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
}
