import { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import FuelLevelPicker from "../../../src/components/FuelLevelPicker";
import WorkshopBodyMapPanel from "../../../src/components/WorkshopBodyMapPanel";
import WorkshopChecklistPanel from "../../../src/components/WorkshopChecklistPanel";
import WorkshopInventoryPanel from "../../../src/components/WorkshopInventoryPanel";
import WorkshopTiresPanel from "../../../src/components/WorkshopTiresPanel";
import { Input, TextArea } from "../../../src/components/ui";
import {
  CHECKLIST_CONDITION_OPTIONS,
  CHECKLIST_TEXT_LABELS,
  emptyWorkshopChecklist,
  type WorkshopChecklist,
} from "../../../src/lib/workshopChecklist";
import "../../../src/index.css";

const WIZARD_STEPS = [
  { id: 1, label: "Ingreso" },
  { id: 2, label: "Tren" },
  { id: 3, label: "Fluidos" },
  { id: 4, label: "Tablero" },
  { id: 5, label: "General" },
  { id: 6, label: "Resumen" },
] as const;

const CONDITION_FRIENDLY: Record<string, string> = {
  OK: "Bueno",
  Revisar: "Regular",
  Mal: "Malo",
  Cambiar: "Cambiar",
};

const demo: WorkshopChecklist = {
  ...emptyWorkshopChecklist(),
  pct: {
    amortiguadores_del: 75,
    amortiguadores_tras: 50,
    discos_freno: 40,
    pastillas_freno: 25,
  },
  bad: { pastillas_freno: true },
  text: {
    resortes: "Revisar",
    ruleman_del: "OK",
    ruleman_tras: "OK",
    fuelle_direccion: "Revisar",
    aceite_motor: "oscuro",
    aceite_transmision: "negro",
    aceite_direccion: "claro",
    abs: "Testigo",
    llantas: "Mal",
    neumaticos: "Mal",
  },
  components: { rotulas: true, bieletas: true, precaps: true },
  toggles: { presion_aceite: true, check_engine: true, luces_ext: false },
  motivo: "Ruido en frenos delanteros y testigo ABS encendido.",
  tires: {
    fl: { pct: 35, faults: ["bordes", "borde_ext"] },
    fr: { pct: 55, faults: ["centro"] },
    rl: { pct: 70, faults: [] },
    rr: { pct: 65, faults: ["diagonal"] },
    spare: { pct: 90, faults: [] },
  },
  body_marks: [
    { id: "qa1", view: "front", kind: "rayon", x: 0.42, y: 0.48 },
    { id: "qa2", view: "left", kind: "golpe", x: 0.55, y: 0.52, note: "Guardabarros" },
    { id: "qa3", view: "rear", kind: "abolladura", x: 0.5, y: 0.6 },
  ],
  inventory: {
    items: ["Documentación", "Gato", "Espejos"],
    missing: ["Extintor", "Botiquín"],
    notes: "Sin antena original.",
  },
};

function initialStep(): number {
  const n = Number(new URLSearchParams(location.search).get("step") || "1");
  return Math.min(6, Math.max(1, Number.isFinite(n) ? n : 1));
}

function App() {
  const [wizardStep, setWizardStep] = useState(initialStep);
  const [checklist, setChecklist] = useState<WorkshopChecklist>(demo);
  const [odometer] = useState<number | "">(84500);
  const [fuelLevel, setFuelLevel] = useState("1/2");
  const [fuelPct, setFuelPct] = useState<number | null>(50);
  const [fuelGauge, setFuelGauge] = useState<"analog" | "digital">("analog");
  const [exterior, setExterior] = useState("Rayón en óptica derecha.");
  const [interior, setInterior] = useState("Tapizado limpio, olor a cigarrillo leve.");
  const [belongings, setBelongings] = useState("");
  const [reported, setReported] = useState("");
  const [notes, setNotes] = useState("Listo para presupuesto.");
  const [receivedBy, setReceivedBy] = useState("Martín");

  const stepLabel = useMemo(() => WIZARD_STEPS[wizardStep - 1]?.label ?? "", [wizardStep]);

  return (
    <div className="mx-auto min-h-screen max-w-5xl space-y-3 p-4 md:p-6">
      <header className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">QA · Modal peritaje</p>
        <h1 className="font-display text-xl font-semibold text-ink">Nuevo peritaje · Ford Focus AB123CD</h1>
      </header>

      <div className="min-w-0 rounded-xl border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] px-3 py-2.5">
        <div className="mb-2 flex items-center justify-between gap-2 sm:mb-3">
          <p className="font-display text-sm font-semibold text-ink">{stepLabel}</p>
          <span className="shrink-0 text-xs font-medium tabular-nums text-ink-muted">{wizardStep} / 6</span>
        </div>
        <ol className="flex min-w-0 items-center gap-1" aria-label="Pasos del peritaje">
          {WIZARD_STEPS.map((step, idx) => {
            const on = step.id === wizardStep;
            const done = step.id < wizardStep;
            return (
              <li key={step.id} className="flex min-w-0 flex-1 items-center gap-1">
                <button
                  type="button"
                  aria-current={on ? "step" : undefined}
                  aria-label={`Paso ${step.id}: ${step.label}`}
                  onClick={() => setWizardStep(step.id)}
                  className={`flex min-h-10 w-full min-w-0 items-center justify-center gap-1.5 rounded-lg px-1 text-xs font-semibold transition-colors ${
                    on
                      ? "bg-ink text-white shadow-sm"
                      : done
                        ? "bg-[var(--color-success-bg)] text-[var(--color-success)]"
                        : "bg-[var(--color-panel)] text-ink-muted"
                  }`}
                >
                  <span
                    className={`inline-flex size-5 shrink-0 items-center justify-center rounded-full text-[0.65rem] font-bold ${
                      on
                        ? "bg-white/20"
                        : done
                          ? "bg-[var(--color-success)]/20"
                          : "bg-black/5 dark:bg-white/10"
                    }`}
                  >
                    {done && !on ? "✓" : step.id}
                  </span>
                  <span className="hidden truncate lg:inline">{step.label}</span>
                </button>
                {idx < WIZARD_STEPS.length - 1 ? (
                  <span
                    className={`hidden h-0.5 w-2 shrink-0 rounded-full sm:block ${
                      done ? "bg-[var(--color-success)]" : "bg-[var(--color-panel-border)]"
                    }`}
                    aria-hidden
                  />
                ) : null}
              </li>
            );
          })}
        </ol>
      </div>

      <div className="min-w-0 space-y-3 overflow-x-hidden">
        {wizardStep === 1 ? (
          <div className="space-y-3">
            <p className="text-sm text-ink-muted">
              Vehículo: <strong className="text-ink">Ford Focus AB123CD</strong> · 2018
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input label="Kilometraje" type="number" value={odometer} readOnly />
              <Input
                label="Recibido por"
                value={receivedBy}
                onChange={(e) => setReceivedBy(e.target.value)}
              />
            </div>
            <WorkshopChecklistPanel value={checklist} onChange={setChecklist} section="motivo" title="" />
            <TextArea
              label="Detalle adicional del cliente"
              value={reported}
              onChange={(e) => setReported(e.target.value)}
              rows={2}
            />
          </div>
        ) : null}

        {wizardStep === 2 ? (
          <WorkshopChecklistPanel
            value={checklist}
            onChange={setChecklist}
            section="tren"
            friendlyConditionLabels
          />
        ) : null}

        {wizardStep === 3 ? (
          <WorkshopChecklistPanel value={checklist} onChange={setChecklist} section="fluidos" />
        ) : null}

        {wizardStep === 4 ? (
          <WorkshopChecklistPanel value={checklist} onChange={setChecklist} section="tablero" />
        ) : null}

        {wizardStep === 5 ? (
          <div className="space-y-3">
            <div className="min-w-0 space-y-1.5">
              <p className="text-sm font-medium text-ink">{CHECKLIST_TEXT_LABELS.llantas}</p>
              <div className="flex min-w-0 flex-wrap gap-1.5">
                {[...CHECKLIST_CONDITION_OPTIONS.map((opt) => CONDITION_FRIENDLY[opt] ?? opt), "No revisado"].map(
                  (label) => (
                    <span
                      key={label}
                      className="min-h-10 rounded-full border border-[var(--color-panel-border)] px-3 py-2 text-xs font-medium text-ink-muted"
                    >
                      {label}
                    </span>
                  ),
                )}
              </div>
            </div>
            <WorkshopTiresPanel value={checklist} onChange={setChecklist} />
            <FuelLevelPicker
              pct={fuelPct}
              gauge={fuelGauge}
              onChange={(next) => {
                setFuelPct(next.pct);
                setFuelGauge(next.gauge);
                setFuelLevel(next.level);
              }}
            />
            <WorkshopBodyMapPanel value={checklist} onChange={setChecklist} />
            <TextArea label="Carrocería / exterior (texto)" value={exterior} onChange={(e) => setExterior(e.target.value)} rows={2} />
            <TextArea label="Interior" value={interior} onChange={(e) => setInterior(e.target.value)} rows={2} />
            <WorkshopInventoryPanel value={checklist} onChange={setChecklist} />
            <TextArea label="Pertenencias (texto libre)" value={belongings} onChange={(e) => setBelongings(e.target.value)} rows={2} />
            <TextArea label="Observaciones del taller" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
          </div>
        ) : null}

        {wizardStep === 6 ? (
          <div className="space-y-3">
            <div className="rounded-xl border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] px-3 py-3 text-sm">
              <p className="text-[0.65rem] font-bold uppercase tracking-wide text-ink-muted">Informe de inspección</p>
              <p className="mt-1 font-display text-base font-semibold text-ink">Ford Focus AB123CD</p>
              <p className="text-ink-muted">84.500 km · {checklist.motivo}</p>
            </div>
            <div className="rounded-xl border border-[var(--color-panel-border)] bg-[var(--color-panel)] px-3 py-3 text-sm text-ink">
              <p className="font-medium">Tren · Fluidos · Tablero · General</p>
              <p className="mt-1 text-ink-muted">
                Pastillas 25% (malo) · Aceite motor oscuro · ABS Testigo · 3 marcas en croquis · Inventario incompleto
              </p>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
