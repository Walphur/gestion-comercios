import { Plus, X } from "lucide-react";

export interface PosSaleTabSummary {
  id: string;
  number: number;
  itemCount: number;
  isEmpty: boolean;
  specialLabel?: string | null;
}

interface PosSaleTabsProps {
  tabs: PosSaleTabSummary[];
  activeTabId: string;
  maxTabs: number;
  onSelect: (id: string) => void;
  onAdd: () => void;
  onClose: (id: string) => void;
}

/**
 * Barra de pestañas de ventas en paralelo del POS.
 * Hace scroll horizontal dentro de su contenedor para no desbordar el viewport.
 */
export default function PosSaleTabs({
  tabs,
  activeTabId,
  maxTabs,
  onSelect,
  onAdd,
  onClose,
}: PosSaleTabsProps) {
  const atLimit = tabs.length >= maxTabs;

  return (
    <div className="flex min-w-0 items-center gap-1.5">
      <div
        role="tablist"
        aria-label="Ventas abiertas"
        className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {tabs.map((tab) => {
          const isActive = tab.id === activeTabId;
          const canClose = tabs.length > 1 && tab.isEmpty;
          return (
            <div
              key={tab.id}
              className={`inline-flex shrink-0 items-center rounded-xl border transition-colors ${
                isActive
                  ? "border-brand-600 bg-brand-600 text-white shadow-sm dark:border-brand-500 dark:bg-brand-600"
                  : "border-[var(--color-panel-border)] bg-[var(--color-input-bg)] text-ink-muted hover:border-brand-300 hover:text-ink dark:hover:border-brand-700"
              }`}
            >
              <button
                type="button"
                role="tab"
                aria-selected={isActive}
                title={
                  tab.specialLabel
                    ? `Venta ${tab.number} · ${tab.specialLabel}`
                    : `Venta ${tab.number}`
                }
                onClick={() => onSelect(tab.id)}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  canClose ? "pr-1.5" : ""
                }`}
              >
                <span className="whitespace-nowrap">Venta {tab.number}</span>
                {tab.itemCount > 0 ? (
                  <span
                    className={`inline-flex min-w-[1.25rem] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-bold leading-none tabular-nums ${
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-brand-100 text-brand-800 dark:bg-brand-900/60 dark:text-brand-200"
                    }`}
                  >
                    {tab.itemCount}
                  </span>
                ) : null}
              </button>
              {canClose ? (
                <button
                  type="button"
                  onClick={() => onClose(tab.id)}
                  aria-label={`Cerrar Venta ${tab.number}`}
                  title={`Cerrar Venta ${tab.number}`}
                  className={`mr-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg transition-colors ${
                    isActive
                      ? "text-white/80 hover:bg-white/20 hover:text-white"
                      : "text-ink-muted hover:bg-brand-100/70 hover:text-ink dark:hover:bg-brand-900/50"
                  }`}
                >
                  <X size={13} aria-hidden />
                </button>
              ) : null}
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onAdd}
        disabled={atLimit}
        aria-label="Nueva venta"
        title={
          atLimit
            ? `Máximo ${maxTabs} ventas abiertas a la vez`
            : "Abrir otra venta en paralelo"
        }
        className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-xl border border-dashed border-brand-300 bg-brand-50/60 px-2.5 py-1.5 text-xs font-semibold text-brand-700 transition-colors hover:border-brand-500 hover:bg-brand-100/70 disabled:cursor-not-allowed disabled:opacity-40 dark:border-brand-700 dark:bg-brand-950/40 dark:text-brand-200 dark:hover:border-brand-500 dark:hover:bg-brand-900/50"
      >
        <Plus size={14} aria-hidden />
        <span className="whitespace-nowrap">
          {tabs.length === 1 ? "Nueva venta" : "Nueva"}
        </span>
      </button>
    </div>
  );
}
