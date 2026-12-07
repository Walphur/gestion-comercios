import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ClipboardCheck, FileText, Pencil, Printer } from "lucide-react";
import { Button, Input, Modal, TextArea } from "./ui";
import {
  createInspection,
  getInspection,
  listInspectionsForVehicle,
  updateInspection,
} from "../db/vehicleInspections";
import { createServiceOrderFromInspection } from "../db/workshopFlow";
import { getSetting } from "../db/settings";
import { printPeritajeDocument } from "../lib/prints/peritajeDocument";
import { formatDateShort } from "../lib/format";
import { formatVehicleLabel } from "../lib/vehicleFormat";
import type { Vehicle, VehicleInspection } from "../types";
import { useAppConfig } from "../context/AppConfig";
import { useAuth } from "../context/AuthContext";
import {
  CHECKLIST_CONDITION_OPTIONS,
  CHECKLIST_TEXT_LABELS,
  CHECKLIST_TOGGLE_LABELS,
  checklistHasContent,
  checklistSummaryLines,
  emptyWorkshopChecklist,
  formatBodyMarksLegacySummary,
  formatInventoryLegacyBelongings,
  formatTiresLegacySummary,
  parseWorkshopChecklist,
  serializeWorkshopChecklist,
  type ChecklistTextKey,
  type ChecklistToggleKey,
  type WorkshopChecklist,
} from "../lib/workshopChecklist";
import {
  DEFAULT_PERITAJE_SECTIONS,
  PERITAJE_SECTIONS_SETTING_KEY,
  clampToEnabledWizardStep,
  enabledWizardSteps,
  nextEnabledWizardStep,
  parsePeritajeSections,
  type PeritajeSectionsConfig,
  type PeritajeWizardStepId,
} from "../lib/workshopPeritajeSections";
import FuelLevelPicker from "./FuelLevelPicker";
import WorkshopBodyMapPanel from "./WorkshopBodyMapPanel";
import WorkshopChecklistPanel from "./WorkshopChecklistPanel";
import WorkshopInventoryPanel from "./WorkshopInventoryPanel";
import WorkshopTiresPanel from "./WorkshopTiresPanel";
import {
  fuelSummaryLabel,
  resolveFuelState,
  type FuelGaugeStyle,
} from "../lib/workshopFuel";

interface Props {
  open: boolean;
  vehicle: Vehicle | null;
  onClose: () => void;
  /** Tras guardar, p.ej. refrescar km del vehículo. */
  onSaved?: () => void;
}

type Mode = "list" | "form";

const CONDITION_FRIENDLY: Record<string, string> = {
  OK: "Bueno",
  Revisar: "Regular",
  Mal: "Malo",
  Cambiar: "Cambiar",
};

function toneForCondition(value: string | undefined): "ok" | "warn" | "bad" | "mute" {
  if (!value) return "mute";
  if (value === "OK" || value === "nuevo" || value === "claro") return "ok";
  if (value === "Revisar" || value === "medio" || value === "Testigo") return "warn";
  return "bad";
}

function SummaryPill({
  text,
  tone,
}: {
  text: string;
  tone: "ok" | "warn" | "bad" | "mute";
}) {
  const cls =
    tone === "ok"
      ? "border-success/30 bg-[var(--color-success-bg)] text-[var(--color-success)]"
      : tone === "warn"
        ? "border-warning/30 bg-[var(--color-warning-bg)] text-[var(--color-warning)]"
        : tone === "bad"
          ? "border-danger/30 bg-[var(--color-danger-bg)] text-[var(--color-danger)]"
          : "border-[var(--color-panel-border)] bg-[var(--color-input-bg)] text-ink-muted";
  return (
    <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${cls}`}>
      {text}
    </span>
  );
}

export default function VehiclePeritajeModal({ open, vehicle, onClose, onSaved }: Props) {
  const { businessName } = useAppConfig();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("list");
  const [wizardStep, setWizardStep] = useState<PeritajeWizardStepId>(1);
  const [peritajeSections, setPeritajeSections] =
    useState<PeritajeSectionsConfig>(DEFAULT_PERITAJE_SECTIONS);
  const [items, setItems] = useState<VehicleInspection[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [linkedOrderId, setLinkedOrderId] = useState<number | null>(null);
  const [odometer, setOdometer] = useState<number | "">("");
  const [fuelLevel, setFuelLevel] = useState("");
  const [fuelPct, setFuelPct] = useState<number | null>(null);
  const [fuelGauge, setFuelGauge] = useState<FuelGaugeStyle>("analog");
  const [exterior, setExterior] = useState("");
  const [interior, setInterior] = useState("");
  const [belongings, setBelongings] = useState("");
  const [reported, setReported] = useState("");
  const [notes, setNotes] = useState("");
  const [receivedBy, setReceivedBy] = useState("");
  const [checklist, setChecklist] = useState<WorkshopChecklist>(() => emptyWorkshopChecklist());
  const [saving, setSaving] = useState(false);
  const [orderBusy, setOrderBusy] = useState(false);
  const [draftHint, setDraftHint] = useState("");

  const draftKey = vehicle ? `walqo_pc_peritaje_draft_${vehicle.id}` : null;
  const wizardSteps = useMemo(
    () => enabledWizardSteps(peritajeSections),
    [peritajeSections],
  );
  const wizardStepMeta = wizardSteps.find((s) => s.id === wizardStep) ?? wizardSteps[0];
  const wizardDisplayIndex = Math.max(0, wizardSteps.findIndex((s) => s.id === wizardStep)) + 1;

  const reload = useCallback(async () => {
    if (!vehicle) return;
    setItems(await listInspectionsForVehicle(vehicle.id));
  }, [vehicle]);

  useEffect(() => {
    if (!open) return;
    void getSetting(PERITAJE_SECTIONS_SETTING_KEY).then((raw) => {
      setPeritajeSections(parsePeritajeSections(raw));
    });
  }, [open]);

  useEffect(() => {
    if (!open || !vehicle) return;
    setMode("list");
    setEditingId(null);
    setWizardStep(1);
    setDraftHint("");
    void reload();
  }, [open, vehicle, reload]);

  useEffect(() => {
    setWizardStep((prev) => clampToEnabledWizardStep(prev, peritajeSections));
  }, [peritajeSections]);

  function startNew() {
    if (!vehicle) return;
    setEditingId(null);
    setLinkedOrderId(null);
    setOdometer(vehicle.odometer_km ?? "");
    setFuelLevel("");
    setFuelPct(null);
    setFuelGauge("analog");
    setExterior("");
    setInterior("");
    setBelongings("");
    setReported("");
    setNotes("");
    setReceivedBy("");
    setChecklist(emptyWorkshopChecklist());
    setWizardStep(1);
    setDraftHint("");
    if (draftKey) {
      try {
        const raw = localStorage.getItem(draftKey);
        if (raw) {
          const parsed = JSON.parse(raw) as {
            odometer?: number | "";
            fuelLevel?: string;
            fuelPct?: number | null;
            fuelGauge?: FuelGaugeStyle;
            exterior?: string;
            interior?: string;
            belongings?: string;
            reported?: string;
            notes?: string;
            receivedBy?: string;
            checklist?: WorkshopChecklist;
            step?: number;
            savedAt?: string;
          };
          if (parsed.checklist) setChecklist({ ...emptyWorkshopChecklist(), ...parsed.checklist });
          if (parsed.odometer !== undefined) setOdometer(parsed.odometer);
          const fuelResolved = resolveFuelState({
            fuel_pct: parsed.fuelPct,
            fuel_level: parsed.fuelLevel ?? parsed.checklist?.intake?.fuel_level,
            fuel_gauge: parsed.fuelGauge ?? parsed.checklist?.intake?.fuel_gauge,
          });
          setFuelPct(fuelResolved.pct);
          setFuelGauge(fuelResolved.gauge);
          setFuelLevel(fuelResolved.level || parsed.fuelLevel || "");
          if (parsed.exterior != null) setExterior(parsed.exterior);
          if (parsed.interior != null) setInterior(parsed.interior);
          if (parsed.belongings != null) setBelongings(parsed.belongings);
          if (parsed.reported != null) setReported(parsed.reported);
          if (parsed.notes != null) setNotes(parsed.notes);
          if (parsed.receivedBy != null) setReceivedBy(parsed.receivedBy);
          if (parsed.step) {
            setWizardStep(clampToEnabledWizardStep(parsed.step, peritajeSections));
          }
          if (parsed.savedAt) setDraftHint(`Borrador local · ${parsed.savedAt.replace("T", " ").slice(0, 16)}`);
        }
      } catch {
        /* ignore */
      }
    }
    setMode("form");
  }

  async function startEdit(id: number) {
    const row = await getInspection(id);
    if (!row) return;
    setEditingId(id);
    setLinkedOrderId(row.service_order_id ?? null);
    setOdometer(row.odometer_km ?? "");
    const parsedCk = parseWorkshopChecklist(row.checklist_json) ?? emptyWorkshopChecklist();
    const fuelResolved = resolveFuelState({
      fuel_pct: parsedCk.intake?.fuel_pct,
      fuel_level: parsedCk.intake?.fuel_level ?? row.fuel_level,
      fuel_gauge: parsedCk.intake?.fuel_gauge,
    });
    setFuelPct(fuelResolved.pct);
    setFuelGauge(fuelResolved.gauge);
    setFuelLevel(fuelResolved.level || row.fuel_level || "");
    setExterior(row.exterior_condition ?? "");
    setInterior(row.interior_condition ?? "");
    setBelongings(row.belongings ?? "");
    setReported(row.customer_reported ?? "");
    setNotes(row.notes ?? "");
    setReceivedBy(row.received_by ?? "");
    setChecklist(parsedCk);
    setWizardStep(1);
    setDraftHint("");
    setMode("form");
  }

  async function openOrCreateOrder(inspectionId: number) {
    setOrderBusy(true);
    try {
      const result = await createServiceOrderFromInspection(inspectionId, user?.id ?? null);
      setLinkedOrderId(result.orderId);
      await reload();
      onClose();
      navigate(`/ordenes/${result.orderId}`);
    } catch (e) {
      alert(e instanceof Error ? e.message : String(e));
    } finally {
      setOrderBusy(false);
    }
  }

  function saveDraftLocal() {
    if (!draftKey) return;
    try {
      localStorage.setItem(
        draftKey,
        JSON.stringify({
          odometer,
          fuelLevel,
          fuelPct,
          fuelGauge,
          exterior,
          interior,
          belongings,
          reported,
          notes,
          receivedBy,
          checklist,
          step: wizardStep,
          savedAt: new Date().toISOString(),
        }),
      );
      setDraftHint(`Borrador local · ${new Date().toISOString().replace("T", " ").slice(0, 16)}`);
    } catch {
      alert("No se pudo guardar el borrador en este equipo.");
    }
  }

  function clearDraftLocal() {
    if (!draftKey) return;
    try {
      localStorage.removeItem(draftKey);
    } catch {
      /* ignore */
    }
    setDraftHint("");
  }

  async function handleSave() {
    if (!vehicle) return;
    const motivo = checklist.motivo.trim() || reported.trim();
    if (!motivo) {
      setWizardStep(1);
      alert("Indicá el motivo del ingreso.");
      return;
    }
    setSaving(true);
    try {
      const summary = checklistHasContent(checklist)
        ? checklistSummaryLines(checklist).join("\n")
        : null;
      const bodyExterior = formatBodyMarksLegacySummary(checklist.body_marks);
      const invBelongings = formatInventoryLegacyBelongings(checklist.inventory);
      const checklistToSave: WorkshopChecklist = {
        ...checklist,
        intake: {
          ...checklist.intake,
          fuel_level: fuelLevel || undefined,
          fuel_pct: fuelPct,
          fuel_gauge: fuelGauge,
        },
      };
      const payload = {
        customer_id: vehicle.customer_id,
        odometer_km: odometer === "" ? null : odometer,
        fuel_level: fuelLevel || null,
        exterior_condition: bodyExterior || exterior || null,
        interior_condition: interior || null,
        belongings: invBelongings || belongings || null,
        customer_reported: motivo,
        notes: notes.trim() || summary,
        received_by: receivedBy || null,
        checklist_json: serializeWorkshopChecklist(checklistToSave),
      };
      let id: number;
      if (editingId != null) {
        await updateInspection(editingId, payload);
        id = editingId;
      } else {
        id = await createInspection({ vehicle_id: vehicle.id, ...payload });
        setEditingId(id);
      }
      clearDraftLocal();
      await reload();
      onSaved?.();
      const saved = await getInspection(id);
      if (saved) {
        setLinkedOrderId(saved.service_order_id ?? null);
        await printPeritajeDocument(businessName, saved);
      }
      setWizardStep(6);
      setMode("form");
    } catch (e) {
      alert(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  }

  async function handlePrint(id: number) {
    const row = await getInspection(id);
    if (row) await printPeritajeDocument(businessName, row);
  }

  const summaryBuckets = useMemo(() => {
    const ok: string[] = [];
    const warn: string[] = [];
    const bad: string[] = [];
    const mute: string[] = [];
    for (const key of Object.keys(checklist.pct) as (keyof typeof checklist.pct)[]) {
      const pct = checklist.pct[key];
      if (pct == null) continue;
      const label = `${key.replace(/_/g, " ")} ${pct}%`;
      if (checklist.bad[key]) bad.push(`${label} (mal estado)`);
      else if (pct >= 75) ok.push(label);
      else if (pct >= 40) warn.push(label);
      else bad.push(label);
    }
    for (const key of Object.keys(CHECKLIST_TEXT_LABELS) as ChecklistTextKey[]) {
      const value = checklist.text[key]?.trim();
      const label = CHECKLIST_TEXT_LABELS[key];
      if (!value) {
        mute.push(label);
        continue;
      }
      const shown = `${label}: ${CONDITION_FRIENDLY[value] ?? value}`;
      const tone = toneForCondition(value);
      if (tone === "ok") ok.push(shown);
      else if (tone === "warn") warn.push(shown);
      else bad.push(shown);
    }
    for (const [flag, on] of Object.entries(checklist.components)) {
      if (on) bad.push(flag.replace(/_/g, " "));
    }
    for (const key of Object.keys(CHECKLIST_TOGGLE_LABELS) as ChecklistToggleKey[]) {
      const label = CHECKLIST_TOGGLE_LABELS[key];
      if (checklist.toggles[key] === true) bad.push(`${label}: falla`);
      else if (checklist.toggles[key] === false) ok.push(`${label}: correcto`);
      else mute.push(label);
    }
    return { ok, warn, bad, mute };
  }, [checklist]);

  function setTireCondition(key: "llantas" | "neumaticos", label: string) {
    const map = Object.fromEntries(
      CHECKLIST_CONDITION_OPTIONS.map((opt) => [CONDITION_FRIENDLY[opt] ?? opt, opt]),
    );
    if (!label || label === "No revisado") {
      setChecklist((prev) => ({ ...prev, text: { ...prev.text, [key]: "" } }));
      return;
    }
    const stored = map[label] ?? label;
    setChecklist((prev) => ({
      ...prev,
      text: {
        ...prev.text,
        [key]: prev.text[key] === stored ? "" : stored,
      },
    }));
  }

  return (
    <Modal
      open={open}
      title={
        vehicle
          ? mode === "form"
            ? editingId
              ? `Editar peritaje · ${formatVehicleLabel(vehicle)}`
              : `Nuevo peritaje · ${formatVehicleLabel(vehicle)}`
            : `Peritajes · ${formatVehicleLabel(vehicle)}`
          : "Peritajes"
      }
      onClose={onClose}
    >
      {!vehicle ? null : mode === "list" ? (
        <div className="space-y-3">
          <p className="text-sm text-ink-muted">Estado del auto al ingresar, en 6 pasos.</p>
          <Button type="button" className="min-h-11 w-full sm:w-auto" onClick={startNew}>
            <ClipboardCheck size={18} aria-hidden /> Nuevo peritaje de ingreso
          </Button>
          {items.length === 0 ? (
            <p className="py-4 text-center text-sm text-ink-muted">Todavía no hay peritajes.</p>
          ) : (
            <ul className="max-h-[28rem] space-y-3 overflow-y-auto">
              {items.map((it) => {
                const parsed = parseWorkshopChecklist(it.checklist_json);
                const lines = parsed ? checklistSummaryLines(parsed).slice(0, 6) : [];
                return (
                  <li
                    key={it.id}
                    className="min-w-0 rounded-xl border border-[var(--color-panel-border)] px-3 py-3 text-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-medium text-ink">{it.inspection_number}</p>
                        <p className="text-xs text-ink-muted">
                          {formatDateShort(it.created_at)}
                          {it.odometer_km != null
                            ? ` · ${it.odometer_km.toLocaleString("es-AR")} km`
                            : ""}
                          {it.service_order_id != null ? ` · OT #${it.service_order_id}` : ""}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <Button
                          type="button"
                          variant="ghost"
                          onClick={() => startEdit(it.id)}
                        >
                          <Pencil size={16} aria-hidden /> Editar
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          disabled={orderBusy}
                          onClick={() => openOrCreateOrder(it.id)}
                        >
                          <FileText size={16} aria-hidden />
                          {it.service_order_id != null ? "Abrir OT" : "Generar OT"}
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() => handlePrint(it.id)}
                        >
                          <Printer size={16} aria-hidden /> Imprimir
                        </Button>
                      </div>
                    </div>
                    {lines.length > 0 ? (
                      <ul className="mt-2 space-y-0.5 text-xs text-ink-muted">
                        {lines.map((line) => (
                          <li key={line} className="truncate">
                            {line}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
          <div className="flex justify-end pt-2">
            <Button variant="secondary" onClick={onClose}>
              Cerrar
            </Button>
          </div>
        </div>
      ) : (
        <div className="max-h-[75vh] space-y-3 overflow-y-auto pr-1">
          {/* Stepper desktop: barra horizontal; mobile: compacta + nombre */}
          <div className="min-w-0 rounded-xl border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] px-3 py-2.5">
            <div className="mb-2 flex items-center justify-between gap-2 sm:mb-3">
              <p className="font-display text-sm font-semibold text-ink">
                {wizardStepMeta?.label}
              </p>
              <span className="shrink-0 text-xs font-medium tabular-nums text-ink-muted">
                {wizardDisplayIndex} / {wizardSteps.length}
              </span>
            </div>
            <ol
              className="flex min-w-0 items-center gap-1"
              aria-label="Pasos del peritaje"
            >
              {wizardSteps.map((step, idx) => {
                const on = step.id === wizardStep;
                const done = wizardDisplayIndex > idx + 1;
                return (
                  <li key={step.id} className="flex min-w-0 flex-1 items-center gap-1">
                    <button
                      type="button"
                      aria-current={on ? "step" : undefined}
                      aria-label={`Paso ${idx + 1}: ${step.label}`}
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
                        {done && !on ? "✓" : idx + 1}
                      </span>
                      <span className="hidden truncate lg:inline">{step.label}</span>
                    </button>
                    {idx < wizardSteps.length - 1 ? (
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

          {draftHint ? (
            <div className="rounded-xl border border-[var(--color-info)]/30 bg-[var(--color-info-bg)] px-3 py-2 text-xs text-[var(--color-info)]">
              {draftHint}
              <button
                type="button"
                className="ml-2 font-semibold underline"
                onClick={() => {
                  clearDraftLocal();
                  setDraftHint("");
                }}
              >
                Descartar
              </button>
            </div>
          ) : null}

          {wizardStep === 1 ? (
            <div className="space-y-3">
              <p className="text-sm text-ink-muted">
                Vehículo: <strong className="text-ink">{formatVehicleLabel(vehicle)}</strong>
                {vehicle.year ? ` · ${vehicle.year}` : ""}
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  label="Kilometraje"
                  type="number"
                  min={0}
                  value={odometer}
                  onChange={(e) => setOdometer(e.target.value === "" ? "" : Number(e.target.value))}
                  placeholder="Ej. 85400"
                />
                <Input
                  label="Recibido por"
                  value={receivedBy}
                  onChange={(e) => setReceivedBy(e.target.value)}
                  placeholder="Nombre de quien recibe"
                />
              </div>
              <WorkshopChecklistPanel
                value={checklist}
                onChange={setChecklist}
                section="motivo"
                title=""
              />
              <TextArea
                label="Detalle adicional del cliente"
                value={reported}
                onChange={(e) => setReported(e.target.value)}
                rows={2}
                placeholder="Si el motivo corto no alcanza…"
              />
            </div>
          ) : null}

          {wizardStep === 2 ? (
            <WorkshopChecklistPanel
              value={checklist}
              onChange={setChecklist}
              section="mecanica"
              enabledSections={peritajeSections}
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
              {(["llantas"] as const).map((key) => {
                const raw = checklist.text[key] ?? "";
                const shown = raw ? (CONDITION_FRIENDLY[raw] ?? raw) : "No revisado";
                return (
                  <div key={key} className="min-w-0 space-y-1.5">
                    <p className="text-sm font-medium text-ink">{CHECKLIST_TEXT_LABELS[key]}</p>
                    <div className="flex min-w-0 flex-wrap gap-1.5" role="group" aria-label={CHECKLIST_TEXT_LABELS[key]}>
                      {[
                        ...CHECKLIST_CONDITION_OPTIONS.map((opt) => CONDITION_FRIENDLY[opt] ?? opt),
                        "No revisado",
                      ].map((label) => {
                        const selected = shown === label;
                        const tone =
                          label === "Bueno"
                            ? "border-[var(--color-success)]/45 bg-[var(--color-success-bg)] text-[var(--color-success)]"
                            : label === "Regular"
                              ? "border-[var(--color-warning)]/45 bg-[var(--color-warning-bg)] text-[var(--color-warning)]"
                              : label === "Malo" || label === "Cambiar"
                                ? "border-[var(--color-danger)]/45 bg-[var(--color-danger-bg)] text-[var(--color-danger)]"
                                : "border-[var(--color-panel-border)] bg-[var(--color-input-bg)] text-ink-muted";
                        return (
                          <button
                            key={label}
                            type="button"
                            onClick={() => setTireCondition(key, label)}
                            aria-pressed={selected}
                            className={`min-h-10 rounded-full border px-3 py-2 text-xs font-medium ${
                              selected
                                ? tone
                                : "border-[var(--color-panel-border)] text-ink-muted hover:text-ink"
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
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
              <TextArea
                label="Carrocería / exterior (texto)"
                value={exterior}
                onChange={(e) => setExterior(e.target.value)}
                placeholder="Detalle extra si el croquis no alcanza…"
                rows={2}
              />
              <TextArea
                label="Interior"
                value={interior}
                onChange={(e) => setInterior(e.target.value)}
                placeholder="Tapizados, tablero, olor…"
                rows={2}
              />
              <WorkshopInventoryPanel value={checklist} onChange={setChecklist} />
              <TextArea
                label="Pertenencias (texto libre)"
                value={belongings}
                onChange={(e) => setBelongings(e.target.value)}
                placeholder="Detalle extra si el inventario no alcanza…"
                rows={2}
              />
              <TextArea
                label="Observaciones del taller"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
              />
            </div>
          ) : null}

          {wizardStep === 6 ? (
            <div className="space-y-3">
              <div className="rounded-xl border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] px-3 py-3 text-sm">
                <p className="text-[0.65rem] font-bold uppercase tracking-wide text-ink-muted">
                  Informe de inspección
                </p>
                <p className="mt-1 font-display text-base font-semibold text-ink">
                  {formatVehicleLabel(vehicle)}
                </p>
                <p className="text-ink-muted">
                  {odometer !== "" ? `${Number(odometer).toLocaleString("es-AR")} km` : "Sin km"}
                  {checklist.motivo.trim() ? ` · ${checklist.motivo.trim()}` : ""}
                  {editingId != null ? ` · #${editingId}` : ""}
                </p>
              </div>
              {(
                [
                  ["Estado mecánico · OK", summaryBuckets.ok, "ok"],
                  ["Atención / desgaste", summaryBuckets.warn, "warn"],
                  ["Hallazgos / fallas", summaryBuckets.bad, "bad"],
                  ["Sin revisar", summaryBuckets.mute, "mute"],
                ] as const
              ).map(([title, itemsList, tone]) => (
                <div
                  key={title}
                  className="min-w-0 space-y-2 rounded-xl border border-[var(--color-panel-border)] px-3 py-3"
                >
                  <p className="text-sm font-semibold text-ink">{title}</p>
                  <div className="flex min-w-0 flex-wrap gap-1.5">
                    {itemsList.length === 0 ? (
                      <span className="text-xs text-ink-muted">Ninguno</span>
                    ) : (
                      itemsList.map((item) => <SummaryPill key={item} text={item} tone={tone} />)
                    )}
                  </div>
                </div>
              ))}
              {(fuelLevel ||
                exterior ||
                interior ||
                belongings ||
                formatTiresLegacySummary(checklist.tires) ||
                formatBodyMarksLegacySummary(checklist.body_marks) ||
                formatInventoryLegacyBelongings(checklist.inventory)) && (
                <div className="rounded-xl border border-[var(--color-panel-border)] px-3 py-3 text-sm text-ink-muted">
                  <p className="mb-1.5 text-sm font-semibold text-ink">Exterior · fluidos · inventario</p>
                  {fuelPct != null || fuelLevel ? (
                    <p>Combustible: {fuelSummaryLabel(fuelPct, fuelLevel) || fuelLevel}</p>
                  ) : null}
                  {formatTiresLegacySummary(checklist.tires) ? (
                    <p>Neumáticos: {formatTiresLegacySummary(checklist.tires)}</p>
                  ) : null}
                  {formatBodyMarksLegacySummary(checklist.body_marks) ? (
                    <p>Carrocería: {formatBodyMarksLegacySummary(checklist.body_marks)}</p>
                  ) : exterior ? (
                    <p>Exterior: {exterior}</p>
                  ) : null}
                  {interior ? <p>Interior: {interior}</p> : null}
                  {formatInventoryLegacyBelongings(checklist.inventory) ? (
                    <p>Inventario: {formatInventoryLegacyBelongings(checklist.inventory)}</p>
                  ) : belongings ? (
                    <p>Pertenencias: {belongings}</p>
                  ) : null}
                </div>
              )}
              {editingId != null ? (
                <div className="rounded-xl border border-[var(--color-success)]/30 bg-[var(--color-success-bg)] px-3 py-3 text-sm">
                  <p className="font-medium text-ink">
                    {linkedOrderId != null
                      ? `OT vinculada #${linkedOrderId}`
                      : "Peritaje guardado. Generá la orden."}
                  </p>
                  <p className="mt-1 text-xs text-ink-muted">
                    Hallazgos quedan recomendados hasta autorizar.
                  </p>
                  <Button
                    className="mt-3 min-h-11 w-full sm:w-auto"
                    disabled={orderBusy || saving}
                    onClick={() => openOrCreateOrder(editingId)}
                  >
                    <FileText size={18} aria-hidden />
                    {orderBusy
                      ? "Abriendo…"
                      : linkedOrderId != null
                        ? "Abrir orden de servicio"
                        : "Generar orden de servicio"}
                  </Button>
                </div>
              ) : (
                <p className="text-xs text-ink-muted">Finalizá el peritaje para generar la OT.</p>
              )}
            </div>
          ) : null}

          <div className="sticky bottom-0 flex flex-wrap justify-end gap-2 border-t border-[var(--color-panel-border)] bg-[var(--color-panel)] pt-3">
            <Button
              variant="secondary"
              className="min-h-11"
              onClick={() =>
                wizardStep === 1
                  ? setMode("list")
                  : setWizardStep(nextEnabledWizardStep(wizardStep, peritajeSections, -1))
              }
              disabled={saving || orderBusy}
            >
              {wizardStep === 1 ? "Volver" : "Atrás"}
            </Button>
            <Button
              variant="ghost"
              className="min-h-11"
              onClick={saveDraftLocal}
              disabled={saving || orderBusy}
            >
              Guardar borrador
            </Button>
            {wizardStep !== 6 ? (
              <Button
                className="min-h-11"
                onClick={() =>
                  setWizardStep(nextEnabledWizardStep(wizardStep, peritajeSections, 1))
                }
                disabled={saving}
              >
                Siguiente
              </Button>
            ) : (
              <Button className="min-h-11" onClick={() => handleSave()} disabled={saving || orderBusy}>
                {saving ? "Guardando…" : editingId != null ? "Guardar cambios" : "Finalizar peritaje"}
              </Button>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
