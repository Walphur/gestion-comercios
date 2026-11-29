import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, UserX } from "lucide-react";
import {
  Badge,
  Button,
  DataTableShell,
  EmptyState,
  FormActions,
  IconButton,
  Input,
  Modal,
  PageContent,
  PageHeader,
} from "../components/ui";
import { confirmAction } from "../lib/confirm";
import { showUserError, showUserSuccess } from "../lib/notice";
import {
  activateWorkshopResource,
  createWorkshopResource,
  deactivateWorkshopResource,
  listAllWorkshopResources,
  updateWorkshopResource,
} from "../db/workshopResources";
import type { WorkshopResource, WorkshopResourceInput } from "../types";

const emptyForm = (): WorkshopResourceInput => ({
  name: "",
  notes: "",
  sort_order: 0,
});

export default function GymProfessors() {
  const [items, setItems] = useState<WorkshopResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<WorkshopResource | null>(null);
  const [form, setForm] = useState<WorkshopResourceInput>(emptyForm);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await listAllWorkshopResources());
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
    setForm(emptyForm());
    setModalOpen(true);
  }

  function openEdit(item: WorkshopResource) {
    setEditing(item);
    setForm({
      name: item.name,
      notes: item.notes ?? "",
      sort_order: item.sort_order,
    });
    setModalOpen(true);
  }

  async function save() {
    try {
      if (editing) {
        await updateWorkshopResource(editing.id, form);
        if (!editing.active) await activateWorkshopResource(editing.id);
        showUserSuccess(editing.active ? "Profesor actualizado" : "Profesor reactivado");
      } else {
        await createWorkshopResource(form);
        showUserSuccess("Profesor cargado");
      }
      setModalOpen(false);
      await reload();
    } catch (e) {
      showUserError(e);
    }
  }

  async function deactivate(item: WorkshopResource) {
    const ok = await confirmAction({
      title: "Desactivar profesor",
      message: `¿Desactivar a ${item.name}? Seguirán las clases ya asignadas.`,
      confirmLabel: "Desactivar",
      variant: "danger",
    });
    if (!ok) return;
    try {
      await deactivateWorkshopResource(item.id);
      showUserSuccess("Profesor desactivado");
      await reload();
    } catch (e) {
      showUserError(e);
    }
  }

  const active = items.filter((i) => i.active);
  const inactive = items.filter((i) => !i.active);

  return (
    <PageContent>
      <PageHeader
        title="Profesores"
        subtitle="Quién da las clases. Los asignás al agendar cada sesión."
        actions={
          <Button type="button" onClick={openNew}>
            <Plus size={18} aria-hidden />
            Nuevo profesor
          </Button>
        }
      />

      {loading && items.length === 0 ? (
        <p className="text-sm text-ink-muted">Cargando…</p>
      ) : active.length === 0 ? (
        <EmptyState
          title="Todavía no hay profesores"
          description="Cargá a quien da las clases para poder asignarlos en Clases."
          action={
            <Button type="button" onClick={openNew}>
              Nuevo profesor
            </Button>
          }
        />
      ) : (
        <DataTableShell>
          <table className="data-table w-full min-w-0 text-left text-sm">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Notas</th>
                <th>Estado</th>
                <th className="col-actions">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {active.map((item) => (
                <tr key={item.id}>
                  <td className="font-medium">{item.name}</td>
                  <td className="truncate text-ink-muted">{item.notes || "—"}</td>
                  <td>
                    <Badge variant="success">Activo</Badge>
                  </td>
                  <td data-actions>
                    <div className="flex gap-1">
                      <IconButton label="Editar" onClick={() => openEdit(item)}>
                        <Pencil size={16} />
                      </IconButton>
                      <IconButton
                        label="Desactivar"
                        variant="danger"
                        onClick={() => void deactivate(item)}
                      >
                        <UserX size={16} />
                      </IconButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </DataTableShell>
      )}

      {inactive.length > 0 ? (
        <div className="mt-8 min-w-0">
          <h2 className="mb-2 font-display text-base font-semibold text-ink">Inactivos</h2>
          <ul className="divide-y divide-[var(--color-panel-border)] overflow-hidden rounded-2xl border border-[var(--color-panel-border)] bg-[var(--color-panel)]">
            {inactive.map((item) => (
              <li key={item.id} className="flex min-w-0 items-center gap-3 px-4 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-ink-muted">{item.name}</p>
                </div>
                <Button type="button" size="sm" variant="ghost" onClick={() => openEdit(item)}>
                  Reactivar / editar
                </Button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Editar profesor" : "Nuevo profesor"}
      >
        <div className="grid min-w-0 gap-3">
          <Input
            label="Nombre *"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            placeholder="Ej. Ana, Carlos"
          />
          <Input
            label="Notas"
            value={form.notes ?? ""}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            placeholder="Especialidad, turnos…"
          />
          {editing && !editing.active ? (
            <p className="text-sm text-ink-muted">Al guardar, el profesor vuelve a quedar activo.</p>
          ) : null}
          <FormActions>
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="button" onClick={() => void save()}>
              Guardar
            </Button>
          </FormActions>
        </div>
      </Modal>
    </PageContent>
  );
}
