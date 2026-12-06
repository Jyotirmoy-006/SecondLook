import type { CSSProperties, ReactNode } from "react";
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, F } from "./theme";

export function Backdrop({ dark = true, pattern = true, children }: { dark?: boolean; pattern?: boolean; children?: ReactNode }) {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: dark ? C.ink : C.paper, overflow: "hidden" }}>
      {pattern && (
        <AbsoluteFill
          style={{
            backgroundImage: `url(${staticFile(dark ? "kolam.svg" : "kolam-ink.svg")})`,
            backgroundSize: "120px 120px",
            opacity: dark ? 0.13 : 0.9,
            transform: `translateY(${-frame * 0.4}px)`,
            height: "130%",
          }}
        />
      )}
      <AbsoluteFill style={{ backgroundImage: `url(${staticFile("grain.svg")})`, opacity: 0.6, mixBlendMode: dark ? "screen" : "multiply" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.35) 100%)" }} />
      {children}
    </AbsoluteFill>
  );
}

/** Spring from 0 to 1 starting at `delay` frames. */
export function useEnter(delay = 0, damping = 14) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: { damping, mass: 0.8 } });
}

export function Rise({ delay = 0, children, style }: { delay?: number; children: ReactNode; style?: CSSProperties }) {
  const p = useEnter(delay);
  return <div style={{ opacity: p, transform: `translateY(${(1 - p) * 40}px)`, ...style }}>{children}</div>;
}

export function Eyebrow({ children, color = C.brass2 }: { children: ReactNode; color?: string }) {
  return <div style={{ fontFamily: F.mono, fontSize: 22, letterSpacing: 6, textTransform: "uppercase", color }}>{children}</div>;
}

/** Burned-in caption of the voiceover line. */
export function Caption({ text, dark = true }: { text: string; dark?: boolean }) {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [4, 14], [0, 1], { extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 46, display: "flex", justifyContent: "center", opacity: o }}>
      <div
        style={{
          maxWidth: 1400,
          padding: "12px 26px",
          borderRadius: 6,
          background: dark ? "rgba(15,31,27,0.82)" : "rgba(255,253,248,0.9)",
          color: dark ? C.paper : C.ink,
          fontFamily: F.sans,
          fontSize: 30,
          lineHeight: 1.35,
          textAlign: "center",
          border: `1px solid ${dark ? "rgba(244,238,227,0.15)" : "rgba(15,31,27,0.15)"}`,
        }}
      >
        {text}
      </div>
    </div>
  );
}

export function Shield({ size = 120 }: { size?: number }) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size}>
      <path d="M20 2.5 L35 8 V19 C35 28.5 28.5 34.8 20 37.5 C11.5 34.8 5 28.5 5 19 V8 Z" fill={C.ink} stroke={C.brass2} strokeWidth="0.8" />
      <path d="M20 9 C25 14 26 15 29 19.5 C26 24 25 25 20 30 C15 25 14 24 11 19.5 C14 15 15 14 20 9Z" fill="none" stroke={C.brass2} strokeWidth="1.8" strokeLinejoin="round" />
      <circle cx="20" cy="19.5" r="2.6" fill={C.brass2} />
    </svg>
  );
}

/** A phone frame; children render on the screen. */
export function Phone({ children, scale = 1, style }: { children: ReactNode; scale?: number; style?: CSSProperties }) {
  return (
    <div
      style={{
        width: 420 * scale,
        height: 860 * scale,
        borderRadius: 64 * scale,
        background: C.ink,
        padding: 16 * scale,
        boxShadow: "20px 26px 0 rgba(0,0,0,0.25), 0 40px 120px rgba(0,0,0,0.35)",
        ...style,
      }}
    >
      <div style={{ position: "relative", width: "100%", height: "100%", borderRadius: 50 * scale, overflow: "hidden", background: "#e9e2d4" }}>
        <div style={{ display: "flex", justifyContent: "space-between", padding: `${18 * scale}px ${30 * scale}px`, fontFamily: F.mono, fontSize: 16 * scale, color: "rgba(15,31,27,0.7)" }}>
          <span>9:41</span>
          <span style={{ width: 90 * scale, height: 24 * scale, borderRadius: 20, background: C.ink }} />
          <span>5G</span>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Notification({ app, from, text, style }: { app: string; from: string; text: ReactNode; style?: CSSProperties }) {
  return (
    <div style={{ background: "rgba(255,255,255,0.97)", borderRadius: 26, padding: "18px 20px", boxShadow: "0 12px 30px rgba(0,0,0,0.18)", fontFamily: F.sans, ...style }}>
      <div style={{ fontSize: 15, color: "rgba(15,31,27,0.6)", display: "flex", gap: 8, alignItems: "center" }}>
        <span style={{ width: 20, height: 20, borderRadius: 10, background: "#25d366", display: "inline-block" }} />
        {app} · {from} · now
      </div>
      <div style={{ marginTop: 8, fontSize: 19, lineHeight: 1.35, color: C.ink }}>{text}</div>
    </div>
  );
}

export function ScreenshotFrame({ src, style, imgStyle }: { src: string; style?: CSSProperties; imgStyle?: CSSProperties }) {
  return (
    <div style={{ borderRadius: 14, overflow: "hidden", border: `3px solid ${C.ink}`, boxShadow: "16px 16px 0 #0f1f1b", background: C.card, ...style }}>
      <div style={{ height: 44, background: C.paper2, display: "flex", alignItems: "center", gap: 10, padding: "0 18px", borderBottom: `2px solid ${C.ink}` }}>
        {["#c8371f", "#e3ad45", "#1d7556"].map((c) => (
          <span key={c} style={{ width: 14, height: 14, borderRadius: 7, background: c }} />
        ))}
        <span style={{ marginLeft: 18, fontFamily: F.mono, fontSize: 16, color: C.muted }}>secondlook · scam second opinion</span>
      </div>
      <div style={{ overflow: "hidden", height: "calc(100% - 44px)" }}>
        <Img src={staticFile(src)} style={{ width: "100%", display: "block", ...imgStyle }} />
      </div>
    </div>
  );
}
