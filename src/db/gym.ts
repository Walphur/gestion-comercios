/**
 * Gimnasios Y1: planes, membresías, cobro, check-in, clases/cupo/reservas + profes + reportes básicos (Y0 §3–§5, §7).
 * WhatsApp / pausa / biometría → Y2.
 */
import { getLicenseStatus } from "../lib/license";
import { resolvePlanEntitlements, entitlementBlockedMessage } from "../config/planEntitlements";
import { FREE_MAX_ACTIVE_MEMBERS } from "../config/pricing";
import { todayYmd } from "../lib/format";
import { loadSalePlanGate } from "../lib/planLimits";
import {
  applyPaymentSurcharge,
  loadPaymentSurcharges,
  normalizeInstallments,
  surchargePctForMethod,
} from "../lib/paymentSurcharges";
import { normalizeSaleNote } from "../lib/saleNote";
import { syncCashSessionStorage } from "./cash";
import { getDb } from "./index";
import { isFiado, recordSaleWithinTransaction } from "./sales";
import { getSetting, setSetting } from "./settings";
import { withImmediateTransaction } from "./tx";

export const GYM_ACCESS_ON_DEBT_SETTING = "gym_access_on_debt";

export type GymAccessOnDebt = "block" | "warn" | "allow";
export type MembershipPlanKind = "mensual" | "semanal" | "diario" | "pack";
export type MembershipStatus = "active" | "paused" | "expired" | "cancelled";
export type MembershipChargeStatus = "pending" | "partial" | "paid" | "void";
export type GymAccessLight = "verde" | "amarillo" | "rojo";
export type CheckInResult = "ok" | "debt" | "expired" | "no_membership" | "no_credit";

/** Prefijo del QR / código de socio (escaneable en recepción). */
export const GYM_MEMBER_QR_PREFIX = "wqg:";

export interface MembershipPlan {
  id: number;
  name: string;
  kind: MembershipPlanKind;
  price: number;
  duration_days: number | null;
  class_credits: number | null;
  active: number;
  created_at: string;
  updated_at: string;
}

export interface MembershipPlanInput {
  name: string;
  kind: MembershipPlanKind;
  price: number;
  duration_days?: number | null;
  class_credits?: number | null;
  active?: boolean;
}

export interface Membership {
  id: number;
  customer_id: number;
  plan_id: number;
  status: MembershipStatus;
  starts_on: string;
  ends_on: string | null;
  credits_remaining: number | null;
  created_at: string;
  updated_at: string;
  customer_name?: string;
  customer_document?: string | null;
  customer_phone?: string | null;
  plan_name?: string;
  plan_kind?: MembershipPlanKind;
  plan_price?: number;
}

export interface MembershipCharge {
  id: number;
  membership_id: number;
  due_on: string;
  amount: number;
  paid_amount: number;
  status: MembershipChargeStatus;
  sale_id: number | null;
  created_at: string;
  updated_at: string;
}

export interface GymAccessResult {
  light: GymAccessLight;
  reason: string;
  membership: Membership | null;
  hasDebt: boolean;
  debtAmount: number;
  accessOnDebt: GymAccessOnDebt;
}

export interface CheckIn {
  id: number;
  customer_id: number;
  membership_id: number | null;
  at: string;
  result: CheckInResult;
  note: string | null;
  device_label: string | null;
  created_at: string;
  customer_name?: string;
  customer_document?: string | null;
}

export interface MembershipChargePayInput {
  chargeId: number;
  /** Importe que se aplica a la cuota (sin recargo de medio). */
  amount: number;
  paymentMethod: string;
  /** Con efectivo: con cuánto paga. */
  paidCash?: number | null;
  installments?: number | null;
  treasuryAccountId?: number | null;
  note?: string | null;
  userId?: number | null;
  /** Si false, solo actualiza la cuota sin venta (casos especiales). Default true. */
  createSale?: boolean;
}

const YMD = /^\d{4}-\d{2}-\d{2}$/;

const DEFAULT_DURATION: Record<Exclude<MembershipPlanKind, "pack">, number> = {
  mensual: 30,
  semanal: 7,
  diario: 1,
};

export function parseGymAccessOnDebt(raw: string | null | undefined): GymAccessOnDebt {
  if (raw === "warn" || raw === "allow" || raw === "block") return raw;
  return "block";
}

export async function getGymAccessOnDebt(): Promise<GymAccessOnDebt> {
  return parseGymAccessOnDebt(await getSetting(GYM_ACCESS_ON_DEBT_SETTING));
}

export async function setGymAccessOnDebt(value: GymAccessOnDebt): Promise<void> {
  await setSetting(GYM_ACCESS_ON_DEBT_SETTING, value);
}

function normalizePlanInput(input: MembershipPlanInput): {
  name: string;
  kind: MembershipPlanKind;
  price: number;
  duration_days: number | null;
  class_credits: number | null;
  active: number;
} {
  const name = input.name.trim();
  if (!name) throw new Error("Poné un nombre al plan.");
  const kind = input.kind;
  if (!["mensual", "semanal", "diario", "pack"].includes(kind)) {
    throw new Error("Tipo de plan no válido.");
  }
  const price = Number(input.price);
  if (!Number.isFinite(price) || price < 0) throw new Error("El precio no es válido.");

  let duration_days: number | null = null;
  let class_credits: number | null = null;
  if (kind === "pack") {
    const credits = Number(input.class_credits);
    if (!Number.isFinite(credits) || credits < 1) {
      throw new Error("El pack necesita al menos 1 crédito de clase.");
    }
    class_credits = Math.floor(credits);
    if (input.duration_days != null) {
      const d = Number(input.duration_days);
      if (Number.isFinite(d) && d > 0) duration_days = Math.floor(d);
    }
  } else {
    const d =
      input.duration_days != null ? Number(input.duration_days) : DEFAULT_DURATION[kind];
    if (!Number.isFinite(d) || d < 1) throw new Error("La vigencia en días no es válida.");
    duration_days = Math.floor(d);
  }

  return {
    name,
    kind,
    price,
    duration_days,
    class_credits,
    active: input.active === false ? 0 : 1,
  };
}

export async function listMembershipPlans(opts?: {
  activeOnly?: boolean;
}): Promise<MembershipPlan[]> {
  const db = await getDb();
  if (opts?.activeOnly) {
    return db.select<MembershipPlan[]>(
      `SELECT * FROM membership_plans WHERE active = 1 ORDER BY name COLLATE NOCASE`,
    );
  }
  return db.select<MembershipPlan[]>(
    `SELECT * FROM membership_plans ORDER BY active DESC, name COLLATE NOCASE`,
  );
}

export async function getMembershipPlan(id: number): Promise<MembershipPlan | null> {
  const db = await getDb();
  const rows = await db.select<MembershipPlan[]>(
    "SELECT * FROM membership_plans WHERE id = $1",
    [id],
  );
  return rows[0] ?? null;
}

export async function createMembershipPlan(input: MembershipPlanInput): Promise<number> {
  const data = normalizePlanInput(input);
  const db = await getDb();
  const res = await db.execute(
    `INSERT INTO membership_plans (name, kind, price, duration_days, class_credits, active)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [data.name, data.kind, data.price, data.duration_days, data.class_credits, data.active],
  );
  return Number(res.lastInsertId ?? 0);
}

export async function updateMembershipPlan(
  id: number,
  input: MembershipPlanInput,
): Promise<void> {
  const data = normalizePlanInput(input);
  const db = await getDb();
  await db.execute(
    `UPDATE membership_plans
     SET name = $1, kind = $2, price = $3, duration_days = $4, class_credits = $5,
         active = $6, updated_at = datetime('now','localtime')
     WHERE id = $7`,
    [data.name, data.kind, data.price, data.duration_days, data.class_credits, data.active, id],
  );
}

export async function setMembershipPlanActive(id: number, active: boolean): Promise<void> {
  const db = await getDb();
  await db.execute(
    `UPDATE membership_plans SET active = $1, updated_at = datetime('now','localtime') WHERE id = $2`,
    [active ? 1 : 0, id],
  );
}

async function gymMembersLimited(): Promise<boolean> {
  const status = await getLicenseStatus().catch(() => null);
  return !resolvePlanEntitlements(status).gymMembers;
}

export async function countActiveMemberships(): Promise<number> {
  const db = await getDb();
  const rows = await db.select<{ n: number }[]>(
    `SELECT COUNT(*) AS n FROM memberships WHERE status = 'active'`,
  );
  return Number(rows[0]?.n ?? 0);
}

export interface GymMemberQuota {
  limited: boolean;
  used: number;
  max: number;
  left: number;
}

export async function getGymMemberQuota(): Promise<GymMemberQuota> {
  const limited = await gymMembersLimited();
  if (!limited) {
    return { limited, used: 0, max: FREE_MAX_ACTIVE_MEMBERS, left: Number.POSITIVE_INFINITY };
  }
  const used = await countActiveMemberships();
  return {
    limited,
    used,
    max: FREE_MAX_ACTIVE_MEMBERS,
    left: Math.max(0, FREE_MAX_ACTIVE_MEMBERS - used),
  };
}

export async function assertCanCreateActiveMembership(limited?: boolean): Promise<void> {
  if (!(limited ?? (await gymMembersLimited()))) return;
  if ((await countActiveMemberships()) >= FREE_MAX_ACTIVE_MEMBERS) {
    throw new Error(entitlementBlockedMessage("gymMembers"));
  }
}

function addDaysYmd(ymd: string, days: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
}

function computeEndsOn(plan: MembershipPlan, startsOn: string): string | null {
  if (plan.kind === "pack") {
    if (plan.duration_days && plan.duration_days > 0) {
      return addDaysYmd(startsOn, plan.duration_days);
    }
    return null;
  }
  const days = plan.duration_days ?? DEFAULT_DURATION[plan.kind];
  return addDaysYmd(startsOn, days);
}

/** Al consultar: si está active y ends_on < hoy → expired. */
export async function expireStaleMemberships(asOf = todayYmd()): Promise<number> {
  if (!YMD.test(asOf)) return 0;
  const db = await getDb();
  const res = await db.execute(
    `UPDATE memberships
     SET status = 'expired', updated_at = datetime('now','localtime')
     WHERE status = 'active'
       AND ends_on IS NOT NULL
       AND ends_on < $1`,
    [asOf],
  );
  return res.rowsAffected ?? 0;
}

const MEMBERSHIP_SELECT = `
  SELECT m.*,
         c.name AS customer_name,
         c.document AS customer_document,
         c.phone AS customer_phone,
         p.name AS plan_name,
         p.kind AS plan_kind,
         p.price AS plan_price
  FROM memberships m
  JOIN customers c ON c.id = m.customer_id
  JOIN membership_plans p ON p.id = m.plan_id
`;

export async function listMemberships(opts?: {
  status?: MembershipStatus | "";
  search?: string;
  customerId?: number;
}): Promise<Membership[]> {
  await expireStaleMemberships();
  const db = await getDb();
  const status = opts?.status ?? "";
  const search = (opts?.search ?? "").trim();
  const customerId = opts?.customerId;

  if (customerId) {
    return db.select<Membership[]>(
      `${MEMBERSHIP_SELECT}
       WHERE m.customer_id = $1
       ORDER BY m.starts_on DESC, m.id DESC`,
      [customerId],
    );
  }

  if (search) {
    const q = `%${search}%`;
    if (status) {
      return db.select<Membership[]>(
        `${MEMBERSHIP_SELECT}
         WHERE m.status = $1
           AND (c.name LIKE $2 OR c.document LIKE $2 OR c.phone LIKE $2 OR p.name LIKE $2)
         ORDER BY m.starts_on DESC, m.id DESC
         LIMIT 300`,
        [status, q],
      );
    }
    return db.select<Membership[]>(
      `${MEMBERSHIP_SELECT}
       WHERE (c.name LIKE $1 OR c.document LIKE $1 OR c.phone LIKE $1 OR p.name LIKE $1)
       ORDER BY m.starts_on DESC, m.id DESC
       LIMIT 300`,
      [q],
    );
  }

  if (status) {
    return db.select<Membership[]>(
      `${MEMBERSHIP_SELECT}
       WHERE m.status = $1
       ORDER BY m.starts_on DESC, m.id DESC
       LIMIT 300`,
      [status],
    );
  }

  return db.select<Membership[]>(
    `${MEMBERSHIP_SELECT}
     ORDER BY CASE m.status WHEN 'active' THEN 0 WHEN 'paused' THEN 1 ELSE 2 END,
              m.starts_on DESC, m.id DESC
     LIMIT 300`,
  );
}

export async function getMembership(id: number): Promise<Membership | null> {
  await expireStaleMemberships();
  const db = await getDb();
  const rows = await db.select<Membership[]>(
    `${MEMBERSHIP_SELECT} WHERE m.id = $1`,
    [id],
  );
  return rows[0] ?? null;
}

export async function getActiveMembershipForCustomer(
  customerId: number,
): Promise<Membership | null> {
  await expireStaleMemberships();
  const db = await getDb();
  const rows = await db.select<Membership[]>(
    `${MEMBERSHIP_SELECT}
     WHERE m.customer_id = $1 AND m.status = 'active'
     ORDER BY m.starts_on DESC, m.id DESC
     LIMIT 1`,
    [customerId],
  );
  return rows[0] ?? null;
}

export async function createMembership(input: {
  customerId: number;
  planId: number;
  startsOn?: string;
  createCharge?: boolean;
}): Promise<number> {
  const startsOn = (input.startsOn ?? todayYmd()).trim();
  if (!YMD.test(startsOn)) throw new Error("La fecha de inicio no es válida.");

  const plan = await getMembershipPlan(input.planId);
  if (!plan || !plan.active) throw new Error("Elegí un plan activo.");

  const limited = await gymMembersLimited();
  await assertCanCreateActiveMembership(limited);

  const endsOn = computeEndsOn(plan, startsOn);
  const credits =
    plan.kind === "pack" ? (plan.class_credits ?? 0) : null;

  return withImmediateTransaction(async () => {
    await assertCanCreateActiveMembership(limited);
    const db = await getDb();
    const customers = await db.select<{ id: number; active: number }[]>(
      "SELECT id, active FROM customers WHERE id = $1",
      [input.customerId],
    );
    if (!customers[0] || !customers[0].active) {
      throw new Error("No encontramos ese socio.");
    }

    const res = await db.execute(
      `INSERT INTO memberships
         (customer_id, plan_id, status, starts_on, ends_on, credits_remaining)
       VALUES ($1, $2, 'active', $3, $4, $5)`,
      [input.customerId, plan.id, startsOn, endsOn, credits],
    );
    const membershipId = Number(res.lastInsertId ?? 0);
    if (!membershipId) throw new Error("No se pudo crear la membresía.");

    if (input.createCharge !== false && plan.price > 0) {
      await db.execute(
        `INSERT INTO membership_charges (membership_id, due_on, amount, paid_amount, status)
         VALUES ($1, $2, $3, 0, 'pending')`,
        [membershipId, startsOn, plan.price],
      );
    }
    return membershipId;
  });
}

export async function cancelMembership(id: number): Promise<void> {
  const db = await getDb();
  await db.execute(
    `UPDATE memberships
     SET status = 'cancelled', updated_at = datetime('now','localtime')
     WHERE id = $1 AND status IN ('active', 'paused')`,
    [id],
  );
}

export async function listMembershipCharges(
  membershipId: number,
): Promise<MembershipCharge[]> {
  const db = await getDb();
  return db.select<MembershipCharge[]>(
    `SELECT * FROM membership_charges
     WHERE membership_id = $1
     ORDER BY due_on DESC, id DESC`,
    [membershipId],
  );
}

/** Deuda de membresía: cuotas vencidas no void con saldo > 0 (Y0 §3.3). */
export async function getMembershipDebt(
  membershipId: number,
  asOf = todayYmd(),
): Promise<{ hasDebt: boolean; amount: number }> {
  if (!YMD.test(asOf)) return { hasDebt: false, amount: 0 };
  const db = await getDb();
  const rows = await db.select<{ amount: number }[]>(
    `SELECT COALESCE(SUM(amount - paid_amount), 0) AS amount
     FROM membership_charges
     WHERE membership_id = $1
       AND status IN ('pending', 'partial')
       AND due_on < $2
       AND (amount - paid_amount) > 0.009`,
    [membershipId, asOf],
  );
  const amount = Number(rows[0]?.amount ?? 0);
  return { hasDebt: amount > 0.009, amount };
}

export function chargeRemaining(charge: MembershipCharge): number {
  return Math.max(0, Number(charge.amount) - Number(charge.paid_amount));
}

/** Actualiza paid_amount absoluto (legado / tests). Preferí payMembershipCharge. */
export async function markMembershipChargePaid(
  chargeId: number,
  paidAmount?: number,
  saleId?: number | null,
): Promise<void> {
  const db = await getDb();
  const rows = await db.select<MembershipCharge[]>(
    "SELECT * FROM membership_charges WHERE id = $1",
    [chargeId],
  );
  const charge = rows[0];
  if (!charge) throw new Error("No encontramos esa cuota.");
  if (charge.status === "void") throw new Error("Esa cuota está anulada.");

  const paid = paidAmount != null ? Number(paidAmount) : charge.amount;
  if (!Number.isFinite(paid) || paid < 0) throw new Error("El importe pagado no es válido.");

  let status: MembershipChargeStatus = "pending";
  if (paid >= charge.amount - 0.009) status = "paid";
  else if (paid > 0.009) status = "partial";

  await db.execute(
    `UPDATE membership_charges
     SET paid_amount = $1, status = $2, sale_id = COALESCE($3, sale_id),
         updated_at = datetime('now','localtime')
     WHERE id = $4`,
    [Math.min(paid, charge.amount), status, saleId ?? null, chargeId],
  );
}

/**
 * Cobra (total o parcial) una cuota de membresía.
 * Por defecto crea una `sale` en el turno abierto (mismo motor POS) y linkea sale_id.
 * El recargo del medio va en la venta; la cuota solo suma el importe de cuota.
 */
export async function payMembershipCharge(
  input: MembershipChargePayInput,
): Promise<{ saleId: number | null; chargeId: number; paidTotal: number; status: MembershipChargeStatus }> {
  const payAmount = Number(input.amount);
  if (!Number.isFinite(payAmount) || payAmount <= 0.009) {
    throw new Error("Indicá un importe a cobrar.");
  }

  const createSale = input.createSale !== false;
  const gate = createSale ? await loadSalePlanGate() : null;
  const cashSessionId = createSale ? await syncCashSessionStorage() : null;
  if (createSale && cashSessionId == null) {
    throw new Error("Abrí el turno de caja antes de cobrar la cuota.");
  }

  const surcharges = createSale ? await loadPaymentSurcharges() : {};
  const method = (input.paymentMethod || "efectivo").trim() || "efectivo";
  const cuotas = normalizeInstallments(method, input.installments);

  return withImmediateTransaction(async () => {
    const db = await getDb();
    const rows = await db.select<MembershipCharge[]>(
      "SELECT * FROM membership_charges WHERE id = $1",
      [input.chargeId],
    );
    const charge = rows[0];
    if (!charge) throw new Error("No encontramos esa cuota.");
    if (charge.status === "void") throw new Error("Esa cuota está anulada.");
    if (charge.status === "paid") throw new Error("Esa cuota ya está pagada.");

    const remaining = chargeRemaining(charge);
    if (remaining <= 0.009) throw new Error("Esa cuota ya está saldada.");
    if (payAmount > remaining + 0.009) {
      throw new Error(`El saldo de la cuota es ${remaining.toFixed(2)}.`);
    }

    const memRows = await db.select<
      {
        id: number;
        customer_id: number;
        plan_name: string;
        customer_name: string;
      }[]
    >(
      `SELECT m.id, m.customer_id, p.name AS plan_name, c.name AS customer_name
       FROM memberships m
       JOIN membership_plans p ON p.id = m.plan_id
       JOIN customers c ON c.id = m.customer_id
       WHERE m.id = $1`,
      [charge.membership_id],
    );
    const mem = memRows[0];
    if (!mem) throw new Error("No encontramos la membresía de esa cuota.");

    if (isFiado(method) && !mem.customer_id) {
      const { creditText } = await import("../config/creditLabels");
      const rubro = (await (await import("./settings")).getSetting("rubro")) ?? "general";
      throw new Error(
        creditText("Hace falta el socio para cobrar a fiado.", "Hace falta el socio para cobrar a cuenta corriente.", rubro),
      );
    }

    let saleId: number | null = null;
    if (createSale && gate && cashSessionId != null) {
      const charged = applyPaymentSurcharge(
        payAmount,
        0,
        payAmount,
        surchargePctForMethod(surcharges, method, cuotas),
      );
      const paidFinal = isFiado(method)
        ? null
        : method === "efectivo"
          ? input.paidCash != null
            ? Number(input.paidCash)
            : charged.total
          : charged.total;
      if (method === "efectivo" && paidFinal != null && paidFinal + 0.009 < charged.total) {
        throw new Error("Con efectivo el monto recibido no cubre el total.");
      }
      const change =
        paidFinal != null && paidFinal >= charged.total ? paidFinal - charged.total : null;

      const lineName = `Cuota ${mem.plan_name} · ${mem.customer_name}`;
      saleId = await recordSaleWithinTransaction(
        {
          subtotal: payAmount,
          discount_pct: charged.discount_pct,
          total: charged.total,
          payment_method: method,
          installments: cuotas,
          treasury_account_id: input.treasuryAccountId ?? null,
          note: normalizeSaleNote(
            input.note?.trim() || `Cuota membresía #${charge.membership_id} · vence ${charge.due_on}`,
          ),
          paid: paidFinal,
          change_due: change,
          user_id: input.userId ?? null,
          cash_session_id: cashSessionId,
          customer_id: mem.customer_id,
          items: [
            {
              product_id: null,
              variant_id: null,
              name: lineName,
              qty: 1,
              unit_price: payAmount,
              discount_pct: 0,
              line_total: payAmount,
              stock_qty: 0,
            },
          ],
        },
        gate,
      );
    }

    const newPaid = Math.min(charge.amount, Number(charge.paid_amount) + payAmount);
    let status: MembershipChargeStatus = "pending";
    if (newPaid >= charge.amount - 0.009) status = "paid";
    else if (newPaid > 0.009) status = "partial";

    await db.execute(
      `UPDATE membership_charges
       SET paid_amount = $1, status = $2, sale_id = COALESCE($3, sale_id),
           updated_at = datetime('now','localtime')
       WHERE id = $4`,
      [newPaid, status, saleId, input.chargeId],
    );

    return { saleId, chargeId: input.chargeId, paidTotal: newPaid, status };
  });
}

export async function voidMembershipCharge(chargeId: number): Promise<void> {
  const db = await getDb();
  await db.execute(
    `UPDATE membership_charges
     SET status = 'void', updated_at = datetime('now','localtime')
     WHERE id = $1 AND status != 'paid'`,
    [chargeId],
  );
}

export async function listOpenMembershipCharges(
  membershipId: number,
): Promise<MembershipCharge[]> {
  const db = await getDb();
  return db.select<MembershipCharge[]>(
    `SELECT * FROM membership_charges
     WHERE membership_id = $1 AND status IN ('pending', 'partial')
     ORDER BY due_on ASC, id ASC`,
    [membershipId],
  );
}

export async function listMembershipsExpiringSoon(days = 7): Promise<Membership[]> {
  await expireStaleMemberships();
  const today = todayYmd();
  const until = addDaysYmd(today, days);
  const db = await getDb();
  return db.select<Membership[]>(
    `${MEMBERSHIP_SELECT}
     WHERE m.status = 'active'
       AND m.ends_on IS NOT NULL
       AND m.ends_on >= $1
       AND m.ends_on <= $2
     ORDER BY m.ends_on ASC
     LIMIT 50`,
    [today, until],
  );
}

/**
 * Semáforo de recepción (Y0 §3).
 * Verde / amarillo / rojo según membresía, vigencia, deuda y gym_access_on_debt.
 */
export async function evaluateGymAccess(customerId: number): Promise<GymAccessResult> {
  await expireStaleMemberships();
  const accessOnDebt = await getGymAccessOnDebt();
  const membership = await getActiveMembershipForCustomer(customerId);

  if (!membership) {
    const db = await getDb();
    const any = await db.select<Membership[]>(
      `${MEMBERSHIP_SELECT}
       WHERE m.customer_id = $1
       ORDER BY m.id DESC LIMIT 1`,
      [customerId],
    );
    const last = any[0] ?? null;
    if (!last) {
      return {
        light: "rojo",
        reason: "Sin membresía",
        membership: null,
        hasDebt: false,
        debtAmount: 0,
        accessOnDebt,
      };
    }
    const label =
      last.status === "expired"
        ? "Membresía vencida"
        : last.status === "cancelled"
          ? "Membresía cancelada"
          : last.status === "paused"
            ? "Membresía pausada"
            : "Sin membresía activa";
    return {
      light: "rojo",
      reason: label,
      membership: last,
      hasDebt: false,
      debtAmount: 0,
      accessOnDebt,
    };
  }

  const today = todayYmd();
  if (membership.ends_on && membership.ends_on < today) {
    return {
      light: "rojo",
      reason: "Membresía vencida",
      membership,
      hasDebt: false,
      debtAmount: 0,
      accessOnDebt,
    };
  }

  if (
    membership.plan_kind === "pack" &&
    membership.credits_remaining != null &&
    membership.credits_remaining <= 0
  ) {
    return {
      light: "rojo",
      reason: "Sin créditos de clase",
      membership,
      hasDebt: false,
      debtAmount: 0,
      accessOnDebt,
    };
  }

  const debt = await getMembershipDebt(membership.id, today);
  if (debt.hasDebt) {
    if (accessOnDebt === "block") {
      return {
        light: "rojo",
        reason: "Deuda de cuota",
        membership,
        hasDebt: true,
        debtAmount: debt.amount,
        accessOnDebt,
      };
    }
    if (accessOnDebt === "warn") {
      return {
        light: "amarillo",
        reason: "Activo con deuda",
        membership,
        hasDebt: true,
        debtAmount: debt.amount,
        accessOnDebt,
      };
    }
    return {
      light: "verde",
      reason: "Puede entrar (deuda anotada)",
      membership,
      hasDebt: true,
      debtAmount: debt.amount,
      accessOnDebt,
    };
  }

  return {
    light: "verde",
    reason: "Puede entrar",
    membership,
    hasDebt: false,
    debtAmount: 0,
    accessOnDebt,
  };
}

export function gymMemberQrPayload(customerId: number): string {
  return `${GYM_MEMBER_QR_PREFIX}${customerId}`;
}

/** Interpreta QR `wqg:123`, id numérico o texto libre. */
export function parseGymMemberQr(raw: string): number | null {
  const q = raw.trim();
  if (!q) return null;
  const pref = q.toLowerCase().startsWith(GYM_MEMBER_QR_PREFIX)
    ? q.slice(GYM_MEMBER_QR_PREFIX.length).trim()
    : q;
  if (/^\d{1,12}$/.test(pref)) {
    const id = Number(pref);
    return Number.isFinite(id) && id > 0 ? id : null;
  }
  return null;
}

export async function getGymCustomerBrief(customerId: number): Promise<{
  id: number;
  name: string;
  document: string | null;
  phone: string | null;
} | null> {
  const db = await getDb();
  const rows = await db.select<{
    id: number;
    name: string;
    document: string | null;
    phone: string | null;
  }[]>(
    `SELECT id, name, document, phone FROM customers WHERE id = $1 AND active = 1`,
    [customerId],
  );
  return rows[0] ?? null;
}

/** Búsqueda de recepción: nombre / DNI / teléfono / código QR (wqg:id). */
export async function searchGymCustomers(query: string): Promise<
  {
    id: number;
    name: string;
    document: string | null;
    phone: string | null;
  }[]
> {
  const q = query.trim();
  if (!q) return [];

  const byId = parseGymMemberQr(q);
  if (byId != null) {
    const one = await getGymCustomerBrief(byId);
    if (one) return [one];
    // `wqg:id` inexistente: no hay socio. Dígitos sueltos pueden ser DNI → seguir abajo.
    if (q.toLowerCase().startsWith(GYM_MEMBER_QR_PREFIX)) return [];
  }

  const db = await getDb();
  const like = `%${q}%`;
  return db.select(
    `SELECT id, name, document, phone FROM customers
     WHERE active = 1
       AND (name LIKE $1 OR document LIKE $1 OR phone LIKE $1)
     ORDER BY name COLLATE NOCASE
     LIMIT 20`,
    [like],
  );
}

export function gymAccessToCheckInResult(access: GymAccessResult): CheckInResult {
  if (access.light === "verde") return "ok";
  if (access.light === "amarillo") return "debt";
  if (
    access.membership?.plan_kind === "pack" &&
    access.membership.credits_remaining != null &&
    access.membership.credits_remaining <= 0
  ) {
    return "no_credit";
  }
  if (!access.membership || access.reason === "Sin membresía") return "no_membership";
  if (
    access.reason.includes("vencida") ||
    access.reason.includes("cancelada") ||
    access.reason.includes("pausada") ||
    access.membership.status === "expired" ||
    access.membership.status === "cancelled" ||
    access.membership.status === "paused"
  ) {
    return access.membership.status === "cancelled" || access.reason === "Sin membresía activa"
      ? "no_membership"
      : "expired";
  }
  if (access.hasDebt || access.reason.includes("Deuda")) return "debt";
  if (access.reason.includes("crédito")) return "no_credit";
  return "no_membership";
}

/**
 * Registra check-in según el semáforo (Y0 §3).
 * Vigencia vencida siempre bloquea; deuda respeta gym_access_on_debt.
 * En rojo igual se guarda el intento (auditoría de recepción).
 */
export async function recordGymCheckIn(input: {
  customerId: number;
  note?: string | null;
  deviceLabel?: string | null;
}): Promise<{
  checkInId: number;
  result: CheckInResult;
  allowed: boolean;
  access: GymAccessResult;
}> {
  const access = await evaluateGymAccess(input.customerId);
  const result = gymAccessToCheckInResult(access);
  const allowed = access.light === "verde" || access.light === "amarillo";

  const autoNote = !allowed ? "No entró" : access.light === "amarillo" ? "Entró con aviso de deuda" : null;
  const note = input.note?.trim() || autoNote;

  const db = await getDb();
  const res = await db.execute(
    `INSERT INTO check_ins (customer_id, membership_id, result, note, device_label)
     VALUES ($1, $2, $3, $4, $5)`,
    [
      input.customerId,
      access.membership?.id ?? null,
      result,
      note,
      input.deviceLabel?.trim() || null,
    ],
  );
  const checkInId = Number(res.lastInsertId ?? 0);
  return { checkInId, result, allowed, access };
}

export async function listCheckInsToday(limit = 80): Promise<CheckIn[]> {
  const db = await getDb();
  const today = todayYmd();
  return db.select<CheckIn[]>(
    `SELECT ci.*,
            c.name AS customer_name,
            c.document AS customer_document
     FROM check_ins ci
     JOIN customers c ON c.id = ci.customer_id
     WHERE date(ci.at) = date($1)
     ORDER BY ci.at DESC, ci.id DESC
     LIMIT $2`,
    [today, limit],
  );
}

/* ─── Clases / sesiones / cupo / reservas (Y0 §4.3–§4.4) ─── */

export type ClassBookingStatus = "booked" | "cancelled" | "attended" | "no_show";

/** Reservas que ocupan cupo (Y0: cancelada / no-show liberan). */
const OCCUPYING_STATUSES = "('booked', 'attended')";

export interface ClassSession {
  id: number;
  title: string;
  professional_id: number | null;
  starts_at: string;
  ends_at: string;
  capacity: number;
  room: string | null;
  created_at: string;
  updated_at: string;
  professional_name?: string | null;
  booked_count?: number;
}

export interface ClassSessionInput {
  title: string;
  professional_id?: number | null;
  starts_at: string;
  ends_at: string;
  capacity: number;
  room?: string | null;
}

export interface ClassBooking {
  id: number;
  session_id: number;
  customer_id: number;
  membership_id: number | null;
  status: ClassBookingStatus;
  created_at: string;
  updated_at: string;
  customer_name?: string;
  customer_document?: string | null;
}

export interface ClassSessionOccupancy {
  session_id: number;
  title: string;
  starts_at: string;
  ends_at: string;
  capacity: number;
  booked: number;
  room: string | null;
  professional_name: string | null;
}

function normalizeClassSessionInput(input: ClassSessionInput): {
  title: string;
  professional_id: number | null;
  starts_at: string;
  ends_at: string;
  capacity: number;
  room: string | null;
} {
  const title = input.title.trim();
  if (!title) throw new Error("Poné un nombre a la clase.");
  const starts_at = input.starts_at.trim();
  const ends_at = input.ends_at.trim();
  if (!starts_at || !ends_at) throw new Error("Indicá inicio y fin de la sesión.");
  if (ends_at <= starts_at) throw new Error("El fin tiene que ser después del inicio.");
  const capacity = Math.floor(Number(input.capacity));
  if (!Number.isFinite(capacity) || capacity < 1) {
    throw new Error("El cupo tiene que ser al menos 1.");
  }
  const professional_id =
    input.professional_id != null && Number(input.professional_id) > 0
      ? Math.floor(Number(input.professional_id))
      : null;
  return {
    title,
    professional_id,
    starts_at,
    ends_at,
    capacity,
    room: input.room?.trim() || null,
  };
}

const CLASS_SESSION_SELECT = `
  SELECT s.*,
         wr.name AS professional_name,
         (SELECT COUNT(*) FROM class_bookings b
          WHERE b.session_id = s.id AND b.status IN ${OCCUPYING_STATUSES}) AS booked_count
  FROM class_sessions s
  LEFT JOIN workshop_resources wr ON wr.id = s.professional_id
`;

export async function listClassSessions(opts?: {
  day?: string;
  from?: string;
  to?: string;
  limit?: number;
}): Promise<ClassSession[]> {
  const db = await getDb();
  const limit = opts?.limit ?? 100;
  if (opts?.day) {
    const day = opts.day;
    return db.select<ClassSession[]>(
      `${CLASS_SESSION_SELECT}
       WHERE date(s.starts_at) = date($1)
       ORDER BY s.starts_at ASC, s.id ASC
       LIMIT $2`,
      [day, limit],
    );
  }
  if (opts?.from && opts?.to) {
    return db.select<ClassSession[]>(
      `${CLASS_SESSION_SELECT}
       WHERE s.starts_at >= $1 AND s.starts_at <= $2
       ORDER BY s.starts_at ASC, s.id ASC
       LIMIT $3`,
      [opts.from, opts.to, limit],
    );
  }
  const today = todayYmd();
  return db.select<ClassSession[]>(
    `${CLASS_SESSION_SELECT}
     WHERE date(s.starts_at) >= date($1)
     ORDER BY s.starts_at ASC, s.id ASC
     LIMIT $2`,
    [today, limit],
  );
}

export async function getClassSession(id: number): Promise<ClassSession | null> {
  const db = await getDb();
  const rows = await db.select<ClassSession[]>(
    `${CLASS_SESSION_SELECT} WHERE s.id = $1`,
    [id],
  );
  return rows[0] ?? null;
}

export async function createClassSession(input: ClassSessionInput): Promise<number> {
  const data = normalizeClassSessionInput(input);
  if (data.professional_id != null) {
    const dbCheck = await getDb();
    const pros = await dbCheck.select<{ id: number }[]>(
      `SELECT id FROM workshop_resources WHERE id = $1 AND active = 1`,
      [data.professional_id],
    );
    if (!pros[0]) throw new Error("Ese profesor no está disponible.");
  }
  const db = await getDb();
  const res = await db.execute(
    `INSERT INTO class_sessions (title, professional_id, starts_at, ends_at, capacity, room)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [
      data.title,
      data.professional_id,
      data.starts_at,
      data.ends_at,
      data.capacity,
      data.room,
    ],
  );
  return Number(res.lastInsertId ?? 0);
}

export async function updateClassSession(
  id: number,
  input: ClassSessionInput,
): Promise<void> {
  const data = normalizeClassSessionInput(input);
  const session = await getClassSession(id);
  if (!session) throw new Error("No encontramos esa clase.");
  const occupied = Number(session.booked_count ?? 0);
  if (data.capacity < occupied) {
    throw new Error(
      `Ya hay ${occupied} reservas: el cupo no puede ser menor.`,
    );
  }
  if (data.professional_id != null) {
    const dbCheck = await getDb();
    const pros = await dbCheck.select<{ id: number }[]>(
      `SELECT id FROM workshop_resources WHERE id = $1 AND active = 1`,
      [data.professional_id],
    );
    if (!pros[0]) throw new Error("Ese profesor no está disponible.");
  }
  const db = await getDb();
  await db.execute(
    `UPDATE class_sessions
     SET title = $1, professional_id = $2, starts_at = $3, ends_at = $4,
         capacity = $5, room = $6, updated_at = datetime('now','localtime')
     WHERE id = $7`,
    [
      data.title,
      data.professional_id,
      data.starts_at,
      data.ends_at,
      data.capacity,
      data.room,
      id,
    ],
  );
}

export async function deleteClassSession(id: number): Promise<void> {
  const session = await getClassSession(id);
  if (!session) throw new Error("No encontramos esa clase.");
  if (Number(session.booked_count ?? 0) > 0) {
    throw new Error("Hay reservas activas. Cancelalas antes de borrar la clase.");
  }
  const db = await getDb();
  await withImmediateTransaction(async () => {
    await db.execute(`DELETE FROM class_bookings WHERE session_id = $1`, [id]);
    await db.execute(`DELETE FROM class_sessions WHERE id = $1`, [id]);
  });
}

export async function listClassBookings(sessionId: number): Promise<ClassBooking[]> {
  const db = await getDb();
  return db.select<ClassBooking[]>(
    `SELECT b.*,
            c.name AS customer_name,
            c.document AS customer_document
     FROM class_bookings b
     JOIN customers c ON c.id = b.customer_id
     WHERE b.session_id = $1
     ORDER BY
       CASE b.status
         WHEN 'booked' THEN 0
         WHEN 'attended' THEN 1
         WHEN 'no_show' THEN 2
         ELSE 3
       END,
       b.created_at ASC`,
    [sessionId],
  );
}

async function countOccupyingBookings(sessionId: number): Promise<number> {
  const db = await getDb();
  const rows = await db.select<{ n: number }[]>(
    `SELECT COUNT(*) AS n FROM class_bookings
     WHERE session_id = $1 AND status IN ${OCCUPYING_STATUSES}`,
    [sessionId],
  );
  return Number(rows[0]?.n ?? 0);
}

/**
 * Reserva un socio en la sesión. Ocupa cupo; no descuenta crédito de pack (Y0 §4.3).
 * Requiere semáforo verde o amarillo (misma regla que check-in).
 */
export async function bookClassSession(input: {
  sessionId: number;
  customerId: number;
}): Promise<number> {
  const session = await getClassSession(input.sessionId);
  if (!session) throw new Error("No encontramos esa clase.");

  const access = await evaluateGymAccess(input.customerId);
  if (access.light === "rojo") {
    throw new Error(access.reason || "El socio no puede reservar ahora.");
  }

  const db = await getDb();
  const existing = await db.select<ClassBooking[]>(
    `SELECT * FROM class_bookings
     WHERE session_id = $1 AND customer_id = $2
       AND status IN ('booked', 'attended')
     LIMIT 1`,
    [input.sessionId, input.customerId],
  );
  if (existing[0]) throw new Error("Ese socio ya está anotado en esta clase.");

  const occupied = await countOccupyingBookings(input.sessionId);
  if (occupied >= session.capacity) {
    throw new Error("No hay cupo en esta clase.");
  }

  const cancelled = await db.select<ClassBooking[]>(
    `SELECT * FROM class_bookings
     WHERE session_id = $1 AND customer_id = $2 AND status IN ('cancelled', 'no_show')
     ORDER BY id DESC LIMIT 1`,
    [input.sessionId, input.customerId],
  );

  if (cancelled[0]) {
    await db.execute(
      `UPDATE class_bookings
       SET status = 'booked', membership_id = $1, updated_at = datetime('now','localtime')
       WHERE id = $2`,
      [access.membership?.id ?? null, cancelled[0].id],
    );
    return cancelled[0].id;
  }

  const res = await db.execute(
    `INSERT INTO class_bookings (session_id, customer_id, membership_id, status)
     VALUES ($1, $2, $3, 'booked')`,
    [input.sessionId, input.customerId, access.membership?.id ?? null],
  );
  return Number(res.lastInsertId ?? 0);
}

/** Cancela una reserva y libera cupo. No toca créditos. */
export async function cancelClassBooking(bookingId: number): Promise<void> {
  const db = await getDb();
  const rows = await db.select<ClassBooking[]>(
    `SELECT * FROM class_bookings WHERE id = $1`,
    [bookingId],
  );
  const booking = rows[0];
  if (!booking) throw new Error("No encontramos esa reserva.");
  if (booking.status === "cancelled") return;
  if (booking.status === "attended") {
    throw new Error("Ya marcaste asistencia: no se puede cancelar.");
  }
  await db.execute(
    `UPDATE class_bookings
     SET status = 'cancelled', updated_at = datetime('now','localtime')
     WHERE id = $1`,
    [bookingId],
  );
}

/**
 * Marca asistencia. Si el plan es pack, descuenta 1 crédito (Y0 §4.3).
 */
export async function markClassBookingAttended(bookingId: number): Promise<void> {
  const db = await getDb();
  await withImmediateTransaction(async () => {
    const rows = await db.select<ClassBooking[]>(
      `SELECT * FROM class_bookings WHERE id = $1`,
      [bookingId],
    );
    const booking = rows[0];
    if (!booking) throw new Error("No encontramos esa reserva.");
    if (booking.status === "attended") return;
    if (booking.status === "cancelled") {
      throw new Error("Esa reserva está cancelada.");
    }

    let membershipId = booking.membership_id;
    if (membershipId == null) {
      const m = await getActiveMembershipForCustomer(booking.customer_id);
      membershipId = m?.id ?? null;
    }

    if (membershipId != null) {
      const memRows = await db.select<Membership[]>(
        `${MEMBERSHIP_SELECT} WHERE m.id = $1`,
        [membershipId],
      );
      const membership = memRows[0];
      if (
        membership?.plan_kind === "pack" &&
        membership.credits_remaining != null
      ) {
        if (membership.credits_remaining <= 0) {
          throw new Error("Sin créditos de clase para marcar asistencia.");
        }
        await db.execute(
          `UPDATE memberships
           SET credits_remaining = credits_remaining - 1,
               updated_at = datetime('now','localtime')
           WHERE id = $1 AND credits_remaining > 0`,
          [membershipId],
        );
      }
    }

    await db.execute(
      `UPDATE class_bookings
       SET status = 'attended',
           membership_id = COALESCE($1, membership_id),
           updated_at = datetime('now','localtime')
       WHERE id = $2`,
      [membershipId, bookingId],
    );
  });
}

/** No-show: libera cupo sin gastar crédito. */
export async function markClassBookingNoShow(bookingId: number): Promise<void> {
  const db = await getDb();
  const rows = await db.select<ClassBooking[]>(
    `SELECT * FROM class_bookings WHERE id = $1`,
    [bookingId],
  );
  const booking = rows[0];
  if (!booking) throw new Error("No encontramos esa reserva.");
  if (booking.status === "attended") {
    throw new Error("Ya marcaste asistencia.");
  }
  if (booking.status === "cancelled" || booking.status === "no_show") return;
  await db.execute(
    `UPDATE class_bookings
     SET status = 'no_show', updated_at = datetime('now','localtime')
     WHERE id = $1`,
    [bookingId],
  );
}

/** Ocupación del día para Inicio (reporte liviano). */
export async function listClassOccupancyToday(): Promise<ClassSessionOccupancy[]> {
  const db = await getDb();
  const today = todayYmd();
  return db.select<ClassSessionOccupancy[]>(
    `SELECT s.id AS session_id,
            s.title,
            s.starts_at,
            s.ends_at,
            s.capacity,
            s.room,
            wr.name AS professional_name,
            (SELECT COUNT(*) FROM class_bookings b
             WHERE b.session_id = s.id AND b.status IN ${OCCUPYING_STATUSES}) AS booked
     FROM class_sessions s
     LEFT JOIN workshop_resources wr ON wr.id = s.professional_id
     WHERE date(s.starts_at) = date($1)
     ORDER BY s.starts_at ASC`,
    [today],
  );
}

/** Fila de deuda de membresía para Reportes (Y0 §7). */
export interface GymDebtRow {
  membership_id: number;
  customer_id: number;
  customer_name: string;
  customer_document: string | null;
  plan_name: string;
  debt_amount: number;
  oldest_due_on: string;
}

/** Membresía activa que vence en N días (detalle de reportes). */
export interface GymExpiringRow {
  membership_id: number;
  customer_id: number;
  customer_name: string;
  customer_document: string | null;
  plan_name: string;
  ends_on: string;
}

export interface GymCheckInSummary {
  total: number;
  ok: number;
  blocked: number;
}

/** Snapshot operativo del gym: activos, vencen 7d, deuda, check-ins hoy, ocupación. */
export interface GymOpsReport {
  activeCount: number;
  expiring: GymExpiringRow[];
  debtors: GymDebtRow[];
  debtTotal: number;
  checkIns: GymCheckInSummary;
  occupancy: ClassSessionOccupancy[];
}

export async function listGymMembershipsWithDebt(
  asOf = todayYmd(),
  limit = 80,
): Promise<GymDebtRow[]> {
  if (!YMD.test(asOf)) return [];
  const db = await getDb();
  return db.select<GymDebtRow[]>(
    `SELECT m.id AS membership_id,
            m.customer_id,
            c.name AS customer_name,
            c.document AS customer_document,
            p.name AS plan_name,
            COALESCE(SUM(ch.amount - ch.paid_amount), 0) AS debt_amount,
            MIN(ch.due_on) AS oldest_due_on
     FROM memberships m
     JOIN customers c ON c.id = m.customer_id
     JOIN membership_plans p ON p.id = m.plan_id
     JOIN membership_charges ch ON ch.membership_id = m.id
     WHERE ch.status IN ('pending', 'partial')
       AND ch.due_on < $1
       AND (ch.amount - ch.paid_amount) > 0.009
     GROUP BY m.id, m.customer_id, c.name, c.document, p.name
     HAVING COALESCE(SUM(ch.amount - ch.paid_amount), 0) > 0.009
     ORDER BY debt_amount DESC, c.name ASC
     LIMIT $2`,
    [asOf, limit],
  );
}

export async function getGymCheckInSummaryToday(): Promise<GymCheckInSummary> {
  const db = await getDb();
  const today = todayYmd();
  const rows = await db.select<{ result: CheckInResult; n: number }[]>(
    `SELECT result, COUNT(*) AS n
     FROM check_ins
     WHERE date(at) = date($1)
     GROUP BY result`,
    [today],
  );
  let total = 0;
  let ok = 0;
  let blocked = 0;
  for (const r of rows) {
    const n = Number(r.n ?? 0);
    total += n;
    if (r.result === "ok") ok += n;
    else blocked += n;
  }
  return { total, ok, blocked };
}

/** Reportes básicos Y1 (Y0 menú Reportes). */
export async function getGymOpsReport(): Promise<GymOpsReport> {
  await expireStaleMemberships();
  const [activeCount, expiringMemberships, debtors, checkIns, occupancy] = await Promise.all([
    countActiveMemberships(),
    listMembershipsExpiringSoon(7),
    listGymMembershipsWithDebt(),
    getGymCheckInSummaryToday(),
    listClassOccupancyToday(),
  ]);
  const expiring: GymExpiringRow[] = expiringMemberships
    .filter((m) => m.ends_on)
    .map((m) => ({
      membership_id: m.id,
      customer_id: m.customer_id,
      customer_name: m.customer_name ?? "Socio",
      customer_document: m.customer_document ?? null,
      plan_name: m.plan_name ?? "Plan",
      ends_on: m.ends_on!,
    }));
  const debtTotal = debtors.reduce((acc, r) => acc + Number(r.debt_amount), 0);
  return {
    activeCount,
    expiring,
    debtors,
    debtTotal,
    checkIns,
    occupancy,
  };
}
