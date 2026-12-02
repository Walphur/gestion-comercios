import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS } from "../lib/theme";

export const FeatureCard: React.FC<{
  title: string;
  subtitle?: string;
  delay?: number;
  index?: number;
}> = ({ title, subtitle, delay = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const local = Math.max(0, frame - delay);
  const enter = spring({ frame: local, fps, config: { damping: 14 } });
  const opacity = interpolate(local, [0, 8], [0, 1], { extrapolateRight: "clamp" });

  return (
    <div
      style={{
        opacity,
        transform: `translateY(${(1 - enter) * 18}px)`,
        padding: "18px 20px",
        borderRadius: 16,
        background: "rgba(255,255,255,0.04)",
        border: `1px solid ${COLORS.night3}`,
        minWidth: 160,
      }}
    >
      <div
        style={{
          color: COLORS.white,
          fontSize: 22,
          fontWeight: 650,
          fontFamily: "Sora, sans-serif",
        }}
      >
        {title}
      </div>
      {subtitle ? (
        <div
          style={{
            marginTop: 6,
            color: COLORS.onDarkMuted,
            fontSize: 15,
            fontFamily: "DM Sans, sans-serif",
          }}
        >
          {subtitle}
        </div>
      ) : null}
    </div>
  );
};
