import React from "react";
import { Img } from "remotion";
import { COLORS } from "../lib/theme";

export const DesktopMockup: React.FC<{
  src: string;
  width?: number;
  label?: string;
}> = ({ src, width = 920, label }) => {
  const screenW = width;
  const screenH = Math.round(width * 0.58);
  return (
    <div style={{ width: screenW, display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div
        style={{
          width: screenW,
          borderRadius: 18,
          border: `1px solid ${COLORS.night3}`,
          background: "#0a1018",
          boxShadow: `0 40px 80px -30px rgba(0,0,0,0.75), 0 0 0 1px ${COLORS.blue}33`,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            height: 28,
            background: COLORS.night2,
            display: "flex",
            alignItems: "center",
            gap: 6,
            paddingLeft: 12,
          }}
        >
          {["#ef4444", "#eab308", "#22c55e"].map((c) => (
            <div key={c} style={{ width: 8, height: 8, borderRadius: 99, background: c }} />
          ))}
          {label ? (
            <span
              style={{
                marginLeft: 10,
                color: COLORS.onDarkMuted,
                fontSize: 12,
                fontFamily: "DM Sans, sans-serif",
              }}
            >
              {label}
            </span>
          ) : null}
        </div>
        <Img
          src={src}
          style={{
            width: screenW,
            height: screenH,
            objectFit: "cover",
            objectPosition: "top center",
            display: "block",
          }}
        />
      </div>
    </div>
  );
};
