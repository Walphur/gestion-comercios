import {
  Antenna,
  BriefcaseMedical,
  Cable,
  CircleHelp,
  FileText,
  FireExtinguisher,
  Package,
  Radio,
  Scan,
  Wrench,
} from "lucide-react";
import {
  INVENTORY_CHIP_OPTIONS,
  inventoryItemState,
  setInventoryItemState,
  type InventoryItemState,
  type WorkshopChecklist,
  type WorkshopInventory,
} from "../lib/workshopChecklist";

interface Props {
  value: WorkshopChecklist;
  onChange?: (next: WorkshopChecklist) => void;
  readOnly?: boolean;
  className?: string;
}

function InvIcon({ name }: { name: string }) {
  const props = { size: 18 as const, "aria-hidden": true as const };
  if (name === "Documentación") return <FileText {...props} />;
  if (name === "Herramientas") return <Wrench {...props} />;
  if (name === "Gato") return <Package {...props} />;
  if (name === "Extintor") return <FireExtinguisher {...props} />;
  if (name === "Botiquín") return <BriefcaseMedical {...props} />;
  if (name === "Espejos") return <Scan {...props} />;
  if (name === "Radio / estéreo") return <Radio {...props} />;
  if (name === "Cargador") return <Cable {...props} />;
  if (name === "Alfombras") return <Package {...props} />;
  if (name === "Antena") return <Antenna {...props} />;
  return <CircleHelp {...props} />;
}

function stateLabel(s: InventoryItemState): string {
  if (s === "presente") return "Presente";
  if (s === "faltante") return "Faltante";
  return "Sin revisar";
}

function selectedTone(state: InventoryItemState, opt: InventoryItemState): string {
  if (state !== opt) return "text-ink-muted hover:text-ink";
  if (opt === "presente") {
    return "bg-[var(--color-success-bg)] text-[var(--color-success)]";
  }
  if (opt === "faltante") {
    return "bg-[var(--color-danger-bg)] text-[var(--color-danger)]";
  }
  return "bg-[var(--color-input-bg)] text-ink";
}

export default function WorkshopInventoryPanel({
  value,
  onChange,
  readOnly = false,
  className = "",
}: Props) {
  const editable = !readOnly && Boolean(onChange);
  const inventory = value.inventory;

  function patch(next: WorkshopInventory) {
    if (!onChange) return;
    const cleaned: WorkshopInventory = {
      items: next.items,
      ...(next.missing?.length ? { missing: next.missing } : {}),
      ...(next.notes?.trim() ? { notes: next.notes.trim() } : {}),
    };
    if (!cleaned.items.length && !cleaned.missing?.length && !cleaned.notes) {
      onChange({ ...value, inventory: undefined });
      return;
    }
    onChange({ ...value, inventory: cleaned });
  }

  if (readOnly && !inventory?.items.length && !inventory?.missing?.length && !inventory?.notes) {
    return (
      <div className={`min-w-0 ${className}`}>
        <p className="text-sm text-ink-muted">Sin inventario cargado.</p>
      </div>
    );
  }

  return (
    <div className={`min-w-0 space-y-3 ${className}`}>
      <div className="min-w-0">
        <h4 className="font-display text-sm font-semibold text-ink">Inventario</h4>
        <p className="text-xs text-ink-muted">Presente · Falta · sin revisar (—)</p>
      </div>
      <div className="min-w-0 space-y-0">
        {INVENTORY_CHIP_OPTIONS.map((chip) => {
          const state = inventoryItemState(inventory, chip);
          return (
            <div
              key={chip}
              className="min-w-0 border-t border-[var(--color-panel-border)] py-3 first:border-t-0 first:pt-0"
            >
              <div className="mb-2 flex min-w-0 items-center gap-2">
                <span className="text-ink-muted">
                  <InvIcon name={chip} />
                </span>
                <p className="min-w-0 text-sm font-medium text-ink">{chip}</p>
              </div>
              {editable ? (
                <div
                  className="grid min-w-0 grid-cols-3 overflow-hidden rounded-xl border border-[var(--color-panel-border)] bg-[var(--color-input-bg)]"
                  role="group"
                  aria-label={chip}
                >
                  {(
                    [
                      ["presente", "Presente", "Presente"],
                      ["faltante", "Falta", "Faltante"],
                      ["no_revisado", "—", "Sin revisar"],
                    ] as const
                  ).map(([opt, short, full], idx) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => patch(setInventoryItemState(inventory, chip, opt))}
                      aria-pressed={state === opt}
                      aria-label={full}
                      className={`min-h-12 min-w-0 px-2 py-2 text-xs font-semibold ${
                        idx < 2 ? "border-r border-[var(--color-panel-border)]" : ""
                      } ${selectedTone(state, opt)}`}
                    >
                      {short}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-ink-muted">{stateLabel(state)}</p>
              )}
            </div>
          );
        })}
      </div>
      {editable ? (
        <div className="min-w-0 space-y-1">
          <label htmlFor="wk-inv-notes" className="text-xs font-medium text-ink-muted">
            Notas de inventario
          </label>
          <textarea
            id="wk-inv-notes"
            rows={2}
            value={inventory?.notes ?? ""}
            onChange={(e) =>
              patch({
                items: inventory?.items ?? [],
                missing: inventory?.missing,
                notes: e.target.value,
              })
            }
            placeholder="Algo que falte o detalle…"
            className="wt-field w-full min-w-0 rounded-xl border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] px-3 py-2 text-sm"
          />
        </div>
      ) : inventory?.notes ? (
        <p className="text-sm text-ink-muted">{inventory.notes}</p>
      ) : null}
    </div>
  );
}
