import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { DesktopMockup } from "../components/DesktopMockup";
import { LogoReveal } from "../components/LogoReveal";
import { shots } from "../lib/assets";
import { COLORS } from "../lib/theme";

export const ScenePresent: React.FC<{ vertical?: boolean }> = ({ vertical }) => {
  const frame = useCurrentFrame();
  const showUi = interpolate(frame, [55, 75], [0, 1], { extrapolateRight: "clamp" });
  const showCopy = interpolate(frame, [30, 48], [0, 1], { extrapolateRight: "clamp" });

  return (
    <AbsoluteFill
      style={{
        padding: vertical ? 36 : 64,
        display: "flex",
        flexDirection: vertical ? "column" : "row",
        alignItems: "center",
        justifyContent: "center",
        gap: vertical ? 28 : 56,
      }}
    >
      <div style={{ flex: 1, displayItems: vertical ? "center" : "flex-start", display: "flex", flexDirection: "column" }}>
        <LogoReveal mode="lockup" size={vertical ? 300 : 380} />
        <div
          style={{
            opacity: showCopy,
            marginTop: 28,
            color: COLORS.onDark,
            fontSize: vertical ? 22 : 26,
            fontFamily: "DM Sans, sans-serif",
            maxWidth: 520,
            lineHeight: 1.4,
            textAlign: vertical ? "center" : "left",
          }}
        >
          Un sistema de gestión para simplificar el trabajo diario y tener el negocio bajo control.
        </div>
      </div>
      <div style={{ opacity: showUi, flex: 1.1 }}>
        <DesktopMockup src={shots.inicio} width={vertical ? 720 : 880} label="WalQo · Inicio" />
      </div>
    </AbsoluteFill>
  );
};
