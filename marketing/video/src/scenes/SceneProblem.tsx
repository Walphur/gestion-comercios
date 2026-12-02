import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { FeatureCard } from "../components/FeatureCard";
import { COLORS } from "../lib/theme";

const NEEDS = [
  { title: "Ventas", subtitle: "Cola en el mostrador" },
  { title: "Productos", subtitle: "Precios desordenados" },
  { title: "Stock", subtitle: "Faltantes sin aviso" },
  { title: "Clientes", subtitle: "Fiado en libretas" },
  { title: "Caja", subtitle: "Cierre a ciegas" },
  { title: "Números", subtitle: "Datos dispersos" },
];

export const SceneProblem: React.FC<{ vertical?: boolean }> = ({ vertical }) => {
  const frame = useCurrentFrame();
  const titleOp = interpolate(frame, [8, 22], [0, 1], { extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ padding: vertical ? 40 : 72, justifyContent: "center" }}>
      <div
        style={{
          opacity: titleOp,
          color: COLORS.white,
          fontSize: vertical ? 34 : 44,
          fontFamily: "Sora, sans-serif",
          fontWeight: 700,
          maxWidth: 980,
          lineHeight: 1.2,
          marginBottom: 36,
        }}
      >
        Cada negocio tiene su ritmo.
        <span style={{ display: "block", color: COLORS.onDarkMuted, fontWeight: 500, marginTop: 12, fontSize: vertical ? 22 : 26, fontFamily: "DM Sans, sans-serif" }}>
          Todos necesitan control, organización y herramientas para crecer.
        </span>
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: vertical ? "1fr 1fr" : "repeat(3, minmax(0, 1fr))",
          gap: 14,
          maxWidth: 980,
        }}
      >
        {NEEDS.map((n, i) => (
          <FeatureCard key={n.title} title={n.title} subtitle={n.subtitle} delay={18 + i * 6} />
        ))}
      </div>
    </AbsoluteFill>
  );
};
