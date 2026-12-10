import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import SubscriptionBanner from "./SubscriptionBanner";
import FreePlanBanner from "./FreePlanBanner";
import AppStatusBar from "./AppStatusBar";
import MobileBottomNav from "./MobileBottomNav";
import CatalogImportOverlay from "./CatalogImportOverlay";
import CatalogSetupWizard, { fetchCatalogWizardNeeded } from "./CatalogSetupWizard";
import { useIsMobile } from "../hooks/useIsMobile";
import BusinessOnboarding, { fetchBusinessOnboardingNeeded } from "./BusinessOnboarding";
import RescheduleAlertWatcher from "./RescheduleAlertWatcher";
import UsdRateWatcher from "./UsdRateWatcher";
import WaiterPhonesWatcher from "./tables/WaiterPhonesWatcher";
import WhatsNewModal from "./WhatsNewModal";
import PlanDueModal from "./PlanDueModal";
import { useAuth } from "../context/AuthContext";
import UpdateAvailableBanner from "./UpdateAvailableBanner";
import { UpdateAvailabilityProvider } from "../context/UpdateAvailabilityContext";
import { startOwnerPortalPushLoop } from "../lib/ownerPortalPush";
import { startWorkshopPortalPushLoop } from "../lib/workshopPortalPush";
import { startMenuPortalPushLoop } from "../lib/menuPortalPush";
import { startWebOrdersLoop } from "../lib/webOrders";
import ChristmasShell, { ChristmasMainOverlays } from "../christmas/ChristmasShell";

const CASHIER_ROUTES = ["/pos", "/ventas", "/caja"];

export default function Layout() {
  const { user, loading, elevatedAdmin, revokeAdminElevation } = useAuth();
  const { pathname } = useLocation();
  const isPos = pathname === "/pos";
  const [onboardingNeeded, setOnboardingNeeded] = useState<boolean | null>(null);
  const [wizardNeeded, setWizardNeeded] = useState<boolean | null>(null);
  const isMobile = useIsMobile();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!elevatedAdmin) return;
    if (CASHIER_ROUTES.includes(pathname)) {
      revokeAdminElevation();
    }
  }, [pathname, elevatedAdmin, revokeAdminElevation]);

  useEffect(() => {
    if (loading || !user) return;
    startOwnerPortalPushLoop();
    startWorkshopPortalPushLoop();
    startMenuPortalPushLoop();
    startWebOrdersLoop();
  }, [loading, user]);

  useEffect(() => {
    if (loading || !user) return;
    fetchBusinessOnboardingNeeded()
      .then(setOnboardingNeeded)
      .catch(() => setOnboardingNeeded(false));
  }, [loading, user]);

  useEffect(() => {
    if (loading || !user || onboardingNeeded !== false) return;
    fetchCatalogWizardNeeded().then(setWizardNeeded).catch(() => setWizardNeeded(false));
  }, [loading, user, onboardingNeeded]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[var(--color-bg,#e8eef5)] text-ink-muted">
        Cargando…
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (onboardingNeeded === null) {
    return (
      <div className="flex h-screen items-center justify-center text-ink-muted">Cargando…</div>
    );
  }

  if (onboardingNeeded) {
    return (
      <BusinessOnboarding
        onFinished={() => {
          setOnboardingNeeded(false);
        }}
      />
    );
  }

  if (wizardNeeded === null) {
    return (
      <div className="flex h-screen items-center justify-center text-ink-muted">Cargando…</div>
    );
  }

  if (wizardNeeded) {
    return (
      <CatalogSetupWizard
        onFinished={() => {
          setWizardNeeded(false);
        }}
      />
    );
  }

  return (
    <UpdateAvailabilityProvider>
      <ChristmasShell>
      <div className="app-shell flex w-screen overflow-hidden">
        <RescheduleAlertWatcher />
        <UsdRateWatcher />
        <WaiterPhonesWatcher />
        <WhatsNewModal />
        <PlanDueModal />
        <CatalogImportOverlay />
        <Sidebar drawer={isMobile} open={menuOpen} onClose={() => setMenuOpen(false)} />
        <main className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-surface">
          <SubscriptionBanner />
          <FreePlanBanner />
          <UpdateAvailableBanner />
          <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
            <ChristmasMainOverlays />
            <div
              className={`relative z-10 min-h-0 min-w-0 flex-1 overflow-x-hidden ${isPos ? "flex flex-col overflow-hidden" : "overflow-y-auto"}`}
            >
              <Outlet />
            </div>
          </div>
          {isMobile ? <MobileBottomNav onMenu={() => setMenuOpen(true)} /> : <AppStatusBar />}
        </main>
      </div>
      </ChristmasShell>
    </UpdateAvailabilityProvider>
  );
}
