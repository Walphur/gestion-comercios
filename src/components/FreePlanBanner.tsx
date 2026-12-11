import { useCallback, useEffect, useState } from "react";
import { Package, ShoppingCart } from "lucide-react";
import { useLicense } from "../context/LicenseContext";
import {
  freePlanLimits,
  PRICE_BASIC_MONTHLY_ARS,
  PRICE_PRO_MONTHLY_ARS,
  formatPriceArs,
  isFreePlan,
  isSalonRubro,
} from "../config/pricing";
import { firstMonthOffer, priceWithOff, promoDaysLeft } from "../config/trialPromo";
import { useAppConfig } from "../context/AppConfig";
import { countFreePlanProducts, countSalesThisMonth } from "../lib/planLimits";
import { openSalesWhatsApp } from "../lib/supportContact";
import { Button, Input } from "./ui";

/** Barra de uso del plan gratis + upgrade / activar clave. */
export default function FreePlanBanner() {
  const { status, activate } = useLicense();
  const { rubro } = useAppConfig();
  const limits = freePlanLimits(rubro);
  const [products, setProducts] = useState(0);
  const [sales, setSales] = useState(0);
  const [showKey, setShowKey] = useState(false);
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    if (!isFreePlan(status?.plan)) return;
    try {
      const [p, s] = await Promise.all([countFreePlanProducts(), countSalesThisMonth()]);
      setProducts(p);
      setSales(s);
    } catch {
      /* ignore */
    }
  }, [status?.plan]);

  useEffect(() => {
    void reload();
    const id = window.setInterval(() => void reload(), 30_000);
    return () => window.clearInterval(id);
  }, [reload]);

  if (!isFreePlan(status?.plan)) return null;

  const offer = firstMonthOffer(null);
  const daysLeft = promoDaysLeft();
  const promoText = offer
    ? `${offer.promo.name}: el primer mes de WalQo Completo a ${formatPriceArs(priceWithOff(PRICE_BASIC_MONTHLY_ARS, offer.pct))} (en vez de ${formatPriceArs(PRICE_BASIC_MONTHLY_ARS)}). ${
        daysLeft === 0 ? "Último día." : daysLeft === 1 ? "Queda 1 día." : `Quedan ${daysLeft} días.`
      }`
    : null;

  async function onActivate() {
    setError("");
    setBusy(true);
    try {
      const next = await activate(key.trim());
      if (!next.active || isFreePlan(next.plan)) {
        setError(next.message ?? "No se pudo activar");
      } else {
        setShowKey(false);
        setKey("");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="shrink-0 border-b border-brand-500/20 bg-brand-500/[0.07] px-3 py-1 text-xs leading-tight text-ink">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <p className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-0.5">
          <span className="font-semibold text-brand-700 dark:text-brand-300">Plan gratis</span>
          <span className="inline-flex items-center gap-1 text-ink-muted tabular-nums">
            <Package size={12} aria-hidden /> {products}/{limits.maxProducts} {limits.itemsLabel}
          </span>
          <span className="inline-flex items-center gap-1 text-ink-muted tabular-nums">
            <ShoppingCart size={12} aria-hidden /> {sales}/{limits.maxSalesPerMonth} ventas este mes
          </span>
        </p>
        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowKey((v) => !v)}
            className="rounded-md border border-[var(--color-panel-border)] bg-[var(--color-panel)] px-2 py-0.5 text-[11px] font-semibold leading-tight text-ink transition-colors hover:border-brand-400"
          >
            Ya tengo clave
          </button>
          <button
            type="button"
            onClick={() =>
              void openSalesWhatsApp(
                offer
                  ? `Hola! Quiero pasar del plan gratis a WalQo Completo con la ${offer.promo.name} (primer mes a mitad de precio).`
                  : isSalonRubro(rubro)
                  ? `Hola! Quiero pasar del plan gratis a WalQo Completo, con turnos y comisiones para hasta 2 profesionales (${formatPriceArs(PRICE_BASIC_MONTHLY_ARS)} por mes).`
                  : `Hola! Quiero pasar del plan gratis a Estándar (${formatPriceArs(PRICE_BASIC_MONTHLY_ARS)}) o Pro+ (${formatPriceArs(PRICE_PRO_MONTHLY_ARS)}).`,
              )
            }
            className="rounded-md bg-semantic-success px-2 py-0.5 text-[11px] font-semibold leading-tight text-white transition-opacity hover:opacity-90"
          >
            Mejorar plan
          </button>
        </div>
      </div>
      {promoText && (
        <p className="mt-0.5 text-[11px] leading-snug font-medium text-brand-800 dark:text-brand-200">{promoText}</p>
      )}
      {showKey && (
        <div className="mt-1.5 flex flex-wrap items-end gap-2 border-t border-brand-500/15 pt-1.5">
          <div className="min-w-0 flex-1 sm:max-w-xs">
            <Input
              label="Clave GC"
              value={key}
              onChange={(e) => setKey(e.target.value)}
              placeholder="GC-XXXX-XXXX-XXXX"
            />
          </div>
          <Button size="sm" loading={busy} disabled={busy || key.trim().length < 8} onClick={() => onActivate()}>
            Activar
          </Button>
          {error && <p className="w-full text-xs text-semantic-danger">{error}</p>}
        </div>
      )}
    </div>
  );
}
