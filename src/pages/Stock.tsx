import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDownUp,
  Package,
  CalendarClock,
  PackagePlus,
  Camera,
  Boxes,
  History,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Download,
  RefreshCw,
  ClipboardList,
} from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { listExpiringProducts, listExpiringBatches, type ExpiringProduct, type ExpiringBatch } from "../db/expiry";
import { formatDateShort } from "../lib/format";
import StockBadge from "../components/StockBadge";
import {
  PageHeader,
  Button,
  Input,
  Modal,
  PageContent,
  DataTableShell,
  Alert,
  EmptyState,
  FormActions,
  IconButton,
  SearchInput,
  FilterBar,
  StatusBadge,
} from "../components/ui";
import { showUserError } from "../lib/notice";
import { useAppConfig } from "../context/AppConfig";
import { useAuth } from "../context/AuthContext";
import { listProducts } from "../db/products";
import { listCategories } from "../db/categories";
import { listBrands } from "../db/brands";
import { listSuppliers } from "../db/suppliers";
import { adjustStock, adjustVariantStock, listStockMovements, type StockMovementRow } from "../db/stock";
import { listVariants } from "../db/variants";
import ProductFilters, {
  toProductFilter,
  type CatalogFilterValues,
} from "../components/ProductFilters";
import InventoryExportModal from "../components/InventoryExportModal";
import type { Brand, Category, Product, ProductVariant, Supplier } from "../types";
import { formatMoney, formatQty } from "../lib/format";
import { formatBagLooseStock, productSellsLoose } from "../lib/bagLoose";
import { isLowStock } from "../lib/stock";
import PurchaseEntryModal from "../components/PurchaseEntryModal";
import { usePlanEntitlements } from "../hooks/usePlanEntitlements";
import { entitlementBlockedMessage } from "../config/planEntitlements";

type StockSortKey = "name" | "code" | "category" | "stock" | "min" | "cost";
type SortDir = "asc" | "desc";

type AdjustTarget = {
  productId: number;
  variantId: number | null;
  name: string;
  stock: number;
};

function formatVariantLabel(attrs: Record<string, string>): string {
  const vals = Object.values(attrs)
    .map((v) => v.trim())
    .filter(Boolean);
  return vals.length ? vals.join(" · ") : "Modelo";
}

function StockSortButton({
  label,
  column,
  sortKey,
  sortDir,
  onSort,
  className = "",
}: {
  label: string;
  column: StockSortKey;
  sortKey: StockSortKey;
  sortDir: SortDir;
  onSort: (key: StockSortKey) => void;
  className?: string;
}) {
  const active = sortKey === column;
  return (
    <button
      type="button"
      className={`products-list__sort ${className}`.trim()}
      title={`Ordenar por ${label}`}
      onClick={() => onSort(column)}
    >
      <span className="products-list__sort-label">{label}</span>
      <span className={`products-list__sort-ico${active ? " is-active" : ""}`} aria-hidden>
        {active && sortDir === "desc" ? (
          <ChevronDown size={11} strokeWidth={2.5} />
        ) : (
          <ChevronUp size={11} strokeWidth={2.5} />
        )}
      </span>
    </button>
  );
}

export default function Stock() {
  const { businessName, currency } = useAppConfig();
  const { user, can, canViewStock } = useAuth();
  const canManageStock = can("manage_products");
  const canReceive = can("receive_stock");
  const canViewCost = can("view_profits") || can("manage_products");
  const navigate = useNavigate();
  const { facturaIa, suppliers: suppliersPlan } = usePlanEntitlements();
  const [searchParams] = useSearchParams();
  const [onlyLow, setOnlyLow] = useState(() => searchParams.get("bajo") === "1");
  const [search, setSearch] = useState("");
  const [catalogFilters, setCatalogFilters] = useState<CatalogFilterValues>({
    categoryId: "",
    brandId: "",
    supplierId: "",
  });
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [movements, setMovements] = useState<StockMovementRow[]>([]);
  const [tab, setTab] = useState<"inventory" | "movements">("inventory");
  const [adjustTarget, setAdjustTarget] = useState<AdjustTarget | null>(null);
  const [delta, setDelta] = useState("");
  const [expiring, setExpiring] = useState<ExpiringProduct[]>([]);
  const [expiringBatches, setExpiringBatches] = useState<ExpiringBatch[]>([]);
  const [purchaseEntryOpen, setPurchaseEntryOpen] = useState(false);
  const [purchaseEntryAutoIa, setPurchaseEntryAutoIa] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(() => new Set());
  const [sortKey, setSortKey] = useState<StockSortKey>("name");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [refreshing, setRefreshing] = useState(false);
  const [expandedVariantIds, setExpandedVariantIds] = useState<Set<number>>(() => new Set());
  const [variantsByProduct, setVariantsByProduct] = useState<Map<number, ProductVariant[]>>(
    () => new Map(),
  );

  const toggleSort = useCallback(
    (key: StockSortKey) => {
      if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
      else {
        setSortKey(key);
        setSortDir("asc");
      }
    },
    [sortKey],
  );

  const sortedProducts = useMemo(() => {
    const list = [...products];
    const dir = sortDir === "asc" ? 1 : -1;
    const cmpText = (a: string, b: string) =>
      a.localeCompare(b, "es", { sensitivity: "base", numeric: true }) * dir;
    const cmpNum = (a: number, b: number) => (a - b) * dir;
    list.sort((a, b) => {
      switch (sortKey) {
        case "name":
          return cmpText(a.name || "", b.name || "");
        case "code":
          return cmpText(a.barcode || a.sku || "", b.barcode || b.sku || "");
        case "category":
          return cmpText(a.category_name || "", b.category_name || "");
        case "stock":
          return cmpNum(a.stock ?? 0, b.stock ?? 0);
        case "min":
          return cmpNum(a.min_stock ?? 0, b.min_stock ?? 0);
        case "cost":
          return cmpNum((a.cost ?? 0) * (a.stock ?? 0), (b.cost ?? 0) * (b.stock ?? 0));
        default:
          return 0;
      }
    });
    return list;
  }, [products, sortKey, sortDir]);

  const productFilter = useMemo(
    () => ({
      ...toProductFilter(search, catalogFilters),
      onlyLowStock: canViewStock ? onlyLow : false,
    }),
    [search, catalogFilters, onlyLow, canViewStock],
  );

  const allVisibleSelected =
    sortedProducts.length > 0 && sortedProducts.every((p) => selectedIds.has(p.id));

  function toggleSelect(id: number) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleSelectAll() {
    if (allVisibleSelected) setSelectedIds(new Set());
    else setSelectedIds(new Set(sortedProducts.map((p) => p.id)));
  }

  useEffect(() => {
    setSelectedIds(new Set());
  }, [search, catalogFilters, onlyLow]);

  const reload = useCallback(async (onlyLowStock = onlyLow) => {
    const filter = { ...toProductFilter(search, catalogFilters), onlyLowStock };
    const [p, m, c, b, s, exp, expB] = await Promise.all([
      listProducts(filter),
      listStockMovements(60),
      listCategories(),
      listBrands(),
      listSuppliers(),
      listExpiringProducts(14),
      listExpiringBatches(14),
    ]);
    setProducts(p);
    setMovements(m);
    setCategories(c);
    setBrands(b);
    setSuppliers(s);
    setExpiring(exp);
    setExpiringBatches(expB);
  }, [search, onlyLow, catalogFilters]);

  useEffect(() => {
    const t = setTimeout(() => {
      void reload().catch((e) => showUserError(e));
    }, 200);
    return () => clearTimeout(t);
  }, [reload]);

  useEffect(() => {
    const ids = [...expandedVariantIds];
    if (ids.length === 0) {
      setVariantsByProduct(new Map());
      return;
    }
    let cancelled = false;
    void (async () => {
      const next = new Map<number, ProductVariant[]>();
      await Promise.all(
        ids.map(async (id) => {
          try {
            next.set(id, await listVariants(id));
          } catch {
            next.set(id, []);
          }
        }),
      );
      if (!cancelled) setVariantsByProduct(next);
    })();
    return () => {
      cancelled = true;
    };
  }, [products, expandedVariantIds]);

  function toggleVariants(productId: number) {
    setExpandedVariantIds((prev) => {
      const next = new Set(prev);
      if (next.has(productId)) next.delete(productId);
      else next.add(productId);
      return next;
    });
  }

  async function handleRefreshList() {
    setRefreshing(true);
    try {
      await reload(onlyLow);
    } catch (e) {
      showUserError(e);
    } finally {
      setRefreshing(false);
    }
  }

  async function submitAdjust() {
    if (!adjustTarget || !canManageStock) return;
    const d = Number(delta);
    if (Number.isNaN(d) || d === 0) {
      showUserError("Ingresá un número distinto de cero.", "Cantidad inválida");
      return;
    }
    try {
      if (adjustTarget.variantId != null) {
        await adjustVariantStock(adjustTarget.productId, adjustTarget.variantId, d, user?.id ?? null);
      } else {
        await adjustStock(adjustTarget.productId, d, user?.id ?? null);
      }
    } catch (e) {
      showUserError(e);
      return;
    }
    setAdjustTarget(null);
    setDelta("");
    reload();
  }

  function openInventory() {
    setTab("inventory");
    void reload(canViewStock ? onlyLow : false);
  }

  // Plus sin ver stock: no dejar colgado en Movimientos ni filtro de bajo.
  useEffect(() => {
    if (!canViewStock && tab === "movements") setTab("inventory");
    if (!canViewStock && onlyLow) setOnlyLow(false);
  }, [canViewStock, tab, onlyLow]);

  return (
    <div>
      <PageHeader
        title="Stock"
        subtitle="Inventario, alertas y movimientos"
        actions={
          <div className="flex flex-wrap gap-2">
            {canReceive ? (
              <Button variant="secondary" onClick={() => setPurchaseEntryOpen(true)}>
                <PackagePlus size={16} /> Ingreso compra
              </Button>
            ) : null}
            {canManageStock && suppliersPlan ? (
              <Button variant="secondary" onClick={() => navigate("/proveedores?tab=pedidos")}>
                <ClipboardList size={16} /> Armar pedido
              </Button>
            ) : null}
            {canManageStock && facturaIa ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setPurchaseEntryAutoIa(true);
                  setPurchaseEntryOpen(true);
                }}
              >
                <Camera size={16} /> Factura con IA
              </Button>
            ) : canManageStock ? (
              <Button
                variant="secondary"
                onClick={() =>
                  showUserError(entitlementBlockedMessage("facturaIa"), "Plan mensual")
                }
              >
                <Camera size={16} /> Factura con IA
              </Button>
            ) : null}
            <Button
              variant={tab === "inventory" ? "primary" : "secondary"}
              onClick={openInventory}
            >
              <Package size={16} /> Inventario
            </Button>
            {tab === "inventory" ? (
              <Button variant="secondary" onClick={() => setExportOpen(true)}>
                <Download size={16} /> Exportar
              </Button>
            ) : null}
            {canViewStock ? (
              <Button
                variant={tab === "movements" ? "primary" : "secondary"}
                onClick={() => setTab("movements")}
              >
                <ArrowDownUp size={16} /> Movimientos
              </Button>
            ) : null}
          </div>
        }
      />

      <PageContent>
        {tab === "inventory" &&
          canViewStock &&
          (expiring.length > 0 || expiringBatches.length > 0) && (
          <Alert variant="warning" className="mb-6">
            <h2 className="mb-3 flex items-center gap-2 font-display text-sm font-semibold">
              <CalendarClock size={18} /> Vencimientos próximos (14 días)
            </h2>
            <ul className="space-y-2 text-sm">
              {expiring.map((e) => (
                <li key={e.id} className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium text-ink">{e.name}</span>
                  <span className="text-ink-muted">
                    {formatDateShort(e.expires_at)}
                    {e.expired ? (
                      <StatusBadge tone="danger" className="ml-2">
                        Vencido
                      </StatusBadge>
                    ) : (
                      <span className="ml-2">
                        {e.days_left === 0 ? "Hoy" : `en ${e.days_left} días`}
                      </span>
                    )}
                    · <StockBadge qty={e.stock} unit="unidad" low={e.stock <= 0} />
                  </span>
                </li>
              ))}
              {expiringBatches.map((b) => (
                <li key={b.id} className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-ink">
                    {b.product_name} <span className="text-ink-muted">(lote)</span>
                  </span>
                  <span className="text-ink-muted">
                    {formatDateShort(b.expires_at)} · {formatQty(b.qty)} u.
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs opacity-80">
              Configurá la fecha en Productos → editar artículo → Vencimiento.
            </p>
          </Alert>
        )}

        {tab === "inventory" ? (
          <>
            <div className="mb-4 flex min-w-0 flex-wrap items-center gap-3">
              <div className="flex min-w-0 w-full max-w-none basis-full items-center gap-2 sm:max-w-md sm:flex-1 sm:basis-auto">
                <SearchInput
                  className="min-w-0 max-w-none flex-1"
                  placeholder="Nombre, código, SKU o PLU"
                  value={search}
                  onChange={setSearch}
                />
                <IconButton
                  label="Actualizar listado"
                  onClick={() => handleRefreshList()}
                  disabled={refreshing}
                  className="shrink-0"
                >
                  <RefreshCw size={16} className={refreshing ? "animate-spin" : undefined} />
                </IconButton>
              </div>
              {canViewStock ? (
                <FilterBar className="w-auto" collapseLabel="Filtros" defaultOpen>
                  <label className="flex cursor-pointer items-center gap-2 text-sm text-ink-muted">
                    <input
                      type="checkbox"
                      checked={onlyLow}
                      onChange={(e) => setOnlyLow(e.target.checked)}
                      className="rounded border-brand-300"
                    />
                    Solo stock bajo
                  </label>
                </FilterBar>
              ) : (
                <p className="text-sm text-ink-muted">
                  Podés ingresar mercadería; las cantidades del inventario están ocultas.
                </p>
              )}
            </div>

            <ProductFilters
              className="mb-4"
              categories={categories}
              brands={brands}
              suppliers={suppliers}
              value={catalogFilters}
              onChange={setCatalogFilters}
            />

            <DataTableShell>
              <table className="data-table data-table--compact">
                <thead>
                  <tr>
                    <th className="w-10">
                      <input
                        type="checkbox"
                        className="rounded border-brand-300"
                        checked={allVisibleSelected}
                        onChange={toggleSelectAll}
                        aria-label="Seleccionar todos"
                      />
                    </th>
                    <th>
                      <StockSortButton label="Producto" column="name" sortKey={sortKey} sortDir={sortDir} onSort={toggleSort} />
                    </th>
                    <th>
                      <StockSortButton label="Código" column="code" sortKey={sortKey} sortDir={sortDir} onSort={toggleSort} />
                    </th>
                    <th>
                      <StockSortButton label="Categoría" column="category" sortKey={sortKey} sortDir={sortDir} onSort={toggleSort} />
                    </th>
                    {canViewStock ? (
                      <th className="text-right">
                        <StockSortButton label="Stock" column="stock" sortKey={sortKey} sortDir={sortDir} onSort={toggleSort} className="products-list__sort--end" />
                      </th>
                    ) : null}
                    {canViewStock ? (
                      <th className="text-right">
                        <StockSortButton label="Mín." column="min" sortKey={sortKey} sortDir={sortDir} onSort={toggleSort} className="products-list__sort--end" />
                      </th>
                    ) : null}
                    {canViewStock && canViewCost ? (
                      <th className="text-right">
                        <StockSortButton label="Valor costo" column="cost" sortKey={sortKey} sortDir={sortDir} onSort={toggleSort} className="products-list__sort--end" />
                      </th>
                    ) : null}
                    {canManageStock ? <th className="col-actions" /> : null}
                  </tr>
                </thead>
                <tbody>
                  {sortedProducts.map((p) => {
                    const low = isLowStock(p.stock, p.min_stock, p.track_stock !== 0);
                    const hasVariants = Boolean(p.has_variants);
                    const variantsOpen = expandedVariantIds.has(p.id);
                    const variantsLoaded = variantsByProduct.has(p.id);
                    const variants = variantsByProduct.get(p.id) ?? [];
                    return (
                      <Fragment key={p.id}>
                      <tr className={selectedIds.has(p.id) ? "is-selected" : undefined}>
                        <td>
                          <input
                            type="checkbox"
                            className="rounded border-brand-300"
                            checked={selectedIds.has(p.id)}
                            onChange={() => toggleSelect(p.id)}
                            aria-label={`Seleccionar ${p.name}`}
                          />
                        </td>
                        <td className="min-w-0 font-medium text-ink">
                          <div className="stock-name-cell">
                            {hasVariants ? (
                              <button
                                type="button"
                                className="products-list__tree-toggle"
                                aria-expanded={variantsOpen}
                                title={variantsOpen ? "Ocultar modelos" : "Ver modelos"}
                                onClick={() => toggleVariants(p.id)}
                              >
                                <ChevronRight
                                  size={14}
                                  className={`transition-transform ${variantsOpen ? "rotate-90" : ""}`}
                                />
                              </button>
                            ) : null}
                            <span className="stock-name-cell__label line-clamp-1">
                              {canViewStock && low && (
                                <AlertTriangle
                                  size={14}
                                  className="mr-1 inline text-amber-600 dark:text-amber-400"
                                />
                              )}
                              {p.name}
                            </span>
                          </div>
                        </td>
                        <td className="cell-muted">{p.barcode || p.sku || "—"}</td>
                        <td className="cell-muted">{p.category_name ?? "—"}</td>
                        {canViewStock ? (
                          <td className="text-right tabular-nums">
                            {p.track_stock === 0 ? (
                              <span className="text-ink-muted" title="Sin control de stock">
                                —
                              </span>
                            ) : productSellsLoose(p) ? (
                              <span className="whitespace-normal text-right leading-snug">
                                {formatBagLooseStock(p.stock, p.open_bag_kg ?? 0, formatQty)}
                              </span>
                            ) : (
                              formatQty(p.stock)
                            )}
                          </td>
                        ) : null}
                        {canViewStock ? (
                          <td className="text-right tabular-nums cell-muted">
                            {p.track_stock === 0 ? "—" : formatQty(p.min_stock)}
                          </td>
                        ) : null}
                        {canViewStock && canViewCost ? (
                          <td className="text-right tabular-nums">
                            {p.track_stock === 0
                              ? "—"
                              : formatMoney(p.cost * p.stock, currency)}
                          </td>
                        ) : null}
                        {canManageStock ? (
                          <td>
                            <div className="flex justify-end">
                              {p.track_stock === 0 ? (
                                <span className="px-2 text-xs text-ink-muted">Al momento</span>
                              ) : hasVariants ? null : (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() =>
                                    setAdjustTarget({
                                      productId: p.id,
                                      variantId: null,
                                      name: p.name,
                                      stock: p.stock,
                                    })
                                  }
                                >
                                  Ajustar
                                </Button>
                              )}
                            </div>
                          </td>
                        ) : null}
                      </tr>
                      {variantsOpen && !variantsLoaded ? (
                        <tr className="stock-variant-row">
                          <td
                            colSpan={
                              4 +
                              (canViewStock ? 2 : 0) +
                              (canViewStock && canViewCost ? 1 : 0) +
                              (canManageStock ? 1 : 0)
                            }
                            className="text-sm text-ink-muted"
                          >
                            Cargando modelos…
                          </td>
                        </tr>
                      ) : null}
                      {variantsOpen && variantsLoaded && variants.length === 0 ? (
                        <tr className="stock-variant-row">
                          <td
                            colSpan={
                              4 +
                              (canViewStock ? 2 : 0) +
                              (canViewStock && canViewCost ? 1 : 0) +
                              (canManageStock ? 1 : 0)
                            }
                            className="text-sm text-ink-muted"
                          >
                            Este producto no tiene modelos cargados.
                          </td>
                        </tr>
                      ) : null}
                      {variantsOpen
                        ? variants.map((v) => {
                            const label = formatVariantLabel(v.attributes);
                            const vLow = isLowStock(v.stock, v.min_stock, p.track_stock !== 0);
                            const vCost = p.cost;
                            return (
                              <tr key={v.id} className="stock-variant-row">
                                <td />
                                <td className="min-w-0 text-ink">
                                  <div className="stock-name-cell">
                                    <span className="products-list__variant-guide" aria-hidden />
                                    <span className="stock-name-cell__label line-clamp-1" title={label}>
                                      {canViewStock && vLow && (
                                        <AlertTriangle
                                          size={14}
                                          className="mr-1 inline text-amber-600 dark:text-amber-400"
                                        />
                                      )}
                                      {label}
                                    </span>
                                  </div>
                                </td>
                                <td className="cell-muted">{v.barcode || v.sku || "—"}</td>
                                <td className="cell-muted">—</td>
                                {canViewStock ? (
                                  <td className="text-right tabular-nums">
                                    {p.track_stock === 0 ? "—" : formatQty(v.stock)}
                                  </td>
                                ) : null}
                                {canViewStock ? (
                                  <td className="text-right tabular-nums cell-muted">
                                    {p.track_stock === 0 ? "—" : formatQty(v.min_stock)}
                                  </td>
                                ) : null}
                                {canViewStock && canViewCost ? (
                                  <td className="text-right tabular-nums">
                                    {p.track_stock === 0
                                      ? "—"
                                      : formatMoney(vCost * v.stock, currency)}
                                  </td>
                                ) : null}
                                {canManageStock ? (
                                  <td>
                                    <div className="flex justify-end">
                                      {p.track_stock === 0 ? null : (
                                        <Button
                                          size="sm"
                                          variant="ghost"
                                          onClick={() =>
                                            setAdjustTarget({
                                              productId: p.id,
                                              variantId: v.id,
                                              name: `${p.name} (${label})`,
                                              stock: v.stock,
                                            })
                                          }
                                        >
                                          Ajustar
                                        </Button>
                                      )}
                                    </div>
                                  </td>
                                ) : null}
                              </tr>
                            );
                          })
                        : null}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
              {products.length === 0 && (
                <EmptyState
                  icon={Boxes}
                  title={onlyLow ? "Ningún producto con stock bajo" : "Sin productos en stock"}
                  description={
                    onlyLow
                      ? "No hay productos por debajo del mínimo con los filtros actuales."
                      : "Cuando cargues productos con control de inventario, los verás acá."
                  }
                />
              )}
            </DataTableShell>
          </>
        ) : canViewStock ? (
          <DataTableShell>
            <table className="data-table data-table--compact">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Producto</th>
                  <th>Tipo</th>
                  <th className="text-right">Cant.</th>
                </tr>
              </thead>
              <tbody>
                {movements.map((m) => (
                  <tr key={m.id}>
                    <td className="cell-muted">{m.created_at}</td>
                    <td>{m.product_name}</td>
                    <td>
                      {m.movement_type === "purchase"
                        ? "Compra"
                        : m.movement_type === "adjustment"
                          ? "Ajuste"
                          : m.movement_type === "production"
                            ? "Producción"
                            : m.movement_type === "production_use"
                              ? "Uso producción"
                              : m.movement_type === "sale"
                                ? "Venta"
                                : m.movement_type === "void"
                                  ? "Anulación"
                                  : m.movement_type}
                    </td>
                    <td className="text-right tabular-nums">{formatQty(m.qty)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {movements.length === 0 && (
              <EmptyState
                icon={History}
                title="Sin movimientos"
                description="Los ingresos, ajustes y salidas de stock aparecerán en este historial."
              />
            )}
          </DataTableShell>
        ) : null}
      </PageContent>

      <Modal
        open={adjustTarget !== null}
        title={adjustTarget ? `Ajustar: ${adjustTarget.name}` : ""}
        onClose={() => setAdjustTarget(null)}
      >
        <p className="mb-3 text-sm text-ink-muted">
          Stock actual: <strong>{formatQty(adjustTarget?.stock ?? 0)}</strong>. Usá número positivo
          para sumar o negativo para restar.
        </p>
        <Input
          label="Cantidad (+/-)"
          type="number"
          value={delta}
          onChange={(e) => setDelta(e.target.value)}
        />
        <FormActions>
          <Button variant="secondary" onClick={() => setAdjustTarget(null)}>
            Cancelar
          </Button>
          <Button onClick={submitAdjust}>Guardar</Button>
        </FormActions>
      </Modal>

      <PurchaseEntryModal
        open={purchaseEntryOpen}
        onClose={() => {
          setPurchaseEntryOpen(false);
          setPurchaseEntryAutoIa(false);
        }}
        onDone={reload}
        userId={user?.id ?? null}
        currency={currency}
        autoStartIa={purchaseEntryAutoIa}
      />

      <InventoryExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        businessName={businessName}
        currency={currency}
        products={sortedProducts}
        selectedIds={[...selectedIds]}
        filter={productFilter}
        canViewStock={canViewStock}
        canViewCost={canViewCost && canViewStock}
      />
    </div>
  );
}
