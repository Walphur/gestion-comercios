import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  ChevronRight,
  ClipboardCheck,
  Search,
  User,
  Wrench,
} from "lucide-react";
import { Alert, Button, Input, Modal, Spinner } from "./ui";
import { findVehicleByPlate, getVehicle, normalizePlate } from "../db/vehicles";
import { getCustomer } from "../db/customers";
import { listInspectionsForVehicle } from "../db/vehicleInspections";
import { listServiceOrdersByVehicle } from "../db/serviceOrders";
import type { Customer, ServiceOrder, Vehicle, VehicleInspection } from "../types";
import { formatDateShort, formatMoney } from "../lib/format";
import { getServiceOrderStatusLabels } from "../config/serviceOrderLabels";
import { useAppConfig } from "../context/AppConfig";
import { splitWorkMetaFromNotes } from "../lib/workshopWorkMeta";
import VehiclePeritajeModal from "./VehiclePeritajeModal";

interface Props {
  open: boolean;
  onClose: () => void;
  /** Abrir directo sobre un vehículo ya elegido. */
  vehicleId?: number | null;
  /** Prefill de búsqueda por patente. */
  initialPlate?: string;
}

const EMPTY_HINT = "Buscá por patente para ver la ficha.";

function dash(value: string | null | undefined): string {
  const t = (value ?? "").trim();
  return t || "—";
}

function kmLabel(km: number | null | undefined): string | null {
  if (km == null || !Number.isFinite(km)) return null;
  return `${km.toLocaleString("es-AR")} km`;
}

function orderWhen(o: ServiceOrder): string {
  if (o.service_date) return formatDateShort(o.service_date);
  return formatDateShort(o.created_at);
}

function orderObs(o: ServiceOrder): string | null {
  const subject = (o.subject_notes ?? "").trim();
  if (subject) return subject;
  const { notes } = splitWorkMetaFromNotes(o.notes);
  const human = notes.trim();
  return human || null;
}

export default function VehicleHistoryModal({
  open,
  onClose,
  vehicleId = null,
  initialPlate = "",
}: Props) {
  const { currency, rubro } = useAppConfig();
  const statusLabel = getServiceOrderStatusLabels(rubro);
  const [plateQ, setPlateQ] = useState(initialPlate);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [inspections, setInspections] = useState<VehicleInspection[]>([]);
  const [orders, setOrders] = useState<ServiceOrder[]>([]);
  const [peritajeOpen, setPeritajeOpen] = useState(false);

  const repairs = useMemo(
    () => orders.filter((o) => o.status === "delivered"),
    [orders],
  );
  const openOrders = useMemo(
    () =>
      orders.filter(
        (o) => o.status !== "delivered" && o.status !== "cancelled",
      ),
    [orders],
  );

  const loadVehicle = useCallback(async (id: number) => {
    setLoading(true);
    setError("");
    try {
      const v = await getVehicle(id);
      if (!v) {
        setVehicle(null);
        setCustomer(null);
        setInspections([]);
        setOrders([]);
        setError("No se encontró el vehículo.");
        return;
      }
      setVehicle(v);
      setPlateQ(v.plate);
      const [cust, insp, ords] = await Promise.all([
        v.customer_id != null ? getCustomer(v.customer_id) : Promise.resolve(null),
        listInspectionsForVehicle(v.id),
        listServiceOrdersByVehicle(v.id),
      ]);
      setCustomer(cust);
      setInspections(insp);
      setOrders(ords);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  const searchByPlate = useCallback(async (raw: string) => {
    const key = normalizePlate(raw);
    if (key.length < 5) {
      setError("Ingresá una patente válida.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const v = await findVehicleByPlate(raw);
      if (!v) {
        setVehicle(null);
        setCustomer(null);
        setInspections([]);
        setOrders([]);
        setError("No hay vehículo con esa patente en este comercio.");
        return;
      }
      await loadVehicle(v.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setLoading(false);
    }
  }, [loadVehicle]);

  useEffect(() => {
    if (!open) {
      setVehicle(null);
      setCustomer(null);
      setInspections([]);
      setOrders([]);
      setError("");
      setLoading(false);
      setPeritajeOpen(false);
      setPlateQ(initialPlate);
      return;
    }
    setPlateQ(initialPlate);
    if (vehicleId != null) {
      void loadVehicle(vehicleId);
    } else if (normalizePlate(initialPlate).length >= 5) {
      void searchByPlate(initialPlate);
    }
  }, [open, vehicleId, initialPlate, loadVehicle, searchByPlate]);

  return (
    <>
      <Modal
        open={open}
        title="Ficha del vehículo"
        onClose={onClose}
        wide
        size="form"
      >
        <div className="min-w-0 space-y-4">
          <form
            className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-end"
            onSubmit={(e) => {
              e.preventDefault();
              void searchByPlate(plateQ);
            }}
          >
            <div className="min-w-0 flex-1">
              <label className="mb-1 block text-sm font-medium text-ink" htmlFor="vh-plate-q">
                Patente
              </label>
              <Input
                id="vh-plate-q"
                value={plateQ}
                onChange={(e) => setPlateQ(e.target.value.toUpperCase())}
                placeholder="Ej. AB123CD"
                autoCapitalize="characters"
                aria-label="Buscar por patente"
              />
            </div>
            <Button type="submit" className="min-h-11 w-full sm:w-auto" disabled={loading}>
              <Search size={18} aria-hidden />
              Buscar
            </Button>
          </form>

          {error ? <Alert variant="warning">{error}</Alert> : null}
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-8 text-sm text-ink-muted">
              <Spinner /> Cargando ficha…
            </div>
          ) : null}

          {!loading && !vehicle && !error ? (
            <p className="py-4 text-center text-sm text-ink-muted">{EMPTY_HINT}</p>
          ) : null}

          {!loading && vehicle ? (
            <div className="min-w-0 space-y-4">
              <div className="min-w-0 rounded-2xl border border-[var(--color-panel-border)] bg-[var(--color-panel)] p-4">
                <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-display text-xl font-bold tracking-wide text-ink">
                      {vehicle.plate}
                    </p>
                    <p className="mt-0.5 truncate text-sm font-medium text-ink">
                      {[vehicle.brand, vehicle.model, vehicle.year != null ? String(vehicle.year) : null]
                        .filter(Boolean)
                        .join(" · ") || "—"}
                    </p>
                    <p className="mt-2 flex min-w-0 items-center gap-1.5 text-sm text-ink-muted">
                      <User size={14} className="shrink-0" aria-hidden />
                      <span className="min-w-0 truncate">
                        {dash(customer?.name ?? vehicle.customer_name)}
                        {customer?.phone ? ` · ${customer.phone}` : ""}
                      </span>
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      className="min-h-10"
                      onClick={() => setPeritajeOpen(true)}
                    >
                      <ClipboardCheck size={16} aria-hidden />
                      Peritajes
                    </Button>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2 text-xs text-ink-muted">
                  {kmLabel(vehicle.odometer_km) ? (
                    <span className="rounded-full border border-[var(--color-panel-border)] px-2.5 py-1 tabular-nums">
                      {kmLabel(vehicle.odometer_km)}
                    </span>
                  ) : null}
                  <span className="rounded-full border border-[var(--color-panel-border)] px-2.5 py-1 tabular-nums">
                    {inspections.length} peritaje{inspections.length === 1 ? "" : "s"}
                  </span>
                  <span className="rounded-full border border-[var(--color-panel-border)] px-2.5 py-1 tabular-nums">
                    {orders.length} orden{orders.length === 1 ? "" : "es"}
                  </span>
                  {repairs.length > 0 ? (
                    <span className="rounded-full border border-success/30 bg-[var(--color-success-bg)] px-2.5 py-1 tabular-nums text-[var(--color-success)]">
                      {repairs.length} reparación{repairs.length === 1 ? "" : "es"}
                    </span>
                  ) : null}
                </div>
                {vehicle.notes?.trim() ? (
                  <p className="mt-3 border-t border-[var(--color-panel-border)] pt-3 text-sm text-ink">
                    <span className="font-semibold">Nota: </span>
                    {vehicle.notes.trim()}
                  </p>
                ) : null}
              </div>

              <HistoryBlock
                title="Peritajes"
                count={inspections.length}
                empty="Sin peritajes registrados."
              >
                {inspections.map((i) => (
                  <button
                    key={i.id}
                    type="button"
                    onClick={() => setPeritajeOpen(true)}
                    className="mb-1.5 flex w-full min-w-0 items-start justify-between gap-2 rounded-xl border border-[var(--color-panel-border)] px-3 py-3 text-left transition-colors hover:border-brand-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
                  >
                    <div className="min-w-0">
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <span className="font-semibold text-ink">{i.inspection_number}</span>
                        <KindPill kind="peritaje" />
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-sm text-ink">
                        {dash(i.customer_reported)}
                      </p>
                      <p className="mt-1 text-xs text-ink-muted">
                        {[
                          formatDateShort(i.created_at),
                          kmLabel(i.odometer_km),
                          i.service_order_id != null ? "Con OT vinculada" : null,
                          i.notes?.trim() || null,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                    <ChevronRight size={16} className="mt-1 shrink-0 text-ink-muted" aria-hidden />
                  </button>
                ))}
              </HistoryBlock>

              <HistoryBlock
                title="Órdenes de servicio"
                count={openOrders.length}
                empty="Sin órdenes abiertas o en curso."
              >
                {openOrders.map((o) => (
                  <OrderRow
                    key={o.id}
                    order={o}
                    statusText={statusLabel[o.status] ?? o.status}
                    currency={currency}
                    kind="orden"
                    onNavigate={onClose}
                  />
                ))}
              </HistoryBlock>

              <HistoryBlock
                title="Reparaciones realizadas"
                count={repairs.length}
                empty="Sin reparaciones entregadas todavía."
              >
                {repairs.map((o) => (
                  <OrderRow
                    key={o.id}
                    order={o}
                    statusText={statusLabel[o.status] ?? o.status}
                    currency={currency}
                    kind="reparacion"
                    onNavigate={onClose}
                  />
                ))}
              </HistoryBlock>
            </div>
          ) : null}

          <div className="flex justify-end">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cerrar
            </Button>
          </div>
        </div>
      </Modal>

      <VehiclePeritajeModal
        open={peritajeOpen}
        vehicle={vehicle}
        onClose={() => setPeritajeOpen(false)}
        onSaved={() => {
          if (vehicle) void loadVehicle(vehicle.id);
        }}
      />
    </>
  );
}

function KindPill({ kind }: { kind: "peritaje" | "orden" | "reparacion" }) {
  const label =
    kind === "peritaje" ? "Peritaje" : kind === "reparacion" ? "Reparación" : "Orden";
  const cls =
    kind === "peritaje"
      ? "border-[var(--color-info)]/35 bg-[var(--color-info-bg)] text-[var(--color-info)]"
      : kind === "reparacion"
        ? "border-[var(--color-success)]/30 bg-[var(--color-success-bg)] text-[var(--color-success)]"
        : "border-[var(--color-panel-border)] bg-[var(--color-input-bg)] text-ink-muted";
  return (
    <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${cls}`}>
      {label}
    </span>
  );
}

function HistoryBlock({
  title,
  count,
  empty,
  children,
}: {
  title: string;
  count: number;
  empty: string;
  children: ReactNode;
}) {
  return (
    <section className="min-w-0">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{title}</h3>
        <span className="text-xs tabular-nums text-ink-muted">{count}</span>
      </div>
      {count === 0 ? <p className="text-sm text-ink-muted">{empty}</p> : children}
    </section>
  );
}

function OrderRow({
  order,
  statusText,
  currency,
  kind,
  onNavigate,
}: {
  order: ServiceOrder;
  statusText: string;
  currency: string;
  kind: "orden" | "reparacion";
  onNavigate: () => void;
}) {
  const obs = orderObs(order);
  return (
    <Link
      to={`/ordenes/${order.id}`}
      onClick={onNavigate}
      className="mb-1.5 flex min-w-0 items-start justify-between gap-2 rounded-xl border border-[var(--color-panel-border)] px-3 py-3 transition-colors hover:border-brand-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
    >
      <div className="min-w-0">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="font-semibold text-ink">{order.order_number}</span>
          <KindPill kind={kind} />
        </div>
        <p className="mt-0.5 flex min-w-0 items-center gap-1.5 truncate text-sm text-ink">
          <Wrench size={14} className="shrink-0 text-ink-muted" aria-hidden />
          <span className="truncate">{dash(order.title)}</span>
        </p>
        <p className="mt-1 text-xs text-ink-muted">
          {[
            orderWhen(order),
            kmLabel(order.odometer_km),
            statusText,
            formatMoney(order.total, currency),
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        {obs ? <p className="mt-1 line-clamp-2 text-xs text-ink-muted">{obs}</p> : null}
      </div>
      <ChevronRight size={16} className="mt-1 shrink-0 text-ink-muted" aria-hidden />
    </Link>
  );
}
