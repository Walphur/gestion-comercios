/**
 * F1.3: Eventos de ciclo de vida enviados a license-api /v1/events/track
 *
 * Principios:
 * - Idempotente: (machine_id, event_name, dedup_key) → solo un registro en el servidor
 * - Non-blocking: un fallo de red NO bloquea el POS ni ningún flujo de negocio
 * - Sin PII innecesaria: sin emails, nombres, DNIs, ni importes de ventas individuales
 * - Un solo sistema de tracking: no duplicar con GA4 ni con otro backend
 */

import { getMachineId } from "./license";
import { currentSurfaceModality } from "../config/modality";
import { getSetting, setSetting } from "../db/settings";

const LICENSE_API_URL =
  (import.meta as { env?: { VITE_LICENSE_API_URL?: string } }).env?.VITE_LICENSE_API_URL ||
  "https://gestion-comercios-license.walphur.workers.dev";

export type AppEventName =
  | "registration_completed"
  | "trial_started"
  | "rubro_selected"
  | "business_configured"
  | "products_created"
  | "first_sale_completed"
  | "whatsapp_clicked"
  | "trial_expired"
  | "subscription_activated"
  | "payment_confirmed";

export interface AppEventPayload {
  event_name: AppEventName;
  /** Clave de idempotencia (ej: sale_id para first_sale_completed, "once" para registration_completed). */
  dedup_key?: string;
  rubro?: string;
  app_version?: string;
  properties?: Record<string, string | number | boolean | null>;
}

/** Envía un evento a license-api de forma no bloqueante (fire-and-forget).
 *  Nunca lanza excepción: si falla la red, el evento se pierde silenciosamente. */
export async function trackAppEvent(payload: AppEventPayload): Promise<void> {
  try {
    const machineId = await getMachineId().catch(() => null);
    if (!machineId) return;

    const modality = currentSurfaceModality();

    await fetch(`${LICENSE_API_URL}/v1/events/track`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        ...payload,
        machine_id: machineId,
        modality,
      }),
    });
  } catch {
    // Silencioso: un fallo de tracking nunca bloquea la operación del comercio
  }
}

/** Envía `first_sale_completed` una sola vez por instalación (guarda flag en SQLite local).
 *  Idempotente en el servidor: dedup_key="once" → solo un registro.
 *  Idempotente en el cliente: settings["first_sale_tracked"] = "1" evita envíos duplicados.
 *  NO incluye importes, productos ni datos del cliente.
 *  Non-blocking: nunca lanza excepción ni bloquea el flujo de venta.
 */
export async function maybeTrackFirstSale(rubro: string | null | undefined): Promise<void> {
  try {
    const already = await getSetting("first_sale_tracked").catch(() => null);
    if (already === "1") return;

    // Marcar antes de enviar para evitar condición de carrera
    await setSetting("first_sale_tracked", "1").catch(() => undefined);

    void trackAppEvent({
      event_name: "first_sale_completed",
      dedup_key: "once",
      rubro: rubro || undefined,
    });
  } catch {
    // Silencioso
  }
}

/** Envía `whatsapp_clicked`. No implica venta ni activación. */
export function trackWhatsappClicked(context?: string): void {
  void trackAppEvent({
    event_name: "whatsapp_clicked",
    dedup_key: context || "help",
    properties: context ? { context } : undefined,
  });
}

/** Envía `registration_completed` al verificar la cuenta. Idempotente. */
export function trackRegistrationCompleted(rubro: string | null | undefined): void {
  void trackAppEvent({
    event_name: "registration_completed",
    dedup_key: "once",
    rubro: rubro || undefined,
  });
}
