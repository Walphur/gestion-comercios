import React from "react";
import { Composition } from "remotion";
import { WalqoInstitutional, WALQO_DURATION } from "./compositions/WalqoInstitutional";
import { WalqoShort } from "./compositions/WalqoShort";
import { SHORT_FRAMES, SHORT_SPOT_LIST, type ShortSpotId } from "./lib/shorts";
import { FPS } from "./lib/theme";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {/* Spots cortos — pieza principal para redes / WhatsApp */}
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

      {/* Pieza larga (archivo / landing extendida) */}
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
