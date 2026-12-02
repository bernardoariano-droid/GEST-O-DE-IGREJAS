import React, { useState, useMemo } from 'react';
import {
  CheckCircle2,
  Clock,
  Printer,
  Pencil,
  Trash2,
  X,
  Plus,
  RefreshCw,
} from 'lucide-react';
import {
  ChurchProfile,
  Department,
  Member,
  ScheduleStatus,
  WORKER_DEPARTMENTS,
  WorkerDepartment,
  WorkerSchedule,
} from '../types/church';
import { formatDateAO, generateId } from '../utils/formatters';
import { DocumentHeaderBanner, DocumentFooterNote } from './DocumentHeaderBanner';

interface WorkersPageProps {
  profile: ChurchProfile;
  departments: Department[];
  schedules: WorkerSchedule[];
  members: Member[];
  onAddSchedule: (sch: WorkerSchedule) => void;
  onUpdateSchedule: (sch: WorkerSchedule) => void;
  onDeleteSchedule: (id: string) => void;
  openCreateTrigger: number;
}

export const WorkersPage: React.FC<WorkersPageProps> = ({
  profile,
  departments,
  schedules,
  members,
  onAddSchedule,
  onUpdateSchedule,
  onDeleteSchedule,
  openCreateTrigger,
}) => {
  const departmentOptions = useMemo(() => {
    const custom = departments.filter((d) => d.status === 'Ativo').map((d) => d.name);
    const merged = Array.from(new Set([...custom, ...WORKER_DEPARTMENTS]));
    return merged;
  }, [departments]);

  const [departmentFilter, setDepartmentFilter] = useState<string>('Todos');
  const [statusFilter, setStatusFilter] = useState<'Todos' | ScheduleStatus>('Todos');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<WorkerSchedule | null>(null);
  const [form, setForm] = useState<Omit<WorkerSchedule, 'id'>>({
    date: new Date().toISOString().slice(0, 10),
    time: '08:30',
    serviceName: 'Culto / Celebração',
    department: departmentOptions[0] ?? 'Dirigente do Culto',
    workerId: '',
    workerName: '',
    backupWorkerName: '',
    status: 'Pendente',
    notes: '',
  });
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  React.useEffect(() => {
    if (openCreateTrigger > 0) {
      openCreateModal();
    }
  }, [openCreateTrigger]);

  const workerCandidates = useMemo(
    () =>
      members
        .filter((m) => m.status === 'Ativo')
        .sort((a, b) => a.fullName.localeCompare(b.fullName)),
    [members]
  );

  const filtered = useMemo(() => {
    return [...schedules]
      .filter((s) => {
        if (departmentFilter !== 'Todos' && s.department !== departmentFilter) return false;
        if (statusFilter !== 'Todos' && s.status !== statusFilter) return false;
        return true;
      })
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [schedules, departmentFilter, statusFilter]);

  const counts = useMemo(() => {
    const confirmed = schedules.filter((s) => s.status === 'Confirmado').length;
    const pending = schedules.filter((s) => s.status === 'Pendente').length;
    const completed = schedules.filter((s) => s.status === 'Concluído').length;
    return { total: schedules.length, confirmed, pending, completed };
  }, [schedules]);

  function openCreateModal() {
    setEditingSchedule(null);
    setForm({
      date: new Date().toISOString().slice(0, 10),
      time: '08:30',
      serviceName: 'Culto / Celebração',
      department: departmentOptions[0] ?? 'Dirigente do Culto',
      workerId: '',
      workerName: '',
      backupWorkerName: '',
      status: 'Pendente',
      notes: '',
    });
    setModalOpen(true);
  }

  function openEditModal(sch: WorkerSchedule) {
    setEditingSchedule(sch);
    const { id: _id, ...rest } = sch;
    setForm(rest);
    setModalOpen(true);
  }

  function handleSelectWorker(memberId: string) {
    const m = members.find((item) => item.id === memberId);
    if (m) {
      setForm({ ...form, workerId: m.id, workerName: m.fullName });
    } else {
      setForm({ ...form, workerId: '', workerName: '' });
    }
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form.workerName.trim()) return;
    const payload: WorkerSchedule = {
      id: editingSchedule ? editingSchedule.id : generateId('ESC'),
      ...form,
      workerName: form.workerName.trim(),
      backupWorkerName: form.backupWorkerName?.trim() || undefined,
    };
    if (editingSchedule) {
      onUpdateSchedule(payload);
    } else {
      onAddSchedule(payload);
    }
    setModalOpen(false);
  }

  function cycleStatus(sch: WorkerSchedule) {
    const next: Record<ScheduleStatus, ScheduleStatus> = {
      Pendente: 'Confirmado',
      Confirmado: 'Concluído',
      Concluído: 'Pendente',
      Substituído: 'Confirmado',
    };
    onUpdateSchedule({ ...sch, status: next[sch.status] });
  }

  return (
    <div className="space-y-6">
      <div className="no-print grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs font-medium text-slate-500">Total de Turnos</span>
          <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {counts.total}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs font-medium text-slate-500">Confirmados</span>
          <p className="mt-1 font-display text-2xl font-bold text-emerald-700 tabular-nums">
            {counts.confirmed}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs font-medium text-slate-500">Aguardam Confirmação</span>
          <p className="mt-1 font-display text-2xl font-bold text-amber-700 tabular-nums">
            {counts.pending}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs font-medium text-slate-500">Concluídos</span>
          <p className="mt-1 font-display text-2xl font-bold text-slate-700 tabular-nums">
            {counts.completed}
          </p>
        </div>
      </div>

      <div className="no-print flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(['Todos', 'Confirmado', 'Pendente', 'Concluído'] as const).map((st) => (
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

          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-700 focus:border-[#1666F5] focus:outline-none"
            aria-label="Filtrar por departamento"
          >
            <option value="Todos">Todos os Departamentos</option>
            {departmentOptions.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Printer className="h-3.5 w-3.5" />
            Imprimir Escala Mural
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1666F5] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#0F54D6] whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            Escalar Obreiro / Servidor
          </button>
        </div>
      </div>

      <div className="hidden print-only mb-6">
        <DocumentHeaderBanner
          profile={profile}
          documentTitle="Escala Oficial de Serviço"
          documentSubtitle="Organização e Escala de Obreiros / Servidores Locais"
        />
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-700">
              Nenhuma escala encontrada para os filtros selecionados.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#1666F5] px-4 py-2 text-xs font-medium text-white hover:bg-[#0F54D6]"
            >
              <Plus className="h-3.5 w-3.5" />
              Criar Primeira Escala
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="px-4 py-3">Data & Hora</th>
                  <th className="px-4 py-3">Culto / Actividade</th>
                  <th className="px-4 py-3">Departamento / Função</th>
                  <th className="px-4 py-3">Escalado</th>
                  <th className="px-4 py-3">Suplente</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="no-print px-4 py-3 text-right">Acções</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((sch) => (
                  <tr key={sch.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                      {formatDateAO(sch.date)} · {sch.time}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{sch.serviceName}</p>
                      {sch.notes && <p className="text-xs text-slate-500">{sch.notes}</p>}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-[#1666F5] whitespace-nowrap">
                      {sch.department}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                      {sch.workerName}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      {sch.backupWorkerName || '—'}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => cycleStatus(sch)}
                        title="Clique para alterar estado"
                        className="inline-flex items-center gap-1.5 text-xs font-medium hover:underline"
                      >
                        {sch.status === 'Confirmado' && (
                          <span className="inline-flex items-center gap-1 text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Confirmado
                          </span>
                        )}
                        {sch.status === 'Pendente' && (
                          <span className="inline-flex items-center gap-1 text-amber-700">
                            <Clock className="h-3.5 w-3.5" />
                            Pendente
                          </span>
                        )}
                        {sch.status === 'Concluído' && (
                          <span className="inline-flex items-center gap-1 text-slate-600">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Concluído
                          </span>
                        )}
                        {sch.status === 'Substituído' && (
                          <span className="inline-flex items-center gap-1 text-slate-600">
                            <RefreshCw className="h-3.5 w-3.5" />
                            Substituído
                          </span>
                        )}
                      </button>
                    </td>
                    <td className="no-print px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(sch)}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          aria-label="Editar escala"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        {deleteConfirmId === sch.id ? (
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteSchedule(sch.id);
                              setDeleteConfirmId(null);
                            }}
                            className="rounded-md bg-red-600 px-2 py-1 text-xs font-medium text-white hover:bg-red-700"
                          >
                            Confirmar
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setDeleteConfirmId(sch.id)}
                            className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                            aria-label="Apagar escala"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="hidden print-only mt-8">
        <DocumentFooterNote profile={profile} />
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                {editingSchedule ? 'Editar Escala' : 'Nova Escala de Serviço'}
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
                  <label className="mb-1 block text-xs font-medium text-slate-700">Hora *</label>
                  <input
                    type="time"
                    required
                    value={form.time}
                    onChange={(e) => setForm({ ...form, time: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Culto / Actividade *
                </label>
                <input
                  type="text"
                  required
                  value={form.serviceName}
                  onChange={(e) => setForm({ ...form, serviceName: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Departamento / Função *
                  </label>
                  <select
                    value={form.department}
                    onChange={(e) =>
                      setForm({ ...form, department: e.target.value as WorkerDepartment })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  >
                    {!departmentOptions.includes(form.department) && (
                      <option value={form.department}>{form.department}</option>
                    )}
                    {departmentOptions.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Estado</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as ScheduleStatus })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  >
                    <option value="Pendente">Pendente</option>
                    <option value="Confirmado">Confirmado</option>
                    <option value="Concluído">Concluído</option>
                    <option value="Substituído">Substituído</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Selecionar Membro / Servidor Registado
                </label>
                <select
                  value={form.workerId ?? ''}
                  onChange={(e) => handleSelectWorker(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                >
                  <option value="">Selecionar ou digitar manualmente abaixo...</option>
                  {workerCandidates.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.fullName} — {m.role}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Nome do Escalado *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.workerName}
                    onChange={(e) => setForm({ ...form, workerName: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Suplente (Opcional)
                  </label>
                  <input
                    type="text"
                    value={form.backupWorkerName ?? ''}
                    onChange={(e) => setForm({ ...form, backupWorkerName: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Instruções / Observações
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
                  {editingSchedule ? 'Guardar Alterações' : 'Confirmar Escala'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
