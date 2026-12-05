import { useRef } from "react";
import {
  clampFuelPct,
  fuelLevelFromPct,
  fuelSummaryLabel,
  type FuelGaugeStyle,
} from "../lib/workshopFuel";

export const FUEL_LEVELS = ["Vacío", "1/4", "1/2", "3/4", "Lleno"] as const;

interface Props {
  /** null = sin indicar; 0 = vacío. */
  pct: number | null;
  gauge: FuelGaugeStyle;
  onChange: (next: { pct: number | null; gauge: FuelGaugeStyle; level: string }) => void;
  disabled?: boolean;
}

function emit(
  onChange: Props["onChange"],
  pct: number | null,
  gauge: FuelGaugeStyle,
) {
  onChange({
    pct,
    gauge,
    level: pct == null ? "" : fuelLevelFromPct(pct),
  });
}

/** Ángulo de aguja SVG: E=-90° … F=+90° (desde vertical, rotación SVG). */
function needleAngle(pct: number): number {
  return -90 + (clampFuelPct(pct) / 100) * 180;
}

/** Punto sobre el arco superior (centro 100,100; r; pct 0=E … 100=F). */
function arcPoint(pct: number, r: number): { x: number; y: number } {
  const rad = (needleAngle(pct) * Math.PI) / 180;
  return {
    x: 100 + Math.sin(rad) * r,
    y: 100 - Math.cos(rad) * r,
  };
}

const TICK_LABELS: Record<number, string> = {
  0: "E",
  25: "1/4",
  50: "1/2",
  75: "3/4",
  100: "F",
};

export default function FuelLevelPicker({ pct, gauge, onChange, disabled }: Props) {
  const analogRef = useRef<SVGSVGElement | null>(null);
  const digitalRef = useRef<HTMLDivElement | null>(null);
  const dragging = useRef(false);

  const onAnalogPointer = (ev: React.PointerEvent) => {
    if (disabled) return;
    const svg = analogRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.bottom - rect.height * 0.08;
    const dx = ev.clientX - cx;
    const dy = cy - ev.clientY;
    const a = Math.atan2(dx, Math.max(1, dy));
    const t = (a + Math.PI / 2) / Math.PI;
    emit(onChange, clampFuelPct(t * 100), gauge);
  };

  const onDigitalPointer = (ev: React.PointerEvent) => {
    if (disabled) return;
    const el = digitalRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (ev.clientX - rect.left) / Math.max(1, rect.width)));
    emit(onChange, clampFuelPct(x * 100), gauge);
  };

  const bindDrag = (
    onMove: (ev: React.PointerEvent) => void,
  ) => ({
    onPointerDown: (ev: React.PointerEvent) => {
      if (disabled) return;
      dragging.current = true;
      (ev.currentTarget as HTMLElement).setPointerCapture?.(ev.pointerId);
      onMove(ev);
    },
    onPointerMove: (ev: React.PointerEvent) => {
      if (!dragging.current) return;
      onMove(ev);
    },
    onPointerUp: () => {
      dragging.current = false;
    },
    onPointerCancel: () => {
      dragging.current = false;
    },
  });

  const angle = pct == null ? -90 : needleAngle(pct);
  const label = pct == null ? "Sin indicar" : fuelSummaryLabel(pct);
  const reserveEnd = arcPoint(12.5, 80);

  return (
    <div className="min-w-0 space-y-2">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
        <label className="block text-sm font-medium text-ink">Combustible</label>
        <div
          className="inline-flex min-w-0 rounded-xl border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] p-0.5"
          role="group"
          aria-label="Estilo de medidor"
        >
          {(
            [
              ["analog", "Reloj analógico"],
              ["digital", "Barra digital"],
            ] as const
          ).map(([id, lab]) => (
            <button
              key={id}
              type="button"
              disabled={disabled}
              aria-pressed={gauge === id}
              onClick={() => emit(onChange, pct, id)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                gauge === id
                  ? "bg-[var(--color-panel)] text-ink shadow-sm"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              {lab}
            </button>
          ))}
        </div>
      </div>

      <div
        className={`min-w-0 rounded-xl border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] px-3 py-3 ${
          disabled ? "opacity-60" : ""
        }`}
      >
        {gauge === "analog" ? (
          <div className="mx-auto w-full max-w-[220px]">
            <svg
              ref={analogRef}
              viewBox="0 0 200 120"
              className="block w-full touch-none select-none"
              role="slider"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={pct ?? undefined}
              aria-valuetext={label}
              aria-label="Nivel de combustible"
              {...bindDrag(onAnalogPointer)}
            >
              {/* Arco base (semicírculo superior E→F) */}
              <path
                d="M20 100 A80 80 0 0 0 180 100"
                fill="none"
                stroke="currentColor"
                className="text-ink-muted/35"
                strokeWidth="11"
                strokeLinecap="round"
              />
              {/* Zona de reserva E–~1/8 */}
              <path
                d={`M20 100 A80 80 0 0 0 ${reserveEnd.x.toFixed(2)} ${reserveEnd.y.toFixed(2)}`}
                fill="none"
                stroke="var(--color-danger)"
                strokeWidth="11"
                strokeLinecap="round"
                opacity="0.9"
              />
              {/* Marcas E 1/4 1/2 3/4 F */}
              {[0, 25, 50, 75, 100].map((m) => {
                const inner = arcPoint(m, 66);
                const outer = arcPoint(m, 80);
                const lab = arcPoint(m, m === 0 || m === 100 ? 92 : 54);
                return (
                  <g key={m}>
                    <line
                      x1={inner.x}
                      y1={inner.y}
                      x2={outer.x}
                      y2={outer.y}
                      stroke="currentColor"
                      className="text-ink-muted"
                      strokeWidth={m === 0 || m === 50 || m === 100 ? 2.4 : 1.8}
                      strokeLinecap="round"
                    />
                    <text
                      x={lab.x}
                      y={lab.y}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fontSize={m === 0 || m === 100 ? 11 : 9}
                      fontWeight={600}
                      fill="currentColor"
                      className="text-ink-muted"
                    >
                      {TICK_LABELS[m]}
                    </text>
                  </g>
                );
              })}
              {/* Aguja */}
              <g
                style={{
                  transform: `rotate(${angle}deg)`,
                  transformOrigin: "100px 100px",
                  transition: "transform 0.18s ease-out",
                }}
              >
                <line
                  x1="100"
                  y1="100"
                  x2="100"
                  y2="30"
                  stroke="var(--color-brand-600)"
                  strokeWidth="2.75"
                  strokeLinecap="round"
                  opacity={pct == null ? 0.25 : 1}
                />
              </g>
              <circle cx="100" cy="100" r="6.5" fill="var(--color-panel)" stroke="currentColor" strokeWidth="2" className="text-ink" />
              <circle cx="100" cy="100" r="3" fill="currentColor" className="text-ink" />
            </svg>
          </div>
        ) : (
          <div
            ref={digitalRef}
            className="relative h-10 w-full touch-none select-none overflow-hidden rounded-lg border border-[var(--color-panel-border)] bg-black/10 dark:bg-white/10"
            role="slider"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct ?? undefined}
            aria-valuetext={label}
            aria-label="Nivel de combustible"
            {...bindDrag(onDigitalPointer)}
          >
            <div
              className="pointer-events-none absolute inset-y-0 left-0 w-[12%] bg-[var(--color-danger)]/35"
              aria-hidden
            />
            <div className="pointer-events-none absolute inset-0 flex">
              {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                <span
                  key={i}
                  className="min-w-0 flex-1 border-r border-white/25 last:border-r-0 dark:border-black/20"
                />
              ))}
            </div>
            {pct != null ? (
              <div
                className="pointer-events-none absolute inset-y-1 left-1 rounded-md bg-[var(--color-success)]/85 transition-[width] duration-150 ease-out"
                style={{ width: `calc(${pct}% - 4px)` }}
              />
            ) : null}
          </div>
        )}

        <div className="mt-2 flex min-w-0 flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-ink-muted tabular-nums">
            {pct == null ? "Sin indicar" : `Nivel: ${label}`}
          </p>
          <button
            type="button"
            disabled={disabled}
            onClick={() => emit(onChange, null, gauge)}
            className={`rounded-full border px-2.5 py-1 text-xs font-medium ${
              pct == null
                ? "border-brand-500 bg-brand-50 text-brand-800 dark:bg-brand-900/40 dark:text-brand-100"
                : "border-[var(--color-panel-border)] text-ink-muted hover:text-ink"
            }`}
          >
            Sin indicar
          </button>
        </div>

        <div className="mt-2 flex min-w-0 flex-wrap gap-1.5">
          {[0, 25, 50, 75, 100].map((v) => {
            const lab = fuelLevelFromPct(v);
            const on = pct != null && Math.abs(pct - v) < 3;
            return (
              <button
                key={v}
                type="button"
                disabled={disabled}
                onClick={() => emit(onChange, v, gauge)}
                className={`rounded-full border px-2.5 py-1 text-xs font-medium ${
                  on
                    ? "border-[var(--color-success)] bg-[var(--color-success-bg)] text-semantic-success"
                    : "border-[var(--color-panel-border)] text-ink-muted hover:text-ink"
                }`}
              >
                {lab}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
