import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import { ProductShowcase } from "../components/ProductShowcase";
import { shots } from "../lib/assets";
import { COLORS } from "../lib/theme";

const BEATS = [
  { src: shots.pos, caption: "Punto de venta", frames: 90 },
  { src: shots.productos, caption: "Productos", frames: 75 },
  { src: shots.stock, caption: "Stock", frames: 75 },
  { src: shots.fiado, caption: "Clientes y fiado", frames: 75 },
  { src: shots.caja, caption: "Caja", frames: 75 },
  { src: shots.reportes, caption: "Reportes", frames: 90 },
];

export const SceneGeneral: React.FC<{ vertical?: boolean }> = ({ vertical }) => {
  let from = 0;
  return (
    <AbsoluteFill style={{ padding: vertical ? 36 : 56 }}>
      <div
        style={{
          color: COLORS.blueBright,
          fontSize: 14,
          letterSpacing: "0.22em",
          textTransform: "uppercase",
          fontFamily: "DM Sans, sans-serif",
          marginBottom: 8,
        }}
      >
        Gestión general
      </div>
      <div
        style={{
          color: COLORS.white,
          fontSize: vertical ? 30 : 38,
          fontFamily: "Sora, sans-serif",
          fontWeight: 700,
          marginBottom: 24,
        }}
      >
        La información del comercio, ordenada
      </div>
      {BEATS.map((b) => {
        const start = from;
        from += b.frames;
        return (
          <Sequence key={b.caption} from={start} durationInFrames={b.frames} layout="none">
            <div style={{ position: "absolute", left: vertical ? 36 : 56, right: vertical ? 36 : 56, top: vertical ? 140 : 130 }}>
              <ProductShowcase src={b.src} caption={b.caption} width={vertical ? 900 : 1100} />
            </div>
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
