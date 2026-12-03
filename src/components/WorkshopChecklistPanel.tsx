import {
  CHECKLIST_ABS_OPTIONS,
  CHECKLIST_COMPONENT_FLAGS,
  CHECKLIST_COMPONENT_LABELS,
  CHECKLIST_CONDITION_KEYS,
  CHECKLIST_CONDITION_OPTIONS,
  CHECKLIST_OIL_KEYS,
  CHECKLIST_OIL_LEVELS,
  CHECKLIST_PCT_KEYS,
  CHECKLIST_PCT_LABELS,
  CHECKLIST_PCT_STEPS,
  CHECKLIST_TEXT_LABELS,
  CHECKLIST_TOGGLE_LABELS,
  clampChecklistPct,
  oilLevelColor,
  oilLevelLabel,
  pctFillColor,
  type ChecklistComponentFlag,
  type ChecklistPctKey,
  type ChecklistTextKey,
  type ChecklistToggleKey,
  type WorkshopChecklist,
} from "../lib/workshopChecklist";

interface Props {
  value: WorkshopChecklist;
  onChange?: (next: WorkshopChecklist) => void;
  /** Solo lectura (detalle de OT / listado). */
  readOnly?: boolean;
  className?: string;
  title?: string;
}

function patchChecklist(
  current: WorkshopChecklist,
  patch: Partial<WorkshopChecklist>,
): WorkshopChecklist {
  return {
    pct: { ...current.pct, ...(patch.pct ?? {}) },
    bad: { ...current.bad, ...(patch.bad ?? {}) },
    text: { ...current.text, ...(patch.text ?? {}) },
    components: { ...current.components, ...(patch.components ?? {}) },
    toggles: { ...current.toggles, ...(patch.toggles ?? {}) },
    motivo: patch.motivo ?? current.motivo,
  };
}

function ChipRow({
  options,
  value,
  disabled,
  onPick,
}: {
  options: readonly string[];
  value: string;
  disabled?: boolean;
  onPick: (next: string) => void;
}) {
  return (
    <div className="flex min-w-0 flex-wrap gap-1.5">
      {options.map((opt) => {
        const on = value === opt;
        return (
          <button
            key={opt}
            type="button"
            disabled={disabled}
            onClick={() => onPick(on ? "" : opt)}
            className={`rounded-full border px-2.5 py-1 text-xs font-medium ${
              on
                ? "border-brand-500 bg-brand-50 text-brand-800 dark:bg-brand-900/40 dark:text-brand-100"
                : "border-[var(--color-panel-border)] text-ink-muted hover:text-ink"
            }`}
          >
            {opt}
          </button>
        );
      })}
    </div>
  );
}

function PctBar({
  label,
  value,
  bad,
  readOnly,
  onPct,
  onBad,
}: {
  label: string;
  value: number;
  bad?: boolean;
  readOnly?: boolean;
  onPct: (n: number) => void;
  onBad: (v: boolean) => void;
}) {
  const pct = clampChecklistPct(value);
  return (
    <div className="min-w-0 space-y-2 rounded-xl border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] px-3 py-3">
      <div className="flex items-center justify-between gap-2">
        <p className="min-w-0 text-sm font-medium text-ink">{label}</p>
        <span className="shrink-0 tabular-nums text-sm font-semibold text-ink">{pct}%</span>
      </div>
      <div className="relative h-3 overflow-hidden rounded-full bg-black/15 dark:bg-white/10">
        <div
          className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-200"
          style={{ width: `${pct}%`, background: pctFillColor(pct) }}
        />
      </div>
      {!readOnly ? (
        <>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={pct}
            aria-label={label}
            onChange={(e) => onPct(Number(e.target.value))}
            className="w-full accent-[var(--wt-brand-500,#3b82f6)]"
          />
          <div className="flex flex-wrap gap-1.5">
            {CHECKLIST_PCT_STEPS.map((step) => (
              <button
                key={step}
                type="button"
                onClick={() => onPct(step)}
                className={`rounded-full border px-2.5 py-1 text-xs font-medium tabular-nums ${
                  pct === step
                    ? "border-brand-500 bg-brand-50 text-brand-800 dark:bg-brand-900/40 dark:text-brand-100"
                    : "border-[var(--color-panel-border)] text-ink-muted hover:text-ink"
                }`}
              >
                {step}%
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-xs text-ink-muted">
            <input
              type="checkbox"
              checked={Boolean(bad)}
              onChange={(e) => onBad(e.target.checked)}
              className="size-4 accent-[var(--color-danger)]"
            />
            En mal estado
          </label>
        </>
      ) : bad ? (
        <p className="text-xs font-medium text-[var(--color-danger)]">En mal estado</p>
      ) : null}
    </div>
  );
}

function OilLevelBar({
  label,
  value,
  readOnly,
  onPick,
}: {
  label: string;
  value: string;
  readOnly?: boolean;
  onPick: (id: string) => void;
}) {
  const color = oilLevelColor(value);
  const idx = CHECKLIST_OIL_LEVELS.findIndex((l) => l.id === value);
  const fillPct = idx >= 0 ? ((idx + 1) / CHECKLIST_OIL_LEVELS.length) * 100 : 0;

  return (
    <div className="min-w-0 space-y-2 rounded-xl border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] px-3 py-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-ink">{label}</p>
        <span className="text-xs text-ink-muted">{value ? oilLevelLabel(value) : "Sin indicar"}</span>
      </div>
      <div className="relative h-4 overflow-hidden rounded-full bg-black/15 dark:bg-white/10">
        <div
          className="absolute inset-y-0 left-0 rounded-full transition-[width,background] duration-200"
          style={{
            width: `${fillPct}%`,
            background: color ?? "transparent",
          }}
        />
      </div>
      <div className="grid grid-cols-5 gap-1.5">
        {CHECKLIST_OIL_LEVELS.map((level) => {
          const on = value === level.id;
          return (
            <button
              key={level.id}
              type="button"
              disabled={readOnly}
              onClick={() => onPick(on ? "" : level.id)}
              className={`flex min-w-0 flex-col items-center gap-1 rounded-lg border px-1 py-2 text-[0.65rem] font-medium ${
                on
                  ? "border-ink ring-2 ring-brand-500/40"
                  : "border-[var(--color-panel-border)] text-ink-muted"
              }`}
              style={{ background: `${level.color}22` }}
              aria-pressed={on}
            >
              <span
                className="h-5 w-full max-w-8 rounded-md border border-black/20"
                style={{ background: level.color }}
                aria-hidden
              />
              {level.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function WorkshopChecklistPanel({
  value,
  onChange,
  readOnly = false,
  className = "",
  title = "Checklist de ingreso / peritaje",
}: Props) {
  const editable = !readOnly && Boolean(onChange);

  function setPct(key: ChecklistPctKey, n: number) {
    if (!onChange) return;
    onChange(patchChecklist(value, { pct: { [key]: clampChecklistPct(n) } }));
  }

  function setBad(key: ChecklistPctKey | ChecklistTextKey, bad: boolean) {
    if (!onChange) return;
    onChange(patchChecklist(value, { bad: { [key]: bad } }));
  }

  function setText(key: ChecklistTextKey, text: string) {
    if (!onChange) return;
    onChange(patchChecklist(value, { text: { [key]: text } }));
  }

  function toggleComponent(flag: ChecklistComponentFlag) {
    if (!onChange) return;
    onChange(
      patchChecklist(value, {
        components: { [flag]: !value.components[flag] },
      }),
    );
  }

  function setToggle(key: ChecklistToggleKey, on: boolean) {
    if (!onChange) return;
    onChange(patchChecklist(value, { toggles: { [key]: on } }));
  }

  return (
    <div className={`min-w-0 space-y-4 ${className}`}>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{title}</p>
        <p className="mt-1 text-sm text-ink-muted">
          Estado del vehículo al ingresar. Preferí barras y chips; el motivo puede ir en texto corto.
        </p>
      </div>

      <section className="space-y-3">
        <h4 className="font-display text-sm font-semibold text-ink">Tren de rodaje y frenos</h4>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {CHECKLIST_PCT_KEYS.map((key) => (
            <PctBar
              key={key}
              label={CHECKLIST_PCT_LABELS[key]}
              value={value.pct[key] ?? 100}
              bad={value.bad[key]}
              readOnly={!editable}
              onPct={(n) => setPct(key, n)}
              onBad={(v) => setBad(key, v)}
            />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {CHECKLIST_CONDITION_KEYS.map((key) => (
            <div key={key} className="min-w-0 space-y-1.5">
              <p className="text-sm font-medium text-ink">{CHECKLIST_TEXT_LABELS[key]}</p>
              {editable ? (
                <ChipRow
                  options={CHECKLIST_CONDITION_OPTIONS}
                  value={value.text[key] ?? ""}
                  onPick={(next) => setText(key, next)}
                />
              ) : (
                <p className="text-sm text-ink-muted">{value.text[key]?.trim() || "—"}</p>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-2">
        <h4 className="font-display text-sm font-semibold text-ink">Componentes en mal estado</h4>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {CHECKLIST_COMPONENT_FLAGS.map((flag) => {
            const on = Boolean(value.components[flag]);
            return (
              <button
                key={flag}
                type="button"
                disabled={!editable}
                onClick={() => toggleComponent(flag)}
                className={`rounded-xl border px-2.5 py-2 text-left text-xs font-medium ${
                  on
                    ? "border-[var(--color-danger)] bg-[var(--color-danger-bg)] text-[var(--color-danger)]"
                    : "border-[var(--color-panel-border)] text-ink-muted"
                }`}
              >
                {CHECKLIST_COMPONENT_LABELS[flag]}
              </button>
            );
          })}
        </div>
      </section>

      <section className="space-y-3">
        <h4 className="font-display text-sm font-semibold text-ink">Fluidos</h4>
        {CHECKLIST_OIL_KEYS.map((key) => (
          <OilLevelBar
            key={key}
            label={CHECKLIST_TEXT_LABELS[key]}
            value={value.text[key] ?? ""}
            readOnly={!editable}
            onPick={(id) => setText(key, id)}
          />
        ))}
      </section>

      <section className="space-y-3">
        <h4 className="font-display text-sm font-semibold text-ink">Tablero y luces</h4>
        <div className="min-w-0 space-y-1.5">
          <p className="text-sm font-medium text-ink">{CHECKLIST_TEXT_LABELS.abs}</p>
          {editable ? (
            <ChipRow
              options={CHECKLIST_ABS_OPTIONS}
              value={value.text.abs ?? ""}
              onPick={(next) => setText("abs", next)}
            />
          ) : (
            <p className="text-sm text-ink-muted">{value.text.abs?.trim() || "—"}</p>
          )}
        </div>
        <div className="divide-y divide-[var(--color-panel-border)] rounded-xl border border-[var(--color-panel-border)]">
          {(Object.keys(CHECKLIST_TOGGLE_LABELS) as ChecklistToggleKey[]).map((key) => {
            const on = Boolean(value.toggles[key]);
            return (
              <label
                key={key}
                className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm text-ink"
              >
                <span>{CHECKLIST_TOGGLE_LABELS[key]}</span>
                {editable ? (
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={(e) => setToggle(key, e.target.checked)}
                    className="size-4 accent-[var(--wt-brand-500,#3b82f6)]"
                  />
                ) : (
                  <span className="text-ink-muted">{on ? "Sí" : "No"}</span>
                )}
              </label>
            );
          })}
        </div>
      </section>

      {editable ? (
        <div className="min-w-0 space-y-1.5">
          <label htmlFor="wk-motivo" className="text-sm font-medium text-ink">
            Motivo del ingreso
          </label>
          <textarea
            id="wk-motivo"
            rows={3}
            value={value.motivo}
            onChange={(e) => onChange?.(patchChecklist(value, { motivo: e.target.value }))}
            placeholder="Ruidos, trabajo pedido…"
            className="wt-field w-full min-w-0 rounded-xl border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] px-3 py-2 text-sm"
          />
        </div>
      ) : value.motivo.trim() ? (
        <div className="min-w-0">
          <p className="text-sm font-medium text-ink">Motivo</p>
          <p className="mt-1 whitespace-pre-wrap text-sm text-ink-muted">{value.motivo.trim()}</p>
        </div>
      ) : null}
    </div>
  );
}
