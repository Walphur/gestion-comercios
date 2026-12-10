import { useEffect, useMemo, type CSSProperties } from "react";
import { useAppearance } from "../context/AppearanceContext";
import {
  CHRISTMAS_CORNER_GIFTS_SRC,
  CHRISTMAS_CORNER_TOP_SRC,
  CHRISTMAS_HTML_CLASS,
} from "./constants";
import "./christmas.css";

const SNOW_COUNT = 28;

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
  if (!christmasTheme) return null;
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

  useEffect(() => {
    document.documentElement.classList.toggle(CHRISTMAS_HTML_CLASS, christmasTheme);
    return () => {
      document.documentElement.classList.remove(CHRISTMAS_HTML_CLASS);
    };
  }, [christmasTheme]);

  if (!christmasTheme) return null;

  return <SnowLayer />;
}

export default function ChristmasShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ChristmasThemeSync />
      {children}
    </>
  );
}