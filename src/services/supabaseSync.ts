import { RealtimeChannel, User } from '@supabase/supabase-js';
import {
  AuditLogEntry,
  AuthenticatedSession,
  ChurchEvent,
  ChurchNotice,
  ChurchProfile,
  ChurchStoreData,
  Congregation,
  Department,
  EbdClass,
  FinancialTransaction,
  Member,
  OrganizationStructureConfig,
  PastoralVisit,
  STRUCTURE_PRESETS,
  SessionMode,
  SupportTicket,
  SystemUser,
  SystemUserRole,
  WorkerSchedule,
} from '../types/church';
import {
  createEphemeralAuthClient,
  formatSupabaseError,
  isSchemaMissingError,
  supabase,
} from '../lib/supabase';
import { getUserPrimaryCredential } from '../utils/credentials';
import { getPermissionDefinition, normalizeSystemRole } from '../utils/permissions';
import { isSafeImageSrc } from '../utils/documentHeader';

export interface SupabaseSyncResult<T = void> {
  ok: boolean;
  data?: T;
  error?: string;
  schemaMissing?: boolean;
}

export interface HydratedSupabaseState {
  session: AuthenticatedSession;
  sessionMode: SessionMode;
  activeOrgId: string;
  organizations: ChurchStoreData[];
  auditLogs: AuditLogEntry[];
  supportTickets: SupportTicket[];
  schemaMissing: boolean;
  migratedCount: number;
}

interface DbOrganizationRow {
  id: string;
  owner_id?: string | null;
  name: string;
  organization_type: string;
  congregation: string;
  province: string;
  municipality: string;
  address: string;
  pastor_name: string;
  phone: string;
  tax_id?: string | null;
  account_status?: string | null;
  subscription_plan?: string | null;
  subscription_status?: string | null;
  support_access_granted?: boolean | null;
  document_header?: ChurchProfile['documentHeader'] | null;
  structure?: OrganizationStructureConfig | null;
  created_at?: string | null;
}

interface DbUserProfileRow {
  id: string;
  organization_id?: string | null;
  full_name: string;
  email: string;
  username?: string | null;
  phone?: string | null;
  role: string;
  church_role?: string | null;
  congregation?: string | null;
  province_scope?: string | null;
  municipality_scope?: string | null;
  department_scope?: string | null;
  member_id?: string | null;
  status: string;
  last_access?: string | null;
}

function mapDbOrgToProfile(row: DbOrganizationRow): ChurchProfile {
  const orgType = (row.organization_type || 'Igreja Evangélica') as ChurchProfile['organizationType'];
  return {
    name: row.name,
    organizationType: orgType,
    congregation: row.congregation || 'Sede Principal',
    province: row.province || 'Luanda',
    municipality: row.municipality || 'Luanda',
    address: row.address || '',
    pastorName: row.pastor_name || '',
    phone: row.phone || '',
    taxId: row.tax_id ?? undefined,
    accountStatus: (row.account_status as ChurchProfile['accountStatus']) ?? 'Ativa',
    subscriptionPlan: (row.subscription_plan as ChurchProfile['subscriptionPlan']) ?? 'Essencial',
    subscriptionStatus: (row.subscription_status as ChurchProfile['subscriptionStatus']) ?? 'Ativa',
    supportAccessGranted: Boolean(row.support_access_granted ?? false),
    createdAt: row.created_at ? row.created_at.slice(0, 10) : '2026-01-15',
    documentHeader: row.document_header
      ? {
          logoUrl: isSafeImageSrc(row.document_header.logoUrl)
            ? row.document_header.logoUrl
            : undefined,
          headerLines: Array.isArray(row.document_header.headerLines)
            ? row.document_header.headerLines
            : [],
          footerNote: row.document_header.footerNote ?? '',
          alignment: row.document_header.alignment === 'left' ? 'left' : 'center',
        }
      : undefined,
  };
}

function mapOrgToDbRow(org: ChurchStoreData, ownerId?: string | null): DbOrganizationRow {
  return {
    id: org.id,
    ...(ownerId ? { owner_id: ownerId } : {}),
    name: org.profile.name,
    organization_type: org.profile.organizationType,
    congregation: org.profile.congregation,
    province: org.profile.province,
    municipality: org.profile.municipality,
    address: org.profile.address,
    pastor_name: org.profile.pastorName,
    phone: org.profile.phone,
    tax_id: org.profile.taxId ?? null,
    account_status: org.profile.accountStatus ?? 'Ativa',
    subscription_plan: org.profile.subscriptionPlan ?? 'Essencial',
    subscription_status: org.profile.subscriptionStatus ?? 'Ativa',
    support_access_granted: Boolean(org.profile.supportAccessGranted ?? false),
    document_header: org.profile.documentHeader ?? null,
    structure: org.structure,
  };
}

function mapMemberToDb(orgId: string, m: Member) {
  return {
    id: m.id,
    organization_id: orgId,
    member_code: m.memberCode,
    full_name: m.fullName,
    gender: m.gender,
    birth_date: m.birthDate,
    phone: m.phone,
    province: m.province,
    municipality: m.municipality,
    neighborhood: m.neighborhood,
    marital_status: m.maritalStatus,
    role: m.role,
    member_category: m.memberCategory ?? null,
    congregation_name: m.congregationName ?? null,
    baptism_status: m.baptismStatus,
    baptism_date: m.baptismDate ?? null,
    baptism_place: m.baptismPlace ?? null,
    member_since: m.memberSince,
    status: m.status,
    notes: m.notes ?? null,
  };
}

function mapDbToMember(r: Record<string, unknown>): Member {
  return {
    id: String(r.id),
    memberCode: String(r.member_code ?? ''),
    fullName: String(r.full_name ?? ''),
    gender: (r.gender as Member['gender']) ?? 'Masculino',
    birthDate: String(r.birth_date ?? ''),
    phone: String(r.phone ?? ''),
    province: String(r.province ?? 'Luanda'),
    municipality: String(r.municipality ?? ''),
    neighborhood: String(r.neighborhood ?? ''),
    maritalStatus: (r.marital_status as Member['maritalStatus']) ?? 'Solteiro(a)',
    role: String(r.role ?? 'Membro'),
    memberCategory: r.member_category ? String(r.member_category) : undefined,
    congregationName: r.congregation_name ? String(r.congregation_name) : undefined,
    baptismStatus: (r.baptism_status as Member['baptismStatus']) ?? 'Não Batizado',
    baptismDate: r.baptism_date ? String(r.baptism_date) : undefined,
    baptismPlace: r.baptism_place ? String(r.baptism_place) : undefined,
    memberSince: String(r.member_since ?? ''),
    status: (r.status as Member['status']) ?? 'Ativo',
    notes: r.notes ? String(r.notes) : undefined,
  };
}

function mapTransactionToDb(orgId: string, t: FinancialTransaction) {
  return {
    id: t.id,
    organization_id: orgId,
    receipt_code: t.receiptCode,
    date: t.date,
    type: t.type,
    category: t.category,
    amount: Number(t.amount),
    payment_method: t.paymentMethod,
    member_id: t.memberId ?? null,
    member_name: t.memberName ?? null,
    service_ref: t.serviceRef ?? null,
    description: t.description,
  };
}

function mapDbToTransaction(r: Record<string, unknown>): FinancialTransaction {
  return {
    id: String(r.id),
    receiptCode: String(r.receipt_code ?? ''),
    date: String(r.date ?? ''),
    type: (r.type as FinancialTransaction['type']) ?? 'Entrada',
    category: String(r.category ?? 'Oferta Geral') as FinancialTransaction['category'],
    amount: Number(r.amount ?? 0),
    paymentMethod: String(r.payment_method ?? 'Numerário (Cash)') as FinancialTransaction['paymentMethod'],
    memberId: r.member_id ? String(r.member_id) : undefined,
    memberName: r.member_name ? String(r.member_name) : undefined,
    serviceRef: r.service_ref ? String(r.service_ref) : undefined,
    description: String(r.description ?? ''),
  };
}

function mapEventToDb(orgId: string, e: ChurchEvent) {
  return {
    id: e.id,
    organization_id: orgId,
    title: e.title,
    type: e.type,
    date: e.date,
    time: e.time,
    location: e.location,
    preacher: e.preacher,
    theme: e.theme ?? null,
    status: e.status,
    attendance_adults: Number(e.attendanceAdults ?? 0),
    attendance_children: Number(e.attendanceChildren ?? 0),
    visitors: Number(e.visitors ?? 0),
    decisions: Number(e.decisions ?? 0),
    offering_amount: Number(e.offeringAmount ?? 0),
    notes: e.notes ?? null,
  };
}

function mapDbToEvent(r: Record<string, unknown>): ChurchEvent {
  return {
    id: String(r.id),
    title: String(r.title ?? ''),
    type: String(r.type ?? 'Culto Dominical') as ChurchEvent['type'],
    date: String(r.date ?? ''),
    time: String(r.time ?? ''),
    location: String(r.location ?? ''),
    preacher: String(r.preacher ?? ''),
    theme: r.theme ? String(r.theme) : undefined,
    status: (r.status as ChurchEvent['status']) ?? 'Agendado',
    attendanceAdults: Number(r.attendance_adults ?? 0),
    attendanceChildren: Number(r.attendance_children ?? 0),
    visitors: Number(r.visitors ?? 0),
    decisions: Number(r.decisions ?? 0),
    offeringAmount: Number(r.offering_amount ?? 0),
    notes: r.notes ? String(r.notes) : undefined,
  };
}

function mapScheduleToDb(orgId: string, s: WorkerSchedule) {
  return {
    id: s.id,
    organization_id: orgId,
    date: s.date,
    time: s.time,
    service_name: s.serviceName,
    department: s.department,
    worker_id: s.workerId ?? null,
    worker_name: s.workerName,
    backup_worker_name: s.backupWorkerName ?? null,
    status: s.status,
    notes: s.notes ?? null,
  };
}

function mapDbToSchedule(r: Record<string, unknown>): WorkerSchedule {
  return {
    id: String(r.id),
    date: String(r.date ?? ''),
    time: String(r.time ?? ''),
    serviceName: String(r.service_name ?? ''),
    department: String(r.department ?? ''),
    workerId: r.worker_id ? String(r.worker_id) : undefined,
    workerName: String(r.worker_name ?? ''),
    backupWorkerName: r.backup_worker_name ? String(r.backup_worker_name) : undefined,
    status: (r.status as WorkerSchedule['status']) ?? 'Pendente',
    notes: r.notes ? String(r.notes) : undefined,
  };
}

function mapCongregationToDb(orgId: string, c: Congregation) {
  return {
    id: c.id,
    organization_id: orgId,
    name: c.name,
    type: c.type,
    province: c.province,
    municipality: c.municipality,
    address: c.address,
    leader_name: c.leaderName,
    phone: c.phone,
    members_estimate: Number(c.membersEstimate ?? 0),
    status: c.status,
  };
}

function mapDbToCongregation(r: Record<string, unknown>): Congregation {
  return {
    id: String(r.id),
    name: String(r.name ?? ''),
    type: String(r.type ?? 'Filial'),
    province: String(r.province ?? 'Luanda'),
    municipality: String(r.municipality ?? ''),
    address: String(r.address ?? ''),
    leaderName: String(r.leader_name ?? ''),
    phone: String(r.phone ?? ''),
    membersEstimate: Number(r.members_estimate ?? 0),
    status: (r.status as Congregation['status']) ?? 'Ativa',
  };
}

function mapDepartmentToDb(orgId: string, d: Department) {
  return {
    id: d.id,
    organization_id: orgId,
    name: d.name,
    leader_name: d.leaderName,
    meeting_schedule: d.meetingSchedule,
    members_count: Number(d.membersCount ?? 0),
    description: d.description,
    status: d.status,
  };
}

function mapDbToDepartment(r: Record<string, unknown>): Department {
  return {
    id: String(r.id),
    name: String(r.name ?? ''),
    leaderName: String(r.leader_name ?? ''),
    meetingSchedule: String(r.meeting_schedule ?? ''),
    membersCount: Number(r.members_count ?? 0),
    description: String(r.description ?? ''),
    status: (r.status as Department['status']) ?? 'Ativo',
  };
}

function mapEbdToDb(orgId: string, e: EbdClass) {
  return {
    id: e.id,
    organization_id: orgId,
    name: e.name,
    age_group: e.ageGroup,
    teacher_name: e.teacherName,
    schedule: e.schedule,
    room: e.room,
    enrolled_count: Number(e.enrolledCount ?? 0),
    last_lesson_title: e.lastLessonTitle,
    last_lesson_date: e.lastLessonDate,
    last_attendance_count: Number(e.lastAttendanceCount ?? 0),
    status: e.status,
  };
}

function mapDbToEbd(r: Record<string, unknown>): EbdClass {
  return {
    id: String(r.id),
    name: String(r.name ?? ''),
    ageGroup: String(r.age_group ?? ''),
    teacherName: String(r.teacher_name ?? ''),
    schedule: String(r.schedule ?? ''),
    room: String(r.room ?? ''),
    enrolledCount: Number(r.enrolled_count ?? 0),
    lastLessonTitle: String(r.last_lesson_title ?? ''),
    lastLessonDate: String(r.last_lesson_date ?? ''),
    lastAttendanceCount: Number(r.last_attendance_count ?? 0),
    status: (r.status as EbdClass['status']) ?? 'Ativa',
  };
}

function mapPastoralToDb(orgId: string, v: PastoralVisit) {
  return {
    id: v.id,
    organization_id: orgId,
    date: v.date,
    member_id: v.memberId ?? null,
    member_name: v.memberName,
    care_type: v.careType,
    assigned_to: v.assignedTo,
    location: v.location,
    status: v.status,
    summary: v.summary,
  };
}

function mapDbToPastoral(r: Record<string, unknown>): PastoralVisit {
  return {
    id: String(r.id),
    date: String(r.date ?? ''),
    memberId: r.member_id ? String(r.member_id) : undefined,
    memberName: String(r.member_name ?? ''),
    careType: String(r.care_type ?? 'Visita Domiciliar') as PastoralVisit['careType'],
    assignedTo: String(r.assigned_to ?? ''),
    location: String(r.location ?? ''),
    status: (r.status as PastoralVisit['status']) ?? 'Pendente',
    summary: String(r.summary ?? ''),
  };
}

function mapNoticeToDb(orgId: string, n: ChurchNotice) {
  return {
    id: n.id,
    organization_id: orgId,
    date: n.date,
    title: n.title,
    audience: n.audience,
    channel: n.channel,
    author: n.author,
    content: n.content,
    pinned: Boolean(n.pinned ?? false),
  };
}

function mapDbToNotice(r: Record<string, unknown>): ChurchNotice {
  return {
    id: String(r.id),
    date: String(r.date ?? ''),
    title: String(r.title ?? ''),
    audience: String(r.audience ?? 'Toda a Igreja') as ChurchNotice['audience'],
    channel: String(r.channel ?? 'Púlpito & Mural') as ChurchNotice['channel'],
    author: String(r.author ?? ''),
    content: String(r.content ?? ''),
    pinned: Boolean(r.pinned ?? false),
  };
}

function mapOrgUserToDb(orgId: string, u: SystemUser) {
  // Never store plaintext password inside organization_users table
  return {
    id: u.id,
    organization_id: orgId,
    full_name: u.fullName,
    email: u.email ?? null,
    username: u.username ?? null,
    phone: u.phone ?? null,
    role: u.role,
    church_role: u.churchRole ?? null,
    congregation: u.congregation,
    province_scope: u.provinceScope ?? null,
    municipality_scope: u.municipalityScope ?? null,
    department_scope: u.departmentScope ?? null,
    member_id: u.memberId ?? null,
    status: u.status,
    last_access: u.lastAccess,
  };
}

function mapDbToOrgUser(r: Record<string, unknown>): SystemUser {
  return {
    id: String(r.id),
    organizationId: r.organization_id ? String(r.organization_id) : undefined,
    fullName: String(r.full_name ?? ''),
    email: r.email ? String(r.email) : undefined,
    username: r.username ? String(r.username) : undefined,
    phone: r.phone ? String(r.phone) : undefined,
    role: normalizeSystemRole(String(r.role ?? 'Membro')),
    churchRole: r.church_role ? String(r.church_role) : undefined,
    congregation: String(r.congregation ?? 'Sede Principal'),
    provinceScope: r.province_scope ? String(r.province_scope) : undefined,
    municipalityScope: r.municipality_scope ? String(r.municipality_scope) : undefined,
    departmentScope: r.department_scope ? String(r.department_scope) : undefined,
    memberId: r.member_id ? String(r.member_id) : undefined,
    status: (r.status as SystemUser['status']) ?? 'Ativo',
    lastAccess: String(r.last_access ?? ''),
  };
}

function mapDbToAudit(r: Record<string, unknown>): AuditLogEntry {
  return {
    id: String(r.id),
    timestamp: String(r.timestamp ?? ''),
    actor: String(r.actor ?? ''),
    action: String(r.action ?? ''),
    target: String(r.target ?? ''),
    details: String(r.details ?? ''),
  };
}

function mapDbToTicket(r: Record<string, unknown>): SupportTicket {
  return {
    id: String(r.id),
    createdAt: String(r.created_at ?? ''),
    organizationId: String(r.organization_id ?? ''),
    organizationName: String(r.organization_name ?? ''),
    requesterName: String(r.requester_name ?? ''),
    subject: String(r.subject ?? ''),
    priority: (r.priority as SupportTicket['priority']) ?? 'Normal',
    status: (r.status as SupportTicket['status']) ?? 'Aberto',
    notes: String(r.notes ?? ''),
  };
}

async function execMutation(
  promise: PromiseLike<{ error: unknown }>
): Promise<SupabaseSyncResult> {
  if (!supabase) return { ok: false, error: 'Cliente Supabase não configurado.' };
  try {
    const { error } = await promise;
    if (error) {
      return {
        ok: false,
        error: formatSupabaseError(error),
        schemaMissing: isSchemaMissingError(error),
      };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: formatSupabaseError(err),
      schemaMissing: isSchemaMissingError(err),
    };
  }
}

export async function hydrateFromSupabase(
  authUser: User,
  localOrgs: ChurchStoreData[]
): Promise<SupabaseSyncResult<HydratedSupabaseState>> {
  if (!supabase) {
    return { ok: false, error: 'Cliente Supabase não configurado.' };
  }

  try {
    // 1. Fetch user_profiles row for auth.uid()
    const { data: profileRow, error: profileErr } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', authUser.id)
      .maybeSingle();

    if (profileErr) {
      return {
        ok: false,
        error: formatSupabaseError(profileErr),
        schemaMissing: isSchemaMissingError(profileErr),
      };
    }

    let userProfile = profileRow as DbUserProfileRow | null;
    const meta = (authUser.user_metadata ?? {}) as Record<string, string | undefined>;
    const today = new Date().toISOString().slice(0, 10);

    // 2. If user_profiles row does not exist yet, create it safely (never escalate to Super Admin)
    if (!userProfile) {
      const requestedRole = normalizeSystemRole(meta.role ?? 'Administrador Geral da Organização');
      const safeRole: SystemUserRole =
        requestedRole === 'Super Administrador da Plataforma' ? 'Membro' : requestedRole;

      const defaultLocalOrg = localOrgs[0];
      const newOrgId = defaultLocalOrg?.id || `ORG-${authUser.id.slice(0, 8).toUpperCase()}`;

      // Ensure organization exists first if user is Administrador Geral
      if (safeRole === 'Administrador Geral da Organização') {
        const seedOrg: ChurchStoreData = defaultLocalOrg
          ? {
              ...defaultLocalOrg,
              id: newOrgId,
              profile: {
                ...defaultLocalOrg.profile,
                name: meta.organization_name?.trim() || defaultLocalOrg.profile.name,
                pastorName: meta.full_name?.trim() || defaultLocalOrg.profile.pastorName,
              },
            }
          : {
              id: newOrgId,
              profile: {
                name: meta.organization_name?.trim() || 'Minha Igreja',
                organizationType: 'Igreja Evangélica',
                congregation: meta.congregation?.trim() || 'Sede Principal',
                province: 'Luanda',
                municipality: 'Luanda',
                address: '',
                pastorName: meta.full_name?.trim() || authUser.email || 'Administrador',
                phone: meta.phone?.trim() || '',
                accountStatus: 'Ativa',
                subscriptionPlan: 'Essencial',
                subscriptionStatus: 'Ativa',
                supportAccessGranted: false,
                createdAt: today,
              },
              structure: STRUCTURE_PRESETS['Igreja Evangélica'],
              members: [],
              transactions: [],
              events: [],
              schedules: [],
              congregations: [],
              departments: [],
              ebdClasses: [],
              pastoralVisits: [],
              notices: [],
              users: [],
            };

        await supabase
          .from('organizations')
          .upsert(mapOrgToDbRow(seedOrg, authUser.id), { onConflict: 'id' });
      }

      const newProfilePayload = {
        id: authUser.id,
        organization_id: safeRole === 'Administrador Geral da Organização' ? newOrgId : null,
        full_name:
          meta.full_name?.trim() ||
          authUser.email?.split('@')[0] ||
          'Utilizador',
        email: authUser.email ?? '',
        phone: meta.phone?.trim() || null,
        role: safeRole,
        congregation: meta.congregation?.trim() || 'Sede Principal',
        status: 'Ativo',
        last_access: today,
      };

      const { data: insertedProfile, error: insErr } = await supabase
        .from('user_profiles')
        .upsert(newProfilePayload, { onConflict: 'id' })
        .select('*')
        .single();

      if (insErr) {
        return {
          ok: false,
          error: formatSupabaseError(insErr),
          schemaMissing: isSchemaMissingError(insErr),
        };
      }
      userProfile = insertedProfile as DbUserProfileRow;
    }

    if (userProfile.status === 'Suspenso') {
      return {
        ok: false,
        error: 'A sua conta encontra-se suspensa pelo administrador da organização.',
      };
    }

    const permDef = getPermissionDefinition(userProfile.role);
    const session: AuthenticatedSession = {
      isAuthenticated: true,
      userId: userProfile.id,
      userName: userProfile.full_name,
      userEmail: userProfile.email || authUser.email || '',
      roleLabel: userProfile.church_role
        ? `Nível ${permDef.level} · ${permDef.role} (${userProfile.church_role})`
        : `Nível ${permDef.level} · ${permDef.role}`,
      permissionRole: permDef.role,
      permissionLevel: permDef.level,
      congregation: userProfile.congregation ?? undefined,
      provinceScope: userProfile.province_scope ?? undefined,
      municipalityScope: userProfile.municipality_scope ?? undefined,
      departmentScope: userProfile.department_scope ?? undefined,
      memberId: userProfile.member_id ?? undefined,
    };

    const sessionMode: SessionMode = permDef.level === 1 ? 'super_admin' : 'org_admin';

    // 3. Super Admin (Nível 1) loads ONLY organizations, audit_logs, support_tickets
    if (permDef.level === 1) {
      const [orgsRes, logsRes, ticketsRes] = await Promise.all([
        supabase.from('organizations').select('*').order('created_at', { ascending: false }),
        supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(100),
        supabase.from('support_tickets').select('*').order('created_at', { ascending: false }),
      ]);

      const remoteOrgs: ChurchStoreData[] = (orgsRes.data ?? []).map((row) => {
        const dbRow = row as DbOrganizationRow;
        const profile = mapDbOrgToProfile(dbRow);
        const preset = STRUCTURE_PRESETS[profile.organizationType] ?? STRUCTURE_PRESETS['Igreja Evangélica'];
        return {
          id: dbRow.id,
          profile,
          structure: dbRow.structure ?? preset,
          members: [],
          transactions: [],
          events: [],
          schedules: [],
          congregations: [],
          departments: [],
          ebdClasses: [],
          pastoralVisits: [],
          notices: [],
          users: [],
        };
      });

      const finalOrgs = remoteOrgs.length > 0 ? remoteOrgs : localOrgs;

      return {
        ok: true,
        data: {
          session,
          sessionMode: 'super_admin',
          activeOrgId: finalOrgs[0]?.id ?? 'ORG-001',
          organizations: finalOrgs,
          auditLogs: (logsRes.data ?? []).map((r) => mapDbToAudit(r as Record<string, unknown>)),
          supportTickets: (ticketsRes.data ?? []).map((r) =>
            mapDbToTicket(r as Record<string, unknown>)
          ),
          schemaMissing: false,
          migratedCount: 0,
        },
      };
    }

    // 4. Organization User (Níveis 2..11): strictly scoped to userProfile.organization_id
    let orgId = userProfile.organization_id;

    // If user is Org Admin without an assigned org yet, bootstrap with local org or a fresh org
    if (!orgId) {
      const fallbackOrg = localOrgs[0];
      orgId = fallbackOrg?.id ?? `ORG-${authUser.id.slice(0, 8).toUpperCase()}`;
      if (fallbackOrg) {
        await supabase
          .from('organizations')
          .upsert(mapOrgToDbRow(fallbackOrg, authUser.id), { onConflict: 'id' });
      }
      await supabase
        .from('user_profiles')
        .update({ organization_id: orgId, last_access: today })
        .eq('id', authUser.id);
    } else {
      await supabase
        .from('user_profiles')
        .update({ last_access: today })
        .eq('id', authUser.id);
    }

    const { data: orgRow, error: orgErr } = await supabase
      .from('organizations')
      .select('*')
      .eq('id', orgId)
      .maybeSingle();

    if (orgErr) {
      return {
        ok: false,
        error: formatSupabaseError(orgErr),
        schemaMissing: isSchemaMissingError(orgErr),
      };
    }

    let orgDataRow = orgRow as DbOrganizationRow | null;
    const localMatchingOrg = localOrgs.find((o) => o.id === orgId) ?? localOrgs[0];

    if (!orgDataRow && localMatchingOrg) {
      await supabase
        .from('organizations')
        .upsert(mapOrgToDbRow({ ...localMatchingOrg, id: orgId }, authUser.id), {
          onConflict: 'id',
        });
      const retry = await supabase.from('organizations').select('*').eq('id', orgId).maybeSingle();
      orgDataRow = retry.data as DbOrganizationRow | null;
    }

    if (!orgDataRow) {
      return {
        ok: false,
        error: 'A sua organização ainda não foi associada ao seu perfil.',
      };
    }

    const profile = mapDbOrgToProfile(orgDataRow);
    if (profile.accountStatus === 'Suspensa') {
      return {
        ok: false,
        error: `A organização "${profile.name}" está suspensa pelo Super Administrador.`,
      };
    }

    const caps = permDef.capabilities;
    const canSeeFinance = caps.manageFinance || permDef.level === 3;
    const canSeeMembers = caps.readMembers || permDef.level === 11;
    const canSeeCongregations = [2, 3, 4, 5].includes(permDef.level);
    const canSeeDepartments = [2, 3, 6, 9, 10].includes(permDef.level);
    const canSeeSchedules = [2, 6, 7, 9].includes(permDef.level);
    const canSeePastoral = [2, 6].includes(permDef.level);

    // Fetch ONLY authorized tables for this profile (respects RLS)
    const [
      membersRes,
      financeRes,
      eventsRes,
      schedulesRes,
      congRes,
      deptRes,
      ebdRes,
      pastoralRes,
      noticesRes,
      usersRes,
      logsRes,
      ticketsRes,
    ] = await Promise.all([
      canSeeMembers
        ? supabase.from('members').select('*').eq('organization_id', orgId)
        : Promise.resolve({ data: [] }),
      canSeeFinance
        ? supabase.from('financial_transactions').select('*').eq('organization_id', orgId)
        : Promise.resolve({ data: [] }),
      supabase.from('church_events').select('*').eq('organization_id', orgId),
      canSeeSchedules
        ? supabase.from('worker_schedules').select('*').eq('organization_id', orgId)
        : Promise.resolve({ data: [] }),
      canSeeCongregations
        ? supabase.from('congregations').select('*').eq('organization_id', orgId)
        : Promise.resolve({ data: [] }),
      canSeeDepartments
        ? supabase.from('departments').select('*').eq('organization_id', orgId)
        : Promise.resolve({ data: [] }),
      canSeeDepartments
        ? supabase.from('ebd_classes').select('*').eq('organization_id', orgId)
        : Promise.resolve({ data: [] }),
      canSeePastoral
        ? supabase.from('pastoral_visits').select('*').eq('organization_id', orgId)
        : Promise.resolve({ data: [] }),
      supabase.from('church_notices').select('*').eq('organization_id', orgId),
      caps.manageUsers
        ? supabase.from('organization_users').select('*').eq('organization_id', orgId)
        : Promise.resolve({ data: [] }),
      supabase
        .from('audit_logs')
        .select('*')
        .eq('organization_id', orgId)
        .order('created_at', { ascending: false })
        .limit(100),
      supabase.from('support_tickets').select('*').eq('organization_id', orgId),
    ]);

    let members = (membersRes.data ?? []).map((r) => mapDbToMember(r as Record<string, unknown>));
    let transactions = (financeRes.data ?? []).map((r) =>
      mapDbToTransaction(r as Record<string, unknown>)
    );
    let events = (eventsRes.data ?? []).map((r) => mapDbToEvent(r as Record<string, unknown>));
    let schedules = (schedulesRes.data ?? []).map((r) =>
      mapDbToSchedule(r as Record<string, unknown>)
    );
    let congregations = (congRes.data ?? []).map((r) =>
      mapDbToCongregation(r as Record<string, unknown>)
    );
    let departments = (deptRes.data ?? []).map((r) =>
      mapDbToDepartment(r as Record<string, unknown>)
    );
    let ebdClasses = (ebdRes.data ?? []).map((r) => mapDbToEbd(r as Record<string, unknown>));
    let pastoralVisits = (pastoralRes.data ?? []).map((r) =>
      mapDbToPastoral(r as Record<string, unknown>)
    );
    let notices = (noticesRes.data ?? []).map((r) => mapDbToNotice(r as Record<string, unknown>));
    let users = (usersRes.data ?? []).map((r) => mapDbToOrgUser(r as Record<string, unknown>));

    // 5. Zero-Loss Migration: If user is Org Admin (Nível 2) and Supabase org has empty tables
    // while localStorage holds existing user records, preserve and migrate them automatically!
    let migratedCount = 0;
    if (permDef.level === 2 && localMatchingOrg) {
      if (members.length === 0 && localMatchingOrg.members.length > 0) {
        const { error } = await supabase
          .from('members')
          .upsert(localMatchingOrg.members.map((m) => mapMemberToDb(orgId!, m)), {
            onConflict: 'id',
          });
        if (!error) {
          members = localMatchingOrg.members;
          migratedCount += members.length;
        }
      }
      if (transactions.length === 0 && localMatchingOrg.transactions.length > 0) {
        const { error } = await supabase
          .from('financial_transactions')
          .upsert(localMatchingOrg.transactions.map((t) => mapTransactionToDb(orgId!, t)), {
            onConflict: 'id',
          });
        if (!error) {
          transactions = localMatchingOrg.transactions;
          migratedCount += transactions.length;
        }
      }
      if (events.length === 0 && localMatchingOrg.events.length > 0) {
        const { error } = await supabase
          .from('church_events')
          .upsert(localMatchingOrg.events.map((e) => mapEventToDb(orgId!, e)), {
            onConflict: 'id',
          });
        if (!error) {
          events = localMatchingOrg.events;
          migratedCount += events.length;
        }
      }
      if (schedules.length === 0 && localMatchingOrg.schedules.length > 0) {
        const { error } = await supabase
          .from('worker_schedules')
          .upsert(localMatchingOrg.schedules.map((s) => mapScheduleToDb(orgId!, s)), {
            onConflict: 'id',
          });
        if (!error) {
          schedules = localMatchingOrg.schedules;
          migratedCount += schedules.length;
        }
      }
      if (congregations.length === 0 && localMatchingOrg.congregations.length > 0) {
        const { error } = await supabase
          .from('congregations')
          .upsert(localMatchingOrg.congregations.map((c) => mapCongregationToDb(orgId!, c)), {
            onConflict: 'id',
          });
        if (!error) {
          congregations = localMatchingOrg.congregations;
          migratedCount += congregations.length;
        }
      }
      if (departments.length === 0 && localMatchingOrg.departments.length > 0) {
        const { error } = await supabase
          .from('departments')
          .upsert(localMatchingOrg.departments.map((d) => mapDepartmentToDb(orgId!, d)), {
            onConflict: 'id',
          });
        if (!error) {
          departments = localMatchingOrg.departments;
          migratedCount += departments.length;
        }
      }
      if (ebdClasses.length === 0 && (localMatchingOrg.ebdClasses?.length ?? 0) > 0) {
        const { error } = await supabase
          .from('ebd_classes')
          .upsert((localMatchingOrg.ebdClasses ?? []).map((e) => mapEbdToDb(orgId!, e)), {
            onConflict: 'id',
          });
        if (!error) {
          ebdClasses = localMatchingOrg.ebdClasses ?? [];
          migratedCount += ebdClasses.length;
        }
      }
      if (pastoralVisits.length === 0 && localMatchingOrg.pastoralVisits.length > 0) {
        const { error } = await supabase
          .from('pastoral_visits')
          .upsert(localMatchingOrg.pastoralVisits.map((v) => mapPastoralToDb(orgId!, v)), {
            onConflict: 'id',
          });
        if (!error) {
          pastoralVisits = localMatchingOrg.pastoralVisits;
          migratedCount += pastoralVisits.length;
        }
      }
      if (notices.length === 0 && localMatchingOrg.notices.length > 0) {
        const { error } = await supabase
          .from('church_notices')
          .upsert(localMatchingOrg.notices.map((n) => mapNoticeToDb(orgId!, n)), {
            onConflict: 'id',
          });
        if (!error) {
          notices = localMatchingOrg.notices;
          migratedCount += notices.length;
        }
      }
      if (users.length === 0 && localMatchingOrg.users.length > 0) {
        const { error } = await supabase
          .from('organization_users')
          .upsert(localMatchingOrg.users.map((u) => mapOrgUserToDb(orgId!, u)), {
            onConflict: 'id',
          });
        if (!error) {
          users = localMatchingOrg.users;
          migratedCount += users.length;
        }
      }
    }

    const hydratedOrg: ChurchStoreData = {
      id: orgDataRow.id,
      profile,
      structure:
        orgDataRow.structure ??
        STRUCTURE_PRESETS[profile.organizationType] ??
        STRUCTURE_PRESETS['Igreja Evangélica'],
      members,
      transactions,
      events,
      schedules,
      congregations,
      departments,
      ebdClasses,
      pastoralVisits,
      notices,
      users,
    };

    return {
      ok: true,
      data: {
        session,
        sessionMode,
        activeOrgId: hydratedOrg.id,
        organizations: [hydratedOrg],
        auditLogs: (logsRes.data ?? []).map((r) => mapDbToAudit(r as Record<string, unknown>)),
        supportTickets: (ticketsRes.data ?? []).map((r) =>
          mapDbToTicket(r as Record<string, unknown>)
        ),
        schemaMissing: false,
        migratedCount,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: formatSupabaseError(err),
      schemaMissing: isSchemaMissingError(err),
    };
  }
}

export function subscribeToSupabaseRealtime(
  orgId: string,
  isSuperAdmin: boolean,
  onSyncTrigger: () => void
): () => void {
  if (!supabase) return () => {};

  const channelName = isSuperAdmin ? 'eclesiagest-super-admin' : `eclesiagest-org-${orgId}`;
  let channel: RealtimeChannel = supabase.channel(channelName);

  if (isSuperAdmin) {
    channel = channel
      .on('postgres_changes', { event: '*', schema: 'public', table: 'organizations' }, onSyncTrigger)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'support_tickets' }, onSyncTrigger)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'audit_logs' }, onSyncTrigger);
  } else {
    const orgTables = [
      'members',
      'financial_transactions',
      'church_events',
      'worker_schedules',
      'congregations',
      'departments',
      'ebd_classes',
      'pastoral_visits',
      'church_notices',
      'organization_users',
    ];
    channel = channel.on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'organizations', filter: `id=eq.${orgId}` },
      onSyncTrigger
    );
    for (const table of orgTables) {
      channel = channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table, filter: `organization_id=eq.${orgId}` },
        onSyncTrigger
      );
    }
  }

  channel.subscribe();

  return () => {
    if (supabase) {
      supabase.removeChannel(channel);
    }
  };
}

// =============================================================================
// PROTECTED CRUD SYNC MUTATIONS
// =============================================================================

export async function syncUpsertOrganization(org: ChurchStoreData, ownerId?: string | null) {
  if (!supabase) return { ok: false, error: 'Supabase não configurado.' };
  return execMutation(
    supabase.from('organizations').upsert(mapOrgToDbRow(org, ownerId), { onConflict: 'id' })
  );
}

export async function syncDeleteOrganization(orgId: string) {
  if (!supabase) return { ok: false, error: 'Supabase não configurado.' };
  return execMutation(supabase.from('organizations').delete().eq('id', orgId));
}

export async function syncUpsertMember(orgId: string, member: Member) {
  if (!supabase) return { ok: false, error: 'Supabase não configurado.' };
  return execMutation(supabase.from('members').upsert(mapMemberToDb(orgId, member), { onConflict: 'id' }));
}

export async function syncDeleteMember(id: string) {
  if (!supabase) return { ok: false, error: 'Supabase não configurado.' };
  return execMutation(supabase.from('members').delete().eq('id', id));
}

export async function syncUpsertTransaction(orgId: string, trx: FinancialTransaction) {
  if (!supabase) return { ok: false, error: 'Supabase não configurado.' };
  return execMutation(
    supabase.from('financial_transactions').upsert(mapTransactionToDb(orgId, trx), { onConflict: 'id' })
  );
}

export async function syncDeleteTransaction(id: string) {
  if (!supabase) return { ok: false, error: 'Supabase não configurado.' };
  return execMutation(supabase.from('financial_transactions').delete().eq('id', id));
}

export async function syncUpsertEvent(orgId: string, evt: ChurchEvent) {
  if (!supabase) return { ok: false, error: 'Supabase não configurado.' };
  return execMutation(
    supabase.from('church_events').upsert(mapEventToDb(orgId, evt), { onConflict: 'id' })
  );
}

export async function syncDeleteEvent(id: string) {
  if (!supabase) return { ok: false, error: 'Supabase não configurado.' };
  return execMutation(supabase.from('church_events').delete().eq('id', id));
}

export async function syncUpsertSchedule(orgId: string, sch: WorkerSchedule) {
  if (!supabase) return { ok: false, error: 'Supabase não configurado.' };
  return execMutation(
    supabase.from('worker_schedules').upsert(mapScheduleToDb(orgId, sch), { onConflict: 'id' })
  );
}

export async function syncDeleteSchedule(id: string) {
  if (!supabase) return { ok: false, error: 'Supabase não configurado.' };
  return execMutation(supabase.from('worker_schedules').delete().eq('id', id));
}

export async function syncUpsertCongregation(orgId: string, con: Congregation) {
  if (!supabase) return { ok: false, error: 'Supabase não configurado.' };
  return execMutation(
    supabase.from('congregations').upsert(mapCongregationToDb(orgId, con), { onConflict: 'id' })
  );
}

export async function syncDeleteCongregation(id: string) {
  if (!supabase) return { ok: false, error: 'Supabase não configurado.' };
  return execMutation(supabase.from('congregations').delete().eq('id', id));
}

export async function syncUpsertDepartment(orgId: string, dep: Department) {
  if (!supabase) return { ok: false, error: 'Supabase não configurado.' };
  return execMutation(
    supabase.from('departments').upsert(mapDepartmentToDb(orgId, dep), { onConflict: 'id' })
  );
}

export async function syncDeleteDepartment(id: string) {
  if (!supabase) return { ok: false, error: 'Supabase não configurado.' };
  return execMutation(supabase.from('departments').delete().eq('id', id));
}

export async function syncUpsertEbd(orgId: string, ebd: EbdClass) {
  if (!supabase) return { ok: false, error: 'Supabase não configurado.' };
  return execMutation(
    supabase.from('ebd_classes').upsert(mapEbdToDb(orgId, ebd), { onConflict: 'id' })
  );
}

export async function syncDeleteEbd(id: string) {
  if (!supabase) return { ok: false, error: 'Supabase não configurado.' };
  return execMutation(supabase.from('ebd_classes').delete().eq('id', id));
}

export async function syncUpsertPastoral(orgId: string, visit: PastoralVisit) {
  if (!supabase) return { ok: false, error: 'Supabase não configurado.' };
  return execMutation(
    supabase.from('pastoral_visits').upsert(mapPastoralToDb(orgId, visit), { onConflict: 'id' })
  );
}

export async function syncDeletePastoral(id: string) {
  if (!supabase) return { ok: false, error: 'Supabase não configurado.' };
  return execMutation(supabase.from('pastoral_visits').delete().eq('id', id));
}

export async function syncUpsertNotice(orgId: string, notice: ChurchNotice) {
  if (!supabase) return { ok: false, error: 'Supabase não configurado.' };
  return execMutation(
    supabase.from('church_notices').upsert(mapNoticeToDb(orgId, notice), { onConflict: 'id' })
  );
}

export async function syncDeleteNotice(id: string) {
  if (!supabase) return { ok: false, error: 'Supabase não configurado.' };
  return execMutation(supabase.from('church_notices').delete().eq('id', id));
}

export async function syncUpsertOrgUser(orgId: string, user: SystemUser) {
  if (!supabase) return { ok: false, error: 'Supabase não configurado.' };
  const res = await execMutation(
    supabase.from('organization_users').upsert(mapOrgUserToDb(orgId, user), { onConflict: 'id' })
  );

  // If the admin set an email and password for this new user, also provision a Supabase Auth login
  // using an ephemeral non-persisting client so the current admin session is never interrupted.
  if (res.ok && user.email?.trim() && user.password && user.password.length >= 6) {
    const ephemeral = createEphemeralAuthClient();
    if (ephemeral) {
      await ephemeral.auth.signUp({
        email: user.email.trim().toLowerCase(),
        password: user.password,
        options: {
          data: {
            full_name: user.fullName,
            phone: user.phone ?? '',
            role: user.role,
            congregation: user.congregation,
          },
        },
      });
    }
  }
  return res;
}

export async function syncDeleteOrgUser(id: string) {
  if (!supabase) return { ok: false, error: 'Supabase não configurado.' };
  return execMutation(supabase.from('organization_users').delete().eq('id', id));
}

export async function syncInsertAuditLog(orgId: string | null, entry: AuditLogEntry) {
  if (!supabase) return { ok: false, error: 'Supabase não configurado.' };
  return execMutation(
    supabase.from('audit_logs').insert({
      id: entry.id,
      organization_id: orgId,
      timestamp: entry.timestamp,
      actor: entry.actor,
      action: entry.action,
      target: entry.target,
      details: entry.details,
    })
  );
}

export async function syncUpsertSupportTicket(ticket: SupportTicket) {
  if (!supabase) return { ok: false, error: 'Supabase não configurado.' };
  return execMutation(
    supabase.from('support_tickets').upsert(
      {
        id: ticket.id,
        organization_id: ticket.organizationId,
        organization_name: ticket.organizationName,
        requester_name: ticket.requesterName,
        subject: ticket.subject,
        priority: ticket.priority,
        status: ticket.status,
        notes: ticket.notes,
        created_at: ticket.createdAt,
      },
      { onConflict: 'id' }
    )
  );
}

export function resolveEmailForCredential(
  identifier: string,
  organizations: ChurchStoreData[]
): string | null {
  const clean = identifier.trim().toLowerCase();
  if (clean.includes('@') && !clean.startsWith('@')) return clean;
  const cleanUsername = clean.startsWith('@') ? clean.slice(1) : clean;
  for (const org of organizations) {
    for (const u of org.users) {
      if (u.username?.trim().toLowerCase() === cleanUsername && u.email?.trim()) {
        return u.email.trim().toLowerCase();
      }
      if (u.phone && u.phone.replace(/\D+/g, '') === clean.replace(/\D+/g, '') && u.email?.trim()) {
        return u.email.trim().toLowerCase();
      }
      if (getUserPrimaryCredential(u).toLowerCase() === clean && u.email?.trim()) {
        return u.email.trim().toLowerCase();
      }
    }
  }
  return null;
}
