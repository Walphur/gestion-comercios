import { useEffect, useMemo, type CSSProperties } from "react";
import { useAppearance } from "../context/AppearanceContext";
import {
  CHRISTMAS_CORNER_GIFTS_SRC,
  CHRISTMAS_CORNER_TOP_SRC,
  CHRISTMAS_HTML_CLASS,
  NEW_YEAR_HTML_CLASS,
  currentSeasonKind,
} from "./constants";
import { armNewYearFireworkSound } from "./newYearSound";
import "./christmas.css";

const SNOW_COUNT = 28;

const CONFETTI_COUNT = 16;

const FIREWORKS = [
  { left: "18%", top: "9%", delay: "0s", size: "1" },
  { left: "86%", top: "8%", delay: "1.3s", size: "0.9" },
  { left: "72%", top: "15%", delay: "2.5s", size: "1.05" },
  { left: "34%", top: "13%", delay: "3.4s", size: "0.8" },
];

function ConfettiLayer() {
  const bits = useMemo(
    () =>
      Array.from({ length: CONFETTI_COUNT }, (_, i) => ({
        id: i,
        left: `${(i * 41) % 100}%`,
        width: 3 + (i % 3),
        height: 7 + (i % 4),
        duration: 11 + (i % 7) * 1.6,
        delay: -(i % 9) * 0.9,
        drift: `${(i % 6) * 12 - 30}px`,
        tone: i % 3,
      })),
    [],
  );

  return (
    <div className="season-confetti-layer" aria-hidden>
      {FIREWORKS.map((burst) => (
        <span
          key={`${burst.left}-${burst.delay}`}
          className="season-firework"
          style={{
            left: burst.left,
            top: burst.top,
            animationDelay: burst.delay,
            ["--firework-scale" as string]: burst.size,
          } as CSSProperties}
        />
      ))}
      {bits.map((bit) => (
        <span
          key={bit.id}
          className={`season-confetti season-confetti--${bit.tone}`}
          style={{
            left: bit.left,
            width: bit.width,
            height: bit.height,
            animationDuration: `${bit.duration}s`,
            animationDelay: `${bit.delay}s`,
            ["--confetti-drift" as string]: bit.drift,
          } as CSSProperties}
        />
      ))}
    </div>
  );
}

function SnowLayer() {
  const flakes = useMemo(
    () =>
      Array.from({ length: SNOW_COUNT }, (_, i) => ({
        id: i,
        left: `${(i * 37) % 100}%`,
        size: 2 + (i % 4),
        duration: 14 + (i % 9) * 2,
        delay: -(i % 12) * 1.1,
        drift: `${(i % 5) * 14 - 28}px`,
      })),
    [],
  );

  return (
    <div className="christmas-snow-layer" aria-hidden>
      {flakes.map((f) => (
        <span
          key={f.id}
          className="christmas-snowflake"
          style={{
            left: f.left,
            width: f.size,
            height: f.size,
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
            ["--snow-drift" as string]: f.drift,
          } as CSSProperties}
        />
      ))}
    </div>
  );
}

export function ChristmasMainOverlays() {
  const { christmasTheme } = useAppearance();
  if (!christmasTheme || currentSeasonKind() === "newyear") return null;
  return (
    <>
      <img
        src={CHRISTMAS_CORNER_TOP_SRC}
        alt=""
        aria-hidden
        draggable={false}
        className="christmas-corner-top"
      />
      <img
        src={CHRISTMAS_CORNER_GIFTS_SRC}
        alt=""
        aria-hidden
        draggable={false}
        className="christmas-corner-gifts"
      />
    </>
  );
}

export function ChristmasThemeSync() {
  const { christmasTheme } = useAppearance();

  const newYear = christmasTheme && currentSeasonKind() === "newyear";

  useEffect(() => {
    document.documentElement.classList.toggle(CHRISTMAS_HTML_CLASS, christmasTheme);
    document.documentElement.classList.toggle(NEW_YEAR_HTML_CLASS, newYear);
    return () => {
      document.documentElement.classList.remove(CHRISTMAS_HTML_CLASS);
      document.documentElement.classList.remove(NEW_YEAR_HTML_CLASS);
    };
  }, [christmasTheme, newYear]);

  useEffect(() => {
    if (!newYear) return;
    return armNewYearFireworkSound();
  }, [newYear]);

  if (!christmasTheme) return null;

  return newYear ? <ConfettiLayer /> : <SnowLayer />;
}

export default function ChristmasShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ChristmasThemeSync />
      {children}
    </>
  );
}