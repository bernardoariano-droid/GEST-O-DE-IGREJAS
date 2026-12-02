import React, { useState, useMemo } from 'react';
import {
  Search,
  ArrowUpRight,
  ArrowDownRight,
  Download,
  Trash2,
  Pencil,
  X,
  Plus,
  Printer,
} from 'lucide-react';
import {
  ChurchProfile,
  EXPENSE_CATEGORIES,
  ExpenseCategory,
  FinancialTransaction,
  INCOME_CATEGORIES,
  IncomeCategory,
  Member,
  PAYMENT_METHODS,
  PaymentMethod,
  TransactionType,
} from '../types/church';
import { DocumentHeaderBanner, DocumentFooterNote } from './DocumentHeaderBanner';
import {
  exportToCsv,
  formatDateAO,
  formatKz,
  formatMonthYearAO,
  generateId,
  getMonthKey,
} from '../utils/formatters';

interface FinancePageProps {
  profile: ChurchProfile;
  transactions: FinancialTransaction[];
  members: Member[];
  onAddTransaction: (trx: FinancialTransaction) => void;
  onUpdateTransaction: (trx: FinancialTransaction) => void;
  onDeleteTransaction: (id: string) => void;
  openCreateTrigger: number;
}

const QUICK_AMOUNTS = [2000, 5000, 10000, 25000, 50000, 100000];

export const FinancePage: React.FC<FinancePageProps> = ({
  profile,
  transactions,
  members,
  onAddTransaction,
  onUpdateTransaction,
  onDeleteTransaction,
  openCreateTrigger,
}) => {
  const [typeFilter, setTypeFilter] = useState<'Todos' | TransactionType>('Todos');
  const [monthFilter, setMonthFilter] = useState<string>('Todos');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTrx, setEditingTrx] = useState<FinancialTransaction | null>(null);
  const [receiptTrx, setReceiptTrx] = useState<FinancialTransaction | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const [formType, setFormType] = useState<TransactionType>('Entrada');
  const [formDate, setFormDate] = useState(new Date().toISOString().slice(0, 10));
  const [formCategory, setFormCategory] = useState<IncomeCategory | ExpenseCategory>('Dízimo');
  const [formAmount, setFormAmount] = useState<string>('');
  const [formMethod, setFormMethod] = useState<PaymentMethod>('Numerário (Cash)');
  const [formMemberId, setFormMemberId] = useState<string>('');
  const [formServiceRef, setFormServiceRef] = useState<string>('Culto Dominical');
  const [formDescription, setFormDescription] = useState<string>('');
  const [formReceipt, setFormReceipt] = useState<string>('');

  React.useEffect(() => {
    if (openCreateTrigger > 0) {
      openCreateModal('Entrada');
    }
  }, [openCreateTrigger]);

  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    for (const t of transactions) set.add(getMonthKey(t.date));
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [transactions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...transactions]
      .filter((t) => {
        if (typeFilter !== 'Todos' && t.type !== typeFilter) return false;
        if (monthFilter !== 'Todos' && getMonthKey(t.date) !== monthFilter) return false;
        if (!q) return true;
        return (
          t.receiptCode.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          (t.memberName ?? '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [transactions, typeFilter, monthFilter, search]);

  const summary = useMemo(() => {
    const entries = filtered.filter((t) => t.type === 'Entrada');
    const exits = filtered.filter((t) => t.type === 'Saída');
    const totalIncome = entries.reduce((acc, t) => acc + t.amount, 0);
    const totalTithes = entries
      .filter((t) => t.category === 'Dízimo')
      .reduce((acc, t) => acc + t.amount, 0);
    const totalOfferings = totalIncome - totalTithes;
    const totalExpense = exits.reduce((acc, t) => acc + t.amount, 0);
    return {
      totalIncome,
      totalTithes,
      totalOfferings,
      totalExpense,
      balance: totalIncome - totalExpense,
    };
  }, [filtered]);

  function openCreateModal(defaultType: TransactionType) {
    setEditingTrx(null);
    const today = new Date().toISOString().slice(0, 10);
    const prefix = defaultType === 'Entrada' ? 'REC' : 'PAG';
    const seq = String(transactions.length + 1).padStart(4, '0');
    setFormType(defaultType);
    setFormDate(today);
    setFormCategory(defaultType === 'Entrada' ? 'Dízimo' : 'Energia (ENDE)');
    setFormAmount('');
    setFormMethod('Numerário (Cash)');
    setFormMemberId('');
    setFormServiceRef('Culto Dominical');
    setFormDescription('');
    setFormReceipt(`${prefix}-${today.slice(0, 4)}-${seq}`);
    setModalOpen(true);
  }

  function openEditModal(trx: FinancialTransaction) {
    setEditingTrx(trx);
    setFormType(trx.type);
    setFormDate(trx.date);
    setFormCategory(trx.category);
    setFormAmount(String(trx.amount));
    setFormMethod(trx.paymentMethod);
    setFormMemberId(trx.memberId ?? '');
    setFormServiceRef(trx.serviceRef ?? '');
    setFormDescription(trx.description);
    setFormReceipt(trx.receiptCode);
    setModalOpen(true);
  }

  function handleTypeSwitch(newType: TransactionType) {
    setFormType(newType);
    setFormCategory(newType === 'Entrada' ? 'Dízimo' : 'Energia (ENDE)');
    if (!editingTrx) {
      const prefix = newType === 'Entrada' ? 'REC' : 'PAG';
      const seq = String(transactions.length + 1).padStart(4, '0');
      setFormReceipt(`${prefix}-${formDate.slice(0, 4)}-${seq}`);
    }
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const numericAmount = Number(formAmount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) return;

    const selectedMember = members.find((m) => m.id === formMemberId);
    const payload: FinancialTransaction = {
      id: editingTrx ? editingTrx.id : generateId('TRX'),
      receiptCode: formReceipt.trim() || generateId(formType === 'Entrada' ? 'REC' : 'PAG'),
      date: formDate,
      type: formType,
      category: formCategory,
      amount: numericAmount,
      paymentMethod: formMethod,
      memberId: formType === 'Entrada' && selectedMember ? selectedMember.id : undefined,
      memberName: formType === 'Entrada' && selectedMember ? selectedMember.fullName : undefined,
      serviceRef: formType === 'Entrada' ? formServiceRef.trim() || undefined : undefined,
      description: formDescription.trim() || formCategory,
    };

    if (editingTrx) {
      onUpdateTransaction(payload);
    } else {
      onAddTransaction(payload);
    }
    setModalOpen(false);
  }

  function handleExportCsv() {
    exportToCsv(
      `tesouraria-${monthFilter === 'Todos' ? 'completo' : monthFilter}.csv`,
      [
        'Comprovativo',
        'Data',
        'Tipo',
        'Categoria',
        'Valor (AOA)',
        'Meio de Pagamento',
        'Dizimista / Membro',
        'Culto / Referência',
        'Descrição',
      ],
      filtered.map((t) => [
        t.receiptCode,
        formatDateAO(t.date),
        t.type,
        t.category,
        t.amount,
        t.paymentMethod,
        t.memberName ?? '',
        t.serviceRef ?? '',
        t.description,
      ])
    );
  }

  const activeCategories = formType === 'Entrada' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  return (
    <>
    <div className={`space-y-6 ${receiptTrx ? 'no-print' : ''}`}>
      {/* KPI Totals */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs font-medium text-slate-500">Total de Dízimos</span>
          <p className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums">
            {formatKz(summary.totalTithes)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs font-medium text-slate-500">Ofertas & Primícias</span>
          <p className="mt-1 font-mono text-xl font-semibold text-emerald-700 tabular-nums">
            {formatKz(summary.totalOfferings)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs font-medium text-slate-500">Saídas / Despesas</span>
          <p className="mt-1 font-mono text-xl font-semibold text-red-700 tabular-nums">
            {formatKz(summary.totalExpense)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs font-medium text-slate-500">Saldo do Período</span>
          <p
            className={`mt-1 font-mono text-xl font-semibold tabular-nums ${
              summary.balance >= 0 ? 'text-[#1666F5]' : 'text-red-700'
            }`}
          >
            {formatKz(summary.balance)}
          </p>
        </div>
      </div>

      {/* Filters & Quick Actions */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(['Todos', 'Entrada', 'Saída'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  typeFilter === t
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t === 'Todos' ? 'Todos' : t === 'Entrada' ? 'Entradas' : 'Saídas'}
              </button>
            ))}
          </div>

          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-700 focus:border-[#1666F5] focus:outline-none"
            aria-label="Filtrar por mês"
          >
            <option value="Todos">Todos os Meses</option>
            {availableMonths.map((mk) => (
              <option key={mk} value={mk}>
                {formatMonthYearAO(mk)}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:flex-none">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Pesquisar recibo, membro, categoria..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs focus:border-[#1666F5] focus:outline-none sm:w-56"
            />
          </div>

          <button
            type="button"
            onClick={() => openCreateModal('Saída')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800 hover:bg-red-100 whitespace-nowrap shrink-0"
          >
            <ArrowDownRight className="h-3.5 w-3.5" />
            Registar Saída
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            Exportar CSV
          </button>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-700">
              Sem lançamentos financeiros para os critérios selecionados.
            </p>
            <button
              type="button"
              onClick={() => openCreateModal('Entrada')}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#1666F5] px-4 py-2 text-xs font-medium text-white hover:bg-[#0F54D6]"
            >
              <Plus className="h-3.5 w-3.5" />
              Registar Primeiro Lançamento
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="px-4 py-3">Data</th>
                  <th className="px-4 py-3">Comprovativo</th>
                  <th className="px-4 py-3">Categoria & Descrição</th>
                  <th className="px-4 py-3">Meio de Pagamento</th>
                  <th className="px-4 py-3 text-right">Valor (Kz)</th>
                  <th className="px-4 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((trx) => (
                  <tr key={trx.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {formatDateAO(trx.date)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {trx.receiptCode}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        {trx.type === 'Entrada' ? (
                          <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        ) : (
                          <ArrowDownRight className="h-3.5 w-3.5 shrink-0 text-red-600" />
                        )}
                        <span className="font-medium text-slate-900">{trx.category}</span>
                        {trx.memberName && (
                          <span className="text-xs text-slate-500">· {trx.memberName}</span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {trx.description}
                        {trx.serviceRef ? ` · ${trx.serviceRef}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      {trx.paymentMethod}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap ${
                        trx.type === 'Entrada' ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {trx.type === 'Entrada' ? '+' : '-'} {formatKz(trx.amount)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setReceiptTrx(trx)}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-blue-50 hover:text-[#1666F5]"
                          aria-label="Emitir recibo oficial"
                          title="Emitir Recibo / Comprovativo"
                        >
                          <Printer className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(trx)}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          aria-label="Editar lançamento"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        {deleteConfirmId === trx.id ? (
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteTransaction(trx.id);
                              setDeleteConfirmId(null);
                            }}
                            className="rounded-md bg-red-600 px-2 py-1 text-xs font-medium text-white hover:bg-red-700"
                          >
                            Confirmar
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setDeleteConfirmId(trx.id)}
                            className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                            aria-label="Apagar lançamento"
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

      {/* Add / Edit Transaction Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                {editingTrx ? 'Editar Movimento Financeiro' : 'Novo Lançamento de Tesouraria'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 p-6">
              <div className="flex gap-2 rounded-lg bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => handleTypeSwitch('Entrada')}
                  className={`flex-1 rounded-md py-2 text-xs font-semibold transition-colors ${
                    formType === 'Entrada'
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Entrada (Dízimo / Oferta)
                </button>
                <button
                  type="button"
                  onClick={() => handleTypeSwitch('Saída')}
                  className={`flex-1 rounded-md py-2 text-xs font-semibold transition-colors ${
                    formType === 'Saída'
                      ? 'bg-red-700 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Saída (Despesa / Pagamento)
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Data *</label>
                  <input
                    type="date"
                    required
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Nº Comprovativo / Recibo
                  </label>
                  <input
                    type="text"
                    required
                    value={formReceipt}
                    onChange={(e) => setFormReceipt(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Categoria *
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) =>
                      setFormCategory(e.target.value as IncomeCategory | ExpenseCategory)
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  >
                    {activeCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Meio de Pagamento *
                  </label>
                  <select
                    value={formMethod}
                    onChange={(e) => setFormMethod(e.target.value as PaymentMethod)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  >
                    {PAYMENT_METHODS.map((pm) => (
                      <option key={pm} value={pm}>
                        {pm}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Valor em Kwanzas (Kz) *
                </label>
                <input
                  type="number"
                  min={1}
                  step="any"
                  required
                  value={formAmount}
                  onChange={(e) => setFormAmount(e.target.value)}
                  placeholder="Ex: 50000"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-base font-semibold focus:border-[#1666F5] focus:outline-none"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {QUICK_AMOUNTS.map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setFormAmount(String(val))}
                      className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-[11px] text-slate-700 hover:bg-slate-100 tabular-nums"
                    >
                      {val.toLocaleString('pt-PT')} Kz
                    </button>
                  ))}
                </div>
              </div>

              {formType === 'Entrada' && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Membro / Dizimista (Opcional)
                    </label>
                    <select
                      value={formMemberId}
                      onChange={(e) => setFormMemberId(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                    >
                      <option value="">Congregação / Anónimo</option>
                      {members.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.fullName} ({m.memberCode})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Culto / Referência
                    </label>
                    <input
                      type="text"
                      value={formServiceRef}
                      onChange={(e) => setFormServiceRef(e.target.value)}
                      placeholder="Ex: Culto Dominical, EBD, Secretaria"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Descrição / Observação
                </label>
                <input
                  type="text"
                  required
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder={
                    formType === 'Entrada'
                      ? 'Ex: Dízimo mensal entregue no culto / Oferta de missões'
                      : 'Ex: Recarga pré-pago ENDE / Compra de cestas básicas'
                  }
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
                  {editingTrx ? 'Guardar Alterações' : 'Registar Movimento'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>

      {/* Printable Receipt / Payment Voucher Modal */}
      {receiptTrx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 print:static print:bg-white print:p-0">
          <div className="max-h-[94vh] w-full max-w-xl overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl print:max-h-none print:overflow-visible print:border-0 print:shadow-none">
            <div className="no-print flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  {receiptTrx.type === 'Entrada'
                    ? 'Recibo Oficial de Contribuição'
                    : 'Comprovativo de Pagamento / Saída'}
                </h2>
                <p className="text-xs font-mono text-slate-500">{receiptTrx.receiptCode}</p>
              </div>
              <button
                type="button"
                onClick={() => setReceiptTrx(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 p-6 print:p-2">
              <div className="rounded-xl border border-slate-200 bg-white p-6 text-xs text-slate-700 space-y-4 print:border-slate-300">
                <DocumentHeaderBanner
                  profile={profile}
                  documentTitle={
                    receiptTrx.type === 'Entrada'
                      ? 'Recibo de Contribuição'
                      : 'Comprovativo de Pagamento'
                  }
                  documentSubtitle={`Documento Nº ${receiptTrx.receiptCode}`}
                  compact
                />

                <div className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-4 border border-slate-200/80">
                  <div>
                    <span className="block text-[11px] text-slate-500">Data do Lançamento</span>
                    <span className="font-mono font-semibold text-slate-900">
                      {formatDateAO(receiptTrx.date)}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-slate-500">Valor em Kwanzas</span>
                    <span
                      className={`font-mono text-sm font-bold tabular-nums ${
                        receiptTrx.type === 'Entrada' ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {formatKz(receiptTrx.amount)}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-slate-500">Rubrica / Categoria</span>
                    <span className="font-semibold text-slate-900">{receiptTrx.category}</span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-slate-500">Meio de Pagamento</span>
                    <span className="font-medium text-slate-900">{receiptTrx.paymentMethod}</span>
                  </div>
                  <div className="col-span-2">
                    <span className="block text-[11px] text-slate-500">
                      {receiptTrx.type === 'Entrada' ? 'Contribuinte / Origem' : 'Referência / Descrição'}
                    </span>
                    <span className="font-medium text-slate-900">
                      {receiptTrx.memberName
                        ? `${receiptTrx.memberName} — ${receiptTrx.description}`
                        : receiptTrx.description}
                      {receiptTrx.serviceRef ? ` (${receiptTrx.serviceRef})` : ''}
                    </span>
                  </div>
                </div>

                <div className="mt-8 flex flex-col justify-between gap-6 pt-4 sm:flex-row sm:items-end">
                  <p className="font-mono text-[11px] text-slate-500">
                    {profile.municipality}, {profile.province} ·{' '}
                    {formatDateAO(new Date().toISOString().slice(0, 10))}
                  </p>
                  <div className="w-56 border-t border-slate-400 pt-1.5 text-center">
                    <p className="font-semibold text-slate-900">Tesouraria Institucional</p>
                    <p className="text-[11px] text-slate-500">{profile.name}</p>
                  </div>
                </div>

                <DocumentFooterNote profile={profile} />
              </div>

              <div className="no-print flex justify-end gap-2 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setReceiptTrx(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Fechar
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1666F5] px-4 py-2 text-xs font-medium text-white hover:bg-[#0F54D6]"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Imprimir Recibo
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
