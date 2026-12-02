import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  Check,
  CheckCircle2,
  Clock3,
  CreditCard,
  Download,
  Headphones,
  Lock,
  LockOpen,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
  X,
  Ban,
} from 'lucide-react';
import {
  ANGOLA_PROVINCES,
  AuditLogEntry,
  ChurchProfile,
  ChurchStoreData,
  MultiOrganizationState,
  ORGANIZATION_TYPES,
  OrganizationAccountStatus,
  OrganizationStructureConfig,
  OrganizationType,
  STRUCTURE_PRESETS,
  SubscriptionPlan,
  SubscriptionStatus,
  SupportTicket,
} from '../types/church';
import { CreateOrganizationInput } from '../hooks/useChurchStore';
import { formatDateAO } from '../utils/formatters';
import { PERMISSION_LEVELS } from '../utils/permissions';

interface SuperAdminPageProps {
  organizations: ChurchStoreData[];
  activeOrgId: string;
  auditLogs: AuditLogEntry[];
  supportTickets: SupportTicket[];
  fullPlatformState: MultiOrganizationState;
  onCreateOrganization: (input: CreateOrganizationInput) => void;
  onUpdateOrganizationProfile: (
    orgId: string,
    profile: ChurchProfile,
    structureOverride?: OrganizationStructureConfig
  ) => void;
  onSetOrganizationStatus: (orgId: string, status: OrganizationAccountStatus) => void;
  onUpdateOrganizationSubscription: (
    orgId: string,
    plan: SubscriptionPlan,
    status: SubscriptionStatus
  ) => void;
  onAddSupportTicket: (ticket: Omit<SupportTicket, 'id' | 'createdAt'>) => void;
  onUpdateSupportTicketStatus: (ticketId: string, status: SupportTicket['status']) => void;
  onDeleteOrganization: (orgId: string) => void;
  onClearAuditLogs: () => void;
  onImportPlatformBackup: (state: MultiOrganizationState) => void;
  onResetSeed: () => void;
  openCreateTrigger: number;
}

const ACCOUNT_STATUSES: OrganizationAccountStatus[] = [
  'Ativa',
  'Em Verificação',
  'Suspensa',
];

const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  'Gratuito',
  'Essencial',
  'Institucional',
  'Denominação',
];

const SUBSCRIPTION_STATUSES: SubscriptionStatus[] = ['Ativa', 'Em Teste', 'Suspensa'];

function renderStatusBadge(status: OrganizationAccountStatus = 'Ativa') {
  if (status === 'Ativa') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
        Ativa
      </span>
    );
  }
  if (status === 'Em Verificação') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
        <Clock3 className="h-3.5 w-3.5 shrink-0" />
        Em Verificação
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 whitespace-nowrap">
      <Ban className="h-3.5 w-3.5 shrink-0" />
      Suspensa
    </span>
  );
}

export const SuperAdminPage: React.FC<SuperAdminPageProps> = ({
  organizations,
  activeOrgId,
  auditLogs,
  supportTickets,
  fullPlatformState,
  onCreateOrganization,
  onUpdateOrganizationProfile,
  onSetOrganizationStatus,
  onUpdateOrganizationSubscription,
  onAddSupportTicket,
  onUpdateSupportTicketStatus,
  onDeleteOrganization,
  onClearAuditLogs,
  onImportPlatformBackup,
  onResetSeed,
  openCreateTrigger,
}) => {
  const [activeTab, setActiveTab] = useState<
    'organizacoes' | 'suporte' | 'permissoes' | 'metricas' | 'auditoria'
  >('organizacoes');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'Todas' | OrganizationType>('Todas');
  const [statusFilter, setStatusFilter] = useState<'Todos' | OrganizationAccountStatus>('Todos');

  const [feedback, setFeedback] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Support ticket modal
  const [ticketModalOpen, setTicketModalOpen] = useState(false);
  const [ticketForm, setTicketForm] = useState<{
    organizationId: string;
    requesterName: string;
    subject: string;
    priority: SupportTicket['priority'];
    notes: string;
  }>({
    organizationId: organizations[0]?.id ?? '',
    requesterName: '',
    subject: '',
    priority: 'Normal',
    notes: '',
  });

  // Create / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingOrg, setEditingOrg] = useState<ChurchStoreData | null>(null);
  const [formState, setFormState] = useState<{
    name: string;
    organizationType: OrganizationType;
    congregation: string;
    province: string;
    municipality: string;
    address: string;
    pastorName: string;
    phone: string;
    taxId: string;
    accountStatus: OrganizationAccountStatus;
    subscriptionPlan: SubscriptionPlan;
    subscriptionStatus: SubscriptionStatus;
    applyPresetStructure: boolean;
    customRolesText: string;
    customCategoriesText: string;
    customHierarchyText: string;
    customWorkerTerm: string;
    switchToNew: boolean;
  }>({
    name: '',
    organizationType: 'Igreja Pentecostal',
    congregation: 'Templo Sede',
    province: 'Luanda',
    municipality: '',
    address: '',
    pastorName: '',
    phone: '+244 ',
    taxId: '',
    accountStatus: 'Ativa',
    subscriptionPlan: 'Essencial',
    subscriptionStatus: 'Ativa',
    applyPresetStructure: true,
    customRolesText: STRUCTURE_PRESETS['Igreja Pentecostal'].roles.join(', '),
    customCategoriesText: STRUCTURE_PRESETS['Igreja Pentecostal'].memberCategories.join(', '),
    customHierarchyText: STRUCTURE_PRESETS['Igreja Pentecostal'].hierarchyLevels.join(', '),
    customWorkerTerm: STRUCTURE_PRESETS['Igreja Pentecostal'].workerTerm,
    switchToNew: false,
  });

  function showToast(msg: string) {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3500);
  }

  function openCreateModal() {
    const defaultType: OrganizationType = 'Igreja Pentecostal';
    const preset = STRUCTURE_PRESETS[defaultType];
    setEditingOrg(null);
    setFormState({
      name: '',
      organizationType: defaultType,
      congregation: 'Templo Sede',
      province: 'Luanda',
      municipality: '',
      address: '',
      pastorName: '',
      phone: '+244 ',
      taxId: '',
      accountStatus: 'Ativa',
      subscriptionPlan: 'Essencial',
      subscriptionStatus: 'Ativa',
      applyPresetStructure: true,
      customRolesText: preset.roles.join(', '),
      customCategoriesText: preset.memberCategories.join(', '),
      customHierarchyText: preset.hierarchyLevels.join(', '),
      customWorkerTerm: preset.workerTerm,
      switchToNew: false,
    });
    setModalOpen(true);
  }

  function openEditModal(org: ChurchStoreData) {
    setEditingOrg(org);
    setFormState({
      name: org.profile.name,
      organizationType: org.profile.organizationType,
      congregation: org.profile.congregation,
      province: org.profile.province,
      municipality: org.profile.municipality,
      address: org.profile.address,
      pastorName: org.profile.pastorName,
      phone: org.profile.phone,
      taxId: org.profile.taxId ?? '',
      accountStatus: org.profile.accountStatus ?? 'Ativa',
      subscriptionPlan: org.profile.subscriptionPlan ?? 'Essencial',
      subscriptionStatus: org.profile.subscriptionStatus ?? 'Ativa',
      applyPresetStructure: false,
      customRolesText: org.structure.roles.join(', '),
      customCategoriesText: org.structure.memberCategories.join(', '),
      customHierarchyText: org.structure.hierarchyLevels.join(', '),
      customWorkerTerm: org.structure.workerTerm,
      switchToNew: false,
    });
    setModalOpen(true);
  }

  useEffect(() => {
    if (openCreateTrigger > 0) {
      setActiveTab('organizacoes');
      openCreateModal();
    }
  }, [openCreateTrigger]);

  function handleOrgTypeChange(newType: OrganizationType) {
    const preset = STRUCTURE_PRESETS[newType];
    setFormState((prev) => ({
      ...prev,
      organizationType: newType,
      customRolesText: preset.roles.join(', '),
      customCategoriesText: preset.memberCategories.join(', '),
      customHierarchyText: preset.hierarchyLevels.join(', '),
      customWorkerTerm: preset.workerTerm,
    }));
  }

  function parseCsvList(raw: string, fallback: string[]): string[] {
    const parsed = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    return parsed.length > 0 ? Array.from(new Set(parsed)) : fallback;
  }

  function handleSaveOrganization(e: React.FormEvent) {
    e.preventDefault();
    const preset = STRUCTURE_PRESETS[formState.organizationType];
    const customStructure: OrganizationStructureConfig = {
      roles: parseCsvList(formState.customRolesText, preset.roles),
      memberCategories: parseCsvList(formState.customCategoriesText, preset.memberCategories),
      hierarchyLevels: parseCsvList(formState.customHierarchyText, preset.hierarchyLevels),
      workerTerm: formState.customWorkerTerm.trim() || preset.workerTerm,
    };

    if (editingOrg) {
      onUpdateOrganizationProfile(
        editingOrg.id,
        {
          ...editingOrg.profile,
          name: formState.name.trim(),
          organizationType: formState.organizationType,
          congregation: formState.congregation.trim(),
          province: formState.province,
          municipality: formState.municipality.trim(),
          address: formState.address.trim(),
          pastorName: formState.pastorName.trim(),
          phone: formState.phone.trim(),
          taxId: formState.taxId.trim() || undefined,
          accountStatus: formState.accountStatus,
          subscriptionPlan: formState.subscriptionPlan,
          subscriptionStatus: formState.subscriptionStatus,
        },
        customStructure
      );
      setModalOpen(false);
      showToast(`Organização "${formState.name.trim()}" atualizada com sucesso.`);
      return;
    }

    onCreateOrganization({
      name: formState.name,
      organizationType: formState.organizationType,
      congregation: formState.congregation,
      province: formState.province,
      municipality: formState.municipality,
      address: formState.address,
      pastorName: formState.pastorName,
      phone: formState.phone,
      taxId: formState.taxId,
      accountStatus: formState.accountStatus,
      subscriptionPlan: formState.subscriptionPlan,
      subscriptionStatus: formState.subscriptionStatus,
      applyPresetStructure: formState.applyPresetStructure,
      customStructure,
      switchToNew: formState.switchToNew,
    });

    setModalOpen(false);
    showToast(`Organização "${formState.name.trim()}" cadastrada no armazenamento local.`);
  }

  // Global Platform Metrics (without exposing private church financial or member records)
  const globalStats = useMemo(() => {
    let activeCount = 0;
    let suspendedCount = 0;
    let verificationCount = 0;
    let activeSubscriptions = 0;
    let isolatedPrivateOrgs = 0;
    let totalUnits = 0;
    let totalSystemUsers = 0;

    for (const org of organizations) {
      const st = org.profile.accountStatus ?? 'Ativa';
      if (st === 'Ativa') activeCount++;
      else if (st === 'Suspensa') suspendedCount++;
      else verificationCount++;

      if ((org.profile.subscriptionStatus ?? 'Ativa') === 'Ativa') activeSubscriptions++;
      if (!org.profile.supportAccessGranted) isolatedPrivateOrgs++;

      totalUnits += org.congregations.length;
      totalSystemUsers += org.users.length;
    }

    const openTickets = supportTickets.filter((t) => t.status !== 'Resolvido').length;

    return {
      totalOrgs: organizations.length,
      activeCount,
      suspendedCount,
      verificationCount,
      activeSubscriptions,
      isolatedPrivateOrgs,
      totalUnits,
      totalSystemUsers,
      openTickets,
    };
  }, [organizations, supportTickets]);

  const filteredOrgs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return organizations.filter((org) => {
      const st = org.profile.accountStatus ?? 'Ativa';
      const matchesType =
        typeFilter === 'Todas' || org.profile.organizationType === typeFilter;
      const matchesStatus = statusFilter === 'Todos' || st === statusFilter;
      const matchesQuery =
        !q ||
        org.profile.name.toLowerCase().includes(q) ||
        org.profile.pastorName.toLowerCase().includes(q) ||
        org.profile.province.toLowerCase().includes(q) ||
        org.profile.municipality.toLowerCase().includes(q) ||
        (org.profile.taxId ?? '').toLowerCase().includes(q);
      return matchesType && matchesStatus && matchesQuery;
    });
  }, [organizations, search, typeFilter, statusFilter]);

  const typologyBreakdown = useMemo(() => {
    return ORGANIZATION_TYPES.map((type) => {
      const matching = organizations.filter((o) => o.profile.organizationType === type);
      const units = matching.reduce((acc, o) => acc + o.congregations.length, 0);
      const usersCount = matching.reduce((acc, o) => acc + o.users.length, 0);
      return {
        type,
        count: matching.length,
        units,
        usersCount,
      };
    });
  }, [organizations]);

  const provinceBreakdown = useMemo(() => {
    const map = new Map<string, { province: string; orgs: number; members: number; units: number }>();
    for (const org of organizations) {
      const prov = org.profile.province;
      const curr = map.get(prov) ?? { province: prov, orgs: 0, members: 0, units: 0 };
      curr.orgs += 1;
      curr.members += org.members.length;
      curr.units += org.congregations.length;
      map.set(prov, curr);
    }
    return Array.from(map.values()).sort((a, b) => b.orgs - a.orgs || b.members - a.members);
  }, [organizations]);

  function handleExportPlatformJson() {
    const blob = new Blob([JSON.stringify(fullPlatformState, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `eclesiagest-plataforma-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Backup completo da plataforma exportado.');
  }

  function handleImportPlatformFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as MultiOrganizationState;
        if (parsed && Array.isArray(parsed.organizations) && parsed.organizations.length > 0) {
          onImportPlatformBackup(parsed);
          showToast('Plataforma restaurada a partir do ficheiro JSON.');
        } else {
          showToast('Ficheiro inválido: selecione um backup completo da plataforma.');
        }
      } catch {
        showToast('Erro ao processar ficheiro JSON.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  return (
    <div className="space-y-6">
      {/* Super Admin Context Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F2347]">
            Painel do Super Administrador (Nível 1)
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Administração técnica global do EclesiaGest: organizações, assinaturas, configurações e suporte.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1666F5] px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-[#0F54D6] whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          Cadastrar Organização
        </button>
      </div>

      {/* Privacy Boundary Notice */}
      <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-[#EEF4FF] px-4 py-3 text-xs text-[#0F2347]">
        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#1666F5]" />
        <div>
          <p className="font-semibold">
            Isolamento Estrito de Painéis (Nível 1 — Acesso Técnico Global)
          </p>
          <p className="mt-0.5 text-slate-600">
            Cada perfil acede exclusivamente ao seu próprio painel. O Super Administrador gere a plataforma, organizações, assinaturas e tickets de suporte sem acesso aos painéis internos ou dados privados das igrejas.
          </p>
        </div>
      </div>

      {/* Global Gradient KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0F62FE] to-[#2778FF] p-5 text-white shadow-sm">
          <div className="relative z-10 flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/20">
              <Building2 className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="text-xs font-medium text-blue-100">Organizações Cadastradas</p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums">
                {globalStats.totalOrgs}
              </p>
              <p className="mt-1.5 text-xs text-blue-50 tabular-nums">
                {globalStats.activeCount} ativa(s) · {globalStats.suspendedCount} suspensa(s)
              </p>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#00A884] to-[#1AD1A5] p-5 text-white shadow-sm">
          <div className="relative z-10 flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/20">
              <CreditCard className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="text-xs font-medium text-emerald-50">Assinaturas Ativas</p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums">
                {globalStats.activeSubscriptions}
              </p>
              <p className="mt-1.5 text-xs text-emerald-50 tabular-nums">
                {globalStats.totalSystemUsers} utilizadores registados
              </p>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#7B42F6] to-[#A66BFF] p-5 text-white shadow-sm">
          <div className="relative z-10 flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/20">
              <ShieldCheck className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="text-xs font-medium text-purple-100">Privacidade de Dados</p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums">
                {globalStats.isolatedPrivateOrgs}/{globalStats.totalOrgs}
              </p>
              <p className="mt-1.5 text-xs text-purple-100 tabular-nums">
                Organizações com dados privados isolados
              </p>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#F5821F] to-[#FFAD4C] p-5 text-white shadow-sm">
          <div className="relative z-10 flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/20">
              <Headphones className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="text-xs font-medium text-amber-50">Tickets de Suporte</p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums">
                {globalStats.openTickets}
              </p>
              <p className="mt-1.5 text-xs text-amber-50 tabular-nums">
                {supportTickets.length} registo(s) · {globalStats.totalUnits} unidade(s)
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1">
          {[
            { id: 'organizacoes', label: `Organizações (${organizations.length})` },
            { id: 'suporte', label: `Assinaturas & Suporte (${supportTickets.length})` },
            { id: 'permissoes', label: 'Níveis de Permissões (1–11)' },
            { id: 'metricas', label: 'Tipologias & Províncias' },
            { id: 'auditoria', label: `Auditoria Local (${auditLogs.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() =>
                setActiveTab(
                  tab.id as
                    | 'organizacoes'
                    | 'suporte'
                    | 'permissoes'
                    | 'metricas'
                    | 'auditoria'
                )
              }
              className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {feedback && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          <Check className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* TAB 1: Organizations Directory */}
      {activeTab === 'organizacoes' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Pesquisar por nome, líder, província, município ou NIF/INAR..."
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 focus:border-[#1E3A5F] focus:outline-none"
              />
            </div>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'Todas' | OrganizationType)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-700 focus:border-[#1E3A5F] focus:outline-none"
              aria-label="Filtrar por tipologia"
            >
              <option value="Todas">Todas as Tipologias</option>
              {ORGANIZATION_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'Todos' | OrganizationAccountStatus)
              }
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-700 focus:border-[#1E3A5F] focus:outline-none"
              aria-label="Filtrar por estado"
            >
              <option value="Todos">Todos os Estados</option>
              {ACCOUNT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="px-4 py-3">Organização / Registo</th>
                    <th className="px-4 py-3">Natureza</th>
                    <th className="px-4 py-3">Localização</th>
                    <th className="px-4 py-3">Assinatura</th>
                    <th className="px-4 py-3">Dados Privados</th>
                    <th className="px-4 py-3">Estado</th>
                    <th className="px-4 py-3 text-right">Acções</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredOrgs.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-xs text-slate-500">
                        Nenhuma organização encontrada para os filtros selecionados.
                      </td>
                    </tr>
                  ) : (
                    filteredOrgs.map((org) => {
                      const status = org.profile.accountStatus ?? 'Ativa';
                      const isActiveOrg = org.id === activeOrgId;
                      const supportGranted = Boolean(org.profile.supportAccessGranted);

                      return (
                        <tr key={org.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3">
                            <div className="font-semibold text-slate-900">
                              {org.profile.name}
                              {isActiveOrg && (
                                <span className="ml-2 text-[11px] font-medium text-[#1E3A5F]">
                                  · Em foco
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums">
                              {org.id}
                              {org.profile.taxId ? ` · ${org.profile.taxId}` : ''}
                              {org.profile.createdAt
                                ? ` · Desde ${formatDateAO(org.profile.createdAt)}`
                                : ''}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-700">
                            <div>{org.profile.organizationType}</div>
                            <div className="mt-0.5 text-[11px] text-slate-400">
                              {org.structure.roles.length} cargos · {org.congregations.length} unidade(s) · {org.users.length} utilizador(es)
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-700">
                            <div>{org.profile.province}</div>
                            <div className="text-[11px] text-slate-500">
                              {org.profile.municipality}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-700">
                            <div className="font-semibold text-[#0F2347]">
                              {org.profile.subscriptionPlan ?? 'Essencial'}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {org.profile.subscriptionStatus ?? 'Ativa'}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs whitespace-nowrap">
                            {supportGranted ? (
                              <span className="inline-flex items-center gap-1 font-medium text-amber-700">
                                <LockOpen className="h-3.5 w-3.5 shrink-0" />
                                Suporte Autorizado
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 font-medium text-slate-600">
                                <Lock className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                                Privados (Isolados)
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3">{renderStatusBadge(status)}</td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">

                              <button
                                type="button"
                                onClick={() => openEditModal(org)}
                                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                                title="Editar dados institucionais"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>

                              {status === 'Ativa' ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onSetOrganizationStatus(org.id, 'Suspensa');
                                    showToast(`"${org.profile.name}" suspensa.`);
                                  }}
                                  className="rounded-md p-1.5 text-slate-500 hover:bg-amber-50 hover:text-amber-700"
                                  title="Suspender organização"
                                >
                                  <ShieldAlert className="h-3.5 w-3.5" />
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onSetOrganizationStatus(org.id, 'Ativa');
                                    showToast(`"${org.profile.name}" reativada.`);
                                  }}
                                  className="rounded-md p-1.5 text-slate-500 hover:bg-emerald-50 hover:text-emerald-700"
                                  title="Ativar organização"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                </button>
                              )}

                              {organizations.length > 1 &&
                                (deleteConfirmId === org.id ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onDeleteOrganization(org.id);
                                      setDeleteConfirmId(null);
                                      showToast(`Organização "${org.profile.name}" removida.`);
                                    }}
                                    className="rounded-md bg-red-600 px-2 py-1 text-xs font-medium text-white"
                                  >
                                    Confirmar
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setDeleteConfirmId(org.id)}
                                    className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                                    title="Remover organização"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                ))}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB: Assinaturas, Privacidade & Suporte */}
      {activeTab === 'suporte' && (
        <div className="space-y-6">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-6 py-4">
              <h3 className="font-display text-base font-semibold text-slate-900">
                Assinaturas & Controlo de Acesso Técnico por Organização
              </h3>
              <p className="text-xs text-slate-500">
                Gira planos de assinatura e autorizações temporárias de suporte técnico sem violar a privacidade das igrejas.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                    <th className="px-4 py-3">Organização</th>
                    <th className="px-4 py-3">Plano de Assinatura</th>
                    <th className="px-4 py-3">Estado da Assinatura</th>
                    <th className="px-4 py-3">Isolamento de Privacidade</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {organizations.map((org) => {
                    const plan = org.profile.subscriptionPlan ?? 'Essencial';
                    const subStatus = org.profile.subscriptionStatus ?? 'Ativa';
                    const supportGranted = Boolean(org.profile.supportAccessGranted);
                    return (
                      <tr key={org.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-900">{org.profile.name}</p>
                          <p className="text-[11px] text-slate-500">
                            {org.profile.organizationType} · {org.profile.province}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={plan}
                            onChange={(e) => {
                              onUpdateOrganizationSubscription(
                                org.id,
                                e.target.value as SubscriptionPlan,
                                subStatus
                              );
                              showToast(`Plano de "${org.profile.name}" atualizado.`);
                            }}
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-[#1666F5] focus:outline-none"
                          >
                            {SUBSCRIPTION_PLANS.map((p) => (
                              <option key={p} value={p}>
                                {p}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={subStatus}
                            onChange={(e) => {
                              onUpdateOrganizationSubscription(
                                org.id,
                                plan,
                                e.target.value as SubscriptionStatus
                              );
                              showToast(`Estado de assinatura atualizado.`);
                            }}
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-[#1666F5] focus:outline-none"
                          >
                            {SUBSCRIPTION_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3">
                          {supportGranted ? (
                            <span className="inline-flex items-center gap-1.5 font-medium text-amber-700">
                              <LockOpen className="h-3.5 w-3.5" />
                              Autorizado pela organização
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                              <Lock className="h-3.5 w-3.5" />
                              Bloqueado (Privacidade padrão)
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Pedidos de Suporte Técnico
                </h3>
                <p className="text-xs text-slate-500">
                  Acompanhamento de incidentes e assistência às organizações religiosas
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setTicketForm({
                    organizationId: organizations[0]?.id ?? '',
                    requesterName: organizations[0]?.profile.pastorName ?? '',
                    subject: '',
                    priority: 'Normal',
                    notes: '',
                  });
                  setTicketModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1666F5] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#0F54D6]"
              >
                <Plus className="h-3.5 w-3.5" />
                Novo Ticket
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                    <th className="px-4 py-3">Data</th>
                    <th className="px-4 py-3">Organização / Solicitante</th>
                    <th className="px-4 py-3">Assunto</th>
                    <th className="px-4 py-3">Prioridade</th>
                    <th className="px-4 py-3">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {supportTickets.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono text-slate-500 whitespace-nowrap">
                        {formatDateAO(t.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{t.organizationName}</p>
                        <p className="text-[11px] text-slate-500">{t.requesterName}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{t.subject}</p>
                        <p className="text-[11px] text-slate-500">{t.notes}</p>
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-700">{t.priority}</td>
                      <td className="px-4 py-3">
                        <select
                          value={t.status}
                          onChange={(e) => {
                            onUpdateSupportTicketStatus(
                              t.id,
                              e.target.value as SupportTicket['status']
                            );
                            showToast(`Estado do ticket ${t.id} atualizado.`);
                          }}
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs focus:border-[#1666F5] focus:outline-none"
                        >
                          <option value="Aberto">Aberto</option>
                          <option value="Em Análise">Em Análise</option>
                          <option value="Resolvido">Resolvido</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB: 11 Permission Levels Matrix */}
      {activeTab === 'permissoes' && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-6 py-4">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Estrutura dos 11 Níveis de Permissões do Sistema
            </h3>
            <p className="text-xs text-slate-500">
              Hierarquia oficial de perfis, âmbitos de actuação (plataforma, nacional, provincial, municipal, congregação, departamento, EBD e membro) e módulos autorizados.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                  <th className="px-4 py-3">Nível</th>
                  <th className="px-4 py-3">Perfil</th>
                  <th className="px-4 py-3">Âmbito</th>
                  <th className="px-4 py-3">Responsabilidades e Restrições</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {PERMISSION_LEVELS.map((perm) => (
                  <tr key={perm.level} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono font-bold text-[#1666F5] whitespace-nowrap">
                      Nível {perm.level}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900 whitespace-nowrap">
                      {perm.role}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-700 whitespace-nowrap">
                      {perm.badgeScope}
                    </td>
                    <td className="px-4 py-3 text-slate-600 leading-relaxed">
                      {perm.description}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Typology & Province Metrics */}
      {activeTab === 'metricas' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-6 py-4">
              <h3 className="font-display text-base font-semibold text-slate-900">
                Organizações por Tipologia Religiosa
              </h3>
              <p className="text-xs text-slate-500">
                Cobertura das 8 naturezas suportadas sem imposição doutrinária
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                    <th className="px-4 py-2.5">Tipologia</th>
                    <th className="px-4 py-2.5 text-right">Orgs</th>
                    <th className="px-4 py-2.5 text-right">Unidades</th>
                    <th className="px-4 py-2.5 text-right">Utilizadores</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {typologyBreakdown.map((row) => (
                    <tr key={row.type} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5 font-medium text-slate-800">{row.type}</td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-900">
                        {row.count}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-600">
                        {row.units}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-600">
                        {row.usersCount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-6 py-4">
              <h3 className="font-display text-base font-semibold text-slate-900">
                Presença por Província
              </h3>
              <p className="text-xs text-slate-500">
                Distribuição geográfica das organizações cadastradas
              </p>
            </div>
            <div className="divide-y divide-slate-100 p-6 space-y-4">
              {provinceBreakdown.map((item) => {
                const pct =
                  globalStats.totalOrgs > 0
                    ? Math.round((item.orgs / globalStats.totalOrgs) * 100)
                    : 0;
                return (
                  <div key={item.province} className="pt-3 first:pt-0">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-900">{item.province}</span>
                      <span className="font-mono text-slate-600 tabular-nums">
                        {item.orgs} org(s) · {item.units} unidade(s) · {item.members} membro(s)
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full bg-[#1666F5]"
                        style={{ width: `${Math.max(pct, 8)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Local Audit Log & Testing Tools */}
      {activeTab === 'auditoria' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-5">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                Ferramentas de Teste Local (localStorage)
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Chave ativa: <span className="font-mono">eclesiagest_multi_org_v1</span> · Exporte ou restaure todo o ambiente multi-organização para testar cenários.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportPlatformJson}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                Exportar Plataforma JSON
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <Upload className="h-3.5 w-3.5" />
                Importar Plataforma JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleImportPlatformFile}
                className="hidden"
              />

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-xs font-medium text-red-700 hover:bg-red-50 whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Repor Base de Testes
                </button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onResetSeed();
                      setConfirmReset(false);
                      showToast('Base local reposta para os dados iniciais.');
                    }}
                    className="rounded-lg bg-red-600 px-3 py-2 text-xs font-medium text-white"
                  >
                    Confirmar
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-600"
                  >
                    Cancelar
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Registo de Auditoria Administrativa
                </h3>
                <p className="text-xs text-slate-500">
                  Eventos recentes de cadastro, edição, suspensão e alternância de sessão
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClearAuditLogs();
                  showToast('Registo de auditoria reiniciado.');
                }}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 whitespace-nowrap"
              >
                Limpar Registo
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                    <th className="px-4 py-3">Data / Hora</th>
                    <th className="px-4 py-3">Autor</th>
                    <th className="px-4 py-3">Acção</th>
                    <th className="px-4 py-3">Alvo</th>
                    <th className="px-4 py-3">Detalhes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono text-slate-500 tabular-nums whitespace-nowrap">
                        {log.timestamp}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-800 whitespace-nowrap">
                        {log.actor}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#1E3A5F] whitespace-nowrap">
                        {log.action}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900">{log.target}</td>
                      <td className="px-4 py-3 text-slate-600">{log.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Organization Modal (Super Admin Exclusive) */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  {editingOrg
                    ? `Editar Organização — ${editingOrg.profile.name}`
                    : 'Cadastrar Nova Organização Religiosa'}
                </h2>
                <p className="text-xs text-slate-500">
                  Operação exclusiva do Super Administrador · Sem imposição doutrinária
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveOrganization} className="space-y-4 p-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Natureza / Tipo de Organização *
                  </label>
                  <select
                    value={formState.organizationType}
                    onChange={(e) => handleOrgTypeChange(e.target.value as OrganizationType)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1E3A5F] focus:outline-none"
                  >
                    {ORGANIZATION_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Estado da Organização
                  </label>
                  <select
                    value={formState.accountStatus}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        accountStatus: e.target.value as OrganizationAccountStatus,
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1E3A5F] focus:outline-none"
                  >
                    {ACCOUNT_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Plano de Assinatura
                  </label>
                  <select
                    value={formState.subscriptionPlan}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        subscriptionPlan: e.target.value as SubscriptionPlan,
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1E3A5F] focus:outline-none"
                  >
                    {SUBSCRIPTION_PLANS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Estado da Assinatura
                  </label>
                  <select
                    value={formState.subscriptionStatus}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        subscriptionStatus: e.target.value as SubscriptionStatus,
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1E3A5F] focus:outline-none"
                  >
                    {SUBSCRIPTION_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Nome da Igreja / Denominação / Convenção *
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.name}
                    onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                    placeholder="Ex: Convenção Evangélica do Huambo"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1E3A5F] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Sede / Unidade Principal *
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.congregation}
                    onChange={(e) => setFormState({ ...formState, congregation: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1E3A5F] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Província</label>
                  <select
                    value={formState.province}
                    onChange={(e) => setFormState({ ...formState, province: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1E3A5F] focus:outline-none"
                  >
                    {ANGOLA_PROVINCES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Município *
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.municipality}
                    onChange={(e) => setFormState({ ...formState, municipality: e.target.value })}
                    placeholder="Ex: Maianga, Lobito, Lubango"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1E3A5F] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Registo INAR / NIF
                  </label>
                  <input
                    type="text"
                    value={formState.taxId}
                    onChange={(e) => setFormState({ ...formState, taxId: e.target.value })}
                    placeholder="Opcional"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#1E3A5F] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Líder / Responsável Principal *
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.pastorName}
                    onChange={(e) => setFormState({ ...formState, pastorName: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1E3A5F] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Telefone</label>
                  <input
                    type="text"
                    value={formState.phone}
                    onChange={(e) => setFormState({ ...formState, phone: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#1E3A5F] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Endereço</label>
                <input
                  type="text"
                  value={formState.address}
                  onChange={(e) => setFormState({ ...formState, address: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1E3A5F] focus:outline-none"
                />
              </div>

              {!editingOrg && (
                <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={formState.applyPresetStructure}
                    onChange={(e) =>
                      setFormState({ ...formState, applyPresetStructure: e.target.checked })
                    }
                    className="mt-0.5 rounded border-slate-300"
                  />
                  <span>
                    Aplicar estrutura sugerida para <strong>{formState.organizationType}</strong>{' '}
                    (desmarque para definir cargos, categorias e hierarquia personalizados agora).
                  </span>
                </label>
              )}

              {(!formState.applyPresetStructure || editingOrg) && (
                <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold text-slate-800">
                    Estrutura Administrativa Personalizada (separada por vírgulas)
                  </p>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-slate-600">
                      Cargos e Responsabilidades
                    </label>
                    <input
                      type="text"
                      value={formState.customRolesText}
                      onChange={(e) =>
                        setFormState({ ...formState, customRolesText: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs focus:border-[#1E3A5F] focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-slate-600">
                        Categorias de Membros
                      </label>
                      <input
                        type="text"
                        value={formState.customCategoriesText}
                        onChange={(e) =>
                          setFormState({ ...formState, customCategoriesText: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs focus:border-[#1E3A5F] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-slate-600">
                        Níveis Hierárquicos
                      </label>
                      <input
                        type="text"
                        value={formState.customHierarchyText}
                        onChange={(e) =>
                          setFormState({ ...formState, customHierarchyText: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs focus:border-[#1E3A5F] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-slate-600">
                      Designação das Equipas de Serviço
                    </label>
                    <input
                      type="text"
                      value={formState.customWorkerTerm}
                      onChange={(e) =>
                        setFormState({ ...formState, customWorkerTerm: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs focus:border-[#1E3A5F] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {!editingOrg && (
                <label className="flex items-center gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={formState.switchToNew}
                    onChange={(e) =>
                      setFormState({ ...formState, switchToNew: e.target.checked })
                    }
                    className="rounded border-slate-300"
                  />
                  <span>Definir como organização ativa no selector lateral após cadastrar</span>
                </label>
              )}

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
                  {editingOrg ? 'Guardar Alterações' : 'Cadastrar Organização'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Support Ticket Modal */}
      {ticketModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Registar Ticket de Suporte Técnico
              </h2>
              <button
                type="button"
                onClick={() => setTicketModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const org = organizations.find((o) => o.id === ticketForm.organizationId);
                if (!org) return;
                onAddSupportTicket({
                  organizationId: org.id,
                  organizationName: org.profile.name,
                  requesterName: ticketForm.requesterName.trim() || org.profile.pastorName,
                  subject: ticketForm.subject.trim(),
                  priority: ticketForm.priority,
                  status: 'Aberto',
                  notes: ticketForm.notes.trim(),
                });
                setTicketModalOpen(false);
                showToast('Ticket de suporte registado.');
              }}
              className="space-y-4 p-6"
            >
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Organização *
                </label>
                <select
                  value={ticketForm.organizationId}
                  onChange={(e) =>
                    setTicketForm({ ...ticketForm, organizationId: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                >
                  {organizations.map((org) => (
                    <option key={org.id} value={org.id}>
                      {org.profile.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Solicitante *
                  </label>
                  <input
                    type="text"
                    required
                    value={ticketForm.requesterName}
                    onChange={(e) =>
                      setTicketForm({ ...ticketForm, requesterName: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Prioridade
                  </label>
                  <select
                    value={ticketForm.priority}
                    onChange={(e) =>
                      setTicketForm({
                        ...ticketForm,
                        priority: e.target.value as SupportTicket['priority'],
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  >
                    <option value="Normal">Normal</option>
                    <option value="Alta">Alta</option>
                    <option value="Crítica">Crítica</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Assunto *</label>
                <input
                  type="text"
                  required
                  value={ticketForm.subject}
                  onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Notas</label>
                <textarea
                  rows={2}
                  value={ticketForm.notes}
                  onChange={(e) => setTicketForm({ ...ticketForm, notes: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setTicketModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#1666F5] px-4 py-2 text-xs font-medium text-white hover:bg-[#0F54D6]"
                >
                  Criar Ticket
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
