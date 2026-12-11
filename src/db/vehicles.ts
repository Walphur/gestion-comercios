import type { CustomerInput, Vehicle, VehicleInput } from "../types";
import { notifyWorkshopSync } from "../lib/workshopSync";
import { generateVehicleShareCode, normalizeShareCode } from "../lib/vehicleShareCode";
import { createCustomer } from "./customers";
import { getDb } from "./index";
import { withImmediateTransaction } from "./tx";

const VEHICLE_SELECT = `v.*, c.name AS customer_name`;

const VEHICLE_FROM = `FROM vehicles v LEFT JOIN customers c ON c.id = v.customer_id`;

export async function listVehicles(customerId?: number | null): Promise<Vehicle[]> {
  const db = await getDb();
  if (customerId != null) {
    return db.select<Vehicle[]>(
      `SELECT ${VEHICLE_SELECT} ${VEHICLE_FROM}
       WHERE v.active = 1 AND v.customer_id = $1
       ORDER BY v.plate`,
      [customerId],
    );
  }
  return db.select<Vehicle[]>(
    `SELECT ${VEHICLE_SELECT} ${VEHICLE_FROM}
     WHERE v.active = 1
     ORDER BY v.plate
     LIMIT 500`,
  );
}

export async function listVehiclesWithoutCustomer(): Promise<Vehicle[]> {
  const db = await getDb();
  return db.select<Vehicle[]>(
    `SELECT ${VEHICLE_SELECT} ${VEHICLE_FROM}
     WHERE v.active = 1 AND v.customer_id IS NULL
     ORDER BY v.plate
     LIMIT 500`,
  );
}

export async function getVehicle(id: number): Promise<Vehicle | null> {
  const db = await getDb();
  const rows = await db.select<Vehicle[]>(
    `SELECT ${VEHICLE_SELECT} ${VEHICLE_FROM} WHERE v.id = $1`,
    [id],
  );
  return rows[0] ?? null;
}

export function normalizePlate(plate: string): string {
  return plate.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export async function findVehicleByPlate(plate: string): Promise<Vehicle | null> {
  const key = normalizePlate(plate);
  if (key.length < 5) return null;
  const db = await getDb();
  const rows = await db.select<Vehicle[]>(
    `SELECT ${VEHICLE_SELECT} ${VEHICLE_FROM} WHERE v.active = 1`,
  );
  return rows.find((row) => normalizePlate(row.plate) === key) ?? null;
}

export async function createVehicle(input: VehicleInput): Promise<number> {
  const plate = input.plate.trim().toUpperCase();
  if (!plate) throw new Error("Indicá la patente del vehículo.");
  const db = await getDb();
  const shareCode = generateVehicleShareCode();
  const res = await db.execute(
    `INSERT INTO vehicles
       (customer_id, plate, kind, brand, model, year, odometer_km, notes, share_code)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    [
      input.customer_id,
      plate,
      input.kind?.trim() || null,
      input.brand?.trim() || null,
      input.model?.trim() || null,
      input.year ?? null,
      input.odometer_km ?? null,
      input.notes?.trim() || null,
      shareCode,
    ],
  );
  const id = res.lastInsertId as number;
  void notifyWorkshopSync("vehicle", id);
  return id;
}

/** Garantiza que el vehículo tenga un share_code y lo devuelve. */
export async function ensureVehicleShareCode(vehicleId: number): Promise<string> {
  const db = await getDb();
  const rows = await db.select<{ share_code: string | null }[]>(
    `SELECT share_code FROM vehicles WHERE id = $1`,
    [vehicleId],
  );
  const existing = normalizeShareCode(rows[0]?.share_code);
  if (existing.length >= 6) return existing;
  const code = generateVehicleShareCode();
  await db.execute(
    `UPDATE vehicles SET share_code = $1 WHERE id = $2 AND (share_code IS NULL OR TRIM(share_code) = '')`,
    [code, vehicleId],
  );
  const after = await db.select<{ share_code: string | null }[]>(
    `SELECT share_code FROM vehicles WHERE id = $1`,
    [vehicleId],
  );
  return normalizeShareCode(after[0]?.share_code) || code;
}

/** Backfill de share_code para vehículos existentes que todavía no tienen código. */
export async function backfillVehicleShareCodes(): Promise<number> {
  const db = await getDb();
  const missing = await db.select<{ id: number }[]>(
    `SELECT id FROM vehicles WHERE share_code IS NULL OR TRIM(share_code) = ''`,
  );
  for (const row of missing) {
    const code = generateVehicleShareCode();
    await db.execute(
      `UPDATE vehicles SET share_code = $1 WHERE id = $2 AND (share_code IS NULL OR TRIM(share_code) = '')`,
      [code, row.id],
    );
  }
  return missing.length;
}

/** Alta del cliente y, si viene, su vehículo, en una sola transacción. */
export async function createCustomerWithVehicle(
  customer: CustomerInput,
  vehicle: Omit<VehicleInput, "customer_id"> | null,
): Promise<number> {
  return withImmediateTransaction(async () => {
    if (vehicle && (await findVehicleByPlate(vehicle.plate))) {
      throw new Error("Esa patente ya está registrada.");
    }
    const id = await createCustomer(customer);
    if (vehicle) await createVehicle({ ...vehicle, customer_id: id });
    return id;
  });
}

export async function updateVehicle(id: number, input: VehicleInput): Promise<void> {
  const plate = input.plate.trim().toUpperCase();
  if (!plate) throw new Error("Indicá la patente del vehículo.");
  const db = await getDb();
  await db.execute(
    `UPDATE vehicles SET
       customer_id=$1, plate=$2, kind=$3, brand=$4, model=$5, year=$6,
       odometer_km=$7, notes=$8,
       updated_at=datetime('now','localtime')
     WHERE id=$9`,
    [
      input.customer_id,
      plate,
      input.kind?.trim() || null,
      input.brand?.trim() || null,
      input.model?.trim() || null,
      input.year ?? null,
      input.odometer_km ?? null,
      input.notes?.trim() || null,
      id,
    ],
  );
  void notifyWorkshopSync("vehicle", id);
}

export interface VehicleHistory {
  appointments: { id: number; title: string; starts_at: string; status: string }[];
  quotes: { id: number; quote_number: string; status: string; total: number; created_at: string }[];
  orders: { id: number; order_number: string; title: string; status: string; total: number; created_at: string }[];
}

export async function getVehicleHistory(vehicleId: number): Promise<VehicleHistory> {
  const db = await getDb();
  const [appointments, quotes, orders] = await Promise.all([
    db.select<VehicleHistory["appointments"]>(
      `SELECT id, title, starts_at, status FROM appointments
       WHERE vehicle_id = $1 ORDER BY starts_at DESC LIMIT 20`,
      [vehicleId],
    ),
    db.select<VehicleHistory["quotes"]>(
      `SELECT id, quote_number, status, total, created_at FROM quotes
       WHERE vehicle_id = $1 ORDER BY id DESC LIMIT 20`,
      [vehicleId],
    ),
    db.select<VehicleHistory["orders"]>(
      `SELECT id, order_number, title, status, total, created_at FROM service_orders
       WHERE vehicle_id = $1 ORDER BY id DESC LIMIT 20`,
      [vehicleId],
    ),
  ]);
  return { appointments, quotes, orders };
}
