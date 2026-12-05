/**
 * Selftest del flujo taller E2–E7 (helpers puros, sin DB / Tauri).
 * Ejecutar: npx tsx scripts/run-workshop-flow-selftest.ts
 */
import assert from "node:assert/strict";
import {
  composeWorkMetaNotes,
  isChargeableAuth,
  listUnauthorizedBillableSyncIds,
  splitWorkMetaFromNotes,
  upsertItemWorkMeta,
  emptyWorkshopOrderWorkMeta,
  WQ_WORK_MARKER,
} from "../src/lib/workshopWorkMeta";
import {
  extractWorkshopFindings,
  findingAlreadyOnOrder,
} from "../src/lib/workshopFindings";
import {
  deriveWorkshopNextAction,
  buildWorkshopBoardCard,
  boardEntryYmd,
  formatTimeInShop,
} from "../src/lib/workshopBoard";
import {
  emptyWorkshopChecklist,
  parseWorkshopChecklist,
  serializeWorkshopChecklist,
  type WorkshopChecklist,
} from "../src/lib/workshopChecklist";
import {
  buildItemsFromInspectionChecklist,
  reuseLinkedServiceOrderIfAny,
} from "../src/lib/workshopOrderFromInspection";
import type { ServiceOrder } from "../src/types";

function ok(label: string) {
  console.log(`  ✓ ${label}`);
}

console.log("\n=== Workshop flow E2–E7 selftest ===\n");

// --- wq_work_v1 parse / serialize ---
{
  const meta = emptyWorkshopOrderWorkMeta(42);
  const withAuth = upsertItemWorkMeta(meta, "abc123", {
    auth: "recommended",
    work_status: "waiting_auth",
    source: "finding",
    finding_key: "comp:cazoletas",
  });
  const notes = composeWorkMetaNotes("Frenos revisados", withAuth);
  assert.ok(notes?.includes(WQ_WORK_MARKER));
  assert.ok(notes?.includes('"auth":"recommended"'));

  const split = splitWorkMetaFromNotes(notes);
  assert.equal(split.notes, "Frenos revisados");
  assert.equal(split.meta?.v, 1);
  assert.equal(split.meta?.inspection_id, 42);
  assert.equal(split.meta?.items.abc123?.auth, "recommended");
  assert.equal(split.meta?.items.abc123?.finding_key, "comp:cazoletas");

  const round = composeWorkMetaNotes(split.notes, split.meta);
  assert.equal(round, notes);
  ok("wq_work_v1 compose ↔ split round-trip + auth recommended");
}

{
  assert.equal(isChargeableAuth("authorized"), true);
  assert.equal(isChargeableAuth("requested"), true);
  assert.equal(isChargeableAuth("recommended"), false);
  assert.equal(isChargeableAuth("rejected"), false);
  const blocked = listUnauthorizedBillableSyncIds(
    [
      { sync_id: "r1", line_total: 1500 },
      { sync_id: "a1", line_total: 800 },
      { sync_id: "z0", line_total: 0 },
    ],
    {
      v: 1,
      items: {
        r1: { auth: "recommended" },
        a1: { auth: "authorized" },
      },
    },
  );
  assert.deepEqual(blocked, ["r1"]);
  ok("recomendación ≠ autorización cobrable");
}

// --- findings → ítems recommended ---
{
  const checklist: WorkshopChecklist = {
    ...emptyWorkshopChecklist(),
    motivo: "Ruido al frenar",
    pct: { ...emptyWorkshopChecklist().pct, pastillas_freno: 25 },
    bad: { pastillas_freno: true },
    components: { cazoletas: true },
    text: { resortes: "Mal" },
    toggles: { check_engine: true },
  };
  const findings = extractWorkshopFindings(checklist);
  assert.ok(findings.some((f) => f.key === "pct:pastillas_freno"));
  assert.ok(findings.some((f) => f.key === "comp:cazoletas"));
  assert.ok(findings.some((f) => f.key === "text:resortes"));
  assert.ok(findings.some((f) => f.key === "toggle:check_engine"));
  assert.ok(!findings.some((f) => f.key.startsWith("pct:amortiguadores")));
  ok("extractWorkshopFindings detecta fallas (no OK)");

  const sided: WorkshopChecklist = {
    ...emptyWorkshopChecklist(),
    components: {
      cazoletas_izq: true,
      cazoletas: true,
      rotulas_der: true,
      rotulas: true,
      parrillas_suspension_izq: true,
      parrillas_suspension_der: true,
      parrillas_suspension: true,
    },
  };
  const sidedFindings = extractWorkshopFindings(sided);
  assert.ok(sidedFindings.some((f) => f.key === "comp:cazoletas_izq"));
  assert.ok(!sidedFindings.some((f) => f.key === "comp:cazoletas"));
  assert.ok(sidedFindings.some((f) => f.key === "comp:rotulas_der"));
  assert.ok(sidedFindings.some((f) => f.key === "comp:parrillas_suspension_izq"));
  assert.ok(sidedFindings.some((f) => f.key === "comp:parrillas_suspension_der"));
  assert.ok(
    sidedFindings.some((f) => f.label.toLowerCase().includes("izquierda")),
  );
  ok("extractWorkshopFindings respeta izq/der sin duplicar el flag legacy");

  const built = buildItemsFromInspectionChecklist(
    serializeWorkshopChecklist(checklist),
    null,
    99,
  );
  assert.equal(built.title, "Ruido al frenar");
  assert.equal(built.workMeta.inspection_id, 99);

  const motivoEntries = Object.entries(built.workMeta.items).filter(
    ([, m]) => m.source === "motivo",
  );
  assert.equal(motivoEntries.length, 1);
  assert.equal(motivoEntries[0]![1].auth, "requested");

  const findingEntries = Object.entries(built.workMeta.items).filter(
    ([, m]) => m.source === "finding",
  );
  assert.equal(findingEntries.length, findings.length);
  for (const [, m] of findingEntries) {
    assert.equal(m.auth, "recommended");
    assert.equal(m.work_status, "waiting_auth");
    assert.ok(m.finding_key);
  }
  assert.equal(built.items.length, 1 + findings.length);
  ok("findings → ítems con auth recommended / waiting_auth");

  assert.equal(
    findingAlreadyOnOrder("comp:cazoletas", built.workMeta.items),
    true,
  );
  assert.equal(
    findingAlreadyOnOrder("comp:bieletas", built.workMeta.items),
    false,
  );
  ok("findingAlreadyOnOrder evita duplicar hallazgo en la OT");
}

// --- createServiceOrderFromInspection no duplica ---
{
  assert.equal(
    reuseLinkedServiceOrderIfAny({ service_order_id: null }, null),
    null,
  );
  const reused = reuseLinkedServiceOrderIfAny(
    { service_order_id: 77 },
    { order_number: "OT-2026-0007" },
  );
  assert.deepEqual(reused, {
    orderId: 77,
    created: false,
    orderNumber: "OT-2026-0007",
  });
  const reusedBare = reuseLinkedServiceOrderIfAny(
    { service_order_id: 77 },
    null,
  );
  assert.equal(reusedBare?.created, false);
  assert.equal(reusedBare?.orderId, 77);
  ok("reuseLinkedServiceOrderIfAny: no crea 2ª OT si ya hay vínculo");
}

// --- workshopBoard next_action / buckets ---
{
  assert.equal(deriveWorkshopNextAction("pending", null), "Revisar e iniciar");
  assert.equal(
    deriveWorkshopNextAction("in_progress", null),
    "Continuar reparación",
  );
  assert.equal(
    deriveWorkshopNextAction("waiting_parts", null),
    "Conseguir repuestos",
  );
  assert.equal(deriveWorkshopNextAction("ready", null), "Entregar al cliente");
  assert.equal(
    deriveWorkshopNextAction("pending_sync", null),
    "Esperar sincronización en la PC",
  );

  const waiting = upsertItemWorkMeta(emptyWorkshopOrderWorkMeta(1), "x1", {
    auth: "recommended",
    work_status: "waiting_auth",
  });
  assert.equal(
    deriveWorkshopNextAction("in_progress", waiting),
    "Pedir autorización",
  );

  const parts = upsertItemWorkMeta(emptyWorkshopOrderWorkMeta(1), "x1", {
    auth: "authorized",
    work_status: "waiting_parts",
  });
  assert.equal(
    deriveWorkshopNextAction("in_progress", parts),
    "Conseguir repuestos",
  );

  const repairing = upsertItemWorkMeta(emptyWorkshopOrderWorkMeta(1), "x1", {
    auth: "authorized",
    work_status: "repairing",
  });
  assert.equal(
    deriveWorkshopNextAction("in_progress", repairing),
    "Continuar reparación",
  );

  const pendingLine = upsertItemWorkMeta(emptyWorkshopOrderWorkMeta(1), "x1", {
    auth: "authorized",
    work_status: "pending",
  });
  assert.equal(
    deriveWorkshopNextAction("pending", pendingLine),
    "Iniciar trabajo",
  );
  ok("deriveWorkshopNextAction prioriza work_status / status OT");

  // Kanban buckets (columnas activas del tablero PC)
  const KANBAN = ["pending", "in_progress", "waiting_parts", "ready"] as const;
  const sampleStatuses = [
    "pending",
    "in_progress",
    "waiting_parts",
    "ready",
    "delivered",
    "cancelled",
  ] as const;
  const buckets = Object.fromEntries(KANBAN.map((s) => [s, 0])) as Record<
    (typeof KANBAN)[number],
    number
  >;
  for (const s of sampleStatuses) {
    if ((KANBAN as readonly string[]).includes(s)) {
      buckets[s as (typeof KANBAN)[number]] += 1;
    }
  }
  assert.deepEqual(buckets, {
    pending: 1,
    in_progress: 1,
    waiting_parts: 1,
    ready: 1,
  });
  ok("kanban buckets: solo columnas activas (sin delivered/cancelled)");

  const now = new Date("2026-12-03T18:00:00");
  assert.equal(boardEntryYmd("2026-12-01", "2026-11-30 10:00:00"), "2026-12-01");
  assert.equal(formatTimeInShop("2026-12-03", null, now), "Hoy");
  assert.equal(formatTimeInShop("2026-12-02", null, now), "Desde ayer");

  const card = buildWorkshopBoardCard(
    {
      id: 1,
      order_number: "OT-1",
      status: "in_progress",
      title: "Frenos",
      vehicle_plate: "AB123CD",
      vehicle_brand: "VW",
      vehicle_model: "Gol",
      customer_name: "Ana",
      seller_name: "Luis",
      service_date: "2026-12-03",
      created_at: "2026-12-03 09:00:00",
      notes: composeWorkMetaNotes(null, waiting),
      subject_notes: null,
    } as ServiceOrder,
    now,
  );
  assert.equal(card.plate, "AB123CD");
  assert.equal(card.nextAction, "Pedir autorización");
  assert.equal(card.assignee, "Luis");
  ok("buildWorkshopBoardCard plate / nextAction / assignee");
}

// --- intake preservado al parse/serialize (no borrar extras celular) ---
{
  const withIntake = {
    ...emptyWorkshopChecklist(),
    motivo: "Service",
    intake: { fuel_level: "1/2", damages: "Rayón puerta", work_type: "service" },
  };
  const raw = serializeWorkshopChecklist(withIntake);
  const parsed = parseWorkshopChecklist(raw);
  assert.equal(parsed?.intake?.fuel_level, "1/2");
  assert.equal(parsed?.intake?.damages, "Rayón puerta");
  const again = serializeWorkshopChecklist(parsed!);
  assert.ok(again.includes("Rayón puerta"));
  ok("parseWorkshopChecklist conserva intake al re-guardar");
}

// --- neumáticos / croquis / inventario en checklist_json ---
{
  const withTires = {
    ...emptyWorkshopChecklist(),
    motivo: "Ingreso",
    tires: {
      fl: { pct: 75 as const, faults: ["bordes" as const, "centro" as const] },
      fr: { pct: 100 as const, faults: [] },
    },
    body_marks: [
      { id: "m1", view: "front" as const, x: 0.4, y: 0.3, kind: "rayon" as const },
      { id: "m2", view: "left" as const, x: 0.6, y: 0.5, kind: "golpe" as const, note: "Puerta" },
    ],
    inventory: { items: ["Documentación", "Gato"], notes: "Sin extintor" },
    future_extra: { keep: true },
  };
  const raw = serializeWorkshopChecklist(withTires);
  const parsed = parseWorkshopChecklist(raw);
  assert.equal(parsed?.tires?.fl?.pct, 75);
  assert.ok(parsed?.tires?.fl?.faults.includes("bordes"));
  assert.equal(parsed?.body_marks?.length, 2);
  assert.equal(parsed?.inventory?.items.length, 2);
  assert.ok(String(parsed?.text?.neumaticos || "").includes("DI 75%"));
  assert.ok(String(parsed?.intake?.exterior || "").includes("Frente"));
  assert.equal((parsed as { future_extra?: { keep?: boolean } })?.future_extra?.keep, true);
  ok("parse/serialize conserva tires, body_marks, inventory y extras");
}

console.log("\nWorkshop flow E2–E7 selftest PASS\n");
