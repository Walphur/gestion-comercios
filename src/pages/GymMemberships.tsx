import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { IdCard, Plus } from "lucide-react";
import {
  Alert,
  Button,
  DataTableShell,
  EmptyState,
  Input,
  Modal,
  PageContent,
  PageHeader,
  Select,
} from "../components/ui";
import CustomerPicker from "../components/CustomerPicker";
import GymDemoSeedButton from "../components/GymDemoSeedButton";
import GymMemberQr from "../components/GymMemberQr";
import GymPayChargeModal from "../components/GymPayChargeModal";
import { useAppConfig } from "../context/AppConfig";
import {
  cancelMembership,
  chargeRemaining,
  createMembership,
  getGymMemberQuota,
  listMembershipCharges,
  listMembershipPlans,
  listMemberships,
  voidMembershipCharge,
  type GymMemberQuota,
  type Membership,
  type MembershipCharge,
  type MembershipPlan,
  type MembershipStatus,
} from "../db/gym";
import { formatMoney, todayYmd } from "../lib/format";
import { confirmAction } from "../lib/confirm";
import { showFlash, showUserError } from "../lib/notice";

const STATUS_LABEL: Record<MembershipStatus, string> = {
  active: "Activa",
  paused: "Pausada",
  expired: "Vencida",
  cancelled: "Cancelada",
};

const CHARGE_LABEL: Record<string, string> = {
  pending: "Pendiente",
  partial: "Parcial",
  paid: "Pagada",
  void: "Anulada",
};

export default function GymMemberships() {
  const { currency } = useAppConfig();
  const [params] = useSearchParams();
  const focusId = Number(params.get("id") || 0) || null;

  const [rows, setRows] = useState<Membership[]>([]);
  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [quota, setQuota] = useState<GymMemberQuota | null>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<MembershipStatus | "">("active");
  const [loading, setLoading] = useState(true);

  const [assignOpen, setAssignOpen] = useState(false);
  const [customerId, setCustomerId] = useState<number | "">("");
  const [planId, setPlanId] = useState<number | "">("");
  const [startsOn, setStartsOn] = useState(todayYmd());

  const [detail, setDetail] = useState<Membership | null>(null);
  const [charges, setCharges] = useState<MembershipCharge[]>([]);
  const [payCharge, setPayCharge] = useState<MembershipCharge | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const [list, planList, q] = await Promise.all([
        listMemberships({ status, search }),
        listMembershipPlans({ activeOnly: true }),
        getGymMemberQuota(),
      ]);
      setRows(list);
      setPlans(planList);
      setQuota(q);
    } catch (e) {
      showUserError(e);
    } finally {
      setLoading(false);
    }
  }, [status, search]);

  useEffect(() => {
    const t = setTimeout(() => void reload(), 200);
    return () => clearTimeout(t);
  }, [reload]);

  useEffect(() => {
    if (!focusId || rows.length === 0) return;
    const m = rows.find((r) => r.id === focusId);
    if (m) void openDetail(m);
    // Solo al llegar con ?id=
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusId, rows.length]);

  const activePlans = useMemo(() => plans, [plans]);

  async function openDetail(m: Membership) {
    setDetail(m);
    try {
      setCharges(await listMembershipCharges(m.id));
    } catch (e) {
      showUserError(e);
      setCharges([]);
    }
  }

  async function assign() {
    if (!customerId || !planId) {
      showUserError(new Error("Elegí socio y plan."));
      return;
    }
    try {
      await createMembership({
        customerId: Number(customerId),
        planId: Number(planId),
        startsOn,
        createCharge: true,
      });
      showFlash({ message: "Membresía asignada" });
      setAssignOpen(false);
      setCustomerId("");
      setPlanId("");
      await reload();
    } catch (e) {
      showUserError(e);
    }
  }

  async function onCancel(m: Membership) {
    const ok = await confirmAction({
      title: "Cancelar membresía",
      message: `¿Cancelar la membresía de ${m.customer_name}?`,
      confirmLabel: "Cancelar membresía",
      variant: "danger",
    });
    if (!ok) return;
    try {
      await cancelMembership(m.id);
      showFlash({ message: "Membresía cancelada" });
      setDetail(null);
      await reload();
    } catch (e) {
      showUserError(e);
    }
  }

  async function voidCharge(c: MembershipCharge) {
    try {
      await voidMembershipCharge(c.id);
      showFlash({ message: "Cuota anulada" });
      if (detail) setCharges(await listMembershipCharges(detail.id));
    } catch (e) {
      showUserError(e);
    }
  }

  return (
    <>
      <PageHeader
        title="Membresías"
        subtitle="Matrículas vigentes, vencidas y con deuda de cuota"
        actions={
          <Button
            onClick={() => {
              setAssignOpen(true);
              setStartsOn(todayYmd());
            }}
          >
            <Plus size={18} aria-hidden />
            Asignar plan
          </Button>
        }
        filters={
          <div className="flex min-w-0 flex-wrap gap-2">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar socio o plan…"
              className="min-w-0 flex-1 sm:w-56"
            />
            <Select
              value={status}
              onChange={(e) => setStatus(e.target.value as MembershipStatus | "")}
              className="w-40"
            >
              <option value="">Todas</option>
              <option value="active">Activas</option>
              <option value="expired">Vencidas</option>
              <option value="cancelled">Canceladas</option>
              <option value="paused">Pausadas</option>
            </Select>
          </div>
        }
      />
      <PageContent className="space-y-4">
        {quota?.limited ? (
          <Alert variant="info">
            Socios activos: {quota.used} de {quota.max} en tu plan. Con WalQo Completo no hay tope.
          </Alert>
        ) : null}

        {loading ? (
          <p className="text-sm text-ink-muted">Cargando…</p>
        ) : rows.length === 0 ? (
          <EmptyState
            icon={IdCard}
            title="Sin membresías"
            description="Asigná un plan a un socio para empezar. Primero creá planes si todavía no hay. O cargá ejemplos para ver cómo queda."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button onClick={() => setAssignOpen(true)}>Asignar plan</Button>
                <Link to="/planes-gym">
                  <Button variant="secondary">Ir a planes</Button>
                </Link>
                <GymDemoSeedButton onSeeded={() => void reload()} />
              </div>
            }
          />
        ) : (
          <DataTableShell>
            <table className="data-table w-full min-w-0">
              <thead>
                <tr>
                  <th>Socio</th>
                  <th>Plan</th>
                  <th>Estado</th>
                  <th>Inicio</th>
                  <th>Vence</th>
                  <th className="col-actions">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((m) => (
                  <tr key={m.id}>
                    <td data-label="Socio" className="min-w-0">
                      <p className="truncate font-medium">{m.customer_name}</p>
                      <p className="truncate text-xs text-ink-muted">
                        {[m.customer_document, m.customer_phone].filter(Boolean).join(" · ")}
                      </p>
                    </td>
                    <td data-label="Plan">{m.plan_name}</td>
                    <td data-label="Estado">{STATUS_LABEL[m.status]}</td>
                    <td data-label="Inicio" className="tabular-nums">
                      {m.starts_on}
                    </td>
                    <td data-label="Vence" className="tabular-nums">
                      {m.ends_on ??
                        (m.credits_remaining != null ? `${m.credits_remaining} créd.` : "—")}
                    </td>
                    <td data-label="Acciones" className="col-actions">
                      <div className="flex flex-wrap gap-2">
                        <Button size="sm" variant="secondary" onClick={() => void openDetail(m)}>
                          Ver
                        </Button>
                        {m.status === "active" ? (
                          <Button size="sm" variant="ghost" onClick={() => void onCancel(m)}>
                            Cancelar
                          </Button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </DataTableShell>
        )}
      </PageContent>

      <Modal open={assignOpen} onClose={() => setAssignOpen(false)} title="Asignar plan" size="form">
        <div className="space-y-4">
          {activePlans.length === 0 ? (
            <Alert variant="warning">
              No hay planes activos.{" "}
              <Link to="/planes-gym" className="font-semibold underline">
                Creá un plan
              </Link>{" "}
              primero.
            </Alert>
          ) : null}
          <CustomerPicker
            label="Socio"
            value={customerId}
            onChange={(id) => setCustomerId(id)}
            optional={false}
            emptyOptionLabel="Elegí un socio…"
          />
          <Select
            label="Plan"
            value={planId === "" ? "" : String(planId)}
            onChange={(e) => setPlanId(e.target.value ? Number(e.target.value) : "")}
          >
            <option value="">Elegí un plan…</option>
            {activePlans.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {formatMoney(p.price, currency)}
              </option>
            ))}
          </Select>
          <Input
            label="Inicio"
            type="date"
            value={startsOn}
            onChange={(e) => setStartsOn(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setAssignOpen(false)}>
              Cerrar
            </Button>
            <Button onClick={() => assign()}>Asignar</Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={!!detail}
        onClose={() => setDetail(null)}
        title={detail ? detail.customer_name ?? "Membresía" : "Membresía"}
        size="form"
      >
        {detail ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] px-4 py-3 text-sm">
              <p className="font-medium text-ink">
                {detail.plan_name} · {STATUS_LABEL[detail.status]}
              </p>
              <p className="text-ink-muted">
                {detail.starts_on}
                {detail.ends_on ? ` → ${detail.ends_on}` : ""}
                {detail.credits_remaining != null
                  ? ` · ${detail.credits_remaining} créditos`
                  : ""}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Link to={`/clientes?id=${detail.customer_id}`}>
                  <Button size="sm" variant="secondary">
                    Ver ficha
                  </Button>
                </Link>
                <Link to="/caja">
                  <Button size="sm" variant="ghost">
                    Ir a caja
                  </Button>
                </Link>
              </div>
            </div>

            <div className="flex justify-center">
              <GymMemberQr
                customerId={detail.customer_id}
                customerName={detail.customer_name ?? "Socio"}
                document={detail.customer_document}
                planName={detail.plan_name}
                compact
              />
            </div>

            <h3 className="font-display text-sm font-semibold text-ink">Cuotas</h3>
            {charges.length === 0 ? (
              <p className="text-sm text-ink-muted">Sin cuotas cargadas.</p>
            ) : (
              <ul className="divide-y divide-[var(--color-panel-border)] rounded-xl border border-[var(--color-panel-border)]">
                {charges.map((c) => (
                  <li
                    key={c.id}
                    className="flex flex-wrap items-center gap-2 px-3 py-3 text-sm"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-medium tabular-nums text-ink">
                        {formatMoney(c.amount, currency)} · vence {c.due_on}
                      </p>
                      <p className="text-ink-muted">
                        {CHARGE_LABEL[c.status] ?? c.status}
                        {c.paid_amount > 0
                          ? ` · pagado ${formatMoney(c.paid_amount, currency)}`
                          : ""}
                        {c.status === "pending" || c.status === "partial"
                          ? ` · saldo ${formatMoney(chargeRemaining(c), currency)}`
                          : ""}
                        {c.sale_id ? ` · venta #${c.sale_id}` : ""}
                      </p>
                    </div>
                    {c.status === "pending" || c.status === "partial" ? (
                      <div className="flex gap-2">
                        <Button size="sm" onClick={() => setPayCharge(c)}>
                          Cobrar
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => void voidCharge(c)}>
                          Anular
                        </Button>
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : null}
      </Modal>

      <GymPayChargeModal
        open={!!payCharge}
        onClose={() => setPayCharge(null)}
        charge={payCharge}
        planLabel={detail?.plan_name}
        customerName={detail?.customer_name}
        onPaid={async () => {
          if (detail) setCharges(await listMembershipCharges(detail.id));
          await reload();
        }}
      />
    </>
  );
}
