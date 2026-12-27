import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Plus, Save, Trash2, ShoppingCart, Wrench, Printer, FileText, List, ClipboardList, Search, ClipboardCheck, MessageCircle } from "lucide-react";
import {
  PageHeader,
  Card,
  Button,
  Input,
  TextArea,
  Modal,
  PageContent,
  CardSectionTitle,
  SummaryTotalCard,
  FormActions,
  EmptyState,
  Badge,
  TableNumberInput,
  tableCellInputClass,
} from "../components/ui";
import { syncCashSessionStorage } from "../db/cash";
import { showUserError, showUserSuccess } from "../lib/notice";
import { appendUniqueLine } from "../lib/bookingMatch";
import { useAppConfig } from "../context/AppConfig";
import { useAuth } from "../context/AuthContext";
import { listProducts } from "../db/products";
import {
  getProductWarrantyDefaultMonths,
  resolveLineWarrantyMonths,
} from "../db/productWarrantySettings";
import {
  buildServiceItem,
  createServiceOrder,
  deleteServiceOrder,
  deliverServiceOrder,
  getServiceOrder,
  getServiceOrderItems,
  setServiceOrderStatus,
  updateServiceOrder,
  type ServiceOrderItemInput,
} from "../db/serviceOrders";
import { formatWarrantyMonthsLabel } from "../lib/productWarranty";
import { logAuditAction } from "../lib/tauri";
import type { Product, ServiceOrder, ServiceOrderStatus, VehicleInspection } from "../types";
import { formatMoney, formatQty, todayYmd } from "../lib/format";
import { confirmDelete } from "../lib/confirm";
import {
  getServiceOrderLabels,
  getServiceOrderStatusLabels,
} from "../config/serviceOrderLabels";
import { rubroUsesVehicles, rubroUsesWorkshopFlow } from "../config/workshop";
import VehiclePicker from "../components/VehiclePicker";
import CustomerPicker from "../components/CustomerPicker";
import WorkshopLinks from "../components/WorkshopLinks";
import ChargePaymentFields, { useChargePaymentOptions } from "../components/ChargePaymentFields";
import { useTransferAccounts } from "../components/TransferAccountSelect";
import { normalizeSaleNote } from "../lib/saleNote";
import QuickWriteChips, {
  SERVICE_ORDER_TITLE_CHIPS,
  SERVICE_ORDER_TITLE_CHIPS_TALLER,
} from "../components/QuickWriteChips";
import { ensureVehicleShareCode, getVehicle, updateVehicle } from "../db/vehicles";
import { getCustomer } from "../db/customers";
import {
  getWorkshopPortalStatus,
  pushWorkshopPortalSnapshot,
  workshopVehiclePortalUrl,
  type WorkshopPortalStatus,
} from "../lib/workshopPortalPush";
import { normalizePhoneForWhatsApp, openExternalUrl } from "../lib/openExternal";
import {
  getLinkedDocumentsForOrder,
  getOrderPrefillFromAppointment,
  getOrderPrefillFromQuote,
} from "../db/workshopFlow";
import { printServiceOrderDocument } from "../lib/prints/serviceOrderDocument";
import { getInspectionByServiceOrderId } from "../db/vehicleInspections";
import {
  checklistHasContent,
  parseWorkshopChecklist,
} from "../lib/workshopChecklist";
import WorkshopChecklistPanel from "../components/WorkshopChecklistPanel";
import {
  extractWorkshopFindings,
  findingAlreadyOnOrder,
} from "../lib/workshopFindings";
import {
  WORKSHOP_AUTH_LABELS,
  WORKSHOP_LINE_STATUS_LABELS,
  composeWorkMetaNotes,
  emptyWorkshopOrderWorkMeta,
  newWorkshopSyncId,
  splitWorkMetaFromNotes,
  upsertItemWorkMeta,
  type WorkshopAuthStatus,
  type WorkshopLineWorkStatus,
  type WorkshopOrderWorkMeta,
} from "../lib/workshopWorkMeta";
import { useIsMobile } from "../hooks/useIsMobile";

const AUTH_SELECT_ORDER: WorkshopAuthStatus[] = [
  "recommended",
  "requested",
  "authorized",
  "rejected",
];

export default function ServiceOrderEditor() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const isNew = !id || id === "nuevo";
  const orderId = isNew ? null : Number(id);
  const navigate = useNavigate();
  const { currency, rubro, businessName } = useAppConfig();
  const labels = getServiceOrderLabels(rubro);
  const statusLabel = getServiceOrderStatusLabels(rubro);
  const usesVehicles = rubroUsesVehicles(rubro);
  const workshopFlow = rubroUsesWorkshopFlow(rubro);
  const { user } = useAuth();
  const isMobile = useIsMobile();

  const [order, setOrder] = useState<ServiceOrder | null>(null);
  const [customerId, setCustomerId] = useState<number | "">("");
  const [title, setTitle] = useState("");
  const [subjectNotes, setSubjectNotes] = useState("");
  const [notes, setNotes] = useState("");
  const [workMeta, setWorkMeta] = useState<WorkshopOrderWorkMeta>(() =>
    emptyWorkshopOrderWorkMeta(),
  );
  const [globalDiscount, setGlobalDiscount] = useState(0);
  const [items, setItems] = useState<ServiceOrderItemInput[]>([]);
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<Product[]>([]);
  const [saving, setSaving] = useState(false);
  const [deliverOpen, setDeliverOpen] = useState(false);
  const [payment, setPayment] = useState("efectivo");
  const [paid, setPaid] = useState<number | "">("");
  const [installments, setInstallments] = useState(1);
  const transferAccounts = useTransferAccounts();
  const [transferAccountId, setTransferAccountId] = useState<number | null>(null);
  const [saleNote, setSaleNote] = useState("");
  const [vehicleId, setVehicleId] = useState<number | "">("");
  const [odometerKm, setOdometerKm] = useState<number | "">("");
  const [serviceDate, setServiceDate] = useState(todayYmd());
  const [quoteId, setQuoteId] = useState<number | null>(null);
  const [appointmentId, setAppointmentId] = useState<number | null>(null);
  const [linkedDocs, setLinkedDocs] = useState<{
    quote: { id: number; quote_number: string } | null;
    appointment: { id: number; title: string } | null;
  }>({ quote: null, appointment: null });
  const [linkedInspection, setLinkedInspection] = useState<VehicleInspection | null>(null);
  const [portalStatus, setPortalStatus] = useState<WorkshopPortalStatus | null>(null);
  const [vehicleShareCode, setVehicleShareCode] = useState<string | null>(null);
  const [customerPhone, setCustomerPhone] = useState<string | null>(null);
  const [warrantyDefaultMonths, setWarrantyDefaultMonths] = useState(0);
  const usesOwnServices = rubro === "estetica" || rubro === "clinica" || rubro === "taller";
  const [serviceNames, setServiceNames] = useState<string[] | null>(null);
  const { methods: chargeMethods, surcharges: chargeSurcharges } = useChargePaymentOptions(
    Boolean(order?.customer_id),
  );

  useEffect(() => {
    if (!usesOwnServices) return;
    let cancel = false;
    void listProducts({ catalogKind: "service", limit: 200 })
      .then((rows) => {
        if (!cancel) setServiceNames(rows.map((p) => p.name).filter((name) => name.trim().length > 0));
      })
      .catch(() => {
        if (!cancel) setServiceNames([]);
      });
    return () => {
      cancel = true;
    };
  }, [usesOwnServices]);

  const editable =
    isNew ||
    (order != null && order.status !== "delivered" && order.status !== "cancelled");

  const load = useCallback(async () => {
    if (isNew) {
      setLinkedInspection(null);
      setWorkMeta(emptyWorkshopOrderWorkMeta());
      const desdePresupuesto = searchParams.get("desde_presupuesto");
      const desdeTurno = searchParams.get("desde_turno");
      if (desdePresupuesto && !Number.isNaN(Number(desdePresupuesto))) {
        const prefill = await getOrderPrefillFromQuote(Number(desdePresupuesto));
        if (prefill) {
          setCustomerId(prefill.customer_id ?? "");
          setVehicleId(prefill.vehicle_id ?? "");
          setQuoteId(prefill.quote_id);
          setAppointmentId(prefill.appointment_id);
          setTitle(prefill.title);
          const split = splitWorkMetaFromNotes(prefill.notes ?? "");
          setNotes(split.notes);
          setWorkMeta(split.meta ?? emptyWorkshopOrderWorkMeta());
          setGlobalDiscount(prefill.discount_pct);
          setItems(
            prefill.items.map((it) => ({
              ...it,
              sync_id: it.sync_id?.trim() || newWorkshopSyncId(),
            })),
          );
        }
      } else if (desdeTurno && !Number.isNaN(Number(desdeTurno))) {
        const prefill = await getOrderPrefillFromAppointment(Number(desdeTurno));
        if (prefill) {
          setCustomerId(prefill.customer_id ?? "");
          setVehicleId(prefill.vehicle_id ?? "");
          setAppointmentId(prefill.appointment_id);
          setTitle(prefill.title);
          setSubjectNotes(prefill.subject_notes ?? "");
          const split = splitWorkMetaFromNotes(prefill.notes ?? "");
          setNotes(split.notes);
          setWorkMeta(split.meta ?? emptyWorkshopOrderWorkMeta());
          setItems(
            prefill.items.map((it) => ({
              ...it,
              sync_id: it.sync_id?.trim() || newWorkshopSyncId(),
            })),
          );
        }
      }
      return;
    }
    if (orderId && !Number.isNaN(orderId)) {
      const o = await getServiceOrder(orderId);
      if (!o) {
        navigate("/ordenes", { replace: true });
        return;
      }
      setOrder(o);
      setCustomerId(o.customer_id ?? "");
      setTitle(o.title);
      setSubjectNotes(o.subject_notes ?? "");
      const split = splitWorkMetaFromNotes(o.notes ?? "");
      setNotes(split.notes);
      const inspection = await getInspectionByServiceOrderId(orderId);
      setLinkedInspection(inspection);
      setWorkMeta(
        split.meta ??
          emptyWorkshopOrderWorkMeta(inspection?.id ?? null),
      );
      setGlobalDiscount(o.discount_pct);
      setVehicleId(o.vehicle_id ?? "");
      setOdometerKm(o.odometer_km ?? "");
      setServiceDate((o.service_date ?? o.created_at ?? todayYmd()).slice(0, 10));
      setQuoteId(o.quote_id);
      setAppointmentId(o.appointment_id);
      setLinkedDocs(await getLinkedDocumentsForOrder(orderId));
      const lines = await getServiceOrderItems(orderId);
      setItems(
        lines.map((it) => ({
          sync_id: it.sync_id?.trim() || newWorkshopSyncId(),
          product_id: it.product_id,
          variant_id: it.variant_id,
          name: it.name,
          qty: it.qty,
          unit_price: it.unit_price,
          discount_pct: it.discount_pct,
          line_total: it.line_total,
          is_labor: !!it.is_labor,
          warranty_months:
            it.is_labor || it.warranty_months == null || Number(it.warranty_months) <= 0
              ? null
              : Math.round(Number(it.warranty_months)),
        })),
      );
    }
  }, [orderId, navigate, isNew, searchParams]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    void getProductWarrantyDefaultMonths()
      .then(setWarrantyDefaultMonths)
      .catch(() => setWarrantyDefaultMonths(0));
  }, []);

  useEffect(() => {
    if (!usesVehicles) return;
    let cancelled = false;
    void getWorkshopPortalStatus()
      .then((s) => {
        if (!cancelled) setPortalStatus(s);
      })
      .catch(() => {
        if (!cancelled) setPortalStatus(null);
      });
    return () => {
      cancelled = true;
    };
  }, [usesVehicles]);

  useEffect(() => {
    if (!portalStatus?.enabled || !order?.vehicle_id) {
      setVehicleShareCode(null);
      return;
    }
    let cancelled = false;
    const existing = order.vehicle_share_code?.trim();
    if (existing && existing.length >= 6) {
      setVehicleShareCode(existing.toUpperCase());
      return;
    }
    void ensureVehicleShareCode(order.vehicle_id)
      .then((code) => {
        if (!cancelled) setVehicleShareCode(code);
      })
      .catch(() => {
        if (!cancelled) setVehicleShareCode(null);
      });
    return () => {
      cancelled = true;
    };
  }, [portalStatus?.enabled, order?.vehicle_id, order?.vehicle_share_code]);

  useEffect(() => {
    if (!order?.customer_id) {
      setCustomerPhone(null);
      return;
    }
    let cancelled = false;
    void getCustomer(order.customer_id)
      .then((c) => {
        if (!cancelled) setCustomerPhone(c?.phone ?? null);
      })
      .catch(() => {
        if (!cancelled) setCustomerPhone(null);
      });
    return () => {
      cancelled = true;
    };
  }, [order?.customer_id]);

  useEffect(() => {
    if (!search.trim() || search.length < 2) {
      setResults([]);
      return;
    }
    const t = setTimeout(() => void listProducts({ search }).then(setResults), 280);
    return () => clearTimeout(t);
  }, [search]);

  const subtotal = useMemo(() => items.reduce((a, i) => a + i.line_total, 0), [items]);
  const total = subtotal * (1 - globalDiscount / 100);

  function ensureItemSyncId(it: ServiceOrderItemInput): ServiceOrderItemInput {
    if (it.sync_id?.trim()) return it;
    return { ...it, sync_id: newWorkshopSyncId() };
  }

  function addProduct(p: Product) {
    const syncId = newWorkshopSyncId();
    const warrantyMonths = resolveLineWarrantyMonths(p.warranty_months, warrantyDefaultMonths, {
      hasProduct: true,
      isLabor: false,
    });
    setItems((prev) => [
      ...prev,
      {
        ...buildServiceItem(p.name, 1, p.price, 0, p.id, false, warrantyMonths),
        sync_id: syncId,
      },
    ]);
    if (workshopFlow) {
      setWorkMeta((prev) =>
        upsertItemWorkMeta(prev, syncId, {
          auth: "authorized",
          work_status: "pending",
          source: "catalog",
        }),
      );
    }
    setSearch("");
    setResults([]);
  }

  function addLabor() {
    const syncId = newWorkshopSyncId();
    setItems((prev) => [
      ...prev,
      { ...buildServiceItem(labels.laborDefaultName, 1, 0, 0, null, true), sync_id: syncId },
    ]);
    if (workshopFlow) {
      setWorkMeta((prev) =>
        upsertItemWorkMeta(prev, syncId, {
          auth: "requested",
          work_status: "pending",
          source: "extra",
        }),
      );
    }
  }

  function addFindingAsWork(finding: { key: string; label: string; priority: "low" | "normal" | "high" | "urgent" }) {
    if (findingAlreadyOnOrder(finding.key, workMeta.items)) {
      showUserError(new Error("Ese hallazgo ya está como trabajo en la orden."));
      return;
    }
    const syncId = newWorkshopSyncId();
    setItems((prev) => [
      ...prev,
      { ...buildServiceItem(finding.label.slice(0, 160), 1, 0, 0, null, true), sync_id: syncId },
    ]);
    setWorkMeta((prev) =>
      upsertItemWorkMeta(prev, syncId, {
        auth: "recommended",
        work_status: "waiting_auth",
        priority: finding.priority,
        source: "finding",
        finding_key: finding.key,
      }),
    );
  }

  function updateItem(index: number, patch: Partial<ServiceOrderItemInput>) {
    setItems((prev) =>
      prev.map((it, i) => {
        if (i !== index) return it;
        const next = ensureItemSyncId({ ...it, ...patch });
        next.line_total = next.qty * next.unit_price * (1 - next.discount_pct / 100);
        return next;
      }),
    );
  }

  function setItemAuth(index: number, auth: WorkshopAuthStatus) {
    const current = items[index];
    if (!current) return;
    const row = ensureItemSyncId(current);
    const sid = row.sync_id!.trim();
    if (row !== current) {
      setItems((prev) => prev.map((it, i) => (i === index ? row : it)));
    }
    setWorkMeta((meta) =>
      upsertItemWorkMeta(meta, sid, {
        auth,
        work_status:
          auth === "authorized"
            ? meta.items[sid]?.work_status === "waiting_auth"
              ? "pending"
              : meta.items[sid]?.work_status
            : auth === "recommended"
              ? "waiting_auth"
              : meta.items[sid]?.work_status,
        source: meta.items[sid]?.source ?? "extra",
        finding_key: meta.items[sid]?.finding_key,
      }),
    );
  }

  function setItemWorkStatus(index: number, workStatus: WorkshopLineWorkStatus) {
    const current = items[index];
    if (!current) return;
    const row = ensureItemSyncId(current);
    const sid = row.sync_id!.trim();
    if (row !== current) {
      setItems((prev) => prev.map((it, i) => (i === index ? row : it)));
    }
    setWorkMeta((meta) =>
      upsertItemWorkMeta(meta, sid, {
        auth: meta.items[sid]?.auth ?? "authorized",
        work_status: workStatus,
        source: meta.items[sid]?.source ?? "extra",
        finding_key: meta.items[sid]?.finding_key,
      }),
    );
  }

  async function syncVehicleOdometer(vehicleId: number, km: number) {
    const v = await getVehicle(vehicleId);
    if (!v) return;
    const previous = v.odometer_km != null && v.odometer_km !== km ? `Km anterior ${v.odometer_km}` : "";
    await updateVehicle(vehicleId, {
      customer_id: v.customer_id,
      plate: v.plate,
      kind: v.kind,
      brand: v.brand,
      model: v.model,
      year: v.year,
      odometer_km: km,
      notes: appendUniqueLine(v.notes, previous) || null,
    });
  }

  async function handleSave() {
    setSaving(true);
    try {
      const itemsWithIds = items.map(ensureItemSyncId);
      const notesToStore = workshopFlow
        ? composeWorkMetaNotes(notes, {
            ...workMeta,
            inspection_id: workMeta.inspection_id ?? linkedInspection?.id ?? null,
          })
        : notes.trim() || null;
      const payload = {
        customer_id: customerId === "" ? null : customerId,
        vehicle_id: vehicleId === "" ? null : vehicleId,
        appointment_id: appointmentId,
        quote_id: quoteId,
        odometer_km: odometerKm === "" ? null : odometerKm,
        service_date: serviceDate.trim() || todayYmd(),
        title,
        subject_notes: subjectNotes.trim() || null,
        discount_pct: globalDiscount,
        notes: notesToStore,
        items: itemsWithIds,
        user_id: user?.id ?? null,
      };
      if (isNew) {
        const newId = await createServiceOrder(payload);
        if (user) void logAuditAction(user.id, "service_order_created", "service_order", newId);
        if (payload.vehicle_id != null && payload.odometer_km != null) {
          await syncVehicleOdometer(payload.vehicle_id, payload.odometer_km);
        }
        navigate(`/ordenes/${newId}`, { replace: true });
      } else if (orderId) {
        await updateServiceOrder(orderId, payload);
        if (payload.vehicle_id != null && payload.odometer_km != null) {
          await syncVehicleOdometer(payload.vehicle_id, payload.odometer_km);
        }
        await load();
        showUserSuccess("Orden guardada.");
      }
    } catch (e) {
      showUserError(e);
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus(status: ServiceOrderStatus) {
    if (!orderId || saving) return;
    setSaving(true);
    try {
      await setServiceOrderStatus(orderId, status, user?.id ?? null);
      if (user) void logAuditAction(user.id, `service_order_${status}`, "service_order", orderId);
      try {
        await load();
      } catch (e) {
        // El cambio de estado ya se guardó; no asustar con error genérico de recarga.
        console.error("[serviceOrder] reload after status", e);
      }
    } catch (e) {
      showUserError(e);
    } finally {
      setSaving(false);
    }
  }

  async function openDeliverModal() {
    const cashId = await syncCashSessionStorage();
    if (cashId == null) {
      showUserError(
        new Error("Abrí el turno de caja para cobrar la entrega."),
        "Caja cerrada",
      );
      return;
    }
    setPaid(total > 0 ? total : "");
    setInstallments(1);
    setDeliverOpen(true);
  }

  async function handleDeliver() {
    if (!orderId || saving) return;
    setSaving(true);
    try {
      const saleId = await deliverServiceOrder(
        orderId,
        payment,
        paid === "" ? null : paid,
        user?.id ?? null,
        installments,
        normalizeSaleNote(saleNote),
        transferAccounts.resolve(transferAccountId),
      );
      if (user) void logAuditAction(user.id, "service_order_delivered", "service_order", orderId);
      setDeliverOpen(false);
      showUserSuccess(`Entregado. Venta #${saleId} registrada.`);
      try {
        await load();
      } catch (e) {
        console.error("[serviceOrder] reload after deliver", e);
      }
    } catch (e) {
      showUserError(e);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!orderId || !order) return;
    if (!(await confirmDelete(order.order_number))) return;
    try {
      await deleteServiceOrder(orderId);
      navigate("/ordenes");
    } catch (e) {
      showUserError(e);
    }
  }

  return (
    <div>
      <PageHeader
        title={
          isNew
            ? labels.newTitle
            : `${order?.order_number ?? ""} · ${order ? statusLabel[order.status] : ""}`
        }
        subtitle={isNew ? labels.editorSubtitle : title || labels.editorSubtitle}
        actions={
          <Link to="/ordenes" className="inline-flex items-center gap-2 text-sm text-brand-600 dark:text-brand-300">
            <ArrowLeft size={16} /> Volver
          </Link>
        }
      />

      <PageContent wide>
        <Card variant="form" className="space-y-4">
          <CardSectionTitle icon={FileText} title={labels.sectionTitle} description={labels.sectionDescription} />
          <div className="space-y-2 min-w-0">
            <Input
              label={labels.titleLabel}
              value={title}
              disabled={!editable}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={labels.titlePlaceholder}
            />
            {editable && usesOwnServices && serviceNames && serviceNames.length === 0 && (
              <p className="text-xs text-ink-muted">
                Todavía no hay servicios cargados. Creálos en{" "}
                <Link to="/productos?vista=servicios" className="font-semibold text-brand-600 hover:underline">
                  Servicios
                </Link>
                .
              </p>
            )}
            {editable && !usesOwnServices && (
              <QuickWriteChips
                chips={usesVehicles ? SERVICE_ORDER_TITLE_CHIPS_TALLER : SERVICE_ORDER_TITLE_CHIPS}
                value={title}
                onChange={setTitle}
              />
            )}
            {editable && usesOwnServices && serviceNames && serviceNames.length > 0 && (
              <QuickWriteChips
                chips={serviceNames.map((name) => ({ label: name, value: name }))}
                value={title}
                onChange={setTitle}
              />
            )}
          </div>
          <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
            <CustomerPicker
              label={rubro === "clinica" ? "Paciente" : "Cliente"}
              value={customerId}
              disabled={!editable}
              onChange={(id) => {
                setCustomerId(id);
                setVehicleId("");
              }}
            />
            <Input
              label="Fecha del trabajo"
              type="date"
              value={serviceDate}
              disabled={!editable}
              onChange={(e) => setServiceDate(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
            <Input
              label="Descuento global %"
              type="number"
              min={0}
              max={100}
              value={globalDiscount}
              disabled={!editable}
              onChange={(e) => setGlobalDiscount(Number(e.target.value))}
            />
          </div>
          {usesVehicles ? (
            <>
              <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
                <VehiclePicker
                  customerId={customerId}
                  vehicleId={vehicleId}
                  disabled={!editable}
                  onVehicleChange={setVehicleId}
                />
                <Input
                  label="Kilometraje"
                  type="number"
                  min={0}
                  value={odometerKm}
                  disabled={!editable}
                  onChange={(e) => setOdometerKm(e.target.value === "" ? "" : Number(e.target.value))}
                  placeholder="Ej. 45000"
                />
              </div>
              <TextArea
                label={labels.vehicleDetailsLabel}
                value={subjectNotes}
                disabled={!editable}
                onChange={(e) => setSubjectNotes(e.target.value)}
                placeholder={labels.vehicleDetailsPlaceholder}
                rows={3}
              />
            </>
          ) : (
            <Input
              label={labels.subjectLabel}
              value={subjectNotes}
              disabled={!editable}
              onChange={(e) => setSubjectNotes(e.target.value)}
              placeholder={labels.subjectPlaceholder}
            />
          )}
          <TextArea
            label="Notas internas"
            value={notes}
            disabled={!editable}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={labels.notesPlaceholder}
            rows={3}
            className="mt-2"
          />
        </Card>

        {!isNew &&
          usesVehicles &&
          linkedInspection &&
          (() => {
            const checklist = parseWorkshopChecklist(linkedInspection.checklist_json);
            const findings = extractWorkshopFindings(checklist);
            const hasChecklist = checklist && checklistHasContent(checklist);
            if (!hasChecklist && findings.length === 0) return null;
            return (
              <Card>
                <CardSectionTitle
                  icon={ClipboardCheck}
                  title="Peritaje de ingreso"
                  description={`${linkedInspection.inspection_number}${
                    linkedInspection.received_by
                      ? ` · ${linkedInspection.received_by}`
                      : ""
                  }${
                    linkedInspection.odometer_km != null
                      ? ` · ${linkedInspection.odometer_km.toLocaleString("es-AR")} km`
                      : ""
                  }`}
                />
                {linkedInspection.customer_reported ? (
                  <p className="mb-3 text-sm text-ink">
                    Motivo:{" "}
                    <span className="font-medium">{linkedInspection.customer_reported}</span>
                  </p>
                ) : null}
                {findings.length > 0 ? (
                  <div className="mb-4 min-w-0 space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                      Hallazgos sugeridos
                    </p>
                    <p className="text-xs text-ink-muted">Recomendados hasta autorizar.</p>
                    <ul className="space-y-2">
                      {findings.map((f) => {
                        const already = findingAlreadyOnOrder(f.key, workMeta.items);
                        return (
                          <li
                            key={f.key}
                            className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--color-panel-border)] px-3 py-2.5 text-sm"
                          >
                            <span className="min-w-0 flex-1 break-words text-ink">{f.label}</span>
                            {editable ? (
                              <Button
                                variant="secondary"
                                className="min-h-10 shrink-0"
                                disabled={already}
                                onClick={() => addFindingAsWork(f)}
                              >
                                <Plus size={16} aria-hidden />
                                {already ? "Ya en la OT" : "Agregar trabajo"}
                              </Button>
                            ) : already ? (
                              <Badge variant="warning">En la OT</Badge>
                            ) : null}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ) : null}
                {hasChecklist ? <WorkshopChecklistPanel value={checklist!} readOnly /> : null}
              </Card>
            );
          })()}

        {!isNew && workshopFlow && (linkedDocs.quote || linkedDocs.appointment) && (
          <Card>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Vinculaciones
            </p>
            <WorkshopLinks
              items={[
                ...(linkedDocs.appointment
                  ? [
                      {
                        label: `Turno: ${linkedDocs.appointment.title}`,
                        to: `/turnos/${linkedDocs.appointment.id}`,
                      },
                    ]
                  : []),
                ...(linkedDocs.quote
                  ? [
                      {
                        label: `Presupuesto ${linkedDocs.quote.quote_number}`,
                        to: `/presupuestos/${linkedDocs.quote.id}`,
                      },
                    ]
                  : []),
              ]}
            />
          </Card>
        )}

        {editable && (
          <Card variant="form">
            <CardSectionTitle icon={Search} title="Agregar ítems" description="Productos o mano de obra" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={labels.productSearchPlaceholder}
              className="mb-3 w-full rounded-xl border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] px-3 py-2 text-sm"
            />
            {results.length > 0 && (
              <div className="mb-3 max-h-36 overflow-y-auto rounded-xl border border-[var(--color-panel-border)]">
                {results.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => addProduct(p)}
                    className="flex w-full justify-between border-b px-3 py-2 text-left text-sm last:border-0 hover:bg-brand-50/50 dark:hover:bg-brand-900/30"
                  >
                    <span>{p.name}</span>
                    <span className="text-brand-600">{formatMoney(p.price, currency)}</span>
                  </button>
                ))}
              </div>
            )}
            <Button variant="secondary" onClick={addLabor}>
              <Plus size={16} /> {labels.laborButton}
            </Button>
          </Card>
        )}

        <Card variant="items">
          <div className="border-b border-[var(--color-panel-border)] px-5 py-4">
            <CardSectionTitle
              icon={List}
              title="Ítems"
              description={
                workshopFlow
                  ? `${items.length} trabajo${items.length === 1 ? "" : "s"} · autorización aparte del estado`
                  : `${items.length} línea${items.length === 1 ? "" : "s"}`
              }
              className="!mb-0"
            />
          </div>
          {isMobile && workshopFlow ? (
            <div className="space-y-3 p-3">
              {items.length === 0 ? (
                <EmptyState compact icon={ClipboardList} title="Sin ítems" description={labels.itemsEmpty} />
              ) : (
                items.map((it, idx) => {
                  const sid = (it.sync_id ?? "").trim();
                  const meta = sid ? workMeta.items[sid] : undefined;
                  const auth = meta?.auth ?? "authorized";
                  return (
                    <div
                      key={sid || idx}
                      className="min-w-0 rounded-xl border border-[var(--color-panel-border)] p-3"
                    >
                      {editable ? (
                        <input
                          value={it.name}
                          onChange={(e) => updateItem(idx, { name: e.target.value })}
                          className={`${tableCellInputClass} w-full`}
                        />
                      ) : (
                        <p className="font-medium text-ink">
                          {it.name}
                          {it.is_labor ? (
                            <span className="ml-2 text-[10px] text-ink-muted">(mano de obra)</span>
                          ) : null}
                        </p>
                      )}
                      {!it.is_labor && formatWarrantyMonthsLabel(it.warranty_months) ? (
                        <p className="mt-1 text-xs text-ink-muted">
                          {formatWarrantyMonthsLabel(it.warranty_months)}
                        </p>
                      ) : null}
                      <div className="mt-2 grid grid-cols-2 gap-2">
                        <label className="text-xs text-ink-muted">
                          Autorización
                          <select
                            className="mt-1 min-h-10 w-full rounded-xl border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] px-2 py-2 text-sm text-ink"
                            disabled={!editable}
                            value={auth}
                            onChange={(e) =>
                              setItemAuth(idx, e.target.value as WorkshopAuthStatus)
                            }
                            aria-label="Autorización del cliente"
                          >
                            {AUTH_SELECT_ORDER.map((a) => (
                              <option key={a} value={a}>
                                {WORKSHOP_AUTH_LABELS[a]}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="text-xs text-ink-muted">
                          Estado trabajo
                          <select
                            className="mt-1 min-h-10 w-full rounded-xl border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] px-2 py-2 text-sm text-ink"
                            disabled={!editable}
                            value={meta?.work_status ?? "pending"}
                            onChange={(e) =>
                              setItemWorkStatus(idx, e.target.value as WorkshopLineWorkStatus)
                            }
                          >
                            {(Object.keys(WORKSHOP_LINE_STATUS_LABELS) as WorkshopLineWorkStatus[]).map(
                              (st) => (
                                <option key={st} value={st}>
                                  {WORKSHOP_LINE_STATUS_LABELS[st]}
                                </option>
                              ),
                            )}
                          </select>
                        </label>
                        <label className="text-xs text-ink-muted">
                          Cant.
                          {editable ? (
                            <TableNumberInput
                              min={0}
                              value={it.qty}
                              onChange={(e) => updateItem(idx, { qty: Number(e.target.value) })}
                              className="mt-1 w-full"
                            />
                          ) : (
                            <p className="mt-1 text-sm tabular-nums text-ink">{formatQty(it.qty)}</p>
                          )}
                        </label>
                        <label className="text-xs text-ink-muted">
                          Precio
                          {editable ? (
                            <TableNumberInput
                              min={0}
                              value={it.unit_price}
                              onChange={(e) =>
                                updateItem(idx, { unit_price: Number(e.target.value) })
                              }
                              className="mt-1 w-full"
                            />
                          ) : (
                            <p className="mt-1 text-sm tabular-nums text-ink">
                              {formatMoney(it.unit_price, currency)}
                            </p>
                          )}
                        </label>
                        <div className="text-xs text-ink-muted">
                          Subtotal
                          <p className="mt-1 text-sm font-semibold tabular-nums text-ink">
                            {formatMoney(it.line_total, currency)}
                          </p>
                        </div>
                      </div>
                      {(auth === "recommended" || auth === "rejected") && it.line_total > 0 ? (
                        <p className="mt-2 text-xs text-warning">
                          No se cobra como autorizado hasta marcarlo autorizado (o precio $0).
                        </p>
                      ) : null}
                      {editable ? (
                        <div className="mt-2 flex justify-end">
                          <button
                            type="button"
                            onClick={() => {
                              const drop = (it.sync_id ?? "").trim();
                              setItems((p) => p.filter((_, i) => i !== idx));
                              if (drop) {
                                setWorkMeta((m) => {
                                  const rest = { ...m.items };
                                  delete rest[drop];
                                  return { ...m, items: rest };
                                });
                              }
                            }}
                            className="wt-icon-btn wt-icon-btn--danger"
                            aria-label="Quitar ítem"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      ) : null}
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Ítem</th>
                  <th className="text-right">Cant.</th>
                  <th className="text-right">Precio</th>
                  <th className="text-right">Subtotal</th>
                  {editable && <th className="col-actions" />}
                </tr>
              </thead>
              <tbody>
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={editable ? 5 : 4} className="cell-empty">
                      <EmptyState
                        compact
                        icon={ClipboardList}
                        title="Sin ítems"
                        description={labels.itemsEmpty}
                      />
                    </td>
                  </tr>
                ) : (
                  items.map((it, idx) => {
                    const sid = (it.sync_id ?? "").trim();
                    const meta = sid ? workMeta.items[sid] : undefined;
                    const auth = meta?.auth ?? (workshopFlow ? "authorized" : undefined);
                    return (
                      <tr key={sid || idx} className="table-row">
                        <td className="min-w-0">
                          {editable ? (
                            <input
                              value={it.name}
                              onChange={(e) => updateItem(idx, { name: e.target.value })}
                              className={tableCellInputClass}
                            />
                          ) : (
                            <>
                              {it.name}
                              {it.is_labor && (
                                <span className="ml-2 text-[10px] text-ink-muted">
                                  (mano de obra)
                                </span>
                              )}
                            </>
                          )}
                          {!it.is_labor && formatWarrantyMonthsLabel(it.warranty_months) ? (
                            <p className="mt-1 text-xs text-ink-muted">
                              {formatWarrantyMonthsLabel(it.warranty_months)}
                            </p>
                          ) : null}
                          {workshopFlow ? (
                            <div className="mt-2 flex min-w-0 flex-wrap items-center gap-2">
                              {editable ? (
                                <>
                                  <label className="sr-only" htmlFor={`ot-auth-${sid || idx}`}>
                                    Autorización
                                  </label>
                                  <select
                                    id={`ot-auth-${sid || idx}`}
                                    className="max-w-[11rem] rounded-lg border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] px-2 py-1 text-xs text-ink"
                                    value={auth ?? "authorized"}
                                    onChange={(e) =>
                                      setItemAuth(idx, e.target.value as WorkshopAuthStatus)
                                    }
                                  >
                                    {AUTH_SELECT_ORDER.map((a) => (
                                      <option key={a} value={a}>
                                        {WORKSHOP_AUTH_LABELS[a]}
                                      </option>
                                    ))}
                                  </select>
                                  <label className="sr-only" htmlFor={`ot-ws-${sid || idx}`}>
                                    Estado del trabajo
                                  </label>
                                  <select
                                    id={`ot-ws-${sid || idx}`}
                                    className="max-w-[12rem] rounded-lg border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] px-2 py-1 text-xs text-ink"
                                    value={meta?.work_status ?? "pending"}
                                    onChange={(e) =>
                                      setItemWorkStatus(
                                        idx,
                                        e.target.value as WorkshopLineWorkStatus,
                                      )
                                    }
                                  >
                                    {(
                                      Object.keys(
                                        WORKSHOP_LINE_STATUS_LABELS,
                                      ) as WorkshopLineWorkStatus[]
                                    ).map((st) => (
                                      <option key={st} value={st}>
                                        {WORKSHOP_LINE_STATUS_LABELS[st]}
                                      </option>
                                    ))}
                                  </select>
                                </>
                              ) : (
                                <span className="text-[11px] text-ink-muted">
                                  {WORKSHOP_AUTH_LABELS[auth ?? "authorized"]}
                                  {" · "}
                                  {
                                    WORKSHOP_LINE_STATUS_LABELS[
                                      meta?.work_status ?? "pending"
                                    ]
                                  }
                                </span>
                              )}
                            </div>
                          ) : null}
                        </td>
                        <td className="text-right">
                          {editable ? (
                            <TableNumberInput
                              min={0}
                              value={it.qty}
                              onChange={(e) =>
                                updateItem(idx, { qty: Number(e.target.value) })
                              }
                              className="ml-auto w-24"
                            />
                          ) : (
                            formatQty(it.qty)
                          )}
                        </td>
                        <td className="text-right">
                          {editable ? (
                            <TableNumberInput
                              min={0}
                              value={it.unit_price}
                              onChange={(e) =>
                                updateItem(idx, { unit_price: Number(e.target.value) })
                              }
                              className="ml-auto w-28"
                            />
                          ) : (
                            formatMoney(it.unit_price, currency)
                          )}
                        </td>
                        <td className="text-right font-semibold tabular-nums">
                          {formatMoney(it.line_total, currency)}
                        </td>
                        {editable && (
                          <td className="col-actions">
                            <button
                              type="button"
                              onClick={() => {
                                const drop = (it.sync_id ?? "").trim();
                                setItems((p) => p.filter((_, i) => i !== idx));
                                if (drop) {
                                  setWorkMeta((m) => {
                                    const rest = { ...m.items };
                                    delete rest[drop];
                                    return { ...m, items: rest };
                                  });
                                }
                              }}
                              className="wt-icon-btn wt-icon-btn--danger"
                              aria-label="Quitar ítem"
                            >
                              <Trash2 size={15} />
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}
        </Card>

        <SummaryTotalCard total={formatMoney(total, currency)} />

        <FormActions sticky>
          {!isNew && order && (
            <Button
              variant="secondary"
              onClick={() => {
                if (!orderId) return;
                void (async () => {
                  const lines = await getServiceOrderItems(orderId);
                  let portalAccess = null;
                  if (portalStatus?.enabled && order.vehicle_id && order.vehicle_plate) {
                    const code =
                      vehicleShareCode ??
                      (await ensureVehicleShareCode(order.vehicle_id).catch(() => null));
                    if (code) {
                      portalAccess = {
                        url: workshopVehiclePortalUrl(
                          portalStatus.slug,
                          order.vehicle_plate,
                          code,
                        ),
                        plate: order.vehicle_plate,
                        shareCode: code,
                      };
                      // Sube el peritaje (aceites, amortiguadores, etc.) antes de que el cliente escanee.
                      await pushWorkshopPortalSnapshot().catch(() => null);
                    }
                  }
                  await printServiceOrderDocument(
                    businessName,
                    currency,
                    order,
                    lines,
                    linkedInspection,
                    portalAccess,
                  );
                })();
              }}
            >
              <Printer size={16} /> Imprimir / PDF
            </Button>
          )}
          {!isNew &&
            order &&
            portalStatus?.enabled &&
            order.vehicle_id != null &&
            order.vehicle_plate &&
            vehicleShareCode && (() => {
              const normalizedPhone = customerPhone
                ? normalizePhoneForWhatsApp(customerPhone)
                : null;
              const plateClean = order.vehicle_plate.trim().toUpperCase();
              const portalUrl = workshopVehiclePortalUrl(
                portalStatus.slug,
                plateClean,
                vehicleShareCode,
              );
              const handleWhatsApp = () => {
                if (!normalizedPhone) return;
                const msg =
                  `Hola, te compartimos el acceso para consultar el historial técnico y las revisiones de tu vehículo (${plateClean}) en ${businessName || "el taller"}:\n` +
                  `${portalUrl}\n\n` +
                  `Si ingresás de forma manual, usá la patente ${plateClean} y el código ${vehicleShareCode}.`;
                const waUrl = `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(msg)}`;
                void openExternalUrl(waUrl);
              };
              return (
                <Button
                  type="button"
                  variant="secondary"
                  disabled={!normalizedPhone}
                  title={
                    normalizedPhone
                      ? "Enviar enlace al historial del vehículo por WhatsApp"
                      : "Cargá el teléfono del cliente para enviar por WhatsApp"
                  }
                  onClick={handleWhatsApp}
                >
                  <MessageCircle size={16} />
                  {normalizedPhone ? "Enviar por WhatsApp" : "Enviar por WhatsApp (sin teléfono)"}
                </Button>
              );
            })()}
          {order?.status === "pending" && (
            <Button
              variant="secondary"
              disabled={saving}
              onClick={() => changeStatus("in_progress")}
            >
              <Wrench size={16} /> {labels.startWorkButton}
            </Button>
          )}
          {order?.status === "in_progress" && (
            <>
              <Button
                variant="secondary"
                disabled={saving}
                onClick={() => changeStatus("waiting_parts")}
              >
                {labels.waitingPartsButton}
              </Button>
              <Button
                variant="secondary"
                disabled={saving}
                loading={saving}
                onClick={() => changeStatus("ready")}
              >
                {labels.markReadyButton}
              </Button>
            </>
          )}
          {order?.status === "waiting_parts" && (
            <Button
              variant="secondary"
              disabled={saving}
              onClick={() => changeStatus("in_progress")}
            >
              {labels.resumeWorkButton}
            </Button>
          )}
          {order?.status === "ready" && (
            <Button disabled={saving} onClick={() => openDeliverModal()}>
              <ShoppingCart size={16} /> Entregar y cobrar
            </Button>
          )}
          {order && !["delivered", "cancelled"].includes(order.status) && (
            <Button
              variant="danger"
              disabled={saving}
              onClick={() => changeStatus("cancelled")}
            >
              Cancelar orden
            </Button>
          )}
          {order?.status === "pending" && (
            <Button variant="danger" onClick={() => handleDelete()}>
              Eliminar
            </Button>
          )}
          {order?.sale_id && (
            <Link to="/ventas" className="rounded-xl border border-[var(--color-panel-border)] px-4 py-2 text-sm font-semibold text-ink hover:border-brand-300">
              Venta #{order.sale_id}
            </Link>
          )}
          <Link
            to="/ordenes"
            className="inline-flex items-center justify-center rounded-xl border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-brand-300"
          >
            Cancelar
          </Link>
          {editable && (
            <Button
              onClick={() => handleSave()}
              disabled={saving || !title.trim() || items.length === 0}
              loading={saving}
            >
              <Save size={16} /> Guardar
            </Button>
          )}
        </FormActions>
      </PageContent>

      <Modal open={deliverOpen} title="Entregar y cobrar" onClose={() => setDeliverOpen(false)}>
        <ChargePaymentFields
          subtotal={subtotal}
          discountPct={globalDiscount}
          total={total}
          currency={currency}
          methods={chargeMethods}
          surcharges={chargeSurcharges}
          payment={payment}
          onPaymentChange={setPayment}
          installments={installments}
          onInstallmentsChange={setInstallments}
          paid={paid}
          onPaidChange={setPaid}
          note={saleNote}
          onNoteChange={setSaleNote}
          transferAccounts={transferAccounts}
          transferAccountId={transferAccountId}
          onTransferAccountChange={setTransferAccountId}
        />
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setDeliverOpen(false)}>Cancelar</Button>
          <Button onClick={() => handleDeliver()} disabled={saving}>Confirmar</Button>
        </div>
      </Modal>
    </div>
  );
}
