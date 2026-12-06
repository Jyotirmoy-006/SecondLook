import { Composition } from "remotion";
import { KavachAd, TOTAL_FRAMES } from "./KavachAd";
import { FPS } from "./theme";

export const RemotionRoot = () => (
  <Composition id="KavachAd" component={KavachAd} durationInFrames={TOTAL_FRAMES} fps={FPS} width={1920} height={1080} />
);
