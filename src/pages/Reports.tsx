import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  BarChart3,
  Boxes,
  Clock,
  CreditCard,
  Download,
  Handshake,
  Layers,
  MapPin,
  Monitor,
  MessageCircle,
  Package,
  Palette,
  Printer,
  ReceiptText,
  Ruler,
  Scale,
  TrendingUp,
  UserRound,
  Users,
  Landmark,
  Bike,
  HandCoins,
  Dumbbell,
  Truck,
} from "lucide-react";
import { PageHeader, Button, PageContent } from "../components/ui";
import SetupHintBanner from "../components/SetupHintBanner";
import { showUserError, showUserSuccess } from "../lib/notice";
import { useAppConfig } from "../context/AppConfig";
import { useAuth } from "../context/AuthContext";
import { usePlanEntitlements } from "../hooks/usePlanEntitlements";
import {
  getClosedCashDiffSummary,
  getCollectedByDay,
  getCustomersSalesStats,
  getCustomersWithDebt,
  getPeriodComparison,
  getDispatchReport,
  getPeriodProfit,
  getPeriodTotals,
  getProductSalesByDay,
  getProductsWithoutSales,
  getSalesByCategory,
  getSalesByDay,
  getSalesByEmployee,
  getSalesByHour,
  getSalesByOrderType,
  getSalesByPayment,
  getSalesByRegister,
  getSalesBySizeColor,
  getSalesByTable,
  getSalesByVariantAttr,
  getSalesByWaiter,
  getStockValuation,
  getTipsByDay,
  getTipsSummary,
  getTopProducts,
  getTopProductsByMargin,
  getUnitsSold,
  getVoidedSalesSummary,
  REPORT_SCOPE_LABELS,
  type ClosedCashDiffSummary,
  type CustomerDebtRow,
  type CustomerSalesStats,
  type PeriodProfit,
  type PeriodComparison,
  type ProductSalesByDayRow,
  type ProductsWithoutSalesRow,
  type ReportRegisterRow,
  type ReportScope,
  type ReportWindow,
  type SalesByCategoryRow,
  type SalesByDayRow,
  type SalesByEmployeeRow,
  type SalesByHourRow,
  type SalesByOrderTypeRow,
  type SalesByPaymentRow,
  type SalesBySizeColorRow,
  type SalesByTableRow,
  type SalesByVariantAttrRow,
  type SalesByWaiterRow,
  type StockValuationRow,
  type TipsByDayRow,
  type TipsSummary,
  type TopProductMarginRow,
  type TopProductRow,
  type VoidedSalesSummary,
} from "../db/reports";
import { getExpenseSummary, monthBounds, type ExpenseSummary } from "../db/expenses";
import { getOwnerWithdrawals } from "../db/treasury";
import { listSuppliersWithBalance, type SupplierWithBalance } from "../db/supplierAccounts";
import { listStaffUsers, type StaffUser } from "../db/users";
import { expenseCategory } from "../config/expenseCategories";
import { getMoneyInflow, type MoneyInflow } from "../db/moneyInflow";
import { formatPaymentMethod } from "../lib/paymentLabels";
import { inflowPrintTable } from "../lib/dailySummary";
import { resolveReportPeriod, type ReportPeriodChoice } from "../lib/reportPeriods";
import DailySummaryModal from "../components/reports/DailySummaryModal";
import ReportsDashboard from "../components/reports/ReportsDashboard";
import ReportFiltersBar from "../components/reports/ReportFiltersBar";
import { ReportIcon } from "../components/reports/ReportIcon";
import {
  CategoriesPanel,
  CashClosuresPanel,
  ClientsSalesPanel,
  ColorsSalesPanel,
  DailySalesPanel,
  EmployeesOpsPanel,
  HoursOpsPanel,
  HoursSalesPanel,
  OrderTypeSalesPanel,
  PaymentsFinancePanel,
  ProductsDepthPanel,
  RegistersOpsPanel,
  SizesSalesPanel,
  TablesSalesPanel,
  TipsOpsPanel,
  WaitersSalesPanel,
  GymOpsPanel,
} from "../components/reports/ReportDetailTabs";
import { getGymOpsReport, type GymOpsReport } from "../db/gym";
import { formatDateShort, formatMoney, formatQty, todayYmd } from "../lib/format";
import {
  exportSalesCsv,
  exportSalesDetailCsv,
  pickExportSalesDetailPath,
  pickExportSalesPath,
} from "../lib/tauri";
import { getSetting } from "../db/settings";
import { getWhatsAppTurnosStatus } from "../lib/whatsappTurnos";
import {
  DebtorsPanel,
  DispatchPanel,
  ExpensesByCategoryCard,
  ResultPanel,
  StockValuePanel,
  SupplierDebtPanel,
} from "../components/reports/ReportPanels";
import { printReport, type PrintableReport } from "../lib/prints/reportDocument";
import { creditText } from "../config/creditLabels";

type SalesTab =
  | "summary"
  | "result"
  | "daily"
  | "products"
  | "categories"
  | "hours"
  | "tables"
  | "waiters"
  | "sizes"
  | "colors"
  | "clients"
  | "channels"
  | "dispatch";
type FinanceTab = "expenses" | "payments" | "debtors" | "stock" | "suppliers";
type OpsTab = "employees" | "registers" | "hours_ops" | "cash" | "tips" | "gym";
type TabId = SalesTab | FinanceTab | OpsTab;

/** Pestañas que se pueden filtrar por cajero. */
const CASHIER_TABS: TabId[] = [
  "summary",
  "daily",
  "products",
  "categories",
  "hours",
  "tables",
  "waiters",
  "sizes",
  "colors",
  "clients",
  "channels",
  "dispatch",
  "payments",
  "employees",
  "registers",
  "hours_ops",
  "cash",
  "tips",
];
/** Pestañas que son la foto de hoy, sin período. */
const SNAPSHOT_TABS: TabId[] = ["debtors", "stock", "suppliers", "gym"];

type ReportSection = "ventas" | "finanzas" | "operacion";

const SECTION_LABELS: { id: ReportSection; label: string }[] = [
  { id: "ventas", label: "Ventas" },
  { id: "finanzas", label: "Finanzas" },
  { id: "operacion", label: "Operación" },
];

function sectionOfTab(tab: TabId, salesIds: Set<string>, financeIds: Set<string>): ReportSection {
  if (financeIds.has(tab)) return "finanzas";
  if (salesIds.has(tab)) return "ventas";
  return "operacion";
}

function registerLabel(row: ReportRegisterRow): string {
  return row.device_name?.trim() || row.device_code;
}

function daysBetween(from: string, to: string): number {
  return Math.round(
    (new Date(`${to}T12:00:00`).getTime() - new Date(`${from}T12:00:00`).getTime()) / 86_400_000,
  );
}

export default function Reports() {
  const { currency, businessName, isProModuleActive, features, rubroDef, tablesEnabled } = useAppConfig();
  const { can, canViewStock } = useAuth();
  const { expenses: expensesPlan } = usePlanEntitlements();
  const showProfit = can("view_profits");
  const showSuppliers = features.stock && rubroDef.id !== "clinica" && can("manage_products") && canViewStock;
  const today = todayYmd();

  const [periodChoice, setPeriodChoice] = useState<ReportPeriodChoice>("last_30");
  const [customFrom, setCustomFrom] = useState(() => monthBounds(todayYmd()).from);
  const [customTo, setCustomTo] = useState(() => todayYmd());
  const [scope, setScope] = useState<ReportScope>("consolidado");
  const [cashierId, setCashierId] = useState<number | null>(null);
  const [staff, setStaff] = useState<StaffUser[]>([]);
  const [tab, setTab] = useState<TabId>("summary");
  const [section, setSection] = useState<ReportSection>("ventas");
  const [exporting, setExporting] = useState<"summary" | "detail" | null>(null);
  const [dailyOpen, setDailyOpen] = useState(false);
  const [bizWhatsApp, setBizWhatsApp] = useState<string | null>(null);
  const [waTurnosOk, setWaTurnosOk] = useState(true);
  /** Fuerza recarga al volver a la ventana (ventas recién hechas). */
  const [reloadTick, setReloadTick] = useState(0);

  /** Rango efectivo (YYYY-MM-DD) y ventana para las consultas de ventas. */
  const { range, baseWindow, periodLabel } = useMemo(
    () => resolveReportPeriod(periodChoice, customFrom, customTo, today),
    [periodChoice, customFrom, customTo, today],
  );

  const salesWindow: ReportWindow = useMemo(() => {
    if (cashierId == null) return baseWindow;
    return typeof baseWindow === "number"
      ? { days: baseWindow, userId: cashierId }
      : { ...baseWindow, userId: cashierId };
  }, [baseWindow, cashierId]);
  const windowKey = JSON.stringify(salesWindow);
  const baseKey = JSON.stringify(baseWindow);
  const cashierName = cashierId != null ? staff.find((u) => u.id === cashierId)?.display_name ?? "Cajero" : null;

  const [totals, setTotals] = useState({ count: 0, total: 0, avg_ticket: 0 });
  const [comparison, setComparison] = useState<PeriodComparison | null>(null);
  const [profit, setProfit] = useState<PeriodProfit | null>(null);
  const [profitAll, setProfitAll] = useState<PeriodProfit | null>(null);
  const [expenses, setExpenses] = useState<ExpenseSummary>({ total: 0, count: 0, byCategory: [] });
  const [ownerWithdrawals, setOwnerWithdrawals] = useState(0);
  const [byDay, setByDay] = useState<SalesByDayRow[]>([]);
  const [collectedByDay, setCollectedByDay] = useState<SalesByDayRow[]>([]);
  const [byPay, setByPay] = useState<SalesByPaymentRow[]>([]);
  const [inflow, setInflow] = useState<MoneyInflow | null>(null);
  const [top, setTop] = useState<TopProductRow[]>([]);
  const [byEmployee, setByEmployee] = useState<SalesByEmployeeRow[]>([]);
  const [byCategory, setByCategory] = useState<SalesByCategoryRow[]>([]);
  const [byHour, setByHour] = useState<SalesByHourRow[]>([]);
  const [byTable, setByTable] = useState<SalesByTableRow[]>([]);
  const [byWaiter, setByWaiter] = useState<SalesByWaiterRow[]>([]);
  const [byOrderType, setByOrderType] = useState<SalesByOrderTypeRow[]>([]);
  const [bySize, setBySize] = useState<SalesByVariantAttrRow[]>([]);
  const [byColor, setByColor] = useState<SalesByVariantAttrRow[]>([]);
  const [bySizeColor, setBySizeColor] = useState<SalesBySizeColorRow[]>([]);
  const [productByDay, setProductByDay] = useState<ProductSalesByDayRow[]>([]);
  const [byRegister, setByRegister] = useState<ReportRegisterRow[]>([]);
  const [debtors, setDebtors] = useState<CustomerDebtRow[]>([]);
  const [stockRows, setStockRows] = useState<StockValuationRow[]>([]);
  const [supplierRows, setSupplierRows] = useState<SupplierWithBalance[]>([]);
  const [voided, setVoided] = useState<VoidedSalesSummary | null>(null);
  const [unitsSold, setUnitsSold] = useState(0);
  const [topByMargin, setTopByMargin] = useState<TopProductMarginRow[]>([]);
  const [noSalesProducts, setNoSalesProducts] = useState<ProductsWithoutSalesRow[]>([]);
  const [clientStats, setClientStats] = useState<CustomerSalesStats | null>(null);
  const [cashDiff, setCashDiff] = useState<ClosedCashDiffSummary | null>(null);
  const [tipsSummary, setTipsSummary] = useState<TipsSummary | null>(null);
  const [tipsByDay, setTipsByDay] = useState<TipsByDayRow[]>([]);
  const [gymOps, setGymOps] = useState<GymOpsReport | null>(null);
  const [gymOpsLoading, setGymOpsLoading] = useState(false);
  const [dispatchReport, setDispatchReport] = useState<import("../db/reports").DispatchReport | null>(null);
  const showGastroReports = tablesEnabled || rubroDef.id === "gastronomia";
  const showGymReports = rubroDef.id === "gimnasio";
  const showChannelReports = Boolean(rubroDef.posFulfillment);
  const showTipsReports = Boolean(rubroDef.posTip);
  const sizeAttr =
    rubroDef.variantAttributes.find((a) => /talle/i.test(a)) ??
    (rubroDef.id === "ropa" ? "Talle" : null);
  const colorAttr =
    rubroDef.variantAttributes.find((a) => /color/i.test(a)) ??
    (rubroDef.id === "ropa" ? "Color" : null);
  const showApparelReports = Boolean(
    rubroDef.fields.variants && (sizeAttr || colorAttr) && (rubroDef.id === "ropa" || sizeAttr),
  );

  useEffect(() => {
    listStaffUsers()
      .then((rows) => setStaff(rows.filter((u) => !u.is_cadete)))
      .catch(() => setStaff([]));
  }, []);

  useEffect(() => {
    const bump = () => setReloadTick((n) => n + 1);
    const onVis = () => {
      if (document.visibilityState === "visible") bump();
    };
    window.addEventListener("focus", bump);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("focus", bump);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  useEffect(() => {
    const w = salesWindow;
    let cancelled = false;
    const settled = <T,>(r: PromiseSettledResult<T>, fallback: T): T =>
      r.status === "fulfilled" ? r.value : fallback;

    Promise.allSettled([
      getPeriodTotals(w, scope),
      getPeriodComparison(w, scope),
      getSalesByDay(w, scope),
      getCollectedByDay(w, scope),
      getSalesByPayment(w, scope),
      getTopProducts(w, 12, scope),
      getSalesByEmployee(w, scope),
      getSalesByCategory(w, scope),
      getSalesByHour(w, scope),
      getProductSalesByDay(w, 250, scope),
      scope === "consolidado" ? getSalesByRegister(w, "consolidado") : Promise.resolve([] as ReportRegisterRow[]),
      getMoneyInflow(w, scope),
      showGastroReports ? getSalesByTable(w, scope) : Promise.resolve([] as SalesByTableRow[]),
      showGastroReports ? getSalesByWaiter(w, scope) : Promise.resolve([] as SalesByWaiterRow[]),
      showApparelReports && sizeAttr
        ? getSalesByVariantAttr(sizeAttr, w, scope)
        : Promise.resolve([] as SalesByVariantAttrRow[]),
      showApparelReports && colorAttr
        ? getSalesByVariantAttr(colorAttr, w, scope)
        : Promise.resolve([] as SalesByVariantAttrRow[]),
      showApparelReports && sizeAttr && colorAttr
        ? getSalesBySizeColor(w, scope, sizeAttr, colorAttr)
        : Promise.resolve([] as SalesBySizeColorRow[]),
      showChannelReports ? getSalesByOrderType(w, scope) : Promise.resolve([] as SalesByOrderTypeRow[]),
      getVoidedSalesSummary(w, scope),
      getUnitsSold(w, scope),
      showProfit ? getTopProductsByMargin(w, 12, scope) : Promise.resolve([] as TopProductMarginRow[]),
      getProductsWithoutSales(w, 30, scope),
      features.customers
        ? getCustomersSalesStats(w, scope)
        : Promise.resolve(null as CustomerSalesStats | null),
      getClosedCashDiffSummary(range.from, range.to),
      features.customers ? getCustomersWithDebt() : Promise.resolve([] as CustomerDebtRow[]),
      showTipsReports ? getTipsSummary(w, scope) : Promise.resolve(null as TipsSummary | null),
      showTipsReports ? getTipsByDay(w, scope) : Promise.resolve([] as TipsByDayRow[]),
    ]).then((results) => {
      if (cancelled) return;
      const [
        t,
        cmp,
        d,
        collected,
        p,
        topP,
        emp,
        cat,
        hrs,
        pbd,
        reg,
        inf,
        tables,
        waiters,
        sizes,
        colors,
        sizeColor,
        channels,
        voidSum,
        units,
        marginTop,
        noSales,
        clients,
        cash,
        debtList,
        tipsSum,
        tipsDays,
      ] = results;

      setTotals(settled(t, { count: 0, total: 0, avg_ticket: 0 }));
      setComparison(settled(cmp, null));
      setByDay(settled(d, []));
      setCollectedByDay(settled(collected, []));
      setByPay(settled(p, []));
      setInflow(settled(inf, null));
      setTop(settled(topP, []));
      setByEmployee(settled(emp, []));
      setByCategory(settled(cat, []));
      setByHour(settled(hrs, []));
      setProductByDay(settled(pbd, []));
      setByRegister(settled(reg, []));
      setByTable(settled(tables, []));
      setByWaiter(settled(waiters, []));
      setBySize(settled(sizes, []));
      setByColor(settled(colors, []));
      setBySizeColor(settled(sizeColor, []));
      setByOrderType(settled(channels, []));
      setVoided(settled(voidSum, null));
      setUnitsSold(settled(units, 0));
      setTopByMargin(settled(marginTop, []));
      setNoSalesProducts(settled(noSales, []));
      setClientStats(settled(clients, null));
      setCashDiff(settled(cash, null));
      setDebtors(settled(debtList, []));
      setTipsSummary(settled(tipsSum, null));
      setTipsByDay(settled(tipsDays, []));

      // Un fallo parcial no debe vaciar el tablero; aviso si falló un KPI principal.
      const critical = [t, cmp, d, collected, p, topP, inf];
      const firstCriticalFail = critical.find((r) => r.status === "rejected");
      if (firstCriticalFail && firstCriticalFail.status === "rejected") {
        showUserError(firstCriticalFail.reason);
      } else if (results.every((r) => r.status === "rejected")) {
        showUserError(results[0].status === "rejected" ? results[0].reason : "No se pudo cargar Reportes");
      }
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [windowKey, scope, showGastroReports, showChannelReports, showApparelReports, sizeAttr, colorAttr, showProfit, features.customers, showTipsReports, range.from, range.to, reloadTick]);

  useEffect(() => {
    if (!showProfit) {
      setProfit(null);
      setProfitAll(null);
      return;
    }
    const all = getPeriodProfit(baseWindow, scope);
    const mine = cashierId != null ? getPeriodProfit(salesWindow, scope) : all;
    Promise.all([all, mine])
      .then(([a, m]) => {
        setProfitAll(a);
        setProfit(m);
      })
      .catch(showUserError);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baseKey, windowKey, scope, showProfit]);

  useEffect(() => {
    let cancelled = false;
    getDispatchReport(salesWindow, scope)
      .then((row) => {
        if (!cancelled) setDispatchReport(row);
      })
      .catch((e) => {
        if (!cancelled) showUserError(e, "No se pudo cargar el despacho");
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [windowKey, scope, reloadTick]);

  useEffect(() => {
    getExpenseSummary(range.from, range.to).then(setExpenses).catch(showUserError);
    getOwnerWithdrawals(range.from, range.to)
      .then(setOwnerWithdrawals)
      .catch(() => setOwnerWithdrawals(0));
  }, [range.from, range.to]);

  useEffect(() => {
    if (tab === "debtors") getCustomersWithDebt().then(setDebtors).catch(showUserError);
    if (tab === "stock") getStockValuation().then(setStockRows).catch(showUserError);
    if (tab === "suppliers") listSuppliersWithBalance().then(setSupplierRows).catch(showUserError);
  }, [tab]);

  useEffect(() => {
    if (!showGymReports) {
      setGymOps(null);
      return;
    }
    let cancelled = false;
    setGymOpsLoading(true);
    getGymOpsReport()
      .then((r) => {
        if (!cancelled) setGymOps(r);
      })
      .catch((e) => {
        if (!cancelled) {
          setGymOps(null);
          showUserError(e);
        }
      })
      .finally(() => {
        if (!cancelled) setGymOpsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [showGymReports, reloadTick]);

  const showWaTurnosHint = isProModuleActive("appointments");

  useEffect(() => {
    getSetting("print_whatsapp")
      .then((v) => setBizWhatsApp(v?.trim() || null))
      .catch(() => setBizWhatsApp(null));
    if (!showWaTurnosHint) {
      setWaTurnosOk(true);
      return;
    }
    getWhatsAppTurnosStatus()
      .then((st) => setWaTurnosOk(st.configured && st.enabled))
      .catch(() => setWaTurnosOk(false));
  }, [showWaTurnosHint]);

  /** El CSV trabaja con «últimos N días»: con fechas elegidas, va desde el «Desde» hasta hoy. */
  const csvDays = typeof baseWindow === "number" ? baseWindow : Math.max(1, daysBetween(range.from, today));
  const csvNote =
    typeof baseWindow === "number" ? "" : `\n\nIncluye desde el ${formatDateShort(range.from)} hasta hoy.`;

  async function handleExportSummary() {
    setExporting("summary");
    try {
      const path = await pickExportSalesPath();
      if (!path) return;
      const n = await exportSalesCsv(path, csvDays);
      showUserSuccess(
        `Exportadas ${n.toLocaleString("es-AR")} ventas con resúmenes incluidos.${csvNote}\n\n${path}\n\nTip: abrilo con Excel (separador ;).`,
        "Exportación lista",
      );
    } catch (e) {
      showUserError(e);
    } finally {
      setExporting(null);
    }
  }

  async function handleExportDetail() {
    setExporting("detail");
    try {
      const path = await pickExportSalesDetailPath();
      if (!path) return;
      const n = await exportSalesDetailCsv(path, csvDays);
      showUserSuccess(
        `Exportadas ${n.toLocaleString("es-AR")} líneas con resumen incluido.${csvNote}\n\n${path}\n\nTip: abrilo con Excel (separador ;).`,
        "Exportación lista",
      );
    } catch (e) {
      showUserError(e);
    } finally {
      setExporting(null);
    }
  }

  const salesTabs: { id: SalesTab; label: string; icon: ReactNode }[] = [
    { id: "summary", label: "Resumen", icon: <ReportIcon icon={TrendingUp} size="sm" /> },
    ...(showProfit ? [{ id: "result" as const, label: "Resultado", icon: <ReportIcon icon={Scale} size="sm" /> }] : []),
    { id: "dispatch", label: "Despacho", icon: <ReportIcon icon={Truck} size="sm" /> },
    { id: "daily", label: "Por día", icon: <ReportIcon icon={BarChart3} size="sm" /> },
    { id: "products", label: "Productos", icon: <ReportIcon icon={Package} size="sm" /> },
    { id: "categories", label: "Categorías", icon: <ReportIcon icon={Layers} size="sm" /> },
    { id: "hours", label: "Por hora", icon: <ReportIcon icon={Clock} size="sm" /> },
    ...(features.customers
      ? [{ id: "clients" as const, label: "Clientes", icon: <ReportIcon icon={Users} size="sm" /> }]
      : []),
    ...(showGastroReports
      ? [
          { id: "tables" as const, label: "Por mesa", icon: <ReportIcon icon={MapPin} size="sm" /> },
          { id: "waiters" as const, label: "Por mozo", icon: <ReportIcon icon={UserRound} size="sm" /> },
        ]
      : []),
    ...(showChannelReports
      ? [{ id: "channels" as const, label: "Canal / delivery", icon: <ReportIcon icon={Bike} size="sm" /> }]
      : []),
    ...(showApparelReports
      ? [
          ...(sizeAttr ? [{ id: "sizes" as const, label: "Por talle", icon: <ReportIcon icon={Ruler} size="sm" /> }] : []),
          ...(colorAttr ? [{ id: "colors" as const, label: "Por color", icon: <ReportIcon icon={Palette} size="sm" /> }] : []),
        ]
      : []),
  ];
  const financeTabs: { id: FinanceTab; label: string; icon: ReactNode }[] = [
    { id: "expenses", label: "Gastos por categoría", icon: <ReportIcon icon={ReceiptText} size="sm" /> },
    { id: "payments", label: "Medios de pago", icon: <ReportIcon icon={CreditCard} size="sm" /> },
    ...(features.customers ? [{ id: "debtors" as const, label: "Clientes que deben", icon: <ReportIcon icon={Users} size="sm" /> }] : []),
    ...(showSuppliers ? [{ id: "suppliers" as const, label: "Deuda con proveedores", icon: <ReportIcon icon={Handshake} size="sm" /> }] : []),
    ...(features.stock && canViewStock
      ? [{ id: "stock" as const, label: "Stock valorizado", icon: <ReportIcon icon={Boxes} size="sm" /> }]
      : []),
  ];
  const opsTabs: { id: OpsTab; label: string; icon: ReactNode }[] = [
    ...(showGymReports
      ? [{ id: "gym" as const, label: "Gimnasio", icon: <ReportIcon icon={Dumbbell} size="sm" /> }]
      : []),
    { id: "employees", label: "Por empleado", icon: <ReportIcon icon={UserRound} size="sm" /> },
    ...(scope === "consolidado"
      ? [{ id: "registers" as const, label: "Por caja / PC", icon: <ReportIcon icon={Monitor} size="sm" /> }]
      : []),
    { id: "hours_ops", label: "Actividad operativa", icon: <ReportIcon icon={Clock} size="sm" /> },
    { id: "cash", label: "Cierres de caja", icon: <ReportIcon icon={Landmark} size="sm" /> },
    ...(showTipsReports
      ? [{ id: "tips" as const, label: "Propinas", icon: <ReportIcon icon={HandCoins} size="sm" /> }]
      : []),
  ];

  function goToTab(next: TabId) {
    setTab(next);
    setSection(
      sectionOfTab(
        next,
        new Set(salesTabs.map((x) => x.id as string)),
        new Set(financeTabs.map((x) => x.id as string)),
      ),
    );
  }

  const isSnapshot = SNAPSHOT_TABS.includes(tab);
  const cashierApplies = CASHIER_TABS.includes(tab);
  const scopeApplies = cashierApplies || tab === "result" || tab === "dispatch";
  const activeFilterCount = (scope !== "consolidado" && scopeApplies ? 1 : 0) + (cashierId != null && cashierApplies ? 1 : 0);
  const filterChips = [
    ...(scopeApplies && scope !== "consolidado"
      ? [
          {
            id: "scope",
            label: `Caja: ${REPORT_SCOPE_LABELS[scope]}`,
            onRemove: () => setScope("consolidado"),
          },
        ]
      : []),
    ...(cashierApplies && cashierId != null
      ? [
          {
            id: "cashier",
            label: `Empleado: ${cashierName ?? "Cajero"}`,
            onRemove: () => setCashierId(null),
          },
        ]
      : []),
  ];

  const resultNotes = [
    "El costo sale del costo cargado hoy en cada producto.",
    "Los pagos a proveedores no se restan acá: esa mercadería ya está en el costo de lo vendido.",
    ...(ownerWithdrawals > 0
      ? ["Los retiros del dueño no son gastos: se muestran aparte y no bajan la ganancia."]
      : []),
    ...(scope === "local" ? ["Las ventas son de esta caja, pero los gastos son de todo el local."] : []),
    ...(cashierId != null ? ["El resultado no se filtra por cajero: muestra todas las ventas."] : []),
  ];

  const inflowNotes = [
    ...(scope === "local" ? [creditText("Los cobros de fiado no se separan por caja.", "Los cobros de cuenta corriente no se separan por caja.")] : []),
    ...(cashierName ? [`Solo lo que cobró ${cashierName}.`] : []),
  ];

  const filterSubtitle = [
    isSnapshot ? "Hoy" : periodLabel,
    scopeApplies ? REPORT_SCOPE_LABELS[scope] : null,
    cashierApplies && cashierName ? `Cajero: ${cashierName}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  function buildPrintable(): PrintableReport {
    const money = (n: number) => formatMoney(n, currency);
    const base = { subtitle: filterSubtitle };
    switch (tab) {
      case "dispatch": {
        const d = dispatchReport;
        return {
          ...base,
          title: "Despacho del período",
          summary: d
            ? [
                { label: "Despachado a precio de venta", value: money(d.revenue) },
                ...(showProfit
                  ? [
                      { label: "Costo de lo despachado", value: `− ${money(d.cost)}` },
                      { label: "Ganancia", value: money(d.profit) },
                    ]
                  : []),
                { label: creditText("Quedó en fiado", "Quedó en cuenta corriente"), value: money(d.on_account) },
                ...(inflow ? [{ label: "Plata que entró en el período", value: money(inflow.totalIn), grand: true }] : []),
              ]
            : [],
          tables: d
            ? [
                {
                  heading: "Por producto",
                  columns: [
                    { label: "Producto" },
                    { label: "Cant.", num: true },
                    { label: "Venta", num: true },
                    ...(showProfit ? [{ label: "Costo", num: true }, { label: "Ganancia", num: true }] : []),
                  ],
                  rows: d.byProduct.map((r) => [
                    r.name,
                    formatQty(r.qty),
                    money(r.revenue),
                    ...(showProfit ? [money(r.cost), money(r.profit)] : []),
                  ]),
                },
                {
                  heading: "Por día",
                  columns: [
                    { label: "Día" },
                    { label: "Venta", num: true },
                    ...(showProfit ? [{ label: "Costo", num: true }, { label: "Ganancia", num: true }] : []),
                  ],
                  rows: d.byDay.map((r) => [
                    formatDateShort(r.day),
                    money(r.revenue),
                    ...(showProfit ? [money(r.cost), money(r.profit)] : []),
                  ]),
                },
              ]
            : [],
          notes: [
            "Cuenta el día en que la mercadería salió, no el día en que se cobró.",
          ],
        };
      }
      case "result": {
        const p = profitAll;
        return {
          ...base,
          title: "Resultado del período",
          summary: p
            ? [
                { label: "Ventas", value: money(p.revenue) },
                { label: "Costo de lo vendido (estimado)", value: `− ${money(p.cost)}` },
                { label: "Ganancia de las ventas", value: money(p.profit) },
                { label: "Gastos del negocio", value: `− ${money(expenses.total)}` },
                { label: "Resultado estimado (margen − gastos)", value: money(p.profit - expenses.total), grand: true },
                ...(ownerWithdrawals > 0
                  ? [{ label: "Retiros del dueño (no se restan)", value: money(ownerWithdrawals) }]
                  : []),
              ]
            : [],
          tables: [
            {
              heading: "Gastos por categoría",
              columns: [{ label: "Categoría" }, { label: "Cant.", num: true }, { label: "Total", num: true }],
              rows: expenses.byCategory.map((c) => [expenseCategory(c.category).label, String(c.count), money(c.total)]),
            },
          ],
          notes: resultNotes,
        };
      }
      case "daily":
        return {
          ...base,
          title: "Ventas por día",
          summary: [{ label: "Total vendido", value: money(totals.total), grand: true }],
          tables: [
            {
              columns: [{ label: "Día" }, { label: "Operaciones", num: true }, { label: "Total", num: true }],
              rows: byDay.map((d) => [formatDateShort(d.day), String(d.count), money(d.total)]),
            },
          ],
        };
      case "products":
        return {
          ...base,
          title: "Ventas por producto y día",
          summary: [{ label: "Total vendido", value: money(totals.total), grand: true }],
          tables: [
            {
              columns: [{ label: "Día" }, { label: "Producto" }, { label: "Cant.", num: true }, { label: "Importe", num: true }],
              rows: productByDay.map((r) => [formatDateShort(r.day), r.name, formatQty(r.qty), money(r.total)]),
            },
          ],
        };
      case "categories":
        return {
          ...base,
          title: "Ventas por categoría",
          summary: [{ label: "Total vendido", value: money(totals.total), grand: true }],
          tables: [
            {
              columns: [{ label: "Categoría" }, { label: "Unidades", num: true }, { label: "Importe", num: true }],
              rows: byCategory.map((c) => [c.category_name, formatQty(c.qty), money(c.total)]),
            },
          ],
        };
      case "hours":
        return {
          ...base,
          title: "Ventas por hora",
          summary: [{ label: "Total vendido", value: money(totals.total), grand: true }],
          tables: [
            {
              columns: [{ label: "Hora" }, { label: "Ventas", num: true }, { label: "Total", num: true }],
              rows: byHour.map((h) => [h.hour, String(h.count), money(h.total)]),
            },
          ],
        };
      case "tables":
        return {
          ...base,
          title: "Ventas por mesa",
          summary: [
            {
              label: "Total mesas",
              value: money(byTable.reduce((acc, r) => acc + r.total, 0)),
              grand: true,
            },
          ],
          tables: [
            {
              columns: [
                { label: "Mesa" },
                { label: "Zona" },
                { label: "Cuentas", num: true },
                { label: "Total", num: true },
              ],
              rows: byTable.map((r) => [
                r.table_label,
                r.zone?.trim() || "—",
                String(r.count),
                money(r.total),
              ]),
            },
          ],
        };
      case "waiters":
        return {
          ...base,
          title: "Ventas por mozo",
          summary: [
            {
              label: "Total mesas",
              value: money(byWaiter.reduce((acc, r) => acc + r.total, 0)),
              grand: true,
            },
          ],
          tables: [
            {
              columns: [{ label: "Mozo" }, { label: "Cuentas", num: true }, { label: "Total", num: true }],
              rows: byWaiter.map((r) => [r.waiter_name, String(r.count), money(r.total)]),
            },
          ],
        };
      case "tips":
        return {
          ...base,
          title: "Propinas",
          summary: [
            { label: "Ventas con propina", value: String(tipsSummary?.tip_sales ?? 0) },
            { label: "Promedio", value: money(tipsSummary?.tip_avg ?? 0) },
            { label: "Total propinas", value: money(tipsSummary?.tip_total ?? 0), grand: true },
          ],
          tables: [
            {
              columns: [{ label: "Día" }, { label: "Ventas", num: true }, { label: "Propinas", num: true }],
              rows: tipsByDay.map((r) => [formatDateShort(r.day), String(r.tip_sales), money(r.tip_total)]),
            },
          ],
        };
      case "gym": {
        const g = gymOps;
        return {
          ...base,
          title: "Gimnasio · operación",
          summary: [
            { label: "Socios activos", value: String(g?.activeCount ?? 0) },
            { label: "Vencen en 7 días", value: String(g?.expiring.length ?? 0) },
            { label: "Deuda de cuotas", value: money(g?.debtTotal ?? 0), grand: true },
            {
              label: "Check-ins hoy",
              value: `${g?.checkIns.total ?? 0} (${g?.checkIns.ok ?? 0} ok)`,
            },
          ],
          tables: [
            {
              heading: "Vencen en 7 días",
              columns: [{ label: "Socio" }, { label: "Plan" }, { label: "Vence", num: true }],
              rows: (g?.expiring ?? []).map((row) => [
                row.customer_name,
                row.plan_name,
                formatDateShort(row.ends_on),
              ]),
            },
            {
              heading: "Deuda de cuotas",
              columns: [{ label: "Socio" }, { label: "Plan" }, { label: "Debe", num: true }],
              rows: (g?.debtors ?? []).map((row) => [
                row.customer_name,
                row.plan_name,
                money(Number(row.debt_amount)),
              ]),
            },
            {
              heading: "Ocupación hoy",
              columns: [{ label: "Clase" }, { label: "Cupo", num: true }],
              rows: (g?.occupancy ?? []).map((s) => [s.title, `${s.booked} / ${s.capacity}`]),
            },
          ],
        };
      }
      case "sizes":
        return {
          ...base,
          title: "Ventas por talle",
          summary: [
            {
              label: "Total con variante",
              value: money(bySize.reduce((acc, r) => acc + r.total, 0)),
              grand: true,
            },
          ],
          tables: [
            {
              columns: [
                { label: "Talle" },
                { label: "Unidades", num: true },
                { label: "Total", num: true },
              ],
              rows: bySize.map((r) => [r.attr_value, formatQty(r.qty), money(r.total)]),
            },
            ...(bySizeColor.length > 0
              ? [
                  {
                    columns: [
                      { label: "Talle · color" },
                      { label: "Unidades", num: true },
                      { label: "Total", num: true },
                    ],
                    rows: bySizeColor
                      .slice(0, 40)
                      .map((r) => [r.label, formatQty(r.qty), money(r.total)]),
                  },
                ]
              : []),
          ],
        };
      case "colors":
        return {
          ...base,
          title: "Ventas por color",
          summary: [
            {
              label: "Total con variante",
              value: money(byColor.reduce((acc, r) => acc + r.total, 0)),
              grand: true,
            },
          ],
          tables: [
            {
              columns: [
                { label: "Color" },
                { label: "Unidades", num: true },
                { label: "Total", num: true },
              ],
              rows: byColor.map((r) => [r.attr_value, formatQty(r.qty), money(r.total)]),
            },
          ],
        };
      case "expenses":
        return {
          ...base,
          title: "Gastos por categoría",
          summary: [
            { label: "Gastos anotados", value: String(expenses.count) },
            { label: "Total de gastos", value: money(expenses.total), grand: true },
          ],
          tables: [
            {
              columns: [{ label: "Categoría" }, { label: "Cant.", num: true }, { label: "Total", num: true }],
              rows: expenses.byCategory.map((c) => [expenseCategory(c.category).label, String(c.count), money(c.total)]),
            },
          ],
        };
      case "debtors":
        return {
          ...base,
          title: "Clientes que deben",
          summary: [
            { label: "Clientes", value: String(debtors.length) },
            { label: "Total que te deben", value: money(debtors.reduce((a, r) => a + r.balance, 0)), grand: true },
          ],
          tables: [
            {
              columns: [{ label: "Cliente" }, { label: "Teléfono" }, { label: "Último mov." }, { label: "Debe", num: true }],
              rows: debtors.map((r) => [
                r.name,
                r.phone || "—",
                r.last_movement_at ? formatDateShort(r.last_movement_at) : "—",
                money(r.balance),
              ]),
            },
          ],
        };
      case "stock":
        return {
          ...base,
          title: "Stock valorizado",
          summary: [
            ...(showProfit
              ? [{ label: "A costo", value: money(stockRows.reduce((a, r) => a + r.cost_value, 0)) }]
              : []),
            { label: "A precio de venta", value: money(stockRows.reduce((a, r) => a + r.price_value, 0)), grand: true },
          ],
          tables: [
            {
              columns: [
                { label: "Categoría" },
                { label: "Productos", num: true },
                { label: "Unidades", num: true },
                ...(showProfit ? [{ label: "A costo", num: true }] : []),
                { label: "A precio", num: true },
              ],
              rows: stockRows.map((r) => [
                r.category_name,
                String(r.products),
                formatQty(Math.round(r.units * 1000) / 1000),
                ...(showProfit ? [money(r.cost_value)] : []),
                money(r.price_value),
              ]),
            },
          ],
        };
      case "suppliers": {
        const withDebt = supplierRows.filter((s) => s.balance > 0);
        return {
          ...base,
          title: "Deuda con proveedores",
          summary: [{ label: "Total que les debés", value: money(withDebt.reduce((a, s) => a + s.balance, 0)), grand: true }],
          tables: [
            {
              columns: [{ label: "Proveedor" }, { label: "Teléfono" }, { label: "Último mov." }, { label: "Le debés", num: true }],
              rows: withDebt.map((s) => [
                s.name,
                s.phone || "—",
                s.last_movement_at ? formatDateShort(s.last_movement_at) : "—",
                money(s.balance),
              ]),
            },
          ],
        };
      }
      default:
        return {
          ...base,
          title: "Resumen de ventas",
          summary: [
            { label: "Ventas", value: String(totals.count) },
            { label: "Ticket promedio", value: money(totals.avg_ticket) },
            ...(comparison
              ? [{ label: "Contra el período anterior", value: `${comparison.change_pct >= 0 ? "+" : ""}${comparison.change_pct.toFixed(1)}%` }]
              : []),
            ...(showProfit && profit ? [{ label: "Ganancia estimada", value: money(profit.profit) }] : []),
            ...(inflow ? [{ label: creditText("Total que entró (ventas cobradas y fiado cobrado)", "Total que entró (ventas cobradas y cuentas corrientes cobradas)"), value: money(inflow.totalIn) }] : []),
            { label: "Total vendido", value: money(totals.total), grand: true },
          ],
          tables: [
            ...(inflow ? [inflowPrintTable(inflow, currency)] : []),
            {
              heading: "Por medio de pago",
              columns: [{ label: "Medio" }, { label: "Ventas", num: true }, { label: "Total", num: true }],
              rows: byPay.map((p) => [formatPaymentMethod(p.payment_method), String(p.count), money(p.total)]),
            },
            {
              heading: "Por empleado",
              columns: [{ label: "Empleado" }, { label: "Ventas", num: true }, { label: "Total", num: true }],
              rows: byEmployee.map((e) => [e.display_name, String(e.count), money(e.total)]),
            },
            {
              heading: "Más vendidos",
              columns: [{ label: "Producto" }, { label: "Unid.", num: true }, { label: "Importe", num: true }],
              rows: top.map((t) => [t.name, formatQty(t.qty), money(t.total)]),
            },
          ],
        };
    }
  }

  return (
    <div>
      <PageHeader
        title="Reportes"
        subtitle="Rendimiento del comercio y decisiones con números claros."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              className="border-[var(--color-success)]/40 text-semantic-success"
              onClick={() => setDailyOpen(true)}
            >
              <MessageCircle size={14} /> Resumen hoy
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => handleExportSummary()}
              disabled={exporting !== null}
              loading={exporting === "summary"}
            >
              <Download size={14} />
              Exportar CSV
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => handleExportDetail()}
              disabled={exporting !== null}
              loading={exporting === "detail"}
            >
              <Download size={14} />
              Detalle CSV
            </Button>
            <Button variant="secondary" size="sm" onClick={() => printReport(businessName, buildPrintable())}>
              <Printer size={14} />
              Imprimir / PDF
            </Button>
          </div>
        }
        filters={
          <ReportFiltersBar
            periodChoice={periodChoice}
            onPeriodChange={setPeriodChoice}
            customFrom={customFrom}
            customTo={customTo}
            onCustomFrom={setCustomFrom}
            onCustomTo={setCustomTo}
            showScope={scopeApplies}
            scope={scope}
            onScopeChange={setScope}
            showCashier={cashierApplies}
            cashierId={cashierId}
            onCashierChange={setCashierId}
            staff={staff}
            chips={filterChips}
            activeFilterCount={activeFilterCount}
            onClearFilters={() => {
              setScope("consolidado");
              setCashierId(null);
            }}
            isSnapshot={isSnapshot}
          />
        }
      />

      <PageContent className="space-y-4">
        {!bizWhatsApp && (
          <SetupHintBanner
            className="report-page-hint"
            title="WhatsApp del comercio sin configurar"
            description="Igual podés mandar el resumen eligiendo el chat. Para que vaya directo a tu número, cargalo en Apariencia / datos de impresión."
            to="/admin?section=appearance"
            linkLabel="Configurar WhatsApp"
            collapsible
            storageKey="reports-biz-whatsapp"
          />
        )}
        {showWaTurnosHint && !waTurnosOk && (
          <SetupHintBanner
            className="report-page-hint"
            title="WhatsApp de turnos no sincronizado"
            description="Conectá WhatsApp Business para confirmar turnos y avisos automáticos."
            to="/admin?section=whatsapp"
            linkLabel="Configurar turnos WSP"
            tone="sky"
            collapsible
            storageKey="reports-wa-turnos"
          />
        )}

        <div className="report-page-tabs">
          <div
            className="report-section-rail"
            role="tablist"
            aria-label="Sección de reportes"
          >
            {SECTION_LABELS.map((s) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={section === s.id}
                className={`report-section-rail__btn${section === s.id ? " is-active" : ""}`}
                onClick={() => {
                  setSection(s.id);
                  const list = s.id === "ventas" ? salesTabs : s.id === "finanzas" ? financeTabs : opsTabs;
                  if (!list.some((x) => x.id === tab) && list[0]) setTab(list[0].id);
                }}
              >
                {s.label}
              </button>
            ))}
          </div>
          <div className="flex min-w-0 flex-wrap gap-1.5" role="tablist" aria-label={SECTION_LABELS.find((s) => s.id === section)?.label}>
            {(section === "ventas" ? salesTabs : section === "finanzas" ? financeTabs : opsTabs).map((t) => (
              <Button
                key={t.id}
                size="sm"
                variant={tab === t.id ? "primary" : "secondary"}
                onClick={() => goToTab(t.id)}
              >
                {t.icon} {t.label}
              </Button>
            ))}
          </div>
        </div>

      {tab === "dispatch" && (
        <DispatchPanel
          report={dispatchReport}
          collected={inflow?.totalIn ?? null}
          currency={currency}
          showCost={showProfit}
        />
      )}

      {tab === "result" && showProfit && (
        <ResultPanel
          profit={profitAll}
          expenses={expenses}
          currency={currency}
          notes={resultNotes}
          ownerWithdrawals={ownerWithdrawals}
        />
      )}

      {tab === "expenses" && <ExpensesByCategoryCard expenses={expenses} currency={currency} />}
      {tab === "debtors" && <DebtorsPanel rows={debtors} currency={currency} />}
      {tab === "stock" && <StockValuePanel rows={stockRows} currency={currency} showCost={showProfit} />}
      {tab === "suppliers" && <SupplierDebtPanel rows={supplierRows} currency={currency} />}

      {tab === "summary" && (
        <ReportsDashboard
          currency={currency}
          periodLabel={periodLabel}
          scopeLabel={REPORT_SCOPE_LABELS[scope]}
          cashierName={cashierName}
          totals={totals}
          comparison={comparison}
          profit={profit}
          showProfit={showProfit}
          expensesTotal={expenses.total}
          inflow={inflow}
          inflowNotes={inflowNotes}
          byDay={byDay}
          collectedByDay={collectedByDay}
          byPay={byPay}
          byEmployee={byEmployee}
          byHour={byHour}
          top={top}
          voided={voided}
          unitsSold={unitsSold}
          debtorsCount={debtors.length}
          onOpenTab={(t) => goToTab(t as TabId)}
          onOpenResult={() => goToTab("result")}
          onOpenDebtors={() => goToTab("debtors")}
          onOpenPayments={() => goToTab("payments")}
          onOpenProducts={() => goToTab("products")}
          onOpenHours={() => goToTab("hours")}
          features={{ customers: Boolean(features.customers), expenses: expensesPlan }}
        />
      )}

      {tab === "payments" && (
        <PaymentsFinancePanel
          byPay={byPay}
          inflow={inflow}
          currency={currency}
          inflowNotes={inflowNotes}
        />
      )}

      {tab === "employees" && <EmployeesOpsPanel rows={byEmployee} currency={currency} />}

      {tab === "registers" && (
        <RegistersOpsPanel rows={byRegister} currency={currency} registerLabel={registerLabel} />
      )}

      {tab === "hours_ops" && <HoursOpsPanel rows={byHour} currency={currency} />}

      {tab === "daily" && (
        <DailySalesPanel
          byDay={byDay}
          collectedByDay={collectedByDay}
          currency={currency}
          periodLabel={periodLabel}
          totals={totals}
        />
      )}

      {tab === "products" && (
        <ProductsDepthPanel
          byDay={productByDay}
          top={top}
          byMargin={topByMargin}
          withoutSales={noSalesProducts}
          currency={currency}
          totals={totals}
          unitsSold={unitsSold}
          showMargin={showProfit}
          voided={voided}
        />
      )}

      {tab === "categories" && <CategoriesPanel rows={byCategory} currency={currency} />}

      {tab === "hours" && <HoursSalesPanel rows={byHour} currency={currency} />}

      {tab === "clients" && features.customers && (
        <ClientsSalesPanel stats={clientStats} debtors={debtors} currency={currency} />
      )}

      {tab === "cash" && <CashClosuresPanel summary={cashDiff} currency={currency} />}

      {tab === "tips" && showTipsReports && (
        <TipsOpsPanel summary={tipsSummary} byDay={tipsByDay} currency={currency} />
      )}

      {tab === "gym" && showGymReports && (
        <GymOpsPanel report={gymOps} currency={currency} loading={gymOpsLoading} />
      )}

      {tab === "tables" && showGastroReports && (
        <TablesSalesPanel rows={byTable} currency={currency} />
      )}

      {tab === "waiters" && showGastroReports && (
        <WaitersSalesPanel rows={byWaiter} currency={currency} />
      )}

      {tab === "channels" && showChannelReports && (
        <OrderTypeSalesPanel rows={byOrderType} currency={currency} />
      )}

      {tab === "sizes" && showApparelReports && (
        <SizesSalesPanel rows={bySize} combo={bySizeColor} currency={currency} />
      )}

      {tab === "colors" && showApparelReports && (
        <ColorsSalesPanel rows={byColor} currency={currency} />
      )}
      </PageContent>

      <DailySummaryModal
        open={dailyOpen}
        onClose={() => setDailyOpen(false)}
        businessName={businessName}
        currency={currency}
        showProfit={showProfit}
        bizWhatsApp={bizWhatsApp}
      />
    </div>
  );
}
