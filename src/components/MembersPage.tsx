import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  CheckCircle2,
  Clock,
  CircleDashed,
  Download,
  Pencil,
  Trash2,
  Droplets,
  X,
  Plus,
  KeyRound,
  UserCheck,
  ShieldAlert,
  Check,
  FileText,
  Printer,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FileDown,
} from 'lucide-react';
import {
  ANGOLA_PROVINCES,
  BaptismStatus,
  ChurchRole,
  ChurchStoreData,
  Congregation,
  Gender,
  LUANDA_MUNICIPALITIES,
  MaritalStatus,
  Member,
  MemberStatus,
  OrganizationStructureConfig,
  SessionMode,
  SystemUser,
  SystemUserRole,
} from '../types/church';
import { exportToCsv, formatDateAO, generateId } from '../utils/formatters';
import { getUserPrimaryCredential, phonesMatch } from '../utils/credentials';
import { ORG_ASSIGNABLE_ROLES, getPermissionDefinition } from '../utils/permissions';
import { DocumentHeaderBanner, DocumentFooterNote } from './DocumentHeaderBanner';
import { BulkImportMembersModal } from './BulkImportMembersModal';
import { BaptismCardModal } from './BaptismCardModal';
import { sanitizeText } from '../utils/validation';

interface MembersPageProps {
  members: Member[];
  structure: OrganizationStructureConfig;
  congregations: Congregation[];
  organizations: ChurchStoreData[];
  activeOrgId: string;
  sessionMode: SessionMode;
  canManageMembers?: boolean;
  canIssueDeclarations?: boolean;
  users: SystemUser[];
  onAddMember: (member: Member) => void;
  onAddMembersBulk: (members: Member[]) => Promise<{ ok: boolean; count: number; error?: string }>;
  onUpdateMember: (member: Member) => void;
  onDeleteMember: (id: string) => void;
  onGrantSystemAccess: (orgId: string, user: SystemUser) => void;
  openCreateTrigger: number;
}

type BaptismFilter = 'Todos' | BaptismStatus;

export const MembersPage: React.FC<MembersPageProps> = ({
  members,
  structure,
  congregations,
  organizations,
  activeOrgId,
  sessionMode,
  canManageMembers = true,
  canIssueDeclarations = true,
  users,
  onAddMember,
  onAddMembersBulk,
  onUpdateMember,
  onDeleteMember,
  onGrantSystemAccess,
  openCreateTrigger,
}) => {
  const roleOptions = structure.roles.length > 0 ? structure.roles : ['Membro'];
  const categoryOptions =
    structure.memberCategories.length > 0 ? structure.memberCategories : ['Membro Efetivo'];

  const createEmptyForm = (): Omit<Member, 'id'> => ({
    memberCode: '',
    fullName: '',
    gender: 'Masculino',
    birthDate: '',
    phone: '+244 ',
    province: 'Luanda',
    municipality: 'Cazenga',
    neighborhood: '',
    maritalStatus: 'Solteiro(a)',
    role: roleOptions[roleOptions.length - 1] ?? 'Membro',
    memberCategory: categoryOptions[0] ?? 'Membro Efetivo',
    congregationName: congregations[0]?.name ?? '',
    conversionDate: '',
    baptismStatus: 'Não Batizado',
    baptismDate: '',
    baptismPlace: '',
    consecrationDate: '',
    consecrationRole: '',
    memberSince: new Date().toISOString().slice(0, 10),
    status: 'Ativo',
    notes: '',
  });

  const isSuperAdmin = sessionMode === 'super_admin';
  const [search, setSearch] = useState('');
  const [baptismFilter, setBaptismFilter] = useState<BaptismFilter>('Todos');
  const [roleFilter, setRoleFilter] = useState<string>('Todos');
  const [categoryFilter, setCategoryFilter] = useState<string>('Todos');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [form, setForm] = useState<Omit<Member, 'id'>>(createEmptyForm);
  const [baptizeModalMember, setBaptizeModalMember] = useState<Member | null>(null);
  const [baptizeDate, setBaptizeDate] = useState(new Date().toISOString().slice(0, 10));
  const [baptizePlace, setBaptizePlace] = useState('Templo Sede');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [bulkImportOpen, setBulkImportOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Declaration Modal (Secretário / Pastor / Admin)
  const [declarationMember, setDeclarationMember] = useState<Member | null>(null);
  const [declarationType, setDeclarationType] = useState<
    'Declaração de Membresia' | 'Declaração de Baptismo' | 'Carta de Transferência'
  >('Declaração de Membresia');
  const [declFields, setDeclFields] = useState({
    conversionDate: '',
    baptismDate: '',
    consecrationDate: '',
    consecrationRole: '',
  });
  const [declSaved, setDeclSaved] = useState(false);
  const [baptismCardMember, setBaptismCardMember] = useState<Member | null>(null);

  useEffect(() => {
    if (!declarationMember) {
      setDeclSaved(false);
      return;
    }
    setDeclFields({
      conversionDate: declarationMember.conversionDate ?? '',
      baptismDate: declarationMember.baptismDate ?? '',
      consecrationDate: declarationMember.consecrationDate ?? '',
      consecrationRole: declarationMember.consecrationRole ?? '',
    });
    setDeclSaved(false);
  }, [declarationMember]);

  // Grant System Access modal
  const [accessModalMember, setAccessModalMember] = useState<Member | null>(null);
  const [accessError, setAccessError] = useState<string | null>(null);
  const [showAccessPassword, setShowAccessPassword] = useState(false);
  const [accessForm, setAccessForm] = useState<{
    organizationId: string;
    email: string;
    username: string;
    phone: string;
    password: string;
    congregation: string;
    role: SystemUserRole;
    churchRole: string;
    status: SystemUser['status'];
  }>({
    organizationId: activeOrgId,
    email: '',
    username: '',
    phone: '',
    password: '',
    congregation: '',
    role: 'Secretário',
    churchRole: roleOptions[0] ?? 'Membro',
    status: 'Ativo',
  });

  const activeOrg = useMemo(
    () => organizations.find((o) => o.id === activeOrgId) ?? organizations[0],
    [organizations, activeOrgId]
  );

  const accessSelectedOrg = useMemo(
    () => organizations.find((o) => o.id === accessForm.organizationId) ?? organizations[0],
    [organizations, accessForm.organizationId]
  );

  const accessUnitOptions = useMemo(() => {
    if (!accessSelectedOrg) return congregations.map((c) => c.name);
    const units = [
      accessSelectedOrg.profile.congregation,
      ...accessSelectedOrg.congregations.map((c) => c.name),
    ].filter(Boolean);
    return Array.from(new Set(units));
  }, [accessSelectedOrg, congregations]);

  const accessRoleOptions = useMemo(() => {
    const roles = accessSelectedOrg?.structure.roles ?? roleOptions;
    return roles.length > 0 ? roles : ['Membro'];
  }, [accessSelectedOrg, roleOptions]);

  const linkedUserByMemberId = useMemo(() => {
    const map = new Map<string, SystemUser>();
    for (const u of users) {
      if (u.memberId) map.set(u.memberId, u);
    }
    return map;
  }, [users]);

  React.useEffect(() => {
    if (openCreateTrigger > 0) {
      openCreateModal();
    }
  }, [openCreateTrigger]);

  const counts = useMemo(() => {
    const baptized = members.filter((m) => m.baptismStatus === 'Batizado').length;
    const preparing = members.filter((m) => m.baptismStatus === 'Em Preparação').length;
    const notBaptized = members.filter((m) => m.baptismStatus === 'Não Batizado').length;
    return { total: members.length, baptized, preparing, notBaptized };
  }, [members]);

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      if (baptismFilter !== 'Todos' && m.baptismStatus !== baptismFilter) return false;
      if (roleFilter !== 'Todos' && m.role !== roleFilter) return false;
      if (categoryFilter !== 'Todos' && (m.memberCategory ?? '') !== categoryFilter) return false;
      if (!q) return true;
      return (
        m.fullName.toLowerCase().includes(q) ||
        m.memberCode.toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q) ||
        m.neighborhood.toLowerCase().includes(q) ||
        m.municipality.toLowerCase().includes(q)
      );
    });
  }, [members, search, baptismFilter, roleFilter, categoryFilter]);

  function openCreateModal() {
    const nextNumber = String(members.length + 1).padStart(3, '0');
    const year = new Date().getFullYear();
    setEditingMember(null);
    setForm({
      ...createEmptyForm(),
      memberCode: `MB-${year}-${nextNumber}`,
    });
    setModalOpen(true);
  }

  function openEditModal(member: Member) {
    setEditingMember(member);
    const { id: _id, ...rest } = member;
    setForm({
      ...rest,
      memberCategory: rest.memberCategory ?? categoryOptions[0],
      congregationName: rest.congregationName ?? congregations[0]?.name ?? '',
      conversionDate: rest.conversionDate ?? '',
      baptismDate: rest.baptismDate ?? '',
      baptismPlace: rest.baptismPlace ?? '',
      consecrationDate: rest.consecrationDate ?? '',
      consecrationRole: rest.consecrationRole ?? '',
    });
    setModalOpen(true);
  }

  function handleSaveMember(e: React.FormEvent) {
    e.preventDefault();
    const conversionDate = form.conversionDate?.trim() || undefined;
    const baptismDate = form.baptismDate?.trim() || undefined;
    const baptismPlace = form.baptismPlace?.trim() || undefined;
    const consecrationDate = form.consecrationDate?.trim() || undefined;
    const consecrationRole = sanitizeText(form.consecrationRole ?? '', 80) || undefined;
    const cleaned: Member = {
      id: editingMember ? editingMember.id : generateId('MEM'),
      ...form,
      conversionDate,
      baptismDate: form.baptismStatus === 'Batizado' ? baptismDate : undefined,
      baptismPlace: form.baptismStatus === 'Batizado' ? baptismPlace : undefined,
      consecrationDate,
      consecrationRole,
    };
    if (editingMember) {
      onUpdateMember(cleaned);
    } else {
      onAddMember(cleaned);
    }
    setModalOpen(false);
  }

  function handleSaveDeclarationFields() {
    if (!declarationMember || !canManageMembers) return;
    const conversionDate = declFields.conversionDate.trim() || undefined;
    const baptismDate = declFields.baptismDate.trim() || undefined;
    const consecrationDate = declFields.consecrationDate.trim() || undefined;
    const consecrationRole = sanitizeText(declFields.consecrationRole, 80) || undefined;
    const updated: Member = {
      ...declarationMember,
      conversionDate,
      baptismStatus: baptismDate ? 'Batizado' : declarationMember.baptismStatus,
      baptismDate,
      consecrationDate,
      consecrationRole,
    };
    onUpdateMember(updated);
    setDeclarationMember(updated);
    setDeclSaved(true);
    setTimeout(() => setDeclSaved(false), 3000);
  }

  function handleConfirmBaptism(e: React.FormEvent) {
    e.preventDefault();
    if (!baptizeModalMember) return;
    onUpdateMember({
      ...baptizeModalMember,
      baptismStatus: 'Batizado',
      baptismDate: baptizeDate,
      baptismPlace: baptizePlace,
    });
    setBaptizeModalMember(null);
  }

  function openGrantAccessModal(member: Member) {
    const org = organizations.find((o) => o.id === activeOrgId) ?? organizations[0];
    const units = org
      ? Array.from(
          new Set(
            [org.profile.congregation, ...org.congregations.map((c) => c.name)].filter(Boolean)
          )
        )
      : [];
    const orgRoles = org?.structure.roles ?? roleOptions;
    const defaultUnit =
      member.congregationName && units.includes(member.congregationName)
        ? member.congregationName
        : units[0] ?? '';

    setAccessError(null);
    setShowAccessPassword(false);
    setAccessForm({
      organizationId: org?.id ?? activeOrgId,
      email: '',
      username: '',
      phone: member.phone ?? '',
      password: '',
      congregation: defaultUnit,
      role: 'Secretário',
      churchRole: member.role || orgRoles[0] || 'Membro',
      status: 'Ativo',
    });
    setAccessModalMember(member);
  }

  function handleAccessOrgChange(nextOrgId: string) {
    const nextOrg = organizations.find((o) => o.id === nextOrgId);
    const units = nextOrg
      ? Array.from(
          new Set(
            [nextOrg.profile.congregation, ...nextOrg.congregations.map((c) => c.name)].filter(
              Boolean
            )
          )
        )
      : [];
    const nextRoles = nextOrg?.structure.roles ?? ['Membro'];
    setAccessForm((prev) => ({
      ...prev,
      organizationId: nextOrgId,
      congregation: units[0] ?? '',
      churchRole:
        accessModalMember && nextRoles.includes(accessModalMember.role)
          ? accessModalMember.role
          : nextRoles[0] ?? 'Membro',
    }));
  }

  function handleSubmitGrantAccess(e: React.FormEvent) {
    e.preventDefault();
    if (!accessModalMember) return;
    const normalizedEmail = accessForm.email.trim().toLowerCase();
    const normalizedUsername = accessForm.username.trim().replace(/^@/, '').toLowerCase();
    const trimmedPhone = accessForm.phone.trim();
    const trimmedPassword = accessForm.password.trim();

    if (!normalizedEmail && !normalizedUsername && !trimmedPhone) {
      setAccessError(
        'Informe pelo menos uma credencial: E-mail, Nome de Utilizador ou Número de Telefone.'
      );
      return;
    }

    if (trimmedPassword.length < 4) {
      setAccessError('Defina uma palavra-passe com pelo menos 4 caracteres.');
      return;
    }

    if (normalizedEmail) {
      const emailExists = organizations.some((org) =>
        org.users.some((u) => u.email?.trim().toLowerCase() === normalizedEmail)
      );
      if (emailExists) {
        setAccessError('Este e-mail já está associado a outro utilizador do sistema.');
        return;
      }
    }

    if (normalizedUsername) {
      const usernameExists = organizations.some((org) =>
        org.users.some((u) => u.username?.trim().toLowerCase() === normalizedUsername)
      );
      if (usernameExists) {
        setAccessError('Este nome de utilizador já está associado a outro utilizador.');
        return;
      }
    }

    if (trimmedPhone) {
      const phoneExists = organizations.some((org) =>
        org.users.some((u) => Boolean(u.phone?.trim()) && phonesMatch(u.phone, trimmedPhone))
      );
      if (phoneExists) {
        setAccessError('Este número de telefone já está associado a outro utilizador.');
        return;
      }
    }

    const targetOrgId = isSuperAdmin ? accessForm.organizationId : activeOrgId;
    const newUser: SystemUser = {
      id: generateId('USR'),
      fullName: accessModalMember.fullName,
      email: normalizedEmail || undefined,
      username: normalizedUsername || undefined,
      phone: trimmedPhone || undefined,
      password: trimmedPassword,
      organizationId: targetOrgId,
      role: accessForm.role,
      churchRole: accessForm.churchRole.trim() || accessModalMember.role,
      congregation: accessForm.congregation.trim(),
      memberId: accessModalMember.id,
      status: accessForm.status,
      lastAccess: new Date().toISOString().slice(0, 10),
    };

    onGrantSystemAccess(targetOrgId, newUser);
    setAccessModalMember(null);
    setFeedback(`Acesso ao sistema concedido a ${accessModalMember.fullName}.`);
    setTimeout(() => setFeedback(null), 3500);
  }

  function handleExportCsv() {
    exportToCsv(
      `membros-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Código',
        'Nome Completo',
        'Género',
        'Telefone',
        'Província',
        'Município',
        'Bairro',
        'Unidade / Congregação',
        'Categoria de Membro',
        'Cargo / Função',
        'Data de Conversão',
        'Estado Batismal',
        'Data de Baptismo',
        'Data de Consagração',
        'Cargo da Consagração',
        'Membro Desde',
        'Estado',
      ],
      filteredMembers.map((m) => [
        m.memberCode,
        m.fullName,
        m.gender,
        m.phone,
        m.province,
        m.municipality,
        m.neighborhood,
        m.congregationName ?? '',
        m.memberCategory ?? '',
        m.role,
        m.conversionDate ? formatDateAO(m.conversionDate) : '',
        m.baptismStatus,
        m.baptismDate ? formatDateAO(m.baptismDate) : '',
        m.consecrationDate ? formatDateAO(m.consecrationDate) : '',
        m.consecrationRole ?? '',
        formatDateAO(m.memberSince),
        m.status,
      ])
    );
  }

  return (
    <>
    <div className={`space-y-6 ${declarationMember ? 'no-print' : ''}`}>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs font-medium text-slate-500">Total de Membros</span>
          <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {counts.total}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs font-medium text-slate-500">Batizados</span>
          <p className="mt-1 font-display text-2xl font-bold text-emerald-700 tabular-nums">
            {counts.baptized}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs font-medium text-slate-500">Em Preparação</span>
          <p className="mt-1 font-display text-2xl font-bold text-amber-700 tabular-nums">
            {counts.preparing}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs font-medium text-slate-500">Não Batizados</span>
          <p className="mt-1 font-display text-2xl font-bold text-slate-700 tabular-nums">
            {counts.notBaptized}
          </p>
        </div>
      </div>

      {feedback && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          <Check className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
          {(
            [
              { id: 'Todos', label: `Todos (${counts.total})` },
              { id: 'Batizado', label: `Batizados (${counts.baptized})` },
              { id: 'Em Preparação', label: `Preparação (${counts.preparing})` },
              { id: 'Não Batizado', label: `Não Batizados (${counts.notBaptized})` },
            ] as { id: BaptismFilter; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setBaptismFilter(tab.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                baptismFilter === tab.id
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
              placeholder="Pesquisar nome, bairro, telefone..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs focus:border-[#1666F5] focus:outline-none sm:w-52"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-700 focus:border-[#1666F5] focus:outline-none"
            aria-label="Filtrar por categoria"
          >
            <option value="Todos">Todas as Categorias</option>
            {categoryOptions.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-700 focus:border-[#1666F5] focus:outline-none"
            aria-label="Filtrar por cargo"
          >
            <option value="Todos">Todos os Cargos</option>
            {roleOptions.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>

          {canManageMembers && (
            <button
              type="button"
              onClick={() => setBulkImportOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-semibold text-[#137A3D] hover:bg-emerald-100 whitespace-nowrap shrink-0"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Importar Excel
            </button>
          )}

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

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {filteredMembers.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-700">
              Nenhum membro encontrado com os filtros aplicados.
            </p>
            {canManageMembers && (
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1666F5] px-4 py-2 text-xs font-medium text-white hover:bg-[#0F54D6]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Registar Novo Membro
                </button>
                <button
                  type="button"
                  onClick={() => setBulkImportOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-semibold text-[#137A3D] hover:bg-emerald-100"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  Importar em Massa (Excel)
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="px-4 py-3">Código</th>
                  <th className="px-4 py-3">Nome Completo</th>
                  <th className="px-4 py-3">Contacto & Morada</th>
                  <th className="px-4 py-3">Cargo & Categoria</th>
                  <th className="px-4 py-3">Situação Batismal</th>
                  <th className="px-4 py-3 text-right">Acções</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMembers.map((member) => {
                  const linkedUser = linkedUserByMemberId.get(member.id);
                  return (
                    <tr key={member.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {member.memberCode}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{member.fullName}</p>
                        <p className="text-xs text-slate-500">
                          {member.congregationName ? `${member.congregationName} · ` : ''}
                          Desde{' '}
                          <span className="tabular-nums">{formatDateAO(member.memberSince)}</span>
                        </p>
                        {linkedUser && (
                          <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#1666F5]">
                            <UserCheck className="h-3 w-3 shrink-0" />
                            Utilizador: {linkedUser.role} ({getUserPrimaryCredential(linkedUser)})
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        <p className="font-mono text-slate-800 tabular-nums">{member.phone || '—'}</p>
                        <p className="text-slate-500">
                          {member.neighborhood || '—'} · {member.municipality}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p className="font-medium text-slate-900">{member.role}</p>
                        <p className="text-slate-500">{member.memberCategory || 'Membro'}</p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {member.baptismStatus === 'Batizado' && (
                          <div>
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                              Batizado
                            </span>
                            {member.baptismDate && (
                              <p className="text-[11px] text-slate-500 tabular-nums">
                                {formatDateAO(member.baptismDate)}
                              </p>
                            )}
                          </div>
                        )}
                        {member.baptismStatus === 'Em Preparação' && (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
                            <Clock className="h-3.5 w-3.5 shrink-0" />
                            Em Preparação
                          </span>
                        )}
                        {member.baptismStatus === 'Não Batizado' && (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
                            <CircleDashed className="h-3.5 w-3.5 shrink-0" />
                            Não Batizado
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1">
                          {canIssueDeclarations && (
                            <button
                              type="button"
                              onClick={() => setDeclarationMember(member)}
                              title="Emitir declaração oficial"
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              <FileText className="h-3 w-3" />
                              Declaração
                            </button>
                          )}
                          {(canIssueDeclarations || canManageMembers) &&
                            member.baptismStatus === 'Batizado' && (
                              <button
                                type="button"
                                onClick={() => setBaptismCardMember(member)}
                                title="Exportar Cartão de Baptismo em PDF"
                                className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-1 text-xs font-medium text-[#1666F5] hover:bg-blue-100"
                              >
                                <FileDown className="h-3 w-3" />
                                Cartão PDF
                              </button>
                            )}
                          {canManageMembers && !linkedUser && (
                            <button
                              type="button"
                              onClick={() => openGrantAccessModal(member)}
                              title="Atribuir acesso de utilizador do sistema"
                              className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-1 text-xs font-medium text-[#1666F5] hover:bg-blue-100"
                            >
                              <KeyRound className="h-3 w-3" />
                              Criar Acesso
                            </button>
                          )}
                          {canManageMembers && member.baptismStatus !== 'Batizado' && (
                            <button
                              type="button"
                              onClick={() => {
                                setBaptizeModalMember(member);
                                setBaptizeDate(new Date().toISOString().slice(0, 10));
                              }}
                              title="Registar Baptismo"
                              className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
                            >
                              <Droplets className="h-3 w-3" />
                              Batizar
                            </button>
                          )}
                          {canManageMembers && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditModal(member)}
                                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                                aria-label={`Editar ${member.fullName}`}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              {deleteConfirmId === member.id ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDeleteMember(member.id);
                                    setDeleteConfirmId(null);
                                  }}
                                  className="rounded-md bg-red-600 px-2 py-1 text-xs font-medium text-white hover:bg-red-700"
                                >
                                  Confirmar
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setDeleteConfirmId(member.id)}
                                  className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                                  aria-label={`Remover ${member.fullName}`}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                {editingMember ? 'Editar Ficha de Membro' : 'Registar Novo Membro'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMember} className="space-y-4 p-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Nº de Cartão / Código
                  </label>
                  <input
                    type="text"
                    required
                    value={form.memberCode}
                    onChange={(e) => setForm({ ...form, memberCode: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Nome Completo *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Género</label>
                  <select
                    value={form.gender}
                    onChange={(e) => setForm({ ...form, gender: e.target.value as Gender })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  >
                    <option value="Masculino">Masculino</option>
                    <option value="Feminino">Feminino</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Estado Civil
                  </label>
                  <select
                    value={form.maritalStatus}
                    onChange={(e) =>
                      setForm({ ...form, maritalStatus: e.target.value as MaritalStatus })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  >
                    <option value="Solteiro(a)">Solteiro(a)</option>
                    <option value="Casado(a)">Casado(a)</option>
                    <option value="Viúvo(a)">Viúvo(a)</option>
                    <option value="Divorciado(a)">Divorciado(a)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Telefone (+244) <span className="text-slate-400 font-normal">(opcional)</span>
                  </label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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
                  <label className="mb-1 block text-xs font-medium text-slate-700">Município</label>
                  {form.province === 'Luanda' ? (
                    <select
                      value={form.municipality}
                      onChange={(e) => setForm({ ...form, municipality: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                    >
                      {LUANDA_MUNICIPALITIES.map((mun) => (
                        <option key={mun} value={mun}>
                          {mun}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={form.municipality}
                      onChange={(e) => setForm({ ...form, municipality: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                    />
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Bairro / Zona
                  </label>
                  <input
                    type="text"
                    value={form.neighborhood}
                    onChange={(e) => setForm({ ...form, neighborhood: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Cargo / Função
                  </label>
                  <select
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value as ChurchRole })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  >
                    {!roleOptions.includes(form.role) && (
                      <option value={form.role}>{form.role}</option>
                    )}
                    {roleOptions.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Categoria de Membro
                  </label>
                  <select
                    value={form.memberCategory ?? ''}
                    onChange={(e) => setForm({ ...form, memberCategory: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  >
                    {categoryOptions.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Unidade / Congregação
                  </label>
                  <select
                    value={form.congregationName ?? ''}
                    onChange={(e) => setForm({ ...form, congregationName: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  >
                    <option value="">Sede Principal</option>
                    {congregations.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Data de Nascimento
                  </label>
                  <input
                    type="date"
                    value={form.birthDate}
                    onChange={(e) => setForm({ ...form, birthDate: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Membro Desde
                  </label>
                  <input
                    type="date"
                    required
                    value={form.memberSince}
                    onChange={(e) => setForm({ ...form, memberSince: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Situação Batismal *
                    </label>
                    <select
                      value={form.baptismStatus}
                      onChange={(e) =>
                        setForm({ ...form, baptismStatus: e.target.value as BaptismStatus })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                    >
                      <option value="Batizado">Batizado</option>
                      <option value="Em Preparação">Em Preparação (Catecúmeno)</option>
                      <option value="Não Batizado">Não Batizado</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Estado do Membro
                    </label>
                    <select
                      value={form.status}
                      onChange={(e) => setForm({ ...form, status: e.target.value as MemberStatus })}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                    >
                      <option value="Ativo">Ativo</option>
                      <option value="Afastado">Afastado</option>
                      <option value="Transferido">Transferido</option>
                    </select>
                  </div>
                </div>

                {form.baptismStatus === 'Batizado' && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        Data de Baptismo <span className="font-normal text-slate-400">(opcional)</span>
                      </label>
                      <input
                        type="date"
                        value={form.baptismDate ?? ''}
                        onChange={(e) => setForm({ ...form, baptismDate: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        Local do Baptismo <span className="font-normal text-slate-400">(opcional)</span>
                      </label>
                      <input
                        type="text"
                        value={form.baptismPlace ?? ''}
                        onChange={(e) => setForm({ ...form, baptismPlace: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                <div className="border-t border-slate-200 pt-3">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Conversão e Consagração (Opcional)
                  </p>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        Data de Conversão
                      </label>
                      <input
                        type="date"
                        value={form.conversionDate ?? ''}
                        onChange={(e) => setForm({ ...form, conversionDate: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        Data de Consagração
                      </label>
                      <input
                        type="date"
                        value={form.consecrationDate ?? ''}
                        onChange={(e) => setForm({ ...form, consecrationDate: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        Cargo da Consagração
                      </label>
                      <input
                        type="text"
                        list="member-consecration-roles"
                        maxLength={80}
                        placeholder="Ex: Diácono, Presbítero..."
                        value={form.consecrationRole ?? ''}
                        onChange={(e) => setForm({ ...form, consecrationRole: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                      />
                      <datalist id="member-consecration-roles">
                        {roleOptions.map((r) => (
                          <option key={r} value={r} />
                        ))}
                      </datalist>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Observações
                </label>
                <textarea
                  rows={2}
                  value={form.notes ?? ''}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                />
              </div>

              <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
                O cadastro como membro é independente e não cria acesso automático ao sistema. Caso este membro venha a operar o sistema, poderá conceder acesso posteriormente na tabela ou em Configurações e utilizadores.
              </p>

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
                  {editingMember ? 'Guardar Alterações' : 'Registar Membro'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {baptizeModalMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Registar Baptismo
              </h2>
              <button
                type="button"
                onClick={() => setBaptizeModalMember(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleConfirmBaptism} className="space-y-4 p-6">
              <p className="text-sm text-slate-600">
                Confirmar o baptismo de{' '}
                <strong className="text-slate-900">{baptizeModalMember.fullName}</strong>:
              </p>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Data do Baptismo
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
                  Local do Baptismo
                </label>
                <input
                  type="text"
                  required
                  value={baptizePlace}
                  onChange={(e) => setBaptizePlace(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setBaptizeModalMember(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-800"
                >
                  Confirmar Baptismo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {accessModalMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Conceder Acesso ao Sistema
                </h2>
                <p className="text-xs text-slate-500">
                  Membro: <strong className="text-slate-700">{accessModalMember.fullName}</strong> (
                  {accessModalMember.memberCode})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAccessModalMember(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitGrantAccess} className="space-y-4 p-6">
              {accessError && (
                <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-700">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{accessError}</span>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Organização *
                </label>
                {isSuperAdmin ? (
                  <select
                    value={accessForm.organizationId}
                    onChange={(e) => handleAccessOrgChange(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  >
                    {organizations.map((org) => (
                      <option key={org.id} value={org.id}>
                        {org.profile.name} ({org.profile.organizationType})
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800">
                    {accessSelectedOrg?.profile.name}
                  </div>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Igreja / Filial / Congregação *
                </label>
                <select
                  required
                  value={accessForm.congregation}
                  onChange={(e) =>
                    setAccessForm({ ...accessForm, congregation: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                >
                  {accessForm.congregation &&
                    !accessUnitOptions.includes(accessForm.congregation) && (
                      <option value={accessForm.congregation}>{accessForm.congregation}</option>
                    )}
                  {accessUnitOptions.map((unitName) => (
                    <option key={unitName} value={unitName}>
                      {unitName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Perfil de Acesso (Níveis 2–11) *
                  </label>
                  <select
                    value={accessForm.role}
                    onChange={(e) =>
                      setAccessForm({ ...accessForm, role: e.target.value as SystemUserRole })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  >
                    {ORG_ASSIGNABLE_ROLES.map((perm) => (
                      <option key={perm.level} value={perm.role}>
                        Nível {perm.level} — {perm.role}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Cargo na Organização *
                  </label>
                  <select
                    required
                    value={accessForm.churchRole}
                    onChange={(e) =>
                      setAccessForm({ ...accessForm, churchRole: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  >
                    {accessForm.churchRole &&
                      !accessRoleOptions.includes(accessForm.churchRole) && (
                        <option value={accessForm.churchRole}>{accessForm.churchRole}</option>
                      )}
                    {accessRoleOptions.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <p className="rounded-lg border border-blue-100 bg-[#F4F8FF] px-3 py-2 text-xs text-slate-600">
                <strong className="text-[#0F2347]">
                  Nível {getPermissionDefinition(accessForm.role).level}:
                </strong>{' '}
                {getPermissionDefinition(accessForm.role).description}
              </p>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <div>
                  <p className="text-xs font-semibold text-[#0F2347]">
                    Credenciais de Acesso
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Informe pelo menos uma opção (E-mail, Nome de Utilizador ou Telefone). O membro poderá entrar com qualquer uma delas.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      E-mail <span className="text-slate-400 font-normal">(opcional)</span>
                    </label>
                    <input
                      type="email"
                      value={accessForm.email}
                      onChange={(e) => setAccessForm({ ...accessForm, email: e.target.value })}
                      placeholder="utilizador@igreja.ao"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Nome de Utilizador <span className="text-slate-400 font-normal">(opcional)</span>
                    </label>
                    <input
                      type="text"
                      value={accessForm.username}
                      onChange={(e) => setAccessForm({ ...accessForm, username: e.target.value })}
                      placeholder="ex: maria.silva"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Número de Telefone <span className="text-slate-400 font-normal">(opcional)</span>
                    </label>
                    <input
                      type="tel"
                      value={accessForm.phone}
                      onChange={(e) => setAccessForm({ ...accessForm, phone: e.target.value })}
                      placeholder="+244 923 000 000"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm focus:border-[#1666F5] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Palavra-passe *
                    </label>
                    <div className="relative">
                      <input
                        type={showAccessPassword ? 'text' : 'password'}
                        required
                        value={accessForm.password}
                        onChange={(e) => setAccessForm({ ...accessForm, password: e.target.value })}
                        placeholder="Mín. 4 caracteres"
                        className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-3 pr-9 text-sm focus:border-[#1666F5] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowAccessPassword((v) => !v)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                        aria-label={showAccessPassword ? 'Ocultar palavra-passe' : 'Mostrar palavra-passe'}
                      >
                        {showAccessPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Estado</label>
                <select
                  value={accessForm.status}
                  onChange={(e) =>
                    setAccessForm({
                      ...accessForm,
                      status: e.target.value as SystemUser['status'],
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                >
                  <option value="Ativo">Ativo</option>
                  <option value="Suspenso">Suspenso</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setAccessModalMember(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#1666F5] px-4 py-2 text-xs font-medium text-white hover:bg-[#0F54D6]"
                >
                  Criar Utilizador
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>

      {/* Declaration Modal (Secretário / Pastor / Admin) */}
      {declarationMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 print:static print:bg-white print:p-0">
          <div className="max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl print:max-h-none print:overflow-visible print:border-0 print:shadow-none">
            <div className="no-print flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Emitir Declaração Oficial
                </h2>
                <p className="text-xs text-slate-500">
                  Secretaria · {declarationMember.fullName} ({declarationMember.memberCode})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDeclarationMember(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-6 print:p-2">
              <div className="no-print">
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Tipo de Documento
                </label>
                <select
                  value={declarationType}
                  onChange={(e) =>
                    setDeclarationType(
                      e.target.value as
                        | 'Declaração de Membresia'
                        | 'Declaração de Baptismo'
                        | 'Carta de Transferência'
                    )
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                >
                  <option value="Declaração de Membresia">Declaração de Membresia</option>
                  <option value="Declaração de Baptismo">Declaração de Baptismo</option>
                  <option value="Carta de Transferência">Carta de Transferência</option>
                </select>
              </div>

              {declarationType === 'Declaração de Membresia' && (
                <div className="no-print space-y-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                      Dados Eclesiásticos Opcionais (exibidos na declaração se preenchidos)
                    </p>
                    {canManageMembers && (
                      <button
                        type="button"
                        onClick={handleSaveDeclarationFields}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                      >
                        {declSaved ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-600" />
                            Guardado na ficha
                          </>
                        ) : (
                          'Guardar na ficha'
                        )}
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-slate-600">
                        Data de Conversão
                      </label>
                      <input
                        type="date"
                        value={declFields.conversionDate}
                        onChange={(e) =>
                          setDeclFields((prev) => ({ ...prev, conversionDate: e.target.value }))
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-[#1666F5] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-slate-600">
                        Data de Baptismo
                      </label>
                      <input
                        type="date"
                        value={declFields.baptismDate}
                        onChange={(e) =>
                          setDeclFields((prev) => ({ ...prev, baptismDate: e.target.value }))
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-[#1666F5] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-slate-600">
                        Data de Consagração
                      </label>
                      <input
                        type="date"
                        value={declFields.consecrationDate}
                        onChange={(e) =>
                          setDeclFields((prev) => ({ ...prev, consecrationDate: e.target.value }))
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-[#1666F5] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-slate-600">
                        Tipo de Cargo da Consagração
                      </label>
                      <input
                        type="text"
                        list="decl-consecration-roles"
                        maxLength={80}
                        placeholder="Ex: Diácono, Evangelista, Pastor..."
                        value={declFields.consecrationRole}
                        onChange={(e) =>
                          setDeclFields((prev) => ({ ...prev, consecrationRole: e.target.value }))
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-[#1666F5] focus:outline-none"
                      />
                      <datalist id="decl-consecration-roles">
                        {roleOptions.map((r) => (
                          <option key={r} value={r} />
                        ))}
                      </datalist>
                    </div>
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-slate-200 bg-white p-6 text-xs leading-relaxed text-slate-700 space-y-4 print:border-slate-300">
                <DocumentHeaderBanner
                  profile={activeOrg?.profile}
                  documentTitle={
                    declarationType === 'Declaração de Membresia'
                      ? 'Declaração Oficial de Membro'
                      : declarationType
                  }
                  compact
                />

                <div className="space-y-3 pt-1">
                  <p>
                    A Secretaria de <strong>{activeOrg?.profile.name}</strong> ({activeOrg?.profile.province} — {activeOrg?.profile.municipality}) declara para os devidos efeitos que{' '}
                    <strong>{declarationMember.fullName}</strong>, portador(a) do registo{' '}
                    <span className="font-mono font-semibold tabular-nums">{declarationMember.memberCode}</span>, é membro{' '}
                    <strong>{declarationMember.status.toLowerCase()}</strong> desta congregação desde{' '}
                    <strong className="font-mono tabular-nums">{formatDateAO(declarationMember.memberSince)}</strong>, exercendo a função de{' '}
                    <strong>{declarationMember.role}</strong>.
                  </p>
                  {declarationType === 'Declaração de Membresia' &&
                    (declFields.conversionDate ||
                      declFields.baptismDate ||
                      declFields.consecrationDate ||
                      declFields.consecrationRole.trim()) && (
                      <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-3.5 print:bg-white">
                        <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                          Registo Eclesiástico
                        </p>
                        <dl className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
                          {declFields.conversionDate && (
                            <div className="flex items-baseline justify-between gap-2 border-b border-slate-100 pb-1">
                              <dt className="text-[11px] text-slate-500">Data de Conversão</dt>
                              <dd className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                                {formatDateAO(declFields.conversionDate)}
                              </dd>
                            </div>
                          )}
                          {declFields.baptismDate && (
                            <div className="flex items-baseline justify-between gap-2 border-b border-slate-100 pb-1">
                              <dt className="text-[11px] text-slate-500">Data de Baptismo</dt>
                              <dd className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                                {formatDateAO(declFields.baptismDate)}
                                {declarationMember.baptismPlace
                                  ? ` · ${declarationMember.baptismPlace}`
                                  : ''}
                              </dd>
                            </div>
                          )}
                          {declFields.consecrationDate && (
                            <div className="flex items-baseline justify-between gap-2 border-b border-slate-100 pb-1">
                              <dt className="text-[11px] text-slate-500">Data de Consagração</dt>
                              <dd className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                                {formatDateAO(declFields.consecrationDate)}
                              </dd>
                            </div>
                          )}
                          {declFields.consecrationRole.trim() && (
                            <div className="flex items-baseline justify-between gap-2 border-b border-slate-100 pb-1">
                              <dt className="text-[11px] text-slate-500">Cargo da Consagração</dt>
                              <dd className="text-xs font-semibold text-slate-900">
                                {declFields.consecrationRole.trim()}
                              </dd>
                            </div>
                          )}
                        </dl>
                      </div>
                    )}
                  {declarationType === 'Declaração de Baptismo' && (
                    <p>
                      Situação batismal: <strong>{declarationMember.baptismStatus}</strong>
                      {declarationMember.baptismDate
                        ? ` em ${formatDateAO(declarationMember.baptismDate)}`
                        : ''}
                      {declarationMember.baptismPlace
                        ? ` (${declarationMember.baptismPlace})`
                        : ''}
                      .
                    </p>
                  )}
                </div>

                <div className="mt-8 flex flex-col justify-between gap-6 pt-4 sm:flex-row sm:items-end">
                  <p className="font-mono text-[11px] text-slate-500">
                    {activeOrg?.profile.municipality}, {activeOrg?.profile.province},{' '}
                    {formatDateAO(new Date().toISOString().slice(0, 10))}
                  </p>
                  <div className="w-56 border-t border-slate-400 pt-1.5 text-center">
                    <p className="font-semibold text-slate-900">
                      {activeOrg?.profile.pastorName || 'Secretaria / Direcção'}
                    </p>
                    <p className="text-[11px] text-slate-500">Responsável Institucional</p>
                  </div>
                </div>

                <DocumentFooterNote profile={activeOrg?.profile} />
              </div>

              <div className="no-print flex flex-wrap justify-end gap-2 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setDeclarationMember(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Fechar
                </button>
                {declarationMember.baptismStatus === 'Batizado' && (
                  <button
                    type="button"
                    onClick={() => {
                      const m = declarationMember;
                      setDeclarationMember(null);
                      setBaptismCardMember(m);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-medium text-[#1666F5] hover:bg-blue-100"
                  >
                    <FileDown className="h-3.5 w-3.5" />
                    Cartão de Baptismo (PDF)
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    window.print();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1666F5] px-4 py-2 text-xs font-medium text-white hover:bg-[#0F54D6]"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Imprimir Declaração
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {baptismCardMember && activeOrg && (
        <BaptismCardModal
          member={baptismCardMember}
          profile={activeOrg.profile}
          onClose={() => setBaptismCardMember(null)}
        />
      )}
      {bulkImportOpen && activeOrg && (
        <BulkImportMembersModal
          organization={activeOrg}
          onClose={() => setBulkImportOpen(false)}
          onImport={onAddMembersBulk}
          onSuccess={(importedCount) => {
            setBulkImportOpen(false);
            setFeedback(
              `${importedCount} fiel(éis) importado(s) e sincronizado(s) com sucesso.`
            );
            setTimeout(() => setFeedback(null), 5000);
          }}
        />
      )}
    </>
  );
};
