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
          <p style="font-size:20px;font-weight:700;margin:0 0 4px;">${escapeHtml(customerName)}</p>
          ${planName ? `<p style="margin:0 0 4px;color:#555;">${escapeHtml(planName)}</p>` : ""}
          ${document ? `<p style="margin:0 0 12px;color:#555;">DNI ${escapeHtml(document)}</p>` : ""}
          <img src="${src}" alt="QR socio" width="240" height="240" style="display:block;margin:0 auto;" />
          <p style="margin:12px 0 0;font-size:13px;letter-spacing:0.04em;">${escapeHtml(payload)}</p>
          <p style="margin:8px 0 0;font-size:12px;color:#666;">Mostrá este código en recepción</p>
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
      {dataUrl ? (
        <img
          src={dataUrl}
          alt={`Código QR del socio ${customerName}`}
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
