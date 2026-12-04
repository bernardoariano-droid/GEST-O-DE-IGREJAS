export type BaptismStatus = 'Batizado' | 'Não Batizado' | 'Em Preparação';

export type MemberStatus = 'Ativo' | 'Afastado' | 'Transferido';

export type Gender = 'Masculino' | 'Feminino';

export type MaritalStatus = 'Solteiro(a)' | 'Casado(a)' | 'Viúvo(a)' | 'Divorciado(a)';

export type ChurchRole = string;

export type OrganizationType =
  | 'Igreja Independente'
  | 'Igreja Pentecostal'
  | 'Igreja Evangélica'
  | 'Igreja Protestante'
  | 'Igreja Católica'
  | 'Denominação Religiosa'
  | 'Convenção / Organização Religiosa'
  | 'Igreja com Várias Congregações e Filiais';

export interface OrganizationStructureConfig {
  roles: string[];
  memberCategories: string[];
  hierarchyLevels: string[];
  workerTerm: string;
}

export interface Member {
  id: string;
  memberCode: string;
  fullName: string;
  gender: Gender;
  birthDate: string;
  phone: string;
  province: string;
  municipality: string;
  neighborhood: string;
  maritalStatus: MaritalStatus;
  role: ChurchRole;
  memberCategory?: string;
  congregationName?: string;
  conversionDate?: string;
  baptismStatus: BaptismStatus;
  baptismDate?: string;
  baptismPlace?: string;
  consecrationDate?: string;
  consecrationRole?: string;
  memberSince: string;
  status: MemberStatus;
  notes?: string;
}

export type TransactionType = 'Entrada' | 'Saída';

export type IncomeCategory =
  | 'Dízimo'
  | 'Oferta Geral'
  | 'Oferta de Missões'
  | 'Oferta de Construção'
  | 'Primícias'
  | 'Ação Social';

export type ExpenseCategory =
  | 'Energia (ENDE)'
  | 'Água (EPAL)'
  | 'Sustento Pastoral'
  | 'Ação Social e Cestas'
  | 'Manutenção e Limpeza'
  | 'Som e Equipamento'
  | 'Material Litúrgico / EBD'
  | 'Transporte e Missões'
  | 'Outros Gastos';

export type PaymentMethod =
  | 'Numerário (Cash)'
  | 'Multicaixa Express'
  | 'TPA'
  | 'Transferência Bancária';

export interface FinancialTransaction {
  id: string;
  receiptCode: string;
  date: string; // YYYY-MM-DD
  type: TransactionType;
  category: IncomeCategory | ExpenseCategory;
  amount: number; // in AOA (Kwanza)
  paymentMethod: PaymentMethod;
  memberId?: string;
  memberName?: string;
  serviceRef?: string;
  description: string;
}

export type EventType =
  | 'Culto Dominical'
  | 'Culto de Doutrina'
  | 'Vigília de Oração'
  | 'Santa Ceia'
  | 'Escola Bíblica Dominical'
  | 'Batismo nas Águas'
  | 'Campanha de Evangelização'
  | 'Reunião de Obreiros'
  | 'Ação Social Comunitária';

export type EventStatus = 'Realizado' | 'Agendado' | 'Cancelado';

export interface ChurchEvent {
  id: string;
  title: string;
  type: EventType;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  location: string;
  preacher: string;
  theme?: string;
  status: EventStatus;
  attendanceAdults: number;
  attendanceChildren: number;
  visitors: number;
  decisions: number;
  offeringAmount: number; // AOA
  notes?: string;
}

export type WorkerDepartment = string;

export type ScheduleStatus = 'Confirmado' | 'Pendente' | 'Concluído' | 'Substituído';

export interface WorkerSchedule {
  id: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  serviceName: string;
  department: WorkerDepartment;
  workerId?: string;
  workerName: string;
  backupWorkerName?: string;
  status: ScheduleStatus;
  notes?: string;
}

export type OrganizationAccountStatus = 'Ativa' | 'Em Verificação' | 'Suspensa';

export type SubscriptionPlan = 'Gratuito' | 'Essencial' | 'Institucional' | 'Denominação';

export type SubscriptionStatus = 'Ativa' | 'Em Teste' | 'Suspensa';

export type SessionMode = 'super_admin' | 'org_admin';

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  target: string;
  details: string;
}

export interface SupportTicket {
  id: string;
  createdAt: string;
  organizationId: string;
  organizationName: string;
  requesterName: string;
  subject: string;
  priority: 'Normal' | 'Alta' | 'Crítica';
  status: 'Aberto' | 'Em Análise' | 'Resolvido';
  notes: string;
}

export interface DocumentHeaderConfig {
  logoUrl?: string;
  headerLines: string[];
  footerNote?: string;
  alignment?: 'center' | 'left';
}

export interface ChurchProfile {
  name: string;
  organizationType: OrganizationType;
  congregation: string;
  province: string;
  municipality: string;
  address: string;
  pastorName: string;
  phone: string;
  taxId?: string; // NIF / Registo INAR
  accountStatus?: OrganizationAccountStatus;
  subscriptionPlan?: SubscriptionPlan;
  subscriptionStatus?: SubscriptionStatus;
  supportAccessGranted?: boolean;
  createdAt?: string;
  documentHeader?: DocumentHeaderConfig;
}

export interface Congregation {
  id: string;
  name: string;
  type: string; // Configurable via hierarchyLevels
  province: string;
  municipality: string;
  address: string;
  leaderName: string;
  phone: string;
  membersEstimate: number;
  status: 'Ativa' | 'Em Implantação';
}

export interface Department {
  id: string;
  name: string;
  leaderName: string;
  meetingSchedule: string;
  membersCount: number;
  description: string;
  status: 'Ativo' | 'Inativo';
}

export interface EbdClass {
  id: string;
  name: string;
  ageGroup: string;
  teacherName: string;
  schedule: string;
  room: string;
  enrolledCount: number;
  lastLessonTitle: string;
  lastLessonDate: string;
  lastAttendanceCount: number;
  status: 'Ativa' | 'Concluída';
}

export type PastoralCareType =
  | 'Visita Domiciliar'
  | 'Aconselhamento Pastoral'
  | 'Oração por Enfermo'
  | 'Discipulado'
  | 'Apoio Social / Luto';

export type PastoralCareStatus = 'Pendente' | 'Em Acompanhamento' | 'Concluído';

export interface PastoralVisit {
  id: string;
  date: string;
  memberId?: string;
  memberName: string;
  careType: PastoralCareType;
  assignedTo: string;
  location: string;
  status: PastoralCareStatus;
  summary: string;
}

export interface ChurchNotice {
  id: string;
  date: string;
  title: string;
  audience: 'Toda a Igreja' | 'Obreiros e Diaconia' | 'Juventude' | 'Classe de Baptismo' | 'Liderança';
  channel: 'Púlpito & Mural' | 'WhatsApp / SMS' | 'Circular Interna';
  author: string;
  content: string;
  pinned?: boolean;
}

export type SystemUserRole =
  | 'Super Administrador da Plataforma'
  | 'Administrador Geral da Organização'
  | 'Presidente / Líder Nacional'
  | 'Administrador Provincial'
  | 'Administrador Municipal'
  | 'Pastor / Dirigente Local'
  | 'Secretário'
  | 'Tesoureiro'
  | 'Chefe de Departamento'
  | 'Professor / Monitor'
  | 'Membro';

export interface UserAccessPermissions {
  allowedSections: string[];
  manageMembers?: boolean;
  readMembers?: boolean;
  issueDeclarations?: boolean;
  manageBaptisms?: boolean;
  manageFinance?: boolean;
  readReports?: boolean;
  manageCongregations?: boolean;
  manageDepartments?: boolean;
  manageEbd?: boolean;
  managePastoral?: boolean;
  manageEvents?: boolean;
  manageCommunications?: boolean;
}

export interface SystemUser {
  id: string;
  authUserId?: string;
  fullName: string;
  email?: string;
  username?: string;
  phone?: string;
  password?: string;
  organizationId?: string;
  role: SystemUserRole;
  churchRole?: string;
  congregation: string;
  provinceScope?: string;
  municipalityScope?: string;
  departmentScope?: string;
  memberId?: string;
  customPermissions?: UserAccessPermissions;
  status: 'Ativo' | 'Suspenso';
  lastAccess: string;
}

export interface ChurchStoreData {
  id: string;
  profile: ChurchProfile;
  structure: OrganizationStructureConfig;
  members: Member[];
  transactions: FinancialTransaction[];
  events: ChurchEvent[];
  schedules: WorkerSchedule[];
  congregations: Congregation[];
  departments: Department[];
  ebdClasses?: EbdClass[];
  pastoralVisits: PastoralVisit[];
  notices: ChurchNotice[];
  users: SystemUser[];
}

export interface AuthenticatedSession {
  isAuthenticated: boolean;
  userId?: string;
  userName: string;
  userEmail: string;
  roleLabel: string;
  permissionRole: SystemUserRole;
  permissionLevel: number;
  congregation?: string;
  provinceScope?: string;
  municipalityScope?: string;
  departmentScope?: string;
  memberId?: string;
  customPermissions?: UserAccessPermissions;
}

export interface MultiOrganizationState {
  activeOrgId: string;
  sessionMode: SessionMode;
  organizations: ChurchStoreData[];
  auditLogs: AuditLogEntry[];
  supportTickets?: SupportTicket[];
  authSession?: AuthenticatedSession;
}

export const ORGANIZATION_TYPES: OrganizationType[] = [
  'Igreja Independente',
  'Igreja Pentecostal',
  'Igreja Evangélica',
  'Igreja Protestante',
  'Igreja Católica',
  'Denominação Religiosa',
  'Convenção / Organização Religiosa',
  'Igreja com Várias Congregações e Filiais',
];

export const DEFAULT_ADMINISTRATIVE_HIERARCHY_LEVELS: string[] = [
  'Centro',
  'Subcentro',
  'Congregação',
  'Subcongregação',
  'Ponto de Pregação',
  'Outros',
];

export const STRUCTURE_PRESETS: Record<OrganizationType, OrganizationStructureConfig> = {
  'Igreja Independente': {
    roles: ['Pastor Titular', 'Pastor Auxiliar', 'Presbítero', 'Diácono / Diaconisa', 'Obreiro(a)', 'Membro'],
    memberCategories: ['Membro Efetivo', 'Novo Convertido', 'Catecúmeno', 'Jovem', 'Criança'],
    hierarchyLevels: [...DEFAULT_ADMINISTRATIVE_HIERARCHY_LEVELS],
    workerTerm: 'Obreiros Locais',
  },
  'Igreja Pentecostal': {
    roles: ['Apóstolo / Bispo', 'Pastor Titular', 'Pastor Auxiliar', 'Evangelista', 'Presbítero', 'Diácono / Diaconisa', 'Obreiro(a)', 'Membro'],
    memberCategories: ['Membro Comungante', 'Obreiro em Consagração', 'Candidato ao Baptismo', 'Novo Convertido', 'Jovem'],
    hierarchyLevels: [...DEFAULT_ADMINISTRATIVE_HIERARCHY_LEVELS],
    workerTerm: 'Obreiros e Diaconia',
  },
  'Igreja Evangélica': {
    roles: ['Pastor Titular', 'Pastor Auxiliar', 'Presbítero', 'Evangelista', 'Diácono / Diaconisa', 'Líder de Louvor', 'Professor(a) EBD', 'Obreiro(a)', 'Jovem', 'Membro'],
    memberCategories: ['Membro Efetivo', 'Catecúmeno', 'Congregado', 'Jovem', 'Adolescente'],
    hierarchyLevels: [...DEFAULT_ADMINISTRATIVE_HIERARCHY_LEVELS],
    workerTerm: 'Obreiros Locais',
  },
  'Igreja Protestante': {
    roles: ['Pastor / Reverendo', 'Ancião / Presbítero', 'Diácono / Diaconisa', 'Professor(a) EBD', 'Conselheiro(a)', 'Membro'],
    memberCategories: ['Membro Comungante', 'Membro Não-Comungante', 'Catecúmeno', 'Visitante Regular'],
    hierarchyLevels: [...DEFAULT_ADMINISTRATIVE_HIERARCHY_LEVELS],
    workerTerm: 'Servidores e Oficiais',
  },
  'Igreja Católica': {
    roles: ['Bispo Diocesano', 'Pároco', 'Vigário Paroquial', 'Diácono Permanente', 'Catequista', 'Ministro Extraordinário', 'Acólito / Coroinha', 'Animador de Comunidade', 'Fiel'],
    memberCategories: ['Fiel Batizado e Crismado', 'Fiel Batizado', 'Catecúmeno', 'Criança / Catequese', 'Benfeitor'],
    hierarchyLevels: ['Diocese', 'Paróquia', ...DEFAULT_ADMINISTRATIVE_HIERARCHY_LEVELS],
    workerTerm: 'Agentes Pastorais',
  },
  'Denominação Religiosa': {
    roles: ['Bispo / Presidente', 'Superintendente Regional', 'Pastor Distrital', 'Pastor Local', 'Secretário Geral', 'Tesoureiro Nacional', 'Diácono', 'Membro'],
    memberCategories: ['Membro Pleno', 'Membro em Experiência', 'Catecúmeno', 'Jovem'],
    hierarchyLevels: [...DEFAULT_ADMINISTRATIVE_HIERARCHY_LEVELS],
    workerTerm: 'Corpo Ministerial e Obreiros',
  },
  'Convenção / Organização Religiosa': {
    roles: ['Presidente da Convenção', 'Vice-Presidente', 'Secretário Executivo', 'Tesoureiro', 'Coordenador Provincial', 'Pastor Filiado', 'Delegado', 'Membro'],
    memberCategories: ['Igreja Filiada', 'Pastor Credenciado', 'Obreiro Autorizado', 'Membro Associado'],
    hierarchyLevels: [...DEFAULT_ADMINISTRATIVE_HIERARCHY_LEVELS],
    workerTerm: 'Delegados e Obreiros',
  },
  'Igreja com Várias Congregações e Filiais': {
    roles: ['Pastor Presidente', 'Pastor de Filial', 'Presbítero Coordenador', 'Evangelista', 'Diácono / Diaconisa', 'Líder de Departamento', 'Obreiro(a)', 'Membro'],
    memberCategories: ['Membro da Sede', 'Membro de Filial', 'Catecúmeno', 'Visitante'],
    hierarchyLevels: [...DEFAULT_ADMINISTRATIVE_HIERARCHY_LEVELS],
    workerTerm: 'Obreiros por Congregação',
  },
};

export const ANGOLA_PROVINCES = [
  'Luanda',
  'Benguela',
  'Huambo',
  'Huíla',
  'Cabinda',
  'Cuanza Sul',
  'Cuanza Norte',
  'Malanje',
  'Uíge',
  'Zaire',
  'Bié',
  'Moxico',
  'Lunda Sul',
  'Lunda Norte',
  'Namibe',
  'Cunene',
  'Cuando Cubango',
  'Bengo',
] as const;

export const LUANDA_MUNICIPALITIES = [
  'Belas',
  'Cacuaco',
  'Cazenga',
  'Ícolo e Bengo',
  'Kilamba Kiaxi',
  'Luanda (Sede / Maianga / Ingombota)',
  'Quiçama',
  'Talatona',
  'Viana',
] as const;

export const CHURCH_ROLES: ChurchRole[] = [
  'Membro',
  'Obreiro(a)',
  'Diácono / Diaconisa',
  'Presbítero',
  'Evangelista',
  'Pastor Auxiliar',
  'Pastor Titular',
  'Líder de Louvor',
  'Professor(a) EBD',
  'Jovem',
];

export const INCOME_CATEGORIES: IncomeCategory[] = [
  'Dízimo',
  'Oferta Geral',
  'Oferta de Missões',
  'Oferta de Construção',
  'Primícias',
  'Ação Social',
];

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Energia (ENDE)',
  'Água (EPAL)',
  'Sustento Pastoral',
  'Ação Social e Cestas',
  'Manutenção e Limpeza',
  'Som e Equipamento',
  'Material Litúrgico / EBD',
  'Transporte e Missões',
  'Outros Gastos',
];

export const PAYMENT_METHODS: PaymentMethod[] = [
  'Numerário (Cash)',
  'Multicaixa Express',
  'TPA',
  'Transferência Bancária',
];

export const EVENT_TYPES: EventType[] = [
  'Culto Dominical',
  'Culto de Doutrina',
  'Vigília de Oração',
  'Santa Ceia',
  'Escola Bíblica Dominical',
  'Batismo nas Águas',
  'Campanha de Evangelização',
  'Reunião de Obreiros',
  'Ação Social Comunitária',
];

export const WORKER_DEPARTMENTS: WorkerDepartment[] = [
  'Dirigente do Culto',
  'Pregador da Palavra',
  'Louvor & Adoração',
  'Diaconia & Receção',
  'Intercessão',
  'Portaria & Ordem',
  'Som & Projeção',
  'Escola Bíblica Dominical',
  'Limpeza & Zelo',
];
