import { AbsoluteFill, Easing, interpolate, OffthreadVideo, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import marks from "../public/footage/marks.json";
import { Backdrop, Rise, Shield, useEnter } from "./parts";
import { C, F } from "./theme";

const ease = Easing.bezier(0.22, 1, 0.36, 1);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const serif = (size: number, color: string = C.paper) => ({ fontFamily: F.display, fontWeight: 600, fontSize: size, color, lineHeight: 1.05, letterSpacing: -1 });

type Mark = keyof typeof marks;

/**
 * Real footage of the live site in a browser frame. The clip between two marks
 * is stretched or sped up to fill the scene, with a slow push-in and a caption.
 */
export function SiteFootage({ from, to, label, zoom = [1, 1.08], origin = "50% 30%", lead = 0 }: { from: Mark; to: Mark; label: string; zoom?: [number, number]; origin?: string; lead?: number }) {
  const frame = useCurrentFrame();
  const { durationInFrames, fps } = useVideoConfig();
  const start = marks[from] + lead;
  // Marks are taken a moment after recording starts, so stay clear of the clip end.
  const end = marks[to] - 0.6;
  const rate = Math.min(2.5, Math.max(0.6, (end - start) / (durationInFrames / fps)));
  const enter = useEnter(0, 18);
  const z = interpolate(frame, [0, durationInFrames], zoom, clamp);
  const cap = interpolate(frame, [8, 20, durationInFrames - 14, durationInFrames - 4], [0, 1, 1, 0], clamp);
  return (
    <Backdrop dark={false}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", perspective: 2200 }}>
        <div
          style={{
            width: 1500,
            height: 940,
            borderRadius: 16,
            overflow: "hidden",
            border: `3px solid ${C.ink}`,
            boxShadow: `18px 18px 0 ${C.ink}, 0 40px 90px rgba(0,0,0,0.25)`,
            background: C.card,
            transform: `translateY(${(1 - enter) * 120}px) rotateX(${(1 - enter) * 10}deg)`,
          }}
        >
          <div style={{ height: 46, background: C.paper2, display: "flex", alignItems: "center", gap: 10, padding: "0 18px", borderBottom: `2px solid ${C.ink}` }}>
            {[C.danger, C.brass2, C.safe].map((c) => (
              <span key={c} style={{ width: 14, height: 14, borderRadius: 7, background: c }} />
            ))}
            <span style={{ marginLeft: 16, flex: 1, maxWidth: 520, background: "#fff", borderRadius: 8, padding: "5px 14px", fontFamily: F.sans, fontSize: 17, color: C.muted }}>
              🔒 secondlook-six.vercel.app
            </span>
          </div>
          <div style={{ position: "relative", width: "100%", height: 894, overflow: "hidden" }}>
            <div style={{ position: "absolute", inset: 0, transform: `scale(${z})`, transformOrigin: origin }}>
              <OffthreadVideo src={staticFile("footage/web-demo.mp4")} startFrom={Math.round(start * 30)} playbackRate={rate} muted style={{ width: "100%" }} />
            </div>
            <div
              style={{
                position: "absolute",
                left: 36,
                bottom: 36,
                background: C.ink,
                color: C.brass2,
                fontFamily: F.sans,
                fontWeight: 600,
                fontSize: 34,
                padding: "14px 26px",
                borderRadius: 8,
                opacity: cap,
                transform: `translateY(${(1 - cap) * 16}px)`,
              }}
            >
              {label}
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </Backdrop>
  );
}

/* Score fusion: the AI is fooled, the hard-evidence floor holds. */
export function Engine() {
  const frame = useCurrentFrame();
  const lanes = [
    { t: "Pattern rules", d: "Asks for your OTP", v: "floor 70", c: C.danger },
    { t: "Link checks", d: "Lookalike domain · 4 days old", v: "floor 85", c: C.danger },
    { t: "Gemini AI", d: "Reads it as untrusted data", v: "score ?", c: C.brass2 },
  ];
  const floorIn = interpolate(frame, [70, 90], [0, 1], clamp);
  // The AI needle dives toward 12, then the result rises past the floor to 96.
  const ai = interpolate(frame, [95, 125], [50, 12], { ...clamp, easing: ease });
  const final = interpolate(frame, [140, 175], [12, 96], { ...clamp, easing: ease });
  const showFinal = frame >= 140;
  const value = showFinal ? Math.max(final, 85) : ai;
  const formula = useEnter(185);
  const W = 1180;
  return (
    <Backdrop>
      <AbsoluteFill style={{ padding: "110px 150px", flexDirection: "column" }}>
        <Rise>
          <div style={serif(76)}>
            Code sets the floor. <span style={{ fontStyle: "italic", color: C.brass2 }}>AI can only add.</span>
          </div>
        </Rise>
        <div style={{ display: "flex", gap: 28, marginTop: 60 }}>
          {lanes.map((l, i) => {
            const p = useEnterAt(frame, 14 + i * 14);
            return (
              <div key={l.t} style={{ flex: 1, background: C.ink2, border: `2px solid rgba(227,173,69,0.35)`, borderRadius: 10, padding: "26px 30px", opacity: p, transform: `translateY(${(1 - p) * 30}px)` }}>
                <div style={{ fontFamily: F.mono, fontSize: 20, letterSpacing: 3, color: C.brass2, textTransform: "uppercase" }}>{l.t}</div>
                <div style={{ fontFamily: F.sans, fontSize: 30, color: C.paper, marginTop: 12 }}>{l.d}</div>
                <div style={{ fontFamily: F.mono, fontSize: 24, color: l.c, marginTop: 14 }}>{i === 2 && frame > 95 ? `score ${Math.round(ai)}` : l.v}</div>
              </div>
            );
          })}
        </div>
        <div style={{ position: "relative", marginTop: 90, width: W, height: 34, alignSelf: "center" }}>
          <div style={{ position: "absolute", inset: 0, borderRadius: 17, background: `linear-gradient(90deg, ${C.safe}, ${C.brass2} 50%, ${C.danger})`, opacity: 0.9 }} />
          <div
            style={{
              position: "absolute",
              left: 0,
              top: -10,
              bottom: -10,
              width: W * 0.85 * floorIn,
              borderRadius: 12,
              background: "repeating-linear-gradient(135deg, rgba(18,26,46,0.75) 0 10px, rgba(18,26,46,0.45) 10px 20px)",
              border: `2px solid ${C.brass2}`,
            }}
          />
          <div style={{ position: "absolute", left: W * 0.85 - 160, top: -58, width: 320, textAlign: "center", fontFamily: F.mono, fontSize: 20, letterSpacing: 2, color: C.brass2, opacity: floorIn }}>
            HARD-EVIDENCE FLOOR · 85
          </div>
          <div style={{ position: "absolute", left: (W * value) / 100 - 3, top: -26, width: 6, height: 86, background: showFinal ? C.danger : C.paper, borderRadius: 3, opacity: frame > 92 ? 1 : 0, boxShadow: "0 0 20px rgba(0,0,0,0.4)" }} />
          <div style={{ position: "absolute", left: (W * value) / 100 - 120, top: 72, width: 240, textAlign: "center", fontFamily: F.display, fontSize: 48, color: showFinal ? C.danger : C.paper, opacity: frame > 92 ? 1 : 0 }}>
            {showFinal ? `${Math.round(value)} · Scam` : `AI says ${Math.round(ai)}`}
          </div>
        </div>
        <div style={{ marginTop: 130, alignSelf: "center", fontFamily: F.mono, fontSize: 30, color: "rgba(244,238,227,0.85)", opacity: formula }}>
          final = max(floor, 0.6·AI + 0.4·rules, 0.85·strongest)
        </div>
      </AbsoluteFill>
    </Backdrop>
  );
}

function useEnterAt(frame: number, delay: number) {
  return interpolate(frame, [delay, delay + 16], [0, 1], { ...clamp, easing: ease });
}

/* Privacy: codes are masked on the device before anything is sent. */
export function Privacy() {
  const frame = useCurrentFrame();
  const scan = interpolate(frame, [40, 90], [0, 1], { ...clamp, easing: ease });
  const masked = (s: string, at: number) => (scan > at ? "•".repeat(s.length) : s);
  const arrow = useEnterAt(frame, 100);
  const out = useEnterAt(frame, 115);
  const chips = useEnterAt(frame, 150);
  const card = { background: C.card, borderRadius: 10, padding: "34px 40px", border: `3px solid ${C.ink}`, fontFamily: F.sans, fontSize: 32, lineHeight: 1.55, color: C.ink } as const;
  return (
    <Backdrop dark={false}>
      <AbsoluteFill style={{ padding: "110px 150px", flexDirection: "column" }}>
        <Rise>
          <div style={serif(80, C.ink)}>
            Codes stay <span style={{ fontStyle: "italic", color: C.brass }}>on your phone.</span>
          </div>
        </Rise>
        <div style={{ display: "flex", alignItems: "center", gap: 50, marginTop: 70 }}>
          <div style={{ ...card, flex: 1, position: "relative", overflow: "hidden", boxShadow: `12px 12px 0 ${C.ink}` }}>
            <div style={{ fontFamily: F.mono, fontSize: 18, letterSpacing: 3, color: C.muted, marginBottom: 10 }}>ON YOUR DEVICE</div>
            Your OTP is <b style={{ color: C.danger }}>{masked("482913", 0.3)}</b>. Card <b style={{ color: C.danger }}>{masked("4111 1111 1111", 0.6)} 1234</b> blocked. Call 98765 01234.
            <div style={{ position: "absolute", top: 0, bottom: 0, left: `${scan * 100}%`, width: 6, background: C.brass2, boxShadow: `0 0 30px ${C.brass2}`, opacity: scan > 0 && scan < 1 ? 1 : 0 }} />
          </div>
          <div style={{ fontSize: 80, color: C.brass, opacity: arrow, transform: `translateX(${(1 - arrow) * -30}px)` }}>→</div>
          <div style={{ ...card, flex: 1, opacity: out, transform: `translateX(${(1 - out) * 40}px)`, boxShadow: `12px 12px 0 ${C.brass}` }}>
            <div style={{ fontFamily: F.mono, fontSize: 18, letterSpacing: 3, color: C.muted, marginBottom: 10 }}>WHAT IS SENT</div>
            Your OTP is ••••••. Card •••• •••• •••• 1234 blocked. Call 98765 01234.
          </div>
        </div>
        <div style={{ display: "flex", gap: 22, marginTop: 70, opacity: chips }}>
          {["No sign-up", "Nothing stored on our servers", "No ads, no tracking", "Open source"].map((t) => (
            <span key={t} style={{ fontFamily: F.sans, fontSize: 30, color: C.ink, border: `2px solid ${C.ink}`, borderRadius: 40, padding: "12px 28px", background: C.card }}>
              {t}
            </span>
          ))}
        </div>
      </AbsoluteFill>
    </Backdrop>
  );
}

/* Built secure: what protects the people who use it. */
export function Trust() {
  const frame = useCurrentFrame();
  const tiles = [
    { big: 180, unit: "+", t: "automated tests", d: "Unit, browser and Android" },
    { big: 0, unit: "", t: "known vulnerabilities", d: "npm audit, checked in CI" },
    { word: "Nonce CSP", t: "per request", d: "Injected scripts can't run" },
    { word: "SSRF-safe", t: "link checks", d: "Private networks unreachable" },
    { word: "Rate limited", t: "API", d: "Size limits and strict schemas" },
    { word: "Signed", t: "APK releases", d: "Built by GitHub Actions" },
  ];
  return (
    <Backdrop>
      <AbsoluteFill style={{ padding: "100px 150px", flexDirection: "column" }}>
        <Rise>
          <div style={serif(80)}>
            Built to be <span style={{ fontStyle: "italic", color: C.brass2 }}>trusted.</span>
          </div>
        </Rise>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 28, marginTop: 60 }}>
          {tiles.map((x, i) => {
            const p = useEnterAt(frame, 16 + i * 10);
            const n = x.big !== undefined ? Math.round(interpolate(frame, [16 + i * 10, 60 + i * 10], [0, x.big], { ...clamp, easing: ease })) : null;
            return (
              <div key={x.t} style={{ background: C.ink2, border: "2px solid rgba(227,173,69,0.3)", borderRadius: 10, padding: "30px 34px", opacity: p, transform: `translateY(${(1 - p) * 30}px) scale(${0.96 + p * 0.04})` }}>
                <div style={{ display: "flex", alignItems: "baseline", gap: 14 }}>
                  <span style={{ ...serif(n !== null ? 84 : 52, C.brass2) }}>{n !== null ? `${n}${x.unit}` : x.word}</span>
                  <span style={{ fontFamily: F.sans, fontSize: 28, color: C.paper }}>{x.t}</span>
                </div>
                <div style={{ fontFamily: F.sans, fontSize: 24, color: "rgba(244,238,227,0.65)", marginTop: 10 }}>{x.d}</div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </Backdrop>
  );
}

/* Chapter label and a thin progress line, drawn over the whole video. */
export function ChapterOverlay({ label, start, total, dark }: { label?: string; start: number; total: number; dark: boolean }) {
  const frame = useCurrentFrame();
  const progress = Math.min(1, (start + frame) / total);
  const p = interpolate(frame, [0, 12], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {label && (
        <div style={{ position: "absolute", left: 60, top: 46, display: "flex", alignItems: "center", gap: 14, opacity: p }}>
          <Shield size={34} />
          <span style={{ fontFamily: F.mono, fontSize: 20, letterSpacing: 4, textTransform: "uppercase", color: dark ? C.brass2 : C.brass }}>{label}</span>
        </div>
      )}
      <div style={{ position: "absolute", left: 0, bottom: 0, height: 5, width: `${progress * 100}%`, background: C.brass2 }} />
    </AbsoluteFill>
  );
}
