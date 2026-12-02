import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { COLORS, FPS } from "../lib/theme";
import subtitleCues from "./subtitleCues.json";

/** Líneas alineadas al guión (por bloque de escena). */
export const SUBTITLE_CUES: Array<{ start: number; end: number; text: string }> =
  subtitleCues;


export const Subtitles: React.FC<{ vertical?: boolean }> = ({ vertical }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const cue = SUBTITLE_CUES.find((c) => t >= c.start && t < c.end);
  if (!cue) return null;
  const localStart = (t - cue.start) * FPS;
  const opacity = interpolate(localStart, [0, 6], [0, 1], { extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", pointerEvents: "none" }}>
      <div
        style={{
          opacity,
          marginBottom: vertical ? 72 : 48,
          maxWidth: vertical ? "88%" : "70%",
          padding: "12px 18px",
          borderRadius: 12,
          background: "rgba(11, 20, 34, 0.78)",
          border: `1px solid ${COLORS.night3}`,
          color: COLORS.white,
          fontSize: vertical ? 22 : 24,
          fontFamily: "DM Sans, sans-serif",
          textAlign: "center",
          lineHeight: 1.3,
        }}
      >
        {cue.text}
      </div>
    </AbsoluteFill>
  );
};
