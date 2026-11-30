/**
 * Datos de ejemplo para el rubro gimnasio (idempotente vía settings.gym_demo_seeded).
 * Respeta FREE_MAX_ACTIVE_MEMBERS (≤15 activos).
 */
import { FREE_MAX_ACTIVE_MEMBERS } from "../config/pricing";
import { shiftYmd, todayYmd } from "../lib/format";
import { createCustomer } from "./customers";
import {
  bookClassSession,
  createClassSession,
  createMembership,
  createMembershipPlan,
  markMembershipChargePaid,
} from "./gym";
import { getDb } from "./index";
import { getSetting, setSetting } from "./settings";
import { createWorkshopResource } from "./workshopResources";

export const GYM_DEMO_SEEDED_SETTING = "gym_demo_seeded";
export const GYM_DEMO_NOTE = "[demo gym]";

export interface GymDemoSeedResult {
  already: boolean;
  plans: number;
  socios: number;
  memberships: number;
  professors: number;
  sessions: number;
  bookings: number;
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function atDay(ymd: string, hour: number, minute = 0): string {
  return `${ymd}T${pad(hour)}:${pad(minute)}:00`;
}

export async function isGymDemoSeeded(): Promise<boolean> {
  return (await getSetting(GYM_DEMO_SEEDED_SETTING).catch(() => null)) === "1";
}

/**
 * Carga planes, socios, membresías, profesores, clases y reservas de demostración.
 * Si ya se cargó, no duplica.
 */
export async function seedGymDemo(): Promise<GymDemoSeedResult> {
  if (await isGymDemoSeeded()) {
    return {
      already: true,
      plans: 0,
      socios: 0,
      memberships: 0,
      professors: 0,
      sessions: 0,
      bookings: 0,
    };
  }

  const today = todayYmd();
  const tomorrow = shiftYmd(today, 1);

  const planMensual = await createMembershipPlan({
    name: "Mensual Full",
    kind: "mensual",
    price: 45000,
    duration_days: 30,
  });
  const planPack = await createMembershipPlan({
    name: "Pack 8 clases",
    kind: "pack",
    price: 28000,
    duration_days: 60,
    class_credits: 8,
  });
  const planSemanal = await createMembershipPlan({
    name: "Semanal",
    kind: "semanal",
    price: 15000,
    duration_days: 7,
  });

  const sociosSpec: {
    name: string;
    document: string;
    phone: string;
    planId: number;
    startsOn: string;
    createCharge: boolean;
    markPaid?: boolean;
    endsOnOverride?: string;
    creditsOverride?: number | null;
  }[] = [
    {
      name: "Ana López",
      document: "30111222",
      phone: "11 5555-0101",
      planId: planMensual,
      startsOn: shiftYmd(today, -5),
      createCharge: true,
      markPaid: true,
    },
    {
      name: "Bruno Díaz",
      document: "28444555",
      phone: "11 5555-0202",
      planId: planMensual,
      startsOn: shiftYmd(today, -12),
      createCharge: true,
      // Deuda: cuota vencida sin pagar
    },
    {
      name: "Carla Ruiz",
      document: "32777888",
      phone: "11 5555-0303",
      planId: planMensual,
      startsOn: shiftYmd(today, -27),
      createCharge: true,
      markPaid: true,
      endsOnOverride: shiftYmd(today, 3), // por vencer
    },
    {
      name: "Diego Pérez",
      document: "25999000",
      phone: "11 5555-0404",
      planId: planPack,
      startsOn: shiftYmd(today, -10),
      createCharge: true,
      markPaid: true,
      creditsOverride: 3,
    },
    {
      name: "Elena Soto",
      document: "35222333",
      phone: "11 5555-0505",
      planId: planSemanal,
      startsOn: shiftYmd(today, -2),
      createCharge: true,
      markPaid: true,
    },
    {
      name: "Facundo Méndez",
      document: "27888999",
      phone: "11 5555-0606",
      planId: planMensual,
      startsOn: today,
      createCharge: true,
      markPaid: true,
    },
    {
      name: "Gisela Torres",
      document: "33444555",
      phone: "11 5555-0707",
      planId: planPack,
      startsOn: shiftYmd(today, -20),
      createCharge: true,
      // Deuda + pack con créditos
      creditsOverride: 5,
    },
  ];

  if (sociosSpec.length > FREE_MAX_ACTIVE_MEMBERS) {
    throw new Error("Los ejemplos del gym superan el tope de socios activos.");
  }

  const customerIds: number[] = [];
  for (const s of sociosSpec) {
    const id = await createCustomer({
      name: s.name,
      document: s.document,
      phone: s.phone,
      notes: GYM_DEMO_NOTE,
      credit_limit: 0,
    });
    customerIds.push(id);
  }

  const membershipIds: number[] = [];
  for (let i = 0; i < sociosSpec.length; i++) {
    const s = sociosSpec[i];
    const mid = await createMembership({
      customerId: customerIds[i],
      planId: s.planId,
      startsOn: s.startsOn,
      createCharge: s.createCharge,
    });
    membershipIds.push(mid);

    if (s.markPaid) {
      const db = await getDb();
      const charges = await db.select<{ id: number }[]>(
        `SELECT id FROM membership_charges
         WHERE membership_id = $1 AND status = 'pending'
         ORDER BY id ASC LIMIT 1`,
        [mid],
      );
      if (charges[0]) await markMembershipChargePaid(charges[0].id);
    }

    if (s.endsOnOverride != null || s.creditsOverride !== undefined) {
      const db = await getDb();
      if (s.endsOnOverride != null && s.creditsOverride !== undefined) {
        await db.execute(
          `UPDATE memberships
           SET ends_on = $1, credits_remaining = $2, updated_at = datetime('now','localtime')
           WHERE id = $3`,
          [s.endsOnOverride, s.creditsOverride, mid],
        );
      } else if (s.endsOnOverride != null) {
        await db.execute(
          `UPDATE memberships
           SET ends_on = $1, updated_at = datetime('now','localtime')
           WHERE id = $2`,
          [s.endsOnOverride, mid],
        );
      } else if (s.creditsOverride !== undefined) {
        await db.execute(
          `UPDATE memberships
           SET credits_remaining = $1, updated_at = datetime('now','localtime')
           WHERE id = $2`,
          [s.creditsOverride, mid],
        );
      }
    }
  }

  const profe1 = await createWorkshopResource({
    name: "María Coach",
    notes: GYM_DEMO_NOTE,
    sort_order: 1,
  });
  const profe2 = await createWorkshopResource({
    name: "Lucas Trainer",
    notes: GYM_DEMO_NOTE,
    sort_order: 2,
  });

  const sessionSpecs = [
    {
      title: "Funcional",
      professional_id: profe1,
      starts_at: atDay(today, 9),
      ends_at: atDay(today, 10),
      capacity: 12,
      room: "Sala A",
    },
    {
      title: "Spinning",
      professional_id: profe2,
      starts_at: atDay(today, 18),
      ends_at: atDay(today, 19),
      capacity: 10,
      room: "Bike",
    },
    {
      title: "Yoga",
      professional_id: profe1,
      starts_at: atDay(tomorrow, 10),
      ends_at: atDay(tomorrow, 11),
      capacity: 15,
      room: "Sala B",
    },
    {
      title: "HIIT",
      professional_id: profe2,
      starts_at: atDay(tomorrow, 19),
      ends_at: atDay(tomorrow, 20),
      capacity: 8,
      room: "Sala A",
    },
  ];

  const sessionIds: number[] = [];
  for (const spec of sessionSpecs) {
    sessionIds.push(await createClassSession(spec));
  }

  // Reservas: socios al día (Ana, Diego, Elena, Facundo) — no los de deuda bloqueante
  let bookings = 0;
  const bookPairs: [number, number][] = [
    [sessionIds[0], customerIds[0]], // Funcional ← Ana
    [sessionIds[0], customerIds[3]], // Funcional ← Diego
    [sessionIds[1], customerIds[4]], // Spinning ← Elena
    [sessionIds[2], customerIds[0]], // Yoga ← Ana
  ];
  for (const [sessionId, customerId] of bookPairs) {
    try {
      await bookClassSession({ sessionId, customerId });
      bookings++;
    } catch {
      /* acceso rojo u otro: seguir con el resto */
    }
  }

  await setSetting(GYM_DEMO_SEEDED_SETTING, "1");

  return {
    already: false,
    plans: 3,
    socios: customerIds.length,
    memberships: membershipIds.length,
    professors: 2,
    sessions: sessionIds.length,
    bookings,
  };
}
