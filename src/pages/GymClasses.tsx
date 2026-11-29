import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarPlus, Check, Search, UserX, X } from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  DataTableShell,
  EmptyState,
  Input,
  Modal,
  NumericInput,
  PageContent,
  PageHeader,
  Select,
} from "../components/ui";
import {
  bookClassSession,
  cancelClassBooking,
  createClassSession,
  deleteClassSession,
  listClassBookings,
  listClassSessions,
  markClassBookingAttended,
  markClassBookingNoShow,
  searchGymCustomers,
  updateClassSession,
  type ClassBooking,
  type ClassBookingStatus,
  type ClassSession,
} from "../db/gym";
import { listWorkshopResources } from "../db/workshopResources";
import { formatTime, todayYmd } from "../lib/format";
import { confirmAction } from "../lib/confirm";
import { showUserError, showUserSuccess } from "../lib/notice";
import type { WorkshopResource } from "../types";

const STATUS_LABEL: Record<ClassBookingStatus, string> = {
  booked: "Reservado",
  cancelled: "Cancelado",
  attended: "Asistió",
  no_show: "No vino",
};

type SessionForm = {
  title: string;
  professional_id: string;
  day: string;
  startTime: string;
  endTime: string;
  capacity: number;
  room: string;
};

const EMPTY_FORM = (): SessionForm => ({
  title: "",
  professional_id: "",
  day: todayYmd(),
  startTime: "09:00",
  endTime: "10:00",
  capacity: 12,
  room: "",
});

function toDatetime(day: string, time: string): string {
  const t = time.length === 5 ? `${time}:00` : time;
  return `${day} ${t}`;
}

function fromSession(s: ClassSession): SessionForm {
  return {
    title: s.title,
    professional_id: s.professional_id != null ? String(s.professional_id) : "",
    day: s.starts_at.slice(0, 10),
    startTime: s.starts_at.slice(11, 16),
    endTime: s.ends_at.slice(11, 16),
    capacity: s.capacity,
    room: s.room ?? "",
  };
}

function occupancyTone(booked: number, capacity: number): string {
  if (booked >= capacity) return "bg-[var(--color-danger-bg)] text-[var(--color-danger)]";
  if (booked / capacity >= 0.8) return "bg-[var(--color-warning-bg)] text-[var(--color-warning)]";
  return "bg-[var(--color-success-bg)] text-[var(--color-success)]";
}

export default function GymClasses() {
  const [day, setDay] = useState(todayYmd);
  const [sessions, setSessions] = useState<ClassSession[]>([]);
  const [profes, setProfes] = useState<WorkshopResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ClassSession | null>(null);
  const [form, setForm] = useState<SessionForm>(EMPTY_FORM);

  const [detail, setDetail] = useState<ClassSession | null>(null);
  const [bookings, setBookings] = useState<ClassBooking[]>([]);
  const [memberQuery, setMemberQuery] = useState("");
  const [memberHits, setMemberHits] = useState<
    { id: number; name: string; document: string | null }[]
  >([]);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const [list, resources] = await Promise.all([
        listClassSessions({ day }),
        listWorkshopResources(),
      ]);
      setSessions(list);
      setProfes(resources);
      setDetail((prev) => {
        if (!prev) return null;
        return list.find((s) => s.id === prev.id) ?? null;
      });
    } catch (e) {
      showUserError(e);
    } finally {
      setLoading(false);
    }
  }, [day]);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    if (!detail) {
      setBookings([]);
      return;
    }
    listClassBookings(detail.id)
      .then(setBookings)
      .catch((e) => {
        showUserError(e);
        setBookings([]);
      });
  }, [detail?.id, sessions]);

  useEffect(() => {
    const q = memberQuery.trim();
    if (q.length < 1) {
      setMemberHits([]);
      return;
    }
    const t = window.setTimeout(() => {
      searchGymCustomers(q)
        .then(setMemberHits)
        .catch(() => setMemberHits([]));
    }, 220);
    return () => window.clearTimeout(t);
  }, [memberQuery]);

  const dayLabel = useMemo(() => {
    const [y, m, d] = day.split("-");
    return `${d}/${m}/${y}`;
  }, [day]);

  function openNew() {
    setEditing(null);
    setForm({ ...EMPTY_FORM(), day });
    setFormOpen(true);
  }

  function openEdit(s: ClassSession) {
    setEditing(s);
    setForm(fromSession(s));
    setFormOpen(true);
  }

  async function openDetail(s: ClassSession) {
    setDetail(s);
    setMemberQuery("");
    setMemberHits([]);
    try {
      setBookings(await listClassBookings(s.id));
    } catch (e) {
      showUserError(e);
      setBookings([]);
    }
  }

  async function saveSession() {
    try {
      const input = {
        title: form.title,
        professional_id: form.professional_id ? Number(form.professional_id) : null,
        starts_at: toDatetime(form.day, form.startTime),
        ends_at: toDatetime(form.day, form.endTime),
        capacity: form.capacity,
        room: form.room,
      };
      if (editing) {
        await updateClassSession(editing.id, input);
        showUserSuccess("Clase actualizada");
      } else {
        await createClassSession(input);
        showUserSuccess("Clase agendada");
      }
      setFormOpen(false);
      await reload();
    } catch (e) {
      showUserError(e);
    }
  }

  async function removeSession(s: ClassSession) {
    const ok = await confirmAction({
      title: "¿Borrar esta clase?",
      message: `${s.title} · ${formatTime(s.starts_at)}. Solo si no hay reservas activas.`,
      confirmLabel: "Borrar",
      variant: "danger",
    });
    if (!ok) return;
    try {
      await deleteClassSession(s.id);
      showUserSuccess("Clase borrada");
      if (detail?.id === s.id) {
        setDetail(null);
        setBookings([]);
      }
      await reload();
    } catch (e) {
      showUserError(e);
    }
  }

  async function bookMember(customerId: number, name: string) {
    if (!detail) return;
    try {
      await bookClassSession({ sessionId: detail.id, customerId });
      showUserSuccess(`Reservado: ${name}`);
      setMemberQuery("");
      setMemberHits([]);
      setBookings(await listClassBookings(detail.id));
      await reload();
    } catch (e) {
      showUserError(e);
    }
  }

  async function onCancelBooking(b: ClassBooking) {
    try {
      await cancelClassBooking(b.id);
      showUserSuccess("Reserva cancelada");
      if (detail) setBookings(await listClassBookings(detail.id));
      await reload();
    } catch (e) {
      showUserError(e);
    }
  }

  async function onAttend(b: ClassBooking) {
    try {
      await markClassBookingAttended(b.id);
      showUserSuccess("Asistencia marcada");
      if (detail) setBookings(await listClassBookings(detail.id));
      await reload();
    } catch (e) {
      showUserError(e);
    }
  }

  async function onNoShow(b: ClassBooking) {
    try {
      await markClassBookingNoShow(b.id);
      showUserSuccess("Marcado como no vino");
      if (detail) setBookings(await listClassBookings(detail.id));
      await reload();
    } catch (e) {
      showUserError(e);
    }
  }

  return (
    <PageContent>
      <PageHeader
        title="Clases"
        subtitle="Sesiones, cupo y reservas. El crédito de pack se descuenta al asistir."
        actions={
          <Button type="button" onClick={openNew}>
            <CalendarPlus size={18} aria-hidden />
            Nueva sesión
          </Button>
        }
      />

      <div className="mb-4 flex min-w-0 flex-wrap items-end gap-3">
        <label className="min-w-0">
          <span className="mb-1 block text-sm text-ink-muted">Día</span>
          <Input
            type="date"
            value={day}
            onChange={(e) => setDay(e.target.value)}
            className="w-auto"
          />
        </label>
        <Button type="button" variant="secondary" onClick={() => setDay(todayYmd())}>
          Hoy
        </Button>
      </div>

      {loading && sessions.length === 0 ? (
        <p className="text-sm text-ink-muted">Cargando…</p>
      ) : sessions.length === 0 ? (
        <EmptyState
          title={`Sin clases el ${dayLabel}`}
          description="Agendá una sesión para empezar a tomar reservas."
          action={
            <Button type="button" onClick={openNew}>
              Nueva sesión
            </Button>
          }
        />
      ) : (
        <DataTableShell>
          <table className="data-table w-full min-w-0 text-left text-sm">
            <thead>
              <tr>
                <th>Horario</th>
                <th>Clase</th>
                <th>Profe</th>
                <th>Cupo</th>
                <th className="col-actions">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((s) => {
                const booked = Number(s.booked_count ?? 0);
                return (
                  <tr key={s.id}>
                    <td className="tabular-nums whitespace-nowrap">
                      {formatTime(s.starts_at)}–{formatTime(s.ends_at)}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="min-w-0 text-left font-medium text-brand-700 hover:underline"
                        onClick={() => void openDetail(s)}
                      >
                        <span className="line-clamp-2">{s.title}</span>
                      </button>
                      {s.room ? (
                        <p className="truncate text-xs text-ink-muted">{s.room}</p>
                      ) : null}
                    </td>
                    <td className="truncate">{s.professional_name || "—"}</td>
                    <td>
                      <span
                        className={`inline-flex rounded-lg px-2 py-0.5 text-xs font-semibold tabular-nums ${occupancyTone(booked, s.capacity)}`}
                      >
                        {booked}/{s.capacity}
                      </span>
                    </td>
                    <td data-actions>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          onClick={() => void openDetail(s)}
                        >
                          Reservas
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => openEdit(s)}
                        >
                          Editar
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => void removeSession(s)}
                        >
                          Borrar
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </DataTableShell>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? "Editar sesión" : "Nueva sesión"}
      >
        <div className="grid min-w-0 gap-3">
          <label className="min-w-0">
            <span className="mb-1 block text-sm text-ink-muted">Nombre *</span>
            <Input
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="Ej. Yoga, Funcional, Spinning"
            />
          </label>
          <div className="grid min-w-0 gap-3 sm:grid-cols-3">
            <label className="min-w-0">
              <span className="mb-1 block text-sm text-ink-muted">Día</span>
              <Input
                type="date"
                value={form.day}
                onChange={(e) => setForm((f) => ({ ...f, day: e.target.value }))}
              />
            </label>
            <label className="min-w-0">
              <span className="mb-1 block text-sm text-ink-muted">Desde</span>
              <Input
                type="time"
                value={form.startTime}
                onChange={(e) => setForm((f) => ({ ...f, startTime: e.target.value }))}
              />
            </label>
            <label className="min-w-0">
              <span className="mb-1 block text-sm text-ink-muted">Hasta</span>
              <Input
                type="time"
                value={form.endTime}
                onChange={(e) => setForm((f) => ({ ...f, endTime: e.target.value }))}
              />
            </label>
          </div>
          <div className="grid min-w-0 gap-3 sm:grid-cols-2">
            <label className="min-w-0">
              <span className="mb-1 block text-sm text-ink-muted">Cupo *</span>
              <NumericInput
                value={form.capacity}
                onChange={(n) => setForm((f) => ({ ...f, capacity: n || 1 }))}
                min={1}
              />
            </label>
            <label className="min-w-0">
              <span className="mb-1 block text-sm text-ink-muted">Sala / espacio</span>
              <Input
                value={form.room}
                onChange={(e) => setForm((f) => ({ ...f, room: e.target.value }))}
                placeholder="Ej. Salón 1"
              />
            </label>
          </div>
          <label className="min-w-0">
            <span className="mb-1 block text-sm text-ink-muted">Profesor</span>
            <Select
              value={form.professional_id}
              onChange={(e) => setForm((f) => ({ ...f, professional_id: e.target.value }))}
            >
              <option value="">Sin asignar</option>
              {profes.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </label>
          {profes.length === 0 ? (
            <Alert variant="info">
              Todavía no hay profesores. Cargalos en Profesores y después asignalos acá.
            </Alert>
          ) : null}
          <div className="mt-2 flex flex-wrap justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setFormOpen(false)}>
              Cancelar
            </Button>
            <Button type="button" onClick={() => void saveSession()}>
              Guardar
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={!!detail}
        onClose={() => {
          setDetail(null);
          setBookings([]);
        }}
        title={detail ? detail.title : "Reservas"}
        wide
      >
        {detail ? (
          <div className="grid min-w-0 gap-4">
            <div className="flex min-w-0 flex-wrap items-center gap-2 text-sm text-ink-muted">
              <span className="tabular-nums">
                {formatTime(detail.starts_at)}–{formatTime(detail.ends_at)}
              </span>
              <span aria-hidden>·</span>
              <span
                className={`rounded-lg px-2 py-0.5 text-xs font-semibold tabular-nums ${occupancyTone(Number(detail.booked_count ?? 0), detail.capacity)}`}
              >
                {Number(detail.booked_count ?? 0)}/{detail.capacity} cupo
              </span>
              {detail.professional_name ? (
                <>
                  <span aria-hidden>·</span>
                  <span className="truncate">{detail.professional_name}</span>
                </>
              ) : null}
              {detail.room ? (
                <>
                  <span aria-hidden>·</span>
                  <span className="truncate">{detail.room}</span>
                </>
              ) : null}
            </div>

            <div className="min-w-0">
              <label className="mb-1 flex items-center gap-2 text-sm font-medium text-ink">
                <Search size={16} aria-hidden />
                Anotar socio
              </label>
              <Input
                value={memberQuery}
                onChange={(e) => setMemberQuery(e.target.value)}
                placeholder="Nombre, DNI o código QR…"
                autoComplete="off"
              />
              {memberHits.length > 0 ? (
                <ul className="mt-1 max-h-40 overflow-y-auto rounded-xl border border-[var(--color-panel-border)] bg-[var(--color-panel)]">
                  {memberHits.map((h) => (
                    <li key={h.id}>
                      <button
                        type="button"
                        className="flex w-full min-w-0 items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-[var(--color-input-bg)]"
                        onClick={() => void bookMember(h.id, h.name)}
                      >
                        <span className="min-w-0 truncate font-medium text-ink">{h.name}</span>
                        {h.document ? (
                          <span className="shrink-0 text-xs text-ink-muted">{h.document}</span>
                        ) : null}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>

            {bookings.length === 0 ? (
              <p className="text-sm text-ink-muted">Todavía no hay reservas en esta clase.</p>
            ) : (
              <ul className="divide-y divide-[var(--color-panel-border)] overflow-hidden rounded-2xl border border-[var(--color-panel-border)]">
                {bookings.map((b) => (
                  <li
                    key={b.id}
                    className="flex min-w-0 flex-wrap items-center gap-2 px-3 py-2.5 sm:flex-nowrap"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-ink">{b.customer_name}</p>
                      {b.customer_document ? (
                        <p className="truncate text-xs text-ink-muted">{b.customer_document}</p>
                      ) : null}
                    </div>
                    <Badge
                      variant={
                        b.status === "attended"
                          ? "success"
                          : b.status === "booked"
                            ? "info"
                            : b.status === "no_show"
                              ? "warning"
                              : "neutral"
                      }
                    >
                      {STATUS_LABEL[b.status]}
                    </Badge>
                    {b.status === "booked" ? (
                      <div className="flex flex-wrap gap-1">
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          onClick={() => void onAttend(b)}
                          aria-label={`Marcar asistencia de ${b.customer_name}`}
                        >
                          <Check size={14} aria-hidden />
                          Asistió
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => void onNoShow(b)}
                          aria-label={`Marcar no vino ${b.customer_name}`}
                        >
                          <UserX size={14} aria-hidden />
                          No vino
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => void onCancelBooking(b)}
                          aria-label={`Cancelar reserva de ${b.customer_name}`}
                        >
                          <X size={14} aria-hidden />
                          Cancelar
                        </Button>
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
            <Alert variant="info">
              En packs de clases, el crédito se descuenta al tocar «Asistió», no al reservar.
            </Alert>
          </div>
        ) : null}
      </Modal>
    </PageContent>
  );
}
