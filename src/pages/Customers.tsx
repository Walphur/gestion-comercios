import { useCallback, useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Wallet, Car, Users, History, RefreshCw, ClipboardList, FileText } from "lucide-react";
import {
  PageHeader,
  Button,
  Input,
  Modal,
  Select,
  PageContent,
  DataTableShell,
  IconButton,
  FormGrid,
  FormActions,
  EmptyState,
  SearchInput,
  FilterBar,
  Badge,
} from "../components/ui";
import { showUserError } from "../lib/notice";
import { useAppConfig } from "../context/AppConfig";
import { useAuth } from "../context/AuthContext";
import {
  listCustomers,
  listCustomerOrganizations,
  createCustomer,
  updateCustomer,
  deactivateCustomer,
  registerCustomerPayment,
  listCustomerPayments,
  getCustomer,
  DuplicatePaymentError,
  OverpaymentError,
} from "../db/customers";
import { useSubmitLock } from "../hooks/useSubmitLock";
import { createVehicle, listVehicles } from "../db/vehicles";
import type { Customer, CustomerInput, CustomerPayment, Vehicle } from "../types";
import { formatVehicleLabel } from "../lib/vehicleFormat";
import VehicleFormModal from "../components/VehicleFormModal";
import { formatDateShort, formatMoney, formatTime } from "../lib/format";
import {
  DEFAULT_OVERDUE_MODE,
  OVERDUE_MODE_SETTING_KEY,
  getOverdueDays,
  isOverdueAccount,
  overdueAccountHint,
  parseOverdueMode,
  type OverdueMode,
} from "../lib/overdueAccount";
import { getSetting } from "../db/settings";
import { formatPaymentMethod } from "../lib/paymentLabels";
import { logAuditAction } from "../lib/tauri";
import { confirmAction } from "../lib/confirm";
import { rubroUsesVehicles } from "../config/workshop";
import { getCustomerLabels } from "../config/customerLabels";
import { getCreditLabels } from "../config/creditLabels";
import { IVA_CONDITION, IVA_CONDITION_OPTIONS } from "../lib/fiscalCbte";
import CustomerVehiclesModal from "../components/CustomerVehiclesModal";
import CustomerHistoryModal from "../components/CustomerHistoryModal";
import DentalChartModal from "../components/DentalChartModal";
import CustomerOrganizationInput from "../components/CustomerOrganizationInput";
import FiadoDetailModal from "../components/FiadoDetailModal";
import TransferAccountSelect, { useTransferAccounts } from "../components/TransferAccountSelect";
import { isTransferMethod, SANLUISENA_METHOD } from "../lib/paymentOptions";
import GymMemberQr from "../components/GymMemberQr";
import {
  isArgentinaStoredPhone,
  phoneToLocalDisplay,
} from "../lib/phoneFormat";

const EMPTY: CustomerInput = {
  name: "",
  phone: "",
  document: "",
  email: "",
  address: "",
  birth_date: "",
  insurance: "",
  gender: "",
  affiliate_number: "",
  organization: "",
  iva_condition: null,
  credit_limit: 0,
  notes: "",
  initial_debt: 0,
};

function ageLabel(birth: string | null | undefined): string {
  if (!birth) return "";
  const born = new Date(`${birth}T12:00:00`);
  if (Number.isNaN(born.getTime())) return "";
  const now = new Date();
  let age = now.getFullYear() - born.getFullYear();
  const month = now.getMonth() - born.getMonth();
  if (month < 0 || (month === 0 && now.getDate() < born.getDate())) age -= 1;
  if (age < 0 || age > 120) return "";
  return `${age} años`;
}

const EMPTY_VEHICLE = { plate: "", brand: "", model: "", kind: "" };

export default function Customers() {
  const { currency, rubro, sanluisenaEnabled } = useAppConfig();
  const labels = getCustomerLabels(rubro);
  const creditLabels = getCreditLabels(rubro);
  const showVehicles = rubroUsesVehicles(rubro);
  const clinic = rubro === "clinica";
  const { user, can } = useAuth();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [form, setForm] = useState<CustomerInput>(EMPTY);
  const [newVehicle, setNewVehicle] = useState(EMPTY_VEHICLE);
  const [editVehicles, setEditVehicles] = useState<Vehicle[]>([]);
  const [vehicleForm, setVehicleForm] = useState<{ vehicle: Vehicle | null } | null>(null);
  const [payTarget, setPayTarget] = useState<Customer | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState("efectivo");
  const transferAccounts = useTransferAccounts();
  const [transferAccountId, setTransferAccountId] = useState<number | null>(null);
  const [payNote, setPayNote] = useState("");
  const [payments, setPayments] = useState<CustomerPayment[]>([]);
  const [vehiclesTarget, setVehiclesTarget] = useState<Customer | null>(null);
  const [historyTarget, setHistoryTarget] = useState<Customer | null>(null);
  const [chartTarget, setChartTarget] = useState<Customer | null>(null);
  const [phoneManual, setPhoneManual] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [orgFilter, setOrgFilter] = useState("");
  const [organizations, setOrganizations] = useState<string[]>([]);
  const [fiadoReportOpen, setFiadoReportOpen] = useState(false);
  const [overdueMode, setOverdueMode] = useState<OverdueMode>(DEFAULT_OVERDUE_MODE);
  const payLock = useSubmitLock();
  const savePayment = () => payLock.run(submitPayment);

  const reload = useCallback(async () => {
    const [list, orgs] = await Promise.all([
      listCustomers(search, orgFilter),
      listCustomerOrganizations().catch(() => [] as string[]),
    ]);
    setCustomers(list);
    setOrganizations(orgs);
  }, [search, orgFilter]);

  useEffect(() => {
    void getSetting(OVERDUE_MODE_SETTING_KEY)
      .then((v) => setOverdueMode(parseOverdueMode(v)))
      .catch(() => setOverdueMode(DEFAULT_OVERDUE_MODE));
  }, []);

  useEffect(() => {
    const t = setTimeout(reload, 200);
    const poll = setInterval(() => void reload(), 60_000);
    return () => {
      clearTimeout(t);
      clearInterval(poll);
    };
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

  function openNew() {
    setEditing(null);
    setForm(EMPTY);
    setNewVehicle(EMPTY_VEHICLE);
    setPhoneManual(false);
    setFormOpen(true);
  }

  function openEdit(c: Customer) {
    const manual = !isArgentinaStoredPhone(c.phone);
    setEditing(c);
    setPhoneManual(manual);
    setForm({
      name: c.name,
      phone: manual ? (c.phone ?? "") : phoneToLocalDisplay(c.phone),
      document: c.document ?? "",
      email: c.email ?? "",
      address: c.address ?? "",
      birth_date: c.birth_date ?? "",
      insurance: c.insurance ?? "",
      gender: c.gender ?? "",
      affiliate_number: c.affiliate_number ?? "",
      organization: c.organization ?? "",
      iva_condition: c.iva_condition ?? null,
      credit_limit: c.credit_limit,
      notes: c.notes ?? "",
    });
    setNewVehicle(EMPTY_VEHICLE);
    setEditVehicles([]);
    setFormOpen(true);
    if (showVehicles) void reloadEditVehicles(c.id);
  }

  async function reloadEditVehicles(customerId: number) {
    try {
      setEditVehicles(await listVehicles(customerId));
    } catch (e) {
      showUserError(e);
    }
  }

  async function saveCustomer() {
    if (!form.name.trim()) {
      showUserError("El nombre es obligatorio.", "Falta un dato");
      return;
    }
    try {
      if (editing) {
        await updateCustomer(editing.id, form);
      } else {
        const customerId = await createCustomer(form);
        if (showVehicles && newVehicle.plate.trim()) {
          await createVehicle({
            customer_id: customerId,
            plate: newVehicle.plate,
            kind: newVehicle.kind || null,
            brand: newVehicle.brand || null,
            model: newVehicle.model || null,
          });
        }
      }
      setFormOpen(false);
      reload();
    } catch (e) {
      showUserError(e);
    }
  }

  async function handleDelete(c: Customer) {
    if (
      !(await confirmAction({
        title: "Desactivar cliente",
        message: `¿Desactivar a «${c.name}»?`,
        detail: "No se borra el historial; deja de aparecer en ventas nuevas.",
        variant: "danger",
        confirmLabel: "Sí, desactivar",
      }))
    ) {
      return;
    }
    await deactivateCustomer(c.id);
    reload();
  }

  async function openPayments(c: Customer) {
    setPayTarget(c);
    setPayAmount("");
    setTransferAccountId(null);
    setPayNote("");
    setPayments(await listCustomerPayments(c.id));
  }

  async function refreshPayTarget(id: number) {
    const [fresh, list] = await Promise.all([
      getCustomer(id).catch(() => null),
      listCustomerPayments(id).catch(() => null),
    ]);
    if (fresh) setPayTarget((cur) => (cur?.id === id ? fresh : cur));
    if (list) setPayments(list);
  }

  /** Devuelve false si no registró nada (validación, cancelación o error). */
  async function submitPayment(): Promise<boolean> {
    const target = payTarget;
    if (!target) return false;
    const amount = Number(payAmount);
    if (Number.isNaN(amount) || amount <= 0) {
      showUserError("Ingresá un monto mayor a cero.", "Monto inválido");
      return false;
    }
    const fresh = await getCustomer(target.id).catch(() => null);
    const owed = Math.round((Number((fresh ?? target).balance) || 0) * 100) / 100;
    if (fresh) setPayTarget(fresh);
    if (owed <= 0) {
      showUserError(`${target.name.trim()} no debe nada. No hace falta registrar un cobro.`, "Sin deuda");
      return false;
    }
    let allowOverpay = false;
    if (amount > owed + 0.005) {
      const ok = await confirmAction({
        title: "Cobrar más de lo que debe",
        message: `${target.name.trim()} debe ${formatMoney(owed, currency)} y vas a cobrar ${formatMoney(amount, currency)}.`,
        detail: `Le queda un saldo a favor de ${formatMoney(amount - owed, currency)}. ¿Registrar el cobro igual?`,
        variant: "default",
        confirmLabel: "Sí, cobrar igual",
      });
      if (!ok) return false;
      allowOverpay = true;
    }
    const userId = user?.id ?? null;
    try {
      try {
        await registerCustomerPayment(target.id, amount, payMethod, userId, payNote, { allowOverpay, treasuryAccountId: transferAccounts.resolve(transferAccountId) });
      } catch (e) {
        if (!(e instanceof DuplicatePaymentError)) throw e;
        const again = await confirmAction({
          title: "¿Es otro cobro?",
          message: `Ese cobro ya se registró hace un momento: ${formatMoney(amount, currency)} de ${target.name.trim()}.`,
          detail: "Si de verdad te pagó dos veces lo mismo, confirmá. Si no, cancelá y revisá el historial.",
          variant: "default",
          confirmLabel: "Sí, es otro cobro",
          cancelLabel: "No, cancelar",
        });
        if (!again) {
          await refreshPayTarget(target.id);
          return false;
        }
        await registerCustomerPayment(target.id, amount, payMethod, userId, payNote, {
          allowOverpay,
          allowRepeat: true,
          treasuryAccountId: transferAccounts.resolve(transferAccountId),
        });
      }
    } catch (e) {
      showUserError(e, e instanceof OverpaymentError ? "Revisá el monto" : undefined);
      await refreshPayTarget(target.id);
      return false;
    }
    if (user) {
      void logAuditAction(
        user.id,
        "customer_payment",
        "customer",
        target.id,
        `total=${amount},medio=${formatPaymentMethod(payMethod, rubro)}`,
      );
    }
    setPayTarget(null);
    void reload();
    return true;
  }

  const canEdit = can("manage_products");
  const canFiadoReport = !clinic && can("view_reports");
  const overdueCount = clinic
    ? 0
    : customers.reduce(
        (acc, c) =>
          acc +
          (isOverdueAccount({
            balance: c.balance,
            lastZeroAt: c.last_zero_at,
            lastPaymentAt: c.last_payment_at,
            mode: overdueMode,
          })
            ? 1
            : 0),
        0,
      );

  return (
    <div>
      <PageHeader
        title={labels.listTitle}
        subtitle={labels.listSubtitle}
        actions={
          canEdit || canFiadoReport ? (
            <div className="flex min-w-0 flex-wrap justify-end gap-2">
              {canFiadoReport && (
                <Button variant="secondary" onClick={() => setFiadoReportOpen(true)}>
                  <FileText size={16} /> {creditLabels.detailButton}
                </Button>
              )}
              {canEdit && (
                <Button onClick={openNew}>
                  <Plus size={16} /> {labels.newTitle}
                </Button>
              )}
            </div>
          ) : undefined
        }
      />

      <PageContent>
        <div className="mb-4 flex min-w-0 flex-wrap items-center gap-2">
          <SearchInput
            className="max-w-md flex-1"
            placeholder={labels.searchPlaceholder}
            value={search}
            onChange={setSearch}
          />
          <IconButton
            label="Actualizar listado"
            onClick={() => handleRefreshList()}
            disabled={refreshing}
            className="shrink-0"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : undefined} />
          </IconButton>
          {overdueCount > 0 && (
            <Badge variant="danger" className="shrink-0 whitespace-nowrap">
              {overdueCount} {overdueCount === 1 ? "vencida" : "vencidas"}
            </Badge>
          )}
          {!clinic && organizations.length > 0 && (
            <FilterBar className="w-full min-w-0 sm:w-auto sm:flex-none" collapseLabel="Organismo" defaultOpen>
              <div className="w-full min-w-0 sm:w-56">
                <Select
                  aria-label="Filtrar por organismo"
                  value={orgFilter}
                  onChange={(e) => setOrgFilter(e.target.value)}
                >
                  <option value="">Todos los organismos</option>
                  {organizations.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </Select>
              </div>
            </FilterBar>
          )}
        </div>

        {clinic ? (
          <ClinicPatientList
            customers={customers}
            canEdit={canEdit}
            emptyMessage={labels.emptyMessage}
            newTitle={labels.newTitle}
            onNew={openNew}
            onHistory={setHistoryTarget}
            onChart={setChartTarget}
            onEdit={openEdit}
            onDelete={(c) => void handleDelete(c)}
          />
        ) : (
        <DataTableShell>
          <table className="data-table">
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Contacto</th>
                <th className="text-right">Deuda</th>
                <th className="text-right">Límite crédito</th>
                <th className="col-actions">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {customers.length === 0 && (
                <tr>
                  <td colSpan={5} className="cell-empty">
                    <EmptyState
                      compact
                      icon={Users}
                      title="Sin clientes todavía"
                      description={labels.emptyMessage}
                      action={canEdit ? (
                          <Button size="sm" onClick={openNew}>
                            <Plus size={16} /> {labels.newTitle}
                          </Button>
                        ) : undefined}
                    />
                  </td>
                </tr>
              )}
              {customers.map((c) => {
                const overdueInput = {
                  balance: c.balance,
                  lastZeroAt: c.last_zero_at,
                  lastPaymentAt: c.last_payment_at,
                  mode: overdueMode,
                };
                const overdue = isOverdueAccount(overdueInput);
                const overdueDays = overdue ? getOverdueDays(overdueInput) : null;
                const debtTone = overdue
                  ? "text-danger"
                  : c.balance > 0
                    ? overdueMode === "since_payment"
                      ? "text-semantic-success"
                      : "text-amber-700 dark:text-amber-400"
                    : "text-ink";
                return (
                <tr key={c.id}>
                  <td className="w-[38%] max-w-0 font-medium text-ink">
                    <button
                      type="button"
                      onClick={() => setHistoryTarget(c)}
                      className="block max-w-full truncate text-left font-medium text-ink hover:text-brand-600 hover:underline"
                      title="Ver historial"
                    >
                      {c.name}
                    </button>
                    {customerIdLine(c) && (
                      <p
                        className="truncate text-xs font-normal text-ink-muted"
                        title={customerIdLine(c)}
                        data-testid="customer-id-line"
                      >
                        {customerIdLine(c)}
                      </p>
                    )}
                  </td>
                  <td className="w-[18%] max-w-0 cell-muted">
                    <span className="block truncate" title={[c.phone, c.insurance].filter(Boolean).join(" · ")}>
                      {[c.phone, c.insurance].filter(Boolean).join(" · ") || "—"}
                    </span>
                  </td>
                  <td
                    className={`text-right tabular-nums font-semibold ${debtTone}`}
                    title={
                      overdue && overdueDays !== null
                        ? overdueAccountHint(overdueDays, overdueMode)
                        : undefined
                    }
                  >
                    <div>{formatMoney(c.balance, currency)}</div>
                    {overdue && overdueDays !== null && (
                      <div className="mt-1 flex justify-end">
                        <Badge variant="danger" className="whitespace-nowrap">
                          {overdueDays} días
                        </Badge>
                      </div>
                    )}
                  </td>
                  <td className="text-right tabular-nums cell-muted">
                    {c.credit_limit > 0 ? formatMoney(c.credit_limit, currency) : "Sin límite"}
                  </td>
                  <td>
                    <div className="flex justify-end gap-0.5">
                      <Button size="sm" variant="ghost" onClick={() => setHistoryTarget(c)}>
                        <History size={14} /> Historial
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => openPayments(c)}>
                        <Wallet size={14} /> Cobrar
                      </Button>
                      {showVehicles && (
                        <Button size="sm" variant="ghost" onClick={() => setVehiclesTarget(c)}>
                          <Car size={14} /> Vehículos
                        </Button>
                      )}
                      {canEdit && (
                        <>
                          <IconButton label="Editar" onClick={() => openEdit(c)}>
                            <Pencil size={16} />
                          </IconButton>
                          <IconButton label="Eliminar" variant="danger" onClick={() => handleDelete(c)}>
                            <Trash2 size={16} />
                          </IconButton>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </DataTableShell>
        )}
      </PageContent>

      <Modal
        open={formOpen}
        title={editing ? labels.editTitle : labels.newTitle}
        onClose={() => setFormOpen(false)}
      >
        <div className="space-y-3">
          <Input
            label={labels.nameLabel}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder={labels.namePlaceholder}
          />
          {phoneManual ? (
            <div className="space-y-1">
              <Input
                label={`${labels.phoneLabel} (completo)`}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="Ej. +1 555 123 4567"
              />
              <button
                type="button"
                className="text-xs text-brand-600 hover:underline"
                onClick={() => {
                  setPhoneManual(false);
                  setForm({ ...form, phone: phoneToLocalDisplay(form.phone) });
                }}
              >
                Volver a formato Argentina (+549 automático)
              </button>
            </div>
          ) : (
            <div className="space-y-1">
              <label className="block text-sm font-medium text-ink">{labels.phoneLabel}</label>
              <div className="flex gap-2">
                <span className="flex shrink-0 items-center rounded-lg border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] px-3 text-sm font-medium text-ink-muted">
                  +549
                </span>
                <Input
                  className="flex-1"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder={labels.phonePlaceholder}
                />
              </div>
              <p className="text-xs text-ink-muted">
                El prefijo +549 se agrega al guardar. Para otro país, usá formato manual.
              </p>
              <button
                type="button"
                className="text-xs text-brand-600 hover:underline"
                onClick={() => setPhoneManual(true)}
              >
                Otro país o número completo
              </button>
            </div>
          )}
          <Input
            label={labels.documentLabel}
            value={form.document}
            onChange={(e) => {
              const document = e.target.value;
              const digits = document.replace(/\D/g, "");
              let iva = form.iva_condition;
              if (digits.length === 11 && (iva == null || iva === IVA_CONDITION.CF)) {
                iva = IVA_CONDITION.RI;
              }
              setForm({ ...form, document, iva_condition: iva });
            }}
            placeholder={labels.documentPlaceholder}
            hint="DNI o CUIT. Con CUIT (11 dígitos) se sugiere Responsable Inscripto para Factura A."
          />
          <Select
            label="Condición IVA (facturas)"
            value={form.iva_condition == null ? "" : String(form.iva_condition)}
            onChange={(e) =>
              setForm({
                ...form,
                iva_condition: e.target.value === "" ? null : Number(e.target.value),
              })
            }
          >
            <option value="">Consumidor final (sin dato)</option>
            {IVA_CONDITION_OPTIONS.filter((o) => o.value !== IVA_CONDITION.CF).map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
          <Input
            label={labels.emailLabel}
            value={form.email ?? ""}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="Ej. cliente@mail.com"
          />
          {labels.addressLabel && (
            <Input
              label={labels.addressLabel}
              value={form.address ?? ""}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="Calle, número, localidad"
            />
          )}
          {labels.organizationLabel && (
            <CustomerOrganizationInput
              label={labels.organizationLabel}
              value={form.organization ?? ""}
              onChange={(organization) => setForm({ ...form, organization })}
            />
          )}
          {labels.birthLabel && (
            <Input
              label={labels.birthLabel}
              type="date"
              value={form.birth_date ?? ""}
              onChange={(e) => setForm({ ...form, birth_date: e.target.value })}
              hint={ageLabel(form.birth_date) || undefined}
            />
          )}
          {labels.insuranceLabel && (
            <Input
              label={labels.insuranceLabel}
              value={form.insurance ?? ""}
              onChange={(e) => setForm({ ...form, insurance: e.target.value })}
              placeholder="Ej. OSDE, PAMI, Swiss Medical"
            />
          )}
          {labels.affiliateLabel && (
            <Input
              label={labels.affiliateLabel}
              value={form.affiliate_number ?? ""}
              onChange={(e) => setForm({ ...form, affiliate_number: e.target.value })}
              placeholder="Opcional"
            />
          )}
          {labels.genderLabel && (
            <Select
              label={labels.genderLabel}
              value={form.gender ?? ""}
              onChange={(e) => setForm({ ...form, gender: e.target.value })}
            >
              <option value="">Prefiero no responder</option>
              <option value="femenino">Femenino</option>
              <option value="masculino">Masculino</option>
              <option value="otro">Otro</option>
            </Select>
          )}
          {!clinic && (
          <Input
            label={labels.creditLimitLabel}
            type="number"
            value={form.credit_limit}
            onChange={(e) => setForm({ ...form, credit_limit: Number(e.target.value) })}
          />
          )}
          {!clinic && !editing ? (
            <Input
              label={labels.initialDebtLabel}
              type="number"
              min={0}
              step="0.01"
              value={form.initial_debt ?? 0}
              onChange={(e) =>
                setForm({ ...form, initial_debt: Math.max(0, Number(e.target.value) || 0) })
              }
              hint={labels.initialDebtHint}
            />
          ) : null}
          <Input
            label={labels.notesLabel}
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            placeholder={labels.notesPlaceholder}
          />

          {rubro === "gimnasio" && editing ? (
            <div className="space-y-2 sm:col-span-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                Carnet QR · Mostrá en recepción
              </p>
              <p className="text-sm text-ink-muted">
                Impresión o pantalla del celular: recepción lo escanea en Inicio para el check-in.
                No es una app del socio.
              </p>
              <GymMemberQr
                customerId={editing.id}
                customerName={form.name.trim() || editing.name}
                document={form.document || editing.document}
              />
            </div>
          ) : null}

          {showVehicles && !editing && labels.vehicleSectionTitle && (
            <div className="rounded-xl border border-[var(--color-panel-border)] p-3 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                {labels.vehicleSectionTitle}
              </p>
              <Input
                label={labels.vehiclePlateLabel}
                value={newVehicle.plate}
                onChange={(e) =>
                  setNewVehicle({ ...newVehicle, plate: e.target.value.toUpperCase() })
                }
                placeholder={labels.vehiclePlatePlaceholder}
              />
              <Select
                label="Tipo"
                value={newVehicle.kind}
                onChange={(e) => setNewVehicle({ ...newVehicle, kind: e.target.value })}
              >
                <option value="">Sin especificar</option>
                <option value="auto">Auto</option>
                <option value="camioneta">Camioneta / chata</option>
                <option value="suv">SUV</option>
                <option value="utilitario">Utilitario</option>
                <option value="moto">Moto</option>
                <option value="otro">Otro</option>
              </Select>
              <FormGrid cols={2}>
                <Input
                  label="Marca"
                  value={newVehicle.brand}
                  onChange={(e) => setNewVehicle({ ...newVehicle, brand: e.target.value })}
                  placeholder={labels.vehicleBrandPlaceholder}
                />
                <Input
                  label="Modelo"
                  value={newVehicle.model}
                  onChange={(e) => setNewVehicle({ ...newVehicle, model: e.target.value })}
                  placeholder={labels.vehicleModelPlaceholder}
                />
              </FormGrid>
            </div>
          )}

          {showVehicles && editing && (
            <div className="rounded-xl border border-[var(--color-panel-border)] p-3 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                {labels.vehicleSectionTitle || "Vehículos"}
              </p>
              {editVehicles.length === 0 ? (
                <p className="text-xs text-ink-muted">Todavía no tiene vehículos cargados.</p>
              ) : (
                editVehicles.map((v) => (
                  <div
                    key={v.id}
                    className="flex min-w-0 items-center gap-2 rounded-lg border border-[var(--color-panel-border)] px-3 py-2"
                  >
                    <Car size={14} className="shrink-0 text-brand-600" />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">
                      {formatVehicleLabel(v)}
                    </span>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setVehicleForm({ vehicle: v })}
                    >
                      <Pencil size={14} /> Editar
                    </Button>
                  </div>
                ))
              )}
              <Button size="sm" variant="secondary" onClick={() => setVehicleForm({ vehicle: null })}>
                <Plus size={14} /> Agregar vehículo
              </Button>
            </div>
          )}
        </div>
        <FormActions>
          <Button variant="secondary" onClick={() => setFormOpen(false)}>
            Cancelar
          </Button>
          <Button onClick={() => saveCustomer()}>Guardar</Button>
        </FormActions>
      </Modal>

      <Modal
        open={payTarget !== null}
        title={payTarget ? `Cobrar a ${payTarget.name}` : ""}
        onClose={() => setPayTarget(null)}
      >
        {payTarget && (
          <>
            <p className="mb-3 text-sm text-ink-muted">
              Deuda actual:{" "}
              <strong className={payTarget.balance > 0.005 ? "text-amber-700" : "text-ink"}>
                {formatMoney(payTarget.balance, currency)}
              </strong>
            </p>
            {payTarget.balance <= 0.005 ? (
              <p
                className="mb-3 rounded-lg border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] px-3 py-2 text-sm text-ink"
                role="status"
              >
                {payTarget.balance < -0.005
                  ? `Tiene ${formatMoney(-payTarget.balance, currency)} a favor. No hay deuda para cobrar.`
                  : "No debe nada. No hay deuda para cobrar."}
              </p>
            ) : null}
            <FormGrid cols={2}>
              <Input
                label="Monto a cobrar"
                type="number"
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== "Enter") return;
                  e.preventDefault();
                  if (payTarget.balance > 0.005) void savePayment();
                }}
              />
              <Select
                label="Medio"
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value)}
              >
                <option value="efectivo">Efectivo</option>
                <option value="transferencia">Transferencia</option>
                <option value="débito">Débito</option>
                {sanluisenaEnabled ? <option value={SANLUISENA_METHOD}>Sanluiseña</option> : null}
              </Select>
            </FormGrid>
            {isTransferMethod(payMethod) ? (
              <TransferAccountSelect
                className="mt-3"
                options={transferAccounts}
                value={transferAccountId}
                onChange={setTransferAccountId}
              />
            ) : null}
            <div className="mt-3">
              <Input
                label="Nota (opcional)"
                value={payNote}
                maxLength={120}
                placeholder="Ej.: pagó la mitad, el resto el viernes"
                onChange={(e) => setPayNote(e.target.value)}
              />
            </div>
            <p className="mt-2 text-xs text-ink-muted">
              El cobro queda en el historial del cliente con quién cobró, el medio y la hora. No se puede editar ni
              borrar.
            </p>
            {payments.length > 0 && (
              <div className="mt-4 max-h-32 min-w-0 overflow-y-auto text-xs text-ink-muted">
                <p className="mb-1 font-medium text-ink">Últimos cobros</p>
                {payments.map((p) => {
                  const line = `${formatDateShort(p.created_at)} ${formatTime(p.created_at)}: ${formatMoney(
                    p.amount,
                    currency,
                  )} · ${formatPaymentMethod(p.payment_method, rubro)} · Cobró: ${p.user_name?.trim() || "sin dato"}`;
                  if (!p.voided_at) {
                    return (
                      <p key={p.id} className="truncate">
                        {line}
                      </p>
                    );
                  }
                  const why = `Anulado por ${p.voided_by?.trim() || "sin dato"} el ${formatDateShort(
                    p.voided_at,
                  )} ${formatTime(p.voided_at)}${p.void_reason?.trim() ? `: ${p.void_reason.trim()}` : ""}`;
                  return (
                    <p key={p.id} className="truncate" title={why} data-testid="payment-voided">
                      <span className="line-through opacity-70">{line}</span>{" "}
                      <span className="font-semibold text-semantic-danger">Anulado</span>
                    </p>
                  );
                })}
              </div>
            )}
            <FormActions>
              <Button variant="secondary" onClick={() => setPayTarget(null)} disabled={payLock.busy}>
                Cancelar
              </Button>
              <Button
                onClick={savePayment}
                loading={payLock.busy}
                disabled={payTarget.balance <= 0.005}
              >
                Registrar cobro
              </Button>
            </FormActions>
          </>
        )}
      </Modal>

      {editing && (
        <VehicleFormModal
          open={vehicleForm !== null}
          customerId={editing.id}
          vehicle={vehicleForm?.vehicle ?? null}
          onClose={() => setVehicleForm(null)}
          onSaved={() => void reloadEditVehicles(editing.id)}
        />
      )}

      <CustomerVehiclesModal
        customer={vehiclesTarget}
        open={vehiclesTarget !== null}
        onClose={() => setVehiclesTarget(null)}
      />

      <CustomerHistoryModal
        customer={historyTarget}
        open={historyTarget !== null}
        onClose={() => setHistoryTarget(null)}
      />

      <DentalChartModal
        customer={chartTarget}
        open={chartTarget !== null}
        onClose={() => setChartTarget(null)}
      />

      {canFiadoReport && (
        <FiadoDetailModal
          open={fiadoReportOpen}
          onClose={() => setFiadoReportOpen(false)}
          organizations={organizations}
        />
      )}
    </div>
  );
}

/** DNI, domicilio y organismo en una línea, para reconocer al cliente en el listado. */
function customerIdLine(c: Customer): string {
  return [
    c.document?.trim()
      ? `${c.document.replace(/\D/g, "").length > 8 ? "CUIT" : "DNI"} ${c.document.trim()}`
      : "",
    c.address?.trim() ?? "",
    c.organization?.trim() ?? "",
  ]
    .filter(Boolean)
    .join(" · ");
}

function phoneLabel(phone: string | null): string {
  const shown = phoneToLocalDisplay(phone);
  return shown.trim() || "—";
}

function coverageLabel(insurance: string | null, affiliate: string | null): string {
  const plan = insurance?.trim() || "";
  const member = affiliate?.trim() || "";
  if (plan && member) return `${plan} · ${member}`;
  return plan || member || "Sin obra social";
}

function ClinicPatientList({
  customers,
  canEdit,
  emptyMessage,
  newTitle,
  onNew,
  onHistory,
  onChart,
  onEdit,
  onDelete,
}: {
  customers: Customer[];
  canEdit: boolean;
  emptyMessage: string;
  newTitle: string;
  onNew: () => void;
  onHistory: (customer: Customer) => void;
  onChart: (customer: Customer) => void;
  onEdit: (customer: Customer) => void;
  onDelete: (customer: Customer) => void;
}) {
  const columns =
    "sm:grid-cols-[minmax(0,1.3fr)_minmax(0,0.9fr)_minmax(0,0.7fr)_minmax(0,1.1fr)_minmax(0,1.15fr)]";

  if (customers.length === 0) {
    return (
      <EmptyState
        icon={Users}
        title="Sin pacientes todavía"
        description={emptyMessage}
        action={
          canEdit ? (
            <Button size="sm" onClick={onNew}>
              <Plus size={16} /> {newTitle}
            </Button>
          ) : undefined
        }
      />
    );
  }

  return (
    <div className="min-w-0 overflow-hidden rounded-xl border border-[var(--color-panel-border)]">
      <div
        className={`hidden gap-2 border-b border-[var(--color-panel-border)] px-3 py-2 text-xs font-semibold uppercase tracking-wide text-ink-muted sm:grid ${columns}`}
      >
        <span>Paciente</span>
        <span>Teléfono</span>
        <span>DNI</span>
        <span>Obra social</span>
        <span className="text-right">Acciones</span>
      </div>
      <ul className="divide-y divide-[var(--color-panel-border)]">
        {customers.map((c) => (
          <li
            key={c.id}
            className={`grid min-w-0 gap-1 px-3 py-3 text-sm sm:items-center sm:gap-2 ${columns}`}
          >
            <button
              type="button"
              onClick={() => onHistory(c)}
              className="min-w-0 truncate text-left font-medium text-ink hover:text-brand-600 hover:underline"
              title="Ver historial"
            >
              {c.name}
            </button>
            <p className="min-w-0 truncate text-ink-muted">{phoneLabel(c.phone)}</p>
            <p className="min-w-0 truncate text-ink-muted">{c.document?.trim() || "—"}</p>
            <p className="min-w-0 truncate text-ink" title={coverageLabel(c.insurance, c.affiliate_number)}>
              {coverageLabel(c.insurance, c.affiliate_number)}
            </p>
            <div className="flex min-w-0 flex-wrap justify-end gap-0.5">
              <Button size="sm" variant="ghost" onClick={() => onHistory(c)}>
                <History size={14} /> Historial
              </Button>
              <Button size="sm" variant="ghost" onClick={() => onChart(c)}>
                <ClipboardList size={14} /> Ficha
              </Button>
              {canEdit && (
                <>
                  <IconButton label="Editar" onClick={() => onEdit(c)}>
                    <Pencil size={16} />
                  </IconButton>
                  <IconButton label="Eliminar" variant="danger" onClick={() => onDelete(c)}>
                    <Trash2 size={16} />
                  </IconButton>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
