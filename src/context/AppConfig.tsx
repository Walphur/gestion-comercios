import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { getAllSettings, getSetting, setSetting } from "../db/settings";
import { CHECKS_ENABLED_SETTING } from "../lib/checks";
import { ACOPIO_ENABLED_SETTING } from "../lib/acopio";
import { SANLUISENA_ENABLED_SETTING, TRANSFER_ACCOUNT_SETTING } from "../lib/paymentOptions";
import { setActiveCreditRubro } from "../config/creditLabels";
import { ensureSuggestedCategories } from "../db/categories";
import {
  DEFAULT_PRO_MODULES,
  modulesForRubro,
  parseProModules,
  proModuleEnabled,
  type ProModuleKey,
  type ProModulesState,
} from "../config/modules";
import { resolvePlanEntitlements } from "../config/planEntitlements";
import { resolveGastroSubtype, type GastroSubtype } from "../config/gastroSubtypes";
import { RUBROS, resolveFeatures, type RubroDefinition } from "../config/rubros";
import {
  applyGastroPreset,
  GASTRO_PRESET_APPLIED_SETTING,
  GASTRO_SUBTYPE_SETTING,
  KITCHEN_ENABLED_SETTING,
  POS_FULFILLMENT_ENABLED_SETTING,
  WAITER_PHONES_ENABLED_SETTING,
} from "../lib/gastroPreset";
import { useLicense } from "./LicenseContext";
import type { FeatureFlags, Rubro } from "../types";

async function applyRubroCategorySeeds(r: Rubro): Promise<void> {
  const seeds = RUBROS[r].suggestedCategories;
  if (seeds?.length) {
    await ensureSuggestedCategories(seeds);
  }
}

interface AppConfigValue {
  loading: boolean;
  rubro: Rubro;
  rubroDef: RubroDefinition;
  businessName: string;
  currency: string;
  adminPin: string;
  features: FeatureFlags;
  featureOverrides: Partial<FeatureFlags>;
  proPlanEnabled: boolean;
  proModules: ProModulesState;
  isProModuleActive: (key: ProModuleKey) => boolean;
  /** Celulares: IMEI por unidad, garantía, dólar y toma de usados. */
  phoneStore: boolean;
  setPhoneStore: (on: boolean) => Promise<void>;
  /** Mesas del salón: cuentas abiertas, comandas por ronda y QR por mesa. */
  tablesEnabled: boolean;
  setTablesEnabled: (on: boolean) => Promise<void>;
  /** Pantalla Cocina / KDS (independiente de mesas). */
  kitchenEnabled: boolean;
  setKitchenEnabled: (on: boolean) => Promise<void>;
  /** Llevar / delivery en el POS (override local del rubro). */
  posFulfillmentEnabled: boolean;
  setPosFulfillmentEnabled: (on: boolean) => Promise<void>;
  /** Mozos desde el celular (además del plan). */
  waiterPhonesEnabled: boolean;
  setWaiterPhonesEnabled: (on: boolean) => Promise<void>;
  /** Cobro con cheque. Apagado hasta que el comercio lo activa. */
  checksEnabled: boolean;
  setChecksEnabled: (on: boolean) => Promise<void>;
  /** Cobro con Sanluiseña (San Luis). Apagado hasta que el comercio lo activa. */
  sanluisenaEnabled: boolean;
  setSanluisenaEnabled: (on: boolean) => Promise<void>;
  /** Al cobrar por transferencia se elige a qué cuenta entra. */
  transferAccountChoice: boolean;
  setTransferAccountChoice: (on: boolean) => Promise<void>;
  /** El cliente puede pagar y dejar la mercadería. El stock baja al despachar. */
  acopioEnabled: boolean;
  setAcopioEnabled: (on: boolean) => Promise<void>;
  /** Subtipo de gastronomía (plantilla); null si no es gastro o no eligió. */
  gastroSubtype: GastroSubtype | null;
  /** Aplica plantilla del subtipo. force=true reescribe switches. */
  setGastroSubtype: (subtype: GastroSubtype, opts?: { force?: boolean }) => Promise<void>;
  setRubro: (r: Rubro) => Promise<void>;
  setProPlanEnabled: (on: boolean) => Promise<void>;
  setProModule: (key: ProModuleKey, on: boolean) => Promise<void>;
  setBusinessName: (name: string) => Promise<void>;
  setCurrency: (c: string) => Promise<void>;
  setAdminPin: (pin: string) => Promise<void>;
  setFeatureOverride: (key: keyof FeatureFlags, value: boolean | null) => Promise<void>;
  reload: () => Promise<void>;
}

const AppConfigContext = createContext<AppConfigValue | null>(null);

export function AppConfigProvider({ children }: { children: ReactNode }) {
  const { status: licenseStatus } = useLicense();
  const licensedPro = licenseStatus?.pro_enabled ?? false;
  const planEntitlements = useMemo(
    () => resolvePlanEntitlements(licenseStatus),
    [licenseStatus],
  );
  const [loading, setLoading] = useState(true);
  const [rubro, setRubroState] = useState<Rubro>("general");
  const [businessName, setBusinessNameState] = useState("Mi Comercio");
  const [currency, setCurrencyState] = useState("$");
  const [adminPin, setAdminPinState] = useState("1234");
  const [featureOverrides, setFeatureOverrides] = useState<Partial<FeatureFlags>>({});
  const [proPlanEnabled, setProPlanEnabledState] = useState(false);
  const [proModules, setProModulesState] = useState<ProModulesState>(DEFAULT_PRO_MODULES);
  const [phoneStoreSetting, setPhoneStoreSetting] = useState<boolean | null>(null);
  const [tablesSetting, setTablesSetting] = useState<boolean | null>(null);
  const [kitchenSetting, setKitchenSetting] = useState<boolean | null>(null);
  const [fulfillmentSetting, setFulfillmentSetting] = useState<boolean | null>(null);
  const [waiterPhonesSetting, setWaiterPhonesSetting] = useState<boolean | null>(null);
  const [checksEnabled, setChecksEnabledState] = useState(false);
  const [sanluisenaEnabled, setSanluisenaEnabledState] = useState(false);
  const [transferAccountChoice, setTransferAccountChoiceState] = useState(false);
  const [acopioEnabled, setAcopioEnabledState] = useState(false);
  setActiveCreditRubro(rubro);
  const [gastroSubtypeState, setGastroSubtypeState] = useState<GastroSubtype | null>(null);

  const load = useCallback(async () => {
    try {
      const s = await getAllSettings();
      const r = (s.rubro as Rubro) in RUBROS ? (s.rubro as Rubro) : "general";
      setRubroState(r);
      await applyRubroCategorySeeds(r);
      setBusinessNameState(s.business_name ?? "Mi Comercio");
      setCurrencyState(s.currency ?? "$");
      // Preferir el PIN del usuario Administrador (login) sobre el setting legado.
      let pin = (s.admin_pin ?? "1234").trim() || "1234";
      try {
        const { getDb } = await import("../db/index");
        const db = await getDb();
        const rows = await db.select<{ pin: string }[]>(
          `SELECT pin FROM users
           WHERE active = 1 AND role = 'admin' AND COALESCE(is_cadete, 0) = 0
           ORDER BY id LIMIT 1`,
        );
        const userPin = rows[0]?.pin?.trim();
        if (userPin) {
          pin = userPin;
          if (userPin !== (s.admin_pin ?? "").trim()) {
            await setSetting("admin_pin", userPin);
          }
        }
      } catch {
        /* columna/migración: usar setting */
      }
      setAdminPinState(pin);
      try {
        setFeatureOverrides(JSON.parse(s.feature_overrides ?? "{}"));
      } catch {
        setFeatureOverrides({});
      }
      setProPlanEnabledState(s.pro_plan_enabled === "1");
      setPhoneStoreSetting(s.phone_store === "1" ? true : s.phone_store === "0" ? false : null);
      setTablesSetting(s.tables_enabled === "1" ? true : s.tables_enabled === "0" ? false : null);
      setKitchenSetting(
        s[KITCHEN_ENABLED_SETTING] === "1"
          ? true
          : s[KITCHEN_ENABLED_SETTING] === "0"
            ? false
            : null,
      );
      setFulfillmentSetting(
        s[POS_FULFILLMENT_ENABLED_SETTING] === "1"
          ? true
          : s[POS_FULFILLMENT_ENABLED_SETTING] === "0"
            ? false
            : null,
      );
      setWaiterPhonesSetting(
        s[WAITER_PHONES_ENABLED_SETTING] === "1"
          ? true
          : s[WAITER_PHONES_ENABLED_SETTING] === "0"
            ? false
            : null,
      );
      setChecksEnabledState(s[CHECKS_ENABLED_SETTING] === "1");
      setSanluisenaEnabledState(s[SANLUISENA_ENABLED_SETTING] === "1");
      setTransferAccountChoiceState(s[TRANSFER_ACCOUNT_SETTING] === "1");
      setAcopioEnabledState(s[ACOPIO_ENABLED_SETTING] === "1");
      setGastroSubtypeState(
        r === "gastronomia" ? resolveGastroSubtype(s[GASTRO_SUBTYPE_SETTING]) : null,
      );
      let modules = parseProModules(s.pro_modules);
      if (s.pro_modules_rubro !== r) {
        modules = modulesForRubro(r);
        await setSetting("pro_modules", JSON.stringify(modules));
        await setSetting("pro_modules_rubro", r);
      }
      setProModulesState(modules);
    } catch (e) {
      console.error("No se pudo cargar la configuración", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const setRubro = useCallback(async (r: Rubro) => {
    const { currentSurfaceModality, isWebOnlyRubro, webOnlyRubroMessage } = await import(
      "../config/modality"
    );
    if (isWebOnlyRubro(r) && currentSurfaceModality() !== "web") {
      throw new Error(webOnlyRubroMessage(r));
    }
    const prevRaw = await getSetting("rubro");
    const prev = (prevRaw as Rubro) in RUBROS ? (prevRaw as Rubro) : "general";
    await setSetting("rubro", r);
    setRubroState(r);
    await applyRubroCategorySeeds(r);
    const modules = modulesForRubro(r);
    setProModulesState(modules);
    await setSetting("pro_modules", JSON.stringify(modules));
    await setSetting("pro_modules_rubro", r);

    // Mesas/cocina/mozos son de gastronomía: al salir del rubro no tienen que seguir en el menú.
    if (prev === "gastronomia" && r !== "gastronomia") {
      await setSetting("tables_enabled", "0");
      await setSetting(KITCHEN_ENABLED_SETTING, "0");
      await setSetting(WAITER_PHONES_ENABLED_SETTING, "0");
      await setSetting(POS_FULFILLMENT_ENABLED_SETTING, "0");
      await setSetting(GASTRO_PRESET_APPLIED_SETTING, "0");
      setTablesSetting(false);
      setKitchenSetting(false);
      setWaiterPhonesSetting(false);
      setFulfillmentSetting(false);
      setGastroSubtypeState(null);
    }
  }, []);

  const setBusinessName = useCallback(async (name: string) => {
    await setSetting("business_name", name);
    setBusinessNameState(name);
  }, []);

  const setCurrency = useCallback(async (c: string) => {
    await setSetting("currency", c);
    setCurrencyState(c);
  }, []);

  const setAdminPin = useCallback(async (pin: string) => {
    const { setAdminAccessPin } = await import("../db/users");
    await setAdminAccessPin(pin);
    setAdminPinState(pin.trim());
  }, []);

  const setFeatureOverride = useCallback(
    async (key: keyof FeatureFlags, value: boolean | null) => {
      setFeatureOverrides((prev) => {
        const next = { ...prev };
        if (value === null) delete next[key];
        else next[key] = value;
        void setSetting("feature_overrides", JSON.stringify(next));
        return next;
      });
    },
    [],
  );

  const setProPlanEnabled = useCallback(async (on: boolean) => {
    if (!on) {
      const off = { ...DEFAULT_PRO_MODULES };
      setProModulesState(off);
      await setSetting("pro_modules", JSON.stringify(off));
    }
    await setSetting("pro_plan_enabled", on ? "1" : "0");
    setProPlanEnabledState(on);
  }, []);

  const setProModule = useCallback(async (key: ProModuleKey, on: boolean) => {
    setProModulesState((prev) => {
      const next = { ...prev, [key]: on };
      void setSetting("pro_modules", JSON.stringify(next));
      return next;
    });
  }, []);

  const setPhoneStore = useCallback(async (on: boolean) => {
    await setSetting("phone_store", on ? "1" : "0");
    setPhoneStoreSetting(on);
  }, []);

  const phoneStore = phoneStoreSetting ?? rubro === "electronica";

  const setTablesEnabled = useCallback(async (on: boolean) => {
    await setSetting("tables_enabled", on ? "1" : "0");
    setTablesSetting(on);
  }, []);

  /** Solo gastronomía muestra mesas; un setting viejo de otro rubro no cuenta. */
  const tablesEnabled =
    rubro === "gastronomia" && (tablesSetting ?? true);

  const setKitchenEnabled = useCallback(async (on: boolean) => {
    await setSetting(KITCHEN_ENABLED_SETTING, on ? "1" : "0");
    setKitchenSetting(on);
  }, []);

  /** Gastro: ON por defecto aunque mesas estén off (rotisería / mostrador). */
  const kitchenEnabled =
    rubro === "gastronomia" && (kitchenSetting ?? true);

  const setPosFulfillmentEnabled = useCallback(async (on: boolean) => {
    await setSetting(POS_FULFILLMENT_ENABLED_SETTING, on ? "1" : "0");
    setFulfillmentSetting(on);
  }, []);

  const posFulfillmentEnabled =
    rubro === "gastronomia" &&
    (fulfillmentSetting ?? Boolean(RUBROS.gastronomia.posFulfillment));

  const setWaiterPhonesEnabled = useCallback(async (on: boolean) => {
    await setSetting(WAITER_PHONES_ENABLED_SETTING, on ? "1" : "0");
    setWaiterPhonesSetting(on);
  }, []);

  const setChecksEnabled = useCallback(async (on: boolean) => {
    await setSetting(CHECKS_ENABLED_SETTING, on ? "1" : "0");
    setChecksEnabledState(on);
  }, []);

  const setSanluisenaEnabled = useCallback(async (on: boolean) => {
    await setSetting(SANLUISENA_ENABLED_SETTING, on ? "1" : "0");
    setSanluisenaEnabledState(on);
  }, []);

  const setAcopioEnabled = useCallback(async (on: boolean) => {
    await setSetting(ACOPIO_ENABLED_SETTING, on ? "1" : "0");
    setAcopioEnabledState(on);
  }, []);

  const setTransferAccountChoice = useCallback(async (on: boolean) => {
    if (on) {
      const { ensureDefaultTreasury } = await import("../db/treasury");
      await ensureDefaultTreasury();
    }
    await setSetting(TRANSFER_ACCOUNT_SETTING, on ? "1" : "0");
    setTransferAccountChoiceState(on);
  }, []);

  /** Sin setting: sigue a mesas (comercios viejos). Solo en gastronomía. */
  const waiterPhonesEnabled =
    rubro === "gastronomia" && (waiterPhonesSetting ?? tablesEnabled);

  const setGastroSubtype = useCallback(
    async (subtype: GastroSubtype, opts?: { force?: boolean }) => {
      await applyGastroPreset(subtype, opts);
      setGastroSubtypeState(subtype);
      await load();
    },
    [load],
  );

  const isProModuleActive = useCallback(
    (key: ProModuleKey) =>
      licensedPro && proModuleEnabled(proPlanEnabled, proModules, key),
    [licensedPro, proPlanEnabled, proModules],
  );

  // Facturación ARCA: plan mensual Estándar+ (no permanente ni gratis).
  const baseFeatures = resolveFeatures(rubro, featureOverrides);
  const features = {
    ...baseFeatures,
    invoicing: baseFeatures.invoicing && planEntitlements.invoicingArca,
  };

  const value = useMemo<AppConfigValue>(() => {
    return {
      loading,
      rubro,
      rubroDef: RUBROS[rubro],
      businessName,
      currency,
      adminPin,
      featureOverrides,
      features,
      proPlanEnabled,
      proModules,
      isProModuleActive,
      phoneStore,
      setPhoneStore,
      tablesEnabled,
      setTablesEnabled,
      kitchenEnabled,
      setKitchenEnabled,
      posFulfillmentEnabled,
      setPosFulfillmentEnabled,
      waiterPhonesEnabled,
      setWaiterPhonesEnabled,
      checksEnabled,
      setChecksEnabled,
      sanluisenaEnabled,
      setSanluisenaEnabled,
      transferAccountChoice,
      setTransferAccountChoice,
      acopioEnabled,
      setAcopioEnabled,
      gastroSubtype: rubro === "gastronomia" ? gastroSubtypeState : null,
      setGastroSubtype,
      setRubro,
      setBusinessName,
      setCurrency,
      setAdminPin,
      setFeatureOverride,
      setProPlanEnabled,
      setProModule,
      reload: load,
    };
  }, [
    loading,
    rubro,
    businessName,
    currency,
    adminPin,
    featureOverrides,
    features,
    proPlanEnabled,
    proModules,
    isProModuleActive,
    phoneStore,
    setPhoneStore,
    tablesEnabled,
    setTablesEnabled,
    kitchenEnabled,
    setKitchenEnabled,
    posFulfillmentEnabled,
    setPosFulfillmentEnabled,
    waiterPhonesEnabled,
    setWaiterPhonesEnabled,
    checksEnabled,
    setChecksEnabled,
    sanluisenaEnabled,
    setSanluisenaEnabled,
    transferAccountChoice,
    setTransferAccountChoice,
    acopioEnabled,
    setAcopioEnabled,
    gastroSubtypeState,
    setGastroSubtype,
    setRubro,
    setBusinessName,
    setCurrency,
    setAdminPin,
    setFeatureOverride,
    setProPlanEnabled,
    setProModule,
    load,
  ]);

  return <AppConfigContext.Provider value={value}>{children}</AppConfigContext.Provider>;
}

export function useAppConfig(): AppConfigValue {
  const ctx = useContext(AppConfigContext);
  if (!ctx) throw new Error("useAppConfig debe usarse dentro de AppConfigProvider");
  return ctx;
}
