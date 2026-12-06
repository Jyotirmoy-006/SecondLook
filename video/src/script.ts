/** Narration, one line per scene. scripts/kokoro-voice.mjs turns these into audio. */
export const SCENES = [
  { id: "hook", minSeconds: 6, line: "This message looks real. Your bank's name. A deadline. A link." },
  { id: "problem", minSeconds: 7, line: "Messages like this reach millions of phones in India every day. And it only takes one tap to lose your savings." },
  { id: "reveal", minSeconds: 5, line: "Meet SecondLook. A second opinion on any message, before you tap." },
  { id: "paste", minSeconds: 5, line: "Open the website and paste what you got. A message, a link, a screenshot, or a Q.R. code." },
  {
    id: "verdict",
    minSeconds: 8,
    line: "In a few seconds you get a clear verdict and a risk score. Every trick is marked, like a teacher's red pen, with the reason written in the margin.",
  },
  {
    id: "evidence",
    minSeconds: 7,
    line: "Then come the facts. Who really owns the link, and how old the website is. And simple steps for what to do next.",
  },
  {
    id: "engine",
    minSeconds: 9,
    line: "Under the hood, pattern rules and link checks run alongside Gemini. Hard evidence sets a floor. The A.I. can raise the score, but it can never talk it down.",
  },
  {
    id: "ai",
    minSeconds: 8,
    line: "That matters, because scammers now hide instructions meant to fool A.I. checkers. SecondLook catches them, and counts them as evidence.",
  },
  {
    id: "privacy",
    minSeconds: 7,
    line: "Your privacy comes first. O.T.P.s and card numbers are hidden before anything is sent, and nothing is stored on our servers.",
  },
  {
    id: "android",
    minSeconds: 9,
    line: "On Android, SecondLook watches only the apps you choose, and warns you the moment a scam arrives. Ordinary chats never leave your phone.",
  },
  {
    id: "guard",
    minSeconds: 8,
    line: "Set it as your browser, and every link you tap is checked first. Safe links open normally. Risky ones stop, with the reason.",
  },
  {
    id: "recover",
    minSeconds: 8,
    line: "And if you've already paid, it walks you through the first hour. Call nineteen thirty, report it in your U.P.I. app, and file a complaint it writes for you.",
  },
  {
    id: "trust",
    minSeconds: 8,
    line: "It's built to be trusted. Strict security headers, safe link checking, rate limits, and over a hundred and fifty automated tests.",
  },
  { id: "end", minSeconds: 7, line: "SecondLook. Free, on the web and on Android. Pause before you pay." },
] as const;

export type SceneId = (typeof SCENES)[number]["id"];

/** Chapter label shown in the corner during each scene. */
export const CHAPTERS: Partial<Record<SceneId, string>> = {
  paste: "01 · Check anything",
  verdict: "01 · Check anything",
  evidence: "01 · Check anything",
  engine: "02 · How it decides",
  ai: "02 · How it decides",
  privacy: "03 · Privacy",
  android: "04 · Android Guard",
  guard: "04 · Android Guard",
  recover: "05 · Recovery",
  trust: "06 · Built secure",
};
