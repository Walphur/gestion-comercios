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
  cycleInventoryItem,
  inventoryItemState,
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
  return "No revisado";
}

function stateClass(s: InventoryItemState): string {
  if (s === "presente") {
    return "border-[var(--color-success)]/40 bg-[var(--color-success-bg)] text-[var(--color-success)]";
  }
  if (s === "faltante") {
    return "border-[var(--color-danger)]/40 bg-[var(--color-danger-bg)] text-[var(--color-danger)]";
  }
  return "border-[var(--color-panel-border)] bg-[var(--color-input-bg)] text-ink-muted";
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
        <p className="text-xs text-ink-muted">Tocá para ciclar: Presente → Faltante → No revisado</p>
      </div>
      <div className="grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {INVENTORY_CHIP_OPTIONS.map((chip) => {
          const state = inventoryItemState(inventory, chip);
          return (
            <button
              key={chip}
              type="button"
              disabled={!editable}
              onClick={() => patch(cycleInventoryItem(inventory, chip))}
              aria-pressed={state !== "no_revisado"}
              className={`flex min-h-[4.25rem] min-w-0 flex-col items-start gap-1 rounded-xl border px-2.5 py-2 text-left transition-colors ${stateClass(state)}`}
            >
              <span className="opacity-80">
                <InvIcon name={chip} />
              </span>
              <span className="min-w-0 text-xs font-semibold leading-tight text-ink">{chip}</span>
              <span className="text-[0.65rem] font-medium opacity-90">{stateLabel(state)}</span>
            </button>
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
