import React from "react";
import { AbsoluteFill } from "remotion";
import { FinalCallToAction } from "../components/FinalCallToAction";

export const SceneClose: React.FC<{ vertical?: boolean }> = ({ vertical }) => {
  return (
    <AbsoluteFill>
      <FinalCallToAction vertical={vertical} />
    </AbsoluteFill>
  );
};
