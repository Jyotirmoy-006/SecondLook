/** Voiceover lines, one per scene. scripts/voiceover.mjs turns these into audio. */
export const SCENES = [
  { id: "hook", minSeconds: 6, line: "It looks real. The bank's name. The deadline. The link." },
  { id: "problem", minSeconds: 6.5, line: "Every day, scams like this reach millions of phones in India. One tap is all it takes." },
  { id: "reveal", minSeconds: 5.5, line: "Meet SecondLook. A second opinion, before you click, scan, or pay." },
  {
    id: "web",
    minSeconds: 10,
    line: "Paste any message, link, screenshot or QR code. SecondLook marks every trick inside it, and tells you exactly what to do next.",
  },
  {
    id: "ai",
    minSeconds: 9.5,
    line: "Scammers now hide instructions to fool A.I. filters. SecondLook's code checks set a floor the A.I. can't lower, and the trick itself becomes evidence.",
  },
  {
    id: "android",
    minSeconds: 10,
    line: "On Android, SecondLook Guard warns you the moment a scam notification arrives, and checks every link before it opens.",
  },
  {
    id: "recover",
    minSeconds: 8,
    line: "Already paid? The first hour matters. SecondLook gives you a recovery checklist, and writes your complaint for you.",
  },
  { id: "end", minSeconds: 6, line: "SecondLook. Pause, before you pay." },
] as const;

export type SceneId = (typeof SCENES)[number]["id"];
