import {
  CHECKLIST_PCT_STEPS,
  TIRE_FAULT_IDS,
  TIRE_FAULT_SHORT_LABELS,
  TIRE_POSITIONS,
  TIRE_POSITION_FULL_LABELS,
  TIRE_POSITION_LABELS,
  pctFillColor,
  type TireFaultId,
  type TirePosition,
  type TirePct,
  type WorkshopChecklist,
  type WorkshopTireEntry,
  type WorkshopTires,
} from "../lib/workshopChecklist";

interface Props {
  value: WorkshopChecklist;
  onChange?: (next: WorkshopChecklist) => void;
  readOnly?: boolean;
  className?: string;
}

function emptyTire(pct: TirePct = 100): WorkshopTireEntry {
  return { pct, faults: [] };
}

export default function WorkshopTiresPanel({
  value,
  onChange,
  readOnly = false,
  className = "",
}: Props) {
  const editable = !readOnly && Boolean(onChange);
  const tires = value.tires ?? {};
  const hasSpare = Boolean(tires.spare);
  const positions = (hasSpare ? TIRE_POSITIONS : TIRE_POSITIONS.filter((p) => p !== "spare")) as TirePosition[];

  function patchTires(next: WorkshopTires) {
    if (!onChange) return;
    const cleaned: WorkshopTires = {};
    for (const pos of TIRE_POSITIONS) {
      const entry = next[pos];
      if (!entry) continue;
      cleaned[pos] = entry;
    }
    onChange({
      ...value,
      tires: Object.keys(cleaned).length ? cleaned : undefined,
    });
  }

  function setPct(pos: TirePosition, pct: TirePct) {
    const cur = tires[pos] ?? emptyTire(pct);
    patchTires({ ...tires, [pos]: { ...cur, pct } });
  }

  function toggleFault(pos: TirePosition, fault: TireFaultId) {
    const cur = tires[pos] ?? emptyTire();
    const has = cur.faults.includes(fault);
    const faults = has ? cur.faults.filter((f) => f !== fault) : [...cur.faults, fault];
    patchTires({ ...tires, [pos]: { ...cur, faults } });
  }

  function ensureWheel(pos: TirePosition) {
    if (tires[pos]) return;
    patchTires({ ...tires, [pos]: emptyTire() });
  }

  function toggleSpare() {
    if (hasSpare) {
      const next = { ...tires };
      delete next.spare;
      patchTires(next);
    } else {
      patchTires({ ...tires, spare: emptyTire() });
    }
  }

  if (readOnly && !Object.keys(tires).length) {
    return (
      <div className={`min-w-0 ${className}`}>
        <p className="text-sm text-ink-muted">Sin detalle de neumáticos por rueda.</p>
      </div>
    );
  }

  return (
    <div className={`min-w-0 space-y-3 ${className}`}>
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
        <h4 className="font-display text-sm font-semibold text-ink">Neumáticos por rueda</h4>
        {editable ? (
          <button
            type="button"
            onClick={toggleSpare}
            className="min-h-10 rounded-full border border-[var(--color-panel-border)] px-3 text-xs font-medium text-ink-muted hover:text-ink"
          >
            {hasSpare ? "Quitar auxilio" : "Sumar auxilio"}
          </button>
        ) : null}
      </div>

      <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
        {positions.map((pos) => {
          const entry = tires[pos];
          const pct = entry?.pct ?? 100;
          const faults = entry?.faults ?? [];
          return (
            <div
              key={pos}
              className="min-w-0 rounded-xl border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] px-3 py-3"
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink">
                    {TIRE_POSITION_LABELS[pos]}
                    <span className="ml-1.5 font-sans text-xs font-medium text-ink-muted">
                      {TIRE_POSITION_FULL_LABELS[pos]}
                    </span>
                  </p>
                </div>
                <span className="tabular-nums text-sm font-semibold text-ink">{pct}%</span>
              </div>
              <div className="mb-2 h-2.5 overflow-hidden rounded-full bg-[var(--color-panel)]">
                <i
                  className="block h-full rounded-full"
                  style={{ width: `${pct}%`, background: pctFillColor(pct) }}
                  aria-hidden
                />
              </div>
              {editable ? (
                <>
                  <div
                    className="grid min-w-0 grid-cols-5 gap-1"
                    role="group"
                    aria-label={`Desgaste ${TIRE_POSITION_LABELS[pos]}`}
                  >
                    {CHECKLIST_PCT_STEPS.map((step) => (
                      <button
                        key={step}
                        type="button"
                        onClick={() => {
                          ensureWheel(pos);
                          setPct(pos, step);
                        }}
                        aria-pressed={pct === step && Boolean(entry)}
                        className={`min-h-9 rounded-lg border px-1 text-[0.7rem] font-semibold tabular-nums ${
                          entry && pct === step
                            ? "border-brand-500 bg-brand-50 text-brand-800 dark:bg-brand-900/40 dark:text-brand-100"
                            : "border-[var(--color-panel-border)] bg-[var(--color-panel)] text-ink-muted hover:text-ink"
                        }`}
                      >
                        {step}%
                      </button>
                    ))}
                  </div>
                  <p className="mb-1.5 mt-3 text-xs font-medium text-ink-muted">Fallas</p>
                  <div className="grid min-w-0 grid-cols-2 gap-1.5 sm:grid-cols-4">
                    {TIRE_FAULT_IDS.map((fault) => {
                      const on = faults.includes(fault);
                      return (
                        <button
                          key={fault}
                          type="button"
                          onClick={() => {
                            ensureWheel(pos);
                            toggleFault(pos, fault);
                          }}
                          aria-pressed={on}
                          className={`min-h-9 rounded-xl border px-2 text-[0.7rem] font-medium ${
                            on
                              ? "border-[var(--color-danger)]/45 bg-[var(--color-danger-bg)] text-[var(--color-danger)]"
                              : "border-[var(--color-panel-border)] bg-[var(--color-panel)] text-ink-muted hover:text-ink"
                          }`}
                        >
                          {TIRE_FAULT_SHORT_LABELS[fault]}
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : (
                <p className="text-xs text-ink-muted">
                  {faults.length
                    ? faults.map((f) => TIRE_FAULT_SHORT_LABELS[f]).join(", ")
                    : "Sin fallas marcadas"}
                  {entry?.note ? ` · ${entry.note}` : ""}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
