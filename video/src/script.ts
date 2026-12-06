/** Voiceover lines, one per scene. scripts/voiceover.mjs turns these into audio. */
export const SCENES = [
  { id: "hook", minSeconds: 6, line: "It looks real. Your bank's name. A deadline. A link." },
  { id: "problem", minSeconds: 7, line: "Messages like this reach millions of phones in India every day. And it only takes one tap." },
  { id: "reveal", minSeconds: 5, line: "So before you tap... take a SecondLook." },
  {
    id: "web",
    minSeconds: 15,
    line: "Paste the message, the link, or a screenshot. SecondLook points out every trick inside it, in plain words, and tells you what to do next.",
  },
  {
    id: "ai",
    minSeconds: 9,
    line: "Some scams now hide instructions meant to fool A.I. checkers. SecondLook catches that too, and counts it as evidence.",
  },
  {
    id: "android",
    minSeconds: 11,
    line: "On Android, it watches the apps you choose, warns you the moment a scam arrives, and checks links before they open.",
  },
  {
    id: "recover",
    minSeconds: 8,
    line: "And if you've already paid, it shows you what to do in the first hour, and writes the complaint for you.",
  },
  { id: "end", minSeconds: 6, line: "SecondLook. Pause before you pay." },
] as const;

export type SceneId = (typeof SCENES)[number]["id"];
