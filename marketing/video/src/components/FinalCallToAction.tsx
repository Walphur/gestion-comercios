import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { LogoReveal } from "./LogoReveal";
import { COLORS } from "../lib/theme";

export const FinalCallToAction: React.FC<{ vertical?: boolean }> = ({ vertical }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 16 } });
  const line1 = interpolate(frame, [20, 35], [0, 1], { extrapolateRight: "clamp" });
  const line2 = interpolate(frame, [45, 60], [0, 1], { extrapolateRight: "clamp" });
  const cta = interpolate(frame, [75, 90], [0, 1], { extrapolateRight: "clamp" });

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        textAlign: "center",
        padding: vertical ? 48 : 80,
        transform: `scale(${0.96 + enter * 0.04})`,
      }}
    >
      <LogoReveal mode="lockup" size={vertical ? 340 : 460} />
      <div
        style={{
          marginTop: 36,
          opacity: line1,
          color: COLORS.onDark,
          fontSize: vertical ? 26 : 30,
          fontFamily: "DM Sans, sans-serif",
          maxWidth: 760,
          lineHeight: 1.35,
        }}
      >
        Tu negocio tiene mucho por hacer. Dejá que WalQo te ayude a gestionarlo.
      </div>
      <div
        style={{
          marginTop: 28,
          opacity: line2,
          color: COLORS.white,
          fontSize: vertical ? 34 : 42,
          fontFamily: "Sora, sans-serif",
          fontWeight: 700,
        }}
      >
        Tu negocio, bajo control.
      </div>
      <div
        style={{
          marginTop: 34,
          opacity: cta,
          padding: "14px 28px",
          borderRadius: 999,
          background: COLORS.blue,
          color: COLORS.white,
          fontSize: 22,
          fontFamily: "DM Sans, sans-serif",
          fontWeight: 650,
          boxShadow: `0 16px 40px -12px ${COLORS.blue}99`,
        }}
      >
        walqo.pro
      </div>
    </AbsoluteFill>
  );
};
