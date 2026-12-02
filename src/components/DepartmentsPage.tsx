import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Layers,
  Pencil,
  Plus,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { Department, EbdClass, Member } from '../types/church';
import { formatDateAO, generateId } from '../utils/formatters';

interface DepartmentsPageProps {
  departments: Department[];
  ebdClasses: EbdClass[];
  members: Member[];
  defaultTab?: 'departamentos' | 'ebd';
  canManageDepartments?: boolean;
  canManageEbd?: boolean;
  onAddDepartment: (dep: Department) => void;
  onUpdateDepartment: (dep: Department) => void;
  onDeleteDepartment: (id: string) => void;
  onAddEbdClass: (ebd: EbdClass) => void;
  onUpdateEbdClass: (ebd: EbdClass) => void;
  onDeleteEbdClass: (id: string) => void;
  openCreateTrigger: number;
}

const EMPTY_DEP_FORM: Omit<Department, 'id'> = {
  name: '',
  leaderName: '',
  meetingSchedule: '',
  membersCount: 10,
  description: '',
  status: 'Ativo',
};

const EMPTY_EBD_FORM: Omit<EbdClass, 'id'> = {
  name: '',
  ageGroup: 'Adultos',
  teacherName: '',
  schedule: 'Domingos · 08:30',
  room: '',
  enrolledCount: 20,
  lastLessonTitle: '',
  lastLessonDate: new Date().toISOString().slice(0, 10),
  lastAttendanceCount: 0,
  status: 'Ativa',
};

export const DepartmentsPage: React.FC<DepartmentsPageProps> = ({
  departments,
  ebdClasses,
  members,
  defaultTab = 'departamentos',
  canManageDepartments = true,
  canManageEbd = true,
  onAddDepartment,
  onUpdateDepartment,
  onDeleteDepartment,
  onAddEbdClass,
  onUpdateEbdClass,
  onDeleteEbdClass,
  openCreateTrigger,
}) => {
  const [activeTab, setActiveTab] = useState<'departamentos' | 'ebd'>(defaultTab);

  // Department modal state
  const [depModalOpen, setDepModalOpen] = useState(false);
  const [editingDep, setEditingDep] = useState<Department | null>(null);
  const [depForm, setDepForm] = useState<Omit<Department, 'id'>>(EMPTY_DEP_FORM);
  const [deleteDepConfirmId, setDeleteDepConfirmId] = useState<string | null>(null);

  // EBD modal state
  const [ebdModalOpen, setEbdModalOpen] = useState(false);
  const [editingEbd, setEditingEbd] = useState<EbdClass | null>(null);
  const [ebdForm, setEbdForm] = useState<Omit<EbdClass, 'id'>>(EMPTY_EBD_FORM);
  const [deleteEbdConfirmId, setDeleteEbdConfirmId] = useState<string | null>(null);

  // Quick attendance modal for EBD
  const [attendanceClass, setAttendanceClass] = useState<EbdClass | null>(null);
  const [attendanceLessonTitle, setAttendanceLessonTitle] = useState('');
  const [attendanceLessonDate, setAttendanceLessonDate] = useState('');
  const [attendanceCount, setAttendanceCount] = useState(0);

  useEffect(() => {
    setActiveTab(defaultTab);
  }, [defaultTab]);

  useEffect(() => {
    if (openCreateTrigger > 0) {
      if (activeTab === 'ebd' || (!canManageDepartments && canManageEbd)) {
        if (canManageEbd) openCreateEbd();
      } else if (canManageDepartments) {
        openCreateDep();
      }
    }
  }, [openCreateTrigger, activeTab, canManageDepartments, canManageEbd]);

  function openCreateDep() {
    setEditingDep(null);
    setDepForm(EMPTY_DEP_FORM);
    setDepModalOpen(true);
  }

  function openEditDep(dep: Department) {
    setEditingDep(dep);
    const { id: _id, ...rest } = dep;
    setDepForm(rest);
    setDepModalOpen(true);
  }

  function handleSaveDep(e: React.FormEvent) {
    e.preventDefault();
    const payload: Department = {
      id: editingDep ? editingDep.id : generateId('DEP'),
      ...depForm,
      membersCount: Number(depForm.membersCount) || 0,
    };
    if (editingDep) onUpdateDepartment(payload);
    else onAddDepartment(payload);
    setDepModalOpen(false);
  }

  function openCreateEbd() {
    setEditingEbd(null);
    setEbdForm({
      ...EMPTY_EBD_FORM,
      lastLessonDate: new Date().toISOString().slice(0, 10),
    });
    setEbdModalOpen(true);
  }

  function openEditEbd(ebd: EbdClass) {
    setEditingEbd(ebd);
    const { id: _id, ...rest } = ebd;
    setEbdForm(rest);
    setEbdModalOpen(true);
  }

  function handleSaveEbd(e: React.FormEvent) {
    e.preventDefault();
    const payload: EbdClass = {
      id: editingEbd ? editingEbd.id : generateId('EBD'),
      ...ebdForm,
      enrolledCount: Number(ebdForm.enrolledCount) || 0,
      lastAttendanceCount: Number(ebdForm.lastAttendanceCount) || 0,
    };
    if (editingEbd) onUpdateEbdClass(payload);
    else onAddEbdClass(payload);
    setEbdModalOpen(false);
  }

  function openAttendanceModal(ebd: EbdClass) {
    setAttendanceClass(ebd);
    setAttendanceLessonTitle(ebd.lastLessonTitle);
    setAttendanceLessonDate(new Date().toISOString().slice(0, 10));
    setAttendanceCount(ebd.lastAttendanceCount);
  }

  function handleSaveAttendance(e: React.FormEvent) {
    e.preventDefault();
    if (!attendanceClass) return;
    onUpdateEbdClass({
      ...attendanceClass,
      lastLessonTitle: attendanceLessonTitle.trim() || attendanceClass.lastLessonTitle,
      lastLessonDate: attendanceLessonDate || attendanceClass.lastLessonDate,
      lastAttendanceCount: Math.max(0, Number(attendanceCount) || 0),
    });
    setAttendanceClass(null);
  }

  const totalEbdEnrolled = ebdClasses.reduce((acc, c) => acc + c.enrolledCount, 0);
  const totalEbdAttendance = ebdClasses.reduce((acc, c) => acc + c.lastAttendanceCount, 0);

  return (
    <div className="space-y-6">
      {/* Sub-tabs: Departamentos vs Escola Bíblica Dominical */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('departamentos')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'departamentos'
                ? 'bg-[#1666F5] text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Departamentos & Ministérios ({departments.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('ebd')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'ebd'
                ? 'bg-[#1666F5] text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Escola Bíblica Dominical — Turmas & Presenças ({ebdClasses.length})
          </button>
        </div>

        {activeTab === 'departamentos' && canManageDepartments && (
          <button
            type="button"
            onClick={openCreateDep}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1666F5] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F54D6] whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            Novo Departamento
          </button>
        )}

        {activeTab === 'ebd' && canManageEbd && (
          <button
            type="button"
            onClick={openCreateEbd}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1666F5] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F54D6] whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            Nova Turma EBD
          </button>
        )}
      </div>

      {activeTab === 'departamentos' ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <span className="text-xs font-medium text-slate-500">Departamentos Ativos</span>
              <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">
                {departments.filter((d) => d.status === 'Ativo').length}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <span className="text-xs font-medium text-slate-500">Integrantes em Ministérios</span>
              <p className="mt-1 font-display text-2xl font-bold text-[#1666F5] tabular-nums">
                {departments.reduce((acc, d) => acc + d.membersCount, 0)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <span className="text-xs font-medium text-slate-500">Membros Registados na Igreja</span>
              <p className="mt-1 font-display text-2xl font-bold text-emerald-700 tabular-nums">
                {members.filter((m) => m.status === 'Ativo').length}
              </p>
            </div>
          </div>

          {departments.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
              <p className="text-sm font-medium text-slate-700">Nenhum departamento registado.</p>
              {canManageDepartments && (
                <button
                  type="button"
                  onClick={openCreateDep}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#1666F5] px-4 py-2 text-xs font-medium text-white hover:bg-[#0F54D6] whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Criar Departamento
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {departments.map((dep) => (
                <div
                  key={dep.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p
                          className={`text-xs font-medium ${
                            dep.status === 'Ativo' ? 'text-emerald-700' : 'text-slate-500'
                          }`}
                        >
                          {dep.status}
                        </p>
                        <h3 className="mt-1 font-display text-base font-semibold text-slate-900">
                          {dep.name}
                        </h3>
                      </div>
                      <Layers className="h-4 w-4 shrink-0 text-slate-300" />
                    </div>

                    <p className="mt-2.5 text-xs leading-relaxed text-slate-600">{dep.description}</p>

                    <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                      <p className="flex items-center gap-2">
                        <Users className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span>
                          Líder: <strong className="text-slate-800">{dep.leaderName}</strong> ·{' '}
                          <span className="font-mono tabular-nums">{dep.membersCount} membros</span>
                        </span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span>{dep.meetingSchedule}</span>
                      </p>
                    </div>
                  </div>

                  {canManageDepartments && (
                    <div className="mt-5 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                      <button
                        type="button"
                        onClick={() => openEditDep(dep)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                      >
                        <Pencil className="h-3 w-3" />
                        Editar
                      </button>
                      {deleteDepConfirmId === dep.id ? (
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteDepartment(dep.id);
                            setDeleteDepConfirmId(null);
                          }}
                          className="rounded-md bg-red-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-red-700 whitespace-nowrap"
                        >
                          Confirmar
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setDeleteDepConfirmId(dep.id)}
                          className="rounded-md border border-slate-200 p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                          aria-label={`Remover ${dep.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <span className="text-xs font-medium text-slate-500">Turmas EBD Ativas</span>
              <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">
                {ebdClasses.filter((c) => c.status === 'Ativa').length}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <span className="text-xs font-medium text-slate-500">Alunos Inscritos</span>
              <p className="mt-1 font-display text-2xl font-bold text-[#1666F5] tabular-nums">
                {totalEbdEnrolled}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <span className="text-xs font-medium text-slate-500">Presença na Última Aula</span>
              <p className="mt-1 font-display text-2xl font-bold text-emerald-700 tabular-nums">
                {totalEbdAttendance}
                {totalEbdEnrolled > 0 && (
                  <span className="ml-2 text-xs font-medium text-slate-500">
                    ({Math.round((totalEbdAttendance / totalEbdEnrolled) * 100)}%)
                  </span>
                )}
              </p>
            </div>
          </div>

          {ebdClasses.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
              <p className="text-sm font-medium text-slate-700">
                Nenhuma turma da Escola Bíblica Dominical registada.
              </p>
              {canManageEbd && (
                <button
                  type="button"
                  onClick={openCreateEbd}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#1666F5] px-4 py-2 text-xs font-medium text-white hover:bg-[#0F54D6] whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Criar Turma EBD
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {ebdClasses.map((ebd) => {
                const attendancePct =
                  ebd.enrolledCount > 0
                    ? Math.min(100, Math.round((ebd.lastAttendanceCount / ebd.enrolledCount) * 100))
                    : 0;
                return (
                  <div
                    key={ebd.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p
                            className={`text-xs font-medium ${
                              ebd.status === 'Ativa' ? 'text-emerald-700' : 'text-slate-500'
                            }`}
                          >
                            {ebd.ageGroup} · {ebd.status}
                          </p>
                          <h3 className="mt-1 font-display text-base font-semibold text-slate-900">
                            {ebd.name}
                          </h3>
                        </div>
                        <BookOpen className="h-4 w-4 shrink-0 text-[#1666F5]" />
                      </div>

                      <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                        <p>
                          Professor / Monitor:{' '}
                          <strong className="text-slate-800">{ebd.teacherName}</strong>
                        </p>
                        <p>
                          Horário & Sala: <strong className="text-slate-800">{ebd.schedule}</strong>{' '}
                          {ebd.room ? `· ${ebd.room}` : ''}
                        </p>
                        <p className="tabular-nums">
                          Inscritos: <strong className="text-slate-800">{ebd.enrolledCount}</strong>{' '}
                          · Última presença:{' '}
                          <strong className="text-emerald-700">
                            {ebd.lastAttendanceCount} ({attendancePct}%)
                          </strong>
                        </p>
                      </div>

                      <div className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs">
                        <p className="font-medium text-slate-700 truncate">
                          Última aula: {ebd.lastLessonTitle || 'Sem registo'}
                        </p>
                        {ebd.lastLessonDate && (
                          <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                            Data: {formatDateAO(ebd.lastLessonDate)}
                          </p>
                        )}
                      </div>
                    </div>

                    {canManageEbd && (
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                        <button
                          type="button"
                          onClick={() => openAttendanceModal(ebd)}
                          className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 whitespace-nowrap"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Registar Presença
                        </button>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditEbd(ebd)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                          >
                            <Pencil className="h-3 w-3" />
                            Editar
                          </button>
                          {deleteEbdConfirmId === ebd.id ? (
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteEbdClass(ebd.id);
                                setDeleteEbdConfirmId(null);
                              }}
                              className="rounded-md bg-red-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-red-700 whitespace-nowrap"
                            >
                              Confirmar
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setDeleteEbdConfirmId(ebd.id)}
                              className="rounded-md border border-slate-200 p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                              aria-label={`Remover ${ebd.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Department Modal */}
      {depModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                {editingDep ? 'Editar Departamento' : 'Novo Departamento / Ministério'}
              </h2>
              <button
                type="button"
                onClick={() => setDepModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveDep} className="space-y-4 p-6">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Nome do Departamento *
                </label>
                <input
                  type="text"
                  required
                  value={depForm.name}
                  onChange={(e) => setDepForm({ ...depForm, name: e.target.value })}
                  placeholder="Ex: Juventude Betel, Rede de Homens"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Responsável / Líder *
                  </label>
                  <input
                    type="text"
                    required
                    value={depForm.leaderName}
                    onChange={(e) => setDepForm({ ...depForm, leaderName: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Nº de Integrantes
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={depForm.membersCount}
                    onChange={(e) =>
                      setDepForm({ ...depForm, membersCount: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Horário de Reunião / Ensaio *
                  </label>
                  <input
                    type="text"
                    required
                    value={depForm.meetingSchedule}
                    onChange={(e) => setDepForm({ ...depForm, meetingSchedule: e.target.value })}
                    placeholder="Ex: Sábados às 15:00"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Estado</label>
                  <select
                    value={depForm.status}
                    onChange={(e) =>
                      setDepForm({ ...depForm, status: e.target.value as Department['status'] })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  >
                    <option value="Ativo">Ativo</option>
                    <option value="Inativo">Inativo</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Missão / Descrição
                </label>
                <textarea
                  rows={2}
                  value={depForm.description}
                  onChange={(e) => setDepForm({ ...depForm, description: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setDepModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#1666F5] px-5 py-2 text-sm font-medium text-white hover:bg-[#0F54D6] whitespace-nowrap"
                >
                  Guardar Departamento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EBD Class Modal */}
      {ebdModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                {editingEbd ? 'Editar Turma EBD' : 'Nova Turma — Escola Bíblica Dominical'}
              </h2>
              <button
                type="button"
                onClick={() => setEbdModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveEbd} className="space-y-4 p-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Nome da Turma *
                  </label>
                  <input
                    type="text"
                    required
                    value={ebdForm.name}
                    onChange={(e) => setEbdForm({ ...ebdForm, name: e.target.value })}
                    placeholder="Ex: Classe Bereshit (Catecúmenos)"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Faixa / Grupo *
                  </label>
                  <input
                    type="text"
                    required
                    value={ebdForm.ageGroup}
                    onChange={(e) => setEbdForm({ ...ebdForm, ageGroup: e.target.value })}
                    placeholder="Ex: Jovens, Adultos, Crianças"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Professor / Monitor *
                  </label>
                  <input
                    type="text"
                    required
                    value={ebdForm.teacherName}
                    onChange={(e) => setEbdForm({ ...ebdForm, teacherName: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Alunos Inscritos
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={ebdForm.enrolledCount}
                    onChange={(e) =>
                      setEbdForm({ ...ebdForm, enrolledCount: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Horário da Aula *
                  </label>
                  <input
                    type="text"
                    required
                    value={ebdForm.schedule}
                    onChange={(e) => setEbdForm({ ...ebdForm, schedule: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Sala / Espaço
                  </label>
                  <input
                    type="text"
                    value={ebdForm.room}
                    onChange={(e) => setEbdForm({ ...ebdForm, room: e.target.value })}
                    placeholder="Ex: Sala Anexo 02"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Título da Última Lição
                  </label>
                  <input
                    type="text"
                    value={ebdForm.lastLessonTitle}
                    onChange={(e) => setEbdForm({ ...ebdForm, lastLessonTitle: e.target.value })}
                    placeholder="Ex: Lição 04 — A Fé e o Baptismo"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Estado</label>
                  <select
                    value={ebdForm.status}
                    onChange={(e) =>
                      setEbdForm({ ...ebdForm, status: e.target.value as EbdClass['status'] })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  >
                    <option value="Ativa">Ativa</option>
                    <option value="Concluída">Concluída</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setEbdModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#1666F5] px-5 py-2 text-sm font-medium text-white hover:bg-[#0F54D6] whitespace-nowrap"
                >
                  Guardar Turma
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Attendance Quick Modal */}
      {attendanceClass && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Registar Aula & Presenças
                </h2>
                <p className="text-xs text-slate-500">{attendanceClass.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setAttendanceClass(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveAttendance} className="space-y-4 p-6">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Tema da Lição *
                </label>
                <input
                  type="text"
                  required
                  value={attendanceLessonTitle}
                  onChange={(e) => setAttendanceLessonTitle(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Data *</label>
                  <input
                    type="date"
                    required
                    value={attendanceLessonDate}
                    onChange={(e) => setAttendanceLessonDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Alunos Presentes *
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={attendanceCount}
                    onChange={(e) => setAttendanceCount(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setAttendanceClass(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-700 whitespace-nowrap"
                >
                  Confirmar Presença
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
