import { loadFont as loadFraunces } from "@remotion/google-fonts/Fraunces";
import { loadFont as loadInstrument } from "@remotion/google-fonts/InstrumentSans";
import { loadFont as loadMono } from "@remotion/google-fonts/JetBrainsMono";

export const C = {
  ink: "#121a2e",
  ink2: "#1b2642",
  paper: "#f4eee3",
  paper2: "#ebe2d2",
  card: "#fffdf8",
  brass: "#b97d12",
  brass2: "#e3ad45",
  danger: "#c8371f",
  dangerSoft: "#f6d6cc",
  safe: "#2459a8",
  muted: "#5c6479",
};

export const F = {
  display: loadFraunces("normal", { weights: ["600", "700"], subsets: ["latin"] }).fontFamily,
  sans: loadInstrument("normal", { weights: ["400", "600"], subsets: ["latin"] }).fontFamily,
  mono: loadMono("normal", { weights: ["400", "600"], subsets: ["latin"] }).fontFamily,
};

export const FPS = 30;
