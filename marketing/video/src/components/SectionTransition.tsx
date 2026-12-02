import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { COLORS } from "../lib/theme";

/** Cortina breve de marca entre bloques. */
export const SectionTransition: React.FC<{ label?: string }> = ({ label }) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 8, 18, 26], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <AbsoluteFill
      style={{
        opacity,
        background: `linear-gradient(90deg, ${COLORS.nightDeep}, ${COLORS.night3})`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {label ? (
        <div
          style={{
            color: COLORS.onDarkMuted,
            fontSize: 22,
            letterSpacing: "0.28em",
            textTransform: "uppercase",
            fontFamily: "DM Sans, sans-serif",
          }}
        >
          {label}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
