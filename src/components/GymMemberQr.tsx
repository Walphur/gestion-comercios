import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Button } from "./ui";
import { gymMemberQrPayload } from "../db/gym";
import { printHtml } from "../lib/printHtml";

interface Props {
  customerId: number;
  customerName: string;
  document?: string | null;
  planName?: string | null;
  compact?: boolean;
}

export default function GymMemberQr({
  customerId,
  customerName,
  document,
  planName,
  compact = false,
}: Props) {
  const payload = gymMemberQrPayload(customerId);
  const [dataUrl, setDataUrl] = useState<string>("");

  useEffect(() => {
    let cancelled = false;
    void QRCode.toDataURL(payload, {
      width: compact ? 160 : 240,
      margin: 1,
      errorCorrectionLevel: "M",
    }).then((url) => {
      if (!cancelled) setDataUrl(url);
    });
    return () => {
      cancelled = true;
    };
  }, [payload, compact]);

  async function printCard() {
    const src = dataUrl || (await QRCode.toDataURL(payload, { width: 360, margin: 1 }));
    printHtml(
      `Socio · ${customerName}`,
      `
        <div style="font-family:system-ui,sans-serif;text-align:center;padding:24px;">
          <p style="font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:#888;margin:0 0 8px;">Carnet de socio</p>
          <p style="font-size:20px;font-weight:700;margin:0 0 4px;">${escapeHtml(customerName)}</p>
          ${planName ? `<p style="margin:0 0 4px;color:#555;">${escapeHtml(planName)}</p>` : ""}
          ${document ? `<p style="margin:0 0 12px;color:#555;">DNI ${escapeHtml(document)}</p>` : ""}
          <img src="${src}" alt="QR socio" width="240" height="240" style="display:block;margin:0 auto;" />
          <p style="margin:12px 0 0;font-size:13px;letter-spacing:0.04em;">${escapeHtml(payload)}</p>
          <p style="margin:10px 0 0;font-size:14px;font-weight:600;">Mostrá en recepción</p>
          <p style="margin:4px 0 0;font-size:12px;color:#666;">Escaneá este código en Inicio para el check-in</p>
        </div>
      `,
      "",
      { brandHeader: false },
    );
  }

  return (
    <div
      className={`flex min-w-0 flex-col items-center gap-2 rounded-xl border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] ${
        compact ? "p-3" : "p-4"
      }`}
    >
      <p className="text-center text-xs font-semibold uppercase tracking-wide text-ink-muted">
        Carnet QR · Mostrá en recepción
      </p>
      {dataUrl ? (
        <img
          src={dataUrl}
          alt={`Carnet QR del socio ${customerName} — mostrá en recepción`}
          className={compact ? "h-28 w-28" : "h-40 w-40"}
          width={compact ? 112 : 160}
          height={compact ? 112 : 160}
        />
      ) : (
        <div
          className={`animate-pulse rounded-lg bg-[var(--color-panel-border)] ${
            compact ? "h-28 w-28" : "h-40 w-40"
          }`}
          aria-hidden
        />
      )}
      <p className="font-mono text-xs text-ink-muted">{payload}</p>
      <p className="max-w-[16rem] text-center text-xs text-ink-muted">
        Tip: recepción lo escanea en Inicio. No hace falta una app del socio.
      </p>
      <Button size="sm" variant="secondary" onClick={() => printCard()}>
        Imprimir carnet
      </Button>
    </div>
  );
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
