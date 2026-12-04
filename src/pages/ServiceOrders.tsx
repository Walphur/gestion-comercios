import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Wrench,
  Plus,
  Eye,
  LayoutGrid,
  List,
  RefreshCw,
  Scissors,
  HeartPulse,
  PawPrint,
  Hammer,
  ClipboardCheck,
  History,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import {
  PageHeader,
  Card,
  PageContent,
  EmptyState,
  Button,
  IconButton,
  Input,
  Select,
} from "../components/ui";
import { useAppConfig } from "../context/AppConfig";
import { listServiceOrders } from "../db/serviceOrders";
import type { ServiceOrder, ServiceOrderStatus } from "../types";
import { formatDateShort, formatMoney, shiftYmd, todayYmd } from "../lib/format";
import { statusBadgeClass } from "../lib/statusStyles";
import {
  getServiceOrderLabels,
  getServiceOrderStatusLabels,
} from "../config/serviceOrderLabels";
import { rubroUsesWorkshopFlow } from "../config/workshop";
import { formatVehicleLabel } from "../lib/vehicleFormat";
import { showUserError } from "../lib/notice";
import {
  boardEntryYmd,
  buildWorkshopBoardCard,
  deriveWorkshopAssignee,
  parseWorkshopBoardMeta,
} from "../lib/workshopBoard";
import { useIsMobile } from "../hooks/useIsMobile";
import VehicleHistoryModal from "../components/VehicleHistoryModal";

const STATUS_TONE: Record<
  ServiceOrderStatus,
  "neutral" | "warn" | "ok" | "brand" | "danger" | "info"
> = {
  pending: "neutral",
  in_progress: "warn",
  waiting_parts: "info",
  ready: "ok",
  delivered: "brand",
  cancelled: "danger",
};

const KPI_TONE_BORDER: Record<"neutral" | "warn" | "ok" | "info", string> = {
  neutral: "border-l-slate-400",
  warn: "border-l-[var(--color-warning)]",
  info: "border-l-[var(--color-info)]",
  ok: "border-l-[var(--color-success)]",
};

function ordersEmptyIcon(rubro: string): LucideIcon {
  if (rubro === "estetica") return Scissors;
  if (rubro === "clinica") return HeartPulse;
  if (rubro === "petshop") return PawPrint;
  if (rubro === "ferreteria") return Hammer;
  return Wrench;
}

const KANBAN_COLUMNS: ServiceOrderStatus[] = [
  "pending",
  "in_progress",
  "waiting_parts",
  "ready",
];

type DateFilter = "all" | "today" | "week" | "month";

function orderVehicleLabel(o: ServiceOrder): string | null {
  if (o.vehicle_plate) {
    return formatVehicleLabel({
      plate: o.vehicle_plate,
      brand: o.vehicle_brand,
      model: o.vehicle_model,
    });
  }
  return o.subject_notes;
}

function matchesBoardQuery(o: ServiceOrder, q: string): boolean {
  if (!q) return true;
  const hay = [
    o.order_number,
    o.title,
    o.customer_name,
    o.vehicle_plate,
    o.vehicle_brand,
    o.vehicle_model,
    o.subject_notes,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return hay.includes(q);
}

function matchesDateFilter(o: ServiceOrder, dateFilter: DateFilter): boolean {
  if (dateFilter === "all") return true;
  const ymd = boardEntryYmd(o.service_date, o.created_at);
  if (!ymd) return false;
  const today = todayYmd();
  if (dateFilter === "today") return ymd === today;
  if (dateFilter === "week") return ymd >= shiftYmd(today, -6) && ymd <= today;
  if (dateFilter === "month") return ymd >= shiftYmd(today, -29) && ymd <= today;
  return true;
}

export default function ServiceOrders() {
  const { currency, rubro } = useAppConfig();
  const labels = getServiceOrderLabels(rubro);
  const statusLabel = getServiceOrderStatusLabels(rubro);
  const workshopFlow = rubroUsesWorkshopFlow(rubro);
  const isMobile = useIsMobile();
  const [orders, setOrders] = useState<ServiceOrder[]>([]);
  const [filter, setFilter] = useState<ServiceOrderStatus | "all" | "active">("active");
  const [view, setView] = useState<"list" | "kanban">(workshopFlow ? "kanban" : "list");
  const [refreshing, setRefreshing] = useState(false);
  const [boardQuery, setBoardQuery] = useState("");
  const [dateFilter, setDateFilter] = useState<DateFilter>("all");
  const [assigneeFilter, setAssigneeFilter] = useState("all");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyPlate, setHistoryPlate] = useState("");

  const reload = useCallback(async () => {
    setOrders(await listServiceOrders(500));
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  async function handleRefreshList() {
    setRefreshing(true);
    try {
      await reload();
    } catch (e) {
      showUserError(e);
    } finally {
      setRefreshing(false);
    }
  }

  const assigneeOptions = useMemo(() => {
    if (!workshopFlow) return [] as string[];
    const set = new Set<string>();
    for (const o of orders) {
      if (["delivered", "cancelled"].includes(o.status)) continue;
      const name = deriveWorkshopAssignee(parseWorkshopBoardMeta(o.notes), o.seller_name);
      if (name) set.add(name);
    }
    return [...set].sort((a, b) => a.localeCompare(b, "es"));
  }, [orders, workshopFlow]);

  const boardScoped = useMemo(() => {
    const q = boardQuery.trim().toLowerCase();
    return orders.filter((o) => {
      if (["delivered", "cancelled"].includes(o.status)) return false;
      if (workshopFlow) {
        if (!matchesBoardQuery(o, q)) return false;
        if (!matchesDateFilter(o, dateFilter)) return false;
        if (assigneeFilter !== "all") {
          const name = deriveWorkshopAssignee(parseWorkshopBoardMeta(o.notes), o.seller_name);
          if ((name ?? "") !== assigneeFilter) return false;
        }
      }
      return true;
    });
  }, [orders, workshopFlow, boardQuery, dateFilter, assigneeFilter]);

  const visible = useMemo(() => {
    const q = boardQuery.trim().toLowerCase();
    return orders.filter((o) => {
      if (filter === "all") {
        /* keep */
      } else if (filter === "active") {
        if (["delivered", "cancelled"].includes(o.status)) return false;
      } else if (o.status !== filter) {
        return false;
      }
      if (workshopFlow) {
        if (!matchesBoardQuery(o, q)) return false;
        if (!matchesDateFilter(o, dateFilter)) return false;
        if (assigneeFilter !== "all") {
          const name = deriveWorkshopAssignee(parseWorkshopBoardMeta(o.notes), o.seller_name);
          if ((name ?? "") !== assigneeFilter) return false;
        }
      }
      return true;
    });
  }, [orders, filter, workshopFlow, boardQuery, dateFilter, assigneeFilter]);

  const kanbanOrders = boardScoped;

  const workshopCounts = useMemo(() => {
    let waitingReview = 0;
    let inProgress = 0;
    let waitingParts = 0;
    let ready = 0;
    for (const o of boardScoped) {
      if (o.status === "pending") waitingReview += 1;
      else if (o.status === "in_progress") inProgress += 1;
      else if (o.status === "waiting_parts") waitingParts += 1;
      else if (o.status === "ready") ready += 1;
    }
    return {
      inShop: waitingReview + inProgress + waitingParts + ready,
      waitingReview,
      inProgress,
      waitingParts,
      ready,
    };
  }, [boardScoped]);

  // El tablero solo muestra activas; historial (entregadas/todas) va siempre en lista.
  const showKanban = view === "kanban" && filter === "active";
  const primaryNewLabel = workshopFlow ? "+ Nuevo ingreso / peritaje" : labels.newTitle;

  function selectFilter(next: ServiceOrderStatus | "all" | "active") {
    setFilter(next);
    if (next !== "active" && view === "kanban") setView("list");
  }

  return (
    <div>
      <PageHeader
        title={labels.listTitle}
        subtitle={workshopFlow ? "Tablero del día e ingresos." : labels.listSubtitle}
        actions={
          <div className="flex min-w-0 flex-wrap items-center justify-end gap-2">
            {workshopFlow && (
              <div
                className="flex rounded-xl border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] p-1"
                role="group"
                aria-label="Cambiar vista"
              >
                <button
                  type="button"
                  onClick={() => {
                    setView("kanban");
                    setFilter("active");
                  }}
                  className={`inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg px-2.5 ${
                    showKanban ? "bg-brand-600 text-white shadow-sm" : "text-ink-muted hover:text-ink"
                  }`}
                  title="Tablero"
                  aria-label="Vista tablero"
                  aria-pressed={showKanban}
                >
                  <LayoutGrid size={18} aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={() => setView("list")}
                  className={`inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg px-2.5 ${
                    !showKanban ? "bg-brand-600 text-white shadow-sm" : "text-ink-muted hover:text-ink"
                  }`}
                  title="Lista / historial"
                  aria-label="Vista lista"
                  aria-pressed={!showKanban}
                >
                  <List size={18} aria-hidden />
                </button>
              </div>
            )}
            {workshopFlow && (
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setHistoryPlate(boardQuery.trim());
                  setHistoryOpen(true);
                }}
              >
                <History size={18} aria-hidden />
                Ficha por patente
              </Button>
            )}
            <Link to="/ordenes/nuevo">
              <Button>
                {workshopFlow ? <ClipboardCheck size={18} aria-hidden /> : <Plus size={18} aria-hidden />}
                {primaryNewLabel}
              </Button>
            </Link>
          </div>
        }
      />
      <PageContent>
        {workshopFlow && (
          <div className="mb-4 min-w-0">
            <div className="mb-2 min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Dentro del taller
              </p>
              <p className="font-display text-2xl font-bold tabular-nums tracking-tight text-ink">
                {workshopCounts.inShop}
              </p>
            </div>
            <div className="grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-4">
              {(
                [
                  ["pending", "Esperando revisión", workshopCounts.waitingReview, "neutral"],
                  ["in_progress", statusLabel.in_progress, workshopCounts.inProgress, "warn"],
                  ["waiting_parts", statusLabel.waiting_parts, workshopCounts.waitingParts, "info"],
                  ["ready", "Listos para entrega", workshopCounts.ready, "ok"],
                ] as const
              ).map(([status, label, value, tone]) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => selectFilter(status)}
                  aria-pressed={filter === status}
                  className={`min-w-0 rounded-xl border border-l-4 bg-[var(--color-panel)] px-3 py-3 text-left transition-colors ${
                    KPI_TONE_BORDER[tone]
                  } ${
                    filter === status
                      ? "border-[var(--color-panel-border)] bg-brand-50/70 ring-2 ring-brand-400/70 dark:bg-brand-950/40"
                      : "border-[var(--color-panel-border)] hover:border-brand-300"
                  }`}
                >
                  <p className="truncate text-xs text-ink-muted">{label}</p>
                  <p className="mt-0.5 font-display text-xl font-bold tabular-nums text-ink">{value}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {workshopFlow && (
          <div className="mb-3 grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <Input
              value={boardQuery}
              onChange={(e) => setBoardQuery(e.target.value)}
              placeholder="Patente, cliente, OT…"
              aria-label="Buscar vehículo o cliente"
            />
            <Select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value as DateFilter)}
              aria-label="Filtrar por fecha de ingreso"
            >
              <option value="all">Cualquier fecha</option>
              <option value="today">Ingreso hoy</option>
              <option value="week">Últimos 7 días</option>
              <option value="month">Últimos 30 días</option>
            </Select>
            <Select
              value={assigneeFilter}
              onChange={(e) => setAssigneeFilter(e.target.value)}
              aria-label="Filtrar por responsable"
            >
              <option value="all">Todos los responsables</option>
              {assigneeOptions.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </Select>
            {(boardQuery || dateFilter !== "all" || assigneeFilter !== "all") && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setBoardQuery("");
                  setDateFilter("all");
                  setAssigneeFilter("all");
                }}
              >
                Limpiar filtros
              </Button>
            )}
          </div>
        )}

        <div className="mb-4 flex min-w-0 flex-wrap items-center gap-2">
          <div className="flex min-w-0 flex-1 flex-wrap gap-2" role="group" aria-label="Filtrar órdenes">
            {(
              [
                ["active", "Activas"],
                ["delivered", "Entregadas"],
                ["all", "Todas"],
                ["pending", statusLabel.pending],
                ["in_progress", statusLabel.in_progress],
                ["waiting_parts", statusLabel.waiting_parts],
                ["ready", statusLabel.ready],
                ["cancelled", statusLabel.cancelled],
              ] as const
            )
              .filter(([s]) => workshopFlow || s !== "waiting_parts")
              .map(([s, label]) => (
              <button
                key={s}
                type="button"
                onClick={() => selectFilter(s)}
                aria-pressed={filter === s}
                className={`min-h-10 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${
                  filter === s
                    ? "bg-brand-600 text-white shadow-sm"
                    : "border border-[var(--color-panel-border)] text-ink-muted hover:text-ink"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <IconButton
            label="Actualizar listado"
            onClick={() => handleRefreshList()}
            disabled={refreshing}
            className="min-h-10 min-w-10 shrink-0"
          >
            <RefreshCw size={18} className={refreshing ? "animate-spin" : undefined} aria-hidden />
          </IconButton>
        </div>

        {showKanban ? (
          <div
            className={`grid min-w-0 gap-3 ${
              isMobile ? "grid-cols-1" : "grid-cols-1 md:grid-cols-2 xl:grid-cols-4"
            }`}
          >
            {KANBAN_COLUMNS.map((status) => {
              const column = kanbanOrders.filter((o) => o.status === status);
              return (
                <div key={status} className="min-w-0">
                  <h3 className="mb-2 flex items-center justify-between gap-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">
                    <span className="min-w-0 truncate">{statusLabel[status]}</span>
                    <span className="shrink-0 rounded-full bg-[var(--color-panel-border)] px-2 py-0.5 text-[10px] tabular-nums text-ink">
                      {column.length}
                    </span>
                  </h3>
                  <div className="space-y-2">
                    {column.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-[var(--color-panel-border)] py-5 text-center text-xs text-ink-muted">
                        Sin órdenes
                      </div>
                    ) : (
                      column.map((o) => {
                        const card = buildWorkshopBoardCard(o);
                        return (
                          <Link
                            key={o.id}
                            to={`/ordenes/${o.id}`}
                            className="block min-w-0 rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
                          >
                            <Card className="min-w-0 border border-[var(--color-panel-border)] transition-colors hover:border-brand-400 active:bg-brand-50/40 dark:active:bg-brand-950/30">
                              <div className="flex min-w-0 items-start justify-between gap-2">
                                <p className="min-w-0 font-display text-base font-bold tracking-tight text-ink">
                                  <span className="block truncate">{card.plate}</span>
                                </p>
                                <span className={`shrink-0 ${statusBadgeClass(STATUS_TONE[o.status])}`}>
                                  {statusLabel[o.status]}
                                </span>
                              </div>
                              <p className="mt-0.5 truncate text-sm text-ink">{card.brandModel}</p>
                              <p className="mt-1 truncate text-xs text-ink-muted">{card.customer}</p>
                              <div className="mt-2 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-ink-muted">
                                <span className="font-semibold text-brand-600 dark:text-brand-300">
                                  {card.orderNumber}
                                </span>
                                <span aria-hidden>·</span>
                                <span className="tabular-nums">{card.timeInShop}</span>
                                {card.assignee ? (
                                  <>
                                    <span aria-hidden>·</span>
                                    <span className="truncate">{card.assignee}</span>
                                  </>
                                ) : null}
                              </div>
                              <p className="mt-2 line-clamp-2 text-xs font-medium text-ink">
                                <span className="text-ink-muted">Próxima · </span>
                                {card.nextAction}
                              </p>
                              {!isMobile && (
                                <p className="mt-1 text-xs font-semibold tabular-nums text-ink-muted">
                                  {formatMoney(o.total, currency)}
                                </p>
                              )}
                            </Card>
                          </Link>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <Card variant="elevated" className="overflow-hidden p-0">
            {visible.length === 0 ? (
              <EmptyState
                icon={ordersEmptyIcon(rubro)}
                title={labels.emptyTitle}
                description={labels.emptyDescription}
                action={
                  <Link to="/ordenes/nuevo">
                    <Button size="sm">
                      {workshopFlow ? <ClipboardCheck size={16} /> : <Plus size={16} />}
                      {primaryNewLabel}
                    </Button>
                  </Link>
                }
              />
            ) : isMobile && workshopFlow ? (
              <div className="divide-y divide-[var(--color-panel-border)]">
                {visible.map((o) => {
                  const card = buildWorkshopBoardCard(o);
                  return (
                    <Link
                      key={o.id}
                      to={`/ordenes/${o.id}`}
                      className="block min-w-0 px-4 py-3.5 transition-colors hover:bg-brand-50/40 active:bg-brand-50/60 dark:hover:bg-brand-950/20"
                    >
                      <div className="flex min-w-0 items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate font-display text-base font-bold text-ink">{card.plate}</p>
                          <p className="truncate text-sm text-ink">{card.brandModel}</p>
                          <p className="truncate text-xs text-ink-muted">
                            {card.customer} · {card.orderNumber}
                          </p>
                        </div>
                        <span className={`shrink-0 ${statusBadgeClass(STATUS_TONE[o.status])}`}>
                          {statusLabel[o.status]}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-ink-muted tabular-nums">{card.timeInShop}</p>
                      <p className="mt-0.5 text-xs font-medium text-ink">
                        <span className="text-ink-muted">Próxima · </span>
                        {card.nextAction}
                      </p>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead className="table-head">
                  <tr>
                    <th className="px-4 py-3">Nº</th>
                    <th className="px-4 py-3">{labels.workColumnHeader}</th>
                    <th className="px-4 py-3">Cliente</th>
                    <th className="px-4 py-3">Fecha</th>
                    <th className="px-4 py-3">Estado</th>
                    <th className="px-4 py-3 text-right">Total</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {visible.map((o) => {
                    const vehicle = orderVehicleLabel(o);
                    return (
                      <tr key={o.id} className="table-row">
                        <td className="px-4 py-3 font-medium text-ink">{o.order_number}</td>
                        <td className="px-4 py-3">
                          <span className="text-ink">{o.title}</span>
                          {vehicle && <span className="block text-xs text-ink-muted">{vehicle}</span>}
                        </td>
                        <td className="px-4 py-3 text-ink-muted">{o.customer_name ?? "—"}</td>
                        <td className="px-4 py-3 tabular-nums text-ink">
                          {formatDateShort(o.service_date ?? o.created_at)}
                        </td>
                        <td className="px-4 py-3">
                          <span className={statusBadgeClass(STATUS_TONE[o.status])}>
                            {statusLabel[o.status]}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-semibold tabular-nums">
                          {formatMoney(o.total, currency)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Link
                            to={`/ordenes/${o.id}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 dark:text-brand-300"
                          >
                            <Eye size={14} /> Ver
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </Card>
        )}
      </PageContent>

      {workshopFlow && (
        <VehicleHistoryModal
          open={historyOpen}
          initialPlate={historyPlate}
          onClose={() => setHistoryOpen(false)}
        />
      )}
    </div>
  );
}
