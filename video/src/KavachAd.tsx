import type { FC } from "react";
import { AbsoluteFill, Html5Audio, interpolate, Series, staticFile } from "remotion";
import { Caption } from "./parts";
import { Android, AiProof, End, Hook, Problem, Recover, Reveal, WebDemo } from "./scenes";
import { SCENES, type SceneId } from "./script";
import { FPS } from "./theme";
import manifest from "../public/voice/manifest.json";

const COMPONENTS: Record<SceneId, { C: FC; dark: boolean }> = {
  hook: { C: Hook, dark: true },
  problem: { C: Problem, dark: false },
  reveal: { C: Reveal, dark: true },
  web: { C: WebDemo, dark: false },
  ai: { C: AiProof, dark: true },
  android: { C: Android, dark: false },
  recover: { C: Recover, dark: true },
  end: { C: () => <End url={SITE_URL} />, dark: true },
};

export const SITE_URL = process.env.REMOTION_SITE_URL ?? "secondlook.vercel.app";

const durations = (manifest as { durations: Record<string, number> }).durations;

/** Each scene lasts as long as its voiceover plus a short breath, never less than its minimum. */
export function sceneFrames(id: SceneId, minSeconds: number): number {
  const voice = durations[id] ?? 0;
  return Math.ceil(Math.max(minSeconds, voice + 1.1) * FPS);
}

export const TOTAL_FRAMES = SCENES.reduce((sum, s) => sum + sceneFrames(s.id, s.minSeconds), 0);

export const SecondLookAd: FC = () => (
  <AbsoluteFill>
    <Html5Audio
      src={staticFile("music.wav")}
      volume={(f) => interpolate(f, [0, 30, TOTAL_FRAMES - 60, TOTAL_FRAMES], [0, 0.22, 0.22, 0], { extrapolateRight: "clamp" })}
    />
    <Series>
      {SCENES.map((s) => {
        const { C, dark } = COMPONENTS[s.id];
        return (
          <Series.Sequence key={s.id} durationInFrames={sceneFrames(s.id, s.minSeconds)} premountFor={15}>
            <C />
            <Html5Audio src={staticFile(`voice/${s.id}.wav`)} startFrom={0} />
            {s.id !== "end" && <Caption text={s.line} dark={dark} />}
          </Series.Sequence>
        );
      })}
    </Series>
  </AbsoluteFill>
);
