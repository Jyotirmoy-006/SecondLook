import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { C, F } from "./theme";

/** How the narrator reads abbreviations, mapped back to how they're written. */
const display = (s: string) => s.replace(/Q\.R\./g, "QR").replace(/O\.T\.P\.s/g, "OTPs").replace(/U\.P\.I\./g, "UPI").replace(/A\.I\./g, "AI").replace(/nineteen thirty/g, "1930");

/** Splits a line into short caption chunks at sentence and clause breaks. */
export function chunks(line: string, max = 52): string[] {
  const parts = display(line).match(/[^.!?,]+[.!?,]?/g)?.map((p) => p.trim()).filter(Boolean) ?? [line];
  const out: string[] = [];
  for (const p of parts) {
    const last = out[out.length - 1];
    if (last && last.length + p.length + 1 <= max && !/[.!?]$/.test(last)) out[out.length - 1] = `${last} ${p}`;
    else out.push(p);
  }
  return out;
}

/** Chunk start/end in seconds, shared by out by length (narration speed is steady). */
export function chunkTimes(line: string, seconds: number): { text: string; start: number; end: number }[] {
  const cs = chunks(line);
  const total = cs.reduce((n, c) => n + c.length, 0);
  let t = 0;
  return cs.map((text) => {
    const len = (text.length / total) * seconds;
    const item = { text, start: t, end: t + len };
    t += len;
    return item;
  });
}

export function Captions({ line, seconds, fps }: { line: string; seconds: number; fps: number }) {
  const frame = useCurrentFrame();
  const now = frame / fps;
  const items = chunkTimes(line, seconds);
  const cur = items.find((c) => now >= c.start && now < c.end + 0.25) ?? null;
  if (!cur) return null;
  const p = interpolate(now, [cur.start, cur.start + 0.12], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 54, pointerEvents: "none" }}>
      <div
        style={{
          maxWidth: 1400,
          background: "rgba(11,17,31,0.82)",
          color: C.paper,
          fontFamily: F.sans,
          fontWeight: 600,
          fontSize: 40,
          lineHeight: 1.3,
          padding: "12px 30px",
          borderRadius: 10,
          textAlign: "center",
          opacity: p,
          transform: `translateY(${(1 - p) * 8}px)`,
        }}
      >
        {cur.text}
      </div>
    </AbsoluteFill>
  );
}
