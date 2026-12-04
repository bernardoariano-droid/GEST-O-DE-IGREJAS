import React, { useState, useMemo, useEffect } from 'react';
import { Check, Download, Printer, FileBarChart2, FileText, FileDown } from 'lucide-react';
import { ChurchProfile, FinancialTransaction, Member } from '../types/church';
import {
  exportToCsv,
  formatDateAO,
  formatKz,
  formatKzCompact,
  formatMonthShortAO,
  formatMonthYearAO,
  getMonthKey,
} from '../utils/formatters';
import { DocumentHeaderBanner, DocumentFooterNote } from './DocumentHeaderBanner';
import { BaptismCardModal } from './BaptismCardModal';
import { sanitizeText } from '../utils/validation';

interface ReportsPageProps {
  profile: ChurchProfile;
  transactions: FinancialTransaction[];
  members: Member[];
  roles?: string[];
  canViewFinancialReports?: boolean;
  canViewDocuments?: boolean;
  canManageMembers?: boolean;
  onUpdateMember?: (member: Member) => void;
}

export const ReportsPage: React.FC<ReportsPageProps> = ({
  profile,
  transactions,
  members,
  roles = [],
  canViewFinancialReports = true,
  canViewDocuments = true,
  canManageMembers = false,
  onUpdateMember,
}) => {
  const initialTab: 'financeiro' | 'documentos' = canViewFinancialReports
    ? 'financeiro'
    : 'documentos';
  const [activeTab, setActiveTab] = useState<'financeiro' | 'documentos'>(initialTab);
  const [docType, setDocType] = useState<'baptismo' | 'declaracao' | 'transferencia'>('baptismo');
  const [docMemberId, setDocMemberId] = useState<string>(members[0]?.id ?? '');
  const [docDestination, setDocDestination] = useState<string>('Congregação Irmã em Angola');
  const [baptismCardPreviewOpen, setBaptismCardPreviewOpen] = useState(false);
  const [declFields, setDeclFields] = useState({
    conversionDate: '',
    baptismDate: '',
    consecrationDate: '',
    consecrationRole: '',
  });
  const [declSaved, setDeclSaved] = useState(false);

  const resolvedTab: 'financeiro' | 'documentos' =
    activeTab === 'financeiro' && !canViewFinancialReports && canViewDocuments
      ? 'documentos'
      : activeTab === 'documentos' && !canViewDocuments && canViewFinancialReports
      ? 'financeiro'
      : activeTab;

  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    for (const t of transactions) set.add(getMonthKey(t.date));
    const list = Array.from(set).sort((a, b) => b.localeCompare(a));
    if (list.length === 0) {
      return [new Date().toISOString().slice(0, 7)];
    }
    return list;
  }, [transactions]);

  const [selectedMonth, setSelectedMonth] = useState<string>(availableMonths[0]);

  const activeMonth = availableMonths.includes(selectedMonth)
    ? selectedMonth
    : availableMonths[0];

  const monthTransactions = useMemo(
    () =>
      transactions
        .filter((t) => getMonthKey(t.date) === activeMonth)
        .sort((a, b) => a.date.localeCompare(b.date)),
    [transactions, activeMonth]
  );

  const report = useMemo(() => {
    const entries = monthTransactions.filter((t) => t.type === 'Entrada');
    const exits = monthTransactions.filter((t) => t.type === 'Saída');

    const totalIncome = entries.reduce((acc, t) => acc + t.amount, 0);
    const totalExpenses = exits.reduce((acc, t) => acc + t.amount, 0);
    const netBalance = totalIncome - totalExpenses;

    const incomeByCategory = new Map<string, { count: number; total: number }>();
    for (const e of entries) {
      const curr = incomeByCategory.get(e.category) ?? { count: 0, total: 0 };
      curr.count += 1;
      curr.total += e.amount;
      incomeByCategory.set(e.category, curr);
    }

    const expenseByCategory = new Map<string, { count: number; total: number }>();
    for (const x of exits) {
      const curr = expenseByCategory.get(x.category) ?? { count: 0, total: 0 };
      curr.count += 1;
      curr.total += x.amount;
      expenseByCategory.set(x.category, curr);
    }

    const byPaymentMethod = new Map<string, { income: number; expense: number }>();
    for (const t of monthTransactions) {
      const curr = byPaymentMethod.get(t.paymentMethod) ?? { income: 0, expense: 0 };
      if (t.type === 'Entrada') curr.income += t.amount;
      else curr.expense += t.amount;
      byPaymentMethod.set(t.paymentMethod, curr);
    }

    const titheContributors = new Map<string, { name: string; count: number; total: number }>();
    for (const t of entries) {
      if (t.category === 'Dízimo') {
        const key = t.memberId ?? t.memberName ?? 'Anónimo';
        const curr = titheContributors.get(key) ?? {
          name: t.memberName ?? 'Dizimista Não Identificado',
          count: 0,
          total: 0,
        };
        curr.count += 1;
        curr.total += t.amount;
        titheContributors.set(key, curr);
      }
    }

    return {
      totalIncome,
      totalExpenses,
      netBalance,
      incomeBreakdown: Array.from(incomeByCategory.entries())
        .map(([category, v]) => ({
          category,
          ...v,
          pct: totalIncome > 0 ? (v.total / totalIncome) * 100 : 0,
        }))
        .sort((a, b) => b.total - a.total),
      expenseBreakdown: Array.from(expenseByCategory.entries())
        .map(([category, v]) => ({
          category,
          ...v,
          pct: totalExpenses > 0 ? (v.total / totalExpenses) * 100 : 0,
        }))
        .sort((a, b) => b.total - a.total),
      paymentBreakdown: Array.from(byPaymentMethod.entries()).map(([method, v]) => ({
        method,
        ...v,
      })),
      titheContributors: Array.from(titheContributors.values()).sort((a, b) => b.total - a.total),
    };
  }, [monthTransactions]);

  // Previous months comparison
  const monthlyTrend = useMemo(() => {
    const map = new Map<string, { tithes: number; offerings: number; expenses: number }>();
    for (const t of transactions) {
      const mk = getMonthKey(t.date);
      const curr = map.get(mk) ?? { tithes: 0, offerings: 0, expenses: 0 };
      if (t.type === 'Entrada') {
        if (t.category === 'Dízimo') curr.tithes += t.amount;
        else curr.offerings += t.amount;
      } else {
        curr.expenses += t.amount;
      }
      map.set(mk, curr);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([month, v]) => ({ month, ...v }));
  }, [transactions]);

  const maxTrendValue = useMemo(() => {
    const maxV = Math.max(
      100_000,
      ...monthlyTrend.flatMap((m) => [m.tithes + m.offerings, m.expenses])
    );
    return Math.ceil(maxV / 50_000) * 50_000;
  }, [monthlyTrend]);

  function handleExportMonthCsv() {
    exportToCsv(
      `relatorio-financeiro-${activeMonth}.csv`,
      [
        'Data',
        'Comprovativo',
        'Tipo',
        'Categoria',
        'Membro / Origem',
        'Meio de Pagamento',
        'Descrição',
        'Entrada (AOA)',
        'Saída (AOA)',
      ],
      monthTransactions.map((t) => [
        formatDateAO(t.date),
        t.receiptCode,
        t.type,
        t.category,
        t.memberName ?? t.serviceRef ?? '',
        t.paymentMethod,
        t.description,
        t.type === 'Entrada' ? t.amount : 0,
        t.type === 'Saída' ? t.amount : 0,
      ])
    );
  }

  const selectedDocMember = members.find((m) => m.id === docMemberId) ?? members[0];
  const todayFormatted = formatDateAO(new Date().toISOString().slice(0, 10));

  useEffect(() => {
    if (!selectedDocMember) {
      setDeclFields({
        conversionDate: '',
        baptismDate: '',
        consecrationDate: '',
        consecrationRole: '',
      });
      setDeclSaved(false);
      return;
    }
    setDeclFields({
      conversionDate: selectedDocMember.conversionDate ?? '',
      baptismDate: selectedDocMember.baptismDate ?? '',
      consecrationDate: selectedDocMember.consecrationDate ?? '',
      consecrationRole: selectedDocMember.consecrationRole ?? '',
    });
    setDeclSaved(false);
  }, [
    selectedDocMember?.id,
    selectedDocMember?.conversionDate,
    selectedDocMember?.baptismDate,
    selectedDocMember?.consecrationDate,
    selectedDocMember?.consecrationRole,
  ]);

  function handleSaveDeclFields() {
    if (!selectedDocMember || !onUpdateMember || !canManageMembers) return;
    const conversionDate = declFields.conversionDate.trim() || undefined;
    const baptismDate = declFields.baptismDate.trim() || undefined;
    const consecrationDate = declFields.consecrationDate.trim() || undefined;
    const consecrationRole = sanitizeText(declFields.consecrationRole, 80) || undefined;
    onUpdateMember({
      ...selectedDocMember,
      conversionDate,
      baptismStatus: baptismDate ? 'Batizado' : selectedDocMember.baptismStatus,
      baptismDate,
      consecrationDate,
      consecrationRole,
    });
    setDeclSaved(true);
    setTimeout(() => setDeclSaved(false), 3000);
  }

  const declarationAddressClause = useMemo(() => {
    if (!selectedDocMember) return '';
    const parts = [
      selectedDocMember.neighborhood?.trim() ? `em ${selectedDocMember.neighborhood.trim()}` : '',
      selectedDocMember.municipality?.trim()
        ? `Município de ${selectedDocMember.municipality.trim()}`
        : '',
      selectedDocMember.province?.trim() ? `Província de ${selectedDocMember.province.trim()}` : '',
    ].filter(Boolean);
    return parts.length > 0 ? `, residente ${parts.join(', ')}` : '';
  }, [selectedDocMember]);

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-1">
          {canViewFinancialReports && (
            <button
              type="button"
              onClick={() => setActiveTab('financeiro')}
              className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                resolvedTab === 'financeiro'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileBarChart2 className="h-3.5 w-3.5" />
              Relatórios Financeiros Mensais
            </button>
          )}
          {canViewDocuments && (
            <button
              type="button"
              onClick={() => setActiveTab('documentos')}
              className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                resolvedTab === 'documentos'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              Documentos & Certificados
            </button>
          )}
        </div>
      </div>

      {resolvedTab === 'documentos' ? (
        <div className="space-y-6">
          <div className="no-print grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Tipo de Documento
              </label>
              <select
                value={docType}
                onChange={(e) =>
                  setDocType(e.target.value as 'baptismo' | 'declaracao' | 'transferencia')
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
              >
                <option value="baptismo">Certificado de Baptismo</option>
                <option value="declaracao">Declaração de Membro Ativo</option>
                <option value="transferencia">Carta de Transferência</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Selecionar Membro
              </label>
              <select
                value={selectedDocMember?.id ?? ''}
                onChange={(e) => setDocMemberId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.fullName} ({m.memberCode})
                  </option>
                ))}
              </select>
            </div>

            {docType === 'transferencia' ? (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Igreja / Local de Destino
                </label>
                <input
                  type="text"
                  value={docDestination}
                  onChange={(e) => setDocDestination(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                />
              </div>
            ) : (
              <div className="flex flex-wrap items-end gap-2">
                {docType === 'baptismo' && selectedDocMember && (
                  <button
                    type="button"
                    onClick={() => setBaptismCardPreviewOpen(true)}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#1666F5] px-4 py-2 text-sm font-medium text-white hover:bg-[#0F54D6] whitespace-nowrap"
                  >
                    <FileDown className="h-4 w-4" />
                    Cartão PDF
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => window.print()}
                  className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium whitespace-nowrap ${
                    docType === 'baptismo'
                      ? 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                      : 'w-full bg-[#1666F5] text-white hover:bg-[#0F54D6]'
                  }`}
                >
                  <Printer className="h-4 w-4" />
                  Imprimir
                </button>
              </div>
            )}

            {docType === 'declaracao' && selectedDocMember && (
              <div className="sm:col-span-3 space-y-3 border-t border-slate-200 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Campos Opcionais da Declaração Oficial (deixe vazio para omitir no documento)
                  </p>
                  {canManageMembers && onUpdateMember && (
                    <button
                      type="button"
                      onClick={handleSaveDeclFields}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                    >
                      {declSaved ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-600" />
                          Guardado na ficha
                        </>
                      ) : (
                        'Guardar na ficha do membro'
                      )}
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Data de Conversão
                    </label>
                    <input
                      type="date"
                      value={declFields.conversionDate}
                      onChange={(e) =>
                        setDeclFields((prev) => ({ ...prev, conversionDate: e.target.value }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-[#1666F5] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Data de Baptismo
                    </label>
                    <input
                      type="date"
                      value={declFields.baptismDate}
                      onChange={(e) =>
                        setDeclFields((prev) => ({ ...prev, baptismDate: e.target.value }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-[#1666F5] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Data de Consagração
                    </label>
                    <input
                      type="date"
                      value={declFields.consecrationDate}
                      onChange={(e) =>
                        setDeclFields((prev) => ({ ...prev, consecrationDate: e.target.value }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-[#1666F5] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Tipo de Cargo da Consagração
                    </label>
                    <input
                      type="text"
                      list="reports-consecration-roles"
                      maxLength={80}
                      placeholder="Ex: Diácono, Presbítero..."
                      value={declFields.consecrationRole}
                      onChange={(e) =>
                        setDeclFields((prev) => ({ ...prev, consecrationRole: e.target.value }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-[#1666F5] focus:outline-none"
                    />
                    {roles.length > 0 && (
                      <datalist id="reports-consecration-roles">
                        {roles.map((r) => (
                          <option key={r} value={r} />
                        ))}
                      </datalist>
                    )}
                  </div>
                </div>
              </div>
            )}

            {docType === 'transferencia' && (
              <div className="sm:col-span-3 flex justify-end">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#1666F5] px-4 py-2 text-sm font-medium text-white hover:bg-[#0F54D6]"
                >
                  <Printer className="h-4 w-4" />
                  Imprimir Carta de Transferência
                </button>
              </div>
            )}
          </div>

          {selectedDocMember && (
            <div className="mx-auto max-w-3xl rounded-xl border-2 border-slate-300 bg-white p-10">
              <DocumentHeaderBanner
                profile={profile}
                documentTitle={
                  docType === 'baptismo'
                    ? 'Certificado de Baptismo nas Águas'
                    : docType === 'declaracao'
                      ? 'Declaração Oficial de Membro'
                      : 'Carta de Recomendação e Transferência'
                }
              />

              <div className="my-8 space-y-4 text-sm leading-relaxed text-slate-700">
                {docType === 'baptismo' && (
                  <>
                    <p>
                      Certificamos para os devidos fins eclesiásticos que{' '}
                      <strong className="text-slate-900">{selectedDocMember.fullName}</strong>,
                      portador(a) do Cartão de Membro nº{' '}
                      <span className="font-mono font-semibold">{selectedDocMember.memberCode}</span>,
                      {selectedDocMember.baptismStatus === 'Batizado'
                        ? ` foi devidamente batizado(a) por imersão nas águas em nome do Pai, do Filho e do Espírito Santo no dia ${
                            selectedDocMember.baptismDate
                              ? formatDateAO(selectedDocMember.baptismDate)
                              : '—'
                          }, em ${selectedDocMember.baptismPlace || profile.congregation}.`
                        : ' encontra-se registado(a) nesta congregação (situação batismal atual: ' +
                          selectedDocMember.baptismStatus +
                          ').'}
                    </p>
                    <p className="italic text-slate-600">
                      “Portanto, ide, ensinai todas as nações, batizando-as em nome do Pai, e do
                      Filho, e do Espírito Santo.” — Mateus 28:19
                    </p>
                  </>
                )}

                {docType === 'declaracao' && (
                  <>
                    <p>
                      Declaramos que{' '}
                      <strong className="text-slate-900">{selectedDocMember.fullName}</strong>
                      {declarationAddressClause}, é membro em plena comunhão nesta congregação desde{' '}
                      <span className="font-mono tabular-nums">
                        {formatDateAO(selectedDocMember.memberSince)}
                      </span>
                      , exercendo o cargo/ministério de <strong>{selectedDocMember.role}</strong>, com
                      cartão de registo nº{' '}
                      <span className="font-mono tabular-nums">{selectedDocMember.memberCode}</span>.
                    </p>

                    {(declFields.conversionDate ||
                      declFields.baptismDate ||
                      declFields.consecrationDate ||
                      declFields.consecrationRole.trim()) && (
                      <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-4 print:bg-white">
                        <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          Registo Eclesiástico
                        </p>
                        <dl className="grid grid-cols-1 gap-x-8 gap-y-2.5 sm:grid-cols-2">
                          {declFields.conversionDate && (
                            <div className="flex items-baseline justify-between gap-3 border-b border-slate-200/70 pb-1.5">
                              <dt className="text-xs text-slate-500">Data de Conversão</dt>
                              <dd className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                                {formatDateAO(declFields.conversionDate)}
                              </dd>
                            </div>
                          )}
                          {declFields.baptismDate && (
                            <div className="flex items-baseline justify-between gap-3 border-b border-slate-200/70 pb-1.5">
                              <dt className="text-xs text-slate-500">Data de Baptismo</dt>
                              <dd className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                                {formatDateAO(declFields.baptismDate)}
                                {selectedDocMember.baptismPlace
                                  ? ` · ${selectedDocMember.baptismPlace}`
                                  : ''}
                              </dd>
                            </div>
                          )}
                          {declFields.consecrationDate && (
                            <div className="flex items-baseline justify-between gap-3 border-b border-slate-200/70 pb-1.5">
                              <dt className="text-xs text-slate-500">Data de Consagração</dt>
                              <dd className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                                {formatDateAO(declFields.consecrationDate)}
                              </dd>
                            </div>
                          )}
                          {declFields.consecrationRole.trim() && (
                            <div className="flex items-baseline justify-between gap-3 border-b border-slate-200/70 pb-1.5">
                              <dt className="text-xs text-slate-500">Cargo da Consagração</dt>
                              <dd className="text-xs font-semibold text-slate-900">
                                {declFields.consecrationRole.trim()}
                              </dd>
                            </div>
                          )}
                        </dl>
                      </div>
                    )}
                  </>
                )}

                {docType === 'transferencia' && (
                  <>
                    <p>
                      À estima liderança de <strong className="text-slate-900">{docDestination}</strong>,
                      saudamos na paz do Senhor Jesus Cristo.
                    </p>
                    <p>
                      Recomendamos fraternalmente o(a) irmão(ã){' '}
                      <strong className="text-slate-900">{selectedDocMember.fullName}</strong> (Cartão{' '}
                      <span className="font-mono">{selectedDocMember.memberCode}</span>), membro{' '}
                      {selectedDocMember.baptismStatus.toLowerCase()} em plena comunhão e boa conduta
                      cristã na nossa congregação, solicitando o seu acolhimento fraterno nessa
                      comunidade de fé.
                    </p>
                  </>
                )}
              </div>

              <div className="mt-12 flex flex-col justify-between gap-8 pt-6 text-xs text-slate-600 sm:flex-row sm:items-end">
                <div>
                  <p>
                    {profile.municipality}, {profile.province}, {todayFormatted}
                  </p>
                  {profile.taxId && (
                    <p className="mt-1 font-mono text-[11px] text-slate-400">
                      Registo: {profile.taxId}
                    </p>
                  )}
                </div>
                <div className="w-64 border-t border-slate-400 pt-2 text-center">
                  <p className="font-semibold text-slate-900">{profile.pastorName}</p>
                  <p>Pastor Titular / Responsável</p>
                </div>
              </div>

              <DocumentFooterNote profile={profile} />
            </div>
          )}

          {baptismCardPreviewOpen && selectedDocMember && (
            <BaptismCardModal
              member={selectedDocMember}
              profile={profile}
              onClose={() => setBaptismCardPreviewOpen(false)}
            />
          )}
        </div>
      ) : (
        <>
      {/* Control Bar */}
      <div className="no-print flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <FileBarChart2 className="h-5 w-5 text-[#1666F5]" />
          <div>
            <label htmlFor="report-month-select" className="block text-xs font-medium text-slate-500">
              Selecionar Mês de Referência
            </label>
            <select
              id="report-month-select"
              value={activeMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="mt-0.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-900 focus:border-[#1666F5] focus:outline-none"
            >
              {availableMonths.map((mk) => (
                <option key={mk} value={mk}>
                  {formatMonthYearAO(mk)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportMonthCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            Exportar Balancete CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1666F5] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#0F54D6] whitespace-nowrap shrink-0"
          >
            <Printer className="h-3.5 w-3.5" />
            Imprimir Relatório Oficial
          </button>
        </div>
      </div>

      {/* Formal Header (Visible cleanly on print and screen) */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <DocumentHeaderBanner
          profile={profile}
          documentTitle="Balancete Financeiro Mensal"
          documentSubtitle={`Período de Referência: ${formatMonthYearAO(activeMonth)}`}
          rightMeta={
            <div>
              <p className="text-xs text-slate-500">Moeda Corrente</p>
              <p className="font-mono text-sm font-semibold text-slate-900">
                Kwanza Angolano (AOA / Kz)
              </p>
            </div>
          }
        />

        {/* Summary Figures */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <span className="text-xs font-medium text-slate-500">Total de Entradas Brutas</span>
            <p className="mt-1 font-mono text-xl font-bold text-emerald-700 tabular-nums">
              {formatKz(report.totalIncome)}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <span className="text-xs font-medium text-slate-500">Total de Saídas / Custos</span>
            <p className="mt-1 font-mono text-xl font-bold text-red-700 tabular-nums">
              {formatKz(report.totalExpenses)}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <span className="text-xs font-medium text-slate-500">Resultado Líquido do Mês</span>
            <p
              className={`mt-1 font-mono text-xl font-bold tabular-nums ${
                report.netBalance >= 0 ? 'text-[#1666F5]' : 'text-red-700'
              }`}
            >
              {formatKz(report.netBalance)}
            </p>
          </div>
        </div>
      </div>

      {/* Category Breakdowns */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Income Breakdown */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 print-break-inside-avoid">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Demonstrativo de Entradas por Categoria
            </h3>
            <span className="font-mono text-xs font-semibold text-emerald-700 tabular-nums">
              {formatKz(report.totalIncome)}
            </span>
          </div>

          {report.incomeBreakdown.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">
              Sem entradas registadas neste mês.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              {report.incomeBreakdown.map((item) => (
                <div key={item.category} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800">
                      {item.category}{' '}
                      <span className="text-slate-400">({item.count} reg.)</span>
                    </span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {formatKz(item.total)}{' '}
                      <span className="text-slate-500">({item.pct.toFixed(1)}%)</span>
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-emerald-600"
                      style={{ width: `${Math.max(2, item.pct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Expense Breakdown */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 print-break-inside-avoid">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Demonstrativo de Saídas por Rubrica
            </h3>
            <span className="font-mono text-xs font-semibold text-red-700 tabular-nums">
              {formatKz(report.totalExpenses)}
            </span>
          </div>

          {report.expenseBreakdown.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">
              Sem despesas registadas neste mês.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              {report.expenseBreakdown.map((item) => (
                <div key={item.category} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800">
                      {item.category}{' '}
                      <span className="text-slate-400">({item.count} reg.)</span>
                    </span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {formatKz(item.total)}{' '}
                      <span className="text-slate-500">({item.pct.toFixed(1)}%)</span>
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-red-600"
                      style={{ width: `${Math.max(2, item.pct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Payment Methods + Monthly Comparison Chart */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6 print-break-inside-avoid">
          <h3 className="font-display text-base font-semibold text-slate-900">
            Reconciliação por Meio de Pagamento
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Conferência de caixa físico vs contas bancárias e Multicaixa
          </p>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 font-semibold">Meio de Pagamento</th>
                  <th className="py-2 text-right font-semibold">Entradas</th>
                  <th className="py-2 text-right font-semibold">Saídas</th>
                  <th className="py-2 text-right font-semibold">Saldo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.paymentBreakdown.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-slate-500">
                      Sem movimentos neste mês.
                    </td>
                  </tr>
                ) : (
                  report.paymentBreakdown.map((pm) => (
                    <tr key={pm.method}>
                      <td className="py-2.5 font-medium text-slate-800">{pm.method}</td>
                      <td className="py-2.5 text-right font-mono text-emerald-700 tabular-nums">
                        {formatKz(pm.income)}
                      </td>
                      <td className="py-2.5 text-right font-mono text-red-700 tabular-nums">
                        {formatKz(pm.expense)}
                      </td>
                      <td className="py-2.5 text-right font-mono font-semibold text-slate-900 tabular-nums">
                        {formatKz(pm.income - pm.expense)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Stacked Monthly Trend */}
        <div className="no-print rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="font-display text-base font-semibold text-slate-900">
            Evolução Mensal Comparada
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Dízimos vs Ofertas vs Despesas nos últimos meses
          </p>

          <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#1666F5]" /> Dízimos
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600" /> Ofertas
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-red-600" /> Saídas
            </span>
          </div>

          <div className="mt-3 w-full overflow-x-auto">
            <svg viewBox="0 0 500 185" className="h-44 w-full min-w-[360px]">
              {[0, 0.5, 1].map((r) => {
                const y = 150 - r * 125;
                return (
                  <g key={r}>
                    <line x1={65} y1={y} x2={485} y2={y} stroke="#E2E8F0" />
                    <text
                      x={58}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-slate-400 font-mono text-[10px]"
                    >
                      {formatKzCompact(maxTrendValue * r)}
                    </text>
                  </g>
                );
              })}

              {monthlyTrend.map((m, i) => {
                const slotW = (485 - 75) / Math.max(1, monthlyTrend.length);
                const cx = 75 + i * slotW + slotW / 2;
                const w = Math.min(20, slotW * 0.28);
                const titheH = (m.tithes / maxTrendValue) * 125;
                const offerH = (m.offerings / maxTrendValue) * 125;
                const expH = (m.expenses / maxTrendValue) * 125;
                const isSelected = m.month === activeMonth;
                return (
                  <g key={m.month}>
                    <rect
                      x={cx - w - 2}
                      y={150 - titheH - offerH}
                      width={w}
                      height={Math.max(1, offerH)}
                      fill="#16A34A"
                      rx={2}
                    />
                    <rect
                      x={cx - w - 2}
                      y={150 - titheH}
                      width={w}
                      height={Math.max(1, titheH)}
                      fill="#1666F5"
                      rx={2}
                    />
                    <rect
                      x={cx + 2}
                      y={150 - expH}
                      width={w}
                      height={Math.max(1, expH)}
                      fill="#DC2626"
                      rx={2}
                    />
                    <text
                      x={cx}
                      y={170}
                      textAnchor="middle"
                      className={`text-[10px] ${
                        isSelected ? 'fill-slate-900 font-bold' : 'fill-slate-500'
                      }`}
                    >
                      {formatMonthShortAO(m.month)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </div>

      {/* Detailed Month Ledger */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-4">
          <h3 className="font-display text-base font-semibold text-slate-900">
            Extrato Analítico do Mês · {formatMonthYearAO(activeMonth)}
          </h3>
          <p className="text-xs text-slate-500">
            Lista completa de todas as entradas e saídas conferidas no período ({monthTransactions.length}{' '}
            lançamentos)
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                <th className="px-4 py-2.5">Data</th>
                <th className="px-4 py-2.5">Doc.</th>
                <th className="px-4 py-2.5">Rubrica</th>
                <th className="px-4 py-2.5">Histórico / Membro</th>
                <th className="px-4 py-2.5">Meio</th>
                <th className="px-4 py-2.5 text-right">Entrada (Kz)</th>
                <th className="px-4 py-2.5 text-right">Saída (Kz)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {monthTransactions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    Nenhum movimento financeiro registado em {formatMonthYearAO(activeMonth)}.
                  </td>
                </tr>
              ) : (
                monthTransactions.map((t) => (
                  <tr key={t.id}>
                    <td className="px-4 py-2.5 font-mono text-slate-600 tabular-nums whitespace-nowrap">
                      {formatDateAO(t.date)}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-500 tabular-nums whitespace-nowrap">
                      {t.receiptCode}
                    </td>
                    <td className="px-4 py-2.5 font-medium text-slate-800 whitespace-nowrap">
                      {t.category}
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">
                      {t.memberName ? `${t.memberName} — ` : ''}
                      {t.description}
                    </td>
                    <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">
                      {t.paymentMethod}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-emerald-700 tabular-nums whitespace-nowrap">
                      {t.type === 'Entrada' ? formatKz(t.amount) : '—'}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-red-700 tabular-nums whitespace-nowrap">
                      {t.type === 'Saída' ? formatKz(t.amount) : '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-slate-200 bg-slate-50 font-semibold">
                <td colSpan={5} className="px-4 py-3 text-right text-slate-700">
                  TOTAIS DO MÊS:
                </td>
                <td className="px-4 py-3 text-right font-mono text-emerald-700 tabular-nums whitespace-nowrap">
                  {formatKz(report.totalIncome)}
                </td>
                <td className="px-4 py-3 text-right font-mono text-red-700 tabular-nums whitespace-nowrap">
                  {formatKz(report.totalExpenses)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Print Signature Footer */}
      <div className="hidden print-only mt-10 pt-8">
        <div className="grid grid-cols-3 gap-8 text-center text-xs text-slate-700">
          <div>
            <div className="border-t border-slate-400 pt-2">Tesouraria da Congregação</div>
          </div>
          <div>
            <div className="border-t border-slate-400 pt-2">Conselho Fiscal / Diaconia</div>
          </div>
          <div>
            <div className="border-t border-slate-400 pt-2">{profile.pastorName}</div>
          </div>
        </div>
        <DocumentFooterNote profile={profile} />
      </div>
        </>
      )}
    </div>
  );
};
