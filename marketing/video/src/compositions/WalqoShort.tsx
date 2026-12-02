import React from "react";
import {
  AbsoluteFill,
  Audio,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { loadFont as loadSora } from "@remotion/google-fonts/Sora";
import { loadFont as loadDmSans } from "@remotion/google-fonts/DMSans";
import { BrandBackdrop } from "../components/BrandBackdrop";
import { LogoReveal } from "../components/LogoReveal";
import { images } from "../lib/assets";
import { SHORT_SPOTS, type ShortSpotId } from "../lib/shorts";
import { COLORS } from "../lib/theme";

loadSora("normal", {
  weights: ["600", "700"],
  subsets: ["latin"],
  ignoreTooManyRequestsWarning: true,
});
loadDmSans("normal", {
  weights: ["400", "500", "600"],
  subsets: ["latin"],
  ignoreTooManyRequestsWarning: true,
});

const ShotBeat: React.FC<{ src: string; vertical?: boolean }> = ({ src, vertical }) => {
  const frame = useCurrentFrame();
  const scale = interpolate(frame, [0, 100], [1.04, 1.12], { extrapolateRight: "clamp" });
  // Crossfade largo: evita flash del fondo entre tomas.
  const opacity = interpolate(frame, [0, 6, 92, 108], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ opacity, justifyContent: "center", alignItems: "center", padding: vertical ? 36 : 64 }}>
      <div
        style={{
          width: "100%",
          maxWidth: vertical ? 980 : 1280,
          borderRadius: vertical ? 28 : 22,
          overflow: "hidden",
          border: `1px solid ${COLORS.night3}`,
          boxShadow: "0 30px 70px -24px rgba(0,0,0,0.85)",
        }}
      >
        <Img
          src={src}
          style={{
            width: "100%",
            height: vertical ? 720 : 620,
            objectFit: "cover",
            objectPosition: "top center",
            transform: `scale(${scale})`,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

const CopyOverlay: React.FC<{
  text: string;
  sub?: string;
  vertical?: boolean;
}> = ({ text, sub, vertical }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 120 } });
  const opacity = interpolate(frame, [0, 6], [0, 1], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill
      style={{
        opacity,
        justifyContent: vertical ? "flex-start" : "flex-end",
        alignItems: vertical ? "center" : "flex-start",
        padding: vertical ? "72px 40px" : "64px 72px",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          transform: `translateY(${(1 - enter) * 18}px)`,
          maxWidth: vertical ? 920 : 720,
          textAlign: vertical ? "center" : "left",
        }}
      >
        <div
          style={{
            color: COLORS.white,
            fontSize: vertical ? 54 : 56,
            fontWeight: 700,
            fontFamily: "Sora, sans-serif",
            lineHeight: 1.08,
            textShadow: "0 8px 28px rgba(0,0,0,0.55)",
          }}
        >
          {text}
        </div>
        {sub ? (
          <div
            style={{
              marginTop: 12,
              color: COLORS.onDark,
              fontSize: vertical ? 28 : 28,
              fontFamily: "DM Sans, sans-serif",
              fontWeight: 500,
            }}
          >
            {sub}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

export const WalqoShort: React.FC<{
  spotId: ShortSpotId;
  vertical?: boolean;
}> = ({ spotId, vertical = true }) => {
  const spot = SHORT_SPOTS[spotId];
  const frame = useCurrentFrame();
  const showLogo = frame >= 12.2 * 30;
  const logoOp = interpolate(frame, [12.2 * 30, 12.8 * 30], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const perShot = 90; // 3 s (con overlap de crossfade)

  return (
    <AbsoluteFill>
      <BrandBackdrop accent={spotId === "gastro" ? "violet" : "blue"} />

      {spot.shots.map((src, i) => (
        <Sequence key={`${spot.id}-${i}`} from={i * perShot} durationInFrames={perShot + 20} layout="none">
          <ShotBeat src={src} vertical={vertical} />
        </Sequence>
      ))}


      {spot.beats.map((b, i) => {
        const from = Math.round(b.at * 30);
        const nextAt = spot.beats[i + 1]?.at ?? 12.2;
        const durationInFrames = Math.max(24, Math.round((nextAt - b.at) * 30));
        return (
          <Sequence key={`beat-${i}`} from={from} durationInFrames={durationInFrames} layout="none">
            <CopyOverlay text={b.text} sub={b.sub} vertical={vertical} />
          </Sequence>
        );
      })}

      {showLogo ? (
        <AbsoluteFill
          style={{
            opacity: logoOp,
            justifyContent: "flex-end",
            alignItems: "center",
            paddingBottom: vertical ? 110 : 56,
          }}
        >
          <LogoReveal mode="lockup" size={vertical ? 280 : 320} showGlow />
          <div
            style={{
              marginTop: 14,
              color: COLORS.blueBright,
              fontFamily: "DM Sans, sans-serif",
              fontSize: 20,
              fontWeight: 600,
            }}
          >
            {spot.cta}
          </div>
        </AbsoluteFill>
      ) : null}

      <Audio src={staticFile(`audio/shorts/${spot.id}.wav`)} volume={1} />
      <Audio src={staticFile("audio/music-short.wav")} volume={0.12} />
    </AbsoluteFill>
  );
};

/** Evita tree-shake raro de images en algunos bundles. */
export const _logoRef = images.mark;
