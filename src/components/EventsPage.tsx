import React, { useState, useMemo } from 'react';
import {
  CalendarDays,
  MapPin,
  Users,
  HeartHandshake,
  CheckCircle2,
  Clock,
  Pencil,
  Trash2,
  X,
  Plus,
} from 'lucide-react';
import { ChurchEvent, EVENT_TYPES, EventStatus, EventType } from '../types/church';
import { formatDateAO, formatKz, generateId } from '../utils/formatters';

interface EventsPageProps {
  events: ChurchEvent[];
  canManage?: boolean;
  onAddEvent: (evt: ChurchEvent) => void;
  onUpdateEvent: (evt: ChurchEvent) => void;
  onDeleteEvent: (id: string) => void;
  openCreateTrigger: number;
}

const EMPTY_EVENT: Omit<ChurchEvent, 'id'> = {
  title: '',
  type: 'Culto Dominical',
  date: new Date().toISOString().slice(0, 10),
  time: '08:30',
  location: 'Templo Sede',
  preacher: '',
  theme: '',
  status: 'Agendado',
  attendanceAdults: 0,
  attendanceChildren: 0,
  visitors: 0,
  decisions: 0,
  offeringAmount: 0,
  notes: '',
};

export const EventsPage: React.FC<EventsPageProps> = ({
  events,
  canManage = true,
  onAddEvent,
  onUpdateEvent,
  onDeleteEvent,
  openCreateTrigger,
}) => {
  const [statusFilter, setStatusFilter] = useState<'Todos' | EventStatus>('Todos');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<ChurchEvent | null>(null);
  const [form, setForm] = useState<Omit<ChurchEvent, 'id'>>(EMPTY_EVENT);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  React.useEffect(() => {
    if (openCreateTrigger > 0 && canManage) {
      openCreateModal();
    }
  }, [openCreateTrigger, canManage]);

  const stats = useMemo(() => {
    const realized = events.filter((e) => e.status === 'Realizado');
    const scheduled = events.filter((e) => e.status === 'Agendado');
    const totalAttendance = realized.reduce(
      (acc, e) => acc + e.attendanceAdults + e.attendanceChildren,
      0
    );
    const avgAttendance = realized.length > 0 ? Math.round(totalAttendance / realized.length) : 0;
    const totalDecisions = realized.reduce((acc, e) => acc + e.decisions, 0);
    return {
      total: events.length,
      realizedCount: realized.length,
      scheduledCount: scheduled.length,
      avgAttendance,
      totalDecisions,
    };
  }, [events]);

  const filteredEvents = useMemo(() => {
    return [...events]
      .filter((e) => (statusFilter === 'Todos' ? true : e.status === statusFilter))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [events, statusFilter]);

  function openCreateModal() {
    setEditingEvent(null);
    setForm(EMPTY_EVENT);
    setModalOpen(true);
  }

  function openEditModal(evt: ChurchEvent) {
    setEditingEvent(evt);
    const { id: _id, ...rest } = evt;
    setForm(rest);
    setModalOpen(true);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const payload: ChurchEvent = {
      id: editingEvent ? editingEvent.id : generateId('EVT'),
      ...form,
      attendanceAdults: Number(form.attendanceAdults) || 0,
      attendanceChildren: Number(form.attendanceChildren) || 0,
      visitors: Number(form.visitors) || 0,
      decisions: Number(form.decisions) || 0,
      offeringAmount: Number(form.offeringAmount) || 0,
    };
    if (editingEvent) {
      onUpdateEvent(payload);
    } else {
      onAddEvent(payload);
    }
    setModalOpen(false);
  }

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs font-medium text-slate-500">Eventos Realizados</span>
          <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {stats.realizedCount}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs font-medium text-slate-500">Agendados</span>
          <p className="mt-1 font-display text-2xl font-bold text-[#1666F5] tabular-nums">
            {stats.scheduledCount}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs font-medium text-slate-500">Média de Frequência</span>
          <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {stats.avgAttendance} pessoas
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs font-medium text-slate-500">Decisões / Conversões</span>
          <p className="mt-1 font-display text-2xl font-bold text-emerald-700 tabular-nums">
            {stats.totalDecisions}
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
          {(['Todos', 'Agendado', 'Realizado', 'Cancelado'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === st
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {st === 'Todos'
                ? `Todos (${events.length})`
                : st === 'Realizado'
                ? `Histórico (${stats.realizedCount})`
                : st === 'Agendado'
                ? `Agendados (${stats.scheduledCount})`
                : 'Cancelados'}
            </button>
          ))}
        </div>

        {canManage && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1666F5] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#0F54D6] whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            Registar Culto / Evento
          </button>
        )}
      </div>

      {/* Events List */}
      {filteredEvents.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
          <p className="text-sm font-medium text-slate-700">
            Nenhum evento registado para este filtro.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredEvents.map((evt) => {
            const totalPeople = evt.attendanceAdults + evt.attendanceChildren;
            return (
              <div
                key={evt.id}
                className="rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300"
              >
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-medium text-[#1666F5]">{evt.type}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatDateAO(evt.date)} às {evt.time}
                      </span>
                      <span aria-hidden="true">·</span>
                      {evt.status === 'Realizado' ? (
                        <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Realizado
                        </span>
                      ) : evt.status === 'Agendado' ? (
                        <span className="inline-flex items-center gap-1 font-medium text-amber-700">
                          <Clock className="h-3.5 w-3.5" />
                          Agendado
                        </span>
                      ) : (
                        <span className="font-medium text-red-700">Cancelado</span>
                      )}
                    </div>

                    <h3 className="font-display text-lg font-semibold text-slate-900">
                      {evt.title}
                    </h3>

                    <p className="text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1 mr-3">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        {evt.location}
                      </span>
                      <span>
                        Preletor: <strong className="font-medium text-slate-800">{evt.preacher}</strong>
                      </span>
                    </p>

                    {evt.theme && (
                      <p className="text-xs italic text-slate-600">Tema: “{evt.theme}”</p>
                    )}

                    {evt.notes && <p className="pt-1 text-xs text-slate-500">{evt.notes}</p>}
                  </div>

                  <div className="flex flex-col items-start gap-3 lg:items-end shrink-0">
                    {evt.status === 'Realizado' && (
                      <div className="grid grid-cols-2 gap-4 rounded-lg border border-slate-100 bg-slate-50 px-4 py-2.5 text-xs sm:flex sm:items-center sm:gap-5">
                        <div>
                          <span className="block text-slate-500">Assistência</span>
                          <span className="inline-flex items-center gap-1 font-mono font-semibold text-slate-900 tabular-nums">
                            <Users className="h-3.5 w-3.5 text-slate-400" />
                            {totalPeople} ({evt.visitors} visit.)
                          </span>
                        </div>
                        <div>
                          <span className="block text-slate-500">Decisões</span>
                          <span className="inline-flex items-center gap-1 font-mono font-semibold text-emerald-700 tabular-nums">
                            <HeartHandshake className="h-3.5 w-3.5" />
                            {evt.decisions}
                          </span>
                        </div>
                        <div>
                          <span className="block text-slate-500">Oferta</span>
                          <span className="font-mono font-semibold text-slate-900 tabular-nums">
                            {formatKz(evt.offeringAmount)}
                          </span>
                        </div>
                      </div>
                    )}

                    {canManage && (
                      <div className="flex items-center gap-2">
                        {evt.status === 'Agendado' && (
                          <button
                            type="button"
                            onClick={() => openEditModal({ ...evt, status: 'Realizado' })}
                            className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100 whitespace-nowrap"
                          >
                            Registar Realização & Frequência
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditModal(evt)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                          aria-label="Editar evento"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        {deleteConfirmId === evt.id ? (
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteEvent(evt.id);
                              setDeleteConfirmId(null);
                            }}
                            className="rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-red-700"
                          >
                            Confirmar
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setDeleteConfirmId(evt.id)}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                            aria-label="Apagar evento"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div className="flex items-center gap-2">
                <CalendarDays className="h-5 w-5 text-[#1666F5]" />
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  {editingEvent ? 'Editar Evento / Culto' : 'Registar Novo Evento / Culto'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 p-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Título do Evento / Culto *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="Ex: Culto de Santa Ceia de Dezembro"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Tipo *</label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value as EventType })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  >
                    {EVENT_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Data *</label>
                  <input
                    type="date"
                    required
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Hora *</label>
                  <input
                    type="time"
                    required
                    value={form.time}
                    onChange={(e) => setForm({ ...form, time: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Estado *</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as EventStatus })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  >
                    <option value="Agendado">Agendado</option>
                    <option value="Realizado">Realizado (Histórico)</option>
                    <option value="Cancelado">Cancelado</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Local *</label>
                  <input
                    type="text"
                    required
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Pregador / Responsável *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.preacher}
                    onChange={(e) => setForm({ ...form, preacher: e.target.value })}
                    placeholder="Ex: Pr. Mateus Kiala Domingos"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Tema / Texto Bíblico
                </label>
                <input
                  type="text"
                  value={form.theme ?? ''}
                  onChange={(e) => setForm({ ...form, theme: e.target.value })}
                  placeholder="Ex: Permanecendo na Videira (João 15:1-8)"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                />
              </div>

              {form.status === 'Realizado' && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3">
                  <p className="text-xs font-semibold text-slate-700">
                    Registo Estatístico do Culto Realizado
                  </p>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                    <div>
                      <label className="mb-1 block text-[11px] text-slate-600">Adultos</label>
                      <input
                        type="number"
                        min={0}
                        value={form.attendanceAdults}
                        onChange={(e) =>
                          setForm({ ...form, attendanceAdults: Number(e.target.value) })
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-slate-600">Crianças</label>
                      <input
                        type="number"
                        min={0}
                        value={form.attendanceChildren}
                        onChange={(e) =>
                          setForm({ ...form, attendanceChildren: Number(e.target.value) })
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-slate-600">Visitantes</label>
                      <input
                        type="number"
                        min={0}
                        value={form.visitors}
                        onChange={(e) => setForm({ ...form, visitors: Number(e.target.value) })}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-slate-600">Decisões</label>
                      <input
                        type="number"
                        min={0}
                        value={form.decisions}
                        onChange={(e) => setForm({ ...form, decisions: Number(e.target.value) })}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-sm"
                      />
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <label className="mb-1 block text-[11px] text-slate-600">Oferta (Kz)</label>
                      <input
                        type="number"
                        min={0}
                        value={form.offeringAmount}
                        onChange={(e) =>
                          setForm({ ...form, offeringAmount: Number(e.target.value) })
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-sm"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Notas / Relatório Pastoral
                </label>
                <textarea
                  rows={2}
                  value={form.notes ?? ''}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#1666F5] px-5 py-2 text-sm font-medium text-white hover:bg-[#0F54D6]"
                >
                  {editingEvent ? 'Guardar Alterações' : 'Registar Evento'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
