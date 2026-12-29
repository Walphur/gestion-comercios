import { useEffect, type ReactNode } from "react";
import { startPhoneBookingBridge } from "./lib/phoneBookingBridge";
import { startPhoneSaleBridge } from "./lib/phoneSaleBridge";
import { startPhoneWorkshopBridge } from "./lib/phoneWorkshopBridge";
import { HashRouter, Routes, Route, Navigate } from "react-router-dom";
import { AppConfigProvider, useAppConfig } from "./context/AppConfig";
import { LicenseProvider } from "./context/LicenseContext";
import { WelcomeProvider } from "./context/WelcomeContext";
import LicenseGate from "./components/LicenseGate";
import LicenseRubroSync from "./components/LicenseRubroSync";
import UserNoticeHost from "./components/UserNoticeHost";
import SavedFlashHost from "./components/SavedFlashHost";
import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import POS from "./pages/POS";
import Sales from "./pages/Sales";
import Products from "./pages/Products";
import Admin from "./pages/Admin";
import Login from "./pages/Login";
import CashSession from "./pages/CashSession";
import Expenses from "./pages/Expenses";
import Treasury from "./pages/Treasury";
import Checks from "./pages/Checks";
import Acopio from "./pages/Acopio";
import AuditLog from "./pages/AuditLog";
import Stock from "./pages/Stock";
import GarmentExchange from "./pages/GarmentExchange";
import Suppliers from "./pages/Suppliers";
import Reports from "./pages/Reports";
import Invoicing from "./pages/Invoicing";
import Customers from "./pages/Customers";
import InsuranceDirectory from "./pages/InsuranceDirectory";
import Employees from "./pages/Employees";
import Quotes from "./pages/Quotes";
import QuoteEditor from "./pages/QuoteEditor";
import Appointments from "./pages/Appointments";
import ProfessionalAgenda from "./pages/ProfessionalAgenda";
import AppointmentEditor from "./pages/AppointmentEditor";
import DeliveryNotes from "./pages/DeliveryNotes";
import DeliveryNoteEditor from "./pages/DeliveryNoteEditor";
import ServiceOrders from "./pages/ServiceOrders";
import ServiceOrderEditor from "./pages/ServiceOrderEditor";
import BusinessIntelligence from "./pages/BusinessIntelligence";
import Commissions from "./pages/Commissions";
import WaiterCommissions from "./pages/WaiterCommissions";
import PhoneStore from "./pages/PhoneStore";
import Tables from "./pages/Tables";
import Kitchen from "./pages/Kitchen";
import GymPlans from "./pages/GymPlans";
import GymMemberships from "./pages/GymMemberships";
import GymClasses from "./pages/GymClasses";
import GymProfessors from "./pages/GymProfessors";
import Help from "./pages/Help";
import PlanUpsellNotice from "./components/PlanUpsellNotice";
import { PageContent, PageHeader } from "./components/ui";
import type { ProModuleKey } from "./config/modules";
import type { PlanEntitlementKey } from "./config/planEntitlements";
import type { FeatureFlags } from "./types";
import { usePlanEntitlements } from "./hooks/usePlanEntitlements";
import { useAuth } from "./context/AuthContext";

/** Solo renderiza la ruta si la función está habilitada en el rubro/overrides. */
function Gated({ feature, children }: { feature: keyof FeatureFlags; children: ReactNode }) {
  const { features } = useAppConfig();
  return features[feature] ? <>{children}</> : <Navigate to="/" replace />;
}

function StockGated({ children }: { children: ReactNode }) {
  const { can, canViewStock } = useAuth();
  // Plus entra a Stock para «Ingreso compra» aunque no vea cantidades.
  if (!(can("receive_stock") || canViewStock)) return <Navigate to="/" replace />;
  return <Gated feature="stock">{children}</Gated>;
}

function GarmentExchangeGated({ children }: { children: ReactNode }) {
  const { can } = useAuth();
  const { rubroDef, features } = useAppConfig();
  if (rubroDef.id !== "ropa" || !features.stock || !can("manage_products")) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}

function SuppliersGated({ children }: { children: ReactNode }) {
  const { can } = useAuth();
  const { rubroDef } = useAppConfig();
  if (!can("manage_products") || rubroDef.id === "clinica") return <Navigate to="/" replace />;
  return <StockGated>{children}</StockGated>;
}

function ExpensesGated({ children }: { children: ReactNode }) {
  const { can } = useAuth();
  const { rubroDef } = useAppConfig();
  if (!can("view_reports") || rubroDef.id === "clinica") return <Navigate to="/" replace />;
  return <>{children}</>;
}

function CommissionsGated({ children }: { children: ReactNode }) {
  const { rubroDef } = useAppConfig();
  const { can } = useAuth();
  if (!rubroDef.posProfessional || !can("view_reports")) return <Navigate to="/" replace />;
  return <>{children}</>;
}

function WaiterCommissionsGated({ children }: { children: ReactNode }) {
  const { rubroDef, tablesEnabled } = useAppConfig();
  const { can } = useAuth();
  if (rubroDef.id !== "gastronomia" || !tablesEnabled || !can("view_reports")) {
    return <Navigate to="/" replace />;
  }
  return (
    <PlanEntitlementGated entitlement="waiterCommissions" title="Comisiones de mozos">
      {children}
    </PlanEntitlementGated>
  );
}

function ChecksGated({ children }: { children: ReactNode }) {
  const { checksEnabled, features } = useAppConfig();
  if (!checksEnabled || !features.pos) return <Navigate to="/" replace />;
  return <>{children}</>;
}

function AcopioGated({ children }: { children: ReactNode }) {
  const { acopioEnabled, features } = useAppConfig();
  if (!features.stock) return <Navigate to="/" replace />;
  if (!acopioEnabled) return <Navigate to="/" replace />;
  return <StockGated>{children}</StockGated>;
}

function PhoneStoreGated({ children }: { children: ReactNode }) {
  const { phoneStore, features } = useAppConfig();
  if (!phoneStore || !features.products) return <Navigate to="/" replace />;
  return <>{children}</>;
}

function TablesGated({ children }: { children: ReactNode }) {
  const { tablesEnabled, features } = useAppConfig();
  if (!tablesEnabled || !features.pos) return <Navigate to="/" replace />;
  return <>{children}</>;
}

function KitchenGated({ children }: { children: ReactNode }) {
  const { kitchenEnabled, features } = useAppConfig();
  if (!kitchenEnabled || !features.pos) return <Navigate to="/" replace />;
  return <>{children}</>;
}

function GymGated({ children }: { children: ReactNode }) {
  const { rubroDef } = useAppConfig();
  if (rubroDef.id !== "gimnasio") return <Navigate to="/" replace />;
  return <>{children}</>;
}

function ProGated({ module, children }: { module: ProModuleKey; children: ReactNode }) {
  const { isProModuleActive } = useAppConfig();
  return isProModuleActive(module) ? <>{children}</> : <Navigate to="/" replace />;
}

/** Gate por entitlement de plan (no solo sidebar). Deep-link sin derecho → upsell. */
function PlanEntitlementGated({
  entitlement,
  title,
  children,
}: {
  entitlement: PlanEntitlementKey | PlanEntitlementKey[];
  title: string;
  children: ReactNode;
}) {
  const entitlements = usePlanEntitlements();
  const keys = Array.isArray(entitlement) ? entitlement : [entitlement];
  const blocked = keys.find((k) => !entitlements[k]);
  if (blocked) {
    return (
      <PageContent>
        <PageHeader title={title} />
        <PlanUpsellNotice feature={blocked} />
      </PageContent>
    );
  }
  return <>{children}</>;
}

function Shell() {
  const { loading } = useAppConfig();
  useEffect(() => {
    startPhoneSaleBridge();
    startPhoneBookingBridge();
    startPhoneWorkshopBridge();
  }, []);
  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center text-ink-muted">Cargando...</div>
    );
  }
  return (
    <HashRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="sesion" element={<Navigate to="/login" replace />} />
            <Route path="pos" element={<Gated feature="pos"><POS /></Gated>} />
            <Route path="mesas" element={<TablesGated><Tables /></TablesGated>} />
            <Route path="cocina" element={<KitchenGated><Kitchen /></KitchenGated>} />
          <Route path="ventas" element={<Gated feature="pos"><Sales /></Gated>} />
          <Route path="productos" element={<Gated feature="products"><Products /></Gated>} />
          <Route path="stock" element={<StockGated><Stock /></StockGated>} />
          <Route
            path="cambios"
            element={
              <GarmentExchangeGated>
                <GarmentExchange />
              </GarmentExchangeGated>
            }
          />
          <Route
            path="acopio"
            element={
              <AcopioGated>
                <Acopio />
              </AcopioGated>
            }
          />
          <Route
            path="proveedores"
            element={
              <SuppliersGated>
                <PlanEntitlementGated entitlement="suppliers" title="Proveedores">
                  <Suppliers />
                </PlanEntitlementGated>
              </SuppliersGated>
            }
          />
          <Route path="clientes" element={<Gated feature="customers"><Customers /></Gated>} />
          <Route path="planes-gym" element={<GymGated><GymPlans /></GymGated>} />
          <Route path="membresias" element={<GymGated><GymMemberships /></GymGated>} />
          <Route path="clases-gym" element={<GymGated><GymClasses /></GymGated>} />
          <Route path="profesores-gym" element={<GymGated><GymProfessors /></GymGated>} />
          <Route path="obras-sociales" element={<Gated feature="customers"><InsuranceDirectory /></Gated>} />
          <Route
            path="reportes"
            element={
              <Gated feature="reports">
                <PlanEntitlementGated entitlement="reportsFull" title="Reportes">
                  <Reports />
                </PlanEntitlementGated>
              </Gated>
            }
          />
          <Route
            path="asistente"
            element={
              <Gated feature="reports">
                <PlanEntitlementGated entitlement={["businessIntelligence", "reportsFull"]} title="Sugerencias">
                  <BusinessIntelligence />
                </PlanEntitlementGated>
              </Gated>
            }
          />
          <Route path="comisiones" element={<CommissionsGated><Commissions /></CommissionsGated>} />
          <Route
            path="comisiones-mozos"
            element={
              <WaiterCommissionsGated>
                <WaiterCommissions />
              </WaiterCommissionsGated>
            }
          />
          <Route path="celulares" element={<PhoneStoreGated><PhoneStore /></PhoneStoreGated>} />
          <Route path="facturacion" element={<Gated feature="invoicing"><Invoicing /></Gated>} />
          <Route path="caja" element={<CashSession />} />
          <Route
            path="cheques"
            element={
              <ChecksGated>
                <Checks />
              </ChecksGated>
            }
          />
          <Route
            path="gastos"
            element={
              <ExpensesGated>
                <PlanEntitlementGated entitlement="expenses" title="Gastos">
                  <Expenses />
                </PlanEntitlementGated>
              </ExpensesGated>
            }
          />
          <Route
            path="tesoreria"
            element={
              <ExpensesGated>
                <PlanEntitlementGated entitlement="treasury" title="Tesorería">
                  <Treasury />
                </PlanEntitlementGated>
              </ExpensesGated>
            }
          />
          <Route path="ayuda" element={<Help />} />
          <Route path="empleados" element={<Employees />} />
          <Route
            path="auditoria"
            element={
              <PlanEntitlementGated entitlement="auditLog" title="Historial">
                <AuditLog />
              </PlanEntitlementGated>
            }
          />
          <Route path="admin" element={<Admin />} />
          <Route
            path="presupuestos"
            element={
              <ProGated module="quotes">
                <Quotes />
              </ProGated>
            }
          />
          <Route
            path="presupuestos/nuevo"
            element={
              <ProGated module="quotes">
                <QuoteEditor />
              </ProGated>
            }
          />
          <Route
            path="presupuestos/:id"
            element={
              <ProGated module="quotes">
                <QuoteEditor />
              </ProGated>
            }
          />
          <Route
            path="turnos"
            element={
              <ProGated module="appointments">
                <Appointments />
              </ProGated>
            }
          />
          <Route
            path="agenda-profesional"
            element={
              <ProGated module="appointments">
                <ProfessionalAgenda />
              </ProGated>
            }
          />
          <Route
            path="turnos/nuevo"
            element={
              <ProGated module="appointments">
                <AppointmentEditor />
              </ProGated>
            }
          />
          <Route
            path="turnos/:id"
            element={
              <ProGated module="appointments">
                <AppointmentEditor />
              </ProGated>
            }
          />
          <Route
            path="remitos"
            element={
              <ProGated module="delivery_notes">
                <DeliveryNotes />
              </ProGated>
            }
          />
          <Route
            path="remitos/nuevo"
            element={
              <ProGated module="delivery_notes">
                <DeliveryNoteEditor />
              </ProGated>
            }
          />
          <Route
            path="remitos/:id"
            element={
              <ProGated module="delivery_notes">
                <DeliveryNoteEditor />
              </ProGated>
            }
          />
          <Route
            path="ordenes"
            element={
              <ProGated module="service_orders">
                <ServiceOrders />
              </ProGated>
            }
          />
          <Route
            path="ordenes/nuevo"
            element={
              <ProGated module="service_orders">
                <ServiceOrderEditor />
              </ProGated>
            }
          />
          <Route
            path="ordenes/:id"
            element={
              <ProGated module="service_orders">
                <ServiceOrderEditor />
              </ProGated>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}

export default function App() {
  return (
    <LicenseProvider>
      <WelcomeProvider>
        <LicenseGate>
          <UserNoticeHost />
          <SavedFlashHost />
          <AppConfigProvider>
            <LicenseRubroSync />
            <Shell />
          </AppConfigProvider>
        </LicenseGate>
      </WelcomeProvider>
    </LicenseProvider>
  );
}
