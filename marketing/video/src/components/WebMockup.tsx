import React from "react";
import { Img } from "remotion";
import { COLORS } from "../lib/theme";

export const WebMockup: React.FC<{
  desktopSrc: string;
  phoneSrc?: string;
  width?: number;
}> = ({ desktopSrc, phoneSrc, width = 780 }) => {
  return (
    <div style={{ position: "relative", width, height: Math.round(width * 0.72) }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 20,
          width: width * 0.78,
          borderRadius: 16,
          overflow: "hidden",
          border: `1px solid ${COLORS.night3}`,
          boxShadow: "0 30px 60px -24px rgba(0,0,0,0.7)",
          background: COLORS.night,
        }}
      >
        <div style={{ height: 22, background: COLORS.night2 }} />
        <Img
          src={desktopSrc}
          style={{ width: "100%", height: Math.round(width * 0.48), objectFit: "cover", objectPosition: "top" }}
        />
      </div>
      {phoneSrc ? (
        <div
          style={{
            position: "absolute",
            right: 0,
            bottom: 0,
            width: width * 0.28,
            borderRadius: 28,
            padding: 8,
            background: "#070d18",
            border: `1px solid ${COLORS.night3}`,
            boxShadow: `0 24px 40px -16px rgba(0,0,0,0.8), 0 0 0 1px ${COLORS.teal}44`,
          }}
        >
          <Img
            src={phoneSrc}
            style={{
              width: "100%",
              height: Math.round(width * 0.55),
              objectFit: "cover",
              borderRadius: 20,
              display: "block",
            }}
          />
        </div>
      ) : null}
    </div>
  );
};
