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
  CHECKLIST_TEXT_LABELS,
  CHECKLIST_TOGGLE_LABELS,
  clampChecklistPct,
  getComponentSides,
  isPairedComponent,
  oilLevelColor,
  oilLevelLabel,
  pctFillColor,
  withComponentSides,
  type ChecklistComponentFlag,
  type ChecklistPairedComponent,
  type ChecklistPctKey,
  type ChecklistTextKey,
  type ChecklistToggleKey,
  type WorkshopChecklist,
} from "../lib/workshopChecklist";

export type WorkshopChecklistSection = "full" | "tren" | "fluidos" | "tablero" | "motivo";

interface Props {
  value: WorkshopChecklist;
  onChange?: (next: WorkshopChecklist) => void;
  /** Solo lectura (detalle de OT / listado). */
  readOnly?: boolean;
  className?: string;
  title?: string;
  /** Mostrar solo una sección (asistente por pasos). */
  section?: WorkshopChecklistSection;
  /** Etiquetas amigables Bueno/Regular/Malo (valores OK/Revisar/Mal). */
  friendlyConditionLabels?: boolean;
}

function patchChecklist(
  current: WorkshopChecklist,
  patch: Partial<WorkshopChecklist>,
): WorkshopChecklist {
  return {
    ...current,
    pct: { ...current.pct, ...(patch.pct ?? {}) },
    bad: { ...current.bad, ...(patch.bad ?? {}) },
    text: { ...current.text, ...(patch.text ?? {}) },
    components: { ...current.components, ...(patch.components ?? {}) },
    toggles: { ...current.toggles, ...(patch.toggles ?? {}) },
    motivo: patch.motivo ?? current.motivo,
    intake: patch.intake ?? current.intake,
    tires: patch.tires ?? current.tires,
    body_marks: patch.body_marks ?? current.body_marks,
    inventory: patch.inventory ?? current.inventory,
  };
}

function conditionChipTone(label: string): "ok" | "warn" | "bad" | "mute" | "brand" {
  if (label === "Bueno" || label === "OK" || label === "Correcto" || label === "nuevo" || label === "claro") {
    return "ok";
  }
  if (label === "Regular" || label === "Revisar" || label === "medio" || label === "Testigo") {
    return "warn";
  }
  if (
    label === "Malo" ||
    label === "Mal" ||
    label === "Cambiar" ||
    label === "Con falla" ||
    label === "Fallo" ||
    label === "oscuro"
  ) {
    return "bad";
  }
  if (label === "No revisado" || !label) return "mute";
  return "brand";
}

function selectedChipClass(tone: "ok" | "warn" | "bad" | "mute" | "brand"): string {
  if (tone === "ok") {
    return "border-[var(--color-success)]/45 bg-[var(--color-success-bg)] text-[var(--color-success)]";
  }
  if (tone === "warn") {
    return "border-[var(--color-warning)]/45 bg-[var(--color-warning-bg)] text-[var(--color-warning)]";
  }
  if (tone === "bad") {
    return "border-[var(--color-danger)]/45 bg-[var(--color-danger-bg)] text-[var(--color-danger)]";
  }
  if (tone === "mute") {
    return "border-[var(--color-panel-border)] bg-[var(--color-input-bg)] text-ink-muted";
  }
  return "border-brand-500 bg-brand-50 text-brand-800 dark:bg-brand-900/40 dark:text-brand-100";
}

function ChipRow({
  options,
  value,
  disabled,
  onPick,
  semantic = false,
}: {
  options: readonly string[];
  value: string;
  disabled?: boolean;
  onPick: (next: string) => void;
  /** Colores semánticos al seleccionar (condiciones / OK-falla). */
  semantic?: boolean;
}) {
  return (
    <div className="grid min-w-0 grid-cols-2 gap-1.5 sm:grid-cols-4">
      {options.map((opt) => {
        const on = value === opt;
        const tone = semantic ? conditionChipTone(opt) : "brand";
        return (
          <button
            key={opt}
            type="button"
            disabled={disabled}
            onClick={() => onPick(on ? "" : opt)}
            aria-pressed={on}
            className={`min-h-10 min-w-0 rounded-xl border px-2 py-2 text-xs font-semibold ${
              on
                ? selectedChipClass(tone)
                : "border-[var(--color-panel-border)] bg-[var(--color-panel)] text-ink-muted hover:text-ink"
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
      <div className="relative h-2.5 overflow-hidden rounded-full bg-black/15 dark:bg-white/10">
        <div
          className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-200 motion-reduce:transition-none"
          style={{ width: `${pct}%`, background: pctFillColor(pct) }}
        />
      </div>
      {!readOnly ? (
        <>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={pct}
            onChange={(e) => onPct(Number(e.target.value))}
            className="h-11 w-full cursor-pointer touch-none accent-[var(--color-brand-600)]"
            aria-label={`${label} desgaste`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
          />
          <p className="text-xs font-medium text-ink-muted">
            {bad ? "Mal estado" : pct >= 75 ? "Buen desgaste" : pct >= 40 ? "Atención" : "Crítico"}
          </p>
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
              className={`flex min-h-12 min-w-0 flex-col items-center gap-1 rounded-xl border px-1 py-2 text-[0.65rem] font-medium ${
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

const CONDITION_FRIENDLY: Record<string, string> = {
  OK: "Bueno",
  Revisar: "Regular",
  Mal: "Malo",
  Cambiar: "Cambiar",
};

export default function WorkshopChecklistPanel({
  value,
  onChange,
  readOnly = false,
  className = "",
  title = "Checklist de ingreso / peritaje",
  section = "full",
  friendlyConditionLabels = false,
}: Props) {
  const editable = !readOnly && Boolean(onChange);
  const showTren = section === "full" || section === "tren";
  const showFluidos = section === "full" || section === "fluidos";
  const showTablero = section === "full" || section === "tablero";
  const showMotivo = section === "full" || section === "motivo";
  const conditionOptions = friendlyConditionLabels
    ? CHECKLIST_CONDITION_OPTIONS.map((opt) => CONDITION_FRIENDLY[opt] ?? opt)
    : CHECKLIST_CONDITION_OPTIONS;
  const conditionValueMap = friendlyConditionLabels
    ? Object.fromEntries(
        CHECKLIST_CONDITION_OPTIONS.map((opt) => [CONDITION_FRIENDLY[opt] ?? opt, opt]),
      )
    : null;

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
    const sides = getComponentSides(value.components, flag);
    const on = sides.legacy || sides.izq || sides.der || !!value.components[flag];
    const next = { ...value.components };
    delete next[flag];
    if (isPairedComponent(flag)) {
      delete next[`${flag}_izq`];
      delete next[`${flag}_der`];
    }
    if (!on) next[flag] = true;
    onChange(patchChecklist(value, { components: next }));
  }

  function toggleComponentSide(flag: ChecklistPairedComponent, side: "izq" | "der") {
    if (!onChange) return;
    const sides = getComponentSides(value.components, flag);
    const nextSide = side === "izq" ? !sides.izq : !sides.der;
    onChange(
      patchChecklist(value, {
        components: withComponentSides(value.components, flag, {
          [side]: nextSide,
        }),
      }),
    );
  }

  function setToggle(key: ChecklistToggleKey, state: "ok" | "fail" | "") {
    if (!onChange) return;
    const next = { ...value.toggles };
    if (state === "") delete next[key];
    else next[key] = state === "fail";
    // Reemplazo completo: el merge superficial no puede borrar claves.
    onChange({ ...value, toggles: next });
  }

  function displayCondition(raw: string) {
    if (!raw) return "";
    if (!friendlyConditionLabels) return raw;
    return CONDITION_FRIENDLY[raw] ?? raw;
  }

  function pickCondition(key: ChecklistTextKey, pickedLabel: string) {
    if (!pickedLabel) {
      setText(key, "");
      return;
    }
    const stored = conditionValueMap?.[pickedLabel] ?? pickedLabel;
    setText(key, value.text[key] === stored ? "" : stored);
  }

  return (
    <div className={`min-w-0 space-y-4 ${className}`}>
      {section === "full" ? (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{title}</p>
        </div>
      ) : null}

      {showTren ? (
        <>
          <section className="space-y-3">
            {section === "full" ? (
              <h4 className="font-display text-sm font-semibold text-ink">Tren de rodaje y frenos</h4>
            ) : null}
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
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {CHECKLIST_CONDITION_KEYS.filter(
                (key) => key !== "llantas" && key !== "neumaticos",
              ).map((key) => (
                <div
                  key={key}
                  className="min-w-0 space-y-2 rounded-xl border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] px-3 py-2.5"
                >
                  <p className="text-sm font-medium text-ink">{CHECKLIST_TEXT_LABELS[key]}</p>
                  {editable ? (
                    <ChipRow
                      semantic
                      options={[...conditionOptions, "No revisado"]}
                      value={
                        value.text[key]
                          ? displayCondition(value.text[key] ?? "")
                          : "No revisado"
                      }
                      onPick={(next) =>
                        pickCondition(key, next === "No revisado" ? "" : next)
                      }
                    />
                  ) : (
                    <p className="text-sm text-ink-muted">
                      {displayCondition(value.text[key]?.trim() || "") || "—"}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-2">
            <h4 className="font-display text-sm font-semibold text-ink">Componentes en mal estado</h4>
            <p className="text-xs text-ink-muted">Marcá izquierdo, derecho o ambos cuando aplique.</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {CHECKLIST_COMPONENT_FLAGS.map((flag) => {
                const sides = getComponentSides(value.components, flag);
                const on = sides.legacy || sides.izq || sides.der || !!value.components[flag];
                const paired = isPairedComponent(flag);
                if (!paired) {
                  return (
                    <button
                      key={flag}
                      type="button"
                      disabled={!editable}
                      onClick={() => toggleComponent(flag)}
                      className={`min-h-11 rounded-xl border px-2.5 py-2.5 text-left text-xs font-medium ${
                        on
                          ? "border-[var(--color-danger)] bg-[var(--color-danger-bg)] text-[var(--color-danger)]"
                          : "border-[var(--color-panel-border)] text-ink-muted"
                      }`}
                      aria-pressed={on}
                    >
                      {CHECKLIST_COMPONENT_LABELS[flag]}
                    </button>
                  );
                }
                const sideBtn = (side: "izq" | "der", label: string, active: boolean) => (
                  <button
                    key={side}
                    type="button"
                    disabled={!editable}
                    onClick={() => toggleComponentSide(flag, side)}
                    aria-pressed={active}
                    className={`min-h-9 flex-1 rounded-lg border px-2 py-1.5 text-xs font-semibold ${
                      active
                        ? "border-[var(--color-danger)] bg-[var(--color-danger-bg)] text-[var(--color-danger)]"
                        : "border-[var(--color-panel-border)] text-ink-muted"
                    }`}
                  >
                    {label}
                  </button>
                );
                return (
                  <div
                    key={flag}
                    className={`min-w-0 rounded-xl border px-2.5 py-2 ${
                      on
                        ? "border-[var(--color-danger)]/50 bg-[var(--color-danger-bg)]/40"
                        : "border-[var(--color-panel-border)]"
                    }`}
                  >
                    <p
                      className={`mb-1.5 text-xs font-medium ${
                        on ? "text-[var(--color-danger)]" : "text-ink-muted"
                      }`}
                    >
                      {CHECKLIST_COMPONENT_LABELS[flag]}
                      {sides.legacy ? (
                        <span className="ml-1 font-normal text-ink-muted">(sin lado)</span>
                      ) : null}
                    </p>
                    <div className="flex min-w-0 gap-1.5" role="group" aria-label={`${CHECKLIST_COMPONENT_LABELS[flag]} lado`}>
                      {sideBtn("izq", "Izq", sides.izq)}
                      {sideBtn("der", "Der", sides.der)}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      ) : null}

      {showFluidos ? (
        <section className="space-y-3">
          {section === "full" ? (
            <h4 className="font-display text-sm font-semibold text-ink">Fluidos</h4>
          ) : null}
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
      ) : null}

      {showTablero ? (
        <section className="space-y-3">
          {section === "full" ? (
            <h4 className="font-display text-sm font-semibold text-ink">Tablero y luces</h4>
          ) : null}
          <div className="min-w-0 space-y-1.5">
            <p className="text-sm font-medium text-ink">{CHECKLIST_TEXT_LABELS.abs}</p>
            {editable ? (
              <ChipRow
                semantic
                options={CHECKLIST_ABS_OPTIONS}
                value={value.text.abs ?? ""}
                onPick={(next) => setText("abs", next)}
              />
            ) : (
              <p className="text-sm text-ink-muted">{value.text.abs?.trim() || "—"}</p>
            )}
          </div>
          <div className="space-y-2">
            {(Object.keys(CHECKLIST_TOGGLE_LABELS) as ChecklistToggleKey[]).map((key) => {
              const current =
                value.toggles[key] === true ? "fail" : value.toggles[key] === false ? "ok" : "";
              return (
                <div key={key} className="min-w-0 border-t border-[var(--color-panel-border)] py-3 first:border-t-0 first:pt-0">
                  <p className="mb-2 text-sm font-medium text-ink">{CHECKLIST_TOGGLE_LABELS[key]}</p>
                  {editable ? (
                    <div
                      className="grid min-w-0 grid-cols-3 overflow-hidden rounded-xl border border-[var(--color-panel-border)] bg-[var(--color-input-bg)]"
                      role="group"
                      aria-label={CHECKLIST_TOGGLE_LABELS[key]}
                    >
                      {(
                        [
                          ["ok", "OK", "Correcto", "ok"],
                          ["fail", "Falla", "Con falla", "bad"],
                          ["", "—", "Sin revisar", ""],
                        ] as const
                      ).map(([state, short, full, tone], idx) => (
                        <button
                          key={full}
                          type="button"
                          onClick={() => setToggle(key, state)}
                          aria-pressed={current === state}
                          aria-label={full}
                          className={`min-h-12 min-w-0 px-2 py-2 text-xs font-semibold ${
                            idx < 2 ? "border-r border-[var(--color-panel-border)]" : ""
                          } ${
                            current === state
                              ? selectedChipClass(tone === "ok" ? "ok" : tone === "bad" ? "bad" : "mute")
                              : "text-ink-muted hover:text-ink"
                          }`}
                        >
                          {short}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-ink-muted">
                      {current === "fail" ? "Con falla" : current === "ok" ? "Correcto" : "Sin revisar"}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {showMotivo ? (
        editable ? (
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
        ) : null
      ) : null}
    </div>
  );
}
