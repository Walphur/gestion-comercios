import QRCode from "qrcode";
import type { ServiceOrder, ServiceOrderItem, VehicleInspection } from "../../types";
import { loadPrintBranding } from "../../config/printBranding";
import { formatDateShort, formatMoney, formatQty } from "../format";
import { formatWarrantyMonthsLabel } from "../productWarranty";
import { formatVehicleLabel } from "../vehicleFormat";
import { printHtml, escapeHtml } from "../printHtml";
import { buildPrintFooter, buildPrintHeader } from "./printLayout";
import { splitWorkMetaFromNotes } from "../workshopWorkMeta";

const STATUS: Record<string, string> = {
  pending: "Pendiente",
  in_progress: "En reparación",
  waiting_parts: "Espera repuestos",
  ready: "Lista",
  delivered: "Entregada",
  cancelled: "Cancelada",
};

/** Quita el sufijo «(mano de obra)» del nombre impreso (cliente no lo quiere en el papel). */
function printItemLabel(name: string): string {
  return name
    .replace(/\s*\(\s*mano de obra\s*\)\s*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

function splitUniqueLines(text: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const clean = raw.replace(/\s+/g, " ").trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
  }
  return out;
}

function renderNotesSection(lines: string[]): string {
  if (!lines.length) return "";
  const itemsHtml = lines.map((line) => `<p class="so-note-line">${escapeHtml(line)}</p>`).join("");
  return `<div class="notes so-notes">
    <strong>Observaciones</strong>
    <div class="so-notes-body">${itemsHtml}</div>
  </div>`;
}

export interface ServiceOrderPortalAccess {
  url: string;
  plate: string;
  shareCode: string;
}

function renderPortalQrSection(
  access: ServiceOrderPortalAccess | null | undefined,
  qrDataUrl: string | null,
): string {
  if (!access || !qrDataUrl) return "";
  const plateClean = access.plate.trim().toUpperCase();
  const codeClean = access.shareCode.trim().toUpperCase();
  return `<div class="so-portal-card">
    <img class="so-portal-qr" src="${qrDataUrl}" alt="QR historial del vehículo ${escapeHtml(plateClean)}" />
    <div class="so-portal-info">
      <div class="so-portal-title">Historia clínica del vehículo</div>
      <p class="so-portal-desc">Escaneá el QR para ver el peritaje completo (qué estaba sano y qué requiere revisión) y los trabajos del vehículo, o ingresá en <strong>walqo.pro/taller</strong> con estos datos:</p>
      <div class="so-portal-creds">
        <div class="so-portal-cred">
          <span class="so-portal-cred-label">Patente</span>
          <span class="so-portal-cred-value">${escapeHtml(plateClean)}</span>
        </div>
        <div class="so-portal-cred">
          <span class="so-portal-cred-label">Código</span>
          <span class="so-portal-cred-value so-portal-code">${escapeHtml(codeClean)}</span>
        </div>
      </div>
    </div>
  </div>`;
}

export async function printServiceOrderDocument(
  businessName: string,
  currency: string,
  order: ServiceOrder,
  items: ServiceOrderItem[],
  inspection?: VehicleInspection | null,
  portalAccess?: ServiceOrderPortalAccess | null,
): Promise<void> {
  const branding = await loadPrintBranding(businessName);
  let qrDataUrl: string | null = null;
  if (portalAccess?.url && portalAccess.shareCode) {
    try {
      qrDataUrl = await QRCode.toDataURL(portalAccess.url, {
        width: 220,
        margin: 1,
        errorCorrectionLevel: "M",
        color: { dark: "#0f172a", light: "#ffffff" },
      });
    } catch {
      qrDataUrl = null;
    }
  }

  const isWorkshopOrder = order.vehicle_id != null || inspection != null;

  const vehicle =
    order.vehicle_plate != null
      ? formatVehicleLabel({
          plate: order.vehicle_plate,
          brand: order.vehicle_brand,
          model: order.vehicle_model,
        })
      : order.subject_notes;

  const rows = items
    .map((it) => {
      const label = printItemLabel(it.name);
      const warranty =
        !it.is_labor && it.warranty_months != null && Number(it.warranty_months) > 0
          ? formatWarrantyMonthsLabel(Number(it.warranty_months))
          : null;
      return `<tr>
        <td>${escapeHtml(label)}${
          warranty
            ? `<div class="so-item-warranty">${escapeHtml(warranty)}</div>`
            : ""
        }</td>
        <td class="num">${formatQty(it.qty)}</td>
        <td class="num">${formatMoney(it.unit_price, currency)}</td>
        <td class="num">${formatMoney(it.line_total, currency)}</td>
      </tr>`;
    })
    .join("");

  const discountLine =
    order.discount_pct > 0 ? `<p>Descuento global: ${order.discount_pct}%</p>` : "";

  const header = buildPrintHeader(branding, [
    `Orden de servicio ${order.order_number} · ${STATUS[order.status] ?? order.status}`,
    `Fecha del trabajo: ${formatDateShort(order.service_date ?? order.created_at)}`,
  ]);

  // En taller el PDF de la OT lleva solo QR, datos básicos y la tabla de trabajos/valores.
  // El detalle del peritaje vive en el portal QR (y en la impresión individual del peritaje).
  const humanNotes = splitWorkMetaFromNotes(order.notes).notes.trim();
  const nonWorkshopNoteLines = !isWorkshopOrder && humanNotes ? splitUniqueLines(humanNotes) : [];

  const body = `
    ${header}
    ${renderPortalQrSection(portalAccess, qrDataUrl)}
    <div class="so-meta-grid">
      <div class="so-meta-item">
        <span class="so-meta-label">Trabajo</span>
        <span class="so-meta-value">${escapeHtml(order.title)}</span>
      </div>
      <div class="so-meta-item">
        <span class="so-meta-label">Cliente</span>
        <span class="so-meta-value">${escapeHtml(order.customer_name ?? "—")}</span>
      </div>
      ${
        vehicle
          ? `<div class="so-meta-item">
              <span class="so-meta-label">${isWorkshopOrder ? "Vehículo" : "Equipo / detalle"}</span>
              <span class="so-meta-value">${escapeHtml(vehicle)}</span>
            </div>`
          : ""
      }
      ${
        order.odometer_km != null
          ? `<div class="so-meta-item">
              <span class="so-meta-label">Kilometraje</span>
              <span class="so-meta-value">${order.odometer_km.toLocaleString("es-AR")} km</span>
            </div>`
          : ""
      }
    </div>
    <table class="so-items-table">
      <thead>
        <tr>
          <th>Ítem</th>
          <th class="num">Cant.</th>
          <th class="num">Precio</th>
          <th class="num">Subtotal</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="totals so-totals">
      <p>Subtotal: ${formatMoney(order.subtotal, currency)}</p>
      ${discountLine}
      <p class="grand">Total: ${formatMoney(order.total, currency)}</p>
    </div>
    ${renderNotesSection(nonWorkshopNoteLines)}
    ${buildPrintFooter(branding)}
  `;

  printHtml(
    `OT ${order.order_number}`,
    body,
    `body { font-size: 13.5px !important; }
     .print-meta p { font-size: 12.5px !important; }
     th { font-size: 11px !important; }
     td { font-size: 13px !important; padding: 9px 11px !important; }
     .notes { font-size: 13px !important; }
     .totals .grand { font-size: 19px !important; }
     .muted, .print-contact, .print-footer { font-size: 11.5px !important; }

     .so-items-table thead { display: table-header-group; }
     .so-items-table tbody tr { break-inside: avoid; }
     .so-totals { break-inside: avoid; }

     .so-meta-grid {
       display: grid;
       grid-template-columns: repeat(2, minmax(0, 1fr));
       gap: 8px 16px;
       margin: 10px 0 14px;
       padding: 10px 12px;
       border: 1px solid #e2e8f0;
       border-radius: 8px;
       background: #f8fafc;
       break-inside: avoid;
     }
     .so-meta-item { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
     .so-meta-label {
       font-size: 10.5px;
       font-weight: 700;
       text-transform: uppercase;
       letter-spacing: 0.04em;
       color: #64748b;
     }
     .so-meta-value { font-size: 13px; font-weight: 600; color: #0f172a; }

     .so-notes-body { margin-top: 6px; display: flex; flex-direction: column; gap: 4px; }
     .so-note-line { margin: 0; line-height: 1.45; }
     .so-item-warranty {
       margin-top: 2px;
       font-size: 10.5px;
       font-weight: 600;
       color: #475569;
     }

     .so-portal-card {
       display: flex;
       align-items: center;
       gap: 14px;
       margin: 8px 0 12px;
       padding: 10px 12px;
       border: 1px solid #cbd5e1;
       border-radius: 10px;
       background: #f8fafc;
       break-inside: avoid;
     }
     .so-portal-qr {
       width: 104px;
       height: 104px;
       flex-shrink: 0;
       border-radius: 6px;
       border: 1px solid #e2e8f0;
       background: #ffffff;
       padding: 3px;
     }
     .so-portal-info { min-width: 0; flex: 1; }
     .so-portal-title {
       font-size: 12px;
       font-weight: 800;
       text-transform: uppercase;
       letter-spacing: 0.04em;
       color: #0f172a;
       margin-bottom: 3px;
     }
     .so-portal-desc {
       margin: 0 0 8px;
       font-size: 11.5px;
       line-height: 1.4;
       color: #334155;
     }
     .so-portal-creds {
       display: flex;
       flex-wrap: wrap;
       gap: 10px 18px;
     }
     .so-portal-cred {
       display: flex;
       flex-direction: column;
       gap: 1px;
     }
     .so-portal-cred-label {
       font-size: 10px;
       font-weight: 700;
       text-transform: uppercase;
       letter-spacing: 0.05em;
       color: #64748b;
     }
     .so-portal-cred-value {
       font-size: 15px;
       font-weight: 800;
       color: #0f172a;
       letter-spacing: 0.06em;
     }
     .so-portal-code {
       font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
       font-size: 16px;
       letter-spacing: 0.14em;
     }`,
  );
}
