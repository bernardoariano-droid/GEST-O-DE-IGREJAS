import React, { useState, useMemo } from 'react';
import {
  Droplets,
  CheckCircle2,
  Clock,
  CircleDashed,
  Search,
  Download,
  BookOpen,
  X,
  FileDown,
  CreditCard,
} from 'lucide-react';
import { BaptismStatus, ChurchProfile, Member } from '../types/church';
import { exportToCsv, formatDateAO } from '../utils/formatters';
import { exportBaptismCardsBatchPdf } from '../utils/baptismCardPdf';
import { BaptismCardModal } from './BaptismCardModal';

interface BaptismsPageProps {
  profile: ChurchProfile;
  members: Member[];
  canManage?: boolean;
  onUpdateMember: (member: Member) => void;
  openCreateTrigger: number;
}

export const BaptismsPage: React.FC<BaptismsPageProps> = ({
  profile,
  members,
  canManage = true,
  onUpdateMember,
  openCreateTrigger,
}) => {
  const [filter, setFilter] = useState<'Todos' | BaptismStatus>('Todos');
  const [search, setSearch] = useState('');
  const [baptizeTarget, setBaptizeTarget] = useState<Member | null>(null);
  const [selectedMemberId, setSelectedMemberId] = useState<string>('');
  const [baptizeDate, setBaptizeDate] = useState(new Date().toISOString().slice(0, 10));
  const [baptizePlace, setBaptizePlace] = useState('Praia da Samba / Templo Sede');
  const [modalOpen, setModalOpen] = useState(false);
  const [cardMember, setCardMember] = useState<Member | null>(null);
  const [exportingBatch, setExportingBatch] = useState(false);
  const [batchFeedback, setBatchFeedback] = useState<string | null>(null);

  const nonBaptizedCandidates = useMemo(
    () => members.filter((m) => m.baptismStatus !== 'Batizado'),
    [members]
  );

  React.useEffect(() => {
    if (openCreateTrigger > 0 && canManage) {
      setBaptizeTarget(null);
      setSelectedMemberId(nonBaptizedCandidates[0]?.id ?? '');
      setBaptizeDate(new Date().toISOString().slice(0, 10));
      setBaptizePlace('Praia da Samba / Templo Sede');
      setModalOpen(true);
    }
  }, [openCreateTrigger, nonBaptizedCandidates, canManage]);

  const counts = useMemo(() => {
    const baptized = members.filter((m) => m.baptismStatus === 'Batizado').length;
    const preparing = members.filter((m) => m.baptismStatus === 'Em Preparação').length;
    const notBaptized = members.filter((m) => m.baptismStatus === 'Não Batizado').length;
    const pct = members.length > 0 ? Math.round((baptized / members.length) * 100) : 0;
    return { total: members.length, baptized, preparing, notBaptized, pct };
  }, [members]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members
      .filter((m) => {
        if (filter !== 'Todos' && m.baptismStatus !== filter) return false;
        if (!q) return true;
        return (
          m.fullName.toLowerCase().includes(q) ||
          m.memberCode.toLowerCase().includes(q) ||
          (m.baptismPlace ?? '').toLowerCase().includes(q) ||
          m.neighborhood.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const order: Record<BaptismStatus, number> = {
          'Em Preparação': 0,
          'Não Batizado': 1,
          Batizado: 2,
        };
        return order[a.baptismStatus] - order[b.baptismStatus];
      });
  }, [members, filter, search]);

  function openBaptizeForMember(member: Member) {
    setBaptizeTarget(member);
    setSelectedMemberId(member.id);
    setBaptizeDate(new Date().toISOString().slice(0, 10));
    setBaptizePlace('Praia da Samba / Templo Sede');
    setModalOpen(true);
  }

  function handleEnrollInClass(member: Member) {
    onUpdateMember({
      ...member,
      baptismStatus: 'Em Preparação',
      notes: member.notes
        ? `${member.notes} | Inscrito na Classe de Baptismo.`
        : 'Inscrito na Classe de Baptismo.',
    });
  }

  function handleConfirmBaptism(e: React.FormEvent) {
    e.preventDefault();
    const target = baptizeTarget ?? members.find((m) => m.id === selectedMemberId);
    if (!target) return;
    onUpdateMember({
      ...target,
      baptismStatus: 'Batizado',
      baptismDate: baptizeDate,
      baptismPlace: baptizePlace.trim() || 'Templo Sede',
    });
    setModalOpen(false);
    setBaptizeTarget(null);
  }

  function handleExportCsv() {
    exportToCsv(
      `registo-baptismos-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Código', 'Nome Completo', 'Telefone', 'Bairro', 'Situação Batismal', 'Data do Baptismo', 'Local'],
      filtered.map((m) => [
        m.memberCode,
        m.fullName,
        m.phone,
        `${m.neighborhood} (${m.municipality})`,
        m.baptismStatus,
        m.baptismDate ? formatDateAO(m.baptismDate) : '',
        m.baptismPlace ?? '',
      ])
    );
  }

  const baptizedFiltered = useMemo(
    () => filtered.filter((m) => m.baptismStatus === 'Batizado'),
    [filtered]
  );

  async function handleExportBatchPdf() {
    if (baptizedFiltered.length === 0) return;
    setExportingBatch(true);
    setBatchFeedback(null);
    try {
      await exportBaptismCardsBatchPdf(baptizedFiltered, profile, {
        format: 'card_a4',
      });
      setBatchFeedback(
        `${baptizedFiltered.length} ${
          baptizedFiltered.length === 1
            ? 'cartão de baptismo exportado'
            : 'cartões de baptismo exportados'
        } em PDF.`
      );
    } finally {
      setExportingBatch(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className={cardMember ? 'no-print space-y-6' : 'space-y-6'}>
      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs font-medium text-slate-500">Membros Batizados</span>
          <p className="mt-1 font-display text-2xl font-bold text-emerald-700 tabular-nums">
            {counts.baptized}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs font-medium text-slate-500">Classe de Baptismo</span>
          <p className="mt-1 font-display text-2xl font-bold text-amber-700 tabular-nums">
            {counts.preparing}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs font-medium text-slate-500">Não Batizados</span>
          <p className="mt-1 font-display text-2xl font-bold text-slate-800 tabular-nums">
            {counts.notBaptized}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs font-medium text-slate-500">Taxa de Baptismo</span>
          <p className="mt-1 font-display text-2xl font-bold text-[#1666F5] tabular-nums">
            {counts.pct}%
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
          {(
            [
              { id: 'Todos', label: `Todos (${counts.total})` },
              { id: 'Em Preparação', label: `Classe de Baptismo (${counts.preparing})` },
              { id: 'Não Batizado', label: `Não Batizados (${counts.notBaptized})` },
              { id: 'Batizado', label: `Batizados (${counts.baptized})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                filter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:flex-none">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Pesquisar membro ou local..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs focus:border-[#1666F5] focus:outline-none sm:w-56"
            />
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            Exportar CSV
          </button>

          <button
            type="button"
            disabled={baptizedFiltered.length === 0 || exportingBatch}
            onClick={handleExportBatchPdf}
            title="Exportar cartões de baptismo de todos os membros batizados visíveis em PDF"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1666F5] px-3 py-2 text-xs font-medium text-white hover:bg-[#0F54D6] disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <FileDown className="h-3.5 w-3.5" />
            {exportingBatch
              ? 'A gerar PDF...'
              : `Exportar Cartões PDF (${baptizedFiltered.length})`}
          </button>
        </div>
      </div>

      {batchFeedback && (
        <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          <span>{batchFeedback}</span>
          <button
            type="button"
            onClick={() => setBatchFeedback(null)}
            className="text-emerald-700 hover:text-emerald-900"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="px-4 py-3">Membro</th>
                <th className="px-4 py-3">Contacto & Morada</th>
                <th className="px-4 py-3">Situação Batismal</th>
                <th className="px-4 py-3">Data do Baptismo</th>
                <th className="px-4 py-3">Local / Rio / Igreja</th>
                <th className="px-4 py-3 text-right">Acções</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-xs text-slate-500">
                    Nenhum registo encontrado.
                  </td>
                </tr>
              ) : (
                filtered.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{m.fullName}</p>
                      <p className="font-mono text-xs text-slate-500 tabular-nums">
                        {m.memberCode} · {m.role}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <p className="font-mono tabular-nums">{m.phone}</p>
                      <p className="text-slate-500">
                        {m.neighborhood} · {m.municipality}
                      </p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {m.baptismStatus === 'Batizado' && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Batizado
                        </span>
                      )}
                      {m.baptismStatus === 'Em Preparação' && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
                          <Clock className="h-3.5 w-3.5" />
                          Classe de Baptismo
                        </span>
                      )}
                      {m.baptismStatus === 'Não Batizado' && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
                          <CircleDashed className="h-3.5 w-3.5" />
                          Não Batizado
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                      {m.baptismDate ? formatDateAO(m.baptismDate) : '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {m.baptismPlace || '—'}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-2">
                        {m.baptismStatus === 'Batizado' && (
                          <button
                            type="button"
                            onClick={() => setCardMember(m)}
                            className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-[#1666F5] hover:bg-blue-100"
                          >
                            <CreditCard className="h-3 w-3" />
                            Cartão PDF
                          </button>
                        )}
                        {canManage && m.baptismStatus === 'Não Batizado' && (
                          <button
                            type="button"
                            onClick={() => handleEnrollInClass(m)}
                            className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 hover:bg-amber-100"
                          >
                            <BookOpen className="h-3 w-3" />
                            Inscrever na Classe
                          </button>
                        )}
                        {canManage && m.baptismStatus !== 'Batizado' && (
                          <button
                            type="button"
                            onClick={() => openBaptizeForMember(m)}
                            className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
                          >
                            <Droplets className="h-3 w-3" />
                            Registar Baptismo
                          </button>
                        )}
                        {canManage && m.baptismStatus === 'Batizado' && (
                          <button
                            type="button"
                            onClick={() => openBaptizeForMember(m)}
                            className="text-xs font-medium text-slate-600 hover:text-slate-900 hover:underline"
                          >
                            Atualizar registo
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Registar Baptismo nas Águas
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleConfirmBaptism} className="space-y-4 p-6">
              {baptizeTarget ? (
                <p className="text-sm text-slate-600">
                  Membro: <strong className="text-slate-900">{baptizeTarget.fullName}</strong>
                </p>
              ) : (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Selecionar Candidato *
                  </label>
                  <select
                    required
                    value={selectedMemberId}
                    onChange={(e) => setSelectedMemberId(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  >
                    {nonBaptizedCandidates.length === 0 ? (
                      <option value="">Todos os membros já estão batizados</option>
                    ) : (
                      nonBaptizedCandidates.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.fullName} ({m.baptismStatus})
                        </option>
                      ))
                    )}
                  </select>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Data do Baptismo *
                </label>
                <input
                  type="date"
                  required
                  value={baptizeDate}
                  onChange={(e) => setBaptizeDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Local do Baptismo *
                </label>
                <input
                  type="text"
                  required
                  value={baptizePlace}
                  onChange={(e) => setBaptizePlace(e.target.value)}
                  placeholder="Ex: Praia da Samba, Rio Kwanza, Tanque Sede"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={!baptizeTarget && nonBaptizedCandidates.length === 0}
                  className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
                >
                  Confirmar Baptismo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      </div>

      {cardMember && (
        <BaptismCardModal
          member={cardMember}
          profile={profile}
          onClose={() => setCardMember(null)}
        />
      )}
    </div>
  );
};
