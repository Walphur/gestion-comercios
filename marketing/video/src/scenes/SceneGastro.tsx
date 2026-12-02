import React from "react";
import { AbsoluteFill } from "remotion";
import { GastronomyShowcase } from "../components/GastronomyShowcase";

export const SceneGastro: React.FC<{ vertical?: boolean }> = ({ vertical }) => {
  return (
    <AbsoluteFill>
      <GastronomyShowcase vertical={vertical} />
    </AbsoluteFill>
  );
};
