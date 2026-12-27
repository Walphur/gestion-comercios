import { getCreditLabels } from "../config/creditLabels";

const LABELS: Record<string, string> = {
  efectivo: "Efectivo",
  débito: "Débito",
  debito: "Débito",
  crédito: "Crédito",
  credito: "Crédito",
  tarjeta: "Tarjeta",
  transferencia: "Transferencia",
  qr: "QR",
  mercadopago: "Mercado Pago",
  payway: "Payway QR",
  mercado_pago: "Mercado Pago",
  mp: "Mercado Pago",
  cheque: "Cheque",
  sanluisena: "Sanluiseña",
  qr_bna: "QR BNA",
  qr_santander: "QR Santander",
  qr_brubank: "QR Brubank",
  qr_uala: "QR Ualá",
  qr_naranjax: "QR Naranja X",
  fiado: "Fiado",
  cuenta_corriente: "Fiado",
  mixto: "Varios medios",
};

export function formatPaymentMethod(method: string, rubro?: string | null): string {
  const key = method.trim().toLowerCase();
  if (key === "fiado" || key === "cuenta_corriente") {
    return getCreditLabels(rubro).long;
  }
  return LABELS[key] ?? method;
}

/** «Crédito · 3 cuotas» cuando la venta va en cuotas; si no, el medio solo. */
export function formatSalePayment(
  method: string,
  installments?: number | null,
  rubro?: string | null,
  paymentLines?: { payment_method: string; amount: number; installments?: number | null }[] | null,
): string {
  if (paymentLines && paymentLines.length > 1) {
    return paymentLines
      .map((p) => {
        const base = formatPaymentMethod(p.payment_method, rubro);
        const cuotas =
          p.payment_method.trim().toLowerCase() === "crédito" &&
          p.installments != null &&
          p.installments > 1
            ? ` · ${p.installments} cuotas`
            : "";
        return `${base}${cuotas}`;
      })
      .join(" + ");
  }
  const label = formatPaymentMethod(method, rubro);
  const credit = method.trim().toLowerCase() === "crédito";
  return credit && installments != null && installments > 1 ? `${label} · ${installments} cuotas` : label;
}
