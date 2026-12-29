import { useCallback, useEffect, useState } from "react";
import {
  BadgeCheck,
  Check,
  CircleSlash,
  FileKey,
  FileText,
  Loader2,
  PlugZap,
  RefreshCw,
  Search,
  ShieldCheck,
  Upload,
  X,
} from "lucide-react";
import { Alert, Button, Card, Input, NumericInput, SegmentToggle, Select } from "../ui";
import { parseEmisorIva, type EmisorIva } from "../../lib/fiscalCbte";
import CollapsibleGuide from "../CollapsibleGuide";
import GuideVideoModal, { GuideVideoThumb } from "../GuideVideoModal";
import { GUIDE_VIDEOS, type GuideVideo } from "../../config/helpTopics";
import { getSetting, setSetting } from "../../db/settings";
import {
  fiscalLimitRemaining,
  getFiscalInvoicedTotals,
  getFiscalLimitSettings,
  saveFiscalLimitSettings,
} from "../../db/fiscalLimits";
import { formatMoney } from "../../lib/format";
import { useAppConfig } from "../../context/AppConfig";
import {
  arcaConsultarUltimoComprobante,
  arcaGenerarPedidoCertificado,
  arcaGuardarConfig,
  arcaObtenerConfig,
  arcaObtenerEstado,
  arcaPickPemFile,
  arcaProbarConexion,
  arcaRenovarToken,
  arcaSetSimulacion,
  arcaValidarInstalacion,
  type ArcaEstado,
  type ArcaInstallReport,
  type ArcaPedidoGuardado,
  type ArcaTestResult,
} from "../../lib/arca";

const IS_WEB = import.meta.env.MODE === "web";

const ARCA_PASOS = [
  "Cargá tu CUIT abajo y tocá «Generar pedido de certificado». Se guarda un archivo .csr en Descargas.",
  "En arca.gob.ar, con Clave Fiscal nivel 3, entrá a «Administración de Certificados Digitales» (si no la ves, sumala desde «Administrador de Relaciones de Clave Fiscal» → «Adherir servicio»). Elegí tu nombre, «Agregar alias», escribí walqo, subí el archivo .csr y descargá el certificado.",
  "En «Administrador de Relaciones de Clave Fiscal» → «Nueva relación» → ARCA → Web Services → «Facturación Electrónica». Como representante, buscá el computador fiscal walqo y confirmá.",
  "En «Administración de puntos de venta y domicilios» creá un punto de venta nuevo del tipo «Factura Electrónica - Monotributo - Web Services» (o «RECE para aplicativo y Web Services» si sos Responsable Inscripto). Anotá el número.",
  "Volvé acá: poné ese punto de venta, subí el certificado (.crt) con «Elegir», elegí Producción, guardá y tocá «Probar conexión».",
];

interface Props {
  onFlash: (msg: string) => void;
}

function formatTokenExpiry(iso: string | null): string {
  if (!iso) return "—";
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" });
  } catch {
    return iso;
  }
}

export default function AdminArcaPanel({ onFlash }: Props) {
  const { currency, businessName } = useAppConfig();
  const [generating, setGenerating] = useState(false);
  const [pedido, setPedido] = useState<ArcaPedidoGuardado | null>(null);
  const [pedidoPendiente, setPedidoPendiente] = useState(false);
  const [playing, setPlaying] = useState<GuideVideo | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [estadoLoading, setEstadoLoading] = useState(false);
  const [renewing, setRenewing] = useState(false);
  const [consulting, setConsulting] = useState(false);
  const [fiscalEnabled, setFiscalEnabled] = useState(false);
  const [dailyLimit, setDailyLimit] = useState(0);
  const [monthlyLimit, setMonthlyLimit] = useState(0);
  const [invoicedToday, setInvoicedToday] = useState(0);
  const [invoicedMonth, setInvoicedMonth] = useState(0);

  const [cuit, setCuit] = useState("");
  const [puntoVenta, setPuntoVenta] = useState("1");
  const [emisorIva, setEmisorIva] = useState<EmisorIva>("monotributo");
  const [produccion, setProduccion] = useState(false);
  const [simulacion, setSimulacion] = useState(false);

  const [certPem, setCertPem] = useState<string | null>(null);
  const [keyPem, setKeyPem] = useState<string | null>(null);
  const [certName, setCertName] = useState<string | null>(null);
  const [keyName, setKeyName] = useState<string | null>(null);
  const [certStored, setCertStored] = useState(false);
  const [keyStored, setKeyStored] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ArcaTestResult | null>(null);
  const [validating, setValidating] = useState(false);
  const [report, setReport] = useState<ArcaInstallReport | null>(null);
  const [estado, setEstado] = useState<ArcaEstado | null>(null);
  const [ultimoCbte, setUltimoCbte] = useState<string | null>(null);

  const refreshEstado = useCallback(async () => {
    setEstadoLoading(true);
    try {
      const e = await arcaObtenerEstado();
      setEstado(e);
      setSimulacion(e.simulacion);
    } catch (e) {
      setError(String(e));
    } finally {
      setEstadoLoading(false);
    }
  }, []);

  useEffect(() => {
    getSetting("fiscal_enabled").then((v) => setFiscalEnabled(v === "1"));
    getSetting("arca_emisor_iva").then((v) => setEmisorIva(parseEmisorIva(v)));
    void Promise.all([getFiscalLimitSettings(), getFiscalInvoicedTotals()])
      .then(([lim, tot]) => {
        setDailyLimit(lim.dailyLimit);
        setMonthlyLimit(lim.monthlyLimit);
        setInvoicedToday(tot.today);
        setInvoicedMonth(tot.month);
      })
      .catch(() => undefined);
    arcaObtenerConfig()
      .then((cfg) => {
        setCuit(cfg.cuit ?? "");
        setPuntoVenta(String(cfg.punto_venta || 1));
        setProduccion(cfg.ambiente === "prod");
        setCertStored(cfg.cert_cargado);
        setKeyStored(cfg.key_cargada);
        setPedidoPendiente(cfg.pedido_pendiente === true);
      })
      .catch((e) => setError(String(e)))
      .finally(() => setLoading(false));

    void refreshEstado();
  }, [refreshEstado]);

  async function saveLimits() {
    try {
      await saveFiscalLimitSettings({ dailyLimit, monthlyLimit });
      const tot = await getFiscalInvoicedTotals();
      setInvoicedToday(tot.today);
      setInvoicedMonth(tot.month);
      onFlash("Topes de facturación guardados");
    } catch (e) {
      setError(String(e));
    }
  }

  async function pickFile(kind: "cert" | "key") {
    setError(null);
    try {
      const picked = await arcaPickPemFile(kind);
      if (!picked) return;
      if (kind === "cert") {
        setCertPem(picked.pem);
        setCertName(picked.file_name);
      } else {
        setKeyPem(picked.pem);
        setKeyName(picked.file_name);
      }
    } catch (e) {
      setError(String(e));
    }
  }

  async function generarPedido() {
    setError(null);
    const cuitDigits = cuit.replace(/\D/g, "");
    if (cuitDigits.length !== 11) {
      setError("Cargá tu CUIT (11 números) antes de generar el pedido.");
      return;
    }
    setGenerating(true);
    try {
      const r = await arcaGenerarPedidoCertificado(cuitDigits, businessName);
      setPedido(r);
      setPedidoPendiente(true);
      onFlash(`Pedido guardado en Descargas: ${r.archivo}`);
    } catch (e) {
      setError(String(e));
    } finally {
      setGenerating(false);
    }
  }

  async function save() {
    setError(null);
    setResult(null);
    const cuitDigits = cuit.replace(/\D/g, "");
    if (cuitDigits.length !== 11) {
      setError("El CUIT debe tener 11 dígitos.");
      return;
    }
    const pv = Number(puntoVenta);
    if (!Number.isInteger(pv) || pv <= 0) {
      setError("El punto de venta debe ser un número mayor a cero.");
      return;
    }
    setSaving(true);
    try {
      await arcaGuardarConfig({
        cuit: cuitDigits,
        puntoVenta: pv,
        ambiente: produccion ? "prod" : "homo",
        certPem,
        keyPem,
      });
      await setSetting("arca_emisor_iva", emisorIva);
      const defaultCbte = emisorIva === "ri" ? "6" : "11";
      await setSetting("arca_cbte_tipo", defaultCbte);
      if (certPem) setCertStored(true);
      const cfg = await arcaObtenerConfig();
      setKeyStored(cfg.key_cargada);
      const usoClaveGenerada = pedidoPendiente && !cfg.pedido_pendiente;
      if (usoClaveGenerada) setPedido(null);
      setPedidoPendiente(cfg.pedido_pendiente === true);
      setCertPem(null);
      setKeyPem(null);
      setCertName(null);
      setKeyName(null);
      onFlash(
        usoClaveGenerada
          ? "Certificado cargado con la clave que generó WalQo. Probá la conexión."
          : "Configuración de ARCA guardada",
      );
      await refreshEstado();
    } catch (e) {
      setError(String(e));
    } finally {
      setSaving(false);
    }
  }

  async function test() {
    setError(null);
    setResult(null);
    setReport(null);
    setTesting(true);
    try {
      const r = await arcaProbarConexion();
      setResult(r);
      await refreshEstado();
    } catch (e) {
      setError(String(e));
    } finally {
      setTesting(false);
    }
  }

  async function validate() {
    setError(null);
    setResult(null);
    setReport(null);
    setValidating(true);
    try {
      const r = await arcaValidarInstalacion();
      setReport(r);
      await refreshEstado();
    } catch (e) {
      setError(String(e));
    } finally {
      setValidating(false);
    }
  }

  async function renewToken() {
    setError(null);
    setRenewing(true);
    try {
      const expira = await arcaRenovarToken();
      onFlash(`Token renovado. Válido hasta ${formatTokenExpiry(expira)}`);
      await refreshEstado();
    } catch (e) {
      setError(String(e));
    } finally {
      setRenewing(false);
    }
  }

  async function consultUltimo() {
    setError(null);
    setConsulting(true);
    try {
      const nro = await arcaConsultarUltimoComprobante();
      setUltimoCbte(nro);
      onFlash(`Último comprobante en ARCA: ${nro}`);
      await refreshEstado();
    } catch (e) {
      setError(String(e));
    } finally {
      setConsulting(false);
    }
  }

  async function toggleSimulacion(v: boolean) {
    setError(null);
    try {
      await arcaSetSimulacion(v);
      setSimulacion(v);
      onFlash(v ? "Modo simulación activado" : "Modo simulación desactivado");
      await refreshEstado();
    } catch (e) {
      setError(String(e));
    }
  }

  const certReady = certPem !== null || certStored;
  const keyReady = keyPem !== null || keyStored;
  const conectado = estado?.conectado || estado?.token_valido;
  const certInvalido = certStored && estado != null && !estado.cert_valido;

  const setupHint = !cuit.trim()
    ? "Falta cargar el CUIT y guardarlo."
    : pedidoPendiente
      ? "Falta subir el certificado que te dio ARCA para el pedido que generó WalQo."
    : certInvalido
      ? "El certificado cargado no sirve en esta PC. Generá un pedido nuevo y subí el certificado que te dé ARCA."
    : !certReady || !keyReady
      ? "Falta subir el certificado y la clave privada."
      : !conectado
        ? "Datos cargados. Probá la conexión con ARCA."
        : null;

  if (loading) {
    return (
      <Card>
        <div className="flex items-center gap-2 text-sm text-ink-muted">
          <Loader2 size={16} className="animate-spin" /> Cargando configuración…
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {setupHint && (
        <div className="flex items-start gap-3 rounded-xl border border-sky-300/50 bg-sky-50 px-4 py-3 text-sm text-sky-950 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-100">
          <ShieldCheck size={18} className="mt-0.5 shrink-0 text-sky-600 dark:text-sky-300" />
          <div>
            <p className="font-semibold">Estado AFIP: {setupHint}</p>
            <p className="mt-0.5 text-xs opacity-80">
              Abrí la guía de abajo si es la primera vez que conectás.
            </p>
          </div>
        </div>
      )}

      {!conectado && (
        <div className="max-w-sm">
          <GuideVideoThumb video={GUIDE_VIDEOS.arca} onPlay={setPlaying} variant="card" />
        </div>
      )}

      <CollapsibleGuide
        title="Cómo conectar ARCA (paso a paso)"
        defaultOpen={!conectado}
        steps={ARCA_PASOS}
      />
      <GuideVideoModal video={playing} onClose={() => setPlaying(null)} />

      <Card>
        <h3 className="mb-1 flex items-center gap-2 text-base font-semibold text-ink">
          <FileText size={18} className="text-brand-600" />
          Facturación automática
        </h3>
        <p className="mb-4 text-sm text-ink-muted">
          Al activar, cada venta con el interruptor encendido emite el comprobante en ARCA cuando hay
          internet.
        </p>
        <SegmentToggle
          value={fiscalEnabled}
          onChange={async (v) => {
            setFiscalEnabled(v);
            await setSetting("fiscal_enabled", v ? "1" : "0");
            onFlash(v ? "Facturación activada" : "Facturación desactivada");
          }}
        />
      </Card>

      <Card>
        <h3 className="mb-1 text-base font-semibold text-ink">Topes de facturación (aviso)</h3>
        <p className="mb-4 text-sm text-ink-muted">
          Poné un límite diario y/o mensual para no pasarte. 0 = sin tope. El aviso usa lo ya
          facturado con CAE en esta PC.
        </p>
        <div className="grid min-w-0 gap-3 sm:grid-cols-2">
          <NumericInput
            label="Límite hoy ($)"
            value={dailyLimit}
            onChange={setDailyLimit}
          />
          <NumericInput
            label="Límite del mes ($)"
            value={monthlyLimit}
            onChange={setMonthlyLimit}
          />
        </div>
        <div className="mt-3 space-y-2">
          {dailyLimit > 0 ? (
            <Alert variant={fiscalLimitRemaining(invoicedToday, dailyLimit)! <= 0 ? "warning" : "info"}>
              Hoy facturaste {formatMoney(invoicedToday, currency)} de {formatMoney(dailyLimit, currency)}.
              Te quedan {formatMoney(fiscalLimitRemaining(invoicedToday, dailyLimit) ?? 0, currency)}{" "}
              por facturar hoy.
            </Alert>
          ) : null}
          {monthlyLimit > 0 ? (
            <Alert
              variant={fiscalLimitRemaining(invoicedMonth, monthlyLimit)! <= 0 ? "warning" : "info"}
            >
              Este mes facturaste {formatMoney(invoicedMonth, currency)} de{" "}
              {formatMoney(monthlyLimit, currency)}. Te quedan{" "}
              {formatMoney(fiscalLimitRemaining(invoicedMonth, monthlyLimit) ?? 0, currency)} por
              facturar en el mes.
            </Alert>
          ) : null}
          {dailyLimit <= 0 && monthlyLimit <= 0 ? (
            <p className="text-xs text-ink-muted">Sin topes configurados.</p>
          ) : null}
        </div>
        <div className="mt-4">
          <Button type="button" variant="secondary" onClick={() => saveLimits()}>
            Guardar topes
          </Button>
        </div>
      </Card>

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="mb-1 flex items-center gap-2 text-base font-semibold text-ink">
              <span
                className={`inline-block h-2.5 w-2.5 rounded-full ${conectado ? "bg-green-500" : "bg-amber-500"}`}
                aria-hidden
              />
              ARCA
            </h3>
            <p className="text-sm text-ink-muted">
              {conectado ? "Conectado" : "Sin conexión activa"}
              {estado?.simulacion && " · Modo simulación"}
            </p>
          </div>
          <Button variant="secondary" onClick={() => refreshEstado()} disabled={estadoLoading}>
            {estadoLoading ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
            Actualizar
          </Button>
        </div>

        {estado && (
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-ink-muted">Ambiente</dt>
              <dd className="font-medium text-ink">{estado.ambiente}</dd>
            </div>
            <div>
              <dt className="text-ink-muted">CUIT</dt>
              <dd className="font-medium text-ink">{estado.cuit_formateado || estado.cuit}</dd>
            </div>
            <div>
              <dt className="text-ink-muted">Punto de venta</dt>
              <dd className="font-medium text-ink">{String(estado.punto_venta).padStart(4, "0")}</dd>
            </div>
            <div>
              <dt className="text-ink-muted">Token</dt>
              <dd className="font-medium text-ink">
                {estado.token_valido ? "Válido" : "No válido"}
                {estado.token_expira && (
                  <span className="text-ink-muted"> · Expira {formatTokenExpiry(estado.token_expira)}</span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-ink-muted">Certificado</dt>
              <dd className="font-medium text-ink">
                {estado.cert_valido ? "Válido" : "No válido"}
                {estado.cert_dias_restantes != null && (
                  <span className="text-ink-muted"> · Vence en {estado.cert_dias_restantes} días</span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-ink-muted">Último CAE</dt>
              <dd className="font-medium text-ink">{ultimoCbte ?? estado.ultimo_cae ?? "—"}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-ink-muted">Última comunicación</dt>
              <dd className="font-medium text-ink">{estado.ultima_comunicacion_label}</dd>
            </div>
          </dl>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="secondary" onClick={test} disabled={testing || !certReady || !keyReady}>
            {testing ? <Loader2 size={16} className="animate-spin" /> : <PlugZap size={16} />}
            Probar conexión
          </Button>
          <Button variant="secondary" onClick={() => renewToken()} disabled={renewing || !certReady || !keyReady}>
            {renewing ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
            Renovar token
          </Button>
          <Button
            variant="secondary"
            onClick={() => consultUltimo()}
            disabled={consulting || !certReady || !keyReady}
          >
            {consulting ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
            Consultar último comprobante
          </Button>
        </div>
      </Card>

      <Card>
        <h3 className="mb-1 flex items-center gap-2 text-base font-semibold text-ink">
          <ShieldCheck size={18} className="text-brand-600" />
          Facturación electrónica ARCA
        </h3>
        <p className="mb-4 text-sm text-ink-muted">
          Cargá los datos fiscales y el certificado que emitiste en ARCA. La app se conecta
          directamente a los servidores oficiales; el certificado y la clave se guardan cifrados en
          esta PC.
        </p>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="CUIT"
            inputMode="numeric"
            placeholder="20304050607"
            value={cuit}
            onChange={(e) => setCuit(e.target.value)}
            hint="11 dígitos, sin guiones."
          />
          <Input
            label="Punto de venta"
            inputMode="numeric"
            placeholder="1"
            value={puntoVenta}
            onChange={(e) => setPuntoVenta(e.target.value)}
            hint="El habilitado en ARCA para web services."
          />
        </div>

        <div className="mt-4">
          <Select
            label="Tu condición frente al IVA"
            value={emisorIva}
            onChange={(e) => setEmisorIva(parseEmisorIva(e.target.value))}
          >
            <option value="monotributo">Monotributo (Factura C)</option>
            <option value="ri">Responsable Inscripto (Factura A/B)</option>
            <option value="exento">Exento (Factura C)</option>
          </Select>
          <p className="mt-1.5 text-xs text-ink-muted">
            Define qué facturas podés emitir. Con RI, WalQo elige A o B según el cliente.
          </p>
        </div>

        <div className="mt-4">
          <span className="field-label">Ambiente</span>
          <div className="mt-1">
            <SegmentToggle
              value={produccion}
              onChange={setProduccion}
              onLabel="Producción"
              offLabel="Homologación"
            />
          </div>
          <p className="mt-1.5 text-xs text-ink-muted">
            Usá <strong>Homologación</strong> para pruebas y <strong>Producción</strong> para
            facturar de verdad.
          </p>
        </div>

        <div className="mt-4">
          <span className="field-label">Modo simulación</span>
          <div className="mt-1">
            <SegmentToggle
              value={simulacion}
              onChange={(v) => void toggleSimulacion(v)}
              onLabel="Simulación"
              offLabel="ARCA real"
            />
          </div>
          <p className="mt-1.5 text-xs text-ink-muted">
            En simulación se ejecuta toda la lógica sin consumir servicios de ARCA. Ideal para
            pruebas de emisión.
          </p>
        </div>
      </Card>

      <Card>
        <h3 className="mb-3 flex items-center gap-2 text-base font-semibold text-ink">
          <FileKey size={18} className="text-brand-600" />
          Certificado y clave privada
        </h3>

        <div className="mb-4 rounded-xl border border-brand-500/30 bg-brand-500/5 p-3">
          <p className="text-sm font-medium text-ink">
            {certStored ? "¿Necesitás un certificado nuevo?" : "¿Todavía no tenés certificado?"}
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">
            {certStored
              ? "Podés generar otra clave y otro pedido. El certificado actual sigue hasta que subas el nuevo de ARCA y guardes."
              : "WalQo arma la clave y el pedido para ARCA. Solo tenés que subir el archivo en ARCA y traer el certificado que te dan."}
            {IS_WEB ? " El pedido se descarga a esta computadora." : ""}
          </p>
          <Button
            type="button"
            className="mt-3 w-full sm:w-auto"
            onClick={() => void generarPedido()}
            disabled={generating}
          >
            {generating ? <Loader2 size={16} className="animate-spin" /> : <FileKey size={16} />}
            Generar pedido de certificado
          </Button>
          {pedido && (
            <p className="mt-2 break-all text-xs text-ink-muted">
              {IS_WEB ? "Descargado: " : "Guardado en Descargas: "}
              <strong className="text-ink">{pedido.archivo}</strong>
            </p>
          )}
          {!pedido && pedidoPendiente && (
            <p className="mt-2 text-xs text-ink-muted">
              {certStored
                ? "Ya generaste un pedido nuevo. El certificado actual sigue en uso hasta que subas el de ARCA y guardes."
                : "Ya generaste un pedido. Si lo volvés a generar, tenés que subir el nuevo en ARCA."}
            </p>
          )}
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] p-3">
            <div className="flex min-w-0 items-center gap-2">
              <FileText size={18} className="shrink-0 text-ink-muted" />
              <div className="min-w-0">
                <p className="text-sm font-medium text-ink">Certificado (.crt / .pem)</p>
                <p className="truncate text-xs text-ink-muted">
                  {certName
                    ? `Nuevo: ${certName}`
                    : certStored
                      ? "Cargado y guardado."
                      : "No cargado."}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {certReady && <BadgeCheck size={18} className="text-green-600" />}
              <Button variant="secondary" onClick={() => pickFile("cert")}>
                <Upload size={16} /> Elegir
              </Button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] p-3">
            <div className="flex min-w-0 items-center gap-2">
              <FileKey size={18} className="shrink-0 text-ink-muted" />
              <div className="min-w-0">
                <p className="text-sm font-medium text-ink">Clave privada (.key / .pem)</p>
                <p className="truncate text-xs text-ink-muted">
                  {keyName
                    ? `Nueva: ${keyName}`
                    : pedidoPendiente
                      ? "La generó WalQo. Se usa sola al subir el certificado de ARCA."
                      : keyStored
                        ? "Cargada y guardada."
                        : "No cargada."}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {(keyReady || pedidoPendiente) && <BadgeCheck size={18} className="text-green-600" />}
              <Button variant="secondary" onClick={() => pickFile("key")}>
                <Upload size={16} /> Elegir
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {error && <Alert variant="danger">{error}</Alert>}

      {result && (
        <Alert variant={result.ok ? "success" : "danger"}>
          <div className="space-y-1">
            <p className="font-semibold">{result.mensaje}</p>
            {result.ok && (
              <p className="text-sm">
                Ambiente: {result.ambiente} · Servidores:{" "}
                {result.servidores_ok ? "OK" : "con demoras"} · Token válido hasta{" "}
                {result.ta_expira}
              </p>
            )}
            {result.detalle && <p className="text-sm opacity-90">{result.detalle}</p>}
          </div>
        </Alert>
      )}

      {report && (
        <Card>
          <h3 className="mb-3 flex items-center gap-2 text-base font-semibold text-ink">
            <ShieldCheck size={18} className={report.ok ? "text-green-600" : "text-semantic-danger"} />
            Validación de instalación
          </h3>
          <ul className="space-y-1.5">
            {report.pasos.map((paso) => (
              <li key={paso.nombre} className="flex items-start gap-2 text-sm">
                <span className="mt-0.5 shrink-0">
                  {paso.ok === true && <Check size={16} className="text-green-600" />}
                  {paso.ok === false && <X size={16} className="text-semantic-danger" />}
                  {paso.ok === null && <CircleSlash size={16} className="text-ink-muted" />}
                </span>
                <span className="min-w-0">
                  <span className="font-medium text-ink">{paso.nombre}</span>
                  {paso.detalle && (
                    <span className="text-ink-muted"> — {paso.detalle}</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
          {!report.ok && report.fallo_en && (
            <p className="mt-3 text-sm font-medium text-semantic-danger">
              Se detuvo en: {report.fallo_en}
            </p>
          )}
        </Card>
      )}

      <div className="flex flex-wrap gap-3">
        <Button onClick={save} disabled={saving}>
          {saving ? <Loader2 size={16} className="animate-spin" /> : <ShieldCheck size={16} />}
          Guardar configuración
        </Button>
        <Button
          variant="secondary"
          onClick={validate}
          disabled={validating || !certReady || !keyReady}
        >
          {validating ? <Loader2 size={16} className="animate-spin" /> : <BadgeCheck size={16} />}
          Validar instalación
        </Button>
      </div>
      <p className="text-xs text-ink-muted">
        Guardá los cambios antes de probar. «Probar conexión» verifica el acceso a ARCA; «Validar
        instalación» revisa certificado, clave y emisión de prueba.
      </p>
    </div>
  );
}
