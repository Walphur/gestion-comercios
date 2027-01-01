import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Plus,
  Pencil,
  Trash2,
  Star,
  Package,
  PackagePlus,
  Tag,
  ChevronUp,
  ChevronDown,
  ChevronRight,
  RefreshCw,
  CookingPot,
  Copy,
  Eraser,
  Sparkles,
} from "lucide-react";
import StockBadge from "../components/StockBadge";
import ProductThumb from "../components/ProductThumb";
import PromoBefore from "../components/PromoBefore";
import { isLowStock } from "../lib/stock";
import PurchaseEntryModal from "../components/PurchaseEntryModal";
import ProductImport from "../components/ProductImport";
import CatalogManager from "../components/CatalogManager";
import ProductAddMenu, { type ProductAddChoice } from "../components/ProductAddMenu";
import ServiceItemKindMenu, { type ServiceItemKind } from "../components/ServiceItemKindMenu";
import ProductMoreActions from "../components/ProductMoreActions";
import ProduceProductModal from "../components/ProduceProductModal";
import InventoryExportModal from "../components/InventoryExportModal";
import ProductFilters, {
  toProductFilter,
  type CatalogFilterValues,
} from "../components/ProductFilters";
import ProductsListColResize from "../components/ProductsListColResize";
import { useProductsListColumns } from "../hooks/useProductsListColumns";
import type { ProductsListColId } from "../lib/productsListColumns";
import { useAuth } from "../context/AuthContext";
import {
  PageHeader,
  Button,
  PageContent,
  IconButton,
  DataTableShell,
  EmptyState,
  TablePagination,
  SearchInput,
  FilterBar,
} from "../components/ui";
import { useAppConfig } from "../context/AppConfig";
import { printProductLabels } from "../lib/prints/productLabels";
import {
  listProducts,
  listProductIds,
  deleteProduct,
  duplicateProduct,
  getProduct,
  bulkAdjustPrices,
  countActiveProducts,
  countProducts,
  deleteAllActiveProducts,
  PRODUCT_PAGE_SIZE,
} from "../db/products";
import { listCategories } from "../db/categories";
import { listBrands } from "../db/brands";
import { listSuppliers } from "../db/suppliers";
import {
  countDemoProductsActive,
  demoCatalogFor,
  removeDemoCatalog,
  seedDemoCatalog,
} from "../db/demo";
import {
  countCatalogProducts,
  countRecoverableProducts,
  reactivateImportProducts,
  purgeInactiveImportProducts,
  exportProductsCsv,
  pickExportProductsPath,
  removeSupermarketCatalog,
} from "../lib/tauri";
import { withRustDb } from "../lib/rustDb";
import type { Brand, Category, Product, ProductVariant, Supplier } from "../types";
import { formatMoney, formatUnitShort } from "../lib/format";
import { confirmAction, confirmDelete } from "../lib/confirm";
import ProductForm from "./ProductForm";
import GastroProductForm from "./GastroProductForm";
import ProductBulkBar from "../components/ProductBulkBar";
import PercentPromptModal from "../components/PercentPromptModal";
import { showUserError, showUserSuccess } from "../lib/notice";
import { getPosFavoriteIds, togglePosFavorite as togglePosFavoriteDb } from "../db/posQuickPick";
import {
  listKitComponentsForProducts,
  type KitComponentDraft,
} from "../db/kits";
import { deleteProductVariant, listVariants } from "../db/variants";
import { usePlanEntitlements } from "../hooks/usePlanEntitlements";
import { entitlementBlockedMessage } from "../config/planEntitlements";
import { rubroHasWebStore } from "../config/rubros";

const EMPTY_FILTERS: CatalogFilterValues = {
  categoryId: "",
  brandId: "",
  supplierId: "",
};

/** Tope suave; el ellipsis real lo hace CSS según el ancho de columna. */
const PRODUCT_NAME_LIST_MAX = 72;

type ProductSortKey =
  | "name"
  | "code"
  | "category"
  | "brand"
  | "unit"
  | "cost"
  | "price"
  | "stock";
type ProductSortDir = "asc" | "desc";

function shortProductName(name: string, max = PRODUCT_NAME_LIST_MAX): string {
  const t = name.trim().replace(/\s+/g, " ");
  if (t.length <= max) return t;
  return `${t.slice(0, Math.max(1, max - 1)).trimEnd()}…`;
}

function formatVariantLabel(attrs: Record<string, string>): string {
  const vals = Object.values(attrs)
    .map((v) => v.trim())
    .filter(Boolean);
  return vals.length ? vals.join(" · ") : "Variante";
}

function ProductSortButton({
  label,
  column,
  sortKey,
  sortDir,
  onSort,
  className = "",
  title,
}: {
  label: string;
  column: ProductSortKey;
  sortKey: ProductSortKey;
  sortDir: ProductSortDir;
  onSort: (key: ProductSortKey) => void;
  className?: string;
  title?: string;
}) {
  const active = sortKey === column;
  return (
    <button
      type="button"
      className={`products-list__sort ${className}`.trim()}
      title={title ?? `Ordenar por ${label}`}
      onClick={() => onSort(column)}
    >
      <span className="products-list__sort-label">{label}</span>
      <span className={`products-list__sort-ico${active ? " is-active" : ""}`} aria-hidden>
        {active && sortDir === "desc" ? <ChevronDown size={11} strokeWidth={2.5} /> : <ChevronUp size={11} strokeWidth={2.5} />}
      </span>
    </button>
  );
}

function ProductsColHead({
  colId,
  className = "",
  onLive,
  onCommit,
  children,
}: {
  colId: ProductsListColId;
  className?: string;
  onLive: (id: ProductsListColId, px: number) => void;
  onCommit: () => void;
  children: ReactNode;
}) {
  return (
    <div className={`products-list__col-head ${className}`.trim()}>
      {children}
      <ProductsListColResize colId={colId} onLive={onLive} onCommit={onCommit} />
    </div>
  );
}

export default function Products() {
  const { businessName, currency, rubroDef } = useAppConfig();
  const { can, user, canViewStock } = useAuth();
  const canManage = can("manage_products");
  const canCreate = can("create_products");
  const canReceive = can("receive_stock");
  const canViewCost = can("view_profits") || can("manage_products");
  const {
    facturaIa,
    catalogSuper,
    suppliers: suppliersPlan,
    bulkPriceUpdate,
    labels: labelsPlan,
    webStore: webStorePlan,
  } = usePlanEntitlements();
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [search, setSearch] = useState("");
  const [catalogFilters, setCatalogFilters] = useState<CatalogFilterValues>(EMPTY_FILTERS);
  const [formOpen, setFormOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [demoCount, setDemoCount] = useState(0);
  const [removingDemo, setRemovingDemo] = useState(false);
  const [importTab, setImportTab] = useState<"list" | "supermarket">("list");
  const [catalogCounts, setCatalogCounts] = useState({ supermarket: 0, legacy: 0 });
  const [recoverableCount, setRecoverableCount] = useState(0);
  const [recovering, setRecovering] = useState(false);
  const [purgingRecoverable, setPurgingRecoverable] = useState(false);
  const [activeCount, setActiveCount] = useState(0);
  const [filteredCount, setFilteredCount] = useState(0);
  const [page, setPage] = useState(1);
  const [clearingAll, setClearingAll] = useState(false);
  const removableCatalog = catalogCounts.supermarket;
  const [removingSupermarket, setRemovingSupermarket] = useState(false);
  const [purchaseEntryOpen, setPurchaseEntryOpen] = useState(false);
  const [purchaseEntryAutoIa, setPurchaseEntryAutoIa] = useState(false);
  const [focusedProduct, setFocusedProduct] = useState<Product | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [selectingAll, setSelectingAll] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [bulkPriceOpen, setBulkPriceOpen] = useState(false);
  const [posFavoriteIds, setPosFavoriteIds] = useState<Set<number>>(new Set());
  const [kitComponentsByProduct, setKitComponentsByProduct] = useState<
    Map<number, KitComponentDraft[]>
  >(() => new Map());
  const [expandedKitIds, setExpandedKitIds] = useState<Set<number>>(() => new Set());
  const [expandedVariantIds, setExpandedVariantIds] = useState<Set<number>>(() => new Set());
  const [variantsByProduct, setVariantsByProduct] = useState<Map<number, ProductVariant[]>>(
    () => new Map(),
  );
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [kindMenuOpen, setKindMenuOpen] = useState(false);
  const [createKind, setCreateKind] = useState<ServiceItemKind | null>(null);
  const [sortKey, setSortKey] = useState<ProductSortKey>("name");
  const [sortDir, setSortDir] = useState<ProductSortDir>("asc");
  const [refreshing, setRefreshing] = useState(false);
  const [produceTarget, setProduceTarget] = useState<Product | null>(null);
  const isGastro = rubroDef.id === "gastronomia";
  const webStoreOn = webStorePlan && rubroHasWebStore(rubroDef.id);
  const splitCatalog =
    rubroDef.id === "estetica" || rubroDef.id === "clinica" || rubroDef.id === "taller";
  const clinicCatalog = rubroDef.id === "clinica";
  const catalogTab =
    clinicCatalog || (splitCatalog && searchParams.get("vista") === "servicios") ? "services" : "products";

  useEffect(() => {
    if (!clinicCatalog || searchParams.get("vista") === "servicios") return;
    const next = new URLSearchParams(searchParams);
    next.set("vista", "servicios");
    setSearchParams(next, { replace: true });
  }, [clinicCatalog, searchParams, setSearchParams]);

  function setCatalogTab(tab: "products" | "services") {
    const next = new URLSearchParams(searchParams);
    if (tab === "services") next.set("vista", "servicios");
    else next.delete("vista");
    setSearchParams(next, { replace: true });
    setPage(1);
  }

  const toggleSort = useCallback(
    (key: ProductSortKey) => {
      if (sortKey === key) {
        setSortDir((d) => (d === "asc" ? "desc" : "asc"));
      } else {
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
        case "brand":
          return cmpText(a.brand_name || "", b.brand_name || "");
        case "unit":
          return cmpText(a.unit || "", b.unit || "");
        case "cost":
          return cmpNum(a.cost ?? 0, b.cost ?? 0);
        case "price":
          return cmpNum(a.price ?? 0, b.price ?? 0);
        case "stock":
          return cmpNum(a.stock ?? 0, b.stock ?? 0);
        default:
          return 0;
      }
    });
    return list;
  }, [products, sortKey, sortDir]);

  const reloadMeta = useCallback(async () => {
    const [c, b, s] = await Promise.all([
      listCategories(),
      listBrands(),
      listSuppliers(),
    ]);
    setCategories(c);
    setBrands(b);
    setSuppliers(s);
  }, []);

  const reload = useCallback(async () => {
    const baseFilter = toProductFilter(search, catalogFilters);
    const catalogKind = !splitCatalog
      ? undefined
      : catalogTab === "services"
        ? ("service" as const)
        : ("goods" as const);
    const filter = {
      ...baseFilter,
      page,
      pageSize: PRODUCT_PAGE_SIZE,
      catalogKind,
    };
    const [p, totalActive, totalFiltered] = await Promise.all([
      listProducts(filter),
      countActiveProducts(),
      countProducts({ ...baseFilter, catalogKind }),
    ]);
    setProducts(p);
    setActiveCount(totalActive);
    setFilteredCount(totalFiltered);
    await reloadMeta();
    const favIds = await getPosFavoriteIds();
    setPosFavoriteIds(new Set(favIds));
    const kitIds = p.filter((x) => x.is_kit).map((x) => x.id);
    try {
      const kits = await listKitComponentsForProducts(kitIds);
      setKitComponentsByProduct(kits);
    } catch {
      setKitComponentsByProduct(new Map());
    }
  }, [search, catalogFilters, page, reloadMeta, splitCatalog, catalogTab]);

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

  useEffect(() => {
    setPage(1);
  }, [search, catalogFilters]);

  useEffect(() => {
    const maxPage = Math.max(1, Math.ceil(filteredCount / PRODUCT_PAGE_SIZE));
    if (page > maxPage) setPage(maxPage);
  }, [filteredCount, page]);

  useEffect(() => {
    const t = setTimeout(() => {
      void reload().catch((e) => showUserError(e));
    }, 200);
    return () => clearTimeout(t);
  }, [reload]);

  async function handleRefreshList() {
    setRefreshing(true);
    try {
      await reload();
    } catch (e) {
      showUserError(e);
    } finally {
      setRefreshing(false);
    }
  }

  useEffect(() => {
    if (!canManage) return;
    const abrir = searchParams.get("abrir");
    const nuevo = searchParams.get("nuevo");
    if (nuevo === "1") {
      setAddMenuOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete("nuevo");
      setSearchParams(next, { replace: true });
      return;
    }
    if (abrir !== "importar" && abrir !== "supermercado") return;
    setImportTab(abrir === "supermercado" || searchParams.get("tipo") === "super" ? "supermarket" : "list");
    setImportOpen(true);
    const next = new URLSearchParams(searchParams);
    next.delete("abrir");
    next.delete("tipo");
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams, can]);

  useEffect(() => {
    setSelectedIds(new Set());
  }, [search, catalogFilters, catalogTab]);

  const refreshCatalogCounts = useCallback(() => {
    countCatalogProducts()
      .then(setCatalogCounts)
      .catch(() => setCatalogCounts({ supermarket: 0, legacy: 0 }));
    countRecoverableProducts()
      .then((c) => setRecoverableCount(c.inactive_imports))
      .catch(() => setRecoverableCount(0));
  }, []);

  useEffect(() => {
    countDemoProductsActive().then(setDemoCount).catch(console.error);
    refreshCatalogCounts();
  }, [products, refreshCatalogCounts]);

  function handleAddChoice(choice: ProductAddChoice) {
    switch (choice) {
      case "manual":
        if (catalogTab === "services") openNew("service");
        else if (rubroDef.id === "estetica" || rubroDef.id === "taller") setKindMenuOpen(true);
        else if (rubroDef.id === "clinica") openNew("product");
        else openNew(null);
        break;
      case "excel":
        setImportTab("list");
        setImportOpen(true);
        break;
      case "premium":
        if (!catalogSuper) {
          showUserError(entitlementBlockedMessage("catalogSuper"), "Plan mensual");
          return;
        }
        setImportTab("supermarket");
        setImportOpen(true);
        break;
      case "invoice":
        if (!facturaIa) {
          showUserError(entitlementBlockedMessage("facturaIa"), "Plan mensual");
          return;
        }
        setPurchaseEntryAutoIa(true);
        setPurchaseEntryOpen(true);
        break;
    }
  }

  async function handleLoadDemo() {
    try {
      const r = await seedDemoCatalog(rubroDef.id);
      const noun = demoCatalogFor(rubroDef.id).noun;
      if (r.added === 0 && r.cut > 0) {
        showUserError("Ya hay ejemplos cargados. Quitalos para cargar los de este rubro.", "Ejemplos");
      } else if (r.added === 0) {
        showUserSuccess("Los ejemplos ya estaban cargados.");
      } else {
        showUserSuccess(
          `Se cargaron ${r.added} ${noun} de ejemplo. No ocupan lugar en el plan gratis mientras sigan siendo ejemplos.`,
        );
      }
    } catch (e) {
      showUserError(e);
    }
    reload();
  }

  function openNew(kind: ServiceItemKind | null) {
    if (!canCreate) return;
    setCreateKind(kind);
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(p: Product) {
    // manage_products o create_products (Cajero Plus): editar ficha. Sin eso, no abrir.
    if (!canManage && !canCreate) return;
    setCreateKind(null);
    setEditing(p);
    setFormOpen(true);
  }

  function toggleProductVariants(productId: number) {
    setExpandedVariantIds((prev) => {
      const next = new Set(prev);
      if (next.has(productId)) next.delete(productId);
      else next.add(productId);
      return next;
    });
  }

  const handleDeleteVariant = useCallback(
    async (product: Product, variant: ProductVariant) => {
      if (!canManage) return;
      const label = formatVariantLabel(variant.attributes);
      if (!(await confirmDelete(`${product.name} · ${label}`))) return;
      try {
        await deleteProductVariant(product.id, variant.id);
        showUserSuccess("Variante eliminada.");
        reload();
      } catch (e) {
        showUserError(e);
      }
    },
    [reload, can],
  );

  const handleDelete = useCallback(
    async (p: Product) => {
      if (!canManage) return;
      if (!(await confirmDelete(p.name))) return;
      try {
        await deleteProduct(p.id);
        setFocusedProduct((prev) => (prev?.id === p.id ? null : prev));
        reload();
      } catch (e) {
        showUserError(e);
      }
    },
    [reload, can],
  );

  const handleDuplicate = useCallback(
    async (p: Product) => {
      if (!canManage) return;
      try {
        const newId = await duplicateProduct(p.id);
        const created = await getProduct(newId);
        showUserSuccess(`Copia creada: ${created?.name ?? "producto"}`);
        reload();
        if (created) {
          setCreateKind(null);
          setEditing(created);
          setFormOpen(true);
        }
      } catch (e) {
        showUserError(e);
      }
    },
    [reload, can],
  );

  useEffect(() => {
    async function onKey(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement)?.tagName;
      const typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
      if (e.key === "Escape") {
        if (formOpen || importOpen || catalogOpen || purchaseEntryOpen) {
          if (typing) return;
          e.preventDefault();
          const ok = await confirmAction({
            title: "Cerrar ventana",
            message: "¿Cerrar esta ventana?",
            detail: "Si estabas editando, los cambios no guardados se pierden.",
            variant: "default",
            confirmLabel: "Cerrar",
          });
          if (!ok) return;
          setFormOpen(false);
          setImportOpen(false);
          setCatalogOpen(false);
          setPurchaseEntryOpen(false);
        } else if (search.trim()) {
          e.preventDefault();
          if (
            await confirmAction({
              message: "¿Limpiar la búsqueda?",
              variant: "default",
              confirmLabel: "Limpiar",
            })
          ) {
            setSearch("");
          }
        }
      }
      if ((e.key === "Delete" || e.key === "Supr") && focusedProduct && !typing && !formOpen) {
        e.preventDefault();
        void handleDelete(focusedProduct);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [formOpen, importOpen, catalogOpen, purchaseEntryOpen, search, focusedProduct, handleDelete]);

  async function applyBulkPricePct(pct: number) {
    try {
      const n = await bulkAdjustPrices(pct, {
        categoryId: catalogFilters.categoryId === "" ? null : catalogFilters.categoryId,
        brandId: catalogFilters.brandId === "" ? null : catalogFilters.brandId,
        supplierId: catalogFilters.supplierId === "" ? null : catalogFilters.supplierId,
      });
      showUserSuccess(`Precios actualizados en ${n} producto(s).`);
      reload();
    } catch (e) {
      showUserError(e);
    }
  }

  async function handleExportCsv() {
    try {
      await withRustDb(async () => {
        const path = await pickExportProductsPath();
        if (!path) return;
        const n = await exportProductsCsv(path);
        showUserSuccess(`Se exportaron ${n} productos correctamente.`);
      });
    } catch (e) {
      showUserError(e);
    }
  }

  async function handleRemoveSupermarket() {
    const ok = await confirmAction({
      title: "Quitar catálogo masivo",
      message: `¿Quitar ${removableCatalog > 0 ? removableCatalog.toLocaleString("es-AR") : "los"} productos importados del listado grande?`,
      detail:
        "Solo quita el catálogo masivo de supermercado (~190.000). No toca tus Excel ni productos cargados a mano.",
      variant: "danger",
      confirmLabel: "Sí, quitar catálogo",
    });
    if (!ok) return;
    setRemovingSupermarket(true);
    try {
      const n = await withRustDb(() => removeSupermarketCatalog(false));
      showUserSuccess(
        n > 0
          ? `Se quitaron ${n.toLocaleString("es-AR")} productos del catálogo.`
          : "No había productos del catálogo para quitar.",
      );
      await reload();
      refreshCatalogCounts();
    } catch (e) {
      showUserError(e);
    } finally {
      setRemovingSupermarket(false);
    }
  }

  async function handleRecoverImports() {
    if (
      !(await confirmAction({
        title: "Recuperar productos",
        message: `¿Reactivar ${recoverableCount.toLocaleString("es-AR")} producto(s) que se ocultaron por error?`,
        detail:
          "Pasa si se usó «Quitar catálogo» con un Excel importado. No recupera el catálogo masivo de supermercado que quitaste a propósito.",
        confirmLabel: "Sí, recuperar",
      }))
    ) {
      return;
    }
    setRecovering(true);
    try {
      const n = await withRustDb(() => reactivateImportProducts());
      showUserSuccess(
        n > 0
          ? `Se recuperaron ${n.toLocaleString("es-AR")} productos.`
          : "No había productos para recuperar.",
      );
      await reload();
      refreshCatalogCounts();
    } catch (e) {
      showUserError(e);
    } finally {
      setRecovering(false);
    }
  }

  async function handlePurgeRecoverable() {
    if (
      !(await confirmAction({
        title: "Eliminar recuperados",
        message: `Se van a borrar definitivamente ${recoverableCount.toLocaleString("es-AR")} producto(s) ocultos (ya no se podrán recuperar).`,
        detail:
          "Libera espacio en la base. No toca productos activos. Si alguno tuvo ventas, se deja.",
        variant: "danger",
        confirmLabel: "Sí, borrar definitivamente",
      }))
    ) {
      return;
    }
    setPurgingRecoverable(true);
    try {
      const n = await withRustDb(() => purgeInactiveImportProducts());
      showUserSuccess(
        n > 0
          ? `Se borraron ${n.toLocaleString("es-AR")} productos recuperables.`
          : "No había productos para borrar (o están vinculados a ventas).",
      );
      await reload();
      refreshCatalogCounts();
    } catch (e) {
      showUserError(e);
    } finally {
      setPurgingRecoverable(false);
    }
  }

  async function handleRemoveDemo() {
    if (
      !(await confirmAction({
        title: "Quitar ejemplos",
        message:
          "¿Quitar todos los ejemplos del catálogo? Lo que cargaste vos y las ventas hechas no se tocan.",
        variant: "danger",
        confirmLabel: "Sí, quitar",
      }))
    ) {
      return;
    }
    setRemovingDemo(true);
    try {
      const n = await removeDemoCatalog();
      showUserSuccess(
        n > 0 ? `Se quitaron ${n} ejemplos.` : "No había ejemplos cargados.",
      );
      await reload();
      refreshCatalogCounts();
    } catch (e) {
      showUserError(e);
    } finally {
      setRemovingDemo(false);
    }
  }

  async function handleClearAllProducts() {
    if (
      !(await confirmAction({
        title: "Eliminar todos los productos",
        message: `Se van a ocultar ${activeCount} producto(s) del catálogo. Después podés volver a importar lista.xlsx limpio. ¿Continuar?`,
        variant: "danger",
        confirmLabel: "Sí, eliminar todos",
      }))
    ) {
      return;
    }
    setClearingAll(true);
    try {
      const n = await deleteAllActiveProducts();
      showUserSuccess(n > 0 ? `Se eliminaron ${n} productos.` : "No había productos activos.");
      clearSelection();
      await reload();
      refreshCatalogCounts();
    } catch (e) {
      showUserError(e);
    } finally {
      setClearingAll(false);
    }
  }

  const fields = rubroDef.fields;
  const colCtx = useMemo(
    () => ({
      hasBarcode: fields.barcode,
      hasUnit: fields.unitMeasure,
      hasStock: clinicCatalog ? false : canViewStock,
      hasBrand: !clinicCatalog,
      hasCost: !clinicCatalog && canViewCost,
    }),
    [fields.barcode, fields.unitMeasure, canViewStock, clinicCatalog, canViewCost],
  );
  const {
    gridTemplate,
    setColWidthLive,
    commitWidths,
    colOn,
  } = useProductsListColumns(colCtx);
  const filterWithoutPage = useMemo(() => {
    const baseFilter = toProductFilter(search, catalogFilters);
    const catalogKind = !splitCatalog
      ? undefined
      : catalogTab === "services"
        ? ("service" as const)
        : ("goods" as const);
    return { ...baseFilter, catalogKind };
  }, [search, catalogFilters, splitCatalog, catalogTab]);

  const allFilteredSelected = filteredCount > 0 && selectedIds.size === filteredCount;
  const someSelected = selectedIds.size > 0;

  function toggleSelect(id: number) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function toggleSelectAll() {
    if (allFilteredSelected) {
      setSelectedIds(new Set());
      return;
    }
    setSelectingAll(true);
    try {
      const ids = await listProductIds(filterWithoutPage);
      setSelectedIds(new Set(ids));
    } catch (e) {
      showUserError(e);
    } finally {
      setSelectingAll(false);
    }
  }

  function clearSelection() {
    setSelectedIds(new Set());
  }

  function afterBulk() {
    clearSelection();
    reload();
  }

  async function handleTogglePosFavorite(productId: number) {
    const nowFav = await togglePosFavoriteDb(productId);
    setPosFavoriteIds((prev) => {
      const next = new Set(prev);
      if (nowFav) next.add(productId);
      else next.delete(productId);
      return next;
    });
  }

  return (
    <div>
      <PageHeader
        title={catalogTab === "services" ? "Servicios" : "Productos"}
        subtitle={
          filteredCount > PRODUCT_PAGE_SIZE
            ? `${filteredCount.toLocaleString("es-AR")} con filtros · página ${page}`
            : `${filteredCount.toLocaleString("es-AR")} ${
                catalogTab === "services" ? "servicio" : splitCatalog ? "producto" : "artículo"
              }${filteredCount === 1 ? "" : "s"}`
        }
        actions={
          <>
            {!clinicCatalog && (
            <ProductMoreActions
              canManage={canManage}
              showPurchaseEntry={canReceive && suppliersPlan}
              showBulkPrice={bulkPriceUpdate}
              demoCount={demoCount}
              recoverableCount={recoverableCount}
              activeCount={activeCount}
              removingDemo={removingDemo}
              recovering={recovering}
              purgingRecoverable={purgingRecoverable}
              clearingAll={clearingAll}
              onCatalog={() => setCatalogOpen(true)}
              onExport={() => setExportOpen(true)}
              onBulkPrice={() => setBulkPriceOpen(true)}
              onRecover={() => void handleRecoverImports()}
              onPurgeRecoverable={() => void handlePurgeRecoverable()}
              onRemoveDemo={() => void handleRemoveDemo()}
              onLoadDemo={() => void handleLoadDemo()}
              onPurchaseEntry={() => setPurchaseEntryOpen(true)}
              onClearAll={() => void handleClearAllProducts()}
            />
            )}
            {clinicCatalog && demoCount > 0 && canManage && (
              <Button
                variant="secondary"
                disabled={removingDemo}
                onClick={() => handleRemoveDemo()}
              >
                <Eraser size={16} />
                {removingDemo ? "Quitando ejemplos…" : `Quitar ejemplos (${demoCount})`}
              </Button>
            )}
            {canReceive && !canManage ? (
              <Button variant="secondary" onClick={() => setPurchaseEntryOpen(true)}>
                <PackagePlus size={16} /> Ingreso de compra
              </Button>
            ) : null}
            {canCreate && (
              <Button
                onClick={() => {
                  if (catalogTab === "services") openNew("service");
                  else setAddMenuOpen(true);
                }}
              >
                <Plus size={16} /> {catalogTab === "services" ? "Agregar servicio" : "Agregar producto"}
              </Button>
            )}
          </>
        }
      />

      <PageContent>
        {splitCatalog && !clinicCatalog && (
          <div className="app-tabs mb-4" role="tablist" aria-label="Tipo de catálogo">
            <button
              type="button"
              role="tab"
              aria-selected={catalogTab === "products"}
              onClick={() => setCatalogTab("products")}
              className={`app-tabs__tab ${catalogTab === "products" ? "is-active" : ""}`}
            >
              Productos
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={catalogTab === "services"}
              onClick={() => setCatalogTab("services")}
              className={`app-tabs__tab ${catalogTab === "services" ? "is-active" : ""}`}
            >
              Servicios
            </button>
          </div>
        )}
        <div className="mb-4 flex min-w-0 flex-wrap items-center gap-2">
          <SearchInput
            className="w-full min-w-0 max-w-none basis-full sm:max-w-md sm:flex-1 sm:basis-auto"
            placeholder={
              catalogTab === "services" ? "Buscar servicio…" : "Nombre, código, SKU o PLU"
            }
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

        <FilterBar className="mb-3" collapseLabel="Filtros del catálogo">
          <ProductFilters
            categories={categories}
            brands={brands}
            suppliers={suppliers}
            value={catalogFilters}
            onChange={setCatalogFilters}
            showGoods={!clinicCatalog}
          />
          {(catalogFilters.categoryId !== "" ||
            catalogFilters.brandId !== "" ||
            catalogFilters.supplierId !== "") && (
            <button
              type="button"
              onClick={() => setCatalogFilters(EMPTY_FILTERS)}
              className="text-sm font-semibold text-brand-700 hover:underline"
            >
              Limpiar filtros
            </button>
          )}
        </FilterBar>

        {canManage ? (
          <ProductBulkBar
            selectedIds={[...selectedIds]}
            categories={categories}
            brands={brands}
            suppliers={suppliers}
            units={rubroDef.units}
            showUnit={fields.unitMeasure}
            priceTools={bulkPriceUpdate}
            labels={labelsPlan}
            webStore={webStoreOn}
            filterScope={
              allFilteredSelected && filteredCount > products.length
                ? {
                    count: filteredCount,
                    filter: filterWithoutPage,
                  }
                : null
            }
            onClear={clearSelection}
            onDone={afterBulk}
          />
        ) : null}

        <DataTableShell
          className="data-table-wrap--products"
          footer={
            <TablePagination
              page={page}
              totalPages={Math.max(1, Math.ceil(filteredCount / PRODUCT_PAGE_SIZE))}
              total={filteredCount}
              pageSize={PRODUCT_PAGE_SIZE}
              onPage={setPage}
            />
          }
        >
          <div
            className={`products-list products-list--resizable${
              rubroDef.id === "gastronomia" ? " products-list--gastro" : ""
            }`}
            style={{ ["--pl-cols" as string]: gridTemplate }}
          >
            <div className="products-list__head" role="row">
              <div className="products-list__check">
                {canManage ? (
                  <input
                    type="checkbox"
                    checked={allFilteredSelected}
                    disabled={selectingAll || filteredCount === 0}
                    ref={(el) => {
                      if (el) el.indeterminate = someSelected && !allFilteredSelected;
                    }}
                    onChange={() => void toggleSelectAll()}
                    title={
                      filteredCount > 0
                        ? `Seleccionar todos (${filteredCount})`
                        : "Seleccionar todos"
                    }
                    aria-label={
                      filteredCount > 0
                        ? `Seleccionar todos (${filteredCount})`
                        : "Seleccionar todos"
                    }
                    className="h-4 w-4 rounded border-[var(--color-panel-border)]"
                  />
                ) : null}
              </div>
              <div className="products-list__thumb" aria-hidden />
              <ProductsColHead
                colId="product"
                className="products-list__product"
                onLive={setColWidthLive}
                onCommit={commitWidths}
              >
                <ProductSortButton
                  label={catalogTab === "services" ? "Servicio" : "Producto"}
                  column="name"
                  sortKey={sortKey}
                  sortDir={sortDir}
                  onSort={toggleSort}
                />
              </ProductsColHead>
              {colOn("code") ? (
                <ProductsColHead
                  colId="code"
                  className="products-list__code"
                  onLive={setColWidthLive}
                  onCommit={commitWidths}
                >
                  <ProductSortButton
                    label="Código"
                    column="code"
                    sortKey={sortKey}
                    sortDir={sortDir}
                    onSort={toggleSort}
                  />
                </ProductsColHead>
              ) : null}
              {colOn("category") ? (
                <ProductsColHead
                  colId="category"
                  className="products-list__cat"
                  onLive={setColWidthLive}
                  onCommit={commitWidths}
                >
                  <ProductSortButton
                    label="Categoría"
                    column="category"
                    sortKey={sortKey}
                    sortDir={sortDir}
                    onSort={toggleSort}
                  />
                </ProductsColHead>
              ) : null}
              {colOn("brand") ? (
                <ProductsColHead
                  colId="brand"
                  className="products-list__brand"
                  onLive={setColWidthLive}
                  onCommit={commitWidths}
                >
                  <ProductSortButton
                    label="Marca"
                    column="brand"
                    sortKey={sortKey}
                    sortDir={sortDir}
                    onSort={toggleSort}
                  />
                </ProductsColHead>
              ) : null}
              {colOn("unit") ? (
                <ProductsColHead
                  colId="unit"
                  className="products-list__unit"
                  onLive={setColWidthLive}
                  onCommit={commitWidths}
                >
                  <ProductSortButton
                    label="Unidad"
                    column="unit"
                    sortKey={sortKey}
                    sortDir={sortDir}
                    onSort={toggleSort}
                  />
                </ProductsColHead>
              ) : null}
              {colOn("cost") ? (
                <ProductsColHead
                  colId="cost"
                  className="products-list__money"
                  onLive={setColWidthLive}
                  onCommit={commitWidths}
                >
                  <ProductSortButton
                    label="Costo"
                    column="cost"
                    sortKey={sortKey}
                    sortDir={sortDir}
                    onSort={toggleSort}
                    className="products-list__sort--end"
                  />
                </ProductsColHead>
              ) : null}
              <ProductsColHead
                colId="price"
                className="products-list__money"
                onLive={setColWidthLive}
                onCommit={commitWidths}
              >
                <ProductSortButton
                  label="Precio"
                  column="price"
                  sortKey={sortKey}
                  sortDir={sortDir}
                  onSort={toggleSort}
                  className="products-list__sort--end"
                />
              </ProductsColHead>
              {colOn("stock") ? (
                <ProductsColHead
                  colId="stock"
                  className="products-list__stock"
                  onLive={setColWidthLive}
                  onCommit={commitWidths}
                >
                  <ProductSortButton
                    label="Stock"
                    column="stock"
                    sortKey={sortKey}
                    sortDir={sortDir}
                    onSort={toggleSort}
                    className="products-list__sort--end"
                  />
                </ProductsColHead>
              ) : null}
              <div className="products-list__actions">Acciones</div>
            </div>

            {sortedProducts.length === 0 && (
              <div className="products-list__empty">
                <EmptyState
                  compact
                  icon={Package}
                  title={catalogTab === "services" ? "No hay servicios" : "No hay productos"}
                  description={
                    catalogTab === "services"
                      ? "Agregá un servicio para usarlo en turnos y órdenes."
                      : "No hay productos con estos filtros. Agregá uno para empezar a vender."
                  }
                  action={
                    canCreate ? (
                      <div className="flex flex-wrap justify-center gap-2">
                        <Button
                          size="sm"
                          onClick={() => {
                            if (catalogTab === "services") openNew("service");
                            else setAddMenuOpen(true);
                          }}
                        >
                          <Plus size={16} /> {catalogTab === "services" ? "Agregar servicio" : "Agregar producto"}
                        </Button>
                        {activeCount === 0 && canManage && (
                          <Button size="sm" variant="secondary" onClick={() => handleLoadDemo()}>
                            <Sparkles size={16} /> Cargar ejemplos
                          </Button>
                        )}
                      </div>
                    ) : undefined
                  }
                />
              </div>
            )}

            {sortedProducts.map((p) => {
              const low = isLowStock(p.stock, p.min_stock, p.track_stock !== 0);
              const hasVariants = Boolean(p.has_variants);
              const variantsOpen = expandedVariantIds.has(p.id);
              const variantsLoaded = variantsByProduct.has(p.id);
              const variants = variantsByProduct.get(p.id) ?? [];
              const webBadge: "on" | "off" | null =
                !webStoreOn || p.product_kind === "ingredient"
                  ? null
                  : isGastro
                    ? p.show_on_menu === 0
                      ? "off"
                      : null
                    : p.show_on_menu === 0
                      ? null
                      : "on";
              return (
                <div key={p.id} className="products-list__group">
                <div
                  role="row"
                  tabIndex={0}
                  onFocus={() => setFocusedProduct(p)}
                  onClick={() => setFocusedProduct(p)}
                  className={[
                    "products-list__row",
                    focusedProduct?.id === p.id ? "is-focused" : "",
                    selectedIds.has(p.id) ? "is-selected" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  <div className="products-list__check">
                    {canManage ? (
                      <input
                        type="checkbox"
                        checked={selectedIds.has(p.id)}
                        onChange={() => toggleSelect(p.id)}
                        onClick={(e) => e.stopPropagation()}
                        className="h-4 w-4 rounded border-[var(--color-panel-border)]"
                      />
                    ) : null}
                  </div>
                  <div className="products-list__thumb">
                    <ProductThumb imagePath={p.image_path} alt={p.name} size="sm" />
                  </div>
                  <div className="products-list__product">
                    <div className="products-list__name-row">
                      {hasVariants ? (
                        <button
                          type="button"
                          className="products-list__tree-toggle"
                          aria-expanded={variantsOpen}
                          title={variantsOpen ? "Ocultar variantes" : "Ver variantes"}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleProductVariants(p.id);
                          }}
                        >
                          <ChevronRight
                            size={14}
                            className={`transition-transform ${variantsOpen ? "rotate-90" : ""}`}
                          />
                        </button>
                      ) : (
                        <span className="products-list__tree-spacer" aria-hidden />
                      )}
                      <div className="products-list__name-block">
                        <p className="products-list__name" title={p.name}>
                          {shortProductName(p.name)}
                        </p>
                        {(p.is_kit ||
                          (p.is_daily_menu && isGastro) ||
                          webBadge ||
                          (isGastro &&
                            (p.product_kind === "ingredient" ||
                              p.product_kind === "prepared"))) ? (
                          <div className="products-list__badges">
                            {webBadge === "off" ? (
                              <span className="products-list__badge" title="No se muestra en la carta web">
                                No sale en la web
                              </span>
                            ) : webBadge === "on" ? (
                              <span className="products-list__badge" title="Se muestra en tu tienda web">
                                En la web
                              </span>
                            ) : null}
                            {p.product_kind === "ingredient" && isGastro ? (
                              <span className="products-list__badge">Insumo</span>
                            ) : null}
                            {p.product_kind === "prepared" && isGastro ? (
                              <span className="products-list__badge">
                                {p.prepare_mode === "on_demand" ? "Al momento" : "Elaborado"}
                              </span>
                            ) : null}
                            {p.is_kit ? (
                              <span className="products-list__badge products-list__badge--combo">
                                Combo
                              </span>
                            ) : null}
                            {p.is_daily_menu && isGastro ? (
                              <span className="products-list__badge products-list__badge--menu">
                                Menú día
                              </span>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    </div>
                    {p.supplier_name ? (
                      <p className="products-list__sub products-list__sub--indent" title={p.supplier_name}>
                        {shortProductName(p.supplier_name, 40)}
                      </p>
                    ) : null}
                    {(() => {
                      const comps = kitComponentsByProduct.get(p.id) ?? [];
                      if (!p.is_kit || comps.length <= 1) return null;
                      const open = expandedKitIds.has(p.id);
                      return (
                        <div className="mt-1 min-w-0 products-list__sub--indent">
                          <button
                            type="button"
                            className="inline-flex max-w-full items-center gap-0.5 rounded text-[11px] font-medium text-brand-700 hover:underline dark:text-brand-300"
                            onClick={(e) => {
                              e.stopPropagation();
                              setExpandedKitIds((prev) => {
                                const next = new Set(prev);
                                if (next.has(p.id)) next.delete(p.id);
                                else next.add(p.id);
                                return next;
                              });
                            }}
                          >
                            <ChevronRight
                              size={12}
                              className={`shrink-0 transition-transform ${open ? "rotate-90" : ""}`}
                            />
                            <span className="truncate">
                              {open ? "Ocultar" : "Ver"} contenido ({comps.length})
                            </span>
                          </button>
                          {open ? (
                            <ul className="mt-1 space-y-0.5 border-l-2 border-brand-200 pl-2 dark:border-brand-800">
                              {comps.map((c) => (
                                <li
                                  key={c.component_product_id}
                                  className="truncate text-[11px] text-ink-muted"
                                  title={`${c.name} × ${c.qty}`}
                                >
                                  {shortProductName(c.name, 36)} × {c.qty}
                                </li>
                              ))}
                            </ul>
                          ) : null}
                        </div>
                      );
                    })()}
                  </div>
                  {colOn("code") ? (
                    <div
                      className="products-list__code"
                      title={p.barcode || p.sku || undefined}
                    >
                      {p.barcode || p.sku || "—"}
                    </div>
                  ) : null}
                  {colOn("category") ? (
                    <div className="products-list__cat" title={p.category_name ?? undefined}>
                      {p.category_name ?? "—"}
                    </div>
                  ) : null}
                  {colOn("brand") ? (
                    <div className="products-list__brand" title={p.brand_name ?? undefined}>
                      {p.brand_name ?? "—"}
                    </div>
                  ) : null}
                  {colOn("unit") ? (
                    <div className="products-list__unit" title={p.unit}>
                      {shortProductName(formatUnitShort(p.unit), 8)}
                    </div>
                  ) : null}
                  {colOn("cost") ? (
                    <div className="products-list__money is-cost is-muted">
                      {formatMoney(p.cost ?? 0, currency)}
                    </div>
                  ) : null}
                  <div className="products-list__money">
                    {formatMoney(p.price, currency)}
                    <PromoBefore product={p} currency={currency} compact />
                  </div>
                  {colOn("stock") ? (
                    <div className="products-list__stock">
                      {p.is_kit || p.track_stock === 0 ? (
                        <span
                          className="text-xs text-ink-muted"
                          title={
                            p.is_kit
                              ? "El stock se descuenta de cada componente del combo"
                              : "Elaborado al momento"
                          }
                        >
                          —
                        </span>
                      ) : (
                        <StockBadge qty={p.stock} unit={p.unit} low={low} />
                      )}
                    </div>
                  ) : null}
                  <div className="products-list__actions">
                    <div className="row-actions">
                      <IconButton
                        label={
                          posFavoriteIds.has(p.id)
                            ? "Quitar de favoritos"
                            : "Favorito en punto de venta"
                        }
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleTogglePosFavorite(p.id);
                        }}
                        className={
                          posFavoriteIds.has(p.id) ? "text-amber-500 hover:text-amber-600" : ""
                        }
                      >
                        <Star
                          size={14}
                          className={posFavoriteIds.has(p.id) ? "fill-current" : ""}
                        />
                      </IconButton>
                      {canManage &&
                      isGastro &&
                      p.product_kind === "prepared" &&
                      p.prepare_mode !== "on_demand" ? (
                        <IconButton
                          label="Producir"
                          onClick={(e) => {
                            e.stopPropagation();
                            setProduceTarget(p);
                          }}
                        >
                          <CookingPot size={14} />
                        </IconButton>
                      ) : null}
                      {canManage ? (
                        <IconButton label="Editar" onClick={() => openEdit(p)}>
                          <Pencil size={14} />
                        </IconButton>
                      ) : canCreate ? (
                        <IconButton label="Ver (solo lectura)" onClick={() => openEdit(p)}>
                          <Pencil size={14} />
                        </IconButton>
                      ) : null}
                      {canManage ? (
                        <IconButton
                          label="Duplicar"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleDuplicate(p);
                          }}
                        >
                          <Copy size={14} />
                        </IconButton>
                      ) : null}
                      {labelsPlan ? (
                        <IconButton
                          label="Imprimir etiqueta"
                          onClick={(e) => {
                            e.stopPropagation();
                            void printProductLabels([p], currency).catch((err) => showUserError(err));
                          }}
                        >
                          <Tag size={14} />
                        </IconButton>
                      ) : null}
                      {canManage ? (
                        <IconButton
                          label="Eliminar"
                          variant="danger"
                          onClick={() => handleDelete(p)}
                        >
                          <Trash2 size={14} />
                        </IconButton>
                      ) : null}
                    </div>
                  </div>
                </div>
                {variantsOpen
                  ? variants.map((v) => {
                      const vLabel = formatVariantLabel(v.attributes);
                      const vPrice = v.price ?? p.price;
                      const vLow = isLowStock(v.stock, v.min_stock, true);
                      return (
                        <div
                          key={v.id}
                          role="row"
                          className="products-list__row products-list__row--variant"
                        >
                          <div className="products-list__check" aria-hidden />
                          <div className="products-list__thumb" aria-hidden />
                          <div className="products-list__product">
                            <div className="products-list__variant-branch">
                              <span className="products-list__variant-guide" aria-hidden />
                              <p className="products-list__name products-list__name--variant" title={vLabel}>
                                {shortProductName(vLabel, 40)}
                              </p>
                            </div>
                          </div>
                          {colOn("code") ? (
                            <div
                              className="products-list__code"
                              title={v.barcode || v.sku || undefined}
                            >
                              {v.barcode || v.sku || "—"}
                            </div>
                          ) : null}
                          {colOn("category") ? <div className="products-list__cat" /> : null}
                          {colOn("brand") ? <div className="products-list__brand" /> : null}
                          {colOn("unit") ? <div className="products-list__unit" /> : null}
                          {colOn("cost") ? (
                            <div className="products-list__money is-cost is-muted" />
                          ) : null}
                          <div className="products-list__money">{formatMoney(vPrice, currency)}</div>
                          {colOn("stock") ? (
                            <div className="products-list__stock">
                              <StockBadge qty={v.stock} unit={p.unit} low={vLow} />
                            </div>
                          ) : null}
                          <div className="products-list__actions">
                            {canManage ? (
                              <div className="row-actions">
                                <IconButton label="Editar producto" onClick={() => openEdit(p)}>
                                  <Pencil size={14} />
                                </IconButton>
                                <IconButton
                                  label="Eliminar variante"
                                  variant="danger"
                                  onClick={() => handleDeleteVariant(p, v)}
                                >
                                  <Trash2 size={14} />
                                </IconButton>
                              </div>
                            ) : null}
                          </div>
                        </div>
                      );
                    })
                  : null}
                {variantsOpen && !variantsLoaded ? (
                  <div className="products-list__row products-list__row--variant">
                    <div className="products-list__check" aria-hidden />
                    <div className="products-list__thumb" aria-hidden />
                    <div className="products-list__product">
                      <p className="products-list__sub products-list__sub--indent">
                        Cargando variantes…
                      </p>
                    </div>
                    {colOn("code") ? <div className="products-list__code" /> : null}
                    {colOn("category") ? <div className="products-list__cat" /> : null}
                    {colOn("brand") ? <div className="products-list__brand" /> : null}
                    {colOn("unit") ? <div className="products-list__unit" /> : null}
                    {colOn("cost") ? <div className="products-list__money" /> : null}
                    <div className="products-list__money" />
                    {colOn("stock") ? <div className="products-list__stock" /> : null}
                    <div className="products-list__actions" />
                  </div>
                ) : null}
                </div>
              );
            })}
          </div>

        </DataTableShell>
      </PageContent>

      <ProductAddMenu
        open={addMenuOpen}
        onClose={() => setAddMenuOpen(false)}
        onChoose={handleAddChoice}
      />

      <ServiceItemKindMenu
        workshop={rubroDef.id === "taller"}
        open={kindMenuOpen}
        onClose={() => setKindMenuOpen(false)}
        onChoose={(kind) => openNew(kind)}
      />

      {isGastro ? (
        <GastroProductForm
          open={formOpen}
          product={editing}
          categories={categories}
          brands={brands}
          suppliers={suppliers}
          // Plus crea y edita ficha; no manage_products. Stock existente sigue oculto en el form.
          canEdit={!editing || canManage || canCreate}
          onClose={() => setFormOpen(false)}
          onSaved={reload}
          onCatalogChanged={() => {
            void reloadMeta();
          }}
          onStartNew={() => {
            setEditing(null);
          }}
        />
      ) : (
        <ProductForm
          open={formOpen}
          product={editing}
          createKind={createKind}
          categories={categories}
          brands={brands}
          suppliers={suppliers}
          canEdit={!editing || canManage || canCreate}
          onClose={() => setFormOpen(false)}
          onSaved={reload}
          onCatalogChanged={() => {
            void reloadMeta();
          }}
          onLoadExisting={(p) => {
            setCreateKind(null);
            setEditing(p);
          }}
          onStartNew={() => {
            setEditing(null);
          }}
        />
      )}

      <ProduceProductModal
        open={Boolean(produceTarget)}
        product={produceTarget}
        onClose={() => setProduceTarget(null)}
        onDone={reload}
      />

      <ProductImport
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onDone={() => {
          reload();
          refreshCatalogCounts();
        }}
        initialTab={importTab}
        supermarketImportedCount={removableCatalog}
        onRemoveSupermarket={handleRemoveSupermarket}
        removingSupermarket={removingSupermarket}
      />

      <CatalogManager
        open={catalogOpen}
        onClose={() => setCatalogOpen(false)}
        onUpdated={reload}
      />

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

      <PercentPromptModal
        open={bulkPriceOpen}
        title="Ajuste masivo de precios"
        description="Porcentaje sobre los productos que coincidan con los filtros activos (categoría, marca, proveedor). Ej: 15 sube 15%, -10 baja 10%."
        onClose={() => setBulkPriceOpen(false)}
        onConfirm={(pct) => void applyBulkPricePct(pct)}
      />

      <InventoryExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        businessName={businessName}
        currency={currency}
        products={products}
        selectedIds={[...selectedIds]}
        filter={{
          ...toProductFilter(search, catalogFilters),
          catalogKind: !splitCatalog
            ? undefined
            : catalogTab === "services"
              ? "service"
              : "goods",
        }}
        canViewStock={canViewStock}
        canViewCost={canViewCost}
        onFullCsvExport={() => void handleExportCsv()}
      />
    </div>
  );
}
