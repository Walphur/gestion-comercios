import { useEffect, useState } from "react";
import { Bike, BookOpen, MessageCircle, QrCode, Scale, ScrollText, Share2, Smartphone, Warehouse } from "lucide-react";
import AdminTransferAccountsCard from "./AdminTransferAccountsCard";
import { creditText } from "../../config/creditLabels";
import { Button, Card, Input, SegmentToggle, Select, Switch } from "../ui";
import { getSetting, setSetting } from "../../db/settings";
import { useAppConfig } from "../../context/AppConfig";
import {
  DEFAULT_ORDER_READY_TEMPLATE,
  loadOrderReadyTemplate,
  saveOrderReadyTemplate,
} from "../../lib/orderReadyTemplate";
import {
  loadDeliveryRiders,
  saveDeliveryRiders,
} from "../../lib/deliveryRiders";
import {
  DEFAULT_QR_PROVIDERS,
  loadQrProviders,
  saveQrProviders,
  type QrPaymentProvider,
} from "../../lib/posQrProviders";
import {
  loadScaleBarcodeConfig,
  saveScaleBarcodeConfig,
  type ScaleBarcodeMode,
} from "../../lib/scaleBarcode";
import { loadPriceInPurchase, savePriceInPurchase } from "../../lib/fiadoPriceDisplay";

interface Props {
  onFlash: (msg: string) => void;
}

export default function AdminPosPanel({ onFlash }: Props) {
  const { rubroDef, checksEnabled, setChecksEnabled, sanluisenaEnabled, setSanluisenaEnabled, acopioEnabled, setAcopioEnabled, features } =
    useAppConfig();
  const isGastronomia = rubroDef.id === "gastronomia";
  const [shareAfterSale, setShareAfterSale] = useState(false);
  const [scalePrefix, setScalePrefix] = useState("20");
  const [scaleMode, setScaleMode] = useState<ScaleBarcodeMode>("amount");
  const [qrProviders, setQrProviders] = useState<QrPaymentProvider[]>(DEFAULT_QR_PROVIDERS);
  const [orderReadyMsg, setOrderReadyMsg] = useState(DEFAULT_ORDER_READY_TEMPLATE);
  const [deliveryRidersText, setDeliveryRidersText] = useState("");
  const [priceInPurchase, setPriceInPurchase] = useState(true);

  useEffect(() => {
    void getSetting("pos_share_after_sale").then((v) => setShareAfterSale(v === "1"));
    void loadPriceInPurchase().then(setPriceInPurchase);
    void loadScaleBarcodeConfig().then((c) => {
      setScalePrefix(c.prefix);
      setScaleMode(c.mode);
    });
    void loadQrProviders().then(setQrProviders);
    if (isGastronomia) {
      void loadOrderReadyTemplate().then(setOrderReadyMsg);
      void loadDeliveryRiders().then((r) => setDeliveryRidersText(r.join("\n")));
    }
  }, [isGastronomia]);

  async function saveShareAfter(v: boolean) {
    setShareAfterSale(v);
    await setSetting("pos_share_after_sale", v ? "1" : "0");
    onFlash("Guardado");
  }

  async function savePriceDisplay(v: boolean) {
    setPriceInPurchase(v);
    await savePriceInPurchase(v);
    onFlash("Guardado");
  }

  async function saveScale() {
    await saveScaleBarcodeConfig({
      prefix: scalePrefix,
      mode: scaleMode,
    });
    onFlash("Balanza guardada");
  }

  async function saveQr() {
    await saveQrProviders(qrProviders);
    onFlash("Medios QR guardados");
  }

  async function saveOrderReady() {
    await saveOrderReadyTemplate(orderReadyMsg);
    onFlash("Mensaje de pedido listo guardado");
  }

  async function saveRiders() {
    const list = deliveryRidersText
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    await saveDeliveryRiders(list);
    setDeliveryRidersText(list.join("\n"));
    onFlash("Cadetes guardados");
  }

  function toggleQr(id: string) {
    setQrProviders((prev) =>
      prev.map((p) => (p.id === id ? { ...p, active: !p.active } : p)),
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <h3 className="mb-1 flex items-center gap-2 text-base font-semibold text-ink">
          <Share2 size={18} className="text-brand-600 dark:text-brand-300" />
          Detalle post-venta (WhatsApp)
        </h3>
        <p className="mb-4 text-sm text-ink-muted">
          En un super conviene no interrumpir cada venta. Podés ofrecer el detalle solo cuando el
          cajero lo marca en el cobro, o activar el aviso automático.
        </p>
        <SegmentToggle
          value={shareAfterSale}
          onChange={(v) => void saveShareAfter(v)}
          offLabel="Solo si el cajero lo pide"
          onLabel="Siempre al cobrar"
        />
      </Card>

      {features.pos && features.stock ? (
        <Card>
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h3 className="mb-1 flex items-center gap-2 text-base font-semibold text-ink">
                <Warehouse size={18} className="text-brand-600 dark:text-brand-300" />
                Acopio de mercadería
              </h3>
              <p className="text-sm text-ink-muted">
                Para corralón y ferretería. El cliente puede pagar y dejar lo comprado en el local. El stock baja
                cuando se lo lleva, y en Reportes la hoja Despacho cuenta lo que salió, cobrado o en cuenta.
              </p>
            </div>
            <Switch
              label="Acopio de mercadería"
              checked={acopioEnabled}
              onChange={(on) =>
                setAcopioEnabled(on).then(() => onFlash(on ? "Acopio activado" : "Acopio desactivado"))
              }
            />
          </div>
        </Card>
      ) : null}

      {features.pos ? (
        <Card>
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h3 className="mb-1 flex items-center gap-2 text-base font-semibold text-ink">
                <ScrollText size={18} className="text-brand-600 dark:text-brand-300" />
                Cobro con cheque
              </h3>
              <p className="text-sm text-ink-muted">
                Apagado de entrada. Si lo activás, en el cobro aparece Cheque: cargás banco, número y
                fecha de pago, y WalQo avisa cuando se acerca el día de cobrarlo. El papel no entra al
                cajón.
              </p>
            </div>
            <Switch
              checked={checksEnabled}
              onChange={(on) =>
                setChecksEnabled(on).then(() => onFlash(on ? "Cheques activados" : "Cheques desactivados"))
              }
            />
          </div>
        </Card>
      ) : null}

      {features.pos ? (
        <Card>
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h3 className="mb-1 flex items-center gap-2 text-base font-semibold text-ink">
                <Smartphone size={18} className="shrink-0 text-brand-600 dark:text-brand-300" />
                Cobro con Sanluiseña
              </h3>
              <p className="text-sm text-ink-muted">
                Para comercios de San Luis. Si lo activás, en el cobro aparece Sanluiseña. El pago lo confirmás en
                la app de Sanluiseña y WalQo lo registra aparte, sin sumarlo al efectivo del cajón.
              </p>
            </div>
            <Switch
              label="Cobro con Sanluiseña"
              checked={sanluisenaEnabled}
              onChange={(on) =>
                setSanluisenaEnabled(on).then(() =>
                  onFlash(on ? "Sanluiseña activada" : "Sanluiseña desactivada"),
                )
              }
            />
          </div>
        </Card>
      ) : null}

      {features.pos ? <AdminTransferAccountsCard onFlash={onFlash} /> : null}

      <Card>
        <h3 className="mb-1 flex items-center gap-2 text-base font-semibold text-ink">
          <BookOpen size={18} className="text-brand-600 dark:text-brand-300" />
          {creditText("Cuenta corriente (fiado)", "Cuenta corriente")}
        </h3>
        <p className="mb-4 text-sm text-ink-muted">
          Cuando cambia el precio de algo que {creditText("se fió", "se vendió a cuenta")} y todavía no se pagó, la
          deuda se actualiza sola. Elegí cómo se ve en el historial, el estado de cuenta, el ticket, WhatsApp y el{" "}
          {creditText("detalle de fiado", "detalle de cuenta corriente")}: con el precio nuevo en
          la misma compra o con un renglón aparte por cada actualización.
        </p>
        <SegmentToggle
          value={priceInPurchase}
          onChange={(v) => void savePriceDisplay(v)}
          offLabel="Renglón aparte"
          onLabel="Dentro de cada compra"
        />
        <p className="mt-2 text-xs text-ink-muted">
          La deuda es la misma de las dos formas. En el historial del cliente igual podés tocar «Ver actualizaciones
          de precio» para verlas una por una.
        </p>
      </Card>

      {isGastronomia && (
        <Card>
          <h3 className="mb-1 flex items-center gap-2 text-base font-semibold text-ink">
            <Bike size={18} className="text-brand-600 dark:text-brand-300" />
            Cadetes / deliverys
          </h3>
          <p className="mb-3 text-sm text-ink-muted">
            Los cadetes se cargan en <strong>Configuración → Empleados</strong>: marcá «Es cadete /
            delivery» y el WhatsApp. En el POS los asignás al pedido y podés avisarles por WhatsApp.
          </p>
          {deliveryRidersText.trim() ? (
            <p className="mb-2 text-xs text-ink-muted">
              Lista anterior (solo nombres): migrá estos nombres a Empleados con teléfono para poder
              mandar WhatsApp.
            </p>
          ) : null}
          {deliveryRidersText.trim() ? (
            <>
              <textarea
                value={deliveryRidersText}
                onChange={(e) => setDeliveryRidersText(e.target.value)}
                rows={3}
                className="w-full min-w-0 rounded-xl border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] px-3 py-2.5 text-sm text-ink outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 dark:focus:ring-brand-900"
              />
              <div className="mt-3">
                <Button variant="secondary" onClick={() => saveRiders()}>
                  Guardar lista legacy
                </Button>
              </div>
            </>
          ) : null}
        </Card>
      )}

      {isGastronomia && (
        <Card>
          <h3 className="mb-1 flex items-center gap-2 text-base font-semibold text-ink">
            <MessageCircle size={18} className="text-brand-600 dark:text-brand-300" />
            Mensaje «pedido listo» (WhatsApp)
          </h3>
          <p className="mb-3 text-sm text-ink-muted">
            Se abre WhatsApp con este texto al marcar Listo en pedidos pendientes. Usá{" "}
            <code className="rounded bg-[var(--color-input-bg)] px-1 text-xs">*negrita*</code>{" "}
            (formato WhatsApp). Placeholders:{" "}
            <code className="text-xs">{"{{nombre}}"}</code>,{" "}
            <code className="text-xs">{"{{negocio}}"}</code>,{" "}
            <code className="text-xs">{"{{pedido}}"}</code>,{" "}
            <code className="text-xs">{"{{tipo}}"}</code>,{" "}
            <code className="text-xs">{"{{items}}"}</code>,{" "}
            <code className="text-xs">{"{{total}}"}</code>.
          </p>
          <textarea
            value={orderReadyMsg}
            onChange={(e) => setOrderReadyMsg(e.target.value)}
            rows={10}
            className="w-full min-w-0 rounded-xl border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] px-3 py-2.5 font-mono text-sm text-ink outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 dark:focus:ring-brand-900"
            spellCheck={false}
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => saveOrderReady()}>
              Guardar mensaje
            </Button>
            <Button
              variant="ghost"
              onClick={() => setOrderReadyMsg(DEFAULT_ORDER_READY_TEMPLATE)}
            >
              Restaurar modelo
            </Button>
          </div>
        </Card>
      )}

      <Card>
        <h3 className="mb-1 flex items-center gap-2 text-base font-semibold text-ink">
          <Scale size={18} className="text-brand-600 dark:text-brand-300" />
          Códigos de balanza (Kretz)
        </h3>
        <p className="mb-4 text-sm text-ink-muted">
          Formato por defecto EAN-13 <strong>2-5-5</strong> (inicio + PLU + importe). Debe coincidir
          con iTegra. En cada producto cargá el mismo PLU que en la balanza.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            label="Prefijo pesables (2 dígitos)"
            value={scalePrefix}
            onChange={(e) => setScalePrefix(e.target.value.replace(/\D/g, "").slice(0, 2))}
            placeholder="20"
          />
          <Select
            label="Campo en etiqueta"
            value={scaleMode}
            onChange={(e) => setScaleMode(e.target.value as ScaleBarcodeMode)}
          >
            <option value="amount">Importe (recomendado en caja)</option>
            <option value="weight">Peso en kg</option>
          </Select>
        </div>
        <Button variant="secondary" className="mt-3" onClick={() => saveScale()}>
          Guardar balanza
        </Button>
      </Card>

      <Card>
        <h3 className="mb-1 flex items-center gap-2 text-base font-semibold text-ink">
          <QrCode size={18} className="text-brand-600 dark:text-brand-300" />
          Cobro por QR (varios bancos)
        </h3>
        <p className="mb-4 text-sm text-ink-muted">
          Activá los QR que uses en caja (BNA, Brubank, Ualá, etc.). Mercado Pago con cobro
          automático se configura aparte. Cada QR es registro manual: el cajero confirma cuando el
          cliente pagó.
        </p>
        <ul className="space-y-2">
          {qrProviders.map((p) => (
            <li key={p.id}>
              <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-[var(--color-panel-border)] px-3 py-2 text-sm">
                <input
                  type="checkbox"
                  checked={p.active}
                  onChange={() => toggleQr(p.id)}
                  className="rounded border-[var(--color-panel-border)]"
                />
                <span className="font-medium text-ink">{p.label}</span>
                {p.id === "mercadopago" && (
                  <span className="text-xs text-ink-muted">(usar tarjeta MP arriba)</span>
                )}
              </label>
            </li>
          ))}
        </ul>
        <Button variant="secondary" className="mt-3" onClick={() => saveQr()}>
          Guardar medios QR
        </Button>
      </Card>
    </div>
  );
}
