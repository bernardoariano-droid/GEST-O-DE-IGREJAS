import React, { useState } from 'react';
import { Building2, MapPin, Phone, Users, Pencil, Trash2, X, Plus } from 'lucide-react';
import { ANGOLA_PROVINCES, Congregation } from '../types/church';
import { generateId } from '../utils/formatters';

interface CongregationsPageProps {
  congregations: Congregation[];
  hierarchyLevels: string[];
  canManage?: boolean;
  onAddCongregation: (con: Congregation) => void;
  onUpdateCongregation: (con: Congregation) => void;
  onDeleteCongregation: (id: string) => void;
  openCreateTrigger: number;
}

export const CongregationsPage: React.FC<CongregationsPageProps> = ({
  congregations,
  hierarchyLevels,
  canManage = true,
  onAddCongregation,
  onUpdateCongregation,
  onDeleteCongregation,
  openCreateTrigger,
}) => {
  const levelOptions = hierarchyLevels.length > 0 ? hierarchyLevels : ['Sede', 'Filial', 'Ponto de Pregação'];

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Congregation | null>(null);
  const [form, setForm] = useState<Omit<Congregation, 'id'>>({
    name: '',
    type: levelOptions[0],
    province: 'Luanda',
    municipality: '',
    address: '',
    leaderName: '',
    phone: '+244 ',
    membersEstimate: 40,
    status: 'Ativa',
  });
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  React.useEffect(() => {
    if (openCreateTrigger > 0 && canManage) {
      openCreate();
    }
  }, [openCreateTrigger, canManage]);

  function openCreate() {
    setEditing(null);
    setForm({
      name: '',
      type: levelOptions[0],
      province: 'Luanda',
      municipality: '',
      address: '',
      leaderName: '',
      phone: '+244 ',
      membersEstimate: 40,
      status: 'Ativa',
    });
    setModalOpen(true);
  }

  function openEdit(con: Congregation) {
    setEditing(con);
    const { id: _id, ...rest } = con;
    setForm(rest);
    setModalOpen(true);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const payload: Congregation = {
      id: editing ? editing.id : generateId('CON'),
      ...form,
      membersEstimate: Number(form.membersEstimate) || 0,
    };
    if (editing) onUpdateCongregation(payload);
    else onAddCongregation(payload);
    setModalOpen(false);
  }

  const totalMembersEstimate = congregations.reduce((acc, c) => acc + c.membersEstimate, 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs font-medium text-slate-500">Unidades / Congregações</span>
          <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {congregations.length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs font-medium text-slate-500">Níveis Hierárquicos Configurados</span>
          <p className="mt-1 font-display text-2xl font-bold text-[#1666F5] tabular-nums">
            {levelOptions.length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs font-medium text-slate-500">Membresia Estimada na Rede</span>
          <p className="mt-1 font-display text-2xl font-bold text-emerald-700 tabular-nums">
            {totalMembersEstimate} fiéis
          </p>
        </div>
      </div>

      {congregations.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
          <p className="text-sm font-medium text-slate-700">Nenhuma unidade ou congregação registada.</p>
          {canManage && (
            <button
              type="button"
              onClick={openCreate}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#1666F5] px-4 py-2 text-xs font-medium text-white hover:bg-[#0F54D6]"
            >
              <Plus className="h-3.5 w-3.5" />
              Adicionar Unidade
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {congregations.map((con) => (
            <div
              key={con.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-[#1666F5]">
                      {con.type} · {con.status}
                    </p>
                    <h3 className="mt-1 font-display text-lg font-semibold text-slate-900">
                      {con.name}
                    </h3>
                  </div>
                  <Building2 className="h-5 w-5 shrink-0 text-slate-300" />
                </div>

                <div className="mt-4 space-y-2 text-xs text-slate-600">
                  <p className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>
                      {con.address} ({con.municipality} · {con.province})
                    </span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Users className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>
                      Responsável: <strong className="text-slate-800">{con.leaderName}</strong> ·{' '}
                      <span className="font-mono tabular-nums">{con.membersEstimate} membros</span>
                    </span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span className="font-mono tabular-nums">{con.phone}</span>
                  </p>
                </div>
              </div>

              {canManage && (
                <div className="mt-5 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => openEdit(con)}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Pencil className="h-3 w-3" />
                    Editar
                  </button>
                  {deleteConfirmId === con.id ? (
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteCongregation(con.id);
                        setDeleteConfirmId(null);
                      }}
                      className="rounded-md bg-red-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-red-700"
                    >
                      Confirmar
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setDeleteConfirmId(con.id)}
                      className="rounded-md border border-slate-200 p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                      aria-label={`Remover ${con.name}`}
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

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                {editing ? 'Editar Unidade / Congregação' : 'Nova Unidade / Congregação'}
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
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Nome da Unidade / Congregação *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Ex: Filial Benfica / Paróquia São Paulo"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Nível na Hierarquia Administrativa
                  </label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  >
                    {!levelOptions.includes(form.type) && (
                      <option value={form.type}>{form.type}</option>
                    )}
                    {levelOptions.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Estado</label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value as Congregation['status'] })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  >
                    <option value="Ativa">Ativa</option>
                    <option value="Em Implantação">Em Implantação</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Província</label>
                  <select
                    value={form.province}
                    onChange={(e) => setForm({ ...form, province: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  >
                    {ANGOLA_PROVINCES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Município *</label>
                  <input
                    type="text"
                    required
                    value={form.municipality}
                    onChange={(e) => setForm({ ...form, municipality: e.target.value })}
                    placeholder="Ex: Viana, Belas, Lobito"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Endereço *</label>
                <input
                  type="text"
                  required
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Responsável Local *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.leaderName}
                    onChange={(e) => setForm({ ...form, leaderName: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Membros (Est.)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.membersEstimate}
                    onChange={(e) =>
                      setForm({ ...form, membersEstimate: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Telefone</label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#1666F5] focus:outline-none"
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
                  Guardar Unidade
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
