import { createRoot } from "react-dom/client";
import WorkshopChecklistPanel from "../../../src/components/WorkshopChecklistPanel";
import { emptyWorkshopChecklist, type WorkshopChecklist } from "../../../src/lib/workshopChecklist";
import "../../../src/index.css";

const demo: WorkshopChecklist = {
  ...emptyWorkshopChecklist(),
  pct: {
    amortiguadores_del: 75,
    amortiguadores_tras: 50,
    discos_freno: 40,
    pastillas_freno: 25,
  },
  bad: { pastillas_freno: true },
  text: {
    resortes: "Revisar",
    ruleman_del: "OK",
    aceite_motor: "oscuro",
    aceite_transmision: "negro",
    abs: "Testigo",
    neumaticos: "Mal",
  },
  components: { rotulas: true, bieletas: true, precaps: true },
  toggles: { presion_aceite: true, check_engine: true },
  motivo: "Ruido en frenos delanteros y testigo ABS encendido.",
};

createRoot(document.getElementById("root")!).render(
  <WorkshopChecklistPanel value={demo} onChange={() => {}} />,
);