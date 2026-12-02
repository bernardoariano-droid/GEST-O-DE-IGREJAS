import React, { useState, useMemo } from 'react';
import { CheckCircle2, Clock, HeartHandshake, Pencil, Trash2, X, Plus } from 'lucide-react';
import {
  Member,
  PastoralCareStatus,
  PastoralCareType,
  PastoralVisit,
} from '../types/church';
import { formatDateAO, generateId } from '../utils/formatters';

interface PastoralCarePageProps {
  visits: PastoralVisit[];
  members: Member[];
  onAddVisit: (visit: PastoralVisit) => void;
  onUpdateVisit: (visit: PastoralVisit) => void;
  onDeleteVisit: (id: string) => void;
  openCreateTrigger: number;
}

const CARE_TYPES: PastoralCareType[] = [
  'Visita Domiciliar',
  'Aconselhamento Pastoral',
  'Oração por Enfermo',
  'Discipulado',
  'Apoio Social / Luto',
];

const EMPTY_FORM: Omit<PastoralVisit, 'id'> = {
  date: new Date().toISOString().slice(0, 10),
  memberId: '',
  memberName: '',
  careType: 'Visita Domiciliar',
  assignedTo: '',
  location: '',
  status: 'Pendente',
  summary: '',
};

export const PastoralCarePage: React.FC<PastoralCarePageProps> = ({
  visits,
  members,
  onAddVisit,
  onUpdateVisit,
  onDeleteVisit,
  openCreateTrigger,
}) => {
  const [statusFilter, setStatusFilter] = useState<'Todos' | PastoralCareStatus>('Todos');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PastoralVisit | null>(null);
  const [form, setForm] = useState<Omit<PastoralVisit, 'id'>>(EMPTY_FORM);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  React.useEffect(() => {
    if (openCreateTrigger > 0) {
      openCreate();
    }
  }, [openCreateTrigger]);

  const counts = useMemo(() => {
    const pending = visits.filter((v) => v.status === 'Pendente').length;
    const active = visits.filter((v) => v.status === 'Em Acompanhamento').length;
    const done = visits.filter((v) => v.status === 'Concluído').length;
    return { total: visits.length, pending, active, done };
  }, [visits]);

  const filtered = useMemo(() => {
    return [...visits]
      .filter((v) => (statusFilter === 'Todos' ? true : v.status === statusFilter))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [visits, statusFilter]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEdit(v: PastoralVisit) {
    setEditing(v);
    const { id: _id, ...rest } = v;
    setForm(rest);
    setModalOpen(true);
  }

  function handleMemberSelect(memberId: string) {
    const m = members.find((item) => item.id === memberId);
    if (m) {
      setForm({
        ...form,
        memberId: m.id,
        memberName: m.fullName,
        location: form.location || `${m.neighborhood}, ${m.municipality}`,
      });
    } else {
      setForm({ ...form, memberId: '', memberName: '' });
    }
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const payload: PastoralVisit = {
      id: editing ? editing.id : generateId('PAS'),
      ...form,
    };
    if (editing) onUpdateVisit(payload);
    else onAddVisit(payload);
    setModalOpen(false);
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs font-medium text-slate-500">Total de Registos</span>
          <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {counts.total}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs font-medium text-slate-500">Pendentes</span>
          <p className="mt-1 font-display text-2xl font-bold text-amber-700 tabular-nums">
            {counts.pending}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs font-medium text-slate-500">Em Acompanhamento</span>
          <p className="mt-1 font-display text-2xl font-bold text-[#1666F5] tabular-nums">
            {counts.active}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs font-medium text-slate-500">Concluídos</span>
          <p className="mt-1 font-display text-2xl font-bold text-emerald-700 tabular-nums">
            {counts.done}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
          {(['Todos', 'Pendente', 'Em Acompanhamento', 'Concluído'] as const).map((st) => (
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
              {st}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1666F5] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#0F54D6] whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          Registar Atendimento
        </button>
      </div>

      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center text-sm text-slate-500">
            Nenhum atendimento pastoral encontrado.
          </div>
        ) : (
          filtered.map((v) => (
            <div
              key={v.id}
              className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-start"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-medium text-[#1666F5]">{v.careType}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{formatDateAO(v.date)}</span>
                  <span aria-hidden="true">·</span>
                  {v.status === 'Concluído' ? (
                    <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Concluído
                    </span>
                  ) : v.status === 'Em Acompanhamento' ? (
                    <span className="inline-flex items-center gap-1 font-medium text-[#1666F5]">
                      <HeartHandshake className="h-3.5 w-3.5" />
                      Em Acompanhamento
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-medium text-amber-700">
                      <Clock className="h-3.5 w-3.5" />
                      Pendente
                    </span>
                  )}
                </div>
                <h3 className="font-display text-base font-semibold text-slate-900">
                  {v.memberName}
                </h3>
                <p className="text-xs text-slate-600">
                  Responsável: <strong className="text-slate-800">{v.assignedTo}</strong> · Local:{' '}
                  {v.location}
                </p>
                <p className="text-xs text-slate-600 pt-1">{v.summary}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openEdit(v)}
                  className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                  aria-label="Editar atendimento"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                {deleteConfirmId === v.id ? (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteVisit(v.id);
                      setDeleteConfirmId(null);
                    }}
                    className="rounded-md bg-red-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-red-700"
                  >
                    Confirmar
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setDeleteConfirmId(v.id)}
                    className="rounded-md border border-slate-200 p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                    aria-label="Apagar atendimento"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                {editing ? 'Editar Acompanhamento' : 'Novo Acompanhamento Pastoral'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-4 p-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                  <label className="mb-1 block text-xs font-medium text-slate-700">Tipo</label>
                  <select
                    value={form.careType}
                    onChange={(e) =>
                      setForm({ ...form, careType: e.target.value as PastoralCareType })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  >
                    {CARE_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Membro Registado (Opcional)
                </label>
                <select
                  value={form.memberId ?? ''}
                  onChange={(e) => handleMemberSelect(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                >
                  <option value="">Selecionar membro ou escrever abaixo...</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.fullName} ({m.neighborhood})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Pessoa / Família *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.memberName}
                    onChange={(e) => setForm({ ...form, memberName: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Pastor / Obreiro Designado *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.assignedTo}
                    onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  />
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
                    placeholder="Ex: Gabinete Pastoral, Bairro Tala Hady"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Estado</label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value as PastoralCareStatus })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  >
                    <option value="Pendente">Pendente</option>
                    <option value="Em Acompanhamento">Em Acompanhamento</option>
                    <option value="Concluído">Concluído</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Resumo / Notas Pastorais *
                </label>
                <textarea
                  rows={3}
                  required
                  value={form.summary}
                  onChange={(e) => setForm({ ...form, summary: e.target.value })}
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
                  Guardar Registo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
