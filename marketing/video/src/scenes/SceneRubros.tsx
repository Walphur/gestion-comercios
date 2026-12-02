import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import { RubroShowcase } from "../components/RubroShowcase";
import { RUBRO_BEATS } from "../lib/assets";
import { COLORS } from "../lib/theme";

const PER = 86;

export const SceneRubros: React.FC<{ vertical?: boolean }> = ({ vertical }) => {
  return (
    <AbsoluteFill>
      <div
        style={{
          position: "absolute",
          top: vertical ? 36 : 48,
          left: vertical ? 40 : 64,
          zIndex: 2,
          color: COLORS.onDarkMuted,
          fontSize: 14,
          letterSpacing: "0.2em",
          textTransform: "uppercase",
          fontFamily: "DM Sans, sans-serif",
        }}
      >
        Se adapta a tu actividad
      </div>
      {RUBRO_BEATS.map((r, i) => (
        <Sequence key={r.name} from={i * PER} durationInFrames={PER} layout="none">
          <RubroShowcase
            name={r.name}
            need={r.need}
            answer={r.answer}
            shot={r.shot}
            vertical={vertical}
          />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
