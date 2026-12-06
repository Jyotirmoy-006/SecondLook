import { Composition } from "remotion";
import { SecondLookAd, TOTAL_FRAMES } from "./SecondLookAd";
import { FPS } from "./theme";

export const RemotionRoot = () => (
  <Composition id="SecondLookAd" component={SecondLookAd} durationInFrames={TOTAL_FRAMES} fps={FPS} width={1920} height={1080} />
);
