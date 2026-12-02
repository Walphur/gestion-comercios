import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { DesktopMockup } from "../components/DesktopMockup";
import { WebMockup } from "../components/WebMockup";
import { shots } from "../lib/assets";
import { COLORS } from "../lib/theme";

export const SceneTech: React.FC<{ vertical?: boolean }> = ({ vertical }) => {
  const frame = useCurrentFrame();
  const a = interpolate(frame, [8, 24], [0, 1], { extrapolateRight: "clamp" });
  const b = interpolate(frame, [40, 56], [0, 1], { extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ padding: vertical ? 36 : 56 }}>
      <div
        style={{
          color: COLORS.white,
          fontSize: vertical ? 30 : 38,
          fontFamily: "Sora, sans-serif",
          fontWeight: 700,
          marginBottom: 10,
        }}
      >
        Tecnología según tu operación
      </div>
      <div
        style={{
          color: COLORS.onDarkMuted,
          fontSize: 18,
          fontFamily: "DM Sans, sans-serif",
          marginBottom: 28,
          maxWidth: 820,
        }}
      >
        Dos modalidades independientes. Cada una guarda sus datos por su lado: no se sincronizan solas.
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: vertical ? "column" : "row",
          gap: vertical ? 28 : 40,
          alignItems: "stretch",
        }}
      >
        <div style={{ flex: 1, opacity: a }}>
          <div
            style={{
              color: COLORS.teal,
              fontFamily: "DM Sans, sans-serif",
              fontSize: 14,
              letterSpacing: "0.16em",
              textTransform: "uppercase",
              marginBottom: 12,
            }}
          >
            WalQo Escritorio
          </div>
          <DesktopMockup src={shots.caja} width={vertical ? 700 : 780} label="PC del local" />
          <div style={{ marginTop: 12, color: COLORS.onDarkMuted, fontFamily: "DM Sans, sans-serif", fontSize: 16 }}>
            Ideal para la computadora del local. Tras el alta, podés seguir vendiendo sin internet.
          </div>
        </div>
        <div style={{ flex: 1, opacity: b }}>
          <div
            style={{
              color: COLORS.blueBright,
              fontFamily: "DM Sans, sans-serif",
              fontSize: 14,
              letterSpacing: "0.16em",
              textTransform: "uppercase",
              marginBottom: 12,
            }}
          >
            WalQo Web
          </div>
          <WebMockup desktopSrc={shots.gastroInicio} phoneSrc={shots.mozoMesas} width={vertical ? 700 : 760} />
          <div style={{ marginTop: 12, color: COLORS.onDarkMuted, fontFamily: "DM Sans, sans-serif", fontSize: 16 }}>
            Navegador y dispositivos de la misma operación en la nube. Ideal para gastronomía y equipos multi-dispositivo.
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
