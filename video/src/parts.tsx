import type { CSSProperties, ReactNode } from "react";
import { AbsoluteFill, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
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
            opacity: dark ? 0.1 : 0.7,
            transform: `translateY(${-frame * 0.3}px)`,
            height: "130%",
          }}
        />
      )}
      <AbsoluteFill style={{ backgroundImage: `url(${staticFile("grain.svg")})`, opacity: 0.55, mixBlendMode: dark ? "screen" : "multiply" }} />
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at center, transparent 50%, ${dark ? "rgba(0,0,0,0.45)" : "rgba(60,40,10,0.18)"} 100%)` }} />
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

/** 0→1 linear ramp between two frames, clamped. */
export function useRamp(from: number, to: number) {
  const frame = useCurrentFrame();
  return interpolate(frame, [from, to], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
}

export function Rise({ delay = 0, children, style }: { delay?: number; children: ReactNode; style?: CSSProperties }) {
  const p = useEnter(delay);
  return <div style={{ opacity: p, transform: `translateY(${(1 - p) * 40}px)`, ...style }}>{children}</div>;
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

export const APPS = {
  Messages: { color: "#1a73e8", letter: "✉" },
  WhatsApp: { color: "#25d366", letter: "✆" },
  Gmail: { color: "#ea4335", letter: "M" },
  Telegram: { color: "#2aabee", letter: "➤" },
  Instagram: { color: "#d6336c", letter: "◎" },
} as const;
export type AppName = keyof typeof APPS;

export function AppIcon({ app, size = 22 }: { app: AppName; size?: number }) {
  const a = APPS[app];
  return (
    <span
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.28,
        background: a.color,
        color: "#fff",
        display: "inline-grid",
        placeItems: "center",
        fontSize: size * 0.6,
        fontFamily: F.sans,
        fontWeight: 600,
        flexShrink: 0,
      }}
    >
      {a.letter}
    </span>
  );
}

/** A phone frame. `wallpaper` paints a lock-screen style background. */
export function Phone({ children, scale = 1, wallpaper = false, style }: { children: ReactNode; scale?: number; wallpaper?: boolean; style?: CSSProperties }) {
  return (
    <div
      style={{
        width: 430 * scale,
        height: 880 * scale,
        borderRadius: 66 * scale,
        background: "#0b1513",
        padding: 14 * scale,
        boxShadow: "0 50px 120px rgba(0,0,0,0.45), inset 0 0 0 2px rgba(255,255,255,0.06)",
        flexShrink: 0,
        ...style,
      }}
    >
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          borderRadius: 52 * scale,
          overflow: "hidden",
          background: wallpaper
            ? "radial-gradient(120% 80% at 20% 10%, #3a5a4f 0%, #1c3530 45%, #0e1d1a 100%)"
            : "#ece6da",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: `${16 * scale}px ${30 * scale}px`,
            fontFamily: F.sans,
            fontWeight: 600,
            fontSize: 15 * scale,
            color: wallpaper ? "rgba(255,255,255,0.85)" : "rgba(15,31,27,0.75)",
          }}
        >
          <span>9:41</span>
          <span style={{ width: 96 * scale, height: 26 * scale, borderRadius: 20, background: "#0b1513" }} />
          <span>5G ▮▮▮</span>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Notification({ app, from, text, style }: { app: AppName; from: string; text: ReactNode; style?: CSSProperties }) {
  return (
    <div
      style={{
        background: "rgba(250,248,244,0.96)",
        borderRadius: 24,
        padding: "16px 18px",
        boxShadow: "0 14px 34px rgba(0,0,0,0.22)",
        fontFamily: F.sans,
        ...style,
      }}
    >
      <div style={{ fontSize: 14, color: "rgba(15,31,27,0.6)", display: "flex", gap: 8, alignItems: "center" }}>
        <AppIcon app={app} size={20} />
        <span style={{ fontWeight: 600 }}>{app}</span> · now
      </div>
      <div style={{ marginTop: 6, fontSize: 17, fontWeight: 600, color: C.ink }}>{from}</div>
      <div style={{ marginTop: 2, fontSize: 18, lineHeight: 1.35, color: C.ink }}>{text}</div>
    </div>
  );
}

/** A marker-pen highlight that sweeps in from the left at `start` frames. */
export function Marker({ start, children, color = "rgba(200,55,31,0.32)" }: { start: number; children: ReactNode; color?: string }) {
  const p = useRamp(start, start + 9);
  return (
    <span
      style={{
        backgroundImage: `linear-gradient(100deg, ${color}, ${color})`,
        backgroundSize: `${p * 100}% 88%`,
        backgroundPosition: "0 70%",
        backgroundRepeat: "no-repeat",
        borderRadius: 4,
        padding: "0 2px",
      }}
    >
      {children}
    </span>
  );
}

/** A small numbered red badge, like the margin notes on the website. */
export function NoteBadge({ n, start, style }: { n: number; start: number; style?: CSSProperties }) {
  const p = useEnter(start, 10);
  return (
    <span
      style={{
        position: "absolute",
        width: 34,
        height: 34,
        borderRadius: 17,
        background: C.danger,
        color: "#fff",
        fontFamily: F.mono,
        fontWeight: 600,
        fontSize: 18,
        display: "grid",
        placeItems: "center",
        transform: `scale(${p})`,
        boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
        ...style,
      }}
    >
      {n}
    </span>
  );
}
