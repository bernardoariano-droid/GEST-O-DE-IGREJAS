import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { User } from '@supabase/supabase-js';
import {
  AuditLogEntry,
  AuthenticatedSession,
  ChurchEvent,
  ChurchNotice,
  ChurchProfile,
  ChurchStoreData,
  Congregation,
  DEFAULT_ADMINISTRATIVE_HIERARCHY_LEVELS,
  Department,
  EbdClass,
  FinancialTransaction,
  Member,
  MultiOrganizationState,
  OrganizationAccountStatus,
  OrganizationStructureConfig,
  OrganizationType,
  PastoralVisit,
  STRUCTURE_PRESETS,
  SessionMode,
  SubscriptionPlan,
  SubscriptionStatus,
  SupportTicket,
  SystemUser,
  SystemUserRole,
  WorkerSchedule,
} from '../types/church';
import { SEED_CHURCH_DATA, SEED_ORGANIZATIONS } from '../data/seedData';
import { generateId } from '../utils/formatters';
import { getUserPrimaryCredential } from '../utils/credentials';
import { getPermissionDefinition, normalizeSystemRole } from '../utils/permissions';
import { isSafeImageSrc, resolveDocumentHeader } from '../utils/documentHeader';
import {
  formatSupabaseError,
  getSupabaseConfigIssue,
  isSupabaseConfigured,
  supabase,
} from '../lib/supabase';
import {
  hydrateFromSupabase,
  migrateDataUrlLogoToStorage,
  OrgUserProvisionResult,
  removeOrganizationLogo,
  resolveEmailForCredentialRemote,
  subscribeToSupabaseRealtime,
  SupabaseSyncResult,
  syncDeleteCongregation,
  syncDeleteDepartment,
  syncDeleteEbd,
  syncDeleteEvent,
  syncDeleteMember,
  syncDeleteNotice,
  syncDeleteOrganization,
  syncDeleteOrgUser,
  syncDeletePastoral,
  syncDeleteSchedule,
  syncDeleteTransaction,
  syncInsertAuditLog,
  syncUpsertCongregation,
  syncUpsertDepartment,
  syncUpsertEbd,
  syncUpsertEvent,
  syncUpsertMember,
  syncUpsertMembersBatch,
  syncUpsertNotice,
  syncUpsertOrganization,
  syncUpsertOrgUser,
  syncUpsertPastoral,
  syncUpsertSchedule,
  syncUpsertSupportTicket,
  syncUpsertTransaction,
  uploadOrganizationLogo,
} from '../services/supabaseSync';
import {
  sanitizeText,
  validateEmail,
  validateIsoDate,
  validatePassword,
  validatePositiveAmount,
  validateRequiredText,
} from '../utils/validation';

const MULTI_STORAGE_KEY = 'eclesiagest_multi_org_v1';
const LEGACY_STORAGE_KEY = 'ecclesia_angola_store_v1';

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'schema_pending' | 'error';

const DEFAULT_LOGGED_OUT_SESSION: AuthenticatedSession = {
  isAuthenticated: false,
  userName: 'Visitante',
  userEmail: '',
  roleLabel: 'Sessão não iniciada',
  permissionRole: 'Membro',
  permissionLevel: 11,
};

const INITIAL_SUPPORT_TICKETS: SupportTicket[] = [
  {
    id: 'SUP-001',
    createdAt: '2026-04-02',
    organizationId: 'ORG-001',
    organizationName: 'Igreja Evangélica Betel',
    requesterName: 'Pr. Mateus António Baptista',
    subject: 'Configuração de nova filial no Município de Viana',
    priority: 'Normal',
    status: 'Resolvido',
    notes: 'Orientação técnica enviada por suporte. Acesso privado aos membros não solicitado.',
  },
  {
    id: 'SUP-002',
    createdAt: '2026-05-14',
    organizationId: 'ORG-002',
    organizationName: 'Paróquia Nossa Senhora da Conceição',
    requesterName: 'Pe. Domingos Kiala',
    subject: 'Dúvida na importação de lista de catecúmenos',
    priority: 'Alta',
    status: 'Em Análise',
    notes: 'Aguarda autorização explícita da organização caso seja necessário suporte técnico remoto.',
  },
];

const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'AUD-001',
    timestamp: '2026-01-15 09:30',
    actor: 'Sistema',
    action: 'Cadastro de Organização',
    target: 'Igreja Evangélica Betel',
    details: 'Organização registada na plataforma (Luanda / Cazenga) com estado Ativa.',
  },
  {
    id: 'AUD-002',
    timestamp: '2026-03-10 14:15',
    actor: 'Sistema',
    action: 'Cadastro de Organização',
    target: 'Paróquia Nossa Senhora da Conceição',
    details: 'Organização católica registada na plataforma (Benguela / Lobito) com estado Ativa.',
  },
];

function nowFormatted(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
}

function makeAuditEntry(
  action: string,
  target: string,
  details: string,
  actor = 'Utilizador'
): AuditLogEntry {
  return {
    id: generateId('AUD'),
    timestamp: nowFormatted(),
    actor,
    action,
    target,
    details,
  };
}

const LEGACY_HIERARCHY_PRESET_SIGNATURES = new Set([
  'sede|filial',
  'sede|filial|ponto de pregação',
  'sede principal|congregação filial|ponto de pregação|célula / núcleo',
  'sede nacional|sede provincial|congregação|ponto de pregação',
  'igreja sede|igreja filial|congregação|núcleo familiar',
  'templo sede|congregação regional|congregação local|ponto de pregação',
  'diocese|paróquia|capela / comunidade|centro pastoral',
  'superintendência nacional|distrito / região|congregação local|campo missionário',
  'convenção nacional|direcção provincial|igreja filiada|congregação',
  'sede geral|congregação provincial|filial municipal|ponto de pregação',
]);

function normalizeHierarchyLevels(
  levels: string[] | undefined,
  presetLevels: string[]
): string[] {
  if (!Array.isArray(levels)) return [...presetLevels];
  const cleaned = Array.from(new Set(levels.map((l) => String(l).trim()).filter(Boolean)));
  if (cleaned.length === 0) return [...presetLevels];
  const signature = cleaned.map((l) => l.toLowerCase()).join('|');
  if (LEGACY_HIERARCHY_PRESET_SIGNATURES.has(signature)) {
    return [...presetLevels];
  }
  return cleaned;
}

function normalizeOrg(org: Partial<ChurchStoreData>, fallbackId = 'ORG-001'): ChurchStoreData {
  const orgId = org.id ?? fallbackId;
  const orgType: OrganizationType = org.profile?.organizationType ?? 'Igreja Evangélica';
  const preset = STRUCTURE_PRESETS[orgType] ?? STRUCTURE_PRESETS['Igreja Evangélica'];
  const rawStructure = org.structure ?? preset;
  const structure: OrganizationStructureConfig = {
    roles: Array.isArray(rawStructure.roles) && rawStructure.roles.length > 0
      ? rawStructure.roles
      : [...preset.roles],
    memberCategories:
      Array.isArray(rawStructure.memberCategories) && rawStructure.memberCategories.length > 0
        ? rawStructure.memberCategories
        : [...preset.memberCategories],
    hierarchyLevels: normalizeHierarchyLevels(
      rawStructure.hierarchyLevels,
      preset.hierarchyLevels
    ),
    workerTerm: rawStructure.workerTerm?.trim() || preset.workerTerm,
  };
  const defaultChurchRole = structure.roles[0] ?? preset.roles[0] ?? 'Membro';
  const rawUsers = Array.isArray(org.users) ? org.users : [];
  const normalizedUsers: SystemUser[] = rawUsers.map((u) => ({
    ...u,
    password: undefined, // Never persist plaintext passwords in local cache
    organizationId: u.organizationId ?? orgId,
    role: normalizeSystemRole(u.role),
    churchRole: u.churchRole ?? defaultChurchRole,
  }));

  return {
    id: orgId,
    profile: {
      ...SEED_CHURCH_DATA.profile,
      ...org.profile,
      organizationType: orgType,
      accountStatus: org.profile?.accountStatus ?? 'Ativa',
      subscriptionPlan: org.profile?.subscriptionPlan ?? 'Essencial',
      subscriptionStatus: org.profile?.subscriptionStatus ?? 'Ativa',
      supportAccessGranted: Boolean(org.profile?.supportAccessGranted ?? false),
      createdAt: org.profile?.createdAt ?? '2026-01-15',
      documentHeader: org.profile?.documentHeader
        ? {
            logoUrl: isSafeImageSrc(org.profile.documentHeader.logoUrl)
              ? org.profile.documentHeader.logoUrl?.trim()
              : undefined,
            headerLines: Array.isArray(org.profile.documentHeader.headerLines)
              ? org.profile.documentHeader.headerLines
                  .map((l) => String(l).trim())
                  .filter(Boolean)
              : [],
            footerNote: org.profile.documentHeader.footerNote?.trim() || '',
            alignment: org.profile.documentHeader.alignment === 'left' ? 'left' : 'center',
          }
        : undefined,
    },
    structure,
    members: Array.isArray(org.members) ? org.members : [],
    transactions: Array.isArray(org.transactions) ? org.transactions : [],
    events: Array.isArray(org.events) ? org.events : [],
    schedules: Array.isArray(org.schedules) ? org.schedules : [],
    congregations: Array.isArray(org.congregations) ? org.congregations : [],
    departments: Array.isArray(org.departments) ? org.departments : [],
    ebdClasses: Array.isArray(org.ebdClasses) ? org.ebdClasses : [],
    pastoralVisits: Array.isArray(org.pastoralVisits) ? org.pastoralVisits : [],
    notices: Array.isArray(org.notices) ? org.notices : [],
    users: normalizedUsers,
  };
}

function loadLocalDataCache(): Omit<MultiOrganizationState, 'authSession'> {
  try {
    const rawMulti = localStorage.getItem(MULTI_STORAGE_KEY);
    if (rawMulti) {
      const parsed = JSON.parse(rawMulti) as Partial<MultiOrganizationState>;
      if (parsed && Array.isArray(parsed.organizations) && parsed.organizations.length > 0) {
        const normalized = parsed.organizations.map((o, idx) =>
          normalizeOrg(o, o.id ?? `ORG-00${idx + 1}`)
        );
        const activeId =
          parsed.activeOrgId && normalized.some((o) => o.id === parsed.activeOrgId)
            ? parsed.activeOrgId
            : normalized[0].id;
        return {
          activeOrgId: activeId,
          sessionMode: parsed.sessionMode === 'org_admin' ? 'org_admin' : 'super_admin',
          organizations: normalized,
          auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : INITIAL_AUDIT_LOGS,
          supportTickets: Array.isArray(parsed.supportTickets)
            ? parsed.supportTickets
            : INITIAL_SUPPORT_TICKETS,
        };
      }
    }

    const rawLegacy = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (rawLegacy) {
      const legacy = JSON.parse(rawLegacy) as Partial<ChurchStoreData>;
      if (legacy && legacy.profile && Array.isArray(legacy.members)) {
        const migrated = normalizeOrg(legacy, 'ORG-001');
        return {
          activeOrgId: migrated.id,
          sessionMode: 'org_admin',
          organizations: [migrated, SEED_ORGANIZATIONS[1]],
          auditLogs: INITIAL_AUDIT_LOGS,
          supportTickets: INITIAL_SUPPORT_TICKETS,
        };
      }
    }
  } catch {
    // Fallback to seed data
  }

  return {
    activeOrgId: SEED_ORGANIZATIONS[0].id,
    sessionMode: 'org_admin',
    organizations: SEED_ORGANIZATIONS.map((o) => normalizeOrg(o, o.id)),
    auditLogs: INITIAL_AUDIT_LOGS,
    supportTickets: INITIAL_SUPPORT_TICKETS,
  };
}

export interface CreateOrganizationInput {
  name: string;
  organizationType: OrganizationType;
  congregation: string;
  province: string;
  municipality: string;
  address: string;
  pastorName: string;
  phone: string;
  taxId?: string;
  accountStatus?: OrganizationAccountStatus;
  subscriptionPlan?: SubscriptionPlan;
  subscriptionStatus?: SubscriptionStatus;
  applyPresetStructure: boolean;
  customStructure?: OrganizationStructureConfig;
  switchToNew?: boolean;
}

export function useChurchStore() {
  const [state, setState] = useState<MultiOrganizationState>(() => ({
    ...loadLocalDataCache(),
    authSession: DEFAULT_LOGGED_OUT_SESSION,
  }));

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured);
  const [passwordRecoveryMode, setPasswordRecoveryMode] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const realtimeTimerRef = useRef<number | null>(null);

  // Persist sanitized organization cache locally (never store authSession or passwords)
  useEffect(() => {
    try {
      const cachePayload = {
        activeOrgId: state.activeOrgId,
        sessionMode: state.sessionMode,
        organizations: state.organizations.map((org) => ({
          ...org,
          users: org.users.map((u) => ({ ...u, password: undefined })),
        })),
        auditLogs: state.auditLogs,
        supportTickets: state.supportTickets,
      };
      localStorage.setItem(MULTI_STORAGE_KEY, JSON.stringify(cachePayload));
    } catch (err) {
      console.error('Erro ao guardar cache local:', err);
    }
  }, [state.activeOrgId, state.sessionMode, state.organizations, state.auditLogs, state.supportTickets]);

  const handleSyncOutcome = useCallback((res: SupabaseSyncResult<unknown>) => {
    if (res.ok) {
      setSyncStatus('synced');
      return;
    }
    if (res.schemaMissing) {
      setSyncStatus('schema_pending');
      setSyncMessage(res.error ?? 'Execute o script SQL no Supabase para ativar todas as tabelas.');
      return;
    }
    setSyncStatus('error');
    if (res.error) setSyncMessage(res.error);
  }, []);

  const hydrateUserFromSupabase = useCallback(
    async (user: User): Promise<{ ok: boolean; error?: string; role?: SystemUserRole }> => {
      setSyncStatus('syncing');
      setSyncMessage(null);
      const localCache = loadLocalDataCache();
      const res = await hydrateFromSupabase(user, localCache.organizations);

      if (res.ok && res.data) {
        const hydrated = res.data;
        setState({
          activeOrgId: hydrated.activeOrgId,
          sessionMode: hydrated.sessionMode,
          organizations: hydrated.organizations.map((o) => normalizeOrg(o, o.id)),
          auditLogs: hydrated.auditLogs,
          supportTickets: hydrated.supportTickets,
          authSession: hydrated.session,
        });
        setSyncStatus('synced');
        if (hydrated.migratedCount > 0) {
          setSyncMessage(
            `${hydrated.migratedCount} registo(s) locais preservados e sincronizados com o Supabase.`
          );
        }
        return { ok: true, role: hydrated.session.permissionRole };
      }

      if (res.schemaMissing) {
        const meta = (user.user_metadata ?? {}) as Record<string, string | undefined>;
        const requestedRole = normalizeSystemRole(meta.role ?? 'Administrador Geral da Organização');
        const safeRole: SystemUserRole =
          requestedRole === 'Super Administrador da Plataforma' ? 'Membro' : requestedRole;
        const permDef = getPermissionDefinition(safeRole);
        setState((prev) => ({
          ...prev,
          sessionMode: permDef.level === 1 ? 'super_admin' : 'org_admin',
          authSession: {
            isAuthenticated: true,
            userId: user.id,
            userName: meta.full_name?.trim() || user.email?.split('@')[0] || 'Utilizador',
            userEmail: user.email || '',
            roleLabel: `Nível ${permDef.level} · ${permDef.role}`,
            permissionRole: permDef.role,
            permissionLevel: permDef.level,
            congregation: meta.congregation || prev.organizations[0]?.profile.congregation,
          },
        }));
        setSyncStatus('schema_pending');
        setSyncMessage(
          res.error ??
            'Autenticado no Supabase Auth. Execute o script supabase/schema.sql no Supabase SQL Editor para concluir a sincronização.'
        );
        return { ok: true, role: permDef.role };
      }

      const errorMsg = res.error ?? 'Erro ao carregar dados do utilizador.';
      setSyncStatus('error');
      setSyncMessage(errorMsg);
      return { ok: false, error: errorMsg };
    },
    []
  );

  // Boot Supabase Auth session & listen for auth state transitions
  useEffect(() => {
    if (!supabase) {
      const issue = getSupabaseConfigIssue();
      if (issue) {
        setSyncStatus('error');
        setSyncMessage(issue);
      }
      setAuthLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth
      .getSession()
      .then(({ data: sessionData, error }) => {
        if (!mounted) return;
        if (error) {
          setSyncMessage(formatSupabaseError(error));
          setAuthLoading(false);
          return;
        }
        const sessionUser = sessionData.session?.user ?? null;
        setAuthUser(sessionUser);
        if (sessionUser) {
          hydrateUserFromSupabase(sessionUser).finally(() => {
            if (mounted) setAuthLoading(false);
          });
        } else {
          setAuthLoading(false);
        }
      })
      .catch(() => {
        if (mounted) setAuthLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      if (event === 'PASSWORD_RECOVERY') {
        setPasswordRecoveryMode(true);
      }
      const nextUser = session?.user ?? null;
      setAuthUser(nextUser);

      if (event === 'SIGNED_OUT' || !nextUser) {
        setState((prev) => ({
          ...prev,
          authSession: DEFAULT_LOGGED_OUT_SESSION,
        }));
        setSyncStatus('idle');
        setPasswordRecoveryMode(false);
        return;
      }

      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        hydrateUserFromSupabase(nextUser);
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [hydrateUserFromSupabase]);

  const data = useMemo(
    () => state.organizations.find((o) => o.id === state.activeOrgId) ?? state.organizations[0],
    [state.organizations, state.activeOrgId]
  );

  const authSession: AuthenticatedSession = state.authSession ?? DEFAULT_LOGGED_OUT_SESSION;

  // Automatic real-time cross-device sync via Supabase Realtime
  useEffect(() => {
    if (!authUser || !authSession.isAuthenticated || syncStatus === 'schema_pending') {
      return;
    }
    const isSuperAdmin = authSession.permissionLevel === 1;
    const unsubscribe = subscribeToSupabaseRealtime(state.activeOrgId, isSuperAdmin, () => {
      if (realtimeTimerRef.current) {
        window.clearTimeout(realtimeTimerRef.current);
      }
      realtimeTimerRef.current = window.setTimeout(() => {
        hydrateUserFromSupabase(authUser);
      }, 350);
    });

    return () => {
      if (realtimeTimerRef.current) {
        window.clearTimeout(realtimeTimerRef.current);
      }
      unsubscribe();
    };
  }, [
    authUser,
    authSession.isAuthenticated,
    authSession.permissionLevel,
    state.activeOrgId,
    syncStatus,
    hydrateUserFromSupabase,
  ]);

  const refreshFromSupabase = useCallback(async () => {
    if (!authUser) return;
    await hydrateUserFromSupabase(authUser);
  }, [authUser, hydrateUserFromSupabase]);

  // ===========================================================================
  // SUPABASE AUTHENTICATION (Login, SignUp, OAuth, Password Reset, Logout)
  // ===========================================================================

  const loginWithCredentials = useCallback(
    async (
      identifier: string,
      password: string
    ): Promise<{ ok: boolean; error?: string; role?: SystemUserRole; needsEmailConfirmation?: boolean }> => {
      if (!supabase) {
        return {
          ok: false,
          error: getSupabaseConfigIssue() ?? 'Cliente Supabase não configurado.',
        };
      }
      const cleanIdentifier = sanitizeText(identifier, 254);
      const passCheck = validatePassword(password);
      if (!cleanIdentifier) {
        return { ok: false, error: 'Informe o seu e-mail, utilizador ou telefone.' };
      }
      if (!passCheck.valid) {
        return { ok: false, error: passCheck.error };
      }

      const resolvedEmail = await resolveEmailForCredentialRemote(cleanIdentifier, state.organizations);
      if (!resolvedEmail) {
        return {
          ok: false,
          error: 'Informe um endereço de e-mail válido registado no Supabase Auth.',
        };
      }
      const emailCheck = validateEmail(resolvedEmail);
      if (!emailCheck.valid) {
        return { ok: false, error: emailCheck.error };
      }

      try {
        const { data: authData, error } = await supabase.auth.signInWithPassword({
          email: resolvedEmail,
          password,
        });
        if (error || !authData.user) {
          const msg = (error?.message ?? '').toLowerCase();
          return {
            ok: false,
            error: formatSupabaseError(error, 'Credenciais inválidas.'),
            needsEmailConfirmation: msg.includes('email not confirmed'),
          };
        }
        setAuthUser(authData.user);
        const hydrateRes = await hydrateUserFromSupabase(authData.user);
        if (!hydrateRes.ok) {
          return {
            ok: false,
            error: hydrateRes.error ?? 'Erro ao carregar o perfil do utilizador.',
          };
        }
        return { ok: true, role: hydrateRes.role };
      } catch (err) {
        return { ok: false, error: formatSupabaseError(err) };
      }
    },
    [state.organizations, hydrateUserFromSupabase]
  );

  const resendConfirmationEmail = useCallback(
    async (identifier: string): Promise<{ ok: boolean; error?: string }> => {
      if (!supabase) {
        return { ok: false, error: getSupabaseConfigIssue() ?? 'Cliente Supabase não configurado.' };
      }
      const resolvedEmail = await resolveEmailForCredentialRemote(identifier, state.organizations);
      const targetEmail = resolvedEmail ?? identifier.trim().toLowerCase();
      const emailCheck = validateEmail(targetEmail);
      if (!emailCheck.valid) return { ok: false, error: emailCheck.error };
      try {
        const { error } = await supabase.auth.resend({
          type: 'signup',
          email: targetEmail,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) return { ok: false, error: formatSupabaseError(error) };
        return { ok: true };
      } catch (err) {
        return { ok: false, error: formatSupabaseError(err) };
      }
    },
    [state.organizations]
  );

  const registerWithSupabase = useCallback(
    async (input: {
      fullName: string;
      organizationName: string;
      email: string;
      phone?: string;
      password: string;
    }): Promise<{ ok: boolean; error?: string; needsEmailConfirmation?: boolean }> => {
      if (!supabase) {
        return {
          ok: false,
          error: getSupabaseConfigIssue() ?? 'Cliente Supabase não configurado.',
        };
      }
      const nameCheck = validateRequiredText(input.fullName, 'Nome completo', 2, 120);
      if (!nameCheck.valid) return { ok: false, error: nameCheck.error };

      const orgCheck = validateRequiredText(input.organizationName, 'Nome da Igreja / Organização', 2, 160);
      if (!orgCheck.valid) return { ok: false, error: orgCheck.error };

      const emailCheck = validateEmail(input.email);
      if (!emailCheck.valid) return { ok: false, error: emailCheck.error };

      const passCheck = validatePassword(input.password);
      if (!passCheck.valid) return { ok: false, error: passCheck.error };

      try {
        const cleanEmail = input.email.trim().toLowerCase();
        const { data: signUpData, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password: input.password,
          options: {
            emailRedirectTo: window.location.origin,
            data: {
              full_name: sanitizeText(input.fullName, 120),
              organization_name: sanitizeText(input.organizationName, 160),
              phone: sanitizeText(input.phone ?? '', 40),
              role: 'Administrador Geral da Organização',
              congregation: 'Sede Principal',
            },
          },
        });
        if (error) {
          return { ok: false, error: formatSupabaseError(error) };
        }
        if (signUpData.session && signUpData.user) {
          setAuthUser(signUpData.user);
          const hydrateRes = await hydrateUserFromSupabase(signUpData.user);
          if (!hydrateRes.ok) {
            return { ok: false, error: hydrateRes.error };
          }
          return { ok: true, needsEmailConfirmation: false };
        }
        return { ok: true, needsEmailConfirmation: true };
      } catch (err) {
        return { ok: false, error: formatSupabaseError(err) };
      }
    },
    [hydrateUserFromSupabase]
  );

  const requestPasswordReset = useCallback(
    async (email: string): Promise<{ ok: boolean; error?: string }> => {
      if (!supabase) {
        return { ok: false, error: getSupabaseConfigIssue() ?? 'Cliente Supabase não configurado.' };
      }
      const emailCheck = validateEmail(email);
      if (!emailCheck.valid) return { ok: false, error: emailCheck.error };
      try {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
          redirectTo: window.location.origin,
        });
        if (error) return { ok: false, error: formatSupabaseError(error) };
        return { ok: true };
      } catch (err) {
        return { ok: false, error: formatSupabaseError(err) };
      }
    },
    []
  );

  const completePasswordRecovery = useCallback(
    async (newPassword: string): Promise<{ ok: boolean; error?: string }> => {
      if (!supabase) {
        return { ok: false, error: getSupabaseConfigIssue() ?? 'Cliente Supabase não configurado.' };
      }
      const passCheck = validatePassword(newPassword);
      if (!passCheck.valid) return { ok: false, error: passCheck.error };
      try {
        const { error } = await supabase.auth.updateUser({ password: newPassword });
        if (error) return { ok: false, error: formatSupabaseError(error) };
        setPasswordRecoveryMode(false);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: formatSupabaseError(err) };
      }
    },
    []
  );

  const loginWithGoogle = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    if (!supabase) {
      return { ok: false, error: getSupabaseConfigIssue() ?? 'Cliente Supabase não configurado.' };
    }
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin },
      });
      if (error) return { ok: false, error: formatSupabaseError(error) };
      return { ok: true };
    } catch (err) {
      return { ok: false, error: formatSupabaseError(err) };
    }
  }, []);

  const logout = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setAuthUser(null);
    setPasswordRecoveryMode(false);
    setSyncStatus('idle');
    setSyncMessage(null);
    setState((prev) => ({
      ...prev,
      authSession: DEFAULT_LOGGED_OUT_SESSION,
    }));
  }, []);

  const updateActiveOrg = useCallback((updater: (org: ChurchStoreData) => ChurchStoreData) => {
    setState((prev) => ({
      ...prev,
      organizations: prev.organizations.map((org) =>
        org.id === prev.activeOrgId ? updater(org) : org
      ),
    }));
  }, []);

  const switchOrganization = useCallback((orgId: string) => {
    setState((prev) => {
      if (prev.authSession?.permissionLevel !== 1) return prev;
      if (!prev.organizations.some((o) => o.id === orgId)) return prev;
      return { ...prev, activeOrgId: orgId };
    });
  }, []);

  const pushAudit = useCallback(
    (action: string, target: string, details: string, orgId: string | null = null) => {
      const entry = makeAuditEntry(action, target, details, authSession.userName || 'Utilizador');
      setState((prev) => ({
        ...prev,
        auditLogs: [entry, ...prev.auditLogs].slice(0, 100),
      }));
      syncInsertAuditLog(orgId, entry);
    },
    [authSession.userName]
  );

  // ===========================================================================
  // SUPER ADMIN ACTIONS (Nível 1 Only)
  // ===========================================================================

  const createOrganization = useCallback(
    (input: CreateOrganizationInput) => {
      if (!authSession.isAuthenticated || authSession.permissionLevel !== 1) return '';
      const nameCheck = validateRequiredText(input.name, 'Nome da Organização', 2, 160);
      if (!nameCheck.valid) {
        setSyncMessage(nameCheck.error ?? 'Nome inválido.');
        return '';
      }

      const newId = generateId('ORG');
      const preset = STRUCTURE_PRESETS[input.organizationType];
      const structure: OrganizationStructureConfig = input.applyPresetStructure
        ? {
            roles: [...preset.roles],
            memberCategories: [...preset.memberCategories],
            hierarchyLevels: [...preset.hierarchyLevels],
            workerTerm: preset.workerTerm,
          }
        : input.customStructure ?? {
            roles: ['Responsável Geral', 'Secretário(a)', 'Tesoureiro(a)', 'Membro'],
            memberCategories: ['Membro Efetivo', 'Em Preparação', 'Visitante'],
            hierarchyLevels: [...DEFAULT_ADMINISTRATIVE_HIERARCHY_LEVELS],
            workerTerm: 'Equipa / Obreiros',
          };

      const today = new Date().toISOString().slice(0, 10);
      const newOrg: ChurchStoreData = {
        id: newId,
        profile: {
          name: sanitizeText(input.name, 160),
          organizationType: input.organizationType,
          congregation: sanitizeText(input.congregation, 120) || 'Sede Principal',
          province: input.province,
          municipality: sanitizeText(input.municipality, 100),
          address: sanitizeText(input.address, 250),
          pastorName: sanitizeText(input.pastorName, 120),
          phone: sanitizeText(input.phone, 40),
          taxId: input.taxId ? sanitizeText(input.taxId, 60) : undefined,
          accountStatus: input.accountStatus ?? 'Ativa',
          subscriptionPlan: input.subscriptionPlan ?? 'Essencial',
          subscriptionStatus: input.subscriptionStatus ?? 'Ativa',
          supportAccessGranted: false,
          createdAt: today,
        },
        structure,
        members: [],
        transactions: [],
        events: [],
        schedules: [],
        congregations: [
          {
            id: generateId('CON'),
            name: sanitizeText(input.congregation, 120) || `${input.name.trim()} — Sede`,
            type: structure.hierarchyLevels[0] ?? 'Centro',
            province: input.province,
            municipality: sanitizeText(input.municipality, 100),
            address: sanitizeText(input.address, 250),
            leaderName: sanitizeText(input.pastorName, 120),
            phone: sanitizeText(input.phone, 40),
            membersEstimate: 0,
            status: 'Ativa',
          },
        ],
        departments: [],
        ebdClasses: [],
        pastoralVisits: [],
        notices: [],
        users: [],
      };

      setState((prev) => ({
        ...prev,
        organizations: [newOrg, ...prev.organizations],
      }));

      syncUpsertOrganization(newOrg, authUser?.id).then(handleSyncOutcome);
      pushAudit(
        'Cadastro de Organização',
        newOrg.profile.name,
        `Tipo: ${newOrg.profile.organizationType} · ${newOrg.profile.province}/${newOrg.profile.municipality}.`,
        newId
      );
      return newId;
    },
    [authSession, authUser, handleSyncOutcome, pushAudit]
  );

  const updateOrganizationProfile = useCallback(
    (orgId: string, profile: ChurchProfile, structureOverride?: OrganizationStructureConfig) => {
      if (!authSession.isAuthenticated || authSession.permissionLevel !== 1) return;
      let updatedOrg: ChurchStoreData | null = null;
      setState((prev) => ({
        ...prev,
        organizations: prev.organizations.map((o) => {
          if (o.id !== orgId) return o;
          updatedOrg = {
            ...o,
            profile: { ...o.profile, ...profile },
            structure: structureOverride ?? o.structure,
          };
          return updatedOrg;
        }),
      }));
      if (updatedOrg) {
        syncUpsertOrganization(updatedOrg).then(handleSyncOutcome);
        pushAudit('Edição de Organização', profile.name, 'Dados institucionais atualizados.', orgId);
      }
    },
    [authSession, handleSyncOutcome, pushAudit]
  );

  const setOrganizationStatus = useCallback(
    (orgId: string, status: OrganizationAccountStatus) => {
      if (!authSession.isAuthenticated || authSession.permissionLevel !== 1) return;
      let updatedOrg: ChurchStoreData | null = null;
      setState((prev) => ({
        ...prev,
        organizations: prev.organizations.map((o) => {
          if (o.id !== orgId) return o;
          updatedOrg = { ...o, profile: { ...o.profile, accountStatus: status } };
          return updatedOrg;
        }),
      }));
      if (updatedOrg) {
        syncUpsertOrganization(updatedOrg).then(handleSyncOutcome);
        pushAudit('Alteração de Estado', (updatedOrg as ChurchStoreData).profile.name, `Estado: "${status}".`, orgId);
      }
    },
    [authSession, handleSyncOutcome, pushAudit]
  );

  const updateOrganizationSubscription = useCallback(
    (orgId: string, subscriptionPlan: SubscriptionPlan, subscriptionStatus: SubscriptionStatus) => {
      if (!authSession.isAuthenticated || authSession.permissionLevel !== 1) return;
      let updatedOrg: ChurchStoreData | null = null;
      setState((prev) => ({
        ...prev,
        organizations: prev.organizations.map((o) => {
          if (o.id !== orgId) return o;
          updatedOrg = {
            ...o,
            profile: { ...o.profile, subscriptionPlan, subscriptionStatus },
          };
          return updatedOrg;
        }),
      }));
      if (updatedOrg) {
        syncUpsertOrganization(updatedOrg).then(handleSyncOutcome);
        pushAudit(
          'Gestão de Assinatura',
          (updatedOrg as ChurchStoreData).profile.name,
          `Plano: ${subscriptionPlan} · Estado: ${subscriptionStatus}.`,
          orgId
        );
      }
    },
    [authSession, handleSyncOutcome, pushAudit]
  );

  const deleteOrganization = useCallback(
    (orgId: string) => {
      if (!authSession.isAuthenticated || authSession.permissionLevel !== 1) return;
      if (state.organizations.length <= 1) return;
      const target = state.organizations.find((o) => o.id === orgId);
      setState((prev) => {
        const remaining = prev.organizations.filter((o) => o.id !== orgId);
        return {
          ...prev,
          activeOrgId: prev.activeOrgId === orgId ? remaining[0].id : prev.activeOrgId,
          organizations: remaining,
        };
      });
      syncDeleteOrganization(orgId).then(handleSyncOutcome);
      pushAudit('Remoção de Organização', target?.profile.name ?? orgId, 'Organização removida.');
    },
    [authSession, state.organizations, handleSyncOutcome, pushAudit]
  );

  const clearAuditLogs = useCallback(() => {
    if (!authSession.isAuthenticated || authSession.permissionLevel !== 1) return;
    setState((prev) => ({ ...prev, auditLogs: [] }));
  }, [authSession]);

  const addSupportTicket = useCallback(
    (ticket: Omit<SupportTicket, 'id' | 'createdAt'>) => {
      if (!authSession.isAuthenticated) return;
      const created: SupportTicket = {
        ...ticket,
        id: generateId('SUP'),
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setState((prev) => ({
        ...prev,
        supportTickets: [created, ...(prev.supportTickets ?? [])],
      }));
      syncUpsertSupportTicket(created).then(handleSyncOutcome);
    },
    [authSession.isAuthenticated, handleSyncOutcome]
  );

  const updateSupportTicketStatus = useCallback(
    (ticketId: string, status: SupportTicket['status']) => {
      if (!authSession.isAuthenticated || authSession.permissionLevel !== 1) return;
      let updated: SupportTicket | null = null;
      setState((prev) => ({
        ...prev,
        supportTickets: (prev.supportTickets ?? []).map((t) => {
          if (t.id !== ticketId) return t;
          updated = { ...t, status };
          return updated;
        }),
      }));
      if (updated) {
        syncUpsertSupportTicket(updated).then(handleSyncOutcome);
      }
    },
    [authSession, handleSyncOutcome]
  );

  // ===========================================================================
  // ORGANIZATION PROFILE & STRUCTURE (Nível 2 Only)
  // ===========================================================================

  const updateProfile = useCallback(
    (profile: ChurchProfile) => {
      if (!authSession.isAuthenticated || authSession.permissionLevel !== 2) return;
      const updatedOrg: ChurchStoreData = { ...data, profile };
      updateActiveOrg((org) => ({ ...org, profile }));

      const rawLogoUrl = profile.documentHeader?.logoUrl;
      if (rawLogoUrl && rawLogoUrl.startsWith('data:image/')) {
        migrateDataUrlLogoToStorage(data.id, rawLogoUrl).then((migratedUrl) => {
          if (migratedUrl && migratedUrl !== rawLogoUrl) {
            const migratedProfile: ChurchProfile = {
              ...profile,
              documentHeader: {
                ...resolveDocumentHeader(profile),
                logoUrl: migratedUrl,
              },
            };
            const migratedOrg: ChurchStoreData = { ...data, profile: migratedProfile };
            updateActiveOrg((org) => ({ ...org, profile: migratedProfile }));
            syncUpsertOrganization(migratedOrg, authUser?.id).then(handleSyncOutcome);
          } else {
            syncUpsertOrganization(updatedOrg, authUser?.id).then(handleSyncOutcome);
          }
        });
      } else {
        syncUpsertOrganization(updatedOrg, authUser?.id).then(handleSyncOutcome);
      }
    },
    [authSession, data, authUser, updateActiveOrg, handleSyncOutcome]
  );

  const uploadOrgLogo = useCallback(
    async (file: File): Promise<SupabaseSyncResult<{ publicUrl: string }>> => {
      if (
        !authSession.isAuthenticated ||
        (authSession.permissionLevel !== 2 && authSession.permissionLevel !== 1)
      ) {
        return {
          ok: false,
          error: 'Apenas o Administrador Geral da Organização pode atualizar a logomarca.',
        };
      }
      const uploadRes = await uploadOrganizationLogo(data.id, file);
      if (!uploadRes.ok || !uploadRes.data) {
        return { ok: false, error: uploadRes.error };
      }

      const publicUrl = uploadRes.data.publicUrl;
      const currentHeader = resolveDocumentHeader(data.profile);
      const nextProfile: ChurchProfile = {
        ...data.profile,
        documentHeader: {
          ...currentHeader,
          logoUrl: publicUrl,
        },
      };
      const updatedOrg: ChurchStoreData = { ...data, profile: nextProfile };
      updateActiveOrg((org) => ({ ...org, profile: nextProfile }));

      const syncRes = await syncUpsertOrganization(updatedOrg, authUser?.id);
      handleSyncOutcome(syncRes);
      if (!syncRes.ok) {
        return { ok: false, error: syncRes.error };
      }

      pushAudit(
        'Atualização de Logomarca',
        data.profile.name,
        'Logomarca enviada e guardada no Supabase Storage.',
        data.id
      );

      return { ok: true, data: { publicUrl } };
    },
    [authSession, data, authUser, updateActiveOrg, handleSyncOutcome, pushAudit]
  );

  const removeOrgLogo = useCallback(async (): Promise<SupabaseSyncResult> => {
    if (
      !authSession.isAuthenticated ||
      (authSession.permissionLevel !== 2 && authSession.permissionLevel !== 1)
    ) {
      return {
        ok: false,
        error: 'Apenas o Administrador Geral da Organização pode remover a logomarca.',
      };
    }
    const currentLogo = data.profile.documentHeader?.logoUrl;
    const storageRes = await removeOrganizationLogo(data.id, currentLogo);

    const currentHeader = resolveDocumentHeader(data.profile);
    const nextProfile: ChurchProfile = {
      ...data.profile,
      documentHeader: {
        ...currentHeader,
        logoUrl: undefined,
      },
    };
    const updatedOrg: ChurchStoreData = { ...data, profile: nextProfile };
    updateActiveOrg((org) => ({ ...org, profile: nextProfile }));

    const syncRes = await syncUpsertOrganization(updatedOrg, authUser?.id);
    handleSyncOutcome(syncRes);

    pushAudit(
      'Remoção de Logomarca',
      data.profile.name,
      'Logomarca removida da organização e do Supabase Storage.',
      data.id
    );

    if (!storageRes.ok) return storageRes;
    return syncRes;
  }, [authSession, data, authUser, updateActiveOrg, handleSyncOutcome, pushAudit]);

  const updateStructure = useCallback(
    (structure: OrganizationStructureConfig) => {
      if (!authSession.isAuthenticated || authSession.permissionLevel !== 2) return;
      const cleanHierarchy = Array.from(
        new Set(structure.hierarchyLevels.map((l) => sanitizeText(l, 80)).filter(Boolean))
      );
      const normalizedStructure: OrganizationStructureConfig = {
        ...structure,
        hierarchyLevels:
          cleanHierarchy.length > 0
            ? cleanHierarchy
            : [...DEFAULT_ADMINISTRATIVE_HIERARCHY_LEVELS],
      };
      const updatedOrg: ChurchStoreData = { ...data, structure: normalizedStructure };
      updateActiveOrg((org) => ({ ...org, structure: normalizedStructure }));
      syncUpsertOrganization(updatedOrg, authUser?.id).then(handleSyncOutcome);
      pushAudit(
        'Atualização da Estrutura Administrativa',
        updatedOrg.profile.name,
        `Níveis hierárquicos definidos: ${normalizedStructure.hierarchyLevels.join(', ')}.`,
        state.activeOrgId
      );
    },
    [authSession, data, authUser, state.activeOrgId, updateActiveOrg, handleSyncOutcome, pushAudit]
  );

  // ===========================================================================
  // MEMBERS CRUD (Validated & Synced)
  // ===========================================================================

  const addMember = useCallback(
    (member: Member) => {
      if (!authSession.isAuthenticated) return;
      const check = validateRequiredText(member.fullName, 'Nome do membro', 2, 150);
      if (!check.valid) {
        setSyncMessage(check.error ?? 'Dados inválidos.');
        return;
      }
      updateActiveOrg((org) => ({ ...org, members: [member, ...org.members] }));
      syncUpsertMember(state.activeOrgId, member).then(handleSyncOutcome);
    },
    [authSession.isAuthenticated, state.activeOrgId, updateActiveOrg, handleSyncOutcome]
  );

  const addMembersBulk = useCallback(
    async (membersToImport: Member[]): Promise<{ ok: boolean; count: number; error?: string }> => {
      if (!authSession.isAuthenticated) {
        return { ok: false, count: 0, error: 'Sessão não autenticada.' };
      }
      const perm = getPermissionDefinition(authSession.permissionRole);
      if (!perm.capabilities.manageMembers) {
        return { ok: false, count: 0, error: 'O seu perfil não tem permissão para registar fiéis.' };
      }
      const validMembers = membersToImport.filter(
        (m) => validateRequiredText(m.fullName, 'Nome do membro', 2, 150).valid
      );
      if (validMembers.length === 0) {
        return {
          ok: false,
          count: 0,
          error: 'Nenhum fiel válido com o campo Nome preenchido foi encontrado.',
        };
      }

      updateActiveOrg((org) => ({ ...org, members: [...validMembers, ...org.members] }));
      const syncRes = await syncUpsertMembersBatch(state.activeOrgId, validMembers);
      handleSyncOutcome(syncRes);

      if (!syncRes.ok && !syncRes.schemaMissing) {
        return {
          ok: false,
          count: 0,
          error: syncRes.error ?? 'Erro ao gravar fiéis no servidor Supabase.',
        };
      }

      pushAudit(
        'Importação em Massa de Fiéis',
        `${validMembers.length} fiel(éis)`,
        `Cadastro em massa via modelo Excel na organização ${data.profile.name}.`,
        state.activeOrgId
      );

      return { ok: true, count: validMembers.length };
    },
    [
      authSession.isAuthenticated,
      authSession.permissionRole,
      state.activeOrgId,
      data.profile.name,
      updateActiveOrg,
      handleSyncOutcome,
      pushAudit,
    ]
  );

  const updateMember = useCallback(
    (updated: Member) => {
      if (!authSession.isAuthenticated) return;
      updateActiveOrg((org) => ({
        ...org,
        members: org.members.map((m) => (m.id === updated.id ? updated : m)),
      }));
      syncUpsertMember(state.activeOrgId, updated).then(handleSyncOutcome);
    },
    [authSession.isAuthenticated, state.activeOrgId, updateActiveOrg, handleSyncOutcome]
  );

  const deleteMember = useCallback(
    (id: string) => {
      if (!authSession.isAuthenticated) return;
      updateActiveOrg((org) => ({
        ...org,
        members: org.members.filter((m) => m.id !== id),
      }));
      syncDeleteMember(id).then(handleSyncOutcome);
    },
    [authSession.isAuthenticated, updateActiveOrg, handleSyncOutcome]
  );

  // ===========================================================================
  // FINANCE CRUD (Validated & Synced)
  // ===========================================================================

  const addTransaction = useCallback(
    (trx: FinancialTransaction) => {
      if (!authSession.isAuthenticated) return;
      const amtCheck = validatePositiveAmount(trx.amount, 'Valor');
      const dateCheck = validateIsoDate(trx.date, 'Data do lançamento');
      if (!amtCheck.valid || !dateCheck.valid) {
        setSyncMessage(amtCheck.error ?? dateCheck.error ?? 'Dados financeiros inválidos.');
        return;
      }
      updateActiveOrg((org) => ({ ...org, transactions: [trx, ...org.transactions] }));
      syncUpsertTransaction(state.activeOrgId, trx).then(handleSyncOutcome);
    },
    [authSession.isAuthenticated, state.activeOrgId, updateActiveOrg, handleSyncOutcome]
  );

  const updateTransaction = useCallback(
    (updated: FinancialTransaction) => {
      if (!authSession.isAuthenticated) return;
      const amtCheck = validatePositiveAmount(updated.amount, 'Valor');
      if (!amtCheck.valid) {
        setSyncMessage(amtCheck.error ?? 'Valor inválido.');
        return;
      }
      updateActiveOrg((org) => ({
        ...org,
        transactions: org.transactions.map((t) => (t.id === updated.id ? updated : t)),
      }));
      syncUpsertTransaction(state.activeOrgId, updated).then(handleSyncOutcome);
    },
    [authSession.isAuthenticated, state.activeOrgId, updateActiveOrg, handleSyncOutcome]
  );

  const deleteTransaction = useCallback(
    (id: string) => {
      if (!authSession.isAuthenticated) return;
      updateActiveOrg((org) => ({
        ...org,
        transactions: org.transactions.filter((t) => t.id !== id),
      }));
      syncDeleteTransaction(id).then(handleSyncOutcome);
    },
    [authSession.isAuthenticated, updateActiveOrg, handleSyncOutcome]
  );

  // ===========================================================================
  // EVENTS CRUD
  // ===========================================================================

  const addEvent = useCallback(
    (evt: ChurchEvent) => {
      if (!authSession.isAuthenticated) return;
      updateActiveOrg((org) => ({ ...org, events: [evt, ...org.events] }));
      syncUpsertEvent(state.activeOrgId, evt).then(handleSyncOutcome);
    },
    [authSession.isAuthenticated, state.activeOrgId, updateActiveOrg, handleSyncOutcome]
  );

  const updateEvent = useCallback(
    (updated: ChurchEvent) => {
      if (!authSession.isAuthenticated) return;
      updateActiveOrg((org) => ({
        ...org,
        events: org.events.map((e) => (e.id === updated.id ? updated : e)),
      }));
      syncUpsertEvent(state.activeOrgId, updated).then(handleSyncOutcome);
    },
    [authSession.isAuthenticated, state.activeOrgId, updateActiveOrg, handleSyncOutcome]
  );

  const deleteEvent = useCallback(
    (id: string) => {
      if (!authSession.isAuthenticated) return;
      updateActiveOrg((org) => ({
        ...org,
        events: org.events.filter((e) => e.id !== id),
      }));
      syncDeleteEvent(id).then(handleSyncOutcome);
    },
    [authSession.isAuthenticated, updateActiveOrg, handleSyncOutcome]
  );

  // ===========================================================================
  // SCHEDULES CRUD
  // ===========================================================================

  const addSchedule = useCallback(
    (sch: WorkerSchedule) => {
      if (!authSession.isAuthenticated) return;
      updateActiveOrg((org) => ({ ...org, schedules: [sch, ...org.schedules] }));
      syncUpsertSchedule(state.activeOrgId, sch).then(handleSyncOutcome);
    },
    [authSession.isAuthenticated, state.activeOrgId, updateActiveOrg, handleSyncOutcome]
  );

  const updateSchedule = useCallback(
    (updated: WorkerSchedule) => {
      if (!authSession.isAuthenticated) return;
      updateActiveOrg((org) => ({
        ...org,
        schedules: org.schedules.map((s) => (s.id === updated.id ? updated : s)),
      }));
      syncUpsertSchedule(state.activeOrgId, updated).then(handleSyncOutcome);
    },
    [authSession.isAuthenticated, state.activeOrgId, updateActiveOrg, handleSyncOutcome]
  );

  const deleteSchedule = useCallback(
    (id: string) => {
      if (!authSession.isAuthenticated) return;
      updateActiveOrg((org) => ({
        ...org,
        schedules: org.schedules.filter((s) => s.id !== id),
      }));
      syncDeleteSchedule(id).then(handleSyncOutcome);
    },
    [authSession.isAuthenticated, updateActiveOrg, handleSyncOutcome]
  );

  // ===========================================================================
  // CONGREGATIONS CRUD
  // ===========================================================================

  const addCongregation = useCallback(
    (con: Congregation) => {
      if (!authSession.isAuthenticated) return;
      updateActiveOrg((org) => ({ ...org, congregations: [con, ...org.congregations] }));
      syncUpsertCongregation(state.activeOrgId, con).then(handleSyncOutcome);
    },
    [authSession.isAuthenticated, state.activeOrgId, updateActiveOrg, handleSyncOutcome]
  );

  const updateCongregation = useCallback(
    (updated: Congregation) => {
      if (!authSession.isAuthenticated) return;
      updateActiveOrg((org) => ({
        ...org,
        congregations: org.congregations.map((c) => (c.id === updated.id ? updated : c)),
      }));
      syncUpsertCongregation(state.activeOrgId, updated).then(handleSyncOutcome);
    },
    [authSession.isAuthenticated, state.activeOrgId, updateActiveOrg, handleSyncOutcome]
  );

  const deleteCongregation = useCallback(
    (id: string) => {
      if (!authSession.isAuthenticated) return;
      updateActiveOrg((org) => ({
        ...org,
        congregations: org.congregations.filter((c) => c.id !== id),
      }));
      syncDeleteCongregation(id).then(handleSyncOutcome);
    },
    [authSession.isAuthenticated, updateActiveOrg, handleSyncOutcome]
  );

  // ===========================================================================
  // DEPARTMENTS & EBD CRUD
  // ===========================================================================

  const addDepartment = useCallback(
    (dep: Department) => {
      if (!authSession.isAuthenticated) return;
      updateActiveOrg((org) => ({ ...org, departments: [dep, ...org.departments] }));
      syncUpsertDepartment(state.activeOrgId, dep).then(handleSyncOutcome);
    },
    [authSession.isAuthenticated, state.activeOrgId, updateActiveOrg, handleSyncOutcome]
  );

  const updateDepartment = useCallback(
    (updated: Department) => {
      if (!authSession.isAuthenticated) return;
      updateActiveOrg((org) => ({
        ...org,
        departments: org.departments.map((d) => (d.id === updated.id ? updated : d)),
      }));
      syncUpsertDepartment(state.activeOrgId, updated).then(handleSyncOutcome);
    },
    [authSession.isAuthenticated, state.activeOrgId, updateActiveOrg, handleSyncOutcome]
  );

  const deleteDepartment = useCallback(
    (id: string) => {
      if (!authSession.isAuthenticated) return;
      updateActiveOrg((org) => ({
        ...org,
        departments: org.departments.filter((d) => d.id !== id),
      }));
      syncDeleteDepartment(id).then(handleSyncOutcome);
    },
    [authSession.isAuthenticated, updateActiveOrg, handleSyncOutcome]
  );

  const addEbdClass = useCallback(
    (ebd: EbdClass) => {
      if (!authSession.isAuthenticated) return;
      updateActiveOrg((org) => ({
        ...org,
        ebdClasses: [ebd, ...(org.ebdClasses ?? [])],
      }));
      syncUpsertEbd(state.activeOrgId, ebd).then(handleSyncOutcome);
    },
    [authSession.isAuthenticated, state.activeOrgId, updateActiveOrg, handleSyncOutcome]
  );

  const updateEbdClass = useCallback(
    (updated: EbdClass) => {
      if (!authSession.isAuthenticated) return;
      updateActiveOrg((org) => ({
        ...org,
        ebdClasses: (org.ebdClasses ?? []).map((c) => (c.id === updated.id ? updated : c)),
      }));
      syncUpsertEbd(state.activeOrgId, updated).then(handleSyncOutcome);
    },
    [authSession.isAuthenticated, state.activeOrgId, updateActiveOrg, handleSyncOutcome]
  );

  const deleteEbdClass = useCallback(
    (id: string) => {
      if (!authSession.isAuthenticated) return;
      updateActiveOrg((org) => ({
        ...org,
        ebdClasses: (org.ebdClasses ?? []).filter((c) => c.id !== id),
      }));
      syncDeleteEbd(id).then(handleSyncOutcome);
    },
    [authSession.isAuthenticated, updateActiveOrg, handleSyncOutcome]
  );

  // ===========================================================================
  // PASTORAL CARE & NOTICES CRUD
  // ===========================================================================

  const addPastoralVisit = useCallback(
    (visit: PastoralVisit) => {
      if (!authSession.isAuthenticated) return;
      updateActiveOrg((org) => ({
        ...org,
        pastoralVisits: [visit, ...org.pastoralVisits],
      }));
      syncUpsertPastoral(state.activeOrgId, visit).then(handleSyncOutcome);
    },
    [authSession.isAuthenticated, state.activeOrgId, updateActiveOrg, handleSyncOutcome]
  );

  const updatePastoralVisit = useCallback(
    (updated: PastoralVisit) => {
      if (!authSession.isAuthenticated) return;
      updateActiveOrg((org) => ({
        ...org,
        pastoralVisits: org.pastoralVisits.map((v) => (v.id === updated.id ? updated : v)),
      }));
      syncUpsertPastoral(state.activeOrgId, updated).then(handleSyncOutcome);
    },
    [authSession.isAuthenticated, state.activeOrgId, updateActiveOrg, handleSyncOutcome]
  );

  const deletePastoralVisit = useCallback(
    (id: string) => {
      if (!authSession.isAuthenticated) return;
      updateActiveOrg((org) => ({
        ...org,
        pastoralVisits: org.pastoralVisits.filter((v) => v.id !== id),
      }));
      syncDeletePastoral(id).then(handleSyncOutcome);
    },
    [authSession.isAuthenticated, updateActiveOrg, handleSyncOutcome]
  );

  const addNotice = useCallback(
    (notice: ChurchNotice) => {
      if (!authSession.isAuthenticated) return;
      updateActiveOrg((org) => ({ ...org, notices: [notice, ...org.notices] }));
      syncUpsertNotice(state.activeOrgId, notice).then(handleSyncOutcome);
    },
    [authSession.isAuthenticated, state.activeOrgId, updateActiveOrg, handleSyncOutcome]
  );

  const updateNotice = useCallback(
    (updated: ChurchNotice) => {
      if (!authSession.isAuthenticated) return;
      updateActiveOrg((org) => ({
        ...org,
        notices: org.notices.map((n) => (n.id === updated.id ? updated : n)),
      }));
      syncUpsertNotice(state.activeOrgId, updated).then(handleSyncOutcome);
    },
    [authSession.isAuthenticated, state.activeOrgId, updateActiveOrg, handleSyncOutcome]
  );

  const deleteNotice = useCallback(
    (id: string) => {
      if (!authSession.isAuthenticated) return;
      updateActiveOrg((org) => ({
        ...org,
        notices: org.notices.filter((n) => n.id !== id),
      }));
      syncDeleteNotice(id).then(handleSyncOutcome);
    },
    [authSession.isAuthenticated, updateActiveOrg, handleSyncOutcome]
  );

  // ===========================================================================
  // ORGANIZATION USERS CRUD (Provisioned with Supabase Auth)
  // ===========================================================================

  const addUserToOrganization = useCallback(
    async (
      orgId: string,
      user: SystemUser
    ): Promise<SupabaseSyncResult<OrgUserProvisionResult>> => {
      if (!authSession.isAuthenticated || authSession.permissionLevel !== 2) {
        return { ok: false, error: 'Apenas o Administrador Geral da Organização pode gerir utilizadores.' };
      }
      const sanitized: SystemUser = {
        ...user,
        organizationId: orgId,
        password: undefined,
      };
      setState((prev) => ({
        ...prev,
        organizations: prev.organizations.map((o) =>
          o.id === orgId ? { ...o, users: [sanitized, ...o.users] } : o
        ),
      }));
      pushAudit(
        'Cadastro de Utilizador',
        sanitized.fullName,
        `Unidade: ${sanitized.congregation} · Perfil: ${sanitized.role}`,
        orgId
      );
      const res = await syncUpsertOrgUser(orgId, user);
      handleSyncOutcome(res);
      const createdAuthId = res.data?.authUserId;
      if (createdAuthId) {
        setState((prev) => ({
          ...prev,
          organizations: prev.organizations.map((o) =>
            o.id === orgId
              ? {
                  ...o,
                  users: o.users.map((u) =>
                    u.id === sanitized.id ? { ...u, authUserId: createdAuthId } : u
                  ),
                }
              : o
          ),
        }));
      }
      if (res.data?.authMessage && res.data.authStatus !== 'created') {
        setSyncMessage(res.data.authMessage);
      }
      return res;
    },
    [authSession, handleSyncOutcome, pushAudit]
  );

  const updateUserInOrganization = useCallback(
    async (
      targetOrgId: string,
      updated: SystemUser,
      previousOrgId?: string
    ): Promise<SupabaseSyncResult<OrgUserProvisionResult>> => {
      if (!authSession.isAuthenticated || authSession.permissionLevel !== 2) {
        return { ok: false, error: 'Apenas o Administrador Geral da Organização pode gerir utilizadores.' };
      }
      const sanitized: SystemUser = {
        ...updated,
        organizationId: targetOrgId,
        password: undefined,
      };
      setState((prev) => ({
        ...prev,
        organizations: prev.organizations.map((org) => {
          if (previousOrgId && previousOrgId !== targetOrgId && org.id === previousOrgId) {
            return { ...org, users: org.users.filter((u) => u.id !== sanitized.id) };
          }
          if (org.id === targetOrgId) {
            const exists = org.users.some((u) => u.id === sanitized.id);
            return {
              ...org,
              users: exists
                ? org.users.map((u) => (u.id === sanitized.id ? sanitized : u))
                : [sanitized, ...org.users],
            };
          }
          return org;
        }),
      }));
      const res = await syncUpsertOrgUser(targetOrgId, updated);
      handleSyncOutcome(res);
      const linkedAuthId = res.data?.authUserId;
      if (linkedAuthId) {
        setState((prev) => ({
          ...prev,
          organizations: prev.organizations.map((o) =>
            o.id === targetOrgId
              ? {
                  ...o,
                  users: o.users.map((u) =>
                    u.id === sanitized.id ? { ...u, authUserId: linkedAuthId } : u
                  ),
                }
              : o
          ),
        }));
      }
      if (res.data?.authMessage && res.data.authStatus !== 'created') {
        setSyncMessage(res.data.authMessage);
      }
      return res;
    },
    [authSession, handleSyncOutcome]
  );

  const deleteUserFromOrganization = useCallback(
    (orgId: string, userId: string) => {
      if (!authSession.isAuthenticated || authSession.permissionLevel !== 2) return;
      const targetOrg = state.organizations.find((o) => o.id === orgId);
      const removed = targetOrg?.users.find((u) => u.id === userId);
      setState((prev) => ({
        ...prev,
        organizations: prev.organizations.map((o) =>
          o.id === orgId ? { ...o, users: o.users.filter((u) => u.id !== userId) } : o
        ),
      }));
      syncDeleteOrgUser(userId).then(handleSyncOutcome);
      if (removed) {
        pushAudit(
          'Remoção de Utilizador',
          removed.fullName,
          `Acesso revogado (${getUserPrimaryCredential(removed)}).`,
          orgId
        );
      }
    },
    [authSession, state.organizations, handleSyncOutcome, pushAudit]
  );

  const importFullBackup = useCallback(
    (imported: ChurchStoreData | MultiOrganizationState) => {
      if (!authSession.isAuthenticated) return;
      if ('organizations' in imported && Array.isArray(imported.organizations)) {
        const normalized = imported.organizations.map((o, i) =>
          normalizeOrg(o, o.id ?? `ORG-${i + 1}`)
        );
        if (normalized.length > 0) {
          setState((prev) => ({
            ...prev,
            organizations: normalized,
          }));
        }
      } else {
        const single = normalizeOrg(imported as Partial<ChurchStoreData>, data.id);
        updateActiveOrg(() => single);
        syncUpsertOrganization(single, authUser?.id).then(handleSyncOutcome);
      }
    },
    [authSession.isAuthenticated, data.id, authUser, updateActiveOrg, handleSyncOutcome]
  );

  const resetToSeed = useCallback(() => {
    if (!authSession.isAuthenticated) return;
    setState((prev) => ({
      ...prev,
      activeOrgId: SEED_ORGANIZATIONS[0].id,
      organizations: SEED_ORGANIZATIONS.map((o) => normalizeOrg(o, o.id)),
      supportTickets: INITIAL_SUPPORT_TICKETS,
      auditLogs: INITIAL_AUDIT_LOGS,
    }));
  }, [authSession.isAuthenticated]);

  return {
    data,
    fullPlatformState: state,
    organizations: state.organizations,
    activeOrgId: state.activeOrgId,
    sessionMode: state.sessionMode,
    authSession,
    authLoading,
    passwordRecoveryMode,
    syncStatus,
    syncMessage,
    clearSyncMessage: () => setSyncMessage(null),
    refreshFromSupabase,
    auditLogs: state.auditLogs,
    supportTickets: state.supportTickets ?? INITIAL_SUPPORT_TICKETS,
    loginWithCredentials,
    resendConfirmationEmail,
    registerWithSupabase,
    requestPasswordReset,
    completePasswordRecovery,
    loginWithGoogle,
    logout,
    switchOrganization,
    createOrganization,
    updateOrganizationProfile,
    setOrganizationStatus,
    updateOrganizationSubscription,
    addSupportTicket,
    updateSupportTicketStatus,
    deleteOrganization,
    clearAuditLogs,
    updateProfile,
    uploadOrgLogo,
    removeOrgLogo,
    updateStructure,
    addMember,
    addMembersBulk,
    updateMember,
    deleteMember,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    addEvent,
    updateEvent,
    deleteEvent,
    addSchedule,
    updateSchedule,
    deleteSchedule,
    addCongregation,
    updateCongregation,
    deleteCongregation,
    addDepartment,
    updateDepartment,
    deleteDepartment,
    addEbdClass,
    updateEbdClass,
    deleteEbdClass,
    addPastoralVisit,
    updatePastoralVisit,
    deletePastoralVisit,
    addNotice,
    updateNotice,
    deleteNotice,
    addUserToOrganization,
    updateUserInOrganization,
    deleteUserFromOrganization,
    importFullBackup,
    resetToSeed,
  };
}
