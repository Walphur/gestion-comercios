import React from "react";
import { Composition } from "remotion";
import { WalqoInstitutional, WALQO_DURATION } from "./compositions/WalqoInstitutional";
import { FPS } from "./lib/theme";

export const RemotionRoot: React.FC = () => {
  return (
    <>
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
