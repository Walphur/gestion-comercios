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
import { images } from "../lib/assets";
import {
  SHORT_SPOTS_V2,
  V2_CLOSE_START,
  V2_SHOT_STARTS,
  type ShortShotV2,
  type ShortSpotId,
  type ShotMotion,
} from "../lib/shortsV2";
import { COLORS, FPS } from "../lib/theme";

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

function motionTransform(motion: ShotMotion, frame: number, duration: number) {
  const t = Math.min(1, Math.max(0, frame / Math.max(1, duration)));
  switch (motion) {
    case "softZoom": {
      const scale = interpolate(t, [0, 1], [1, 1.028], { extrapolateRight: "clamp" });
      return `scale(${scale})`;
    }
    case "drift": {
      const x = interpolate(t, [0, 1], [0, -10], { extrapolateRight: "clamp" });
      return `translateX(${x}px) scale(1.01)`;
    }
    default:
      return "scale(1)";
  }
}

const ProductStage: React.FC<{
  shot: ShortShotV2;
  vertical: boolean;
  durationInFrames: number;
}> = ({ shot, vertical, durationInFrames }) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(
    frame,
    [0, 5, durationInFrames - 10, durationInFrames - 2],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  const transform = motionTransform(shot.motion, frame, durationInFrames - 8);

  if (vertical) {
    // Panel 16:9 centrado: anuncio vertical nativo, sin letterbox interno.
    const fit = shot.fit ?? "contain";
    return (
      <AbsoluteFill style={{ opacity }}>
        <div
          style={{
            position: "absolute",
            left: "5%",
            right: "5%",
            top: 150,
            bottom: 100,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              width: "100%",
              maxHeight: "100%",
              aspectRatio: "16 / 9",
              borderRadius: 22,
              overflow: "hidden",
              border: `1px solid ${COLORS.night3}`,
              boxShadow: "0 28px 60px -22px rgba(0,0,0,0.85)",
              background: "#070d18",
            }}
          >
            <Img
              src={shot.src}
              style={{
                width: "100%",
                height: "100%",
                objectFit: fit,
                objectPosition: shot.focus,
                transform,
                transformOrigin: "center center",
              }}
            />
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  // Horizontal: producto protagonista (~76% ancho).
  return (
    <AbsoluteFill style={{ opacity }}>
      <div
        style={{
          position: "absolute",
          left: "12%",
          width: "76%",
          top: 48,
          bottom: 120,
          borderRadius: 20,
          overflow: "hidden",
          border: `1px solid ${COLORS.night3}`,
          boxShadow: "0 32px 70px -24px rgba(0,0,0,0.8)",
          background: "#0a1018",
        }}
      >
        <Img
          src={shot.src}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            objectPosition: shot.focus,
            transform,
            transformOrigin: "center top",
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

const CopyBand: React.FC<{
  text: string;
  sub?: string;
  vertical?: boolean;
}> = ({ text, sub, vertical }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 18, stiffness: 140 } });
  const opacity = interpolate(frame, [0, 4], [0, 1], { extrapolateRight: "clamp" });

  if (vertical) {
    return (
      <AbsoluteFill style={{ opacity, pointerEvents: "none" }}>
        <div
          style={{
            position: "absolute",
            top: 52,
            left: 36,
            right: 36,
            transform: `translateY(${(1 - enter) * 12}px)`,
            textAlign: "center",
          }}
        >
          <div
            style={{
              color: COLORS.white,
              fontSize: 44,
              fontWeight: 700,
              fontFamily: "Sora, sans-serif",
              lineHeight: 1.1,
              textShadow: "0 6px 20px rgba(0,0,0,0.55)",
            }}
          >
            {text}
          </div>
          {sub ? (
            <div
              style={{
                marginTop: 8,
                color: COLORS.onDark,
                fontSize: 24,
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
  }

  return (
    <AbsoluteFill style={{ opacity, pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          left: "12%",
          bottom: 36,
          maxWidth: "55%",
          transform: `translateY(${(1 - enter) * 10}px)`,
          padding: "14px 18px",
          borderRadius: 14,
          background: "rgba(11, 20, 34, 0.72)",
          border: `1px solid ${COLORS.night3}`,
          backdropFilter: "blur(8px)",
        }}
      >
        <div
          style={{
            color: COLORS.white,
            fontSize: 34,
            fontWeight: 700,
            fontFamily: "Sora, sans-serif",
            lineHeight: 1.15,
          }}
        >
          {text}
        </div>
        {sub ? (
          <div
            style={{
              marginTop: 6,
              color: COLORS.onDark,
              fontSize: 20,
              fontFamily: "DM Sans, sans-serif",
            }}
          >
            {sub}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

const CloseCard: React.FC<{
  tagline: string;
  cta: string;
  vertical?: boolean;
}> = ({ tagline, cta, vertical }) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 6], [0, 1], { extrapolateRight: "clamp" });
  const scale = interpolate(frame, [0, 10], [0.97, 1], { extrapolateRight: "clamp" });

  return (
    <AbsoluteFill
      style={{
        opacity,
        justifyContent: "center",
        alignItems: "center",
        background: `radial-gradient(80% 60% at 50% 40%, ${COLORS.blue}22, transparent 55%), ${COLORS.nightDeep}`,
      }}
    >
      <div
        style={{
          transform: `scale(${scale})`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
          padding: vertical ? 40 : 48,
        }}
      >
        <Img
          src={images.lockup}
          style={{
            width: vertical ? 340 : 420,
            height: "auto",
            objectFit: "contain",
          }}
        />
        <div
          style={{
            marginTop: 18,
            color: COLORS.white,
            fontSize: vertical ? 28 : 30,
            fontFamily: "Sora, sans-serif",
            fontWeight: 650,
          }}
        >
          {tagline}
        </div>
        <div
          style={{
            marginTop: 14,
            padding: "10px 22px",
            borderRadius: 999,
            background: COLORS.blue,
            color: COLORS.white,
            fontSize: 20,
            fontFamily: "DM Sans, sans-serif",
            fontWeight: 650,
            boxShadow: `0 12px 28px -10px ${COLORS.blue}99`,
          }}
        >
          {cta}
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const WalqoShortV2: React.FC<{
  spotId: ShortSpotId;
  vertical?: boolean;
}> = ({ spotId, vertical = true }) => {
  const spot = SHORT_SPOTS_V2[spotId];
  const closeFrom = Math.round(V2_CLOSE_START * FPS);

  const shotDurations = V2_SHOT_STARTS.map((start, i) => {
    const next = i < V2_SHOT_STARTS.length - 1 ? V2_SHOT_STARTS[i + 1]! : V2_CLOSE_START;
    return Math.round((next - start) * FPS) + 12; // overlap crossfade
  });

  return (
    <AbsoluteFill>
      <BrandBackdrop accent={spotId === "gastro" ? "violet" : "blue"} />

      {spot.shots.map((shot, i) => {
        const from = Math.round(V2_SHOT_STARTS[i]! * FPS);
        const durationInFrames = shotDurations[i]!;
        return (
          <Sequence key={`shot-${i}`} from={from} durationInFrames={durationInFrames} layout="none">
            <ProductStage shot={shot} vertical={vertical} durationInFrames={durationInFrames} />
          </Sequence>
        );
      })}

      {spot.beats.map((b, i) => {
        const from = Math.round(b.at * FPS);
        const durationInFrames = Math.max(20, Math.round((b.end - b.at) * FPS));
        return (
          <Sequence key={`beat-${i}`} from={from} durationInFrames={durationInFrames} layout="none">
            <CopyBand text={b.text} sub={b.sub} vertical={vertical} />
          </Sequence>
        );
      })}

      <Sequence from={closeFrom} layout="none">
        <CloseCard tagline={spot.tagline} cta={spot.cta} vertical={vertical} />
      </Sequence>

      <Audio src={staticFile(`audio/shorts/${spot.id}.wav`)} volume={1} />
      <Audio src={staticFile("audio/music-short.wav")} volume={0.11} />
    </AbsoluteFill>
  );
};
