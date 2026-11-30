import type { FirstStepsSnapshot, FirstStepsSeenKey } from "../db/firstSteps";
import { rubroExample, type GuideVideoId, type HelpContext } from "../config/helpTopics";

export interface FirstStep {
  id: string;
  title: string;
  detail: string;
  to: string;
  done: boolean;
  video?: GuideVideoId;
  /** Al tocar «Hacerlo» se marca hecho (pasos que no dejan rastro en la base). */
  seenKey?: FirstStepsSeenKey;
  /** Coincide con lo que eligió resolver primero al registrarse. */
  goal?: boolean;
}

const GOAL_STEP: Record<string, string> = {
  cobrar: "venta",
  stock: "catalogo",
  ganancia: "catalogo",
  caja: "caja",
  turnos: "turno",
  facturar: "arca",
};

export function buildFirstSteps(snap: FirstStepsSnapshot, ctx: HelpContext): FirstStep[] {
  const clinic = ctx.rubro.id === "clinica";
  const gym = ctx.rubro.id === "gimnasio";
  const services = ctx.rubro.group === "servicios";
  const sells = ctx.features.pos && !clinic && !gym;
  const example = rubroExample(ctx.rubro.id);
  const steps: FirstStep[] = [];

  if (snap.accountVerified) {
    steps.push({
      id: "cuenta",
      title: "Cuenta creada",
      detail: "Entrás con tu email y contraseña desde cualquier computadora.",
      to: "/",
      done: true,
    });
  }

  if (gym) {
    steps.push({
      id: "gymPlanes",
      title: "Creá un plan del gym",
      detail: "Mensual, semanal o pack de clases. Después asignás socios.",
      to: "/planes-gym",
      done: snap.gymPlans > 0,
    });
    steps.push({
      id: "gymSocios",
      title: "Cargá socios",
      detail: "Nombre y DNI. Desde la ficha imprimís el carnet QR para recepción.",
      to: "/clientes",
      done: snap.gymCustomers > 0,
    });
    steps.push({
      id: "gymMembresias",
      title: "Asigná una membresía",
      detail: "Uní socio + plan y cobrá la cuota. En Inicio ves el semáforo.",
      to: "/membresias",
      done: snap.gymMemberships > 0,
    });
    steps.push({
      id: "gymClases",
      title: "Programá una clase",
      detail: "Cupo, profesor y reservas. Opcional: cargá ejemplos desde Inicio.",
      to: "/clases-gym",
      done: snap.gymSessions > 0,
    });
  } else if (ctx.features.products) {
    steps.push({
      id: "catalogo",
      title: services ? "Cargá tu primer servicio" : "Cargá tu primer producto",
      detail:
        snap.goal === "ganancia"
          ? `Ej: ${example}. Poné también el costo: así ves cuánto ganás.`
          : services
            ? `Ej: ${example}. Con precio y duración.`
            : `Ej: ${example}. Escaneá el código o escribilo a mano.`,
      to: services ? "/productos?vista=servicios" : "/productos?nuevo=1",
      done: snap.ownProducts > 0,
      video: services ? undefined : "producto",
    });
  }

  if (ctx.appointments && services) {
    steps.push({
      id: "profesional",
      title: "Sumá a quien atiende",
      detail: "Cada profesional con su agenda y sus servicios.",
      to: "/admin?section=team",
      done: snap.professionals > 0,
    });
  }

  if (ctx.appointments) {
    steps.push({
      id: "turno",
      title: "Agendá el primer turno",
      detail: "Después compartí tu enlace de walqo.pro para que reserven solos.",
      to: "/turnos/nuevo",
      done: snap.appointments > 0,
    });
  }

  if (sells) {
    steps.push({
      id: "caja",
      title: "Abrí la caja",
      detail: "Contá el efectivo con el que arrancás el día.",
      to: "/caja",
      done: snap.cashSessions > 0,
    });
    steps.push({
      id: "venta",
      title: "Hacé tu primera venta",
      detail: services
        ? "Cobrá un servicio desde el punto de venta o desde el turno."
        : "Sumá productos al ticket y cobrá con F2.",
      to: "/pos",
      done: snap.sales > 0,
      video: services ? undefined : "venta",
    });
  }

  if (ctx.rubro.id === "gastronomia" && snap.tablesEnabled) {
    steps.push({
      id: "mesas",
      title: "Armá el salón",
      detail: "Creá las mesas y ubicáalas en el plano (Plano → Ubicar mesas).",
      to: "/mesas",
      done: snap.diningTables > 0 && snap.diningTablesPlaced > 0,
    });
    steps.push({
      id: "mesasQr",
      title: "Imprimí el QR de cada mesa",
      detail: "Prendé la tienda web y tocá «Imprimir QR» en Mesas.",
      to: "/mesas",
      done: snap.seen.mesasQr === true,
      seenKey: "mesasQr",
    });
    steps.push({
      id: "cocina",
      title: "Dejá lista la cocina",
      detail: "Abrí la pantalla Cocina para ver las comandas nuevas.",
      to: "/cocina",
      done: snap.kitchenEnabled,
    });
  }

  if (snap.teamSize && snap.teamSize !== "solo") {
    steps.push({
      id: "equipo",
      title: "Dale un PIN a cada persona",
      detail: "Así sabés quién vendió y quién abrió la caja.",
      to: "/empleados",
      done: snap.activeUsers > 1,
    });
  }

  if (snap.goal === "facturar" && ctx.features.invoicing && !clinic) {
    steps.push({
      id: "arca",
      title: "Prepará la facturación",
      detail: "Cargá tus datos de ARCA para emitir comprobantes.",
      to: "/admin?section=arca",
      done: snap.seen.arca === true,
      seenKey: "arca",
    });
  }

  if (!clinic && import.meta.env.MODE !== "web") {
    steps.push({
      id: "celular",
      title: "Tu negocio en el celular",
      detail: "Ventas del día y stock, sin estar en el local.",
      to: "/admin?section=owner-portal",
      done: snap.seen.celular === true,
      seenKey: "celular",
    });
  }

  const goalId = GOAL_STEP[snap.goal];
  for (const s of steps) {
    if (s.id === goalId) s.goal = true;
  }

  const rank = (s: FirstStep) => (s.done ? 2 : s.goal ? 0 : 1);
  return steps
    .map((s, i) => ({ s, i }))
    .sort((a, b) => rank(a.s) - rank(b.s) || a.i - b.i)
    .map(({ s }) => s);
}
