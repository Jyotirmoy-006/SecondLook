import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { wipe } from "@remotion/transitions/wipe";
import { linearTiming, TransitionSeries, type TransitionPresentation } from "@remotion/transitions";
import { Fragment, type FC } from "react";
import { AbsoluteFill, Html5Audio, interpolate, Sequence, staticFile } from "remotion";
import manifest from "../public/voice/manifest.json";
import { Android, AiProof, End, Hook, Problem, Recover, Reveal, WebDemo } from "./scenes";
import { SCENES, type SceneId } from "./script";
import { FPS } from "./theme";

export const SITE_URL = process.env.REMOTION_SITE_URL ?? "secondlook-six.vercel.app";

/** Frames each transition overlaps two scenes. scripts/music.mjs uses the same value. */
export const TRANSITION_FRAMES = 12;
const VOICE_DELAY = 8;

const COMPONENTS: Record<SceneId, FC> = {
  hook: Hook,
  problem: Problem,
  reveal: Reveal,
  web: WebDemo,
  ai: AiProof,
  android: Android,
  recover: Recover,
  end: () => <End url={SITE_URL} />,
};

// A different cut for each change of mood, so it does not feel like a slideshow.
// Presentations have different prop types; the series accepts any of them.
type AnyPresentation = TransitionPresentation<Record<string, unknown>>;
const TRANSITIONS: (() => AnyPresentation)[] = [
  () => wipe({ direction: "from-left" }) as AnyPresentation,
  () => fade() as AnyPresentation,
  () => slide({ direction: "from-bottom" }) as AnyPresentation,
  () => fade() as AnyPresentation,
  () => slide({ direction: "from-right" }) as AnyPresentation,
  () => wipe({ direction: "from-top-left" }) as AnyPresentation,
  () => fade() as AnyPresentation,
];

const durations = (manifest as { durations: Record<string, number> }).durations;
const hasVoice = (id: SceneId) => (durations[id] ?? 0) > 0;

/** Each scene lasts as long as its voiceover plus a breath, never less than its minimum. */
export function sceneFrames(id: SceneId, minSeconds: number): number {
  const voice = durations[id] ?? 0;
  return Math.ceil(Math.max(minSeconds, voice + 1.1) * FPS);
}

export const TOTAL_FRAMES =
  SCENES.reduce((sum, s) => sum + sceneFrames(s.id, s.minSeconds), 0) - TRANSITION_FRAMES * (SCENES.length - 1);

/** Global frame ranges where the narrator speaks, used to duck the music. */
const VOICE_RANGES = (() => {
  const ranges: [number, number][] = [];
  let start = 0;
  for (const s of SCENES) {
    if (hasVoice(s.id)) ranges.push([start + VOICE_DELAY, start + VOICE_DELAY + Math.ceil(durations[s.id] * FPS)]);
    start += sceneFrames(s.id, s.minSeconds) - TRANSITION_FRAMES;
  }
  return ranges;
})();

function musicVolume(f: number): number {
  const fadeIn = interpolate(f, [0, 20], [0, 1], { extrapolateRight: "clamp" });
  const fadeOut = interpolate(f, [TOTAL_FRAMES - 45, TOTAL_FRAMES], [1, 0], { extrapolateLeft: "clamp" });
  // Smoothly dip to 55% while the narrator talks.
  const duck = Math.max(
    0,
    ...VOICE_RANGES.map(([a, b]) => interpolate(f, [a - 8, a, b, b + 12], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })),
  );
  return 0.42 * fadeIn * fadeOut * (1 - 0.45 * duck);
}

export const SecondLookAd: FC = () => (
  <AbsoluteFill style={{ background: "#0f1f1b" }}>
    <Html5Audio src={staticFile("music.wav")} volume={musicVolume} />
    <TransitionSeries>
      {SCENES.map((s, i) => {
        const Scene = COMPONENTS[s.id];
        return (
          <Fragment key={s.id}>
            <TransitionSeries.Sequence durationInFrames={sceneFrames(s.id, s.minSeconds)} premountFor={20}>
              <Scene />
              {hasVoice(s.id) && (
                <Sequence from={VOICE_DELAY} layout="none">
                  <Html5Audio src={staticFile(`voice/${s.id}.wav`)} volume={1} />
                </Sequence>
              )}
            </TransitionSeries.Sequence>
            {i < SCENES.length - 1 && <TransitionSeries.Transition presentation={TRANSITIONS[i]()} timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })} />}
          </Fragment>
        );
      })}
    </TransitionSeries>
  </AbsoluteFill>
);
