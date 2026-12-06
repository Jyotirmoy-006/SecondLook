import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { wipe } from "@remotion/transitions/wipe";
import { linearTiming, TransitionSeries, type TransitionPresentation } from "@remotion/transitions";
import { Fragment, type FC } from "react";
import { AbsoluteFill, Html5Audio, interpolate, Sequence, staticFile } from "remotion";
import manifest from "../public/voice/manifest.json";
import { Captions } from "./captions";
import { ChapterOverlay, Engine, Privacy, SiteFootage, Trust } from "./demo-scenes";
import { AiProof, Android, End, Hook, Problem, Reveal } from "./scenes";
import { CHAPTERS, SCENES, type SceneId } from "./script";
import { C, FPS } from "./theme";

export const SITE_URL = process.env.REMOTION_SITE_URL ?? "secondlook-six.vercel.app";

/** Frames each transition overlaps two scenes. scripts/music.mjs uses the same value. */
export const TRANSITION_FRAMES = 12;
const VOICE_DELAY = 8;

const COMPONENTS: Record<SceneId, FC> = {
  hook: Hook,
  problem: Problem,
  reveal: Reveal,
  paste: () => <SiteFootage from="typeStart" to="click" label="Paste anything" zoom={[1.02, 1.12]} origin="75% 35%" />,
  verdict: () => <SiteFootage from="verdict" to="evidence" label="A clear verdict, every trick marked" zoom={[1.0, 1.1]} origin="45% 30%" lead={-0.2} />,
  evidence: () => <SiteFootage from="evidence" to="evidenceEnd" label="The evidence, and what to do next" zoom={[1.04, 1.08]} origin="40% 50%" />,
  engine: Engine,
  ai: AiProof,
  privacy: Privacy,
  android: () => <Android mode="notify" />,
  guard: () => <Android mode="guard" />,
  recover: () => <SiteFootage from="recover" to="recoverEnd" label="Already paid? The first hour matters" zoom={[1.0, 1.06]} origin="50% 40%" />,
  trust: Trust,
  end: () => <End url={SITE_URL} />,
};

/** Scenes drawn on the light paper background (chapter label uses the darker brass). */
const LIGHT = new Set<SceneId>(["problem", "paste", "verdict", "evidence", "privacy", "android", "guard", "recover"]);

// Cuts vary with the mood so the film doesn't feel like a slideshow.
type AnyPresentation = TransitionPresentation<Record<string, unknown>>;
const CUTS: (() => AnyPresentation)[] = [
  () => wipe({ direction: "from-left" }) as AnyPresentation,
  () => fade() as AnyPresentation,
  () => slide({ direction: "from-bottom" }) as AnyPresentation,
  () => fade() as AnyPresentation,
  () => slide({ direction: "from-right" }) as AnyPresentation,
  () => fade() as AnyPresentation,
  () => wipe({ direction: "from-top-left" }) as AnyPresentation,
];

const durations = (manifest as { durations: Record<string, number> }).durations;
const hasVoice = (id: SceneId) => (durations[id] ?? 0) > 0;

/** Each scene lasts as long as its narration plus a breath, never less than its minimum. */
export function sceneFrames(id: SceneId, minSeconds: number): number {
  const voice = durations[id] ?? 0;
  return Math.ceil(Math.max(minSeconds, voice + 1.1) * FPS);
}

const STARTS = (() => {
  const out: number[] = [];
  let t = 0;
  for (const s of SCENES) {
    out.push(t);
    t += sceneFrames(s.id, s.minSeconds) - TRANSITION_FRAMES;
  }
  return out;
})();

export const TOTAL_FRAMES =
  SCENES.reduce((sum, s) => sum + sceneFrames(s.id, s.minSeconds), 0) - TRANSITION_FRAMES * (SCENES.length - 1);

/** Global frame ranges where the narrator speaks, used to duck the music. */
const VOICE_RANGES: [number, number][] = SCENES.filter((s) => hasVoice(s.id)).map((s) => {
  const start = STARTS[SCENES.indexOf(s)] + VOICE_DELAY;
  return [start, start + Math.ceil(durations[s.id] * FPS)];
});

function musicVolume(f: number): number {
  const fadeIn = interpolate(f, [0, 20], [0, 1], { extrapolateRight: "clamp" });
  const fadeOut = interpolate(f, [TOTAL_FRAMES - 45, TOTAL_FRAMES], [1, 0], { extrapolateLeft: "clamp" });
  const duck = Math.max(
    0,
    ...VOICE_RANGES.map(([a, b]) => interpolate(f, [a - 8, a, b, b + 12], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })),
  );
  return 0.4 * fadeIn * fadeOut * (1 - 0.5 * duck);
}

export const SecondLookAd: FC = () => (
  <AbsoluteFill style={{ background: C.ink }}>
    <Html5Audio src={staticFile("music.wav")} volume={musicVolume} />
    <TransitionSeries>
      {SCENES.map((s, i) => {
        const Scene = COMPONENTS[s.id];
        return (
          <Fragment key={s.id}>
            <TransitionSeries.Sequence durationInFrames={sceneFrames(s.id, s.minSeconds)} premountFor={20}>
              <Scene />
              {s.id !== "hook" && s.id !== "end" && <ChapterOverlay label={CHAPTERS[s.id]} start={STARTS[i]} total={TOTAL_FRAMES} dark={!LIGHT.has(s.id)} />}
              {hasVoice(s.id) && (
                <Sequence from={VOICE_DELAY} layout="none">
                  <Html5Audio src={staticFile(`voice/${s.id}.wav`)} volume={1} />
                  <Captions line={s.line} seconds={durations[s.id]} fps={FPS} />
                </Sequence>
              )}
            </TransitionSeries.Sequence>
            {i < SCENES.length - 1 && <TransitionSeries.Transition presentation={CUTS[i % CUTS.length]()} timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })} />}
          </Fragment>
        );
      })}
    </TransitionSeries>
  </AbsoluteFill>
);
