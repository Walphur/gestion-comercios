import QRCode from "qrcode";
import type { ServiceOrder, ServiceOrderItem, VehicleInspection } from "../../types";
import { loadPrintBranding } from "../../config/printBranding";
import { formatDateShort, formatMoney, formatQty } from "../format";
import { formatWarrantyMonthsLabel } from "../productWarranty";
import { formatVehicleLabel } from "../vehicleFormat";
import { printHtml, escapeHtml } from "../printHtml";
import { buildPrintFooter, buildPrintHeader } from "./printLayout";
import { splitWorkMetaFromNotes } from "../workshopWorkMeta";
import {
  BODY_MARK_KIND_GLYPHS,
  BODY_MARK_KIND_LABELS,
  BODY_MARK_VIEW_LABELS,
  BODY_MARK_VIEWS,
  bodyMarkKindTone,
  checklistSummaryLines,
  parseWorkshopChecklist,
  type BodyMarkKind,
  type WorkshopBodyMark,
} from "../workshopChecklist";
import { BODY_CROQUIS_IMAGES } from "../../components/workshop/bodySvgData";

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

function normalizeLine(line: string): string {
  return line.replace(/\s+/g, " ").trim();
}

/** Divide un bloque de texto en líneas limpias sin duplicados consecutivos/exactos. */
function splitUniqueLines(text: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const clean = normalizeLine(raw);
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
  }
  return out;
}

/**
 * Quita de `humanNotes` cualquier línea o bloque que ya esté incluido en `detailText`,
 * evitando que el resumen de pericia salga repetido en Observaciones.
 */
function deduplicateNotesAgainstDetail(detailText: string, humanNotes: string): string[] {
  const noteLines = splitUniqueLines(humanNotes);
  if (!noteLines.length) return [];
  const detailLines = splitUniqueLines(detailText);
  if (!detailLines.length) return noteLines;

  const detailNormFull = normalizeLine(detailText).toLowerCase();
  const notesNormFull = normalizeLine(humanNotes).toLowerCase();
  if (notesNormFull === detailNormFull) return [];

  const detailSet = new Set(detailLines.map((l) => l.toLowerCase()));
  return noteLines.filter((line) => !detailSet.has(line.toLowerCase()));
}

function renderStructuredDetails(lines: string[]): string {
  if (!lines.length) return "";
  const itemsHtml = lines
    .map((line) => {
      const colonIdx = line.indexOf(":");
      const hasLabel = colonIdx > 0 && colonIdx <= 42 && colonIdx < line.length - 1;
      if (hasLabel) {
        const label = line.slice(0, colonIdx).trim();
        const value = line.slice(colonIdx + 1).trim();
        const isWide = line.length > 68 || value.includes(",");
        return `<div class="so-detail-item${isWide ? " so-detail-item--wide" : ""}">
          <span class="so-detail-label">${escapeHtml(label)}</span>
          <span class="so-detail-value">${escapeHtml(value)}</span>
        </div>`;
      }
      return `<div class="so-detail-item so-detail-item--wide">
        <span class="so-detail-value">${escapeHtml(line)}</span>
      </div>`;
    })
    .join("");

  return `<div class="so-section">
    <div class="so-section-title">Detalle / pericia</div>
    <div class="so-detail-grid">${itemsHtml}</div>
  </div>`;
}

function renderNotesSection(lines: string[]): string {
  if (!lines.length) return "";
  const itemsHtml = lines.map((line) => `<p class="so-note-line">${escapeHtml(line)}</p>`).join("");
  return `<div class="notes so-notes">
    <strong>Observaciones</strong>
    <div class="so-notes-body">${itemsHtml}</div>
  </div>`;
}

function markColorHex(kind: BodyMarkKind): string {
  const tone = bodyMarkKindTone(kind);
  if (tone === "warning") return "#d97706";
  if (tone === "danger") return "#dc2626";
  if (tone === "info") return "#2563eb";
  return "#475569";
}

function renderMarkSvgGlyph(kind: BodyMarkKind): string {
  if (kind === "rayon") {
    return `<text text-anchor="middle" dominant-baseline="central" font-size="15" font-weight="800" fill="currentColor">×</text>`;
  }
  if (kind === "golpe") {
    return `<circle r="5.5" fill="none" stroke="currentColor" stroke-width="2.2" />`;
  }
  if (kind === "abolladura") {
    return `<polygon points="0,-7 7,0 0,7 -7,0" fill="none" stroke="currentColor" stroke-width="2" />`;
  }
  if (kind === "faltante") {
    return `<polygon points="0,-7 6.5,5.5 -6.5,5.5" fill="none" stroke="currentColor" stroke-width="2" />`;
  }
  if (kind === "rotura") {
    return `<g stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M-5.5 0 H5.5" /><path d="M0 -5.5 V5.5" /></g>`;
  }
  return `<rect x="-5" y="-5" width="10" height="10" fill="none" stroke="currentColor" stroke-width="2" />`;
}

function renderCroquisSection(marks: WorkshopBodyMark[]): string {
  if (!marks.length) return "";

  const viewsWithMarks = BODY_MARK_VIEWS.filter((view) => marks.some((m) => m.view === view));
  if (!viewsWithMarks.length) return "";

  const usedKinds = Array.from(new Set(marks.map((m) => m.kind)));
  const legendHtml = usedKinds
    .map(
      (k) =>
        `<span class="so-croquis-legend-item" style="color:${markColorHex(k)}"><strong>${escapeHtml(
          BODY_MARK_KIND_GLYPHS[k],
        )}</strong> ${escapeHtml(BODY_MARK_KIND_LABELS[k])}</span>`,
    )
    .join("");

  const cardsHtml = viewsWithMarks
    .map((view) => {
      const viewMarks = marks.filter((m) => m.view === view);
      const imgHref = BODY_CROQUIS_IMAGES[view];
      const svgMarks = viewMarks
        .map((m) => {
          const x = Number((m.x * 120).toFixed(2));
          const y = Number((m.y * 100).toFixed(2));
          const color = markColorHex(m.kind);
          return `<g transform="translate(${x}, ${y})" style="color:${color}">${renderMarkSvgGlyph(m.kind)}</g>`;
        })
        .join("");

      const markDetails = viewMarks
        .map((m) => {
          const label = `${BODY_MARK_KIND_GLYPHS[m.kind]} ${BODY_MARK_KIND_LABELS[m.kind]}`;
          const note = m.note?.trim() ? `: ${m.note.trim()}` : "";
          return `<li><span style="color:${markColorHex(m.kind)};font-weight:700">${escapeHtml(label)}</span>${escapeHtml(note)}</li>`;
        })
        .join("");

      return `<div class="so-croquis-card">
        <div class="so-croquis-title">${escapeHtml(BODY_MARK_VIEW_LABELS[view])}</div>
        <div class="so-croquis-frame">
          <img class="so-croquis-img" src="${escapeHtml(imgHref)}" alt="Croquis ${escapeHtml(BODY_MARK_VIEW_LABELS[view])}" />
          <svg class="so-croquis-overlay" viewBox="0 0 120 100" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
            ${svgMarks}
          </svg>
        </div>
        <ul class="so-croquis-list">${markDetails}</ul>
      </div>`;
    })
    .join("");

  return `<div class="so-section so-croquis-section">
    <div class="so-section-head">
      <div class="so-section-title">Croquis de carrocería (detalles registrados)</div>
      <div class="so-croquis-legend">${legendHtml}</div>
    </div>
    <div class="so-croquis-grid">${cardsHtml}</div>
  </div>`;
}

function renderChecklistTechSection(
  inspection: VehicleInspection | null | undefined,
): string {
  if (!inspection?.checklist_json?.trim()) return "";
  const checklist = parseWorkshopChecklist(inspection.checklist_json);
  if (!checklist) return "";
  const lines = checklistSummaryLines(checklist);
  if (!lines.length) return "";
  const number = inspection.inspection_number?.trim() || "Peritaje";
  return `<div class="so-section">
    <div class="so-section-head">
      <div class="so-section-title">Revisión técnica · ${escapeHtml(number)}</div>
    </div>
    <ul class="so-tech-list">
      ${lines.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}
    </ul>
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
      <p class="so-portal-desc">Escaneá el QR para ver los trabajos realizados y el detalle técnico de la revisión, o ingresá en <strong>walqo.pro/taller</strong> con estos datos:</p>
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

  const rawDetailText =
    order.subject_notes?.trim() && order.vehicle_id != null ? order.subject_notes.trim() : "";
  const detailLines = rawDetailText ? splitUniqueLines(rawDetailText) : [];
  const humanNotes = splitWorkMetaFromNotes(order.notes).notes.trim();
  const uniqueNoteLines = deduplicateNotesAgainstDetail(rawDetailText, humanNotes);

  const checklist = inspection?.checklist_json
    ? parseWorkshopChecklist(inspection.checklist_json)
    : null;
  const bodyMarks = checklist?.body_marks ?? [];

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
              <span class="so-meta-label">Vehículo</span>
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
    ${renderStructuredDetails(detailLines)}
    ${renderChecklistTechSection(inspection)}
    ${renderCroquisSection(bodyMarks)}
    <table>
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
    <div class="totals">
      <p>Subtotal: ${formatMoney(order.subtotal, currency)}</p>
      ${discountLine}
      <p class="grand">Total: ${formatMoney(order.total, currency)}</p>
    </div>
    ${renderNotesSection(uniqueNoteLines)}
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

     .so-meta-grid {
       display: grid;
       grid-template-columns: repeat(2, minmax(0, 1fr));
       gap: 8px 16px;
       margin: 12px 0 14px;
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

     .so-section {
       margin: 12px 0 14px;
       padding: 10px 12px;
       border: 1px solid #e2e8f0;
       border-radius: 8px;
       break-inside: avoid;
     }
     .so-tech-list {
       margin: 0;
       padding-left: 1.15rem;
       display: grid;
       gap: 4px;
     }
     .so-tech-list li {
       font-size: 12.5px;
       color: #0f172a;
       line-height: 1.35;
     }
     .so-section-head {
       display: flex;
       flex-wrap: wrap;
       align-items: center;
       justify-content: space-between;
       gap: 6px 12px;
       margin-bottom: 8px;
     }
     .so-section-title {
       font-size: 11.5px;
       font-weight: 700;
       text-transform: uppercase;
       letter-spacing: 0.04em;
       color: #334155;
       margin-bottom: 8px;
     }
     .so-section-head .so-section-title { margin-bottom: 0; }

     .so-detail-grid {
       display: grid;
       grid-template-columns: repeat(2, minmax(0, 1fr));
       gap: 6px 14px;
     }
     .so-detail-item {
       display: flex;
       flex-direction: column;
       gap: 1px;
       padding: 4px 0;
       border-bottom: 1px dashed #e2e8f0;
       min-width: 0;
     }
     .so-detail-item--wide { grid-column: 1 / -1; }
     .so-detail-label { font-size: 11px; font-weight: 700; color: #475569; }
     .so-detail-value { font-size: 12.5px; color: #0f172a; line-height: 1.4; }

     .so-croquis-legend {
       display: flex;
       flex-wrap: wrap;
       gap: 8px;
       font-size: 11px;
     }
     .so-croquis-legend-item { display: inline-flex; align-items: center; gap: 3px; }
     .so-croquis-grid {
       display: grid;
       grid-template-columns: repeat(3, minmax(0, 1fr));
       gap: 10px;
     }
     .so-croquis-card {
       border: 1px solid #e2e8f0;
       border-radius: 8px;
       padding: 8px;
       background: #ffffff;
       break-inside: avoid;
     }
     .so-croquis-title {
       font-size: 11px;
       font-weight: 700;
       text-align: center;
       color: #334155;
       margin-bottom: 4px;
     }
     .so-croquis-frame {
       position: relative;
       width: 100%;
       aspect-ratio: 120 / 100;
       overflow: hidden;
       border-radius: 6px;
       background: #f8fafc;
     }
     .so-croquis-img {
       width: 100%;
       height: 100%;
       object-fit: contain;
       display: block;
     }
     .so-croquis-overlay {
       position: absolute;
       inset: 0;
       width: 100%;
       height: 100%;
       pointer-events: none;
     }
     .so-croquis-list {
       list-style: none;
       margin: 6px 0 0;
       padding: 0;
       font-size: 11px;
       line-height: 1.35;
       color: #334155;
     }
     .so-croquis-list li { margin-top: 2px; }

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
       margin: 8px 0 14px;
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
