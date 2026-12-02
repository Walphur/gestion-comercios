import React from "react";
import { Img, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS } from "../lib/theme";

export const ProductShowcase: React.FC<{
  src: string;
  caption?: string;
  width?: number;
  delay?: number;
}> = ({ src, caption, width = 860, delay = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const local = Math.max(0, frame - delay);
  const enter = spring({ frame: local, fps, config: { damping: 16, stiffness: 100 } });
  const opacity = interpolate(local, [0, 10], [0, 1], { extrapolateRight: "clamp" });
  const ken = interpolate(local, [0, 90], [1.02, 1.08], { extrapolateRight: "clamp" });

  return (
    <div
      style={{
        opacity,
        transform: `translateY(${(1 - enter) * 24}px)`,
        width,
      }}
    >
      <div
        style={{
          borderRadius: 20,
          overflow: "hidden",
          border: `1px solid ${COLORS.night3}`,
          boxShadow: `0 28px 70px -28px rgba(0,0,0,0.8), 0 0 0 1px ${COLORS.blue}22`,
        }}
      >
        <Img
          src={src}
          style={{
            width: "100%",
            height: Math.round(width * 0.56),
            objectFit: "cover",
            objectPosition: "top center",
            transform: `scale(${ken})`,
            transformOrigin: "center top",
          }}
        />
      </div>
      {caption ? (
        <div
          style={{
            marginTop: 14,
            color: COLORS.onDarkMuted,
            fontSize: 20,
            fontFamily: "DM Sans, sans-serif",
          }}
        >
          {caption}
        </div>
      ) : null}
    </div>
  );
};
