import React from "react";
import { AbsoluteFill } from "remotion";
import { COLORS } from "../lib/theme";

export const BrandBackdrop: React.FC<{ accent?: "blue" | "violet" | "teal" }> = ({
  accent = "blue",
}) => {
  const glow =
    accent === "violet" ? COLORS.violet : accent === "teal" ? COLORS.teal : COLORS.blue;
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(120% 80% at 20% 0%, ${glow}22 0%, transparent 45%),
          radial-gradient(90% 70% at 90% 100%, ${COLORS.violet}18 0%, transparent 50%),
          linear-gradient(160deg, ${COLORS.nightDeep} 0%, ${COLORS.night} 48%, ${COLORS.night2} 100%)`,
      }}
    />
  );
};
