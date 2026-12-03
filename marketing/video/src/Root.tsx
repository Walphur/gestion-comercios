import React from "react";
import { Composition } from "remotion";
import { WalqoInstitutional, WALQO_DURATION } from "./compositions/WalqoInstitutional";
import { WalqoShort } from "./compositions/WalqoShort";
import { WalqoShortV2 } from "./compositions/WalqoShortV2";
import { SHORT_FRAMES, SHORT_SPOT_LIST, type ShortSpotId } from "./lib/shorts";
import { SHORT_SPOT_V2_LIST } from "./lib/shortsV2";
import { FPS } from "./lib/theme";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {/* V2 — refinamiento publicitario (salida en renders/v2) */}
      {SHORT_SPOT_V2_LIST.map((spot) => (
        <React.Fragment key={`v2-${spot.id}`}>
          <Composition
            id={`ShortV2-${spot.id}-vertical`}
            component={WalqoShortV2}
            durationInFrames={SHORT_FRAMES}
            fps={FPS}
            width={1080}
            height={1920}
            defaultProps={{ spotId: spot.id as ShortSpotId, vertical: true }}
          />
          <Composition
            id={`ShortV2-${spot.id}-horizontal`}
            component={WalqoShortV2}
            durationInFrames={SHORT_FRAMES}
            fps={FPS}
            width={1920}
            height={1080}
            defaultProps={{ spotId: spot.id as ShortSpotId, vertical: false }}
          />
        </React.Fragment>
      ))}

      {/* V1 — originales (no sobrescribir) */}
      {SHORT_SPOT_LIST.map((spot) => (
        <React.Fragment key={spot.id}>
          <Composition
            id={`Short-${spot.id}-vertical`}
            component={WalqoShort}
            durationInFrames={SHORT_FRAMES}
            fps={FPS}
            width={1080}
            height={1920}
            defaultProps={{ spotId: spot.id as ShortSpotId, vertical: true }}
          />
          <Composition
            id={`Short-${spot.id}-horizontal`}
            component={WalqoShort}
            durationInFrames={SHORT_FRAMES}
            fps={FPS}
            width={1920}
            height={1080}
            defaultProps={{ spotId: spot.id as ShortSpotId, vertical: false }}
          />
        </React.Fragment>
      ))}

      <Composition
        id="WalqoInstitutional"
        component={WalqoInstitutional}
        durationInFrames={WALQO_DURATION}
        fps={FPS}
        width={1920}
        height={1080}
        defaultProps={{ vertical: false }}
      />
      <Composition
        id="WalqoInstitutionalVertical"
        component={WalqoInstitutional}
        durationInFrames={WALQO_DURATION}
        fps={FPS}
        width={1080}
        height={1920}
        defaultProps={{ vertical: true }}
      />
    </>
  );
};
