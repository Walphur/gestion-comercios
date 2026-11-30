import { useCallback, useEffect, useState } from "react";
import { Dumbbell, Plus } from "lucide-react";
import {
  Alert,
  Button,
  DataTableShell,
  EmptyState,
  Input,
  Modal,
  NumericInput,
  PageContent,
  PageHeader,
  Select,
  Switch,
} from "../components/ui";
import GymDemoSeedButton from "../components/GymDemoSeedButton";
import { useAppConfig } from "../context/AppConfig";
import {
  createMembershipPlan,
  listMembershipPlans,
  setMembershipPlanActive,
  updateMembershipPlan,
  type MembershipPlan,
  type MembershipPlanKind,
} from "../db/gym";
import { formatMoney } from "../lib/format";
import { showFlash, showUserError } from "../lib/notice";

const KIND_LABEL: Record<MembershipPlanKind, string> = {
  mensual: "Mensual",
  semanal: "Semanal",
  diario: "Diario",
  pack: "Pack de clases",
};

type FormState = {
  name: string;
  kind: MembershipPlanKind;
  price: number;
  duration_days: number;
  class_credits: number;
  active: boolean;
};

const EMPTY: FormState = {
  name: "",
  kind: "mensual",
  price: 0,
  duration_days: 30,
  class_credits: 8,
  active: true,
};

function fromPlan(p: MembershipPlan): FormState {
  return {
    name: p.name,
    kind: p.kind,
    price: p.price,
    duration_days: p.duration_days ?? (p.kind === "pack" ? 0 : 30),
    class_credits: p.class_credits ?? 0,
    active: !!p.active,
  };
}

export default function GymPlans() {
  const { currency } = useAppConfig();
  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<MembershipPlan | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      setPlans(await listMembershipPlans());
    } catch (e) {
      showUserError(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  function openNew() {
    setEditing(null);
    setForm(EMPTY);
    setOpen(true);
  }

  function openEdit(p: MembershipPlan) {
    setEditing(p);
    setForm(fromPlan(p));
    setOpen(true);
  }

  function onKindChange(kind: MembershipPlanKind) {
    setForm((f) => ({
      ...f,
      kind,
      duration_days:
        kind === "mensual" ? 30 : kind === "semanal" ? 7 : kind === "diario" ? 1 : f.duration_days,
    }));
  }

  async function save() {
    try {
      const input = {
        name: form.name,
        kind: form.kind,
        price: form.price,
        duration_days: form.kind === "pack" && form.duration_days <= 0 ? null : form.duration_days,
        class_credits: form.kind === "pack" ? form.class_credits : null,
        active: form.active,
      };
      if (editing) {
        await updateMembershipPlan(editing.id, input);
        showFlash({ message: "Plan actualizado" });
      } else {
        await createMembershipPlan(input);
        showFlash({ message: "Plan creado" });
      }
      setOpen(false);
      await reload();
    } catch (e) {
      showUserError(e);
    }
  }

  async function toggleActive(p: MembershipPlan) {
    try {
      await setMembershipPlanActive(p.id, !p.active);
      await reload();
    } catch (e) {
      showUserError(e);
    }
  }

  return (
    <>
      <PageHeader
        title="Planes"
        subtitle="Membresías del gimnasio: mensual, semanal, diario o pack de clases"
        actions={
          <Button onClick={openNew}>
            <Plus size={18} aria-hidden />
            Nuevo plan
          </Button>
        }
      />
      <PageContent>
        {loading ? (
          <p className="text-sm text-ink-muted">Cargando…</p>
        ) : plans.length === 0 ? (
          <EmptyState
            icon={Dumbbell}
            title="Todavía no hay planes"
            description="Creá el plan mensual o un pack de clases para empezar a matricular socios. O cargá ejemplos del gimnasio."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button onClick={openNew}>
                  <Plus size={18} aria-hidden />
                  Crear plan
                </Button>
                <GymDemoSeedButton onSeeded={() => void reload()} />
              </div>
            }
          />
        ) : (
          <DataTableShell>
            <table className="data-table w-full min-w-0">
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Tipo</th>
                  <th>Precio</th>
                  <th>Vigencia / créditos</th>
                  <th>Estado</th>
                  <th className="col-actions">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {plans.map((p) => (
                  <tr key={p.id}>
                    <td data-label="Nombre" className="font-medium">
                      {p.name}
                    </td>
                    <td data-label="Tipo">{KIND_LABEL[p.kind]}</td>
                    <td data-label="Precio" className="tabular-nums">
                      {formatMoney(p.price, currency)}
                    </td>
                    <td data-label="Vigencia / créditos">
                      {p.kind === "pack"
                        ? `${p.class_credits ?? 0} clases${
                            p.duration_days ? ` · ${p.duration_days} días` : ""
                          }`
                        : `${p.duration_days ?? "—"} días`}
                    </td>
                    <td data-label="Estado">{p.active ? "Activo" : "Inactivo"}</td>
                    <td data-label="Acciones" className="col-actions">
                      <div className="flex flex-wrap gap-2">
                        <Button size="sm" variant="secondary" onClick={() => openEdit(p)}>
                          Editar
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => void toggleActive(p)}>
                          {p.active ? "Desactivar" : "Activar"}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </DataTableShell>
        )}
      </PageContent>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "Editar plan" : "Nuevo plan"}
        size="form"
      >
        <div className="space-y-4">
          <Input
            label="Nombre"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            placeholder="Ej: Mensual libre, Pack 8 clases"
          />
          <Select
            label="Tipo"
            value={form.kind}
            onChange={(e) => onKindChange(e.target.value as MembershipPlanKind)}
          >
            {(Object.keys(KIND_LABEL) as MembershipPlanKind[]).map((k) => (
              <option key={k} value={k}>
                {KIND_LABEL[k]}
              </option>
            ))}
          </Select>
          <NumericInput
            label={`Precio (${currency})`}
            value={form.price}
            onChange={(v) => setForm((f) => ({ ...f, price: v }))}
            min={0}
          />
          {form.kind === "pack" ? (
            <>
              <NumericInput
                label="Créditos de clase"
                value={form.class_credits}
                onChange={(v) => setForm((f) => ({ ...f, class_credits: v }))}
                min={1}
              />
              <NumericInput
                label="Vencimiento opcional (días)"
                value={form.duration_days}
                onChange={(v) => setForm((f) => ({ ...f, duration_days: v }))}
                min={0}
                hint="Dejá 0 si el pack no vence por fecha."
              />
              <Alert variant="info">
                El crédito se descuenta al marcar asistencia a la clase, no al reservar.
              </Alert>
            </>
          ) : (
            <NumericInput
              label="Días de vigencia"
              value={form.duration_days}
              onChange={(v) => setForm((f) => ({ ...f, duration_days: v }))}
              min={1}
            />
          )}
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-ink">Plan activo</span>
            <Switch
              checked={form.active}
              onChange={(on) => setForm((f) => ({ ...f, active: on }))}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={() => save()}>Guardar</Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
