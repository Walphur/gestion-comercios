import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Banknote,
  Barcode,
  ChevronRight,
  SlidersHorizontal,
  Building2,
  Check,
  ClipboardList,
  CreditCard,
  Lock,
  Nfc,
  PenLine,
  Plus,
  Minus,
  QrCode,
  ReceiptText,
  Repeat,
  Search,
  ShoppingCart,
  Smartphone,
  Trash2,
  Wallet,
  ScrollText,
  type LucideIcon,
} from "lucide-react";
import MercadoPagoQrModal from "../components/MercadoPagoQrModal";
import PaywayQrModal from "../components/PaywayQrModal";
import BulkWeightSaleModal from "../components/BulkWeightSaleModal";
import BagLooseSaleModal from "../components/BagLooseSaleModal";
import PosQuickPickGrid from "../components/PosQuickPickGrid";
import PosCartaMenu from "../components/PosCartaMenu";
import PosSaleTabs, { type PosSaleTabSummary } from "../components/PosSaleTabs";
import ProductThumb from "../components/ProductThumb";
import PromoBefore from "../components/PromoBefore";
import CustomerPicker from "../components/CustomerPicker";
import SaleNoteField from "../components/SaleNoteField";
import CheckPaymentFields, { emptyCheckDraft, type CheckDraft } from "../components/CheckPaymentFields";
import { CF_ID_THRESHOLD, isValidDni } from "../lib/checks";
import { normalizeSaleNote } from "../lib/saleNote";
import SaleShareModal from "../components/SaleShareModal";
import { Button, Modal, EmptyState, numberFieldFocusProps } from "../components/ui";
import { KeyCap, ShortcutBar } from "../components/KeyboardShortcut";
import { rubroSupportsBulkWeight } from "../config/rubros";
import { getCreditLabels } from "../config/creditLabels";
import { useAppConfig } from "../context/AppConfig";
import { useAuth } from "../context/AuthContext";
import { usePlanEntitlements } from "../hooks/usePlanEntitlements";
import { useIsMobile } from "../hooks/useIsMobile";
import { getSetting } from "../db/settings";
import {
  getProductWarrantyDefaultMonths,
  resolveLineWarrantyMonths,
} from "../db/productWarrantySettings";
import { maybeTrackFirstSale } from "../lib/appEvents";
import { findActiveProductByName, findProductForScan, getProduct, listProducts } from "../db/products";
import { listWorkshopResources } from "../db/workshopResources";
import { getAppointment, setAppointmentStatus } from "../db/appointments";
import { resolveScaleBarcodeScan } from "../lib/scaleBarcode";
import {
  activeQrPaymentIds,
  loadQrProviders,
  qrProviderLabel,
  type QrPaymentProvider,
} from "../lib/posQrProviders";
import { listCategories } from "../db/categories";
import { listBrands } from "../db/brands";
import { listSuppliers } from "../db/suppliers";
import ProductFilters, {
  toProductFilter,
  type CatalogFilterValues,
} from "../components/ProductFilters";
import type { Brand, Category, Supplier, WorkshopResource } from "../types";
import { getVariant, listVariants } from "../db/variants";
import { syncCashSessionStorage } from "../db/cash";
import { recordSale, type SaleOrderType } from "../db/sales";
import {
  createCustomer,
  findCustomerByPhone,
  getCustomer,
} from "../db/customers";
import { phoneToLocalDisplay } from "../lib/phoneFormat";
import { listKitComponents } from "../db/kits";
import PosPendingOrders from "../components/PosPendingOrders";
import PosWebOrders from "../components/PosWebOrders";
import {
  isWebOrderPaid,
  markWebOrderCharged,
  markWebTableClosed,
  webOrderTotal,
  type WebOrder,
} from "../lib/webOrders";
import {
  getTableOrder,
  isChargeableTableItem,
  listTableOrderItems,
  settleTableOrderPayment,
  tableLabel,
} from "../db/tables";
import { refreshTableAlerts } from "../lib/tables";
import { scheduleOwnerPortalPush } from "../lib/ownerPortalPush";
import { getPosQuickPickProducts } from "../db/posQuickPick";
import { getMpConfigStatus, getPaywayConfigStatus, printSaleReceipt } from "../lib/posIntegrations";
import { printKitchenTicketsByStation } from "../lib/prints/kitchenTicket";
import { createKitchenTicketsForSale } from "../db/kitchen";
import { isProductAvailableByMenuSchedule } from "../lib/menuSchedule";
import { notifyIntelligenceDataChanged } from "../lib/intelligenceRefresh";
import { logAuditAction, queueFiscalInvoice } from "../lib/tauri";
import { followFiscalInvoice } from "../lib/fiscalFeedback";
import {
  canEmitFacturaA,
  cbteLabel,
  parseEmisorIva,
  resolveFacturaTipo,
  type EmisorIva,
  CBTE,
} from "../lib/fiscalCbte";
import type { Product, ProductVariant } from "../types";
import { formatMoney, formatQty, formatUnitShort, MP_QR_MIN_AMOUNT } from "../lib/format";
import { confirmAction } from "../lib/confirm";
import { showFlash, showUserError, showUserSuccess } from "../lib/notice";
import { productSoldByWeight } from "../lib/weightSale";
import {
  formatBagLooseStock,
  productSellsLoose,
  type BagLooseMode,
} from "../lib/bagLoose";
import {
  clampAdjustPct,
  discountedLineTotal,
  exactDiscountPctFromFinalPrice,
  lineSubtotal,
  roundMoney,
} from "../lib/discount";
import { parseQtyDiscounts, qtyDiscountPctFor } from "../lib/qtyDiscount";
import {
  internalDiscountForPaymentSurcharge,
  loadPaymentSurcharges,
  surchargePctForMethod,
  type PaymentSurchargeMap,
} from "../lib/paymentSurcharges";
import { CreditInstallmentsPicker } from "../components/ChargePaymentFields";
import TransferAccountSelect, { useTransferAccounts } from "../components/TransferAccountSelect";
import { isTransferMethod, SANLUISENA_METHOD } from "../lib/paymentOptions";
import type { SalePaymentLine } from "../db/salePayments";
import PosModifierModal from "../components/PosModifierModal";
import PosFreeSaleModal, { isFreeCartProduct, type FreeSaleDraft } from "../components/PosFreeSaleModal";
import { listHeldStock, type HeldStock } from "../db/acopio";
import type { ProductModifier } from "../db/modifiers";
import { isEmpanadaProduct } from "../lib/empanadaCook";
import { listProductModifiers } from "../db/modifiers";
import EditableAmountInput from "../components/EditableAmountInput";
import AdjustPctInput from "../components/AdjustPctInput";
import UnitPickerModal, { unitSummary } from "../components/phone/UnitPickerModal";
import TradeInModal, { type TradeInDraft } from "../components/phone/TradeInModal";
import {
  findSellableUnit,
  findUnitStatusByCode,
  getPhoneSettings,
  listAvailableUnits,
  recordSaleWithPhoneUnits,
  warrantyMonthsFor,
  type ProductUnit,
  type UnitSaleLine,
} from "../db/phoneUnits";
import { getUsdRate, usdToArs } from "../lib/usdRate";
import { UNIT_STATUS_LABELS } from "../lib/imei";

interface CartItem {
  key: string;
  product: Product;
  variant: ProductVariant | null;
  label: string;
  unitPrice: number;
  qty: number;
  stockFactor: number;
  discountPct: number;
  /** Monto exacto a cobrar por línea (si el cajero lo escribió a mano). */
  lineTargetTotal: number | null;
  modifiers: ProductModifier[];
  /** Equipo con IMEI/serie: la línea es siempre 1 unidad. */
  unit?: ProductUnit | null;
  /** El cajero tocó el ajuste o el importe: el descuento por cantidad ya no lo pisa. */
  discountManual?: boolean;
  /** Bolsa cerrada o suelto por kg. */
  bagLooseMode?: BagLooseMode | null;
  /** Nombre y precio escritos en el momento, sin producto del catálogo. */
  freeSale?: boolean;
  /** El cliente paga y deja esta línea en el local. */
  holdAcopio?: boolean;
}

function cartLineIsFree(i: CartItem): boolean {
  return Boolean(i.freeSale) || isFreeCartProduct(i.product.id);
}

function nextFreeSaleSeq(tabs: { draft: { cart: CartItem[] } }[]): number {
  let max = 0;
  for (const tab of tabs) {
    for (const item of tab.draft.cart) {
      const match = /^free:(\d+)$/.exec(item.key);
      if (match) max = Math.max(max, Number(match[1]));
      if (item.product?.id < 0) max = Math.max(max, -item.product.id);
    }
  }
  return max + 1;
}

/** Aplica el escalón de descuento por cantidad del producto, salvo que el cajero haya puesto otro ajuste. */
function withQtyDiscount(i: CartItem): CartItem {
  if (i.unit || i.discountManual || i.lineTargetTotal != null) return i;
  const tiers = parseQtyDiscounts(i.product.qty_discounts);
  if (tiers.length === 0) return i;
  const pct = qtyDiscountPctFor(tiers, i.qty * i.stockFactor);
  return pct === i.discountPct ? i : { ...i, discountPct: pct };
}

function qtyDiscountApplied(i: CartItem): boolean {
  if (i.discountManual || i.lineTargetTotal != null || i.discountPct <= 0) return false;
  const tiers = parseQtyDiscounts(i.product.qty_discounts);
  return tiers.length > 0 && qtyDiscountPctFor(tiers, i.qty * i.stockFactor) === i.discountPct;
}

type ChargingTableState = {
  orderId: number;
  number: number;
  label: string;
  /** null = todos los cobrables; si hay ids, cobro parcial. */
  itemIds: number[] | null;
};

type ChargingAppointmentState = { id: number; title: string };

interface PosSaleDraft {
  cart: CartItem[];
  customerId: number | "";
  globalDiscount: number;
  globalTargetTotal: number | null;
  tipPct: number | "";
  tipAmount: number;
  printKitchen: boolean;
  orderType: SaleOrderType;
  pickupName: string;
  pickupPhone: string;
  deliveryAddress: string;
  savePickupAsCustomer: boolean;
  payment: string;
  installments: number;
  combinePay: boolean;
  splitLines: SplitLine[];
  payNowAmount: number | "";
  payNowMethod: string;
  transferAccountId: number | null;
  saleNote: string;
  paid: number | "";
  tradeIn: TradeInDraft | null;
  invoiceThisSale: boolean;
  offerShareAfter: boolean;
  resourceId: number | "";
  chargingAppointment: ChargingAppointmentState | null;
  chargingWebOrder: WebOrder | null;
  webOrderWarnings: string[];
  chargingTable: ChargingTableState | null;
}

interface SplitLine {
  method: string;
  amount: number | "";
  accountId?: number | null;
}

interface PosSaleTab {
  id: string;
  number: number;
  draft: PosSaleDraft;
}

const MAX_SALE_TABS = 4;
const POS_TABS_STORAGE_KEY = "walqo:pos-sale-tabs:v1";

function createEmptySaleDraft(defaultResourceId: number | "" = ""): PosSaleDraft {
  return {
    cart: [],
    customerId: "",
    globalDiscount: 0,
    globalTargetTotal: null,
    tipPct: "",
    tipAmount: 0,
    printKitchen: true,
    orderType: "counter",
    pickupName: "",
    pickupPhone: "",
    deliveryAddress: "",
    savePickupAsCustomer: true,
    payment: "efectivo",
    installments: 1,
    combinePay: false,
    splitLines: [
      { method: "efectivo", amount: "" },
      { method: "débito", amount: "" },
    ],
    payNowAmount: "",
    payNowMethod: "efectivo",
    transferAccountId: null,
    saleNote: "",
    paid: "",
    tradeIn: null,
    invoiceThisSale: false,
    offerShareAfter: false,
    resourceId: defaultResourceId,
    chargingAppointment: null,
    chargingWebOrder: null,
    webOrderWarnings: [],
    chargingTable: null,
  };
}

function cartItemCount(items: CartItem[]): number {
  return items.reduce(
    (n, i) =>
      n +
      (i.bagLooseMode === "loose" || productSoldByWeight(i.product.unit)
        ? 1
        : i.qty),
    0,
  );
}

function isSaleDraftEmpty(d: PosSaleDraft): boolean {
  return (
    d.cart.length === 0 &&
    !d.chargingTable &&
    !d.chargingWebOrder &&
    !d.chargingAppointment &&
    !d.tradeIn &&
    !d.saleNote.trim()
  );
}

function specialChargeLabel(d: PosSaleDraft): string | null {
  if (d.chargingTable) return d.chargingTable.label;
  if (d.chargingWebOrder) return `Pedido #${d.chargingWebOrder.code}`;
  if (d.chargingAppointment) return `Turno: ${d.chargingAppointment.title}`;
  return null;
}

function makeSaleTabId(): string {
  return `sale-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function nextSaleTabNumber(tabs: PosSaleTab[]): number {
  const used = new Set(tabs.map((t) => t.number));
  for (let n = 1; n <= MAX_SALE_TABS + 1; n++) {
    if (!used.has(n)) return n;
  }
  return tabs.length + 1;
}

function loadInitialSaleTabs(): { tabs: PosSaleTab[]; activeTabId: string } {
  const fallbackTab: PosSaleTab = {
    id: makeSaleTabId(),
    number: 1,
    draft: createEmptySaleDraft(),
  };
  try {
    const raw = sessionStorage.getItem(POS_TABS_STORAGE_KEY);
    if (!raw) return { tabs: [fallbackTab], activeTabId: fallbackTab.id };
    const parsed = JSON.parse(raw) as { tabs?: unknown; activeTabId?: unknown };
    if (!Array.isArray(parsed.tabs) || parsed.tabs.length === 0) {
      return { tabs: [fallbackTab], activeTabId: fallbackTab.id };
    }
    const validTabs: PosSaleTab[] = [];
    for (const item of parsed.tabs.slice(0, MAX_SALE_TABS)) {
      if (!item || typeof item !== "object") continue;
      const t = item as Partial<PosSaleTab>;
      if (
        typeof t.id !== "string" ||
        typeof t.number !== "number" ||
        !t.draft ||
        typeof t.draft !== "object"
      ) {
        continue;
      }
      const base = createEmptySaleDraft();
      const draft: PosSaleDraft = {
        ...base,
        ...t.draft,
        cart: Array.isArray(t.draft.cart) ? t.draft.cart : [],
        splitLines:
          Array.isArray(t.draft.splitLines) && t.draft.splitLines.length >= 2
            ? t.draft.splitLines
            : base.splitLines,
        webOrderWarnings: Array.isArray(t.draft.webOrderWarnings)
          ? t.draft.webOrderWarnings
          : [],
      };
      validTabs.push({ id: t.id, number: t.number, draft });
    }
    if (validTabs.length === 0) {
      return { tabs: [fallbackTab], activeTabId: fallbackTab.id };
    }
    const activeTabId =
      typeof parsed.activeTabId === "string" &&
      validTabs.some((t) => t.id === parsed.activeTabId)
        ? parsed.activeTabId
        : validTabs[0]!.id;
    return { tabs: validTabs, activeTabId };
  } catch {
    return { tabs: [fallbackTab], activeTabId: fallbackTab.id };
  }
}

/** Tarjetas en la grilla de resultados del POS: más que esto traba el render en PCs lentas. */
const POS_SEARCH_LIMIT = 120;

const PAYMENT_LABELS: Record<string, string> = {
  efectivo: "Efectivo",
  débito: "Débito",
  crédito: "Crédito",
  transferencia: "Transferencia",
  cheque: "Cheque",
  sanluisena: "Sanluiseña",
  qr: "QR (manual)",
  mercadopago: "Mercado Pago QR",
  payway: "Payway QR",
  fiado: "Fiado / cuenta corriente", // se pisa por rubro con getCreditLabels().long
};

const PAYMENT_ICONS: Record<string, LucideIcon> = {
  efectivo: Banknote,
  débito: CreditCard,
  crédito: CreditCard,
  transferencia: Building2,
  cheque: ScrollText,
  sanluisena: Smartphone,
  qr: QrCode,
  mercadopago: Smartphone,
  payway: QrCode,
  fiado: Nfc,
};

const PAYMENT_SHORTCUTS = ["F3", "F4", "F5", "F6", "F7"] as const;

/** Texto corto del botón. El medio guardado sigue siendo el id (efectivo, fiado, …). */
const PAYMENT_BUTTON_LABELS: Record<string, string> = {
  efectivo: "Efectivo",
  débito: "Débito",
  crédito: "Crédito",
  transferencia: "Transferencia",
  cheque: "Cheque",
  sanluisena: "Sanluiseña",
  qr: "QR",
  mercadopago: "Mercado Pago",
  payway: "Payway",
  fiado: "Fiado", // se pisa por rubro con getCreditLabels().button
};

/** Tinte del botón. El id que se guarda no cambia. */
const PAYMENT_TONES: Record<string, string> = {
  efectivo: "cash",
  débito: "debit",
  crédito: "credit",
  transferencia: "transfer",
  cheque: "transfer",
  sanluisena: "qr",
  qr: "qr",
  mercadopago: "mp",
  payway: "payway",
  fiado: "account",
};

const checkoutControlClass =
  "h-10 w-full min-w-0 rounded-lg border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] px-3 text-sm tabular-nums text-ink outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 dark:focus:ring-brand-900";

function CheckoutRow({
  label,
  children,
  className = "",
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex items-center justify-between gap-3 ${className}`}>
      <span className="shrink-0 text-sm text-ink-muted">{label}</span>
      <div className="min-w-0 flex-1 text-right">{children}</div>
    </div>
  );
}

function cartLineFinal(i: CartItem): number {
  if (i.lineTargetTotal != null) return i.lineTargetTotal;
  return discountedLineTotal(i.unitPrice, i.qty, i.discountPct);
}

export default function POS() {
  const {
    currency,
    features,
    rubroDef,
    businessName,
    phoneStore,
    posFulfillmentEnabled,
    kitchenEnabled,
    checksEnabled,
    sanluisenaEnabled,
    acopioEnabled,
  } = useAppConfig();
  const { user, canViewStock } = useAuth();
  const { mercadoPago } = usePlanEntitlements();
  const initialTabsRef = useRef<{ tabs: PosSaleTab[]; activeTabId: string } | null>(null);
  if (initialTabsRef.current === null) {
    initialTabsRef.current = loadInitialSaleTabs();
  }
  const initialActiveDraft =
    initialTabsRef.current.tabs.find((t) => t.id === initialTabsRef.current!.activeTabId)?.draft ??
    initialTabsRef.current.tabs[0]!.draft;

  const [saleTabs, setSaleTabs] = useState<PosSaleTab[]>(() => initialTabsRef.current!.tabs);
  const [activeTabId, setActiveTabId] = useState<string>(() => initialTabsRef.current!.activeTabId);

  const [scan, setScan] = useState("");
  const [customerId, setCustomerId] = useState<number | "">(() => initialActiveDraft.customerId);
  const [catalogFilters, setCatalogFilters] = useState<CatalogFilterValues>({
    categoryId: "",
    brandId: "",
    supplierId: "",
  });
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [results, setResults] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>(() => initialActiveDraft.cart);
  const [heldStock, setHeldStock] = useState<HeldStock>({ product: {}, variant: {} });
  const [globalDiscount, setGlobalDiscount] = useState(() => initialActiveDraft.globalDiscount);
  const [globalTargetTotal, setGlobalTargetTotal] = useState<number | null>(
    () => initialActiveDraft.globalTargetTotal,
  );
  const [tipPct, setTipPct] = useState<number | "">(() => initialActiveDraft.tipPct);
  const [tipAmount, setTipAmount] = useState(() => initialActiveDraft.tipAmount);
  const [printKitchen, setPrintKitchen] = useState(() => initialActiveDraft.printKitchen);
  const [orderType, setOrderType] = useState<SaleOrderType>(() => initialActiveDraft.orderType);
  const [pickupName, setPickupName] = useState(() => initialActiveDraft.pickupName);
  const [pickupPhone, setPickupPhone] = useState(() => initialActiveDraft.pickupPhone);
  const [deliveryAddress, setDeliveryAddress] = useState(() => initialActiveDraft.deliveryAddress);
  /** Si no hay cliente elegido, guardar nombre/teléfono en Clientes al cobrar. */
  const [savePickupAsCustomer, setSavePickupAsCustomer] = useState(
    () => initialActiveDraft.savePickupAsCustomer,
  );
  const [pendingOrdersKey, setPendingOrdersKey] = useState(0);
  const [payment, setPayment] = useState(() => initialActiveDraft.payment);
  const [installments, setInstallments] = useState(() => initialActiveDraft.installments);
  /** Cobro con 2+ medios (ej. efectivo + tarjeta). */
  const [combinePay, setCombinePay] = useState(() => initialActiveDraft.combinePay);
  const [splitLines, setSplitLines] = useState<SplitLine[]>(
    () => initialActiveDraft.splitLines,
  );
  /** En cuenta corriente: cuánto paga ahora (el resto queda anotado). */
  const [payNowAmount, setPayNowAmount] = useState<number | "">(
    () => initialActiveDraft.payNowAmount,
  );
  const [payNowMethod, setPayNowMethod] = useState(() => initialActiveDraft.payNowMethod);
  const [transferAccountId, setTransferAccountId] = useState<number | null>(
    () => initialActiveDraft.transferAccountId ?? null,
  );
  const transferAccounts = useTransferAccounts();
  const [saleNote, setSaleNote] = useState(() => initialActiveDraft.saleNote);
  const [paymentSurcharges, setPaymentSurcharges] = useState<PaymentSurchargeMap>({});
  const [paid, setPaid] = useState<number | "">(() => initialActiveDraft.paid);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const isMobile = useIsMobile();
  /** Celular: la venta actual se abre a pantalla completa encima del catálogo. */
  const [cartOpen, setCartOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const checkoutBusyRef = useRef(false);
  const saleInFlightRef = useRef(false);
  const [cashSessionId, setCashSessionId] = useState<number | null>(null);
  const [picker, setPicker] = useState<{ product: Product; variants: ProductVariant[] } | null>(null);
  const [freeSaleOpen, setFreeSaleOpen] = useState(false);
  const [freeSaleName, setFreeSaleName] = useState("");
  const freeSaleSeq = useRef(nextFreeSaleSeq(initialTabsRef.current!.tabs));
  const [bulkProduct, setBulkProduct] = useState<Product | null>(null);
  const [bagLooseProduct, setBagLooseProduct] = useState<Product | null>(null);
  const [modifierPick, setModifierPick] = useState<{
    product: Product;
    modifiers: ProductModifier[];
    variant?: ProductVariant | null;
    cook?: string | null;
  } | null>(null);
  const [cookPick, setCookPick] = useState<Product | null>(null);
  const [unitPick, setUnitPick] = useState<{ product: Product; units: ProductUnit[] } | null>(null);
  const [usdRate, setUsdRate] = useState<number | null>(null);
  const [tradeIn, setTradeIn] = useState<TradeInDraft | null>(() => initialActiveDraft.tradeIn);
  const [tradeInOpen, setTradeInOpen] = useState(false);
  const [quickPick, setQuickPick] = useState<{ favorites: Product[]; topSellers: Product[] }>({
    favorites: [],
    topSellers: [],
  });
  const [mpConfig, setMpConfig] = useState({
    enabled: false,
    configured: false,
    simulation: false,
  });
  const [paywayConfig, setPaywayConfig] = useState({
    enabled: false,
    configured: false,
    simulation: false,
  });
  const [mpCheckoutOpen, setMpCheckoutOpen] = useState(false);
  const [paywayCheckoutOpen, setPaywayCheckoutOpen] = useState(false);
  const [fiscalEnabled, setFiscalEnabled] = useState(false);
  const [invoiceThisSale, setInvoiceThisSale] = useState(() => initialActiveDraft.invoiceThisSale);
  const [fiscalDni, setFiscalDni] = useState("");
  const [checkDrafts, setCheckDrafts] = useState<CheckDraft[]>([]);
  const [emisorIva, setEmisorIva] = useState<EmisorIva>("monotributo");
  const [customerFiscal, setCustomerFiscal] = useState<{
    document: string | null;
    iva_condition: number | null;
  } | null>(null);
  const [shareSaleId, setShareSaleId] = useState<number | null>(null);
  const [shareAfterSaleAuto, setShareAfterSaleAuto] = useState(false);
  const [offerShareAfter, setOfferShareAfter] = useState(() => initialActiveDraft.offerShareAfter);
  const [qrProviders, setQrProviders] = useState<QrPaymentProvider[]>([]);
  const [professionals, setProfessionals] = useState<WorkshopResource[]>([]);
  const [resourceId, setResourceId] = useState<number | "">(() => initialActiveDraft.resourceId);
  /** Turno que se está cobrando (viene de la agenda). */
  const [chargingAppointment, setChargingAppointment] = useState<ChargingAppointmentState | null>(
    () => initialActiveDraft.chargingAppointment,
  );
  /** Pedido de la tienda web que está en el carrito. */
  const [chargingWebOrder, setChargingWebOrder] = useState<WebOrder | null>(
    () => initialActiveDraft.chargingWebOrder,
  );
  const [webOrderWarnings, setWebOrderWarnings] = useState<string[]>(
    () => initialActiveDraft.webOrderWarnings,
  );
  /** Cuenta de mesa en el carrito; al cobrar, cierra o deja abierto según ítems. */
  const [chargingTable, setChargingTable] = useState<ChargingTableState | null>(
    () => initialActiveDraft.chargingTable,
  );
  const location = useLocation();
  const navigate = useNavigate();
  const scanRef = useRef<HTMLInputElement>(null);
  const paidRef = useRef<HTMLInputElement>(null);
  /** Escaneos en cola: se procesan de a uno para que un lector rápido no pise el código siguiente. */
  const scanQueueRef = useRef<Promise<void>>(Promise.resolve());
  const scansPendingRef = useRef(0);
  /** Invalida búsquedas en curso cuyo resultado llega después de limpiar el campo. */
  const searchSeqRef = useRef(0);
  const resultsQueryRef = useRef("");

  const creditLabels = getCreditLabels(rubroDef.id);
  const bulkWeightEnabled = rubroSupportsBulkWeight(rubroDef);
  const posCarta = Boolean(rubroDef.posCarta);
  const posFulfillment = Boolean(rubroDef.posFulfillment) && posFulfillmentEnabled;
  const posTip = Boolean(rubroDef.posTip);
  const posKitchenTicket = Boolean(rubroDef.posKitchenTicket) && kitchenEnabled;
  const posProfessional = Boolean(rubroDef.posProfessional);
  const defaultResourceId: number | "" = professionals.length === 1 ? professionals[0].id : "";

  const captureCurrentDraft = (): PosSaleDraft => ({
    cart,
    customerId,
    globalDiscount,
    globalTargetTotal,
    tipPct,
    tipAmount,
    printKitchen,
    orderType,
    pickupName,
    pickupPhone,
    deliveryAddress,
    savePickupAsCustomer,
    payment,
    installments,
    combinePay,
    splitLines,
    payNowAmount,
    payNowMethod,
    transferAccountId,
    saleNote,
    paid,
    tradeIn,
    invoiceThisSale,
    offerShareAfter,
    resourceId,
    chargingAppointment,
    chargingWebOrder,
    webOrderWarnings,
    chargingTable,
  });

  const applyDraft = (d: PosSaleDraft) => {
    setCart(d.cart);
    setCustomerId(d.customerId);
    setGlobalDiscount(d.globalDiscount);
    setGlobalTargetTotal(d.globalTargetTotal);
    setTipPct(d.tipPct);
    setTipAmount(d.tipAmount);
    setPrintKitchen(d.printKitchen);
    setOrderType(d.orderType);
    setPickupName(d.pickupName);
    setPickupPhone(d.pickupPhone);
    setDeliveryAddress(d.deliveryAddress);
    setSavePickupAsCustomer(d.savePickupAsCustomer);
    setPayment(d.payment);
    setInstallments(d.installments);
    setCombinePay(d.combinePay);
    setSplitLines(d.splitLines);
    setPayNowAmount(d.payNowAmount);
    setPayNowMethod(d.payNowMethod);
    setTransferAccountId(d.transferAccountId ?? null);
    setSaleNote(d.saleNote);
    setPaid(d.paid);
    setTradeIn(d.tradeIn);
    setInvoiceThisSale(d.invoiceThisSale);
    setOfferShareAfter(d.offerShareAfter);
    setResourceId(d.resourceId === "" ? defaultResourceId : d.resourceId);
    setChargingAppointment(d.chargingAppointment);
    setChargingWebOrder(d.chargingWebOrder);
    setWebOrderWarnings(d.webOrderWarnings);
    setChargingTable(d.chargingTable);
  };

  function switchSaleTab(targetId: string) {
    if (targetId === activeTabId) return;
    const target = saleTabs.find((t) => t.id === targetId);
    if (!target) return;
    const currentDraft = captureCurrentDraft();
    setSaleTabs((prev) =>
      prev.map((t) => (t.id === activeTabId ? { ...t, draft: currentDraft } : t)),
    );
    setActiveTabId(targetId);
    applyDraft(target.draft);
    setCheckoutOpen(false);
    if (!isMobile) window.setTimeout(() => scanRef.current?.focus(), 0);
  }

  function addSaleTab() {
    if (saleTabs.length >= MAX_SALE_TABS) return;
    const currentDraft = captureCurrentDraft();
    const newTab: PosSaleTab = {
      id: makeSaleTabId(),
      number: nextSaleTabNumber(saleTabs),
      draft: createEmptySaleDraft(defaultResourceId),
    };
    setSaleTabs((prev) => [
      ...prev.map((t) => (t.id === activeTabId ? { ...t, draft: currentDraft } : t)),
      newTab,
    ]);
    setActiveTabId(newTab.id);
    applyDraft(newTab.draft);
    setCheckoutOpen(false);
    if (!isMobile) window.setTimeout(() => scanRef.current?.focus(), 0);
  }

  function closeSaleTab(targetId: string) {
    if (saleTabs.length <= 1) return;
    const idx = saleTabs.findIndex((t) => t.id === targetId);
    if (idx === -1) return;
    const isClosingActive = targetId === activeTabId;
    const targetDraft = isClosingActive ? captureCurrentDraft() : saleTabs[idx]!.draft;
    if (!isSaleDraftEmpty(targetDraft)) return;
    const remaining = saleTabs.filter((t) => t.id !== targetId);
    setSaleTabs(remaining);
    if (isClosingActive) {
      const nextTab = remaining[Math.max(0, idx - 1)] ?? remaining[0]!;
      setActiveTabId(nextTab.id);
      applyDraft(nextTab.draft);
      setCheckoutOpen(false);
    }
    if (!isMobile) window.setTimeout(() => scanRef.current?.focus(), 0);
  }

  const otherTabUnitOwner = new Map<number, number>();
  for (const t of saleTabs) {
    if (t.id === activeTabId) continue;
    for (const item of t.draft.cart) {
      if (item.unit) otherTabUnitOwner.set(item.unit.id, t.number);
    }
  }

  const currentDraftPreview = captureCurrentDraft();
  const saleTabSummaries: PosSaleTabSummary[] = saleTabs.map((t) => {
    const d = t.id === activeTabId ? currentDraftPreview : t.draft;
    return {
      id: t.id,
      number: t.number,
      itemCount: cartItemCount(d.cart),
      isEmpty: isSaleDraftEmpty(d),
      specialLabel: specialChargeLabel(d),
    };
  });
  const activeSaleTabNumber =
    saleTabs.find((t) => t.id === activeTabId)?.number ?? 1;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const snapshotTabs = saleTabs.map((t) =>
        t.id === activeTabId ? { ...t, draft: captureCurrentDraft() } : t,
      );
      try {
        sessionStorage.setItem(
          POS_TABS_STORAGE_KEY,
          JSON.stringify({ tabs: snapshotTabs, activeTabId }),
        );
      } catch {
        // Si sessionStorage no está disponible o está lleno, las pestañas siguen en memoria.
      }
    }, 300);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- captura todos los campos del borrador activo
  }, [
    saleTabs,
    activeTabId,
    cart,
    customerId,
    globalDiscount,
    globalTargetTotal,
    tipPct,
    tipAmount,
    printKitchen,
    orderType,
    pickupName,
    pickupPhone,
    deliveryAddress,
    savePickupAsCustomer,
    payment,
    installments,
    combinePay,
    splitLines,
    payNowAmount,
    payNowMethod,
    transferAccountId,
    saleNote,
    paid,
    tradeIn,
    invoiceThisSale,
    offerShareAfter,
    resourceId,
    chargingAppointment,
    chargingWebOrder,
    webOrderWarnings,
    chargingTable,
  ]);

  const cajaAbierta = cashSessionId != null;

  useEffect(() => {
    if (cart.length === 0 || !isMobile) setCartOpen(false);
  }, [cart.length, isMobile]);

  const paymentMethods = [
    "efectivo",
    "débito",
    "crédito",
    "transferencia",
    ...activeQrPaymentIds(qrProviders),
    ...(mercadoPago && mpConfig.enabled && mpConfig.configured ? ["mercadopago"] : []),
    ...(mercadoPago && paywayConfig.enabled && paywayConfig.configured ? ["payway"] : []),
    ...(sanluisenaEnabled ? [SANLUISENA_METHOD] : []),
    ...(checksEnabled ? ["cheque"] : []),
    ...(features.customers ? ["fiado"] : []),
  ];
  const isFiado = payment === "fiado";
  const splitMethods = paymentMethods.filter(
    (m) => m !== "mercadopago" && m !== "payway" && m !== "fiado",
  );

  const quickPickTimerRef = useRef<number | null>(null);
  const reloadQuickPick = useCallback(() => {
    getPosQuickPickProducts()
      .then(setQuickPick)
      .catch(console.error);
  }, []);
  const scheduleQuickPickReload = useCallback(() => {
    if (quickPickTimerRef.current != null) window.clearTimeout(quickPickTimerRef.current);
    quickPickTimerRef.current = window.setTimeout(() => {
      quickPickTimerRef.current = null;
      reloadQuickPick();
    }, 800);
  }, [reloadQuickPick]);
  useEffect(() => {
    return () => {
      if (quickPickTimerRef.current != null) window.clearTimeout(quickPickTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (cajaAbierta) reloadQuickPick();
    getMpConfigStatus()
      .then(setMpConfig)
      .catch(() => setMpConfig({ enabled: false, configured: false, simulation: false }));
    getPaywayConfigStatus()
      .then(setPaywayConfig)
      .catch(() => setPaywayConfig({ enabled: false, configured: false, simulation: false }));
    getSetting("fiscal_enabled")
      .then((v) => setFiscalEnabled(v === "1"))
      .catch(() => setFiscalEnabled(false));
    getSetting("arca_emisor_iva")
      .then((v) => setEmisorIva(parseEmisorIva(v)))
      .catch(() => setEmisorIva("monotributo"));
    getSetting("pos_share_after_sale")
      .then((v) => setShareAfterSaleAuto(v === "1"))
      .catch(() => setShareAfterSaleAuto(false));
    loadQrProviders()
      .then(setQrProviders)
      .catch(() => setQrProviders([]));
    loadPaymentSurcharges()
      .then(setPaymentSurcharges)
      .catch(() => setPaymentSurcharges({}));
  }, [cajaAbierta, reloadQuickPick]);

  useEffect(() => {
    if (customerId === "" || customerId == null) {
      setCustomerFiscal(null);
      return;
    }
    let cancelled = false;
    void getCustomer(customerId)
      .then((c) => {
        if (cancelled || !c) {
          if (!cancelled) setCustomerFiscal(null);
          return;
        }
        setCustomerFiscal({ document: c.document, iva_condition: c.iva_condition });
      })
      .catch(() => {
        if (!cancelled) setCustomerFiscal(null);
      });
    return () => {
      cancelled = true;
    };
  }, [customerId]);

  useEffect(() => {
    if (!phoneStore) return;
    getUsdRate()
      .then((r) => setUsdRate(r.effective || null))
      .catch(() => setUsdRate(null));
  }, [phoneStore, cajaAbierta]);

  useEffect(() => {
    syncCashSessionStorage().then(setCashSessionId);
    const id = setInterval(() => {
      void syncCashSessionStorage().then(setCashSessionId);
    }, 5000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (cajaAbierta) scanRef.current?.focus();
  }, [cajaAbierta]);

  useEffect(() => {
    Promise.all([listCategories(), listBrands(), listSuppliers()]).then(([c, b, s]) => {
      setCategories(c);
      setBrands(b);
      setSuppliers(s);
    });
  }, [rubroDef.id]);

  useEffect(() => {
    if (!posProfessional) return;
    listWorkshopResources()
      .then((rows) => {
        setProfessionals(rows);
        if (rows.length === 1) setResourceId((cur) => (cur === "" ? rows[0].id : cur));
      })
      .catch(() => setProfessionals([]));
  }, [posProfessional]);

  const chargeAppointmentId = (location.state as { chargeAppointmentId?: number } | null)
    ?.chargeAppointmentId;
  const handledAppointmentRef = useRef<number | null>(null);

  useEffect(() => {
    if (!cajaAbierta || !chargeAppointmentId) return;
    if (handledAppointmentRef.current === chargeAppointmentId) return;
    handledAppointmentRef.current = chargeAppointmentId;
    navigate(location.pathname, { replace: true, state: null });
    const otherApptTab = saleTabs.find(
      (t) => t.id !== activeTabId && t.draft.chargingAppointment?.id === chargeAppointmentId,
    );
    if (otherApptTab) {
      switchSaleTab(otherApptTab.id);
      showFlash({
        message: `Ese turno ya estaba abierto en Venta ${otherApptTab.number}.`,
        variant: "success",
      });
      return;
    }
    if (chargingAppointment?.id === chargeAppointmentId) return;
    void (async () => {
      try {
        const appt = await getAppointment(chargeAppointmentId);
        if (!appt) return;
        setChargingAppointment({ id: appt.id, title: appt.title });
        if (appt.customer_id) setCustomerId(appt.customer_id);
        if (appt.resource_id) setResourceId(appt.resource_id);
        const service = await findActiveProductByName(appt.title);
        if (service) {
          await addProduct(service);
        } else {
          setScan(appt.title);
        }
      } catch (e) {
        showUserError(e);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- se procesa una sola vez por turno
  }, [cajaAbierta, chargeAppointmentId]);

  const chargeTableState = location.state as {
    chargeTableOrderId?: number;
    chargeTableItemIds?: number[];
  } | null;
  const chargeTableOrderId = chargeTableState?.chargeTableOrderId;
  const chargeTableItemIds = chargeTableState?.chargeTableItemIds;
  const handledTableOrderRef = useRef<string | null>(null);

  useEffect(() => {
    if (!cajaAbierta || !chargeTableOrderId) return;
    const key = `${chargeTableOrderId}:${(chargeTableItemIds ?? []).join(",")}`;
    if (handledTableOrderRef.current === key) return;
    handledTableOrderRef.current = key;
    navigate(location.pathname, { replace: true, state: null });
    void loadTableIntoCart(chargeTableOrderId, chargeTableItemIds ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- se procesa una sola vez por mesa/selección
  }, [cajaAbierta, chargeTableOrderId, chargeTableItemIds]);

  // Mostrador / llevar / delivery solo si el rubro lo define (gastronomía).
  useEffect(() => {
    if (!posFulfillment) {
      setOrderType("counter");
      setPickupName("");
      setPickupPhone("");
      setDeliveryAddress("");
    }
  }, [posFulfillment]);

  // Si hay cliente elegido, el nombre/WhatsApp del pedido salen de ahí (sin duplicar campos).
  useEffect(() => {
    if (customerId === "") return;
    void getCustomer(customerId).then((c) => {
      if (!c) return;
      setPickupName(c.name.trim());
      setPickupPhone(phoneToLocalDisplay(c.phone) || c.phone?.trim() || "");
    });
  }, [customerId]);

  const hasCatalogFilter =
    catalogFilters.categoryId !== "" ||
    catalogFilters.brandId !== "" ||
    catalogFilters.supplierId !== "";

  const showQuickPick = !scan.trim() && !hasCatalogFilter && results.length === 0;

  const reloadHeldStock = useCallback(() => {
    listHeldStock()
      .then(setHeldStock)
      .catch(() => setHeldStock({ product: {}, variant: {} }));
  }, []);

  useEffect(() => {
    reloadHeldStock();
  }, [reloadHeldStock]);

  useEffect(() => {
    const seq = ++searchSeqRef.current;
    if (!scan.trim() && !hasCatalogFilter) {
      resultsQueryRef.current = "";
      setResults([]);
      return;
    }
    const query = scan.trim();
    const t = setTimeout(async () => {
      try {
        const rows = await listProducts({
          ...toProductFilter(scan, catalogFilters),
          limit: POS_SEARCH_LIMIT,
        });
        if (seq !== searchSeqRef.current) return;
        resultsQueryRef.current = query;
        setResults(
          rubroDef.id === "gastronomia" || rubroDef.id === "estetica"
            ? rows.filter((p) => p.product_kind !== "ingredient")
            : rows,
        );
      } catch (e) {
        console.error(e);
      }
    }, 280);
    return () => clearTimeout(t);
  }, [scan, catalogFilters, hasCatalogFilter, rubroDef.id]);

  function addItem(
    product: Product,
    variant: ProductVariant | null,
    stockFactor = 1,
    initialQty = 1,
    lineTargetTotal: number | null = null,
    modifiers: ProductModifier[] = [],
    cook: string | null = null,
    bagLooseMode: BagLooseMode | null = null,
  ) {
    const modKey = modifiers
      .map((m) => m.id)
      .sort((a, b) => a - b)
      .join(",");
    const modeKey = bagLooseMode ?? "";
    const key = `${product.id}:${variant?.id ?? 0}:${stockFactor}:${modKey}:${cook || ""}:${modeKey}`;
    const variantLabel = variant ? Object.values(variant.attributes).filter(Boolean).join(", ") : "";
    const baseName = variantLabel ? `${product.name} (${variantLabel})` : product.name;
    const cookLabel = cook ? ` (${cook})` : "";
    const modLabel =
      modifiers.length > 0 ? ` (+ ${modifiers.map((m) => m.name).join(", ")})` : "";
    const bagLabel =
      bagLooseMode === "bag"
        ? " (bolsa)"
        : bagLooseMode === "loose"
          ? " (suelto)"
          : "";
    const label = `${baseName}${cookLabel}${modLabel}${bagLabel}`;
    const basePrice =
      bagLooseMode === "loose"
        ? (product.loose_price_per_kg ?? 0)
        : (variant?.price ?? product.price);
    const unitPrice = roundMoney(
      basePrice + modifiers.reduce((acc, m) => acc + m.price_delta, 0),
    );
    const byWeight =
      !variant &&
      !bagLooseMode &&
      bulkWeightEnabled &&
      productSoldByWeight(product.unit) &&
      modifiers.length === 0;
    const mergeQty =
      bagLooseMode === "loose" || byWeight ? initialQty : bagLooseMode === "bag" ? 1 : 1;
    const sub = lineSubtotal(unitPrice, initialQty);
    const target = lineTargetTotal != null ? roundMoney(lineTargetTotal) : null;
    const discountPct = target != null ? exactDiscountPctFromFinalPrice(sub, target) : 0;
    setCart((c) => {
      const found = c.find((i) => i.key === key);
      if (found) {
        const add = bagLooseMode === "loose" || byWeight ? initialQty : mergeQty;
        return c.map((i) => (i.key === key ? withQtyDiscount({ ...i, qty: i.qty + add }) : i));
      }
      return [
        ...c,
        withQtyDiscount({
          key,
          product,
          variant,
          label,
          unitPrice,
          qty: initialQty,
          stockFactor,
          discountPct,
          lineTargetTotal: target,
          modifiers,
          discountManual: target != null,
          bagLooseMode,
        }),
      ];
    });
    // Durante un escaneo el campo ya se limpió al apretar Enter y puede tener el código siguiente a medio escribir.
    if (scansPendingRef.current === 0) {
      setScan("");
      setResults([]);
    }
    scanRef.current?.focus();
  }

  function openFreeSale(prefill = "") {
    const name = prefill.trim();
    setFreeSaleName(/[a-záéíóúñü]/i.test(name) ? name : "");
    setFreeSaleOpen(true);
  }

  function addFreeSale(draft: FreeSaleDraft) {
    const seq = freeSaleSeq.current;
    freeSaleSeq.current += 1;
    const now = new Date().toISOString();
    const product: Product = {
      id: -seq,
      sku: null,
      barcode: null,
      name: draft.name,
      description: null,
      category_id: null,
      cost: 0,
      price: draft.unitPrice,
      stock: 0,
      min_stock: 0,
      unit: "unidad",
      tax_rate: 0,
      has_variants: 0,
      active: 1,
      created_at: now,
      updated_at: now,
      track_stock: 0,
    };
    setCart((c) => [
      ...c,
      {
        key: `free:${seq}`,
        product,
        variant: null,
        label: draft.name,
        unitPrice: draft.unitPrice,
        qty: draft.qty,
        stockFactor: 1,
        discountPct: 0,
        lineTargetTotal: null,
        modifiers: [],
        freeSale: true,
      },
    ]);
    setFreeSaleOpen(false);
    setFreeSaleName("");
    setScan("");
    setResults([]);
    if (isMobile) setCartOpen(true);
    else window.setTimeout(() => scanRef.current?.focus(), 0);
  }

  function needsBagLooseModal(p: Product): boolean {
    return productSellsLoose(p) && !p.has_variants;
  }

  function needsBulkModal(p: Product): boolean {
    return (
      !productSellsLoose(p) &&
      bulkWeightEnabled &&
      productSoldByWeight(p.unit) &&
      !p.has_variants
    );
  }

  /** Menú del día / menu_schedule: bloquea venta fuera de horario (no es happy hour). */
  function ensureOnMenuSchedule(p: Product): boolean {
    const avail = isProductAvailableByMenuSchedule(p);
    if (avail.available) return true;
    showFlash({
      message: `«${p.name}» no está en carta ahora. ${avail.label ?? ""}`.trim(),
      variant: "error",
    });
    return false;
  }

  async function openModsOrAdd(
    p: Product,
    cook: string | null,
    stockFactor = 1,
    qty = 1,
    variant: ProductVariant | null = null,
  ) {
    if (!ensureOnMenuSchedule(p)) return;
    if (rubroDef.id === "gastronomia") {
      const mods = await listProductModifiers(p.id);
      if (mods.length > 0) {
        setModifierPick({ product: p, modifiers: mods, cook, variant });
        return;
      }
    }
    addItem(p, variant, stockFactor, qty, null, [], cook);
  }

  function unitPriceArs(unit: ProductUnit, product: Product): number {
    const usd = (product.price_usd ?? 0) > 0;
    if (unit.price != null && unit.price > 0) {
      return usd && usdRate ? usdToArs(unit.price, usdRate) : unit.price;
    }
    if (usd && usdRate) return usdToArs(product.price_usd as number, usdRate);
    return product.price;
  }

  function lineUsd(i: CartItem): number | null {
    if (!phoneStore || i.variant || !((i.product.price_usd ?? 0) > 0)) return null;
    if (i.unit?.price != null && i.unit.price > 0) return i.unit.price;
    return roundMoney((i.product.price_usd as number) * i.qty);
  }

  async function openUnitPicker(p: Product) {
    const units = await listAvailableUnits(p.id);
    setUnitPick({ product: p, units });
  }

  async function addUnitItem(product: Product, unit: ProductUnit) {
    const key = `unit:${unit.id}`;
    if (cart.some((i) => i.key === key)) {
      showFlash({ message: `Ese equipo ya está en el carrito (${unit.identifier}).`, variant: "error" });
      return;
    }
    const otherTabNum = otherTabUnitOwner.get(unit.id);
    if (otherTabNum != null) {
      showFlash({
        message: `Ese equipo ya está cargado en Venta ${otherTabNum} (${unit.identifier}).`,
        variant: "error",
      });
      return;
    }
    if (unit.status === "reserved") {
      const deposit = unit.reserved_deposit ?? 0;
      const ok = await confirmAction({
        title: "Equipo reservado",
        message: `Está reservado${unit.reserved_customer_name ? ` para ${unit.reserved_customer_name}` : ""}${
          deposit > 0 ? ` con una seña de ${formatMoney(deposit, currency)}` : ""
        }. ¿Lo vendés ahora?`,
        detail:
          deposit > 0 ? "Si la seña ya entró en caja, descontala en «A cobrar» de la línea." : undefined,
        confirmLabel: "Sí, venderlo",
      });
      if (!ok) return;
      if (unit.reserved_customer_id && features.customers && customerId === "") {
        setCustomerId(unit.reserved_customer_id);
      }
    }
    const nameLower = product.name.toLowerCase();
    const extras = [unit.capacity, unit.color]
      .filter((x): x is string => !!x && !nameLower.includes(x.toLowerCase()))
      .join(", ");
    const code = `${unit.identifier_kind === "imei" ? "IMEI" : "Serie"} ${unit.identifier}`;
    const label = `${product.name}${extras ? ` (${extras})` : ""} · ${code}`;
    setCart((c) =>
      c.some((i) => i.key === key)
        ? c
        : [
            ...c,
            {
              key,
              product,
              variant: null,
              label,
              unitPrice: roundMoney(unitPriceArs(unit, product)),
              qty: 1,
              stockFactor: 1,
              discountPct: 0,
              lineTargetTotal: null,
              modifiers: [],
              unit,
            },
          ],
    );
    if (scansPendingRef.current === 0) {
      setScan("");
      setResults([]);
    }
    scanRef.current?.focus();
  }

  async function addProduct(p: Product, presetVariant: ProductVariant | null = null) {
    if (!ensureOnMenuSchedule(p)) return;
    if (phoneStore && p.serialized) {
      await openUnitPicker(p);
      return;
    }
    if (presetVariant) {
      await openModsOrAdd(p, null, 1, 1, presetVariant);
      return;
    }
    if (p.has_variants) {
      const variants = await listVariants(p.id);
      if (variants.length === 1) {
        // Una sola variante: no hay nada que elegir.
        await openModsOrAdd(p, null, 1, 1, variants[0]!);
        return;
      }
      if (variants.length > 1) {
        setPicker({ product: p, variants });
        return;
      }
    }
    if (needsBagLooseModal(p)) {
      setBagLooseProduct(p);
      return;
    }
    if (needsBulkModal(p)) {
      setBulkProduct(p);
      return;
    }
    if (isEmpanadaProduct(p.category_name, p.name)) {
      setCookPick(p);
      return;
    }
    await openModsOrAdd(p, null);
  }

  /** Pasa un pedido web al carrito con los precios actuales del catálogo. */
  async function chargeWebOrder(order: WebOrder) {
    if (!cajaAbierta) {
      showUserError("Abrí el turno de caja antes de cobrar.", "Caja cerrada");
      return;
    }
    const otherWebTab = saleTabs.find(
      (t) => t.id !== activeTabId && t.draft.chargingWebOrder?.id === order.id,
    );
    if (otherWebTab) {
      showFlash({
        message: `El pedido web #${order.code} ya está abierto en Venta ${otherWebTab.number}.`,
        variant: "error",
      });
      return;
    }
    const paidOnline = isWebOrderPaid(order);
    if (order.payment_method === "mercadopago" && order.payment_status === "awaiting") {
      const ok = await confirmAction({
        title: "Todavía no pagó online",
        message: "El cliente eligió pagar con Mercado Pago y no completó el pago. ¿Se lo cobrás en el local?",
        confirmLabel: "Sí, cobrar en el local",
      });
      if (!ok) return;
    }
    if (cart.length > 0) {
      const ok = await confirmAction({
        title: "Cobrar pedido web",
        message: "Hay productos en el carrito. ¿Los saco y cargo el pedido web?",
        confirmLabel: "Sí, cargar el pedido",
      });
      if (!ok) return;
    }
    setCart([]);
    setGlobalDiscount(0);
    setGlobalTargetTotal(null);
    setChargingAppointment(null);
    setChargingTable(null);
    const warnings: string[] = [];
    try {
      for (const it of order.items) {
        const p = await getProduct(it.id);
        if (!p || !p.active) {
          warnings.push(`«${it.name}» ya no está en el catálogo. No se cargó.`);
          continue;
        }
        if (p.has_variants) {
          await addProduct(p);
          warnings.push(`«${p.name}»: elegí la variante. Pidió ${formatQty(it.qty)}.`);
          continue;
        }
        const priceChanged = Math.abs(p.price - it.price) >= 0.01;
        if (priceChanged) {
          warnings.push(
            paidOnline
              ? `«${p.name}» cambió de precio: pagó ${formatMoney(it.price, currency)} en la tienda, hoy sale ${formatMoney(p.price, currency)}. Se registra lo que pagó.`
              : `«${p.name}» cambió de precio: en la tienda ${formatMoney(it.price, currency)}, ahora ${formatMoney(p.price, currency)}. Se cobra el precio actual.`,
          );
        }
        addItem(p, null, 1, it.qty, paidOnline && priceChanged ? it.price * it.qty : null, [], it.cook);
      }
      if (posFulfillment) {
        setOrderType(order.fulfillment === "delivery" ? "delivery" : "takeaway");
        setPickupName(order.customer_name);
        setPickupPhone(phoneToLocalDisplay(order.customer_phone) || order.customer_phone);
        setDeliveryAddress(order.address ?? "");
      }
      if (features.customers) {
        const existing = await findCustomerByPhone(order.customer_phone).catch(() => null);
        setCustomerId(existing ? existing.id : "");
      }
      if (paidOnline) {
        const paidAmount = order.paid_amount ?? webOrderTotal(order);
        warnings.unshift(
          `Ya pagó ${formatMoney(paidAmount, currency)} con Mercado Pago${order.delivery_cost ? " (con el envío)" : ""}. Se registra como venta con Mercado Pago, sin cobrar de nuevo.`,
        );
        setPayment("mercadopago");
        setGlobalTargetTotal(roundMoney(paidAmount));
      } else if (order.delivery_cost) {
        warnings.push(
          `El cliente vio un envío de ${formatMoney(order.delivery_cost, currency)}. Si lo cobrás, sumalo a mano.`,
        );
      }
      setChargingWebOrder(order);
      setWebOrderWarnings(warnings);
    } catch (e) {
      showUserError(e, "No se pudo cargar el pedido");
    }
  }

  /** Pasa la cuenta (o una selección) de una mesa al carrito con los precios cargados. */
  async function loadTableIntoCart(orderId: number, itemIds: number[] | null = null) {
    const otherTableTab = saleTabs.find(
      (t) => t.id !== activeTabId && t.draft.chargingTable?.orderId === orderId,
    );
    if (otherTableTab) {
      switchSaleTab(otherTableTab.id);
      showFlash({
        message: `${otherTableTab.draft.chargingTable?.label ?? "Esa mesa"} ya estaba abierta en Venta ${otherTableTab.number}.`,
        variant: "success",
      });
      return;
    }
    try {
      const order = await getTableOrder(orderId);
      if (!order || order.status !== "open") {
        showUserError("Esa mesa ya no tiene una cuenta abierta.");
        return;
      }
      let items = (await listTableOrderItems(orderId)).filter(isChargeableTableItem);
      if (itemIds != null && itemIds.length > 0) {
        const want = new Set(itemIds);
        items = items.filter((i) => want.has(i.id));
      }
      if (items.length === 0) {
        showUserError("La mesa no tiene nada para cobrar.");
        return;
      }
      if (cart.length > 0) {
        const ok = await confirmAction({
          title: "Cobrar mesa",
          message: "Hay productos en el carrito. ¿Los saco y cargo la cuenta de la mesa?",
          confirmLabel: "Sí, cargar la mesa",
        });
        if (!ok) return;
      }
      const lines: CartItem[] = [];
      for (const it of items) {
        const product = await getProduct(it.product_id);
        if (!product) {
          showUserError(`«${it.label}» ya no está en el catálogo. Sacalo de la mesa para cobrar.`);
          return;
        }
        const modKey = it.modifiers
          .map((m) => m.id)
          .sort((a, b) => a - b)
          .join(",");
        const key = `${product.id}:0:1:${modKey}:${it.cook || ""}:${it.unit_price}`;
        const found = lines.find((l) => l.key === key);
        if (found) {
          found.qty = roundMoney(found.qty + it.qty);
          continue;
        }
        lines.push({
          key,
          product,
          variant: null,
          label: it.label,
          unitPrice: it.unit_price,
          qty: it.qty,
          stockFactor: 1,
          discountPct: 0,
          lineTargetTotal: null,
          modifiers: it.modifiers,
        });
      }
      const partial = itemIds != null && itemIds.length > 0;
      setChargingAppointment(null);
      setChargingWebOrder(null);
      setWebOrderWarnings([]);
      setGlobalDiscount(0);
      setGlobalTargetTotal(null);
      setOrderType("counter");
      setCart(lines.map(withQtyDiscount));
      setChargingTable({
        orderId,
        number: order.table.number,
        label: tableLabel(order.table),
        itemIds: partial ? items.map((i) => i.id) : null,
      });
      setInvoiceThisSale(false);
      setOfferShareAfter(shareAfterSaleAuto);
      setCheckoutOpen(true);
    } catch (e) {
      showUserError(e, "No se pudo cargar la mesa");
    }
  }

  function releaseTable() {
    setCart([]);
    setChargingTable(null);
    setCheckoutOpen(false);
  }

  function releaseWebOrder() {
    if (chargingWebOrder && isWebOrderPaid(chargingWebOrder)) {
      setGlobalTargetTotal(null);
      setGlobalDiscount(0);
      setPayment("efectivo");
      setInstallments(1);
    }
    setChargingWebOrder(null);
    setWebOrderWarnings([]);
  }

  function setItemQty(key: string, qty: number) {
    setCart((c) =>
      c
        .map((i) =>
          i.key === key ? withQtyDiscount({ ...i, qty: Math.max(0, qty), lineTargetTotal: null }) : i,
        )
        .filter((i) => i.qty > 0),
    );
  }

  async function processScan(code: string, fallback: Product | null) {
    if (phoneStore) {
      const unitHit = await findSellableUnit(code);
      if (unitHit) {
        await addUnitItem(unitHit.product, unitHit.unit);
        return;
      }
    }
    const scaleHit = await resolveScaleBarcodeScan(code);
    if (scaleHit) {
      // La etiqueta ya trae el peso o el importe: no se abre la ventana de peso.
      if (scaleHit.lineTotal != null) {
        addItem(scaleHit.product, null, 1, 1, roundMoney(scaleHit.lineTotal));
      } else {
        addItem(scaleHit.product, null, 1, scaleHit.qty);
      }
      return;
    }
    const hit = await findProductForScan(code);
    if (hit) {
      const exact = hit.product;
      // Código de una variante concreta → al carrito sin pedir talle/color.
      if (hit.variantId != null) {
        const variant = await getVariant(hit.variantId);
        if (variant && variant.product_id === exact.id) {
          if (phoneStore && exact.serialized) {
            await addProduct(exact);
            return;
          }
          await openModsOrAdd(exact, null, hit.quantityFactor, 1, variant);
          return;
        }
      }
      if (exact.has_variants || (phoneStore && exact.serialized)) await addProduct(exact);
      else if (needsBagLooseModal(exact)) setBagLooseProduct(exact);
      else if (needsBulkModal(exact)) setBulkProduct(exact);
      else if (isEmpanadaProduct(exact.category_name, exact.name)) setCookPick(exact);
      else await openModsOrAdd(exact, null, hit.quantityFactor);
      return;
    }
    if (fallback) {
      await addProduct(fallback);
      return;
    }
    if (phoneStore) {
      const known = await findUnitStatusByCode(code);
      if (known) {
        const status = UNIT_STATUS_LABELS[known.status] ?? known.status;
        showFlash({
          message: `${known.product_name ?? "Equipo"} · ${known.identifier}: ${status.toLowerCase()}. No está a la venta.`,
          variant: "error",
        });
        return;
      }
    }
    // Código desconocido: vuelve al buscador seleccionado, así el próximo escaneo lo reemplaza en vez de sumarse.
    if (!scanRef.current?.value.trim()) {
      setScan(code);
      requestAnimationFrame(() => scanRef.current?.select());
    }
    showFlash({ message: `No se encontró "${code}"`, variant: "error" });
  }

  function handleScanEnter(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter" || e.ctrlKey) return;
    const code = e.currentTarget.value.trim();
    if (!code) return;
    e.preventDefault();
    const fallback =
      results.length === 1 && resultsQueryRef.current === code ? results[0] : null;
    setScan("");
    setResults([]);
    resultsQueryRef.current = "";
    searchSeqRef.current++;
    scansPendingRef.current++;
    scanQueueRef.current = scanQueueRef.current
      .then(() => processScan(code, fallback))
      .catch((err) => showUserError(err, "No se pudo agregar el producto"))
      .finally(() => {
        scansPendingRef.current--;
      });
  }

  function paymentLabel(method: string): string {
    if (method === "fiado") return creditLabels.long;
    if (PAYMENT_LABELS[method]) return PAYMENT_LABELS[method];
    return qrProviderLabel(qrProviders, method);
  }

  function changeQty(key: string, delta: number) {
    setCart((c) =>
      c
        .map((i) =>
          i.key === key && !(i.unit && delta > 0)
            ? withQtyDiscount({ ...i, qty: Math.max(0, i.qty + delta), lineTargetTotal: null })
            : i,
        )
        .filter((i) => i.qty > 0),
    );
  }
  function setItemDiscount(key: string, pct: number) {
    const clamped = clampAdjustPct(pct);
    setCart((c) =>
      c.map((i) =>
        i.key === key
          ? { ...i, discountPct: clamped, lineTargetTotal: null, discountManual: true }
          : i,
      ),
    );
  }
  function setItemFinalPrice(key: string, finalPrice: number) {
    setCart((c) =>
      c.map((i) => {
        if (i.key !== key) return i;
        const sub = lineSubtotal(i.unitPrice, i.qty);
        const target = roundMoney(Math.max(0, finalPrice));
        return {
          ...i,
          lineTargetTotal: target,
          discountPct: exactDiscountPctFromFinalPrice(sub, target),
          discountManual: true,
        };
      }),
    );
  }
  function setGlobalDiscountPct(pct: number) {
    setGlobalTargetTotal(null);
    setGlobalDiscount(clampAdjustPct(pct));
  }
  function setGlobalDiscountFromTotal(desiredTotal: number) {
    const target = roundMoney(Math.max(0, desiredTotal));
    setGlobalTargetTotal(target);
    setGlobalDiscount(exactDiscountPctFromFinalPrice(subtotal, target));
  }

  function applyPaymentChange(nextMethod: string, nextInstallments = 1) {
    if (chargingWebOrder && isWebOrderPaid(chargingWebOrder)) return;
    if (nextMethod === "mercadopago" || nextMethod === "payway") {
      setCombinePay(false);
      setPayNowAmount("");
    }
    const cartSub = roundMoney(cart.reduce((acc, i) => acc + cartLineFinal(i), 0));
    const current =
      globalTargetTotal != null
        ? exactDiscountPctFromFinalPrice(cartSub, globalTargetTotal)
        : globalDiscount;
    const prevAuto = internalDiscountForPaymentSurcharge(paymentSurcharges, payment, installments);
    const nextAuto = internalDiscountForPaymentSurcharge(paymentSurcharges, nextMethod, nextInstallments);
    const matchesPrevAuto = Math.abs(current - prevAuto) < 0.05;
    if (matchesPrevAuto || (Math.abs(current) < 0.05 && Math.abs(prevAuto) < 0.05)) {
      setGlobalDiscountPct(nextAuto);
    }
    setPayment(nextMethod);
    setInstallments(nextInstallments);
    if (nextMethod === "fiado") {
      setPaid("");
      setCombinePay(false);
    }
  }

  function enableCombinePay() {
    if (payment === "mercadopago" || payment === "payway") return;
    const half = roundMoney(total / 2);
    const rest = roundMoney(total - half);
    const first = payment === "fiado" ? "efectivo" : payment;
    const second = splitMethods.find((m) => m !== first) ?? "débito";
    setCombinePay(true);
    setPayment(first);
    setPayNowAmount("");
    setSplitLines([
      { method: first, amount: half, accountId: transferAccountId },
      { method: second, amount: rest },
    ]);
  }

  function transferAccount(method: string, chosen: number | null | undefined): number | null {
    return isTransferMethod(method) ? transferAccounts.resolve(chosen) : null;
  }

  function buildCheckoutPayments(): SalePaymentLine[] {
    if (combinePay) {
      return splitLines
        .map((l) => ({
          payment_method: l.method,
          amount: roundMoney(typeof l.amount === "number" ? l.amount : 0),
          installments: l.method === "crédito" ? installments : null,
          treasury_account_id: transferAccount(l.method, l.accountId),
        }))
        .filter((l) => l.amount > 0.004);
    }
    if (isFiado) {
      const now = roundMoney(typeof payNowAmount === "number" ? Math.max(0, payNowAmount) : 0);
      if (now > 0.004) {
        const onAccount = roundMoney(Math.max(0, total - now));
        const lines: SalePaymentLine[] = [
          {
            payment_method: payNowMethod,
            amount: Math.min(now, total),
            installments: payNowMethod === "crédito" ? installments : null,
            treasury_account_id: transferAccount(payNowMethod, transferAccountId),
          },
        ];
        if (onAccount > 0.004) {
          lines.push({ payment_method: "fiado", amount: onAccount, installments: null });
        }
        return lines;
      }
      return [{ payment_method: "fiado", amount: total, installments: null }];
    }
    return [
      {
        payment_method: payment,
        amount: total,
        installments: payment === "crédito" ? installments : null,
        treasury_account_id: transferAccount(payment, transferAccountId),
      },
    ];
  }
  async function removeItem(key: string) {
    const item = cart.find((i) => i.key === key);
    if (!item) return;
    const ok = await confirmAction({
      title: "Quitar del carrito",
      message: `¿Quitar «${item.label}» del carrito?`,
      variant: "danger",
      confirmLabel: "Sí, quitar",
    });
    if (!ok) return;
    setCart((c) => c.filter((i) => i.key !== key));
  }

  const subtotal = roundMoney(cart.reduce((acc, i) => acc + cartLineFinal(i), 0));
  const merchandiseTotal =
    globalTargetTotal != null
      ? roundMoney(globalTargetTotal)
      : roundMoney(subtotal * (1 - globalDiscount / 100));
  const saleGlobalDiscount =
    globalTargetTotal != null
      ? exactDiscountPctFromFinalPrice(subtotal, globalTargetTotal)
      : globalDiscount;
  const tip = posTip ? roundMoney(Math.max(0, tipAmount)) : 0;
  const tradeInValue = tradeIn ? roundMoney(tradeIn.value) : 0;
  const total = roundMoney(merchandiseTotal + tip - tradeInValue);
  const chequePayAmount = (() => {
    if (!checksEnabled) return 0;
    if (combinePay) {
      return splitLines
        .filter((l) => l.method === "cheque")
        .reduce((a, l) => a + (typeof l.amount === "number" ? l.amount : 0), 0);
    }
    if (isFiado && payNowMethod === "cheque" && typeof payNowAmount === "number") return payNowAmount;
    if (payment === "cheque") return total;
    return 0;
  })();
  const paidAmount = typeof paid === "number" ? paid : null;
  const cashDelta = paidAmount == null ? null : roundMoney(paidAmount - total);

  useEffect(() => {
    if (!posTip || tipPct === "") return;
    setTipAmount(roundMoney((merchandiseTotal * tipPct) / 100));
  }, [merchandiseTotal, tipPct, posTip]);

  useEffect(() => {
    if (payment !== "efectivo" && payment !== "fiado") {
      setPaid(total);
    }
  }, [payment, total]);

  useEffect(() => {
    const off = (m: string) => (m === "cheque" && !checksEnabled) || (m === SANLUISENA_METHOD && !sanluisenaEnabled);
    if (off(payment)) setPayment("efectivo");
    if (off(payNowMethod)) setPayNowMethod("efectivo");
    setSplitLines((prev) =>
      prev.some((line) => off(line.method))
        ? prev.map((line) => (off(line.method) ? { ...line, method: "efectivo" } : line))
        : prev,
    );
  }, [checksEnabled, sanluisenaEnabled, payment, payNowMethod]);

  const prevChequePayRef = useRef(0);
  useEffect(() => {
    const previous = prevChequePayRef.current;
    prevChequePayRef.current = chequePayAmount;
    if (chequePayAmount <= 0.004) {
      setCheckDrafts((prev) => (prev.length > 0 ? [] : prev));
      return;
    }
    setCheckDrafts((prev) => {
      if (prev.length === 0) return [emptyCheckDraft(chequePayAmount)];
      if (prev.length !== 1) return prev;
      const current = Number(String(prev[0]!.amount).replace(",", ".")) || 0;
      const followedPrevious = previous <= 0.004 || Math.abs(current - previous) <= 0.02;
      if (followedPrevious && Math.abs(current - chequePayAmount) > 0.02) {
        return [{ ...prev[0]!, amount: String(chequePayAmount) }];
      }
      return prev;
    });
  }, [chequePayAmount]);

  useEffect(() => {
    if (cart.length === 0) setSaleNote("");
  }, [cart.length]);

  const resolvePaidAmount = useCallback((): number | null => {
    const lines = (() => {
      if (combinePay) {
        return splitLines.map((l) => ({
          method: l.method,
          amount: typeof l.amount === "number" ? l.amount : 0,
        }));
      }
      if (isFiado && typeof payNowAmount === "number" && payNowAmount > 0) {
        return [{ method: payNowMethod, amount: payNowAmount }];
      }
      if (isFiado) return [];
      return [{ method: payment, amount: total }];
    })();
    const cashPart = roundMoney(
      lines.filter((l) => l.method === "efectivo").reduce((a, l) => a + l.amount, 0),
    );
    if (cashPart <= 0.004) {
      if (isFiado && !(typeof payNowAmount === "number" && payNowAmount > 0) && !combinePay) return null;
      if (lines.every((l) => l.method !== "efectivo")) return total;
    }
    if (payment === "efectivo" && !combinePay && !isFiado) {
      if (typeof paid === "number" && paid >= total) return paid;
      return total;
    }
    if (cashPart > 0.004 && typeof paid === "number" && paid >= cashPart) return paid;
    return cashPart > 0.004 ? cashPart : total;
  }, [isFiado, payment, paid, total, combinePay, splitLines, payNowAmount, payNowMethod]);

  const adjustLastCartItem = useCallback((delta: number) => {
    setCart((c) => {
      if (c.length === 0) return c;
      const last = c[c.length - 1];
      return c
        .map((i) =>
          i.key === last.key && !(i.unit && delta > 0)
            ? withQtyDiscount({ ...i, qty: Math.max(0, i.qty + delta) })
            : i,
        )
        .filter((i) => i.qty > 0);
    });
  }, []);

  const completeSaleOnce = useCallback(async (refs?: {
    orderId?: string;
    paymentId?: string | null;
    intentionId?: string | null;
  }) => {
    if (cart.length === 0) return;
    if (!cashSessionId) {
      showUserError("Abrí el turno de caja antes de vender.", "Caja cerrada");
      return;
    }
    const customerDocDigits = (customerFiscal?.document ?? "").replace(/\D/g, "");
    const dniDigits = fiscalDni.replace(/\D/g, "");
    if (fiscalEnabled && invoiceThisSale && !customerDocDigits) {
      if (dniDigits && !isValidDni(dniDigits)) {
        showUserError("El DNI tiene que tener 7 u 8 números.", "DNI");
        return;
      }
      if (!dniDigits && total >= CF_ID_THRESHOLD) {
        showUserError(
          "Desde $10.000.000 la factura a consumidor final tiene que llevar el DNI.",
          "Falta el DNI",
        );
        return;
      }
    }
    if (chequePayAmount > 0.004) {
      if (checkDrafts.length === 0) {
        showUserError("Cargá los datos del cheque.", "Cheque");
        return;
      }
      for (const draft of checkDrafts) {
        if (!draft.number.trim() || !draft.bank.trim() || !draft.dueDate) {
          showUserError("Completá número, banco y fecha de pago de cada cheque.", "Cheque");
          return;
        }
      }
      const checkSum = checkDrafts.reduce(
        (acc, draft) => acc + (Number(String(draft.amount).replace(",", ".")) || 0),
        0,
      );
      if (Math.abs(checkSum - chequePayAmount) > 0.02) {
        showUserError("Los cheques tienen que sumar lo que se cobra con cheque.", "Cheque");
        return;
      }
    }
    if (acopioEnabled && cart.some((i) => i.holdAcopio && !cartLineIsFree(i) && !i.bagLooseMode && !i.unit)) {
      if (!features.customers || customerId === "") {
        showUserError("Seleccioná un cliente para dejar mercadería en el local.", "Falta el cliente");
        return;
      }
    }
    const heldNow = await listHeldStock().catch(() => heldStock);
    const hasHeld =
      Object.keys(heldNow.product).length > 0 || Object.keys(heldNow.variant).length > 0;
    if (acopioEnabled || hasHeld) {
      const held = heldNow;
      const needByProduct = new Map<number, number>();
      const needByVariant = new Map<number, number>();
      for (const line of cart) {
        if (cartLineIsFree(line) || line.unit || line.bagLooseMode) continue;
        if (line.product.track_stock === 0 && !line.product.is_kit) continue;
        const need = line.qty * line.stockFactor;
        if (line.variant) {
          needByVariant.set(line.variant.id, (needByVariant.get(line.variant.id) ?? 0) + need);
        } else {
          needByProduct.set(line.product.id, (needByProduct.get(line.product.id) ?? 0) + need);
        }
      }
      for (const line of cart) {
        if (cartLineIsFree(line) || line.unit || line.bagLooseMode) continue;
        if (line.variant) {
          const reserved = held.variant[line.variant.id] ?? 0;
          const need = needByVariant.get(line.variant.id) ?? 0;
          if ((acopioEnabled || reserved > 0) && need - (line.variant.stock - reserved) > 1e-6) {
            showUserError(
              `«${line.label}» tiene ${formatQty(Math.max(0, line.variant.stock - reserved))} para vender. El resto está en acopio.`,
              "Stock en acopio",
            );
            return;
          }
        } else if (line.product.track_stock !== 0 || line.product.is_kit) {
          const reserved = held.product[line.product.id] ?? 0;
          if (line.product.is_kit && reserved <= 0) continue;
          const need = needByProduct.get(line.product.id) ?? 0;
          if ((!line.product.is_kit || reserved > 0) && need - (line.product.stock - reserved) > 1e-6 && (acopioEnabled || reserved > 0)) {
            showUserError(
              `«${line.product.name}» tiene ${formatQty(Math.max(0, line.product.stock - reserved))} para vender. El resto está en acopio.`,
              "Stock en acopio",
            );
            return;
          }
        }
      }
    }
    if (total < 0) {
      showUserError("El usado vale más que lo que se vende. Bajá el valor de toma.", "Toma de usado");
      return;
    }
    const resolvedCbte = resolveFacturaTipo({
      emisor: emisorIva,
      customerIva: customerFiscal?.iva_condition,
      customerDoc: customerFiscal?.document,
    });
    if (fiscalEnabled && invoiceThisSale && resolvedCbte === CBTE.FACTURA_A) {
      const check = canEmitFacturaA({
        emisor: emisorIva,
        customerIva: customerFiscal?.iva_condition,
        customerDoc: customerFiscal?.document,
      });
      if (!check.ok) {
        showUserError(check.reason ?? "Faltan datos para Factura A.", "Factura A");
        return;
      }
    }
    const cid = customerId === "" ? null : customerId;
    const checkoutPayments = buildCheckoutPayments();
    const onAccount = roundMoney(
      checkoutPayments
        .filter((p) => p.payment_method === "fiado" || p.payment_method === "cuenta_corriente")
        .reduce((a, p) => a + p.amount, 0),
    );
    if (onAccount > 0.004 && !cid) {
      showUserError("Seleccioná un cliente para anotar en cuenta corriente.", "Falta el cliente");
      return;
    }
    const paySum = roundMoney(checkoutPayments.reduce((a, p) => a + p.amount, 0));
    if (Math.abs(paySum - total) > 0.02) {
      showUserError(
        `Los medios de pago suman ${formatMoney(paySum, currency)} y la venta es ${formatMoney(total, currency)}.`,
        "Revisá los montos",
      );
      return;
    }
    const primaryMethod =
      checkoutPayments.length === 1 ? checkoutPayments[0]!.payment_method : "mixto";
    const paidAmount = resolvePaidAmount();
    const cashInSale = roundMoney(
      checkoutPayments
        .filter((p) => p.payment_method === "efectivo")
        .reduce((a, p) => a + p.amount, 0),
    );
    const changeDue =
      paidAmount != null && cashInSale > 0.004 && paidAmount >= cashInSale
        ? roundMoney(paidAmount - cashInSale)
        : paidAmount != null && paidAmount >= total
          ? roundMoney(paidAmount - total)
          : null;

    let resolvedCustomerId = cid;
    let resolvedPickupName = pickupName.trim();
    let resolvedPickupPhone = pickupPhone.trim() || null;

    if (resolvedCustomerId) {
      const c = await getCustomer(resolvedCustomerId);
      if (c) {
        if (!resolvedPickupName) resolvedPickupName = c.name.trim();
        if (!resolvedPickupPhone && c.phone?.trim()) {
          resolvedPickupPhone = c.phone.trim();
        }
      }
    }

    if (orderType !== "counter" && !resolvedPickupName) {
      if (posFulfillment) {
        if (features.customers && !resolvedCustomerId) {
          showUserError(
            "Buscá o creá un cliente para el pedido (llevar / delivery).",
            "Falta el cliente",
          );
          return;
        }
        showUserError("Indicá el nombre del cliente para el pedido.", "Falta el nombre");
        return;
      }
    }

    // Pedido para llevar/delivery sin cliente de ficha → guardarlo en Clientes.
    if (
      posFulfillment &&
      orderType !== "counter" &&
      !resolvedCustomerId &&
      savePickupAsCustomer &&
      resolvedPickupName &&
      resolvedPickupPhone
    ) {
      try {
        const existing = await findCustomerByPhone(resolvedPickupPhone);
        if (existing) {
          resolvedCustomerId = existing.id;
        } else {
          resolvedCustomerId = await createCustomer({
            name: resolvedPickupName,
            phone: resolvedPickupPhone,
            credit_limit: 0,
          });
        }
      } catch (e) {
        console.error("createCustomer from pickup", e);
      }
    }

    const warrantyDefault = await getProductWarrantyDefaultMonths().catch(() => 0);
    const items = [
      ...cart.map((i) => {
        const lineFinal = cartLineFinal(i);
        const freeLine = cartLineIsFree(i);
        return {
          product_id: freeLine ? null : (i.product.id as number | null),
          variant_id: freeLine ? null : (i.variant?.id ?? null),
          name: i.label,
          qty: i.qty,
          stock_qty: freeLine
            ? 0
            : i.bagLooseMode
              ? i.bagLooseMode === "bag"
                ? i.qty
                : 0
              : i.product.track_stock === 0 && !i.product.is_kit
                ? 0
                : i.qty * i.stockFactor,
          unit_price: i.unitPrice,
          discount_pct: i.discountPct,
          line_total: lineFinal,
          sale_mode: freeLine ? null : (i.bagLooseMode ?? null),
          warranty_months: resolveLineWarrantyMonths(
            i.product.warranty_months,
            warrantyDefault,
            { hasProduct: !freeLine, isLabor: false },
          ),
          hold_acopio: Boolean(
            acopioEnabled && i.holdAcopio && !freeLine && !i.bagLooseMode && !i.unit && i.product.id > 0,
          ),
          side_json: (() => {
            const sides = i.modifiers
              .filter((m) => m.linked_product_id)
              .map((m) => ({
                product_id: m.linked_product_id as number,
                qty: m.qty && m.qty > 0 ? m.qty : 1,
              }));
            return sides.length ? JSON.stringify(sides) : null;
          })(),
        };
      }),
      ...(tip > 0
        ? [
            {
              product_id: null as number | null,
              variant_id: null,
              name: "Propina",
              qty: 1,
              stock_qty: 0,
              unit_price: tip,
              discount_pct: 0,
              line_total: tip,
            },
          ]
        : []),
      ...(tradeIn && tradeInValue > 0
        ? [
            {
              product_id: null as number | null,
              variant_id: null,
              name: `Toma de usado: ${tradeIn.productName} · ${
                tradeIn.unit.identifier_kind === "imei" ? "IMEI" : "Serie"
              } ${tradeIn.unit.identifier}`,
              qty: 1,
              stock_qty: 0,
              unit_price: -tradeInValue,
              discount_pct: 0,
              line_total: -tradeInValue,
            },
          ]
        : []),
    ];

    const unitLines: UnitSaleLine[] = [];
    if (cart.some((i) => i.unit)) {
      const phoneDefaults = await getPhoneSettings();
      cart.forEach((i, idx) => {
        if (!i.unit) return;
        unitLines.push({
          unitId: i.unit.id,
          itemIndex: idx,
          warrantyMonths: warrantyMonthsFor(i.product, i.unit.condition, phoneDefaults),
        });
      });
    }
    const recordWithUnits =
      unitLines.length > 0 || (tradeIn && tradeInValue > 0)
        ? (input: Parameters<typeof recordSale>[0]) =>
            recordSaleWithPhoneUnits(
              input,
              unitLines,
              tradeIn && tradeInValue > 0 ? { unit: tradeIn.unit, value: tradeInValue } : null,
            )
        : recordSale;

    const saleId = await recordWithUnits({
      subtotal,
      discount_pct: saleGlobalDiscount,
      total,
      payment_method: primaryMethod === "mixto" ? payment : primaryMethod,
      payments: checkoutPayments,
      installments,
      note: normalizeSaleNote(saleNote),
      paid: paidAmount,
      change_due: changeDue,
      user_id: user?.id ?? null,
      cash_session_id: cashSessionId,
      customer_id: resolvedCustomerId,
      fiscal_doc:
        fiscalEnabled && invoiceThisSale && !(customerFiscal?.document ?? "").replace(/\D/g, "")
          ? fiscalDni.replace(/\D/g, "") || null
          : null,
      checks:
        chequePayAmount > 0.004
          ? checkDrafts.map((c) => ({
              amount: Number(String(c.amount).replace(",", ".")) || 0,
              number: c.number,
              bank: c.bank,
              issue_date: c.issueDate,
              due_date: c.dueDate,
              issuer_name: c.issuerName,
              issuer_cuit: c.issuerCuit,
            }))
          : null,
      mp_order_id: payment === "mercadopago" ? (refs?.orderId ?? null) : null,
      mp_payment_id: payment === "mercadopago" ? (refs?.paymentId ?? null) : null,
      payway_payment_id: payment === "payway" ? (refs?.paymentId ?? null) : null,
      payway_intention_id: payment === "payway" ? (refs?.intentionId ?? null) : null,
      order_type: posFulfillment ? orderType : "counter",
      pickup_name: posFulfillment && orderType !== "counter" ? resolvedPickupName : null,
      pickup_phone: posFulfillment && orderType !== "counter" ? resolvedPickupPhone : null,
      delivery_address:
        posFulfillment && orderType === "delivery" ? deliveryAddress.trim() || null : null,
      resource_id: posProfessional && resourceId !== "" ? resourceId : null,
      appointment_id: chargingAppointment?.id ?? null,
      items,
    });

    // F1.3: primera venta — idempotente, non-blocking, sin PII
    void maybeTrackFirstSale(rubroDef?.id).catch(() => undefined);

    if (chargingAppointment) {
      void setAppointmentStatus(chargingAppointment.id, "completed").catch(console.error);
    }
    if (chargingWebOrder) {
      void markWebOrderCharged(chargingWebOrder.id).catch(console.error);
    }
    const chargedTable = chargingTable;
    if (chargedTable) {
      await settleTableOrderPayment(chargedTable.orderId, saleId, chargedTable.itemIds)
        .then((settled) => {
          if (!settled) return;
          if (settled.closed) markWebTableClosed(settled.tableNumber);
          void refreshTableAlerts();
        })
        .catch(console.error);
      if (user) {
        const detail = chargedTable.itemIds
          ? `${chargedTable.label} parcial=${chargedTable.itemIds.length}`
          : chargedTable.label;
        void logAuditAction(user.id, "table_order_charged", "sale", saleId, detail);
      }
    }

    if (fiscalEnabled && invoiceThisSale) {
      void queueFiscalInvoice(saleId, resolvedCbte)
        .then(() => followFiscalInvoice(saleId))
        .catch((e) => showUserError(e, "No se pudo encolar la factura"));
    }

    if (user) {
      void logAuditAction(user.id, "sale_completed", "sale", saleId, `total=${total}`);
      if (
        saleGlobalDiscount !== 0 ||
        cart.some((i) => i.discountPct !== 0 || i.lineTargetTotal != null)
      ) {
        void logAuditAction(user.id, "manual_discount", "sale", saleId);
      }
      if (tip > 0) {
        void logAuditAction(user.id, "sale_tip", "sale", saleId, `tip=${tip}`);
      }
    }

    const soldLines = cart;
    const printCashDrawer = checkoutPayments.some((p) => p.payment_method === "efectivo");
    const kitchenNote =
      orderType === "takeaway"
        ? `PARA LLEVAR · ${resolvedPickupName}`
        : orderType === "delivery"
          ? `DELIVERY · ${resolvedPickupName}`
          : undefined;
    const shouldPrintKitchen = posKitchenTicket && printKitchen && soldLines.length > 0 && !chargedTable;

    setCheckoutOpen(false);
    setCart([]);
    reloadHeldStock();
    setTradeIn(null);
    setGlobalDiscount(0);
    setGlobalTargetTotal(null);
    setTipPct("");
    setTipAmount(0);
    setOrderType("counter");
    setPickupName("");
    setPickupPhone("");
    setDeliveryAddress("");
    setSavePickupAsCustomer(true);
    setPaid("");
    setPayment("efectivo");
    setInstallments(1);
    setCombinePay(false);
    setPayNowAmount("");
    setPayNowMethod("efectivo");
    setTransferAccountId(null);
    setSplitLines([
      { method: "efectivo", amount: "" },
      { method: "débito", amount: "" },
    ]);
    setSaleNote("");
    setCustomerId("");
    setFiscalDni("");
    setCheckDrafts([]);
    setResourceId(defaultResourceId);
    setChargingAppointment(null);
    setChargingWebOrder(null);
    setWebOrderWarnings([]);
    setChargingTable(null);
    setInvoiceThisSale(false);
    setOfferShareAfter(false);
    if (posFulfillment && orderType !== "counter") {
      setPendingOrdersKey((k) => k + 1);
    }
    if (shareAfterSaleAuto || offerShareAfter) {
      setShareSaleId(saleId);
    } else if (chargedTable) {
      navigate("/mesas");
    }
    showUserSuccess("Venta registrada.");
    notifyIntelligenceDataChanged("sale");
    scheduleOwnerPortalPush();
    scheduleQuickPickReload();
    window.setTimeout(() => scanRef.current?.focus(), 0);

    void printSaleReceipt(saleId, printCashDrawer).catch(() => {
      /* el ticket no frena la siguiente venta */
    });

    if (shouldPrintKitchen) {
      void (async () => {
        try {
          const saleLines = soldLines.map((i) => ({
            product_id: i.product.id > 0 ? i.product.id : 0,
            label: i.label,
            qty: i.qty,
          }));
          const groups = await createKitchenTicketsForSale(saleId, saleLines, {
            waiterLabel:
              orderType === "takeaway"
                ? "Llevar"
                : orderType === "delivery"
                  ? "Delivery"
                  : "Mostrador",
          });
          const printGroups = await Promise.all(
            groups.map(async (g) => {
              const items: { name: string; qty: number }[] = [];
              for (const line of g.lines) {
                const cartLine = soldLines.find(
                  (s) => s.product.id === line.product_id && s.label === line.label,
                );
                if (cartLine?.product.is_kit) {
                  const comps = await listKitComponents(line.product_id);
                  if (comps.length) {
                    items.push({ name: `▸ ${line.label}`, qty: line.qty });
                    for (const c of comps) {
                      items.push({ name: `  ${c.name}`, qty: c.qty * line.qty });
                    }
                    continue;
                  }
                }
                items.push({ name: line.label, qty: line.qty });
              }
              return { stationName: g.stationName, items };
            }),
          );
          await printKitchenTicketsByStation({
            businessName,
            saleId,
            labelBase:
              orderType === "takeaway"
                ? `Llevar · Venta #${saleId}`
                : orderType === "delivery"
                  ? `Delivery · Venta #${saleId}`
                  : `Mostrador · Venta #${saleId}`,
            groups: printGroups,
            notes: kitchenNote,
          });
        } catch {
          /* cocina e impresión opcionales */
        }
      })();
    }
  }, [
    cart,
    cashSessionId,
    customerId,
    payment,
    subtotal,
    total,
    tip,
    user,
    fiscalEnabled,
    invoiceThisSale,
    emisorIva,
    customerFiscal,
    shareAfterSaleAuto,
    offerShareAfter,
    resolvePaidAmount,
    scheduleQuickPickReload,
    saleGlobalDiscount,
    posKitchenTicket,
    printKitchen,
    businessName,
    posFulfillment,
    orderType,
    pickupName,
    pickupPhone,
    deliveryAddress,
    savePickupAsCustomer,
    features.customers,
    posProfessional,
    resourceId,
    defaultResourceId,
    chargingAppointment,
    chargingWebOrder,
    chargingTable,
    navigate,
    tradeIn,
    tradeInValue,
    installments,
    saleNote,
    fiscalDni,
    checkDrafts,
    chequePayAmount,
    transferAccountId,
    transferAccounts,
    acopioEnabled,
    heldStock,
    reloadHeldStock,
  ]);

  const completeSale = useCallback(
    async (refs?: Parameters<typeof completeSaleOnce>[0]) => {
      if (saleInFlightRef.current) return;
      saleInFlightRef.current = true;
      let done = false;
      try {
        await completeSaleOnce(refs);
        done = true;
      } finally {
        // Tras vender, un Enter que ya estaba en cola todavía ve el carrito viejo: el candado espera un poco.
        if (done) window.setTimeout(() => (saleInFlightRef.current = false), 700);
        else saleInFlightRef.current = false;
      }
    },
    [completeSaleOnce],
  );

  const openCheckout = useCallback(() => {
    if (cart.length === 0 || !cajaAbierta) return;
    setInvoiceThisSale(false);
    setOfferShareAfter(shareAfterSaleAuto);
    if (posKitchenTicket) setPrintKitchen(true);
    setCheckoutOpen(true);
  }, [cart.length, cajaAbierta, shareAfterSaleAuto, posKitchenTicket]);

  const finalize = useCallback(async () => {
    if (cart.length === 0) return;
    if (chargingWebOrder && isWebOrderPaid(chargingWebOrder)) {
      const paidOnline = roundMoney(chargingWebOrder.paid_amount ?? webOrderTotal(chargingWebOrder));
      if (Math.abs(total - paidOnline) >= 0.01) {
        const ok = await confirmAction({
          title: "El total no es lo que pagó",
          message: `Pagó ${formatMoney(paidOnline, currency)} con Mercado Pago y la venta suma ${formatMoney(total, currency)}. ¿Registrar igual?`,
          detail: "La diferencia no se cobra ni se devuelve sola: arreglala con el cliente o desde Mercado Pago.",
          confirmLabel: "Sí, registrar",
        });
        if (!ok) return;
      }
      try {
        await completeSale({ paymentId: chargingWebOrder.mp_payment_id ?? null });
      } catch (e) {
        showUserError(e);
      }
      return;
    }
    if (payment === "mercadopago") {
      if (total < MP_QR_MIN_AMOUNT) {
        showUserError(
          `El monto es muy pequeño para Mercado Pago QR. Mínimo: ${formatMoney(MP_QR_MIN_AMOUNT, currency)}.`,
          "Monto insuficiente",
        );
        return;
      }
      setCheckoutOpen(false);
      setMpCheckoutOpen(true);
      return;
    }
    if (payment === "payway") {
      setCheckoutOpen(false);
      setPaywayCheckoutOpen(true);
      return;
    }
    try {
      await completeSale();
    } catch (e) {
      showUserError(e);
    }
  }, [cart.length, currency, payment, total, completeSale, chargingWebOrder]);

  const confirmCheckout = useCallback(async () => {
    if (checkoutBusyRef.current || cart.length === 0) return;
    checkoutBusyRef.current = true;
    setCheckoutBusy(true);
    try {
      await finalize();
    } finally {
      checkoutBusyRef.current = false;
      setCheckoutBusy(false);
    }
  }, [cart.length, finalize]);

  useEffect(() => {
    if (!cajaAbierta || picker || unitPick || tradeInOpen || checkoutOpen) return;

    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const inField =
        el?.tagName === "INPUT" ||
        el?.tagName === "SELECT" ||
        el?.tagName === "TEXTAREA";

      if (e.key === "F1") {
        e.preventDefault();
        scanRef.current?.focus();
        return;
      }
      if (e.key === "F2") {
        e.preventDefault();
        openCheckout();
        return;
      }
      if (e.key === "F3" && paymentMethods[0]) {
        e.preventDefault();
        applyPaymentChange(paymentMethods[0]);
        return;
      }
      if (e.key === "F4" && paymentMethods[1]) {
        e.preventDefault();
        applyPaymentChange(paymentMethods[1]);
        return;
      }
      if (e.key === "F5" && paymentMethods[2]) {
        e.preventDefault();
        applyPaymentChange(paymentMethods[2]);
        return;
      }
      if (e.key === "F6" && paymentMethods[3]) {
        e.preventDefault();
        applyPaymentChange(paymentMethods[3]);
        return;
      }
      if (e.key === "F7" && paymentMethods[4]) {
        e.preventDefault();
        applyPaymentChange(paymentMethods[4]);
        return;
      }
      if (e.key === "F8" && payment === "efectivo" && !isFiado) {
        e.preventDefault();
        openCheckout();
        requestAnimationFrame(() => {
          paidRef.current?.focus();
          paidRef.current?.select();
        });
        return;
      }
      if (e.ctrlKey && e.key === "Enter") {
        e.preventDefault();
        openCheckout();
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        if (cart.length > 0) {
          void confirmAction({
            title: "Vaciar carrito",
            message: "¿Vaciar el carrito?",
            detail: "Se quitarán todos los ítems de la venta actual.",
            variant: "danger",
            confirmLabel: "Sí, vaciar",
          }).then((ok) => {
            if (ok) {
              setCart([]);
              setTradeIn(null);
              setGlobalDiscount(0);
              setPaid("");
              setChargingAppointment(null);
              setChargingTable(null);
            }
            scanRef.current?.focus();
          });
        } else {
          setScan("");
          setResults([]);
          scanRef.current?.focus();
        }
        return;
      }
      if (inField && el !== scanRef.current) return;
      // Con texto en el buscador, + - y Supr se escriben (códigos internos tipo "AB-123").
      if (el === scanRef.current && scanRef.current?.value) return;

      if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        adjustLastCartItem(1);
      } else if (e.key === "-") {
        e.preventDefault();
        adjustLastCartItem(-1);
      } else if (e.key === "Delete" && cart.length > 0) {
        e.preventDefault();
        const last = cart[cart.length - 1];
        void removeItem(last.key);
      }
    };

    window.addEventListener("keydown", onKey as unknown as EventListener);
    return () => window.removeEventListener("keydown", onKey as unknown as EventListener);
  }, [
    cajaAbierta,
    picker,
    unitPick,
    tradeInOpen,
    checkoutOpen,
    cart,
    openCheckout,
    adjustLastCartItem,
    paymentMethods,
    payment,
    isFiado,
    paymentSurcharges,
    applyPaymentChange,
    removeItem,
  ]);

  useEffect(() => {
    if (!checkoutOpen) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "F3" && paymentMethods[0]) {
        e.preventDefault();
        applyPaymentChange(paymentMethods[0]);
      } else if (e.key === "F4" && paymentMethods[1]) {
        e.preventDefault();
        applyPaymentChange(paymentMethods[1]);
      } else if (e.key === "F5" && paymentMethods[2]) {
        e.preventDefault();
        applyPaymentChange(paymentMethods[2]);
      } else if (e.key === "F6" && paymentMethods[3]) {
        e.preventDefault();
        applyPaymentChange(paymentMethods[3]);
      } else if (e.key === "F7" && paymentMethods[4]) {
        e.preventDefault();
        applyPaymentChange(paymentMethods[4]);
      } else if (e.key === "F8" && payment === "efectivo" && !isFiado) {
        e.preventDefault();
        paidRef.current?.focus();
        paidRef.current?.select();
      } else if (e.key === "Enter" && !(e.target instanceof HTMLInputElement)) {
        e.preventDefault();
        if (e.repeat) return;
        void confirmCheckout();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    checkoutOpen,
    paymentMethods,
    payment,
    isFiado,
    applyPaymentChange,
    confirmCheckout,
  ]);

  if (!cajaAbierta) {
    return (
      <div className="flex min-h-0 min-w-0 flex-1 flex-col items-center justify-center gap-4 overflow-y-auto overflow-x-hidden bg-surface p-8">
        <div className="w-full max-w-md rounded-2xl border border-[var(--color-panel-border)] bg-[var(--color-panel)] p-8 shadow-xl">
          <EmptyState
            icon={Lock}
            title="Caja cerrada"
            description="Abrí un turno de caja para usar el punto de venta. Mientras la caja esté cerrada no se pueden registrar ventas."
            action={
              <Link to="/caja">
                <Button className="gap-2">
                  <Wallet size={18} /> Ir a abrir caja
                </Button>
              </Link>
            }
          />
        </div>
        <div className="w-full max-w-md min-w-0 overflow-hidden rounded-2xl empty:hidden">
          <PosWebOrders
            currency={currency}
            businessName={businessName}
            canCharge={false}
            chargingId={null}
            onCharge={(o) => void chargeWebOrder(o)}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 min-w-0 flex-1 overflow-hidden">
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden border-r border-brand-100 bg-[var(--color-panel)] dark:border-brand-800/60">
        <div className="space-y-3 border-b border-[var(--color-panel-border)] p-3 md:p-5">
          {isMobile && (
            <PosSaleTabs
              tabs={saleTabSummaries}
              activeTabId={activeTabId}
              maxTabs={MAX_SALE_TABS}
              onSelect={switchSaleTab}
              onAdd={addSaleTab}
              onClose={closeSaleTab}
            />
          )}
          <div className="flex min-w-0 items-center gap-2">
            <div className="relative min-w-0 flex-1">
              <Barcode size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-500" />
              <input
                ref={scanRef}
                value={scan}
                onChange={(e) => setScan(e.target.value)}
                onKeyDown={handleScanEnter}
                placeholder={posCarta ? "Buscá en la carta…" : "Escaneá, o buscá por nombre, código, SKU o PLU…"}
                enterKeyHint="search"
                className="w-full rounded-xl border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] py-3 pl-10 pr-3 text-base text-ink outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 dark:focus:ring-brand-900"
              />
            </div>
            {!posCarta && !isMobile && (
              <button
                type="button"
                onClick={() => openFreeSale(scan)}
                aria-label="Vender sin producto"
                title="Vender sin producto"
                className="hidden shrink-0 items-center gap-1.5 rounded-xl border border-[var(--color-panel-border)] px-3 py-3 text-sm font-semibold text-ink hover:bg-brand-50 lg:inline-flex dark:hover:bg-brand-900/40"
              >
                <PenLine size={18} aria-hidden />
                <span>Sin producto</span>
              </button>
            )}
            {isMobile && !posCarta && (
              <button
                type="button"
                onClick={() => setFiltersOpen((v) => !v)}
                aria-expanded={filtersOpen}
                aria-label="Filtrar por categoría, marca o proveedor"
                className={`relative shrink-0 rounded-xl border p-3 ${
                  filtersOpen || hasCatalogFilter
                    ? "border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-950/50 dark:text-brand-200"
                    : "border-[var(--color-panel-border)] text-ink-muted"
                }`}
              >
                <SlidersHorizontal size={20} />
                {hasCatalogFilter && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-brand-600" />
                )}
              </button>
            )}
          </div>
          {!posCarta && (
            <button
              type="button"
              onClick={() => openFreeSale(scan)}
              className={`inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[var(--color-panel-border)] px-3 py-2.5 text-sm font-semibold text-ink hover:bg-brand-50 dark:hover:bg-brand-900/40 ${
                isMobile ? "" : "lg:hidden"
              }`}
            >
              <PenLine size={18} aria-hidden />
              Vender sin producto
            </button>
          )}
          {!isMobile && (
            <ShortcutBar
              items={[
                { keys: ["F1"], label: "buscar" },
                { keys: ["F2"], label: "cobrar" },
                { keys: ["F3", "F7"], label: "medios de pago", separator: "–" },
                { keys: ["F8"], label: "monto $" },
                { keys: ["Ctrl", "Enter"], label: "cobrar", separator: "+" },
                { keys: ["Esc"], label: "vaciar" },
                { keys: ["+"], label: "último" },
                { keys: ["Supr"], label: "quitar" },
              ]}
            />
          )}
          {posCarta || (isMobile && !filtersOpen) ? null : (
            <ProductFilters
              categories={categories}
              brands={brands}
              suppliers={suppliers}
              value={catalogFilters}
              onChange={setCatalogFilters}
              collapseOnMobile={false}
            />
          )}
        </div>
        <div className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto p-3 md:p-5">
          {results.length === 0 && (scan.trim() || hasCatalogFilter) && (
            <EmptyState
              compact
              icon={Search}
              title="Sin resultados"
              description={
                posCarta
                  ? "Probá con otro nombre o tocá una categoría en la carta."
                  : "Probá con otro nombre, código o filtro de catálogo."
              }
              action={
                !posCarta && /[a-záéíóúñü]/i.test(scan.trim()) ? (
                  <Button type="button" variant="secondary" onClick={() => openFreeSale(scan)}>
                    Vender «{scan.trim()}» sin cargarlo
                  </Button>
                ) : undefined
              }
            />
          )}
          {results.length === 0 && !scan.trim() && !hasCatalogFilter && showQuickPick && (
            posCarta ? (
              <PosCartaMenu
                categories={categories}
                currency={currency}
                onPick={(p) => void addProduct(p)}
              />
            ) : (
              <PosQuickPickGrid
                favorites={quickPick.favorites}
                topSellers={quickPick.topSellers}
                currency={currency}
                showDailyMenu={rubroDef.id === "gastronomia"}
                heldByProduct={heldStock.product}
                onPick={(p) => void addProduct(p)}
              />
            )
          )}
          {results.length >= POS_SEARCH_LIMIT && (
            <p className="mb-3 text-xs text-ink-muted">
              Se muestran los primeros {POS_SEARCH_LIMIT}. Escribí más para afinar la búsqueda.
            </p>
          )}
          <div className="grid min-w-0 grid-cols-[repeat(auto-fill,minmax(min(100%,13.5rem),1fr))] gap-3">
            {results.map((p) => (
              <button
                key={p.id}
                onClick={() => addProduct(p)}
                className="pos-product-card text-left"
              >
                <div className="flex items-start gap-2.5">
                  <ProductThumb imagePath={p.image_path} alt={p.name} size="md" />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm font-medium text-ink">
                      {p.name}
                      {p.is_kit ? (
                        <span className="ml-1 text-[10px] font-semibold uppercase text-brand-600">
                          Combo
                        </span>
                      ) : null}
                    </p>
                    {(p.category_name || p.brand_name) && (
                      <p className="mt-0.5 text-[11px] text-ink-muted">
                        {[p.category_name, p.brand_name].filter(Boolean).join(" · ")}
                      </p>
                    )}
                    <PromoBefore product={p} currency={currency} />
                    <p className="mt-1 text-base font-semibold text-brand-600 dark:text-brand-300">
                      {formatMoney(p.price, currency)}
                      {productSellsLoose(p) ? (
                        <span className="text-xs font-normal text-ink-muted"> bolsa</span>
                      ) : productSoldByWeight(p.unit) ? (
                        <span className="text-xs font-normal text-ink-muted">
                          {" "}
                          / {formatUnitShort(p.unit)}
                        </span>
                      ) : null}
                    </p>
                    {!posCarta &&
                      (p.is_kit ||
                        p.track_stock === 0 ||
                        p.has_variants ||
                        canViewStock) && (
                      <p className="text-xs text-ink-muted">
                        {p.is_kit
                          ? "Combo"
                          : p.track_stock === 0
                            ? "Al momento"
                            : p.has_variants
                              ? "Con variantes"
                              : productSellsLoose(p)
                                ? formatBagLooseStock(p.stock, p.open_bag_kg ?? 0, formatQty)
                                : (heldStock.product[p.id] ?? 0) > 0
                                  ? `Stock: ${formatQty(Math.max(0, p.stock - (heldStock.product[p.id] ?? 0)))} · ${formatQty(heldStock.product[p.id] ?? 0)} en acopio`
                                  : `Stock: ${formatQty(p.stock)}`}
                      </p>
                    )}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
        {isMobile && cart.length > 0 && (
          <div className="shrink-0 border-t border-[var(--color-panel-border)] p-2">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="flex w-full min-w-0 items-center gap-3 rounded-xl bg-brand-600 px-4 py-3 text-left text-white shadow-lg active:bg-brand-700"
            >
              <span className="flex h-8 min-w-8 shrink-0 items-center justify-center rounded-full bg-white/20 px-2 text-sm font-bold tabular-nums">
                {cartItemCount(cart)}
              </span>
              <span className="min-w-0 flex-1 truncate font-semibold">
                {saleTabs.length > 1 ? `Ver Venta ${activeSaleTabNumber}` : "Ver venta"}
              </span>
              <span className="shrink-0 text-base font-bold tabular-nums">{formatMoney(total, currency)}</span>
              <ChevronRight size={18} className="shrink-0" />
            </button>
          </div>
        )}
      </div>

      <div
        className={
          isMobile
            ? cartOpen
              ? "pos-checkout-panel fixed inset-0 z-40 flex min-h-0 w-full flex-col bg-[var(--color-panel)]"
              : "hidden"
            : "pos-checkout-panel flex h-full min-h-0 w-[min(420px,42vw)] shrink-0 flex-col border-l border-brand-100 bg-[var(--color-panel)] dark:border-brand-800/60"
        }
      >
        <div className="shrink-0 space-y-2.5 border-b border-brand-100 px-4 py-3 md:px-5 md:py-4">
          {isMobile && (
            <button
              type="button"
              onClick={() => setCartOpen(false)}
              className="-ml-1 inline-flex items-center gap-1.5 rounded-lg px-1 py-1 text-sm font-semibold text-brand-700 dark:text-brand-300"
            >
              <ArrowLeft size={16} /> Seguir agregando
            </button>
          )}
          <PosSaleTabs
            tabs={saleTabSummaries}
            activeTabId={activeTabId}
            maxTabs={MAX_SALE_TABS}
            onSelect={switchSaleTab}
            onAdd={addSaleTab}
            onClose={closeSaleTab}
          />
          <div>
            <h2 className="font-display text-lg font-bold tracking-tight text-ink">
              {saleTabs.length > 1 ? `Venta ${activeSaleTabNumber}` : "Venta actual"}
            </h2>
          {chargingAppointment && (
            <p className="mt-0.5 truncate text-xs font-medium text-brand-600 dark:text-brand-300">
              Cobrando el turno: {chargingAppointment.title}
            </p>
          )}
          {chargingTable && (
            <p className="mt-1 flex min-w-0 items-center gap-2 text-xs font-medium text-brand-600 dark:text-brand-300">
              <span className="min-w-0 truncate">
                {chargingTable.itemIds
                  ? `Cobro parcial · ${chargingTable.label}`
                  : `Cobrando ${chargingTable.label}`}
              </span>
              <button
                type="button"
                className="shrink-0 text-ink-muted underline-offset-2 hover:underline"
                onClick={releaseTable}
                title="Saca la cuenta del carrito; la mesa sigue abierta"
              >
                Soltar
              </button>
            </p>
          )}
          {chargingWebOrder && (
            <div className="mt-1 min-w-0 space-y-1">
              <p className="flex min-w-0 items-center gap-2 text-xs font-medium text-brand-600 dark:text-brand-300">
                <span className="min-w-0 truncate">
                  Cobrando el pedido web #{chargingWebOrder.code} · {chargingWebOrder.customer_name}
                </span>
                <button
                  type="button"
                  className="shrink-0 text-ink-muted underline-offset-2 hover:underline"
                  onClick={releaseWebOrder}
                >
                  Soltar
                </button>
              </p>
              {webOrderWarnings.map((w) => (
                <p
                  key={w}
                  className="break-words rounded-md bg-amber-500/10 px-2 py-1 text-[11px] text-amber-800 dark:text-amber-200"
                >
                  {w}
                </p>
              ))}
            </div>
          )}
          {cart.length > 0 && (
            <p className="mt-0.5 text-xs text-ink-muted">
              {cart.length} ítem{cart.length === 1 ? "" : "s"}
            </p>
          )}
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto bg-surface/80 p-4">
          {cart.length === 0 ? (
            <EmptyState
              compact
              icon={ShoppingCart}
              title="Carrito vacío"
              description="Escaneá un código, elegí un producto o vendé uno sin cargarlo."
            />
          ) : (
            <div className="space-y-2">
              {cart.map((i) => {
                const byWeight =
                  !i.variant &&
                  !i.bagLooseMode &&
                  bulkWeightEnabled &&
                  productSoldByWeight(i.product.unit);
                const isLoose = i.bagLooseMode === "loose";
                const isBag = i.bagLooseMode === "bag";
                const listPrice = lineSubtotal(i.unitPrice, i.qty);
                const lineFinal = cartLineFinal(i);
                const usd = lineUsd(i);
                return (
                <div
                  key={i.key}
                  className="rounded-xl border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] p-3"
                >
                  <div className="flex min-w-0 items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="break-words text-sm font-medium text-ink">{i.label}</p>
                      {cartLineIsFree(i) ? (
                        <span className="mt-1 inline-flex rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-medium text-brand-800 dark:bg-brand-950/50 dark:text-brand-200">
                          Sin producto
                        </span>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      onClick={() => void removeItem(i.key)}
                      className="shrink-0 text-ink-muted hover:text-[var(--color-danger)]"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                  {i.unit || usd != null ? (
                    <div className="mt-1 flex min-w-0 flex-wrap items-center gap-1.5 text-[11px]">
                      {i.unit ? (
                        <span className="inline-flex min-w-0 items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 font-medium text-brand-800 dark:bg-brand-950/50 dark:text-brand-200">
                          <Smartphone size={11} className="shrink-0" />
                          <span className="truncate">{unitSummary(i.unit)}</span>
                        </span>
                      ) : null}
                      {i.unit?.status === "reserved" ? (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 font-medium text-amber-800 dark:bg-amber-900/40 dark:text-amber-200">
                          Reservado
                          {i.unit.reserved_deposit ? ` · seña ${formatMoney(i.unit.reserved_deposit, currency)}` : ""}
                        </span>
                      ) : null}
                      {usd != null ? (
                        <span className="tabular-nums text-ink-muted">
                          US$ {usd.toLocaleString("es-AR", { maximumFractionDigits: 2 })}
                          {usdRate ? ` × ${formatMoney(usdRate, currency)}` : " · sin cotización"}
                        </span>
                      ) : null}
                    </div>
                  ) : null}
                  <div className="mt-2 flex items-center justify-between gap-2">
                    {i.unit ? (
                      <span className="text-xs text-ink-muted">1 equipo</span>
                    ) : byWeight || isLoose ? (
                      <label className="flex min-w-0 flex-1 items-center gap-1 text-xs text-ink-muted">
                        <span>Cant.</span>
                        <input
                          type="number"
                          min={0}
                          step={isLoose ? "0.001" : undefined}
                          value={i.qty}
                          onChange={(e) =>
                            setItemQty(i.key, Number(e.target.value))
                          }
                          className="wt-field--number w-full max-w-[5.5rem] rounded border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] px-2 py-1 text-sm tabular-nums text-ink"
                          {...numberFieldFocusProps()}
                        />
                        <span>{isLoose ? "kg" : formatUnitShort(i.product.unit)}</span>
                      </label>
                    ) : (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => changeQty(i.key, -1)}
                          aria-label="Uno menos"
                          className="rounded-md border border-[var(--color-panel-border)] p-2 text-ink hover:bg-brand-50 md:p-1 dark:hover:bg-brand-900/40"
                        >
                          <Minus size={14} />
                        </button>
                        <span className="w-8 text-center text-sm font-medium text-ink">
                          {formatQty(i.qty)}
                        </span>
                        <button
                          onClick={() => changeQty(i.key, 1)}
                          aria-label="Uno más"
                          className="rounded-md border border-[var(--color-panel-border)] p-2 text-ink hover:bg-brand-50 md:p-1 dark:hover:bg-brand-900/40"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    )}
                    <span className="shrink-0 text-sm font-semibold tabular-nums">
                      {formatMoney(lineFinal, currency)}
                    </span>
                  </div>
                  {(byWeight || isLoose || isBag) && (
                    <p className="mt-1 text-[11px] text-ink-muted">
                      {isLoose
                        ? `${formatMoney(i.unitPrice, currency)} / kg`
                        : isBag
                          ? `${formatMoney(i.unitPrice, currency)} / bolsa`
                          : `${formatMoney(i.unitPrice, currency)} / ${formatUnitShort(i.product.unit)}`}
                    </p>
                  )}
                  {qtyDiscountApplied(i) && (
                    <p className="mt-1 text-[11px] font-semibold text-semantic-success">
                      Descuento por cantidad: {formatQty(i.discountPct)}% off
                    </p>
                  )}
                  <div className="mt-2 grid grid-cols-[auto_1fr_1fr] items-center gap-x-2 gap-y-1 text-xs">
                    <span className="text-ink-muted">Lista</span>
                    <span className="col-span-2 tabular-nums text-ink-muted">
                      {formatMoney(listPrice, currency)}
                    </span>
                    <span className="text-ink-muted">Ajuste %</span>
                    <AdjustPctInput
                      internalValue={i.discountPct}
                      onChangeInternal={(pct) => setItemDiscount(i.key, pct)}
                      className="w-full rounded border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] px-2 py-1 text-xs tabular-nums text-ink outline-none focus:border-brand-500"
                    />
                    <label className="flex min-w-0 items-center gap-1">
                      <span className="shrink-0 text-ink-muted">A cobrar</span>
                      <EditableAmountInput
                        value={lineFinal}
                        onCommit={(amount) => setItemFinalPrice(i.key, amount)}
                        className="min-w-0 flex-1 rounded border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] px-2 py-1 text-xs tabular-nums text-ink outline-none focus:border-brand-500"
                      />
                    </label>
                  </div>
                </div>
              );
              })}
            </div>
          )}
        </div>

        <PosWebOrders
          currency={currency}
          businessName={businessName}
          canCharge={cajaAbierta}
          chargingId={chargingWebOrder?.id ?? null}
          onCharge={(o) => void chargeWebOrder(o)}
        />

        {posFulfillment ? (
          <PosPendingOrders currency={currency} refreshKey={pendingOrdersKey} />
        ) : null}

        <div className="mt-auto shrink-0 border-t border-brand-100 px-5 py-4 shadow-[0_-4px_20px_rgba(19,78,74,0.06)]">
          <div className="space-y-2.5">
            <CheckoutRow label="Subtotal">
              <span className="text-sm font-medium tabular-nums text-ink">
                {formatMoney(subtotal, currency)}
              </span>
            </CheckoutRow>
            {posTip && tip > 0 && (
              <CheckoutRow label="Propina">
                <span className="text-sm font-medium tabular-nums text-ink">
                  {formatMoney(tip, currency)}
                </span>
              </CheckoutRow>
            )}
            {tradeInValue > 0 && (
              <CheckoutRow label="Toma de usado">
                <span className="text-sm font-medium tabular-nums text-semantic-success">
                  −{formatMoney(tradeInValue, currency)}
                </span>
              </CheckoutRow>
            )}
            <div className="rounded-xl border border-brand-200/80 bg-brand-50/50 px-3 py-2.5 dark:border-brand-800 dark:bg-brand-950/40">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                Total a cobrar
              </p>
              <p className="pos-checkout-total mt-0.5 break-all text-right leading-tight text-ink">
                {formatMoney(total, currency)}
              </p>
            </div>
          </div>

          <Button
            onClick={openCheckout}
            disabled={cart.length === 0 || !cajaAbierta}
            className="mt-4 w-full py-3 text-base"
          >
            Finalizar venta
          </Button>
        </div>
      </div>

      <Modal
        open={checkoutOpen}
        title="Cobrar venta"
        size="checkout"
        icon={<ShoppingCart size={18} />}
        onClose={() => {
          setCheckoutOpen(false);
          setInvoiceThisSale(false);
        }}
      >
        <div className="pos-pay">
          <div className="pos-pay__flow">
            <div className="pos-pay__total">
              <p className="pos-pay__eyebrow">Total a cobrar</p>
              {tip > 0 || tradeInValue > 0 ? (
                <>
                  <p className="pos-pay__amount">{formatMoney(total, currency)}</p>
                  <label className="pos-pay__merch">
                    <span>Mercadería</span>
                    <EditableAmountInput
                      value={merchandiseTotal}
                      onCommit={setGlobalDiscountFromTotal}
                      formatDisplay={(n) => formatMoney(n, currency)}
                      className="pos-pay__merch-input"
                    />
                  </label>
                </>
              ) : (
                <EditableAmountInput
                  value={merchandiseTotal}
                  onCommit={setGlobalDiscountFromTotal}
                  formatDisplay={(n) => formatMoney(n, currency)}
                  className="pos-pay__total-input"
                />
              )}
            </div>

            {acopioEnabled && cart.some((i) => !cartLineIsFree(i) && !i.bagLooseMode && !i.unit && i.product.id > 0) ? (
              <div className="space-y-2">
                <p className="text-sm font-medium text-ink">Qué se lleva ahora</p>
                <p className="text-xs text-ink-muted">
                  Si deja algo en el local, el stock baja cuando lo despachás desde Acopio. Hace falta un cliente.
                </p>
                <ul className="space-y-2">
                  {cart
                    .filter((i) => !cartLineIsFree(i) && !i.bagLooseMode && !i.unit && i.product.id > 0)
                    .map((i) => (
                      <li key={i.key} className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <span className="min-w-0 truncate text-sm text-ink">{i.label}</span>
                        <div className="flex shrink-0 gap-2">
                          <button
                            type="button"
                            className={`min-h-11 rounded-xl border px-3 text-sm ${
                              !i.holdAcopio
                                ? "border-brand-500 bg-brand-50 text-brand-800 dark:bg-brand-950 dark:text-brand-100"
                                : "border-[var(--color-panel-border)] text-ink"
                            }`}
                            aria-pressed={!i.holdAcopio}
                            onClick={() =>
                              setCart((prev) =>
                                prev.map((line) =>
                                  line.key === i.key ? { ...line, holdAcopio: false } : line,
                                ),
                              )
                            }
                          >
                            Se lo lleva
                          </button>
                          <button
                            type="button"
                            className={`min-h-11 rounded-xl border px-3 text-sm ${
                              i.holdAcopio
                                ? "border-brand-500 bg-brand-50 text-brand-800 dark:bg-brand-950 dark:text-brand-100"
                                : "border-[var(--color-panel-border)] text-ink"
                            }`}
                            aria-pressed={Boolean(i.holdAcopio)}
                            onClick={() =>
                              setCart((prev) =>
                                prev.map((line) =>
                                  line.key === i.key ? { ...line, holdAcopio: true } : line,
                                ),
                              )
                            }
                          >
                            Queda acá
                          </button>
                        </div>
                      </li>
                    ))}
                </ul>
              </div>
            ) : null}

            {chargingWebOrder && isWebOrderPaid(chargingWebOrder) ? (
              <div className="min-w-0">
                <p className="pos-pay__eyebrow">Medio de pago</p>
                <p className="break-words rounded-lg bg-[var(--color-success-bg)] px-3 py-2 text-sm font-medium text-[var(--color-success)]">
                  Pagado online con Mercado Pago ·{" "}
                  {formatMoney(chargingWebOrder.paid_amount ?? webOrderTotal(chargingWebOrder), currency)}. No hay
                  que cobrar de nuevo.
                </p>
              </div>
            ) : combinePay ? (
              <div className="min-w-0 space-y-3">
                <div className="flex min-w-0 items-center justify-between gap-2">
                  <p className="pos-pay__eyebrow">Varios medios</p>
                  <button
                    type="button"
                    className="text-sm font-medium text-brand-600 hover:underline"
                    onClick={() => setCombinePay(false)}
                  >
                    Un solo medio
                  </button>
                </div>
                {splitLines.map((line, idx) => {
                  const used = roundMoney(
                    splitLines.reduce(
                      (a, l, i) => a + (i === idx ? 0 : typeof l.amount === "number" ? l.amount : 0),
                      0,
                    ),
                  );
                  const suggested = roundMoney(Math.max(0, total - used));
                  return (
                    <div
                      key={idx}
                      className="grid min-w-0 grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto] items-end gap-2"
                    >
                      <label className="min-w-0">
                        <span className="mb-1 block text-xs text-ink-muted">Medio {idx + 1}</span>
                        <select
                          className={checkoutControlClass}
                          value={line.method}
                          onChange={(e) => {
                            const method = e.target.value;
                            setSplitLines((rows) =>
                              rows.map((r, i) => (i === idx ? { ...r, method } : r)),
                            );
                            if (idx === 0) setPayment(method);
                          }}
                        >
                          {splitMethods.map((m) => (
                            <option key={m} value={m}>
                              {PAYMENT_BUTTON_LABELS[m] ?? paymentLabel(m)}
                            </option>
                          ))}
                          {features.customers ? (
                            <option value="fiado">{creditLabels.button}</option>
                          ) : null}
                        </select>
                      </label>
                      <label className="min-w-0">
                        <span className="mb-1 block text-xs text-ink-muted">Monto</span>
                        <input
                          type="number"
                          className={`${checkoutControlClass} wt-field--number`}
                          value={line.amount}
                          placeholder={String(suggested)}
                          onChange={(e) => {
                            const v = e.target.value === "" ? "" : Number(e.target.value);
                            setSplitLines((rows) =>
                              rows.map((r, i) => (i === idx ? { ...r, amount: v } : r)),
                            );
                          }}
                          {...numberFieldFocusProps()}
                        />
                      </label>
                      {splitLines.length > 2 ? (
                        <button
                          type="button"
                          className="mb-1 inline-flex h-10 w-10 items-center justify-center rounded-xl text-ink-muted hover:bg-danger/10 hover:text-danger"
                          aria-label={`Quitar medio ${idx + 1}`}
                          onClick={() => setSplitLines((rows) => rows.filter((_, i) => i !== idx))}
                        >
                          <Trash2 size={16} />
                        </button>
                      ) : (
                        <span className="w-10" aria-hidden />
                      )}
                      {isTransferMethod(line.method) ? (
                        <TransferAccountSelect
                          className="col-span-3"
                          options={transferAccounts}
                          value={line.accountId}
                          onChange={(accountId) =>
                            setSplitLines((rows) => rows.map((r, i) => (i === idx ? { ...r, accountId } : r)))
                          }
                        />
                      ) : null}
                    </div>
                  );
                })}
                <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 text-sm">
                  <button
                    type="button"
                    className="font-medium text-brand-600 hover:underline"
                    onClick={() => {
                      const used = roundMoney(
                        splitLines.reduce(
                          (a, l) => a + (typeof l.amount === "number" ? l.amount : 0),
                          0,
                        ),
                      );
                      const nextMethod =
                        splitMethods.find((m) => !splitLines.some((l) => l.method === m)) ??
                        "efectivo";
                      setSplitLines((rows) => [
                        ...rows,
                        { method: nextMethod, amount: roundMoney(Math.max(0, total - used)) },
                      ]);
                    }}
                  >
                    + Otro medio
                  </button>
                  <span className="tabular-nums text-ink-muted">
                    Suma{" "}
                    {formatMoney(
                      roundMoney(
                        splitLines.reduce(
                          (a, l) => a + (typeof l.amount === "number" ? l.amount : 0),
                          0,
                        ),
                      ),
                      currency,
                    )}{" "}
                    / {formatMoney(total, currency)}
                  </span>
                </div>
                {splitLines.some((l) => l.method === "crédito") || payment === "crédito" ? (
                  <CreditInstallmentsPicker
                    value={installments}
                    onChange={setInstallments}
                    surcharges={paymentSurcharges}
                  />
                ) : null}
                {splitLines.some((l) => l.method === "fiado") ? (
                  <p className="text-sm text-ink-muted">{creditLabels.saleNote}</p>
                ) : null}
              </div>
            ) : (
            <div>
              <p className="pos-pay__eyebrow">Medio de pago</p>
              <div className="pos-pay__methods" role="group" aria-label="Medio de pago">
                {paymentMethods.map((m, idx) => {
                  const Icon = PAYMENT_ICONS[m] ?? Wallet;
                  const selected = payment === m;
                  const surcharge = surchargePctForMethod(paymentSurcharges, m);
                  const shortcut = PAYMENT_SHORTCUTS[idx];
                  return (
                    <button
                      key={m}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => applyPaymentChange(m, m === payment ? installments : 1)}
                      data-tone={PAYMENT_TONES[m] ?? "qr"}
                      className={`pos-pay__method${selected ? " is-selected" : ""}`}
                    >
                      <Icon size={18} className="pos-pay__method-icon shrink-0" />
                      <span className="min-w-0 flex-1 text-left">
                        <span className="pos-pay__method-label block truncate text-sm font-semibold">
                          {m === "fiado"
                            ? creditLabels.button
                            : (PAYMENT_BUTTON_LABELS[m] ?? paymentLabel(m))}
                        </span>
                        {surcharge > 0 && (
                          <span className="block text-[10px] font-medium text-amber-700 dark:text-amber-300">
                            +{surcharge}%
                          </span>
                        )}
                      </span>
                      {selected ? <Check size={14} className="shrink-0" aria-hidden /> : null}
                      {shortcut ? <KeyCap className="shrink-0">{shortcut}</KeyCap> : null}
                    </button>
                  );
                })}
              </div>
              {isTransferMethod(payment) ? (
                <TransferAccountSelect
                  className="mt-3"
                  options={transferAccounts}
                  value={transferAccountId}
                  onChange={setTransferAccountId}
                />
              ) : null}
              {payment !== "mercadopago" && payment !== "payway" ? (
                <button
                  type="button"
                  className="mt-2 text-sm font-medium text-brand-600 hover:underline"
                  onClick={enableCombinePay}
                >
                  Combinar medios (ej. efectivo + tarjeta)
                </button>
              ) : null}
              {payment === "crédito" && (
                <div className="mt-2 min-w-0">
                  <CreditInstallmentsPicker
                    value={installments}
                    onChange={(n) => applyPaymentChange("crédito", n)}
                    surcharges={paymentSurcharges}
                  />
                  {installments > 1 && (
                    <p className="mt-1 text-sm font-medium text-ink" data-testid="pos-installments-detail">
                      {installments} cuotas de {formatMoney(total / installments, currency)}
                    </p>
                  )}
                </div>
              )}
            </div>
            )}

            {chequePayAmount > 0.004 ? (
              <CheckPaymentFields
                checks={checkDrafts}
                expected={chequePayAmount}
                currency={currency}
                onChange={setCheckDrafts}
              />
            ) : null}

            {!combinePay && payment === "efectivo" ? (
              <div className="pos-pay__cash" key="efectivo">
                <label className="pos-pay__cash-box">
                  <span>Paga con</span>
                  <input
                    ref={paidRef}
                    type="number"
                    value={paid}
                    onChange={(e) => setPaid(e.target.value === "" ? "" : Number(e.target.value))}
                    {...numberFieldFocusProps()}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        if (cart.length > 0) void confirmCheckout();
                      }
                    }}
                    placeholder="0"
                    className="pos-pay__paid wt-field--number"
                  />
                </label>
                <div
                  className={`pos-pay__cash-box${
                    cashDelta != null && cashDelta < 0
                      ? " is-short"
                      : cashDelta != null
                        ? " is-change"
                        : ""
                  }`}
                >
                  <span>{cashDelta != null && cashDelta < 0 ? "Falta" : "Vuelto"}</span>
                  <strong key={cashDelta ?? "empty"} className="pos-pay__change">
                    {formatMoney(cashDelta == null ? 0 : Math.abs(cashDelta), currency)}
                  </strong>
                </div>
              </div>
            ) : !combinePay && isFiado ? (
              <div className="space-y-3" key="fiado">
                <p className="pos-pay__note">{creditLabels.saleNote}</p>
                <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2">
                  <label className="min-w-0">
                    <span className="mb-1 block text-xs text-ink-muted">Paga ahora (opcional)</span>
                    <input
                      type="number"
                      className={`${checkoutControlClass} wt-field--number`}
                      value={payNowAmount}
                      placeholder="0"
                      onChange={(e) =>
                        setPayNowAmount(e.target.value === "" ? "" : Number(e.target.value))
                      }
                      {...numberFieldFocusProps()}
                    />
                  </label>
                  <label className="min-w-0">
                    <span className="mb-1 block text-xs text-ink-muted">Con</span>
                    <select
                      className={checkoutControlClass}
                      value={payNowMethod}
                      onChange={(e) => setPayNowMethod(e.target.value)}
                      disabled={!(typeof payNowAmount === "number" && payNowAmount > 0)}
                    >
                      {splitMethods.map((m) => (
                        <option key={m} value={m}>
                          {PAYMENT_BUTTON_LABELS[m] ?? paymentLabel(m)}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                {isTransferMethod(payNowMethod) && typeof payNowAmount === "number" && payNowAmount > 0 ? (
                  <TransferAccountSelect
                    options={transferAccounts}
                    value={transferAccountId}
                    onChange={setTransferAccountId}
                  />
                ) : null}
                <p className="text-sm tabular-nums text-ink">
                  Queda en {creditLabels.button.toLowerCase()}:{" "}
                  <strong>
                    {formatMoney(
                      roundMoney(
                        Math.max(
                          0,
                          total - (typeof payNowAmount === "number" ? Math.max(0, payNowAmount) : 0),
                        ),
                      ),
                      currency,
                    )}
                  </strong>
                </p>
              </div>
            ) : null}

            <label className="pos-pay__adjust">
              <span>Ajuste %</span>
              <AdjustPctInput
                internalValue={saleGlobalDiscount}
                onChangeInternal={setGlobalDiscountPct}
                className={`${checkoutControlClass} text-right`}
              />
            </label>

            {phoneStore ? (
              <div className="min-w-0">
                <p className="pos-pay__eyebrow">Toma de usado</p>
                {tradeIn ? (
                  <div className="flex min-w-0 items-center justify-between gap-2 rounded-lg bg-[var(--color-success-bg)] px-3 py-2 text-sm">
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-ink">{tradeIn.productName}</span>
                      <span className="block truncate text-xs text-ink-muted">
                        {tradeIn.unit.identifier} · entra al stock como usado
                      </span>
                    </span>
                    <span className="shrink-0 font-semibold tabular-nums text-semantic-success">
                      −{formatMoney(tradeInValue, currency)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setTradeIn(null)}
                      className="shrink-0 text-ink-muted hover:text-[var(--color-danger)]"
                      aria-label="Quitar toma de usado"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ) : (
                  <Button
                    type="button"
                    variant="secondary"
                    className="w-full"
                    onClick={() => {
                      setCheckoutOpen(false);
                      setTradeInOpen(true);
                    }}
                  >
                    <Repeat size={16} /> Recibir un usado como parte de pago
                  </Button>
                )}
              </div>
            ) : null}

            {posTip && (
              <div className="space-y-2">
                <p className="pos-pay__eyebrow">Propina</p>
                <div className="flex flex-wrap gap-2">
                  {[0, 10, 15].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => {
                        setTipPct(pct);
                        setTipAmount(roundMoney((merchandiseTotal * pct) / 100));
                      }}
                      className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition duration-150 ${
                        tipPct === pct
                          ? "bg-brand-600 text-white"
                          : "bg-[var(--color-input-bg)] text-ink ring-1 ring-[var(--color-panel-border)]"
                      }`}
                    >
                      {pct === 0 ? "Sin propina" : `${pct}%`}
                    </button>
                  ))}
                </div>
                <label className="block min-w-0">
                  <span className="mb-1 block text-sm font-medium text-ink-muted">Monto propina</span>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={tipAmount || ""}
                    onChange={(e) => {
                      setTipPct("");
                      setTipAmount(e.target.value === "" ? 0 : Math.max(0, Number(e.target.value) || 0));
                    }}
                    {...numberFieldFocusProps()}
                    placeholder="0.00"
                    className={`${checkoutControlClass} wt-field--number`}
                  />
                </label>
              </div>
            )}

            {posFulfillment ? (
              <div>
                <p className="pos-pay__eyebrow mb-2">Tipo de pedido</p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ["counter", "Mostrador"],
                      ["takeaway", "Para llevar"],
                      ["delivery", "Delivery"],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setOrderType(id)}
                      className={`pos-pay__method justify-center${orderType === id ? " is-selected" : ""}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {orderType !== "counter" && (
                  <div className="mt-3 space-y-3">
                    {!features.customers ? (
                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="block min-w-0">
                          <span className="mb-1 block text-sm font-medium text-ink-muted">
                            Nombre del cliente *
                          </span>
                          <input
                            value={pickupName}
                            onChange={(e) => setPickupName(e.target.value)}
                            placeholder="Ej: Juan"
                            className={checkoutControlClass}
                          />
                        </label>
                        <label className="block min-w-0">
                          <span className="mb-1 block text-sm font-medium text-ink-muted">
                            WhatsApp / celular
                          </span>
                          <input
                            value={pickupPhone}
                            onChange={(e) => setPickupPhone(e.target.value)}
                            placeholder="11 2345-6789"
                            className={checkoutControlClass}
                          />
                        </label>
                      </div>
                    ) : null}
                    {orderType === "delivery" && (
                      <label className="block min-w-0">
                        <span className="mb-1 block text-sm font-medium text-ink-muted">
                          Dirección de entrega
                        </span>
                        <input
                          value={deliveryAddress}
                          onChange={(e) => setDeliveryAddress(e.target.value)}
                          placeholder="Calle, altura, barrio…"
                          className={checkoutControlClass}
                        />
                      </label>
                    )}
                    <p className="text-xs text-ink-muted">
                      El cadete se asigna en pedidos pendientes. Con WhatsApp del cliente avisás
                      «pedido listo»; con el del cadete (Empleados) le mandás el pedido.
                    </p>
                  </div>
                )}
              </div>
            ) : null}

            {posProfessional && professionals.length > 0 && (
              <label className="block min-w-0">
                <span className="mb-1 block text-sm font-medium text-ink-muted">Atendió</span>
                <select
                  value={resourceId === "" ? "" : String(resourceId)}
                  onChange={(e) => setResourceId(e.target.value ? Number(e.target.value) : "")}
                  className={checkoutControlClass}
                >
                  <option value="">Sin asignar</option>
                  {professionals.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {features.customers && (
              <div className="min-w-0">
                <CustomerPicker
                  value={customerId}
                  onChange={setCustomerId}
                  label={
                    posFulfillment && orderType !== "counter" ? "Cliente *" : "Cliente"
                  }
                  hint={
                    customerId === "" && !(posFulfillment && orderType !== "counter")
                      ? "Consumidor final"
                      : undefined
                  }
                  emptyOptionLabel="Consumidor final"
                  placeholder="Buscar cliente..."
                  createLabel="Nuevo"
                  inlineCreate
                  panelMode="inline"
                  className="space-y-1.5"
                />
                {posFulfillment && orderType !== "counter" && customerId === "" ? (
                  <p className="mt-1.5 text-xs text-amber-700 dark:text-amber-300">
                    Buscá o creá el cliente acá (con WhatsApp si querés avisar el pedido).
                  </p>
                ) : null}
              </div>
            )}

            <SaleNoteField
              value={saleNote}
              onChange={setSaleNote}
              autoOpen={isFiado}
              onEnter={() => {
                if (cart.length > 0) void confirmCheckout();
              }}
              inputClassName={checkoutControlClass}
            />

            {(features.customers || posKitchenTicket || fiscalEnabled) && (
            <div className="pos-pay__options">
              {features.customers && (
                <label className="pos-pay__option">
                  <input
                    type="checkbox"
                    checked={offerShareAfter}
                    onChange={(e) => setOfferShareAfter(e.target.checked)}
                  />
                  <span className="font-medium text-ink">Enviar el comprobante</span>
                </label>
              )}

              {posKitchenTicket && !chargingTable && (
                <label className="pos-pay__option">
                  <input
                    type="checkbox"
                    checked={printKitchen}
                    onChange={(e) => setPrintKitchen(e.target.checked)}
                  />
                  <span>
                    <span className="font-medium text-ink">Imprimir ticket de cocina / barra</span>
                    <span className="mt-0.5 block text-xs text-ink-muted">
                      Comanda con cantidades e ítems, sin precios. Se abre al cobrar.
                    </span>
                  </span>
                </label>
              )}

              {fiscalEnabled && invoiceThisSale && !(customerFiscal?.document ?? "").replace(/\D/g, "") ? (
                <label className="block">
                  <span className="mb-1 block text-xs text-ink-muted">DNI para la factura (opcional)</span>
                  <input
                    className={checkoutControlClass}
                    inputMode="numeric"
                    value={fiscalDni}
                    placeholder="Sin cargar un cliente"
                    onChange={(e) => setFiscalDni(e.target.value.replace(/\D/g, "").slice(0, 8))}
                  />
                  <span className="mt-1 block text-xs text-ink-muted">
                    Queda en la factura. No se guarda como cliente.
                    {total >= CF_ID_THRESHOLD ? " En esta venta es obligatorio." : ""}
                  </span>
                </label>
              ) : null}

              {fiscalEnabled && (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => setInvoiceThisSale((v) => !v)}
                    aria-pressed={invoiceThisSale}
                    className={`pos-pay__option w-full text-left${invoiceThisSale ? " is-on" : ""}`}
                  >
                    <ReceiptText size={16} className="mt-0.5 shrink-0" />
                    <span className="min-w-0 flex-1">
                      <span className="font-medium text-ink">
                        {invoiceThisSale
                          ? `Sí: ${cbteLabel(
                              resolveFacturaTipo({
                                emisor: emisorIva,
                                customerIva: customerFiscal?.iva_condition,
                                customerDoc: customerFiscal?.document,
                              }),
                            )}`
                          : "Facturar en ARCA"}
                      </span>
                      <span className="mt-0.5 block text-xs text-ink-muted">
                        Solo si el cliente pide factura. Factura A necesita cliente con CUIT e IVA
                        Responsable Inscripto. Si falla, te mostramos el error.
                      </span>
                    </span>
                  </button>
                </div>
              )}
            </div>
            )}
          </div>

          <aside className="pos-pay__summary">
            <p className="pos-pay__summary-title">
              <ClipboardList size={16} />
              Resumen
            </p>
            <ul className="pos-pay__lines">
              {cart.map((i) => (
                <li key={i.key}>
                  <span className="min-w-0 truncate">{i.label}</span>
                  <span className="shrink-0 tabular-nums text-ink-muted">x{formatQty(i.qty)}</span>
                  <span className="shrink-0 text-right tabular-nums">
                    {formatMoney(cartLineFinal(i), currency)}
                  </span>
                </li>
              ))}
            </ul>
            <div className="pos-pay__subtotal">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatMoney(subtotal, currency)}</span>
            </div>
            {saleGlobalDiscount !== 0 && (
              <div className="pos-pay__subtotal">
                <span>Ajuste</span>
                <span className="tabular-nums">{saleGlobalDiscount.toFixed(2)}%</span>
              </div>
            )}
            {tip > 0 && (
              <div className="pos-pay__subtotal">
                <span>Propina</span>
                <span className="tabular-nums">{formatMoney(tip, currency)}</span>
              </div>
            )}
            {tradeInValue > 0 && (
              <div className="pos-pay__subtotal">
                <span>Toma de usado</span>
                <span className="tabular-nums">−{formatMoney(tradeInValue, currency)}</span>
              </div>
            )}
          </aside>

          <div className="pos-pay__footer">
            <Button
              variant="secondary"
              className="pos-pay__cancel"
              onClick={() => setCheckoutOpen(false)}
            >
              Cancelar
              <KeyCap>Esc</KeyCap>
            </Button>
            <Button
              className="pos-pay__confirm"
              onClick={() => confirmCheckout()}
              disabled={cart.length === 0 || checkoutBusy}
              loading={checkoutBusy}
            >
              <Check size={18} /> Confirmar cobro
              <KeyCap className="pos-pay__confirm-key">Enter</KeyCap>
            </Button>
          </div>
        </div>
      </Modal>

      <MercadoPagoQrModal
        open={mpCheckoutOpen}
        amount={total}
        currency={currency}
        description={`Venta mostrador — ${cart.length} ítem(s)`}
        onClose={() => setMpCheckoutOpen(false)}
        onApproved={(info) => {
          setMpCheckoutOpen(false);
          void completeSale({
            orderId: info.orderId,
            paymentId: info.paymentId,
          }).catch((e) => showUserError(e));
        }}
      />

      <PaywayQrModal
        open={paywayCheckoutOpen}
        amount={total}
        currency={currency}
        description={`Venta mostrador — ${cart.length} ítem(s)`}
        onClose={() => setPaywayCheckoutOpen(false)}
        onApproved={(info) => {
          setPaywayCheckoutOpen(false);
          void completeSale({
            paymentId: info.paymentId,
            intentionId: info.intentionId,
          }).catch((e) => showUserError(e));
        }}
      />

      <BulkWeightSaleModal
        open={bulkProduct !== null}
        product={bulkProduct}
        currency={currency}
        onClose={() => setBulkProduct(null)}
        onConfirm={(qty) => {
          if (bulkProduct) addItem(bulkProduct, null, 1, qty);
          setBulkProduct(null);
        }}
      />

      <BagLooseSaleModal
        open={bagLooseProduct !== null}
        product={bagLooseProduct}
        currency={currency}
        onClose={() => setBagLooseProduct(null)}
        onConfirm={(mode, qty) => {
          if (bagLooseProduct) addItem(bagLooseProduct, null, 1, qty, null, [], null, mode);
          setBagLooseProduct(null);
        }}
      />

      <PosModifierModal
        open={modifierPick !== null}
        product={modifierPick?.product ?? null}
        modifiers={modifierPick?.modifiers ?? []}
        currency={currency}
        onClose={() => setModifierPick(null)}
        onConfirm={(selected) => {
          if (modifierPick) {
            addItem(
              modifierPick.product,
              modifierPick.variant ?? null,
              1,
              1,
              null,
              selected,
              modifierPick.cook ?? null,
            );
          }
          setModifierPick(null);
        }}
      />

      <Modal
        open={cookPick !== null}
        title={cookPick ? `${cookPick.name}` : "Empanada"}
        onClose={() => setCookPick(null)}
      >
        <p className="mb-3 text-sm text-ink-muted">¿Frita o al horno?</p>
        <div className="grid grid-cols-2 gap-2">
          {["Frita", "Al horno"].map((cook) => (
            <Button
              key={cook}
              type="button"
              onClick={() => {
                const p = cookPick;
                setCookPick(null);
                if (p) void openModsOrAdd(p, cook);
              }}
            >
              {cook}
            </Button>
          ))}
        </div>
      </Modal>

      <UnitPickerModal
        open={unitPick !== null}
        product={unitPick?.product ?? null}
        units={unitPick?.units ?? []}
        currency={currency}
        priceFor={(u) => (unitPick ? unitPriceArs(u, unitPick.product) : 0)}
        takenIds={
          new Set([
            ...cart.flatMap((i) => (i.unit ? [i.unit.id] : [])),
            ...otherTabUnitOwner.keys(),
          ])
        }
        onPick={(u) => {
          const p = unitPick?.product;
          setUnitPick(null);
          if (p) void addUnitItem(p, u);
        }}
        onClose={() => {
          setUnitPick(null);
          scanRef.current?.focus();
        }}
      />

      <TradeInModal
        open={tradeInOpen}
        maxValue={roundMoney(merchandiseTotal + tip)}
        onConfirm={(draft) => {
          setTradeIn(draft);
          setTradeInOpen(false);
          setCheckoutOpen(true);
        }}
        onClose={() => {
          setTradeInOpen(false);
          setCheckoutOpen(true);
        }}
      />

      <SaleShareModal
        open={shareSaleId != null}
        saleId={shareSaleId}
        onClose={() => setShareSaleId(null)}
      />

      <PosFreeSaleModal
        open={freeSaleOpen}
        initialName={freeSaleName}
        onClose={() => {
          setFreeSaleOpen(false);
          if (!isMobile) window.setTimeout(() => scanRef.current?.focus(), 0);
        }}
        onAdd={addFreeSale}
      />

      <Modal
        open={picker !== null}
        title={picker ? `Elegí la variante de ${picker.product.name}` : ""}
        onClose={() => setPicker(null)}
      >
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {picker?.variants.map((v) => (
            <button
              key={v.id}
              disabled={v.stock - (heldStock.variant[v.id] ?? 0) <= 0}
              onClick={() => {
                void (async () => {
                  if (!picker) return;
                  if (rubroDef.id === "gastronomia") {
                    const mods = await listProductModifiers(picker.product.id);
                    if (mods.length > 0) {
                      setModifierPick({
                        product: picker.product,
                        modifiers: mods,
                        variant: v,
                      });
                      setPicker(null);
                      return;
                    }
                  }
                  addItem(picker.product, v);
                  setPicker(null);
                })();
              }}
              className="pos-product-card disabled:opacity-40"
            >
              <p className="text-sm font-medium text-ink">
                {Object.values(v.attributes).filter(Boolean).join(", ") || "Variante"}
              </p>
              <p className="text-sm font-semibold text-brand-600 dark:text-brand-300">
                {formatMoney(v.price ?? picker.product.price, currency)}
              </p>
              {canViewStock ? (
                <p className="text-xs text-ink-muted">
                  {(heldStock.variant[v.id] ?? 0) > 0
                    ? `Stock: ${formatQty(Math.max(0, v.stock - (heldStock.variant[v.id] ?? 0)))} · ${formatQty(heldStock.variant[v.id] ?? 0)} en acopio`
                    : `Stock: ${formatQty(v.stock)}`}
                </p>
              ) : null}
            </button>
          ))}
        </div>
      </Modal>
    </div>
  );
}
