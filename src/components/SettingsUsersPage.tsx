import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Check,
  Download,
  Upload,
  RotateCcw,
  Plus,
  Pencil,
  Trash2,
  X,
  CheckCircle2,
  Ban,
  Building2,
  ArrowRightLeft,
  UserCheck,
  ShieldAlert,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  Image as ImageIcon,
  AlignCenter,
  AlignLeft,
  RotateCw,
  Loader2,
} from 'lucide-react';
import {
  ANGOLA_PROVINCES,
  ChurchProfile,
  ChurchStoreData,
  Congregation,
  DEFAULT_ADMINISTRATIVE_HIERARCHY_LEVELS,
  Member,
  ORGANIZATION_TYPES,
  OrganizationStructureConfig,
  OrganizationType,
  STRUCTURE_PRESETS,
  SessionMode,
  SystemUser,
  SystemUserRole,
  UserAccessPermissions,
} from '../types/church';
import { CreateOrganizationInput } from '../hooks/useChurchStore';
import { formatDateAO, generateId } from '../utils/formatters';
import { phonesMatch } from '../utils/credentials';
import {
  ORG_ASSIGNABLE_ROLES,
  PERMISSION_LEVELS,
  buildDefaultCustomPermissions,
  getPermissionDefinition,
} from '../utils/permissions';
import { DocumentHeaderBanner, DocumentFooterNote } from './DocumentHeaderBanner';
import { UserAccessPermissionsEditor } from './UserAccessPermissionsEditor';
import {
  buildDefaultDocumentHeader,
  isSafeImageSrc,
  resolveDocumentHeader,
} from '../utils/documentHeader';
import {
  isSupabaseStorageLogoUrl,
  OrgUserProvisionResult,
  SupabaseSyncResult,
} from '../services/supabaseSync';

interface SettingsUsersPageProps {
  sessionMode: SessionMode;
  profile: ChurchProfile;
  structure: OrganizationStructureConfig;
  organizations: ChurchStoreData[];
  activeOrgId: string;
  users: SystemUser[];
  members: Member[];
  congregations: Congregation[];
  fullData: ChurchStoreData;
  onOpenSuperAdmin: () => void;
  onSwitchOrganization: (orgId: string) => void;
  onCreateOrganization: (input: CreateOrganizationInput) => void;
  onDeleteOrganization: (orgId: string) => void;
  onSaveProfile: (profile: ChurchProfile) => void;
  onUploadOrgLogo?: (file: File) => Promise<SupabaseSyncResult<{ publicUrl: string }>>;
  onRemoveOrgLogo?: () => Promise<SupabaseSyncResult>;
  onSaveStructure: (structure: OrganizationStructureConfig) => void;
  onAddUserToOrg: (
    orgId: string,
    user: SystemUser
  ) => Promise<SupabaseSyncResult<OrgUserProvisionResult>> | void;
  onUpdateUserInOrg: (
    targetOrgId: string,
    user: SystemUser,
    previousOrgId?: string
  ) => Promise<SupabaseSyncResult<OrgUserProvisionResult>> | void;
  onDeleteUserFromOrg: (orgId: string, userId: string) => void;
  onImportBackup: (data: ChurchStoreData) => void;
  onResetSeed: () => void;
  openCreateTrigger: number;
  openNewOrgTrigger: number;
}

export const SettingsUsersPage: React.FC<SettingsUsersPageProps> = ({
  sessionMode,
  profile,
  structure,
  organizations,
  activeOrgId,
  users,
  members: _activeOrgMembers,
  congregations,
  fullData,
  onOpenSuperAdmin,
  onSwitchOrganization,
  onCreateOrganization,
  onDeleteOrganization,
  onSaveProfile,
  onUploadOrgLogo,
  onRemoveOrgLogo,
  onSaveStructure,
  onAddUserToOrg,
  onUpdateUserInOrg,
  onDeleteUserFromOrg,
  onImportBackup,
  onResetSeed,
  openCreateTrigger,
  openNewOrgTrigger,
}) => {
  const isSuperAdmin = sessionMode === 'super_admin';
  const [activeTab, setActiveTab] = useState<
    'organizacoes' | 'estrutura' | 'utilizadores' | 'permissoes' | 'igreja' | 'backup'
  >(isSuperAdmin ? 'organizacoes' : 'estrutura');
  const [profileForm, setProfileForm] = useState<ChurchProfile>(() => ({
    ...profile,
    documentHeader: resolveDocumentHeader(profile),
  }));
  const [structureForm, setStructureForm] = useState<OrganizationStructureConfig>(structure);
  const [newRoleText, setNewRoleText] = useState('');
  const [newCategoryText, setNewCategoryText] = useState('');
  const [newHierarchyText, setNewHierarchyText] = useState('');

  const [feedback, setFeedback] = useState<string | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  // Organization modal
  const [orgModalOpen, setOrgModalOpen] = useState(false);
  const [newOrgForm, setNewOrgForm] = useState<CreateOrganizationInput>({
    name: '',
    organizationType: 'Igreja Pentecostal',
    congregation: 'Sede Principal',
    province: 'Luanda',
    municipality: '',
    address: '',
    pastorName: '',
    phone: '+244 ',
    taxId: '',
    applyPresetStructure: true,
  });

  // User modal & cross-org directory
  const [userOrgFilter, setUserOrgFilter] = useState<string>('ALL');
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<{ user: SystemUser; sourceOrgId: string } | null>(
    null
  );
  const [userFormError, setUserFormError] = useState<string | null>(null);
  const [showUserPassword, setShowUserPassword] = useState(false);
  const [userForm, setUserForm] = useState<{
    organizationId: string;
    memberId: string;
    fullName: string;
    email: string;
    username: string;
    phone: string;
    password: string;
    role: SystemUserRole;
    churchRole: string;
    congregation: string;
    provinceScope: string;
    municipalityScope: string;
    departmentScope: string;
    customPermissions: UserAccessPermissions;
    status: SystemUser['status'];
    lastAccess: string;
  }>({
    organizationId: activeOrgId,
    memberId: '',
    fullName: '',
    email: '',
    username: '',
    phone: '',
    password: '',
    role: 'Secretário',
    churchRole: structure.roles[0] ?? 'Membro',
    congregation: congregations[0]?.name ?? profile.congregation,
    provinceScope: profile.province,
    municipalityScope: profile.municipality,
    departmentScope: '',
    customPermissions: buildDefaultCustomPermissions('Secretário'),
    status: 'Ativo',
    lastAccess: new Date().toISOString().slice(0, 10),
  });
  const [deleteConfirmKey, setDeleteConfirmKey] = useState<string | null>(null);

  const selectedUserOrg = useMemo(
    () => organizations.find((o) => o.id === userForm.organizationId) ?? organizations[0],
    [organizations, userForm.organizationId]
  );

  const selectedOrgUnitOptions = useMemo(() => {
    if (!selectedUserOrg) return [profile.congregation];
    const units = [
      selectedUserOrg.profile.congregation,
      ...selectedUserOrg.congregations.map((c) => c.name),
    ].filter(Boolean);
    return Array.from(new Set(units));
  }, [selectedUserOrg, profile.congregation]);

  const selectedOrgRoleOptions = useMemo(() => {
    const roles = selectedUserOrg?.structure.roles ?? structure.roles;
    return roles.length > 0 ? roles : ['Membro'];
  }, [selectedUserOrg, structure.roles]);

  const selectedOrgMembers = useMemo(
    () => selectedUserOrg?.members ?? [],
    [selectedUserOrg]
  );

  const displayedUserRows = useMemo(() => {
    const rows: { user: SystemUser; org: ChurchStoreData }[] = [];
    if (isSuperAdmin) {
      for (const org of organizations) {
        if (userOrgFilter !== 'ALL' && org.id !== userOrgFilter) continue;
        for (const u of org.users) {
          rows.push({ user: u, org });
        }
      }
      return rows;
    }
    const currentOrg = organizations.find((o) => o.id === activeOrgId);
    if (currentOrg) {
      for (const u of currentOrg.users) {
        rows.push({ user: u, org: currentOrg });
      }
    }
    return rows;
  }, [isSuperAdmin, organizations, userOrgFilter, activeOrgId]);

  useEffect(() => {
    setProfileForm({
      ...profile,
      documentHeader: resolveDocumentHeader(profile),
    });
    setStructureForm(structure);
    setLogoError(null);
  }, [activeOrgId, profile, structure]);

  useEffect(() => {
    if (!isSuperAdmin && activeTab === 'organizacoes') {
      setActiveTab('estrutura');
      setOrgModalOpen(false);
    }
  }, [isSuperAdmin, activeTab]);

  useEffect(() => {
    if (openCreateTrigger > 0) {
      setActiveTab('utilizadores');
      openCreateUser();
    }
  }, [openCreateTrigger]);

  useEffect(() => {
    if (openNewOrgTrigger > 0 && isSuperAdmin) {
      setActiveTab('organizacoes');
      setOrgModalOpen(true);
    }
  }, [openNewOrgTrigger, isSuperAdmin]);

  function showToast(msg: string) {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3500);
  }

  function getUnitsForOrg(org: ChurchStoreData | undefined): string[] {
    if (!org) return [profile.congregation];
    const units = [org.profile.congregation, ...org.congregations.map((c) => c.name)].filter(
      Boolean
    );
    return Array.from(new Set(units));
  }

  function openCreateUser() {
    const targetOrgId =
      isSuperAdmin && userOrgFilter !== 'ALL' ? userOrgFilter : activeOrgId;
    const targetOrg = organizations.find((o) => o.id === targetOrgId) ?? organizations[0];
    const units = getUnitsForOrg(targetOrg);
    const roles = targetOrg?.structure.roles ?? structure.roles;

    setEditingUser(null);
    setUserFormError(null);
    setShowUserPassword(false);
    setUserForm({
      organizationId: targetOrg?.id ?? activeOrgId,
      memberId: '',
      fullName: '',
      email: '',
      username: '',
      phone: '',
      password: '',
      role: 'Secretário',
      churchRole: roles[0] ?? 'Membro',
      congregation: units[0] ?? profile.congregation,
      provinceScope: targetOrg?.profile.province ?? profile.province,
      municipalityScope: targetOrg?.profile.municipality ?? profile.municipality,
      departmentScope: targetOrg?.departments[0]?.name ?? '',
      customPermissions: buildDefaultCustomPermissions('Secretário'),
      status: 'Ativo',
      lastAccess: new Date().toISOString().slice(0, 10),
    });
    setUserModalOpen(true);
  }

  function openEditUser(u: SystemUser, sourceOrgId: string) {
    const targetOrg = organizations.find((o) => o.id === sourceOrgId) ?? organizations[0];
    const units = getUnitsForOrg(targetOrg);
    const roles = targetOrg?.structure.roles ?? structure.roles;

    setEditingUser({ user: u, sourceOrgId });
    setUserFormError(null);
    setShowUserPassword(false);
    setUserForm({
      organizationId: sourceOrgId,
      memberId: u.memberId ?? '',
      fullName: u.fullName,
      email: u.email ?? '',
      username: u.username ?? '',
      phone: u.phone ?? '',
      password: '',
      role: u.role,
      churchRole: u.churchRole ?? roles[0] ?? 'Membro',
      congregation: u.congregation || units[0] || profile.congregation,
      provinceScope: u.provinceScope ?? targetOrg?.profile.province ?? profile.province,
      municipalityScope: u.municipalityScope ?? targetOrg?.profile.municipality ?? profile.municipality,
      departmentScope: u.departmentScope ?? targetOrg?.departments[0]?.name ?? '',
      customPermissions: u.customPermissions ?? buildDefaultCustomPermissions(u.role),
      status: u.status,
      lastAccess: u.lastAccess,
    });
    setUserModalOpen(true);
  }

  function handleUserOrgChange(nextOrgId: string) {
    const targetOrg = organizations.find((o) => o.id === nextOrgId);
    const units = getUnitsForOrg(targetOrg);
    const roles = targetOrg?.structure.roles ?? ['Membro'];
    setUserForm((prev) => ({
      ...prev,
      organizationId: nextOrgId,
      memberId: '',
      congregation: units[0] ?? '',
      churchRole: roles[0] ?? 'Membro',
    }));
  }

  function handleSelectMemberLink(nextMemberId: string) {
    if (!nextMemberId) {
      setUserForm((prev) => ({ ...prev, memberId: '' }));
      return;
    }
    const matched = selectedOrgMembers.find((m) => m.id === nextMemberId);
    if (!matched) return;
    setUserForm((prev) => ({
      ...prev,
      memberId: matched.id,
      fullName: matched.fullName,
      phone: prev.phone.trim() ? prev.phone : matched.phone ?? '',
      congregation:
        matched.congregationName && selectedOrgUnitOptions.includes(matched.congregationName)
          ? matched.congregationName
          : prev.congregation || selectedOrgUnitOptions[0] || '',
      churchRole: matched.role || prev.churchRole,
    }));
  }

  async function handleSaveUser(e: React.FormEvent) {
    e.preventDefault();
    const normalizedEmail = userForm.email.trim().toLowerCase();
    const normalizedUsername = userForm.username.trim().replace(/^@/, '').toLowerCase();
    const trimmedPhone = userForm.phone.trim();
    const trimmedPassword = userForm.password.trim();

    if (!normalizedEmail && !normalizedUsername && !trimmedPhone) {
      setUserFormError(
        'Informe pelo menos uma credencial de acesso: E-mail, Nome de Utilizador ou Número de Telefone.'
      );
      return;
    }

    if (!editingUser && trimmedPassword.length < 6) {
      setUserFormError('Defina uma palavra-passe com pelo menos 6 caracteres para o login no Supabase.');
      return;
    }

    if (editingUser && trimmedPassword.length > 0 && trimmedPassword.length < 6) {
      setUserFormError('A nova palavra-passe deve ter pelo menos 6 caracteres.');
      return;
    }

    if (normalizedEmail) {
      const emailConflict = organizations.some((org) =>
        org.users.some(
          (u) =>
            u.email?.trim().toLowerCase() === normalizedEmail &&
            u.id !== editingUser?.user.id
        )
      );
      if (emailConflict) {
        setUserFormError('Já existe um utilizador registado com este e-mail noutra conta.');
        return;
      }
    }

    if (normalizedUsername) {
      const usernameConflict = organizations.some((org) =>
        org.users.some(
          (u) =>
            u.username?.trim().toLowerCase() === normalizedUsername &&
            u.id !== editingUser?.user.id
        )
      );
      if (usernameConflict) {
        setUserFormError('Este nome de utilizador já está a ser utilizado noutra conta.');
        return;
      }
    }

    if (trimmedPhone) {
      const phoneConflict = organizations.some((org) =>
        org.users.some(
          (u) =>
            Boolean(u.phone?.trim()) &&
            phonesMatch(u.phone, trimmedPhone) &&
            u.id !== editingUser?.user.id
        )
      );
      if (phoneConflict) {
        setUserFormError('Este número de telefone já está associado a outro utilizador.');
        return;
      }
    }

    const targetOrgId = isSuperAdmin ? userForm.organizationId : activeOrgId;
    const roleDef = getPermissionDefinition(userForm.role);
    const payload: SystemUser = {
      id: editingUser ? editingUser.user.id : generateId('USR'),
      fullName: userForm.fullName.trim(),
      email: normalizedEmail || undefined,
      username: normalizedUsername || undefined,
      phone: trimmedPhone || undefined,
      password: trimmedPassword || editingUser?.user.password,
      organizationId: targetOrgId,
      role: userForm.role,
      churchRole: userForm.churchRole.trim() || 'Membro',
      congregation: userForm.congregation.trim(),
      provinceScope: roleDef.scopeType === 'province' ? userForm.provinceScope.trim() : undefined,
      municipalityScope:
        roleDef.scopeType === 'municipality' ? userForm.municipalityScope.trim() : undefined,
      departmentScope:
        roleDef.scopeType === 'department' || roleDef.scopeType === 'ebd'
          ? userForm.departmentScope.trim()
          : undefined,
      memberId: userForm.memberId || undefined,
      customPermissions: userForm.customPermissions,
      status: userForm.status,
      lastAccess: userForm.lastAccess,
    };

    const res = editingUser
      ? await onUpdateUserInOrg(targetOrgId, payload, editingUser.sourceOrgId)
      : await onAddUserToOrg(targetOrgId, payload);

    if (res && !res.ok) {
      setUserFormError(
        res.error ?? 'Não foi possível criar o acesso deste utilizador no Supabase Auth.'
      );
      return;
    }

    setUserModalOpen(false);
    if (res?.data?.authMessage && res.data.authStatus !== 'created') {
      showToast(res.data.authMessage);
    } else if (editingUser) {
      showToast(`Utilizador "${payload.fullName}" atualizado com sucesso.`);
    } else {
      showToast(`Utilizador "${payload.fullName}" cadastrado com login ativo no Supabase.`);
    }
  }

  function updateHeaderField(
    patch: Partial<NonNullable<ChurchProfile['documentHeader']>>
  ) {
    setProfileForm((prev) => {
      const current = prev.documentHeader ?? resolveDocumentHeader(prev);
      return {
        ...prev,
        documentHeader: {
          ...current,
          ...patch,
        },
      };
    });
  }

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setLogoError(null);

    const allowedTypes = [
      'image/png',
      'image/jpeg',
      'image/jpg',
      'image/webp',
      'image/svg+xml',
    ];
    if (!allowedTypes.includes(file.type)) {
      setLogoError('Formato inválido. Use PNG, JPG, WEBP ou SVG.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setLogoError('A logomarca não pode ultrapassar 2 MB.');
      return;
    }

    if (onUploadOrgLogo) {
      setUploadingLogo(true);
      try {
        const res = await onUploadOrgLogo(file);
        if (!res.ok || !res.data?.publicUrl) {
          setLogoError(res.error ?? 'Não foi possível enviar a logomarca para o Supabase Storage.');
          return;
        }
        updateHeaderField({ logoUrl: res.data.publicUrl });
        showToast('Logomarca guardada no Supabase Storage e aplicada aos documentos.');
      } finally {
        setUploadingLogo(false);
      }
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? '');
      if (isSafeImageSrc(result)) {
        updateHeaderField({ logoUrl: result });
      } else {
        setLogoError('Não foi possível validar a imagem selecionada.');
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleRemoveLogo() {
    setLogoError(null);
    updateHeaderField({ logoUrl: undefined });
    if (onRemoveOrgLogo) {
      setUploadingLogo(true);
      try {
        const res = await onRemoveOrgLogo();
        if (!res.ok) {
          setLogoError(res.error ?? 'Logomarca removida localmente, mas falhou ao apagar no Storage.');
        } else {
          showToast('Logomarca removida do Supabase Storage.');
        }
      } finally {
        setUploadingLogo(false);
      }
    }
  }

  function handleHeaderLineChange(index: number, value: string) {
    const currentLines = [...(profileForm.documentHeader?.headerLines ?? [])];
    currentLines[index] = value;
    updateHeaderField({ headerLines: currentLines });
  }

  function handleAddHeaderLine() {
    const currentLines = [...(profileForm.documentHeader?.headerLines ?? [])];
    currentLines.push('');
    updateHeaderField({ headerLines: currentLines });
  }

  function handleMoveHeaderLine(index: number, direction: -1 | 1) {
    const currentLines = [...(profileForm.documentHeader?.headerLines ?? [])];
    const target = index + direction;
    if (target < 0 || target >= currentLines.length) return;
    const temp = currentLines[index];
    currentLines[index] = currentLines[target];
    currentLines[target] = temp;
    updateHeaderField({ headerLines: currentLines });
  }

  function handleRemoveHeaderLine(index: number) {
    const currentLines = [...(profileForm.documentHeader?.headerLines ?? [])];
    if (currentLines.length <= 1) {
      currentLines[0] = '';
    } else {
      currentLines.splice(index, 1);
    }
    updateHeaderField({ headerLines: currentLines });
  }

  function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    const rawHeader = profileForm.documentHeader ?? resolveDocumentHeader(profileForm);
    const cleanLines = rawHeader.headerLines.map((l) => l.trim()).filter(Boolean);
    const fallback = buildDefaultDocumentHeader(profileForm);
    const cleanedProfile: ChurchProfile = {
      ...profileForm,
      documentHeader: {
        logoUrl: isSafeImageSrc(rawHeader.logoUrl) ? rawHeader.logoUrl?.trim() : undefined,
        headerLines: cleanLines.length > 0 ? cleanLines : fallback.headerLines,
        footerNote: rawHeader.footerNote?.trim() || '',
        alignment: rawHeader.alignment === 'left' ? 'left' : 'center',
      },
    };
    setProfileForm(cleanedProfile);
    onSaveProfile(cleanedProfile);
    showToast('Perfil e cabeçalho oficial dos documentos atualizados com sucesso.');
  }

  function handleCreateOrgSubmit(e: React.FormEvent) {
    e.preventDefault();
    onCreateOrganization(newOrgForm);
    setOrgModalOpen(false);
    setNewOrgForm({
      name: '',
      organizationType: 'Igreja Pentecostal',
      congregation: 'Sede Principal',
      province: 'Luanda',
      municipality: '',
      address: '',
      pastorName: '',
      phone: '+244 ',
      taxId: '',
      applyPresetStructure: true,
    });
    showToast('Nova organização cadastrada e ativada com sucesso.');
  }

  function addItemToStructure(
    key: 'roles' | 'memberCategories' | 'hierarchyLevels',
    value: string,
    clearInput: () => void
  ) {
    const trimmed = value.trim();
    if (!trimmed) return;
    if (structureForm[key].includes(trimmed)) {
      clearInput();
      return;
    }
    const updated = {
      ...structureForm,
      [key]: [...structureForm[key], trimmed],
    };
    setStructureForm(updated);
    onSaveStructure(updated);
    clearInput();
  }

  function removeItemFromStructure(
    key: 'roles' | 'memberCategories' | 'hierarchyLevels',
    item: string
  ) {
    const updated = {
      ...structureForm,
      [key]: structureForm[key].filter((v) => v !== item),
    };
    setStructureForm(updated);
    onSaveStructure(updated);
  }

  function applySuggestedPreset(orgType: OrganizationType) {
    const preset = STRUCTURE_PRESETS[orgType];
    const updated: OrganizationStructureConfig = {
      roles: [...preset.roles],
      memberCategories: [...preset.memberCategories],
      hierarchyLevels: [...preset.hierarchyLevels],
      workerTerm: preset.workerTerm,
    };
    setStructureForm(updated);
    onSaveStructure(updated);
    showToast(`Estrutura sugerida para "${orgType}" aplicada (editável a qualquer momento).`);
  }

  function handleExportJson() {
    const blob = new Blob([JSON.stringify(fullData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `eclesiagest-${profile.name.toLowerCase().replace(/\s+/g, '-')}-${new Date()
      .toISOString()
      .slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Backup JSON exportado com sucesso.');
  }

  function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as ChurchStoreData;
        if (parsed && (parsed.profile || 'organizations' in parsed)) {
          onImportBackup(parsed);
          showToast('Backup restaurado com sucesso.');
        } else {
          showToast('Formato de ficheiro inválido.');
        }
      } catch {
        showToast('Erro ao ler ficheiro JSON.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1">
          {[
            ...(isSuperAdmin
              ? [{ id: 'organizacoes', label: `Organizações (${organizations.length})` }]
              : []),
            { id: 'estrutura', label: 'Estrutura Doutrinária & Cargos' },
            {
              id: 'utilizadores',
              label: `Utilizadores (${
                isSuperAdmin
                  ? organizations.reduce((acc, o) => acc + o.users.length, 0)
                  : users.length
              })`,
            },
            { id: 'permissoes', label: 'Níveis de Permissões' },
            { id: 'igreja', label: 'Perfil & Cabeçalho' },
            { id: 'backup', label: 'Backup JSON' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() =>
                setActiveTab(
                  tab.id as
                    | 'organizacoes'
                    | 'estrutura'
                    | 'utilizadores'
                    | 'permissoes'
                    | 'igreja'
                    | 'backup'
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

      {/* TAB 1: Multi-Organization Registry (Super Admin Only) */}
      {activeTab === 'organizacoes' && isSuperAdmin && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Cadastro Multi-Organização (Exclusivo Super Administrador)
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Suporta igrejas independentes, pentecostais, evangélicas, protestantes, católicas, denominações, convenções e redes com várias filiais, sem imposição doutrinária.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onOpenSuperAdmin}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                Abrir Painel Super Admin
              </button>
              <button
                type="button"
                onClick={() => setOrgModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1666F5] px-4 py-2 text-xs font-medium text-white hover:bg-[#0F54D6] whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                Cadastrar Organização
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {organizations.map((org) => {
              const isActive = org.id === activeOrgId;
              return (
                <div
                  key={org.id}
                  className={`flex flex-col justify-between rounded-xl border bg-white p-5 ${
                    isActive ? 'border-[#1666F5] ring-1 ring-[#1666F5]' : 'border-slate-200'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-medium text-[#1666F5]">
                          {org.profile.organizationType}
                          {isActive ? ' · Ativa no Painel' : ''}
                        </p>
                        <h3 className="mt-1 font-display text-lg font-semibold text-slate-900">
                          {org.profile.name}
                        </h3>
                      </div>
                      <Building2 className="h-5 w-5 shrink-0 text-slate-300" />
                    </div>

                    <p className="mt-2 text-xs text-slate-600">
                      {org.profile.congregation} · {org.profile.municipality}, {org.profile.province}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Responsável: {org.profile.pastorName} ·{' '}
                      <span className="font-mono tabular-nums">{org.members.length}</span> membros ·{' '}
                      <span className="font-mono tabular-nums">{org.congregations.length}</span>{' '}
                      unidade(s)
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                    {!isActive ? (
                      <button
                        type="button"
                        onClick={() => {
                          onSwitchOrganization(org.id);
                          showToast(`Organização "${org.profile.name}" selecionada.`);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <ArrowRightLeft className="h-3.5 w-3.5" />
                        Gerir esta Organização
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Organização em Uso
                      </span>
                    )}

                    {organizations.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeleteOrganization(org.id)}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                        title="Remover organização"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: Configurable Structure (Roles, Member Categories, Administrative Hierarchy) */}
      {activeTab === 'estrutura' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Personalização Doutrinária e Administrativa — {profile.name}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Configure livremente os cargos, categorias de membros e níveis hierárquicos desta organização, ou carregue um modelo inicial adaptável.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={profile.organizationType}
                onChange={(e) => applySuggestedPreset(e.target.value as OrganizationType)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-700 focus:border-[#1666F5] focus:outline-none"
                aria-label="Aplicar modelo de estrutura"
              >
                <option value="" disabled>
                  Aplicar modelo de estrutura...
                </option>
                {ORGANIZATION_TYPES.map((t) => (
                  <option key={t} value={t}>
                    Modelo: {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Custom Roles */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
              <div>
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  1. Cargos e Funções Próprias
                </h3>
                <p className="text-xs text-slate-500">
                  Ex: Pároco, Catequista, Pastor, Presbítero, Ancião, Diácono, Obreiro.
                </p>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newRoleText}
                  onChange={(e) => setNewRoleText(e.target.value)}
                  placeholder="Adicionar cargo..."
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:border-[#1666F5] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() =>
                    addItemToStructure('roles', newRoleText, () => setNewRoleText(''))
                  }
                  className="rounded-lg bg-[#1666F5] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#0F54D6]"
                >
                  Adicionar
                </button>
              </div>
              <div className="divide-y divide-slate-100 border-t border-slate-100">
                {structureForm.roles.map((r) => (
                  <div key={r} className="flex items-center justify-between py-2 text-xs">
                    <span className="font-medium text-slate-800">{r}</span>
                    <button
                      type="button"
                      onClick={() => removeItemFromStructure('roles', r)}
                      className="text-slate-400 hover:text-red-700"
                      aria-label={`Remover ${r}`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Custom Member Categories */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
              <div>
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  2. Categorias de Membros
                </h3>
                <p className="text-xs text-slate-500">
                  Ex: Membro Comungante, Fiel Crismado, Catecúmeno, Congregado, Visitante.
                </p>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newCategoryText}
                  onChange={(e) => setNewCategoryText(e.target.value)}
                  placeholder="Adicionar categoria..."
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:border-[#1666F5] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() =>
                    addItemToStructure('memberCategories', newCategoryText, () =>
                      setNewCategoryText('')
                    )
                  }
                  className="rounded-lg bg-[#1666F5] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#0F54D6]"
                >
                  Adicionar
                </button>
              </div>
              <div className="divide-y divide-slate-100 border-t border-slate-100">
                {structureForm.memberCategories.map((c) => (
                  <div key={c} className="flex items-center justify-between py-2 text-xs">
                    <span className="font-medium text-slate-800">{c}</span>
                    <button
                      type="button"
                      onClick={() => removeItemFromStructure('memberCategories', c)}
                      className="text-slate-400 hover:text-red-700"
                      aria-label={`Remover ${c}`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Custom Administrative Hierarchy */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-semibold text-slate-900">
                    3. Hierarquia Administrativa
                  </h3>
                  <p className="text-xs text-slate-500">
                    Padrão: Centro, Subcentro, Congregação, Subcongregação, Ponto de Pregação e Outros.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const updated: OrganizationStructureConfig = {
                      ...structureForm,
                      hierarchyLevels: [...DEFAULT_ADMINISTRATIVE_HIERARCHY_LEVELS],
                    };
                    setStructureForm(updated);
                    onSaveStructure(updated);
                    showToast('Níveis da hierarquia administrativa repostos para o padrão.');
                  }}
                  className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
                  title="Repor níveis padrão (Centro, Subcentro, Congregação, Subcongregação, Ponto de Pregação, Outros)"
                >
                  <RotateCcw className="h-3 w-3" />
                  Repor Padrão
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newHierarchyText}
                  onChange={(e) => setNewHierarchyText(e.target.value)}
                  placeholder="Adicionar nível..."
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:border-[#1666F5] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() =>
                    addItemToStructure('hierarchyLevels', newHierarchyText, () =>
                      setNewHierarchyText('')
                    )
                  }
                  className="rounded-lg bg-[#1666F5] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#0F54D6]"
                >
                  Adicionar
                </button>
              </div>
              <div className="divide-y divide-slate-100 border-t border-slate-100">
                {structureForm.hierarchyLevels.map((h, i) => (
                  <div key={h} className="flex items-center justify-between py-2 text-xs">
                    <span className="font-medium text-slate-800">
                      <span className="font-mono text-slate-400 mr-2">0{i + 1}.</span>
                      {h}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeItemFromStructure('hierarchyLevels', h)}
                      className="text-slate-400 hover:text-red-700"
                      aria-label={`Remover ${h}`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="border-t border-slate-100 pt-3">
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Designação das Equipas de Serviço
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={structureForm.workerTerm}
                    onChange={(e) =>
                      setStructureForm({ ...structureForm, workerTerm: e.target.value })
                    }
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:border-[#1666F5] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      onSaveStructure(structureForm);
                      showToast('Designação guardada.');
                    }}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Guardar
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Users */}
      {activeTab === 'utilizadores' && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Utilizadores do Sistema{' '}
                {isSuperAdmin ? '— Gestão Global' : `— ${profile.name}`}
              </h2>
              <p className="text-xs text-slate-500">
                Cadastre operadores vinculados ou não a membros, atribuindo organização, igreja/filial/congregação, perfil e cargo.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {isSuperAdmin && (
                <select
                  value={userOrgFilter}
                  onChange={(e) => setUserOrgFilter(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-700 focus:border-[#1666F5] focus:outline-none"
                  aria-label="Filtrar utilizadores por organização"
                >
                  <option value="ALL">Todas as Organizações</option>
                  {organizations.map((org) => (
                    <option key={org.id} value={org.id}>
                      {org.profile.name}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                onClick={openCreateUser}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1666F5] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#0F54D6] whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                Adicionar Utilizador
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="px-4 py-3">Nome Completo</th>
                  <th className="px-4 py-3">Credenciais de Acesso</th>
                  <th className="px-4 py-3">Organização</th>
                  <th className="px-4 py-3">Igreja / Filial / Congregação</th>
                  <th className="px-4 py-3">Perfil & Cargo</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3">Último Acesso</th>
                  <th className="px-4 py-3 text-right">Acções</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {displayedUserRows.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-xs text-slate-500">
                      Nenhum utilizador cadastrado para o filtro selecionado.
                    </td>
                  </tr>
                ) : (
                  displayedUserRows.map(({ user: u, org }) => {
                    const confirmKey = `${org.id}:${u.id}`;
                    const linkedMember = u.memberId
                      ? org.members.find((m) => m.id === u.memberId)
                      : undefined;
                    return (
                      <tr key={confirmKey} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <p className="font-medium text-slate-900">{u.fullName}</p>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            {linkedMember ? (
                              <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                                <UserCheck className="h-3 w-3" />
                                Membro ({linkedMember.memberCode})
                              </span>
                            ) : (
                              'Utilizador sem ficha de membro'
                            )}
                          </p>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-600 space-y-0.5">
                          {u.email && <p>{u.email}</p>}
                          {u.username && <p className="text-[#1666F5]">@{u.username}</p>}
                          {u.phone && <p className="text-slate-500">{u.phone}</p>}
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <p className="font-medium text-slate-800">{org.profile.name}</p>
                          <p className="text-[11px] text-slate-400">
                            {org.profile.organizationType}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-700">
                          <div>{u.congregation}</div>
                          {u.provinceScope && (
                            <div className="text-[11px] text-slate-500">
                              Província: {u.provinceScope}
                            </div>
                          )}
                          {u.municipalityScope && (
                            <div className="text-[11px] text-slate-500">
                              Município: {u.municipalityScope}
                            </div>
                          )}
                          {u.departmentScope && (
                            <div className="text-[11px] text-slate-500">
                              Dept.: {u.departmentScope}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <p className="font-semibold text-[#1666F5]">
                            Nível {getPermissionDefinition(u.role).level} · {u.role}
                          </p>
                          <p className="text-[11px] text-slate-600">
                            Cargo: {u.churchRole || '—'}
                          </p>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          {u.status === 'Ativo' ? (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Ativo
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-red-700">
                              <Ban className="h-3.5 w-3.5" />
                              Suspenso
                            </span>
                          )}
                          <p className="mt-0.5 text-[10px]">
                            {u.authUserId ? (
                              <span className="text-emerald-700">Supabase Auth ligado</span>
                            ) : (
                              <span className="text-amber-700">Login pendente (editar para ativar)</span>
                            )}
                          </p>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-500 tabular-nums">
                          {formatDateAO(u.lastAccess)}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditUser(u, org.id)}
                              className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                              aria-label={`Editar ${u.fullName}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            {deleteConfirmKey === confirmKey ? (
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteUserFromOrg(org.id, u.id);
                                  setDeleteConfirmKey(null);
                                }}
                                className="rounded-md bg-red-600 px-2 py-1 text-xs font-medium text-white"
                              >
                                Confirmar
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setDeleteConfirmKey(confirmKey)}
                                className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                                aria-label={`Remover ${u.fullName}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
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
      )}

      {/* TAB: 11 Permission Levels Matrix */}
      {activeTab === 'permissoes' && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-6 py-4">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Níveis de Permissões do Sistema (Perfis 1 a 11)
            </h2>
            <p className="text-xs text-slate-500">
              Cada utilizador recebe um nível hierárquico adequado à sua função e âmbito geográfico ou departamental.
            </p>
          </div>
          <div className="divide-y divide-slate-100">
            {PERMISSION_LEVELS.map((perm) => (
              <div
                key={perm.level}
                className="flex flex-col gap-1.5 px-6 py-4 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#1666F5]">
                      Nível {perm.level}
                    </span>
                    <h3 className="text-sm font-semibold text-slate-900">{perm.role}</h3>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{perm.description}</p>
                </div>
                <span className="shrink-0 text-xs font-medium text-slate-500 sm:text-right">
                  {perm.badgeScope}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: Institutional Profile & Document Header */}
      {activeTab === 'igreja' && (
        <form onSubmit={handleSaveProfile} className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Identificação Institucional
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Nome da Organização / Igreja
                </label>
                <input
                  type="text"
                  required
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Natureza / Tipo de Organização
                </label>
                <select
                  value={profileForm.organizationType}
                  onChange={(e) =>
                    setProfileForm({
                      ...profileForm,
                      organizationType: e.target.value as OrganizationType,
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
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
                  Sede / Unidade Principal
                </label>
                <input
                  type="text"
                  required
                  value={profileForm.congregation}
                  onChange={(e) => setProfileForm({ ...profileForm, congregation: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Responsável Principal
                </label>
                <input
                  type="text"
                  required
                  value={profileForm.pastorName}
                  onChange={(e) => setProfileForm({ ...profileForm, pastorName: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Província</label>
                <select
                  value={profileForm.province}
                  onChange={(e) => setProfileForm({ ...profileForm, province: e.target.value })}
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
                <input
                  type="text"
                  required
                  value={profileForm.municipality}
                  onChange={(e) => setProfileForm({ ...profileForm, municipality: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Telefone da Secretaria
                </label>
                <input
                  type="text"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#1666F5] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Registo INAR / NIF
                </label>
                <input
                  type="text"
                  value={profileForm.taxId ?? ''}
                  onChange={(e) => setProfileForm({ ...profileForm, taxId: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#1666F5] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-700">Endereço</label>
                <input
                  type="text"
                  value={profileForm.address}
                  onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
                <strong className="text-slate-900">
                  Isolamento de Painel e Privacidade da Organização
                </strong>
                <span className="block mt-0.5 text-slate-500">
                  Cada perfil acede exclusivamente ao seu próprio painel e aos dados autorizados desta igreja. O Super Administrador da plataforma não tem acesso ao painel interno da organização.
                </span>
              </div>
            </div>
          </div>

          {/* Complete Document Header & Logo Configurator */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Cabeçalho Completo & Logomarca dos Documentos
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Personalize a logomarca e todas as linhas do cabeçalho oficial. As alterações refletem-se automaticamente em certificados, declarações, cartas de transferência, recibos, balancetes e escalas.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const defaults = buildDefaultDocumentHeader(profileForm);
                  updateHeaderField({ headerLines: defaults.headerLines });
                  showToast('Linhas preenchidas a partir dos dados institucionais.');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <RotateCw className="h-3.5 w-3.5" />
                Preencher com Dados da Igreja
              </button>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Logo Configuration */}
              <div className="lg:col-span-5 space-y-3">
                <label className="block text-xs font-semibold text-slate-700">
                  Logomarca Oficial da Igreja
                </label>
                <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white p-1.5">
                    {isSafeImageSrc(profileForm.documentHeader?.logoUrl) ? (
                      <img
                        src={profileForm.documentHeader?.logoUrl}
                        alt="Pré-visualização da logomarca"
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <ImageIcon className="h-7 w-7 text-slate-300" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={uploadingLogo}
                        onClick={() => logoInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#1666F5] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#0F54D6] disabled:opacity-60 whitespace-nowrap shrink-0"
                      >
                        {uploadingLogo ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Upload className="h-3.5 w-3.5" />
                        )}
                        {uploadingLogo ? 'A enviar...' : 'Carregar Logomarca'}
                      </button>
                      {profileForm.documentHeader?.logoUrl && (
                        <button
                          type="button"
                          disabled={uploadingLogo}
                          onClick={handleRemoveLogo}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-60 whitespace-nowrap shrink-0"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remover
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      PNG, JPG, WEBP ou SVG (máx. 2 MB) · Guardado no Supabase Storage.
                    </p>
                    {isSupabaseStorageLogoUrl(profileForm.documentHeader?.logoUrl) && (
                      <p className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                        <CheckCircle2 className="h-3 w-3 shrink-0" />
                        Armazenada no Supabase Storage
                      </p>
                    )}
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      onChange={handleLogoUpload}
                      className="hidden"
                    />
                  </div>
                </div>

                {logoError && (
                  <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    {logoError}
                  </p>
                )}

                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-600">
                    Ou URL da Logomarca (opcional)
                  </label>
                  <input
                    type="text"
                    value={
                      profileForm.documentHeader?.logoUrl?.startsWith('data:')
                        ? ''
                        : profileForm.documentHeader?.logoUrl ?? ''
                    }
                    onChange={(e) => {
                      setLogoError(null);
                      updateHeaderField({ logoUrl: e.target.value });
                    }}
                    placeholder="https://exemplo.ao/logo-igreja.png"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-[#1666F5] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Disposição nos Documentos
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => updateHeaderField({ alignment: 'center' })}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                        (profileForm.documentHeader?.alignment ?? 'center') === 'center'
                          ? 'border-[#1666F5] bg-[#1666F5]/10 text-[#1666F5]'
                          : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <AlignCenter className="h-3.5 w-3.5" />
                      Centrado
                    </button>
                    <button
                      type="button"
                      onClick={() => updateHeaderField({ alignment: 'left' })}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                        profileForm.documentHeader?.alignment === 'left'
                          ? 'border-[#1666F5] bg-[#1666F5]/10 text-[#1666F5]'
                          : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <AlignLeft className="h-3.5 w-3.5" />
                      À Esquerda
                    </button>
                  </div>
                </div>
              </div>

              {/* Dynamic Header Lines + Footer Note */}
              <div className="lg:col-span-7 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Linhas do Cabeçalho ({(profileForm.documentHeader?.headerLines ?? []).length})
                  </label>
                  <button
                    type="button"
                    onClick={handleAddHeaderLine}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#1666F5]/30 bg-[#1666F5]/5 px-3 py-1.5 text-xs font-semibold text-[#1666F5] hover:bg-[#1666F5]/10 whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Adicionar Linha
                  </button>
                </div>

                <div className="space-y-2">
                  {(profileForm.documentHeader?.headerLines ?? []).map((line, index, arr) => (
                    <div key={index} className="flex items-center gap-2">
                      <span className="w-16 shrink-0 text-[11px] font-medium text-slate-500">
                        {index === 0 ? 'Linha 1*' : `Linha ${index + 1}`}
                      </span>
                      <input
                        type="text"
                        value={line}
                        onChange={(e) => handleHeaderLineChange(index, e.target.value)}
                        placeholder={
                          index === 0
                            ? 'Nome oficial da Igreja / Denominação'
                            : 'Ex: Sede, Filial, Endereço, NIF, Contactos ou Lema'
                        }
                        className={`flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-[#1666F5] focus:outline-none ${
                          index === 0 ? 'font-semibold text-slate-900' : 'text-slate-700'
                        }`}
                      />
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleMoveHeaderLine(index, -1)}
                          disabled={index === 0}
                          className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                          title="Mover para cima"
                          aria-label={`Mover linha ${index + 1} para cima`}
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveHeaderLine(index, 1)}
                          disabled={index === arr.length - 1}
                          className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                          title="Mover para baixo"
                          aria-label={`Mover linha ${index + 1} para baixo`}
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveHeaderLine(index)}
                          className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                          title="Remover linha"
                          aria-label={`Remover linha ${index + 1}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Texto de Rodapé dos Documentos (Opcional)
                  </label>
                  <input
                    type="text"
                    value={profileForm.documentHeader?.footerNote ?? ''}
                    onChange={(e) => updateHeaderField({ footerNote: e.target.value })}
                    placeholder="Ex: Secretaria Geral · E-mail: secretaria@igreja.ao · Documento emitido pelo EclesiaGest"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Live Preview */}
            <div className="rounded-xl border border-dashed border-slate-300 bg-[#F8FAFE] p-4 sm:p-5">
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Pré-visualização em Tempo Real nos Documentos Oficiais
              </p>
              <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
                <DocumentHeaderBanner
                  profile={profileForm}
                  documentTitle="Declaração / Documento Oficial"
                  documentSubtitle="Certificados · Declarações · Recibos · Balancetes · Escalas"
                  compact
                />
                <div className="my-4 h-3 w-3/4 rounded bg-slate-100" />
                <div className="mb-2 h-3 w-1/2 rounded bg-slate-100" />
                <DocumentFooterNote profile={profileForm} />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="rounded-lg bg-[#1666F5] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#0F54D6]"
              >
                Guardar Perfil & Cabeçalho
              </button>
            </div>
          </div>
        </form>
      )}

      {/* TAB 5: Backup */}
      {activeTab === 'backup' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Segurança e Portabilidade de Dados (JSON)
          </h2>
          <p className="text-xs text-slate-600">
            Exporte os dados da organização ativa para ficheiro JSON ou restaure uma cópia anterior.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-4 w-4" />
              Exportar Backup JSON
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Upload className="h-4 w-4" />
              Restaurar Backup JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportFile}
              className="hidden"
            />

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="ml-auto inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2 text-xs font-medium text-red-700 hover:bg-red-50"
              >
                <RotateCcw className="h-4 w-4" />
                Repor Dados Iniciais
              </button>
            ) : (
              <div className="ml-auto flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetSeed();
                    setConfirmReset(false);
                    showToast('Dados iniciais repostos.');
                  }}
                  className="rounded-lg bg-red-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-red-700"
                >
                  Confirmar Reposição
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-600"
                >
                  Cancelar
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create Organization Modal */}
      {orgModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Cadastrar Nova Organização Religiosa
              </h2>
              <button
                type="button"
                onClick={() => setOrgModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateOrgSubmit} className="space-y-4 p-6">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Tipo de Organização *
                </label>
                <select
                  value={newOrgForm.organizationType}
                  onChange={(e) =>
                    setNewOrgForm({
                      ...newOrgForm,
                      organizationType: e.target.value as OrganizationType,
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                >
                  {ORGANIZATION_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Nome da Igreja / Denominação / Convenção *
                  </label>
                  <input
                    type="text"
                    required
                    value={newOrgForm.name}
                    onChange={(e) => setNewOrgForm({ ...newOrgForm, name: e.target.value })}
                    placeholder="Ex: Convenção Baptista de Angola"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Unidade / Sede Principal *
                  </label>
                  <input
                    type="text"
                    required
                    value={newOrgForm.congregation}
                    onChange={(e) =>
                      setNewOrgForm({ ...newOrgForm, congregation: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Província</label>
                  <select
                    value={newOrgForm.province}
                    onChange={(e) => setNewOrgForm({ ...newOrgForm, province: e.target.value })}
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
                    value={newOrgForm.municipality}
                    onChange={(e) =>
                      setNewOrgForm({ ...newOrgForm, municipality: e.target.value })
                    }
                    placeholder="Ex: Maianga, Huambo, Lubango"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Líder / Responsável *
                  </label>
                  <input
                    type="text"
                    required
                    value={newOrgForm.pastorName}
                    onChange={(e) => setNewOrgForm({ ...newOrgForm, pastorName: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Telefone</label>
                  <input
                    type="text"
                    value={newOrgForm.phone}
                    onChange={(e) => setNewOrgForm({ ...newOrgForm, phone: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Endereço</label>
                <input
                  type="text"
                  value={newOrgForm.address}
                  onChange={(e) => setNewOrgForm({ ...newOrgForm, address: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                />
              </div>

              <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={newOrgForm.applyPresetStructure}
                  onChange={(e) =>
                    setNewOrgForm({ ...newOrgForm, applyPresetStructure: e.target.checked })
                  }
                  className="mt-0.5 rounded border-slate-300"
                />
                <span>
                  Carregar estrutura inicial sugerida para{' '}
                  <strong>{newOrgForm.organizationType}</strong> (poderá adicionar, renomear ou
                  remover quaisquer cargos, categorias e hierarquias depois).
                </span>
              </label>

              <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setOrgModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#1666F5] px-5 py-2 text-sm font-medium text-white hover:bg-[#0F54D6]"
                >
                  Cadastrar Organização
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* User Modal */}
      {userModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  {editingUser ? 'Editar Utilizador' : 'Novo Utilizador do Sistema'}
                </h2>
                <p className="text-xs text-slate-500">
                  Atribua organização, igreja/filial/congregação, perfil de acesso e cargo.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setUserModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveUser} className="space-y-4 p-6">
              {userFormError && (
                <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-700">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{userFormError}</span>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Organização *
                </label>
                {isSuperAdmin ? (
                  <select
                    value={userForm.organizationId}
                    onChange={(e) => handleUserOrgChange(e.target.value)}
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
                    {selectedUserOrg?.profile.name ?? profile.name}
                  </div>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Vincular a Membro Registado (Opcional)
                </label>
                <select
                  value={userForm.memberId}
                  onChange={(e) => handleSelectMemberLink(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                >
                  <option value="">
                    Sem vínculo (Cadastrar utilizador diretamente sem ficha de membro)
                  </option>
                  {selectedOrgMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.fullName} — {m.role} ({m.memberCode})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Nome Completo *
                </label>
                <input
                  type="text"
                  required
                  value={userForm.fullName}
                  onChange={(e) => setUserForm({ ...userForm, fullName: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                />
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <div>
                  <p className="text-xs font-semibold text-[#0F2347]">
                    Credenciais de Acesso
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Preencha pelo menos uma opção (E-mail, Nome de Utilizador ou Telefone). O utilizador poderá entrar no sistema com qualquer uma delas.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      E-mail <span className="text-slate-400 font-normal">(opcional)</span>
                    </label>
                    <input
                      type="email"
                      value={userForm.email}
                      onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                      placeholder="nome@organizacao.ao"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Nome de Utilizador <span className="text-slate-400 font-normal">(opcional)</span>
                    </label>
                    <input
                      type="text"
                      value={userForm.username}
                      onChange={(e) => setUserForm({ ...userForm, username: e.target.value })}
                      placeholder="ex: joao.silva"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Número de Telefone <span className="text-slate-400 font-normal">(opcional)</span>
                    </label>
                    <input
                      type="tel"
                      value={userForm.phone}
                      onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })}
                      placeholder="+244 923 000 000"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm focus:border-[#1666F5] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Palavra-passe {editingUser ? <span className="text-slate-400 font-normal">(opcional)</span> : '*'}
                    </label>
                    <div className="relative">
                      <input
                        type={showUserPassword ? 'text' : 'password'}
                        required={!editingUser}
                        value={userForm.password}
                        onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                        placeholder={editingUser ? 'Manter atual' : 'Mín. 4 caracteres'}
                        className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-3 pr-9 text-sm focus:border-[#1666F5] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowUserPassword((v) => !v)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                        aria-label={showUserPassword ? 'Ocultar palavra-passe' : 'Mostrar palavra-passe'}
                      >
                        {showUserPassword ? (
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
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Igreja / Filial / Congregação *
                </label>
                <select
                  required
                  value={userForm.congregation}
                  onChange={(e) => setUserForm({ ...userForm, congregation: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                >
                  {userForm.congregation &&
                    !selectedOrgUnitOptions.includes(userForm.congregation) && (
                      <option value={userForm.congregation}>{userForm.congregation}</option>
                    )}
                  {selectedOrgUnitOptions.map((unitName) => (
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
                    value={userForm.role}
                    onChange={(e) => {
                      const nextRole = e.target.value as SystemUserRole;
                      setUserForm({
                        ...userForm,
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
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Cargo na Organização *
                  </label>
                  <select
                    required
                    value={userForm.churchRole}
                    onChange={(e) => setUserForm({ ...userForm, churchRole: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  >
                    {userForm.churchRole &&
                      !selectedOrgRoleOptions.includes(userForm.churchRole) && (
                        <option value={userForm.churchRole}>{userForm.churchRole}</option>
                      )}
                    {selectedOrgRoleOptions.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="rounded-lg border border-blue-100 bg-[#F4F8FF] px-3 py-2.5 text-xs text-slate-700">
                <p className="font-semibold text-[#0F2347]">
                  Nível {getPermissionDefinition(userForm.role).level} ·{' '}
                  {getPermissionDefinition(userForm.role).badgeScope}
                </p>
                <p className="mt-0.5 text-slate-600">
                  {getPermissionDefinition(userForm.role).description}
                </p>
              </div>

              <UserAccessPermissionsEditor
                role={userForm.role}
                value={userForm.customPermissions}
                onChange={(nextPerms) =>
                  setUserForm({ ...userForm, customPermissions: nextPerms })
                }
              />

              {getPermissionDefinition(userForm.role).scopeType === 'province' && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Província de Actuação *
                  </label>
                  <select
                    value={userForm.provinceScope}
                    onChange={(e) =>
                      setUserForm({ ...userForm, provinceScope: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  >
                    {ANGOLA_PROVINCES.map((prov) => (
                      <option key={prov} value={prov}>
                        {prov}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {getPermissionDefinition(userForm.role).scopeType === 'municipality' && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Município de Actuação *
                  </label>
                  <input
                    type="text"
                    required
                    value={userForm.municipalityScope}
                    onChange={(e) =>
                      setUserForm({ ...userForm, municipalityScope: e.target.value })
                    }
                    placeholder="Ex: Cazenga, Lobito, Viana"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
              )}

              {(getPermissionDefinition(userForm.role).scopeType === 'department' ||
                getPermissionDefinition(userForm.role).scopeType === 'ebd') && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Departamento / Escola Bíblica
                  </label>
                  <input
                    type="text"
                    value={userForm.departmentScope}
                    onChange={(e) =>
                      setUserForm({ ...userForm, departmentScope: e.target.value })
                    }
                    placeholder="Ex: Juventude Betel ou Escola Bíblica Dominical"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Estado</label>
                <select
                  value={userForm.status}
                  onChange={(e) =>
                    setUserForm({
                      ...userForm,
                      status: e.target.value as SystemUser['status'],
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                >
                  <option value="Ativo">Ativo</option>
                  <option value="Suspenso">Suspenso</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setUserModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#1666F5] px-5 py-2 text-sm font-medium text-white hover:bg-[#0F54D6]"
                >
                  Guardar Utilizador
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
