import React from "react";
import { Img, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { images } from "../lib/assets";
import { COLORS } from "../lib/theme";

export const LogoReveal: React.FC<{
  mode?: "mark" | "wordmark" | "lockup" | "tagline";
  size?: number;
  showGlow?: boolean;
}> = ({ mode = "lockup", size = 420, showGlow = true }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 18, stiffness: 90 } });
  const opacity = interpolate(frame, [0, 12], [0, 1], {
    extrapolateRight: "clamp",
  });
  const y = interpolate(enter, [0, 1], [28, 0]);
  const scale = interpolate(enter, [0, 1], [0.92, 1]);
  const src =
    mode === "mark"
      ? images.mark
      : mode === "wordmark"
        ? images.wordmark
        : mode === "tagline"
          ? images.tagline
          : images.lockup;

  return (
    <div
      style={{
        opacity,
        transform: `translateY(${y}px) scale(${scale})`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 18,
      }}
    >
      {showGlow ? (
        <div
          style={{
            position: "absolute",
            width: size * 0.9,
            height: size * 0.35,
            borderRadius: "50%",
            background: `radial-gradient(circle, ${COLORS.blue}55, transparent 70%)`,
            filter: "blur(28px)",
            zIndex: 0,
          }}
        />
      ) : null}
      <Img
        src={src}
        style={{
          width: size,
          height: "auto",
          objectFit: "contain",
          position: "relative",
          zIndex: 1,
        }}
      />
    </div>
  );
};
