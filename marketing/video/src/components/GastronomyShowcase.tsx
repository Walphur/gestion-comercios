import React from "react";
import { AbsoluteFill, Img, interpolate, useCurrentFrame } from "remotion";
import { shots } from "../lib/assets";
import { COLORS } from "../lib/theme";
import { WebMockup } from "./WebMockup";

const SUBTYPES = [
  { label: "Restaurante", detail: "Mesas, mozos y cocina" },
  { label: "Rotisería", detail: "Mostrador, retiro y delivery" },
  { label: "Pizzería", detail: "Cocina, retiro y delivery" },
];

export const GastronomyShowcase: React.FC<{ vertical?: boolean }> = ({ vertical }) => {
  const frame = useCurrentFrame();
  const phase = Math.min(2, Math.floor(frame / 70));
  const panels = [
    { src: shots.gastroMesas, caption: "Salón y mesas" },
    { src: shots.mozoComanda, caption: "Mozo desde el celular" },
    { src: shots.cartaQr, caption: "Pedido por QR" },
    { src: shots.gastroCuenta, caption: "Cuenta y cobro" },
  ];
  const active = panels[Math.min(panels.length - 1, Math.floor(frame / 55))];
  const chipOpacity = interpolate(frame, [10, 25], [0, 1], { extrapolateRight: "clamp" });

  return (
    <AbsoluteFill
      style={{
        padding: vertical ? 40 : 64,
        justifyContent: "center",
      }}
    >
      <div
        style={{
          color: COLORS.violet,
          fontSize: 14,
          letterSpacing: "0.24em",
          textTransform: "uppercase",
          fontFamily: "DM Sans, sans-serif",
          marginBottom: 10,
        }}
      >
        WalQo Web · Gastronomía
      </div>
      <div
        style={{
          color: COLORS.white,
          fontSize: vertical ? 34 : 44,
          fontFamily: "Sora, sans-serif",
          fontWeight: 700,
          marginBottom: 22,
          maxWidth: 900,
        }}
      >
        Operatoria de salón, cocina y pedidos
      </div>

      <div style={{ display: "flex", gap: 10, marginBottom: 28, opacity: chipOpacity, flexWrap: "wrap" }}>
        {SUBTYPES.map((s, i) => (
          <div
            key={s.label}
            style={{
              padding: "10px 16px",
              borderRadius: 999,
              border: `1px solid ${i === phase ? COLORS.blue : COLORS.night3}`,
              background: i === phase ? `${COLORS.blue}33` : "rgba(255,255,255,0.03)",
              color: COLORS.onDark,
              fontFamily: "DM Sans, sans-serif",
              fontSize: 15,
            }}
          >
            <strong style={{ color: COLORS.white }}>{s.label}</strong>
            <span style={{ color: COLORS.onDarkMuted }}> · {s.detail}</span>
          </div>
        ))}
      </div>

      {vertical ? (
        <div style={{ borderRadius: 18, overflow: "hidden", border: `1px solid ${COLORS.night3}` }}>
          <Img
            src={active.src}
            style={{ width: "100%", height: 520, objectFit: "cover", objectPosition: "top" }}
          />
          <div
            style={{
              padding: 16,
              background: COLORS.night2,
              color: COLORS.onDarkMuted,
              fontFamily: "DM Sans, sans-serif",
            }}
          >
            {active.caption}
          </div>
        </div>
      ) : (
        <div style={{ display: "flex", gap: 40, alignItems: "center" }}>
          <WebMockup desktopSrc={shots.gastroMesas} phoneSrc={shots.mozoMesas} width={820} />
          <div style={{ display: "flex", flexDirection: "column", gap: 14, maxWidth: 360 }}>
            {[
              "Mesas y comandas",
              "Cocina con tiempos",
              "QR por mesa",
              "Delivery y retiro",
              "Cobro parcial de mesa",
            ].map((t) => (
              <div
                key={t}
                style={{
                  color: COLORS.onDark,
                  fontSize: 22,
                  fontFamily: "DM Sans, sans-serif",
                  paddingLeft: 14,
                  borderLeft: `3px solid ${COLORS.teal}`,
                }}
              >
                {t}
              </div>
            ))}
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};
