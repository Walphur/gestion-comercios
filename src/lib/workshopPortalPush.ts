import { invoke } from "@tauri-apps/api/core";
import { getSetting, setSetting } from "../db/settings";
import {
  buildWorkshopPortalVehicles,
  workshopSlugify,
  type WorkshopPortalVehicle,
} from "../db/workshopPortalData";
import { normalizeShareCode } from "./vehicleShareCode";
import { getBusinessLogoDataUrl } from "./brandingApi";
import { getConnectionStatus } from "./tauri";

const PUSH_INTERVAL_MS = 3 * 60 * 1000;
const PUSH_AFTER_ORDER_MS = 12 * 1000;
const TARGET_MAX_SNAPSHOT_BYTES = 540_000;

export const WORKSHOP_PORTAL_ENABLED_KEY = "workshop_portal_enabled";
export const WORKSHOP_PORTAL_SLUG_KEY = "workshop_portal_slug";
export const WORKSHOP_PORTAL_LAST_PUSH_AT_KEY = "workshop_portal_last_push_at";
export const WORKSHOP_PORTAL_LAST_ERROR_KEY = "workshop_portal_last_error";

export const WORKSHOP_PORTAL_PUBLIC_BASE = "https://walqo.pro/taller/";

export interface WorkshopPortalStatus {
  enabled: boolean;
  slug: string;
  lastPushAt: string | null;
  lastError: string | null;
}

export function workshopPortalUrl(slug: string): string {
  const s = workshopSlugify(slug);
  return `${WORKSHOP_PORTAL_PUBLIC_BASE}?t=${encodeURIComponent(s)}`;
}

export function workshopVehiclePortalUrl(
  slug: string,
  plate: string,
  shareCode: string,
): string {
  const s = workshopSlugify(slug);
  const p = plate.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const k = normalizeShareCode(shareCode);
  return `${WORKSHOP_PORTAL_PUBLIC_BASE}?t=${encodeURIComponent(s)}&p=${encodeURIComponent(p)}&k=${encodeURIComponent(k)}`;
}

export async function getWorkshopPortalStatus(): Promise<WorkshopPortalStatus> {
  const [enabled, slugRaw, lastPushAt, lastError, businessName] = await Promise.all([
    getSetting(WORKSHOP_PORTAL_ENABLED_KEY),
    getSetting(WORKSHOP_PORTAL_SLUG_KEY),
    getSetting(WORKSHOP_PORTAL_LAST_PUSH_AT_KEY),
    getSetting(WORKSHOP_PORTAL_LAST_ERROR_KEY),
    getSetting("business_name"),
  ]);
  const fallbackSlug = workshopSlugify(businessName?.trim() || "taller");
  return {
    enabled: enabled === "1",
    slug: workshopSlugify(slugRaw?.trim() || fallbackSlug),
    lastPushAt: lastPushAt?.trim() || null,
    lastError: lastError?.trim() || null,
  };
}

export async function setWorkshopPortalEnabled(enabled: boolean): Promise<void> {
  await setSetting(WORKSHOP_PORTAL_ENABLED_KEY, enabled ? "1" : "0");
  if (!enabled) {
    await setSetting(WORKSHOP_PORTAL_LAST_ERROR_KEY, "");
  }
}

export async function setWorkshopPortalSlug(slug: string): Promise<string> {
  const normalized = workshopSlugify(slug);
  await setSetting(WORKSHOP_PORTAL_SLUG_KEY, normalized);
  return normalized;
}

function byteSize(obj: unknown): number {
  return new TextEncoder().encode(JSON.stringify(obj)).length;
}

function fitSnapshotToBudget(snapshot: {
  business_name: string;
  workshop_slug: string;
  logo_data_url?: string | null;
  vehicles: WorkshopPortalVehicle[];
  pushed_at: string;
}) {
  if (byteSize(snapshot) <= TARGET_MAX_SNAPSHOT_BYTES) return snapshot;

  // Recorta progresivamente la profundidad de historial para mantenerse bajo 600 KB.
  const tiers: [number, number][] = [
    [30, 12],
    [15, 6],
    [8, 4],
    [4, 2],
  ];

  let current = snapshot;
  for (const [maxOrders, maxInspections] of tiers) {
    current = {
      ...current,
      vehicles: current.vehicles.map((v) => ({
        ...v,
        orders: v.orders.slice(0, maxOrders),
        inspections: v.inspections.slice(0, maxInspections),
      })),
    };
    if (byteSize(current) <= TARGET_MAX_SNAPSHOT_BYTES) return current;
  }

  if (current.logo_data_url) {
    current = { ...current, logo_data_url: null };
  }
  return current;
}

export async function buildWorkshopPortalSnapshot(): Promise<{
  business_name: string;
  workshop_slug: string;
  logo_data_url?: string | null;
  vehicles: WorkshopPortalVehicle[];
  pushed_at: string;
}> {
  const [businessName, slugSetting, vehicles, logoDataUrl] = await Promise.all([
    getSetting("business_name"),
    getSetting(WORKSHOP_PORTAL_SLUG_KEY),
    buildWorkshopPortalVehicles(),
    getBusinessLogoDataUrl(),
  ]);
  const workshop_slug = workshopSlugify(
    slugSetting?.trim() || businessName?.trim() || "taller",
  );
  return fitSnapshotToBudget({
    business_name: businessName?.trim() || "Taller",
    workshop_slug,
    logo_data_url: logoDataUrl,
    vehicles,
    pushed_at: new Date().toISOString(),
  });
}

function friendlyPushError(raw: string): string {
  const msg = raw.trim();
  if (!msg) return "No se pudo subir el historial.";
  if (/failed to fetch|networkerror|network request failed/i.test(msg)) {
    return "Sin internet o el servidor no responde. Revisá la conexión e intentá de nuevo.";
  }
  return msg;
}

export async function pushWorkshopPortalSnapshot(): Promise<string | null> {
  try {
    const snapshot = await buildWorkshopPortalSnapshot();
    await invoke("workshop_portal_push", { snapshot });
    const now = new Date().toISOString();
    await setSetting(WORKSHOP_PORTAL_LAST_PUSH_AT_KEY, now);
    await setSetting(WORKSHOP_PORTAL_LAST_ERROR_KEY, "");
    return null;
  } catch (e) {
    const raw =
      typeof e === "string"
        ? e
        : e instanceof Error
          ? e.message
          : "No se pudo subir el historial.";
    const msg = friendlyPushError(raw);
    await setSetting(WORKSHOP_PORTAL_LAST_ERROR_KEY, msg);
    return msg;
  }
}

export async function maybePushWorkshopPortal(): Promise<void> {
  try {
    const enabled = (await getSetting(WORKSHOP_PORTAL_ENABLED_KEY)) === "1";
    if (!enabled) return;
    const conn = await getConnectionStatus().catch(() => ({ online: false }));
    if (!conn.online) return;
    await pushWorkshopPortalSnapshot();
  } catch {
    /* timer de fondo */
  }
}

let timerId: number | null = null;
let orderPushTimer: number | null = null;

export function startWorkshopPortalPushLoop(): void {
  if (typeof window === "undefined") return;
  if (timerId != null) return;
  void maybePushWorkshopPortal();
  timerId = window.setInterval(() => {
    void maybePushWorkshopPortal();
  }, PUSH_INTERVAL_MS);
}

export function scheduleWorkshopPortalPush(): void {
  if (typeof window === "undefined") return;
  if (orderPushTimer != null) window.clearTimeout(orderPushTimer);
  orderPushTimer = window.setTimeout(() => {
    orderPushTimer = null;
    void maybePushWorkshopPortal();
  }, PUSH_AFTER_ORDER_MS);
}
