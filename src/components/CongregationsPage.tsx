import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Building2,
  Eye,
  EyeOff,
  KeyRound,
  MapPin,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  ANGOLA_PROVINCES,
  ChurchStoreData,
  Congregation,
  DEFAULT_ADMINISTRATIVE_HIERARCHY_LEVELS,
  OrganizationStructureConfig,
  SystemUser,
  SystemUserRole,
  UserAccessPermissions,
} from '../types/church';
import { generateId } from '../utils/formatters';
import { getUserPrimaryCredential, phonesMatch } from '../utils/credentials';
import {
  ORG_ASSIGNABLE_ROLES,
  buildDefaultCustomPermissions,
  getPermissionDefinition,
  resolveEffectivePermissions,
  suggestRoleForHierarchyLevel,
} from '../utils/permissions';
import { UserAccessPermissionsEditor } from './UserAccessPermissionsEditor';
import { OrgUserProvisionResult, SupabaseSyncResult } from '../services/supabaseSync';

interface CongregationsPageProps {
  organization: ChurchStoreData;
  congregations: Congregation[];
  hierarchyLevels: string[];
  users: SystemUser[];
  canManage?: boolean;
  canManageUsers?: boolean;
  canManageStructure?: boolean;
  onAddCongregation: (con: Congregation) => void;
  onUpdateCongregation: (con: Congregation) => void;
  onDeleteCongregation: (id: string) => void;
  onAddUserToOrg: (
    orgId: string,
    user: SystemUser
  ) => Promise<SupabaseSyncResult<OrgUserProvisionResult>> | void;
  onUpdateUserInOrg: (
    targetOrgId: string,
    user: SystemUser,
    previousOrgId?: string
  ) => Promise<SupabaseSyncResult<OrgUserProvisionResult>> | void;
  onUpdateStructure?: (structure: OrganizationStructureConfig) => void;
  openCreateTrigger: number;
}

interface BranchUserFormState {
  fullName: string;
  email: string;
  username: string;
  phone: string;
  password: string;
  role: SystemUserRole;
  churchRole: string;
  status: SystemUser['status'];
  customPermissions: UserAccessPermissions;
}

export const CongregationsPage: React.FC<CongregationsPageProps> = ({
  organization,
  congregations,
  hierarchyLevels,
  users,
  canManage = true,
  canManageUsers = false,
  canManageStructure = false,
  onAddCongregation,
  onUpdateCongregation,
  onDeleteCongregation,
  onAddUserToOrg,
  onUpdateUserInOrg,
  onUpdateStructure,
  openCreateTrigger,
}) => {
  const levelOptions =
    hierarchyLevels.length > 0 ? hierarchyLevels : DEFAULT_ADMINISTRATIVE_HIERARCHY_LEVELS;
  const orgRoles =
    organization.structure.roles.length > 0 ? organization.structure.roles : ['Membro'];

  const createEmptyBranchUserForm = (hierarchyType: string): BranchUserFormState => {
    const suggestedRole = suggestRoleForHierarchyLevel(hierarchyType);
    return {
      fullName: '',
      email: '',
      username: '',
      phone: '',
      password: '',
      role: suggestedRole,
      churchRole: orgRoles[0] ?? 'Membro',
      status: 'Ativo',
      customPermissions: buildDefaultCustomPermissions(suggestedRole),
    };
  };

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Congregation | null>(null);
  const [form, setForm] = useState<Omit<Congregation, 'id'>>({
    name: '',
    type: levelOptions[0],
    province: organization.profile.province || 'Luanda',
    municipality: organization.profile.municipality || '',
    address: '',
    leaderName: '',
    phone: '+244 ',
    membersEstimate: 40,
    status: 'Ativa',
  });
  const [createBranchUser, setCreateBranchUser] = useState(true);
  const [roleManuallyChanged, setRoleManuallyChanged] = useState(false);
  const [userNameManuallyChanged, setUserNameManuallyChanged] = useState(false);
  const [branchUserForm, setBranchUserForm] = useState<BranchUserFormState>(() =>
    createEmptyBranchUserForm(levelOptions[0])
  );
  const [showBranchPassword, setShowBranchPassword] = useState(false);
  const [customOtherLevel, setCustomOtherLevel] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [feedbackTone, setFeedbackTone] = useState<'success' | 'warning'>('success');
  const [savingUserAuth, setSavingUserAuth] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Admin-only modal for defining administrative hierarchy levels
  const [hierarchyModalOpen, setHierarchyModalOpen] = useState(false);
  const [draftLevels, setDraftLevels] = useState<string[]>(levelOptions);
  const [newLevelInput, setNewLevelInput] = useState('');
  const [hierarchyError, setHierarchyError] = useState<string | null>(null);

  // Separate modal for adding/editing user & permissions on an existing branch
  const [branchAccessModal, setBranchAccessModal] = useState<{
    congregation: Congregation;
    editingUser: SystemUser | null;
  } | null>(null);
  const [branchAccessForm, setBranchAccessForm] = useState<BranchUserFormState>(() =>
    createEmptyBranchUserForm(levelOptions[0])
  );
  const [branchAccessError, setBranchAccessError] = useState<string | null>(null);
  const [showAccessPassword, setShowAccessPassword] = useState(false);

  const usersByCongregation = useMemo(() => {
    const map = new Map<string, SystemUser[]>();
    for (const u of users) {
      const key = u.congregation.trim().toLowerCase();
      const list = map.get(key) ?? [];
      list.push(u);
      map.set(key, list);
    }
    return map;
  }, [users]);

  React.useEffect(() => {
    if (openCreateTrigger > 0 && canManage) {
      openCreate();
    }
  }, [openCreateTrigger, canManage]);

  function showToast(msg: string, tone: 'success' | 'warning' = 'success') {
    setFeedbackTone(tone);
    setFeedback(msg);
    setTimeout(() => setFeedback(null), tone === 'warning' ? 9000 : 4500);
  }

  function openCreate() {
    const defaultType =
      levelOptions.find((l) => l.toLowerCase() === 'congregação') ??
      levelOptions.find((l) => l.toLowerCase().includes('subcongreg')) ??
      levelOptions[0];
    setEditing(null);
    setFormError(null);
    setCustomOtherLevel('');
    setRoleManuallyChanged(false);
    setUserNameManuallyChanged(false);
    setShowBranchPassword(false);
    setCreateBranchUser(canManageUsers);
    setForm({
      name: '',
      type: defaultType,
      province: organization.profile.province || 'Luanda',
      municipality: organization.profile.municipality || '',
      address: '',
      leaderName: '',
      phone: '+244 ',
      membersEstimate: 40,
      status: 'Ativa',
    });
    setBranchUserForm(createEmptyBranchUserForm(defaultType));
    setModalOpen(true);
  }

  function openEdit(con: Congregation) {
    setEditing(con);
    setFormError(null);
    setCustomOtherLevel('');
    const { id: _id, ...rest } = con;
    setForm(rest);
    setCreateBranchUser(false);
    setModalOpen(true);
  }

  function openHierarchyModal() {
    setDraftLevels([...levelOptions]);
    setNewLevelInput('');
    setHierarchyError(null);
    setHierarchyModalOpen(true);
  }

  function handleAddDraftLevel() {
    const trimmed = newLevelInput.trim();
    if (!trimmed) return;
    if (draftLevels.some((l) => l.toLowerCase() === trimmed.toLowerCase())) {
      setHierarchyError(`O nível "${trimmed}" já existe na lista.`);
      return;
    }
    setHierarchyError(null);
    setDraftLevels([...draftLevels, trimmed]);
    setNewLevelInput('');
  }

  function handleMoveDraftLevel(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= draftLevels.length) return;
    const copy = [...draftLevels];
    const tmp = copy[index];
    copy[index] = copy[target];
    copy[target] = tmp;
    setDraftLevels(copy);
  }

  function handleRemoveDraftLevel(level: string) {
    if (draftLevels.length <= 1) {
      setHierarchyError('Deve manter pelo menos um nível na hierarquia administrativa.');
      return;
    }
    setHierarchyError(null);
    setDraftLevels(draftLevels.filter((l) => l !== level));
  }

  function handleResetDraftLevels() {
    setHierarchyError(null);
    setDraftLevels([...DEFAULT_ADMINISTRATIVE_HIERARCHY_LEVELS]);
  }

  function handleSaveHierarchyLevels(e: React.FormEvent) {
    e.preventDefault();
    if (!onUpdateStructure || !canManageStructure) return;
    const cleaned = Array.from(new Set(draftLevels.map((l) => l.trim()).filter(Boolean)));
    if (cleaned.length === 0) {
      setHierarchyError('Adicione pelo menos um nível hierárquico.');
      return;
    }
    onUpdateStructure({
      ...organization.structure,
      hierarchyLevels: cleaned,
    });
    setHierarchyModalOpen(false);
    showToast('Níveis da hierarquia administrativa atualizados pelo Administrador da Organização.');
  }

  function validateUserCredentials(
    uForm: BranchUserFormState,
    editingUserId?: string
  ): string | null {
    if (uForm.fullName.trim().length < 2) {
      return 'Informe o nome completo do utilizador responsável pela filial.';
    }
    const email = uForm.email.trim().toLowerCase();
    const username = uForm.username.trim().replace(/^@/, '').toLowerCase();
    const phone = uForm.phone.trim();
    const password = uForm.password.trim();

    if (!email && !username && !phone) {
      return 'Informe pelo menos uma credencial de acesso: E-mail, Nome de Utilizador ou Telefone.';
    }
    if (!editingUserId && password.length < 6) {
      return 'Defina uma palavra-passe com pelo menos 6 caracteres para o utilizador da filial.';
    }
    if (editingUserId && password.length > 0 && password.length < 6) {
      return 'A nova palavra-passe deve ter pelo menos 6 caracteres.';
    }
    if (email) {
      const conflict = users.some(
        (u) => u.email?.trim().toLowerCase() === email && u.id !== editingUserId
      );
      if (conflict) return 'Já existe outro utilizador com este endereço de e-mail.';
    }
    if (username) {
      const conflict = users.some(
        (u) => u.username?.trim().toLowerCase() === username && u.id !== editingUserId
      );
      if (conflict) return 'Este nome de utilizador já está em uso noutra conta.';
    }
    if (phone) {
      const conflict = users.some(
        (u) => Boolean(u.phone?.trim()) && phonesMatch(u.phone, phone) && u.id !== editingUserId
      );
      if (conflict) return 'Este telefone já está associado a outro utilizador.';
    }
    return null;
  }

  function buildSystemUserPayload(
    uForm: BranchUserFormState,
    con: Congregation,
    existingUser?: SystemUser | null
  ): SystemUser {
    const roleDef = getPermissionDefinition(uForm.role);
    const email = uForm.email.trim().toLowerCase();
    const username = uForm.username.trim().replace(/^@/, '').toLowerCase();
    const phone = uForm.phone.trim();
    const password = uForm.password.trim();

    return {
      id: existingUser ? existingUser.id : generateId('USR'),
      fullName: uForm.fullName.trim(),
      email: email || undefined,
      username: username || undefined,
      phone: phone || undefined,
      password: password || existingUser?.password,
      organizationId: organization.id,
      role: uForm.role,
      churchRole: uForm.churchRole.trim() || orgRoles[0] || 'Membro',
      congregation: con.name.trim(),
      provinceScope: roleDef.scopeType === 'province' ? con.province : undefined,
      municipalityScope: roleDef.scopeType === 'municipality' ? con.municipality : undefined,
      departmentScope: existingUser?.departmentScope,
      memberId: existingUser?.memberId,
      customPermissions: uForm.customPermissions,
      status: uForm.status,
      lastAccess: existingUser?.lastAccess ?? new Date().toISOString().slice(0, 10),
    };
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    const resolvedType =
      form.type.trim().toLowerCase() === 'outros' && customOtherLevel.trim()
        ? customOtherLevel.trim()
        : form.type;

    const payload: Congregation = {
      id: editing ? editing.id : generateId('CON'),
      ...form,
      type: resolvedType,
      name: form.name.trim(),
      municipality: form.municipality.trim(),
      address: form.address.trim(),
      leaderName: form.leaderName.trim(),
      phone: form.phone.trim(),
      membersEstimate: Number(form.membersEstimate) || 0,
    };

    if (!editing && canManageUsers && createBranchUser) {
      const validationError = validateUserCredentials(branchUserForm);
      if (validationError) {
        setFormError(validationError);
        return;
      }
      setSavingUserAuth(true);
      onAddCongregation(payload);
      const newUser = buildSystemUserPayload(branchUserForm, payload);
      try {
        const res = await onAddUserToOrg(organization.id, newUser);
        setModalOpen(false);
        if (res && !res.ok) {
          showToast(
            res.error ??
              `Filial "${payload.name}" cadastrada, mas houve um aviso ao criar o login no Supabase Auth.`,
            'warning'
          );
        } else if (res?.data?.authStatus === 'confirmation_required' && res.data.authMessage) {
          showToast(res.data.authMessage, 'warning');
        } else if (res?.data?.authStatus === 'already_exists' && res.data.authMessage) {
          showToast(
            `Filial "${payload.name}" e utilizador "${newUser.fullName}" associados. ${res.data.authMessage}`,
            'warning'
          );
        } else {
          showToast(
            `Filial "${payload.name}" e utilizador "${newUser.fullName}" (${newUser.role}) cadastrados com acesso de login ativo.`
          );
        }
      } finally {
        setSavingUserAuth(false);
      }
      return;
    }

    if (editing) {
      onUpdateCongregation(payload);
      showToast(`Unidade "${payload.name}" atualizada.`);
    } else {
      onAddCongregation(payload);
      showToast(`Unidade "${payload.name}" cadastrada.`);
    }
    setModalOpen(false);
  }

  function openBranchAccessModal(con: Congregation, existingUser: SystemUser | null) {
    setBranchAccessError(null);
    setShowAccessPassword(false);
    if (existingUser) {
      setBranchAccessForm({
        fullName: existingUser.fullName,
        email: existingUser.email ?? '',
        username: existingUser.username ?? '',
        phone: existingUser.phone ?? '',
        password: '',
        role: existingUser.role,
        churchRole: existingUser.churchRole ?? orgRoles[0] ?? 'Membro',
        status: existingUser.status,
        customPermissions:
          existingUser.customPermissions ?? buildDefaultCustomPermissions(existingUser.role),
      });
    } else {
      const suggested = suggestRoleForHierarchyLevel(con.type);
      setBranchAccessForm({
        fullName: con.leaderName || '',
        email: '',
        username: '',
        phone: con.phone && con.phone !== '+244' ? con.phone : '',
        password: '',
        role: suggested,
        churchRole: orgRoles[0] ?? 'Membro',
        status: 'Ativo',
        customPermissions: buildDefaultCustomPermissions(suggested),
      });
    }
    setBranchAccessModal({ congregation: con, editingUser: existingUser });
  }

  async function handleSaveBranchAccess(e: React.FormEvent) {
    e.preventDefault();
    if (!branchAccessModal) return;
    const err = validateUserCredentials(branchAccessForm, branchAccessModal.editingUser?.id);
    if (err) {
      setBranchAccessError(err);
      return;
    }

    const userPayload = buildSystemUserPayload(
      branchAccessForm,
      branchAccessModal.congregation,
      branchAccessModal.editingUser
    );
    setSavingUserAuth(true);
    try {
      const res = branchAccessModal.editingUser
        ? await onUpdateUserInOrg(organization.id, userPayload, organization.id)
        : await onAddUserToOrg(organization.id, userPayload);

      if (res && !res.ok) {
        setBranchAccessError(
          res.error ?? 'Não foi possível ativar o acesso deste utilizador no Supabase Auth.'
        );
        return;
      }

      setBranchAccessModal(null);
      if (res?.data?.authStatus === 'confirmation_required' && res.data.authMessage) {
        showToast(res.data.authMessage, 'warning');
      } else if (res?.data?.authStatus === 'already_exists' && res.data.authMessage) {
        showToast(res.data.authMessage, 'warning');
      } else if (res?.data?.authStatus === 'skipped' && res.data.authMessage) {
        showToast(res.data.authMessage, 'warning');
      } else {
        showToast(
          branchAccessModal.editingUser
            ? `Permissões e login de "${userPayload.fullName}" atualizados na filial "${branchAccessModal.congregation.name}".`
            : `Utilizador "${userPayload.fullName}" associado à filial "${branchAccessModal.congregation.name}" com login ativo.`
        );
      }
    } finally {
      setSavingUserAuth(false);
    }
  }

  const totalMembersEstimate = congregations.reduce((acc, c) => acc + c.membersEstimate, 0);
  const activeHierarchyLabel =
    form.type.trim().toLowerCase() === 'outros' && customOtherLevel.trim()
      ? customOtherLevel.trim()
      : form.type;
  const suggestedRoleForModal = suggestRoleForHierarchyLevel(activeHierarchyLabel);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs font-medium text-slate-500">Unidades / Filiais</span>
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

      {/* Administrative Hierarchy Bar (Defined by Organization Admin) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#0F2347]">
              Hierarquia Administrativa da Organização:
            </span>
            <span className="text-[11px] text-slate-500">
              {canManageStructure
                ? 'Configurável pelo Administrador Geral da Organização'
                : 'Definida pelo Administrador da Organização'}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {levelOptions.map((lvl, idx) => (
              <span
                key={lvl}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700"
              >
                <span className="font-mono text-[10px] text-slate-400">0{idx + 1}</span>
                {lvl}
              </span>
            ))}
          </div>
        </div>
        {canManageStructure && onUpdateStructure && (
          <button
            type="button"
            onClick={openHierarchyModal}
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-[#1666F5] hover:bg-blue-100"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Definir Níveis Hierárquicos
          </button>
        )}
      </div>

      {feedback && (
        <div
          className={`flex items-start gap-2 rounded-xl border px-4 py-3 text-xs font-medium ${
            feedbackTone === 'warning'
              ? 'border-amber-200 bg-amber-50 text-amber-900'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          {feedbackTone === 'warning' ? (
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          ) : (
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{feedback}</span>
        </div>
      )}

      {congregations.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
          <p className="text-sm font-medium text-slate-700">
            Nenhuma unidade, filial ou congregação registada.
          </p>
          {canManage && (
            <button
              type="button"
              onClick={openCreate}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#1666F5] px-4 py-2 text-xs font-medium text-white hover:bg-[#0F54D6]"
            >
              <Plus className="h-3.5 w-3.5" />
              Adicionar Filial / Unidade
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {congregations.map((con) => {
            const branchUsers = usersByCongregation.get(con.name.trim().toLowerCase()) ?? [];
            return (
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
                      <span className="font-mono tabular-nums">{con.phone || '—'}</span>
                    </p>
                  </div>

                  {/* Linked branch users & permissions summary */}
                  <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0F2347]">
                        <KeyRound className="h-3.5 w-3.5 text-[#1666F5]" />
                        Utilizadores & Permissões da Filial ({branchUsers.length})
                      </span>
                      {canManageUsers && (
                        <button
                          type="button"
                          onClick={() => openBranchAccessModal(con, null)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1666F5] hover:underline"
                        >
                          <UserPlus className="h-3 w-3" />
                          Adicionar Utilizador
                        </button>
                      )}
                    </div>

                    {branchUsers.length === 0 ? (
                      <p className="text-[11px] text-slate-500">
                        Nenhum utilizador com acesso atribuído a esta filial.
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {branchUsers.map((u) => {
                          const eff = resolveEffectivePermissions(u.role, u.customPermissions);
                          return (
                            <div
                              key={u.id}
                              className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[11px]"
                            >
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-slate-900">
                                  {u.fullName}{' '}
                                  <span className="font-normal text-slate-500">
                                    ({getUserPrimaryCredential(u)})
                                  </span>
                                </p>
                                <p className="truncate text-slate-600">
                                  Nível {eff.level} · {u.role} ·{' '}
                                  <span className="text-[#137A3D] font-medium">
                                    {eff.allowedSections.length} módulo(s)
                                  </span>
                                </p>
                                <p className="mt-0.5 text-[10px]">
                                  {u.authUserId ? (
                                    <span className="font-semibold text-emerald-700">
                                      Login Supabase ativo
                                    </span>
                                  ) : (
                                    <span className="font-semibold text-amber-700">
                                      Login pendente — clique em Permissões e defina uma palavra-passe para ativar
                                    </span>
                                  )}
                                </p>
                              </div>
                              {canManageUsers && (
                                <button
                                  type="button"
                                  onClick={() => openBranchAccessModal(con, u)}
                                  className="shrink-0 rounded-md border border-blue-200 bg-blue-50 px-2 py-1 text-[11px] font-medium text-[#1666F5] hover:bg-blue-100"
                                >
                                  {u.authUserId ? 'Permissões' : 'Ativar / Permissões'}
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {canManage && (
                  <div className="mt-4 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => openEdit(con)}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Pencil className="h-3 w-3" />
                      Editar Filial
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
            );
          })}
        </div>
      )}

      {/* Modal: Create / Edit Branch (+ Branch User & Permissions when creating) */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  {editing
                    ? 'Editar Unidade / Filial / Congregação'
                    : 'Cadastrar Nova Filial / Congregação'}
                </h2>
                <p className="text-xs text-slate-500">
                  {editing
                    ? 'Atualize os dados institucionais desta unidade.'
                    : 'Registe a filial juntamente com o utilizador responsável, perfil hierárquico e permissões de acesso.'}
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

            <form onSubmit={handleSave} className="space-y-5 p-6">
              {formError && (
                <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="space-y-4 rounded-xl border border-slate-200 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  1 · Dados da Filial / Unidade
                </p>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Nome da Filial / Congregação *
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
                      Nível na Hierarquia Administrativa *
                    </label>
                    <select
                      value={form.type}
                      onChange={(e) => {
                        const nextType = e.target.value;
                        setForm({ ...form, type: nextType });
                        if (nextType.trim().toLowerCase() !== 'outros') {
                          setCustomOtherLevel('');
                        }
                        if (!editing && !roleManuallyChanged) {
                          const nextSuggested = suggestRoleForHierarchyLevel(nextType);
                          setBranchUserForm((prev) => ({
                            ...prev,
                            role: nextSuggested,
                            customPermissions: buildDefaultCustomPermissions(nextSuggested),
                          }));
                        }
                      }}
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

                {form.type.trim().toLowerCase() === 'outros' && (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Especificar outro nível administrativo{' '}
                      <span className="font-normal text-slate-400">(opcional)</span>
                    </label>
                    <input
                      type="text"
                      value={customOtherLevel}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCustomOtherLevel(val);
                        if (!editing && !roleManuallyChanged) {
                          const nextSuggested = suggestRoleForHierarchyLevel(val.trim() || form.type);
                          setBranchUserForm((prev) => ({
                            ...prev,
                            role: nextSuggested,
                            customPermissions: buildDefaultCustomPermissions(nextSuggested),
                          }));
                        }
                      }}
                      placeholder="Ex: Missão, Núcleo Familiar, Campo Missionário (deixe em branco para manter 'Outros')"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                    />
                  </div>
                )}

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
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Município *
                    </label>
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
                      onChange={(e) => {
                        const val = e.target.value;
                        setForm({ ...form, leaderName: val });
                        if (!editing && !userNameManuallyChanged) {
                          setBranchUserForm((prev) => ({ ...prev, fullName: val }));
                        }
                      }}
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
              </div>

              {/* Section 2: Branch User + Hierarchy Profile + Custom Permissions (for new branches) */}
              {!editing && canManageUsers && (
                <div className="space-y-4 rounded-xl border border-blue-200 bg-[#F7FAFF] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-[#0F2347]">
                        2 · Utilizador da Filial & Permissões (Hierarquia Administrativa)
                      </p>
                      <p className="text-[11px] text-slate-600">
                        Hierarquia <strong>{activeHierarchyLabel}</strong> → Perfil sugerido:{' '}
                        <strong className="text-[#1666F5]">{suggestedRoleForModal}</strong>. O
                        Administrador define o perfil e as permissões exatas desta filial.
                      </p>
                    </div>
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F2347]">
                      <input
                        type="checkbox"
                        checked={createBranchUser}
                        onChange={(e) => setCreateBranchUser(e.target.checked)}
                        className="rounded border-slate-300 text-[#1666F5]"
                      />
                      Cadastrar utilizador junto à filial
                    </label>
                  </div>

                  {createBranchUser && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-xs font-medium text-slate-700">
                            Nome do Utilizador da Filial *
                          </label>
                          <input
                            type="text"
                            required
                            value={branchUserForm.fullName}
                            onChange={(e) => {
                              setUserNameManuallyChanged(true);
                              setBranchUserForm({ ...branchUserForm, fullName: e.target.value });
                            }}
                            placeholder="Nome completo do responsável"
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium text-slate-700">
                            Cargo Eclesiástico na Filial *
                          </label>
                          <select
                            value={branchUserForm.churchRole}
                            onChange={(e) =>
                              setBranchUserForm({ ...branchUserForm, churchRole: e.target.value })
                            }
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                          >
                            {orgRoles.map((r) => (
                              <option key={r} value={r}>
                                {r}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-700">
                          Perfil conforme Hierarquia Administrativa (Níveis 2–11) *
                        </label>
                        <select
                          value={branchUserForm.role}
                          onChange={(e) => {
                            const nextRole = e.target.value as SystemUserRole;
                            setRoleManuallyChanged(true);
                            setBranchUserForm({
                              ...branchUserForm,
                              role: nextRole,
                              customPermissions: buildDefaultCustomPermissions(nextRole),
                            });
                          }}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                        >
                          {ORG_ASSIGNABLE_ROLES.map((perm) => (
                            <option key={perm.level} value={perm.role}>
                              Nível {perm.level} — {perm.role}
                              {perm.role === suggestedRoleForModal ? ' (Sugerido)' : ''}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-xs font-medium text-slate-700">
                            E-mail <span className="font-normal text-slate-400">(opcional)</span>
                          </label>
                          <input
                            type="email"
                            value={branchUserForm.email}
                            onChange={(e) =>
                              setBranchUserForm({ ...branchUserForm, email: e.target.value })
                            }
                            placeholder="filial@igreja.ao"
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-medium text-slate-700">
                            Nome de Utilizador{' '}
                            <span className="font-normal text-slate-400">(opcional)</span>
                          </label>
                          <input
                            type="text"
                            value={branchUserForm.username}
                            onChange={(e) =>
                              setBranchUserForm({ ...branchUserForm, username: e.target.value })
                            }
                            placeholder="ex: filial.benfica"
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-medium text-slate-700">
                            Telefone <span className="font-normal text-slate-400">(opcional)</span>
                          </label>
                          <input
                            type="tel"
                            value={branchUserForm.phone}
                            onChange={(e) =>
                              setBranchUserForm({ ...branchUserForm, phone: e.target.value })
                            }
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
                              type={showBranchPassword ? 'text' : 'password'}
                              required={createBranchUser}
                              value={branchUserForm.password}
                              onChange={(e) =>
                                setBranchUserForm({ ...branchUserForm, password: e.target.value })
                              }
                              placeholder="Mín. 6 caracteres"
                              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-3 pr-9 text-sm focus:border-[#1666F5] focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => setShowBranchPassword((v) => !v)}
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                              aria-label="Mostrar ou ocultar palavra-passe"
                            >
                              {showBranchPassword ? (
                                <EyeOff className="h-4 w-4" />
                              ) : (
                                <Eye className="h-4 w-4" />
                              )}
                            </button>
                          </div>
                        </div>
                      </div>

                      <UserAccessPermissionsEditor
                        role={branchUserForm.role}
                        value={branchUserForm.customPermissions}
                        onChange={(nextPerms) =>
                          setBranchUserForm({ ...branchUserForm, customPermissions: nextPerms })
                        }
                      />
                    </div>
                  )}
                </div>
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
                  disabled={savingUserAuth}
                  className="rounded-lg bg-[#1666F5] px-5 py-2 text-sm font-medium text-white hover:bg-[#0F54D6] disabled:opacity-60"
                >
                  {savingUserAuth
                    ? 'A sincronizar...'
                    : editing
                      ? 'Guardar Alterações'
                      : canManageUsers && createBranchUser
                        ? 'Guardar Filial & Utilizador'
                        : 'Guardar Filial'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Manage Existing Branch User & Permissions */}
      {branchAccessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  {branchAccessModal.editingUser
                    ? 'Definir Permissões e Acesso da Filial'
                    : 'Adicionar Utilizador à Filial'}
                </h2>
                <p className="text-xs text-slate-500">
                  Unidade: <strong>{branchAccessModal.congregation.name}</strong> (
                  {branchAccessModal.congregation.type})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBranchAccessModal(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBranchAccess} className="space-y-4 p-6">
              {branchAccessError && (
                <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-700">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{branchAccessError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Nome Completo *
                  </label>
                  <input
                    type="text"
                    required
                    value={branchAccessForm.fullName}
                    onChange={(e) =>
                      setBranchAccessForm({ ...branchAccessForm, fullName: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Cargo na Organização *
                  </label>
                  <select
                    value={branchAccessForm.churchRole}
                    onChange={(e) =>
                      setBranchAccessForm({ ...branchAccessForm, churchRole: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  >
                    {orgRoles.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Perfil Hierárquico (Níveis 2–11) *
                  </label>
                  <select
                    value={branchAccessForm.role}
                    onChange={(e) => {
                      const nextRole = e.target.value as SystemUserRole;
                      setBranchAccessForm({
                        ...branchAccessForm,
                        role: nextRole,
                        customPermissions: buildDefaultCustomPermissions(nextRole),
                      });
                    }}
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
                  <label className="mb-1 block text-xs font-medium text-slate-700">Estado</label>
                  <select
                    value={branchAccessForm.status}
                    onChange={(e) =>
                      setBranchAccessForm({
                        ...branchAccessForm,
                        status: e.target.value as SystemUser['status'],
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  >
                    <option value="Ativo">Ativo</option>
                    <option value="Suspenso">Suspenso</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">E-mail</label>
                  <input
                    type="email"
                    value={branchAccessForm.email}
                    onChange={(e) =>
                      setBranchAccessForm({ ...branchAccessForm, email: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Nome de Utilizador
                  </label>
                  <input
                    type="text"
                    value={branchAccessForm.username}
                    onChange={(e) =>
                      setBranchAccessForm({ ...branchAccessForm, username: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Telefone</label>
                  <input
                    type="tel"
                    value={branchAccessForm.phone}
                    onChange={(e) =>
                      setBranchAccessForm({ ...branchAccessForm, phone: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Palavra-passe{' '}
                    {branchAccessModal.editingUser ? (
                      <span className="font-normal text-slate-400">(opcional)</span>
                    ) : (
                      '*'
                    )}
                  </label>
                  <div className="relative">
                    <input
                      type={showAccessPassword ? 'text' : 'password'}
                      required={!branchAccessModal.editingUser}
                      value={branchAccessForm.password}
                      onChange={(e) =>
                        setBranchAccessForm({ ...branchAccessForm, password: e.target.value })
                      }
                      placeholder={branchAccessModal.editingUser ? 'Manter atual' : 'Mín. 6 caracteres'}
                      className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-3 pr-9 text-sm focus:border-[#1666F5] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowAccessPassword((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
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

              {branchAccessModal.editingUser && !branchAccessModal.editingUser.authUserId && (
                <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <span>
                    Este utilizador está em <strong>organization_users</strong> mas ainda não tem
                    perfil ligado no Supabase Auth (<strong>user_profiles</strong>). Preencha a
                    palavra-passe (mín. 6 caracteres) e guarde para criar e ativar o login.
                  </span>
                </div>
              )}

              <UserAccessPermissionsEditor
                role={branchAccessForm.role}
                value={branchAccessForm.customPermissions}
                onChange={(nextPerms) =>
                  setBranchAccessForm({ ...branchAccessForm, customPermissions: nextPerms })
                }
              />

              <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setBranchAccessModal(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingUserAuth}
                  className="rounded-lg bg-[#1666F5] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0F54D6] disabled:opacity-60"
                >
                  {savingUserAuth ? 'A sincronizar...' : 'Guardar Acesso e Permissões'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Define Administrative Hierarchy Levels (Organization Admin Only) */}
      {hierarchyModalOpen && canManageStructure && onUpdateStructure && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Definir Níveis na Hierarquia Administrativa
                </h2>
                <p className="text-xs text-slate-500">
                  Exclusivo do Administrador Geral da Organização ({organization.profile.name}).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHierarchyModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveHierarchyLevels} className="space-y-4 p-6">
              {hierarchyError && (
                <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{hierarchyError}</span>
                </div>
              )}

              <div className="flex gap-2">
                <input
                  type="text"
                  value={newLevelInput}
                  onChange={(e) => setNewLevelInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddDraftLevel();
                    }
                  }}
                  placeholder="Adicionar nível (ex: Missão, Núcleo, Setor)..."
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddDraftLevel}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#1666F5] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F54D6]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Adicionar
                </button>
              </div>

              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {draftLevels.map((lvl, idx) => (
                  <div
                    key={`${lvl}-${idx}`}
                    className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-sm"
                  >
                    <span className="font-medium text-slate-800">
                      <span className="mr-2 font-mono text-xs text-slate-400">
                        {String(idx + 1).padStart(2, '0')}.
                      </span>
                      {lvl}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleMoveDraftLevel(idx, -1)}
                        disabled={idx === 0}
                        className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                        aria-label={`Mover ${lvl} para cima`}
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveDraftLevel(idx, 1)}
                        disabled={idx === draftLevels.length - 1}
                        className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                        aria-label={`Mover ${lvl} para baixo`}
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveDraftLevel(lvl)}
                        className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-700"
                        aria-label={`Remover ${lvl}`}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={handleResetDraftLevels}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Repor Padrão
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setHierarchyModalOpen(false)}
                    className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-[#1666F5] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0F54D6]"
                  >
                    Guardar Hierarquia
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
