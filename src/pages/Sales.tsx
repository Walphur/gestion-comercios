import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Receipt, Eye, Ban, Pencil, ShoppingCart, RefreshCw } from "lucide-react";
import {
  PageHeader,
  Modal,
  Button,
  PageContent,
  DataTableShell,
  TablePagination,
  IconButton,
  Badge,
  Alert,
  EmptyState,
  StatCard,
  StatusBadge,
} from "../components/ui";
import { usePagination } from "../hooks/usePagination";
import { formatPaymentMethod, formatSalePayment } from "../lib/paymentLabels";
import { showUserError } from "../lib/notice";
import SaleEditPanel from "../components/SaleEditPanel";
import SaleNoteEditor from "../components/SaleNoteEditor";
import { useAppConfig } from "../context/AppConfig";
import { useAuth } from "../context/AuthContext";
import {
  listSales,
  listSaleFacets,
  getSaleItems,
  getTodaySummary,
  voidSale,
  updateSale,
  type SalesSummary,
  type SaleListFacets,
  type SaleUpdateInput,
} from "../db/sales";
import { listSalePayments, type SalePaymentRow } from "../db/salePayments";
import { logAuditAction } from "../lib/tauri";
import type { Sale, SaleItem } from "../types";
import { formatMoney, formatQty, todayYmd } from "../lib/format";
import { usePlanEntitlements } from "../hooks/usePlanEntitlements";
import PlanUpsellNotice from "../components/PlanUpsellNotice";
import { formatSaleRegisterLabel } from "../lib/saleDevice";
import { confirmAction } from "../lib/confirm";
import { notifyIntelligenceDataChanged } from "../lib/intelligenceRefresh";
import { saleTableLabel } from "../db/tables";

function paymentTone(method: string): "success" | "info" | "brand" | "warning" | "danger" | "neutral" {
  const m = method.toLowerCase();
  if (m.includes("efectivo")) return "success";
  if (m.includes("débito") || m.includes("debito")) return "info";
  if (m.includes("crédito") || m.includes("credito")) return "brand";
  if (m.includes("transfer")) return "warning";
  if (m.includes("qr") || m.includes("mercado")) return "info";
  if (m.includes("cheque")) return "warning";
  if (m.includes("fiado") || m.includes("cuenta")) return "danger";
  if (m.includes("mixto")) return "brand";
  return "neutral";
}

export default function Sales() {
  const { currency, rubro } = useAppConfig();
  const { user, can } = useAuth();
  const { reportsFull } = usePlanEntitlements();
  const [sales, setSales] = useState<Sale[]>([]);
  const [summary, setSummary] = useState<SalesSummary>({ todayTotal: 0, todayCount: 0 });
  const [detail, setDetail] = useState<{
    sale: Sale;
    items: SaleItem[];
    payments: SalePaymentRow[];
  } | null>(null);
  const [editing, setEditing] = useState(false);
  const [voiding, setVoiding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [day, setDay] = useState("");
  const [payment, setPayment] = useState("");
  const [cashierId, setCashierId] = useState(0);
  const [status, setStatus] = useState<"" | "ok" | "voided">("");
  const [facets, setFacets] = useState<SaleListFacets>({ payments: [], sellers: [] });
  const pagination = usePagination(sales);
  const filtersOn = Boolean((reportsFull && day) || payment || cashierId || status);

  const reload = useCallback(async () => {
    const [s, sum, nextFacets] = await Promise.all([
      listSales({
        date: reportsFull ? day : todayYmd(),
        payment,
        userId: cashierId,
        status,
        limit: 500,
      }),
      getTodaySummary(),
      listSaleFacets(),
    ]);
    setSales(s);
    setSummary(sum);
    setFacets(nextFacets);
  }, [day, payment, cashierId, status, reportsFull]);

  useEffect(() => {
    pagination.reset();
  }, [day, payment, cashierId, status]);

  useEffect(() => {
    reload().catch((e) => showUserError(e));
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

  const stats = useMemo(() => {
    const active = sales.filter((s) => !s.voided);
    const voided = sales.length - active.length;
    const avg = summary.todayCount > 0 ? summary.todayTotal / summary.todayCount : 0;
    return { active: active.length, voided, avg };
  }, [sales, summary]);

  async function openDetail(sale: Sale) {
    const [items, payments] = await Promise.all([getSaleItems(sale.id), listSalePayments(sale.id)]);
    setEditing(false);
    setDetail({ sale, items, payments });
  }

  async function openEdit(sale: Sale) {
    if (!canEdit || sale.voided) return;
    if (sale.acopio) {
      showUserError(
        "Esta venta tiene mercadería en acopio. Despachala o anulala; no se corrige desde acá.",
        "Venta en acopio",
      );
      return;
    }
    const [items, payments] = await Promise.all([getSaleItems(sale.id), listSalePayments(sale.id)]);
    setEditing(true);
    setDetail({ sale, items, payments });
  }

  function closeDetail() {
    setDetail(null);
    setEditing(false);
  }

  async function handleVoid() {
    if (!detail || !user) return;
    if (!can("void_sale")) return;
    if (
      !(await confirmAction({
        title: "Anular venta",
        message: `¿Anular la venta #${detail.sale.id}?`,
        detail: "Se devolverá el stock de los productos.",
        variant: "danger",
        confirmLabel: "Sí, anular",
      }))
    ) {
      return;
    }
    setVoiding(true);
    try {
      await voidSale(detail.sale.id, user.id);
      notifyIntelligenceDataChanged("void");
      void logAuditAction(user.id, "sale_voided", "sale", detail.sale.id);
      closeDetail();
      reload();
    } catch (e) {
      showUserError(e);
    } finally {
      setVoiding(false);
    }
  }

  async function handleSaveEdit(input: SaleUpdateInput) {
    if (!detail || !user) return;
    setSaving(true);
    try {
      await updateSale(detail.sale.id, user.id, input);
      void logAuditAction(user.id, "sale_edited", "sale", detail.sale.id, `total=${input.total}`);
      closeDetail();
      reload();
    } catch (e) {
      showUserError(e);
    } finally {
      setSaving(false);
    }
  }

  const canEdit = can("void_sale");

  return (
    <div>
      <PageHeader
        title="Ventas"
        subtitle="Historial de ventas registradas."
        actions={
          <IconButton
            label="Actualizar listado"
            onClick={() => handleRefreshList()}
            disabled={refreshing}
            className="shrink-0"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : undefined} />
          </IconButton>
        }
      />
      <PageContent className="space-y-5">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            icon={Receipt}
            label="Hoy"
            value={String(summary.todayCount)}
            detail="ventas"
            featured
          />
          <StatCard
            label="Facturado hoy"
            value={formatMoney(summary.todayTotal, currency)}
          />
          <StatCard
            label="Ticket prom. hoy"
            value={formatMoney(stats.avg, currency)}
          />
          <StatCard
            label="En listado"
            value={String(stats.active)}
            detail={
              stats.voided > 0
                ? `${stats.voided} anulada${stats.voided === 1 ? "" : "s"}`
                : "sin anuladas"
            }
          />
        </div>

        <DataTableShell
          footer={
            <TablePagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              pageSize={pagination.pageSize}
              onPage={pagination.goTo}
            />
          }
        >
          <div className="min-w-0 border-b border-[var(--color-panel-border)] px-4 py-3">
            <div className="flex min-w-0 items-center gap-2">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-500/15 text-brand-700 dark:text-brand-300">
                <ShoppingCart size={16} />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">Registro de ventas</p>
                <p className="text-xs text-ink-muted">
                  {!reportsFull
                    ? "Ventas de hoy"
                    : filtersOn
                      ? "Ventas que coinciden con el filtro"
                      : "Últimas operaciones del comercio"}
                </p>
              </div>
            </div>
            <div className="relative z-10 mt-3 grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
              {reportsFull ? (
                <label className="block min-w-0">
                  <span className="field-label">Día</span>
                  <input
                    type="date"
                    value={day}
                    onChange={(e) => setDay(e.target.value)}
                    className="box-border h-10 min-w-0 w-full rounded-xl border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] px-3 text-sm leading-normal text-ink"
                  />
                </label>
              ) : null}
              <label className="block min-w-0">
                <span className="field-label">Pago</span>
                <select
                  value={payment}
                  onChange={(e) => setPayment(e.target.value)}
                  className="wt-select box-border h-10 min-w-0 w-full appearance-none rounded-xl border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] px-3 text-sm leading-normal text-ink"
                >
                  <option value="">Todos</option>
                  {facets.payments.map((method) => (
                    <option key={method} value={method}>
                      {formatPaymentMethod(method, rubro)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block min-w-0">
                <span className="field-label">Cajero</span>
                <select
                  value={cashierId ? String(cashierId) : ""}
                  onChange={(e) => setCashierId(Number(e.target.value) || 0)}
                  className="wt-select box-border h-10 min-w-0 w-full appearance-none rounded-xl border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] px-3 text-sm leading-normal text-ink"
                >
                  <option value="">Todos</option>
                  {facets.sellers.map((seller) => (
                    <option key={seller.id} value={seller.id}>
                      {seller.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block min-w-0">
                <span className="field-label">Estado</span>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as "" | "ok" | "voided")}
                  className="wt-select box-border h-10 min-w-0 w-full appearance-none rounded-xl border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] px-3 text-sm leading-normal text-ink"
                >
                  <option value="">Todas</option>
                  <option value="ok">Activas</option>
                  <option value="voided">Anuladas</option>
                </select>
              </label>
            </div>
            {filtersOn ? (
              <button
                type="button"
                className="mt-2 text-xs font-semibold text-brand-700 hover:underline dark:text-brand-300"
                onClick={() => {
                  setDay("");
                  setPayment("");
                  setCashierId(0);
                  setStatus("");
                }}
              >
                Quitar filtros
              </button>
            ) : null}
            {!reportsFull ? <PlanUpsellNotice feature="reportsFull" compact className="mt-3" /> : null}
          </div>
          <table className="data-table data-table--compact">
            <thead>
              <tr>
                <th>N°</th>
                <th>Fecha</th>
                <th>Caja</th>
                <th>Origen</th>
                <th>Vendedor</th>
                <th>Cliente</th>
                <th>Pago</th>
                <th className="text-right">Total</th>
                <th className="text-right">Estado</th>
                <th className="col-actions" />
              </tr>
            </thead>
            <tbody>
              {sales.length === 0 && (
                <tr>
                  <td colSpan={10} className="cell-empty">
                    <EmptyState
                      compact
                      icon={Receipt}
                      title={filtersOn ? "Ninguna venta con ese filtro" : "Todavía no hay ventas"}
                      description={
                        filtersOn
                          ? "Probá otro día, otro pago o quitá los filtros."
                          : "Las ventas que registres en el punto de venta aparecerán en este listado."
                      }
                      action={
                        filtersOn ? undefined : (
                          <Link to="/pos">
                            <Button size="sm">Ir al punto de venta</Button>
                          </Link>
                        )
                      }
                    />
                  </td>
                </tr>
              )}
              {pagination.slice.map((s) => {
                const voided = Boolean(s.voided);
                const mesa = saleTableLabel(s);
                return (
                  <tr key={s.id} className={voided ? "opacity-70" : undefined}>
                    <td className="font-medium">#{s.id}</td>
                    <td className="cell-muted whitespace-nowrap">{s.created_at}</td>
                    <td className="cell-muted min-w-0">
                      <span className="line-clamp-1">{formatSaleRegisterLabel(s)}</span>
                    </td>
                    <td className="cell-muted min-w-0">
                      {mesa ? (
                        <span className="min-w-0">
                          <span className="line-clamp-1 font-medium text-ink">{mesa}</span>
                          {s.table_zone ? (
                            <span className="line-clamp-1 text-xs text-ink-muted">{s.table_zone}</span>
                          ) : null}
                          {s.table_waiter_name ? (
                            <span className="line-clamp-1 text-xs text-ink-muted">Mozo: {s.table_waiter_name}</span>
                          ) : null}
                        </span>
                      ) : (
                        <span className="text-ink-muted">Mostrador</span>
                      )}
                    </td>
                    <td className="cell-muted">{s.seller_name ?? "—"}</td>
                    <td className="cell-muted min-w-0">
                      <span className="line-clamp-1">{s.customer_name ?? "—"}</span>
                      {s.note ? (
                        <span className="line-clamp-1 text-xs text-ink-muted" title={s.note} data-testid="sale-row-note">
                          {s.note}
                        </span>
                      ) : null}
                    </td>
                    <td>
                      <StatusBadge tone={paymentTone(s.payment_method)}>
                        {formatSalePayment(s.payment_method, s.installments, rubro)}
                      </StatusBadge>
                    </td>
                    <td className="text-right font-semibold tabular-nums">
                      {formatMoney(s.total, currency)}
                    </td>
                    <td className="text-right">
                      {voided ? (
                        <Badge variant="danger">Anulada</Badge>
                      ) : (
                        <Badge variant="success">OK</Badge>
                      )}
                    </td>
                    <td className="col-actions">
                      <div className="flex justify-end gap-0.5">
                        <IconButton label="Ver detalle" onClick={() => openDetail(s)}>
                          <Eye size={16} />
                        </IconButton>
                        {canEdit && !voided && !s.acopio && (
                          <IconButton label="Editar venta" onClick={() => openEdit(s)}>
                            <Pencil size={16} />
                          </IconButton>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </DataTableShell>
      </PageContent>

      <Modal
        open={detail !== null}
        title={detail ? (editing ? `Editar venta #${detail.sale.id}` : `Venta #${detail.sale.id}`) : ""}
        onClose={closeDetail}
        wide
      >
        {detail && editing ? (
          <SaleEditPanel
            sale={detail.sale}
            items={detail.items}
            saving={saving}
            onCancel={() => setEditing(false)}
            onSave={handleSaveEdit}
          />
        ) : detail ? (
          <div>
            {detail.sale.voided ? (
              <Alert variant="danger" className="mb-4">
                Esta venta fue anulada. El stock fue devuelto.
              </Alert>
            ) : null}
            <div className="mb-4 flex flex-wrap gap-x-8 gap-y-1 text-sm text-ink-muted">
              <span>Fecha: {detail.sale.created_at}</span>
              <span>Caja: {formatSaleRegisterLabel(detail.sale)}</span>
              {detail.sale.doc_number && (
                <span>Nº doc.: {detail.sale.doc_number}</span>
              )}
              {detail.sale.seller_name && <span>Vendedor: {detail.sale.seller_name}</span>}
              {saleTableLabel(detail.sale) ? (
                <>
                  <span className="font-medium text-ink">Mesa: {saleTableLabel(detail.sale)}</span>
                  {detail.sale.table_zone ? <span>Zona: {detail.sale.table_zone}</span> : null}
                  {detail.sale.table_guests != null && detail.sale.table_guests > 0 ? (
                    <span>
                      {detail.sale.table_guests}{" "}
                      {detail.sale.table_guests === 1 ? "comensal" : "comensales"}
                    </span>
                  ) : null}
                  {detail.sale.table_waiter_name ? (
                    <span>Mozo: {detail.sale.table_waiter_name}</span>
                  ) : null}
                </>
              ) : (
                <span>Origen: Mostrador</span>
              )}
              <span data-testid="sale-detail-payment">
                Pago:{" "}
                {formatSalePayment(
                  detail.sale.payment_method,
                  detail.sale.installments,
                  rubro,
                  detail.payments,
                )}
              </span>
              {detail.sale.customer_name && (
                <span>Cliente: {detail.sale.customer_name}</span>
              )}
              {detail.sale.paid != null && (
                <span>Pagó: {formatMoney(detail.sale.paid, currency)}</span>
              )}
              {detail.sale.change_due != null && (
                <span>Vuelto: {formatMoney(detail.sale.change_due, currency)}</span>
              )}
              {detail.sale.payment_method === "mercadopago" &&
                (detail.sale.mp_payment_id || detail.sale.mp_order_id) && (
                  <span>
                    Nº operación MP:{" "}
                    <strong className="text-ink">
                      {detail.sale.mp_payment_id ?? detail.sale.mp_order_id}
                    </strong>
                  </span>
                )}
              {detail.sale.payment_method === "payway" &&
                (detail.sale.payway_payment_id || detail.sale.payway_intention_id) && (
                  <span>
                    Nº operación Payway:{" "}
                    <strong className="text-ink">
                      {detail.sale.payway_payment_id ?? detail.sale.payway_intention_id}
                    </strong>
                  </span>
                )}
            </div>
            <div className="mb-4 min-w-0">
              <SaleNoteEditor
                saleId={detail.sale.id}
                note={detail.sale.note}
                canEdit={canEdit && !detail.sale.voided}
                onSaved={(note) => {
                  const id = detail.sale.id;
                  setDetail((d) => (d && d.sale.id === id ? { ...d, sale: { ...d.sale, note } } : d));
                  setSales((list) => list.map((s) => (s.id === id ? { ...s, note } : s)));
                }}
              />
            </div>
            <table className="w-full text-sm">
              <thead className="table-head">
                <tr>
                  <th className="px-3 py-2">Producto</th>
                  <th className="px-3 py-2 text-right">Cant.</th>
                  <th className="px-3 py-2 text-right">Precio</th>
                  <th className="px-3 py-2 text-right">Ajuste</th>
                  <th className="px-3 py-2 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-50">
                {detail.items.map((it) => (
                  <tr key={it.id}>
                    <td className="px-3 py-2">{it.name}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatQty(it.qty)}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">
                      {formatMoney(it.unit_price, currency)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">
                      {it.discount_pct !== 0 ? `${it.discount_pct.toFixed(2)}%` : "—"}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-right font-medium tabular-nums">
                      {formatMoney(it.line_total, currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-6 text-sm text-ink-muted">
                <span>Subtotal: {formatMoney(detail.sale.subtotal, currency)}</span>
                <span>Ajuste: {detail.sale.discount_pct.toFixed(2)}%</span>
                <span className="font-bold text-ink">
                  Total: {formatMoney(detail.sale.total, currency)}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {canEdit && !detail.sale.voided && !detail.sale.acopio && (
                  <Button variant="secondary" onClick={() => setEditing(true)}>
                    <Pencil size={16} /> Editar venta
                  </Button>
                )}
                {canEdit && !detail.sale.voided && (
                  <Button variant="danger" onClick={handleVoid} disabled={voiding}>
                    <Ban size={16} /> {voiding ? "Anulando…" : "Anular venta"}
                  </Button>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
