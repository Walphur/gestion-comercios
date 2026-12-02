import React from "react";
import { AbsoluteFill, Img, interpolate, useCurrentFrame } from "remotion";
import { COLORS } from "../lib/theme";

export const RubroShowcase: React.FC<{
  name: string;
  need: string;
  answer: string;
  shot: string;
  vertical?: boolean;
}> = ({ name, need, answer, shot, vertical }) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 8, 55, 68], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const scale = interpolate(frame, [0, 68], [1.04, 1.1], { extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ opacity, justifyContent: "center", alignItems: "center" }}>
      <div
        style={{
          display: "flex",
          flexDirection: vertical ? "column" : "row",
          gap: vertical ? 28 : 48,
          alignItems: "center",
          padding: vertical ? 48 : 64,
          width: "100%",
          maxWidth: vertical ? 920 : 1500,
        }}
      >
        <div style={{ flex: vertical ? undefined : 1.15, width: vertical ? "100%" : undefined }}>
          <div
            style={{
              borderRadius: 20,
              overflow: "hidden",
              border: `1px solid ${COLORS.night3}`,
              boxShadow: "0 30px 70px -28px rgba(0,0,0,0.85)",
            }}
          >
            <Img
              src={shot}
              style={{
                width: "100%",
                height: vertical ? 420 : 520,
                objectFit: "cover",
                objectPosition: "top center",
                transform: `scale(${scale})`,
              }}
            />
          </div>
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              color: COLORS.blueBright,
              fontSize: 14,
              letterSpacing: "0.22em",
              textTransform: "uppercase",
              fontFamily: "DM Sans, sans-serif",
              marginBottom: 12,
            }}
          >
            Rubro
          </div>
          <div
            style={{
              color: COLORS.white,
              fontSize: vertical ? 40 : 48,
              fontWeight: 700,
              fontFamily: "Sora, sans-serif",
              lineHeight: 1.1,
              marginBottom: 18,
            }}
          >
            {name}
          </div>
          <div
            style={{
              color: COLORS.onDarkMuted,
              fontSize: 22,
              fontFamily: "DM Sans, sans-serif",
              marginBottom: 10,
            }}
          >
            {need}
          </div>
          <div
            style={{
              color: COLORS.teal,
              fontSize: 20,
              fontFamily: "DM Sans, sans-serif",
              fontWeight: 600,
            }}
          >
            {answer}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
