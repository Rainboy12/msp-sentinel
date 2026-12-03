import { Composition } from "remotion";
import { MspSentinel } from "./Composition";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="MspSentinel"
        component={MspSentinel}
        durationInFrames={3900}
        fps={30}
        width={1920}
        height={1080}
      />
    </>
  );
};
