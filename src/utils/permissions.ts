import { SystemUserRole, UserAccessPermissions } from '../types/church';
import { NavSection } from '../components/Sidebar';

export interface PermissionLevelDefinition {
  level: number;
  role: SystemUserRole;
  shortTitle: string;
  badgeScope: string;
  description: string;
  scopeType:
    | 'platform'
    | 'organization'
    | 'national'
    | 'province'
    | 'municipality'
    | 'congregation'
    | 'department'
    | 'ebd'
    | 'self';
  allowedSections: NavSection[];
  capabilities: {
    managePlatform: boolean;
    automaticOrgPrivateAccess: boolean;
    manageOrganizations: boolean;
    manageUsers: boolean;
    manageStructure: boolean;
    manageCongregations: boolean;
    manageMembers: boolean;
    readMembers: boolean;
    issueDeclarations: boolean;
    manageBaptisms: boolean;
    manageFinance: boolean;
    readReports: boolean;
    manageDepartments: boolean;
    manageEbd: boolean;
    managePastoral: boolean;
    manageEvents: boolean;
    manageCommunications: boolean;
    selfServiceOnly: boolean;
  };
}

export const PERMISSION_LEVELS: PermissionLevelDefinition[] = [
  {
    level: 1,
    role: 'Super Administrador da Plataforma',
    shortTitle: 'Super Admin Plataforma',
    badgeScope: 'Acesso técnico global',
    description:
      'Administra o EclesiaGest, organizações, assinaturas, configurações e suporte. Não recebe acesso automático aos dados privados das igrejas.',
    scopeType: 'platform',
    allowedSections: ['super_admin'],
    capabilities: {
      managePlatform: true,
      automaticOrgPrivateAccess: false,
      manageOrganizations: true,
      manageUsers: true,
      manageStructure: false,
      manageCongregations: false,
      manageMembers: false,
      readMembers: false,
      issueDeclarations: false,
      manageBaptisms: false,
      manageFinance: false,
      readReports: false,
      manageDepartments: false,
      manageEbd: false,
      managePastoral: false,
      manageEvents: false,
      manageCommunications: false,
      selfServiceOnly: false,
    },
  },
  {
    level: 2,
    role: 'Administrador Geral da Organização',
    shortTitle: 'Admin Geral Organização',
    badgeScope: 'Acesso administrativo total',
    description:
      'Controla toda a organização, cria congregações, utilizadores, departamentos e gere as configurações institucionais e financeiras autorizadas.',
    scopeType: 'organization',
    allowedSections: [
      'overview',
      'members',
      'baptisms',
      'roles',
      'congregations',
      'departments',
      'events',
      'pastoral',
      'finance',
      'reports',
      'communications',
      'settings',
    ],
    capabilities: {
      managePlatform: false,
      automaticOrgPrivateAccess: true,
      manageOrganizations: false,
      manageUsers: true,
      manageStructure: true,
      manageCongregations: true,
      manageMembers: true,
      readMembers: true,
      issueDeclarations: true,
      manageBaptisms: true,
      manageFinance: true,
      readReports: true,
      manageDepartments: true,
      manageEbd: true,
      managePastoral: true,
      manageEvents: true,
      manageCommunications: true,
      selfServiceOnly: false,
    },
  },
  {
    level: 3,
    role: 'Presidente / Líder Nacional',
    shortTitle: 'Presidente / Líder Nacional',
    badgeScope: 'Supervisão institucional global',
    description:
      'Acompanha a organização, consulta estatísticas gerais, supervisiona direcções e congregações e acompanha relatórios institucionais.',
    scopeType: 'national',
    allowedSections: [
      'overview',
      'members',
      'congregations',
      'departments',
      'events',
      'reports',
      'communications',
    ],
    capabilities: {
      managePlatform: false,
      automaticOrgPrivateAccess: true,
      manageOrganizations: false,
      manageUsers: false,
      manageStructure: false,
      manageCongregations: false,
      manageMembers: false,
      readMembers: true,
      issueDeclarations: false,
      manageBaptisms: false,
      manageFinance: false,
      readReports: true,
      manageDepartments: false,
      manageEbd: false,
      managePastoral: false,
      manageEvents: false,
      manageCommunications: true,
      selfServiceOnly: false,
    },
  },
  {
    level: 4,
    role: 'Administrador Provincial',
    shortTitle: 'Admin Provincial',
    badgeScope: 'Gestão regional por província',
    description:
      'Gere as igrejas e direcções municipais da sua província, consulta membros e acompanha relatórios provinciais.',
    scopeType: 'province',
    allowedSections: [
      'overview',
      'congregations',
      'members',
      'baptisms',
      'events',
      'reports',
      'communications',
    ],
    capabilities: {
      managePlatform: false,
      automaticOrgPrivateAccess: true,
      manageOrganizations: false,
      manageUsers: false,
      manageStructure: false,
      manageCongregations: true,
      manageMembers: false,
      readMembers: true,
      issueDeclarations: false,
      manageBaptisms: true,
      manageFinance: false,
      readReports: true,
      manageDepartments: false,
      manageEbd: false,
      managePastoral: false,
      manageEvents: true,
      manageCommunications: true,
      selfServiceOnly: false,
    },
  },
  {
    level: 5,
    role: 'Administrador Municipal',
    shortTitle: 'Admin Municipal',
    badgeScope: 'Gestão por município',
    description:
      'Administra as congregações do seu município e acompanha as actividades e estatísticas municipais.',
    scopeType: 'municipality',
    allowedSections: [
      'overview',
      'congregations',
      'members',
      'events',
      'reports',
      'communications',
    ],
    capabilities: {
      managePlatform: false,
      automaticOrgPrivateAccess: true,
      manageOrganizations: false,
      manageUsers: false,
      manageStructure: false,
      manageCongregations: true,
      manageMembers: false,
      readMembers: true,
      issueDeclarations: false,
      manageBaptisms: false,
      manageFinance: false,
      readReports: true,
      manageDepartments: false,
      manageEbd: false,
      managePastoral: false,
      manageEvents: true,
      manageCommunications: true,
      selfServiceOnly: false,
    },
  },
  {
    level: 6,
    role: 'Pastor / Dirigente Local',
    shortTitle: 'Pastor / Dirigente Local',
    badgeScope: 'Direcção da congregação local',
    description:
      'Gere a congregação, acompanha membros, supervisiona departamentos, cultos e actividades locais.',
    scopeType: 'congregation',
    allowedSections: [
      'overview',
      'members',
      'baptisms',
      'roles',
      'departments',
      'events',
      'pastoral',
      'reports',
      'communications',
    ],
    capabilities: {
      managePlatform: false,
      automaticOrgPrivateAccess: true,
      manageOrganizations: false,
      manageUsers: false,
      manageStructure: false,
      manageCongregations: false,
      manageMembers: true,
      readMembers: true,
      issueDeclarations: true,
      manageBaptisms: true,
      manageFinance: false,
      readReports: true,
      manageDepartments: true,
      manageEbd: true,
      managePastoral: true,
      manageEvents: true,
      manageCommunications: true,
      selfServiceOnly: false,
    },
  },
  {
    level: 7,
    role: 'Secretário',
    shortTitle: 'Secretário',
    badgeScope: 'Secretaria e registo nominal',
    description:
      'Regista membros, actualiza fichas, controla transferências, emite declarações e produz listas nominais.',
    scopeType: 'congregation',
    allowedSections: [
      'overview',
      'members',
      'baptisms',
      'roles',
      'events',
      'reports',
      'communications',
    ],
    capabilities: {
      managePlatform: false,
      automaticOrgPrivateAccess: true,
      manageOrganizations: false,
      manageUsers: false,
      manageStructure: false,
      manageCongregations: false,
      manageMembers: true,
      readMembers: true,
      issueDeclarations: true,
      manageBaptisms: true,
      manageFinance: false,
      readReports: true,
      manageDepartments: false,
      manageEbd: false,
      managePastoral: false,
      manageEvents: true,
      manageCommunications: true,
      selfServiceOnly: false,
    },
  },
  {
    level: 8,
    role: 'Tesoureiro',
    shortTitle: 'Tesoureiro',
    badgeScope: 'Gestão financeira e recibos',
    description:
      'Gere receitas, despesas, dízimos, ofertas, caixas, contas, recibos e relatórios financeiros autorizados.',
    scopeType: 'congregation',
    allowedSections: ['overview', 'finance', 'reports', 'communications'],
    capabilities: {
      managePlatform: false,
      automaticOrgPrivateAccess: true,
      manageOrganizations: false,
      manageUsers: false,
      manageStructure: false,
      manageCongregations: false,
      manageMembers: false,
      readMembers: false,
      issueDeclarations: false,
      manageBaptisms: false,
      manageFinance: true,
      readReports: true,
      manageDepartments: false,
      manageEbd: false,
      managePastoral: false,
      manageEvents: false,
      manageCommunications: false,
      selfServiceOnly: false,
    },
  },
  {
    level: 9,
    role: 'Chefe de Departamento',
    shortTitle: 'Chefe de Departamento',
    badgeScope: 'Gestão departamental',
    description:
      'Gere os integrantes do departamento, reuniões, actividades, presenças e relatórios departamentais.',
    scopeType: 'department',
    allowedSections: ['overview', 'departments', 'roles', 'events', 'communications'],
    capabilities: {
      managePlatform: false,
      automaticOrgPrivateAccess: true,
      manageOrganizations: false,
      manageUsers: false,
      manageStructure: false,
      manageCongregations: false,
      manageMembers: false,
      readMembers: false,
      issueDeclarations: false,
      manageBaptisms: false,
      manageFinance: false,
      readReports: false,
      manageDepartments: true,
      manageEbd: true,
      managePastoral: false,
      manageEvents: true,
      manageCommunications: true,
      selfServiceOnly: false,
    },
  },
  {
    level: 10,
    role: 'Professor / Monitor',
    shortTitle: 'Professor / Monitor',
    badgeScope: 'Escola Bíblica Dominical',
    description:
      'Gere aulas, turmas, alunos e presenças da Escola Bíblica Dominical, conforme autorização.',
    scopeType: 'ebd',
    allowedSections: ['overview', 'departments', 'events', 'communications'],
    capabilities: {
      managePlatform: false,
      automaticOrgPrivateAccess: true,
      manageOrganizations: false,
      manageUsers: false,
      manageStructure: false,
      manageCongregations: false,
      manageMembers: false,
      readMembers: false,
      issueDeclarations: false,
      manageBaptisms: false,
      manageFinance: false,
      readReports: false,
      manageDepartments: false,
      manageEbd: true,
      managePastoral: false,
      manageEvents: false,
      manageCommunications: false,
      selfServiceOnly: false,
    },
  },
  {
    level: 11,
    role: 'Membro',
    shortTitle: 'Membro',
    badgeScope: 'Portal pessoal do membro',
    description:
      'Consulta o seu perfil, cartão digital, informações pessoais, actividades e comunicados autorizados.',
    scopeType: 'self',
    allowedSections: ['overview', 'events', 'communications'],
    capabilities: {
      managePlatform: false,
      automaticOrgPrivateAccess: true,
      manageOrganizations: false,
      manageUsers: false,
      manageStructure: false,
      manageCongregations: false,
      manageMembers: false,
      readMembers: false,
      issueDeclarations: false,
      manageBaptisms: false,
      manageFinance: false,
      readReports: false,
      manageDepartments: false,
      manageEbd: false,
      managePastoral: false,
      manageEvents: false,
      manageCommunications: false,
      selfServiceOnly: true,
    },
  },
];

export const ORG_ASSIGNABLE_ROLES: PermissionLevelDefinition[] = PERMISSION_LEVELS.filter(
  (p) => p.level >= 2
);

export const ORG_ACCESS_SECTION_OPTIONS: { id: NavSection; label: string }[] = [
  { id: 'overview', label: 'Painel Geral' },
  { id: 'members', label: 'Fiéis / Membros' },
  { id: 'baptisms', label: 'Baptismos' },
  { id: 'roles', label: 'Cargos & Escalas' },
  { id: 'congregations', label: 'Congregações & Filiais' },
  { id: 'departments', label: 'Departamentos & EBD' },
  { id: 'events', label: 'Cultos & Eventos' },
  { id: 'pastoral', label: 'Ação Pastoral' },
  { id: 'finance', label: 'Finanças & Dízimos' },
  { id: 'reports', label: 'Relatórios & Documentos' },
  { id: 'communications', label: 'Comunicados' },
];

const VALID_ORG_SECTION_SET = new Set<NavSection>([
  'overview',
  'members',
  'baptisms',
  'roles',
  'congregations',
  'departments',
  'events',
  'pastoral',
  'finance',
  'reports',
  'communications',
  'settings',
]);

export function suggestRoleForHierarchyLevel(hierarchyLevel?: string): SystemUserRole {
  const norm = (hierarchyLevel ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  if (norm.includes('nacional') || norm.includes('convenc') || norm.includes('geral')) {
    return 'Presidente / Líder Nacional';
  }
  if (norm.includes('subcentro')) {
    return 'Administrador Municipal';
  }
  if (
    norm.includes('centro') ||
    norm.includes('provinc') ||
    norm.includes('diocese') ||
    norm.includes('regi') ||
    norm.includes('associac')
  ) {
    return 'Administrador Provincial';
  }
  if (
    norm.includes('municip') ||
    norm.includes('distrit') ||
    norm.includes('campo') ||
    norm.includes('paroqu')
  ) {
    return 'Administrador Municipal';
  }
  if (norm.includes('subcongreg') || norm.includes('congreg')) {
    return 'Pastor / Dirigente Local';
  }
  if (norm.includes('sede') && !norm.includes('sub')) {
    return 'Pastor / Dirigente Local';
  }
  if (
    norm.includes('filial') ||
    norm.includes('igreja') ||
    norm.includes('templo') ||
    norm.includes('capela') ||
    norm.includes('ponto') ||
    norm.includes('celula') ||
    norm.includes('nucleo') ||
    norm.includes('outro')
  ) {
    return 'Pastor / Dirigente Local';
  }
  return 'Pastor / Dirigente Local';
}

export function normalizeSystemRole(raw?: string): SystemUserRole {
  if (!raw) return 'Membro';
  const exact = PERMISSION_LEVELS.find((p) => p.role === raw);
  if (exact) return exact.role;

  switch (raw) {
    case 'Super Administrador':
      return 'Super Administrador da Plataforma';
    case 'Administrador Geral':
      return 'Administrador Geral da Organização';
    case 'Secretário(a)':
      return 'Secretário';
    case 'Tesoureiro(a)':
      return 'Tesoureiro';
    case 'Líder de Obreiros':
      return 'Pastor / Dirigente Local';
    default:
      return 'Membro';
  }
}

export function getPermissionDefinition(role?: string): PermissionLevelDefinition {
  const normalized = normalizeSystemRole(role);
  return (
    PERMISSION_LEVELS.find((p) => p.role === normalized) ??
    PERMISSION_LEVELS[PERMISSION_LEVELS.length - 1]
  );
}

export function buildDefaultCustomPermissions(role: SystemUserRole): UserAccessPermissions {
  const def = getPermissionDefinition(role);
  return {
    allowedSections: [...def.allowedSections.filter((s) => s !== 'super_admin' && s !== 'settings')],
    manageMembers: def.capabilities.manageMembers,
    readMembers: def.capabilities.readMembers,
    issueDeclarations: def.capabilities.issueDeclarations,
    manageBaptisms: def.capabilities.manageBaptisms,
    manageFinance: def.capabilities.manageFinance,
    readReports: def.capabilities.readReports,
    manageCongregations: def.capabilities.manageCongregations,
    manageDepartments: def.capabilities.manageDepartments,
    manageEbd: def.capabilities.manageEbd,
    managePastoral: def.capabilities.managePastoral,
    manageEvents: def.capabilities.manageEvents,
    manageCommunications: def.capabilities.manageCommunications,
  };
}

export function resolveEffectivePermissions(
  role: SystemUserRole,
  customPermissions?: UserAccessPermissions
): PermissionLevelDefinition {
  const base = getPermissionDefinition(role);
  if (base.level === 1 || !customPermissions) {
    return base;
  }

  const sanitizedSections = Array.isArray(customPermissions.allowedSections)
    ? customPermissions.allowedSections.filter((s): s is NavSection =>
        VALID_ORG_SECTION_SET.has(s as NavSection)
      )
    : base.allowedSections;

  const finalSections: NavSection[] =
    base.level === 2 && !sanitizedSections.includes('settings')
      ? [...sanitizedSections, 'settings']
      : sanitizedSections.length > 0
        ? sanitizedSections
        : ['overview'];

  return {
    ...base,
    allowedSections: finalSections,
    capabilities: {
      ...base.capabilities,
      manageMembers: customPermissions.manageMembers ?? base.capabilities.manageMembers,
      readMembers:
        customPermissions.readMembers ??
        (customPermissions.manageMembers || base.capabilities.readMembers),
      issueDeclarations: customPermissions.issueDeclarations ?? base.capabilities.issueDeclarations,
      manageBaptisms: customPermissions.manageBaptisms ?? base.capabilities.manageBaptisms,
      manageFinance: customPermissions.manageFinance ?? base.capabilities.manageFinance,
      readReports: customPermissions.readReports ?? base.capabilities.readReports,
      manageCongregations:
        customPermissions.manageCongregations ?? base.capabilities.manageCongregations,
      manageDepartments: customPermissions.manageDepartments ?? base.capabilities.manageDepartments,
      manageEbd: customPermissions.manageEbd ?? base.capabilities.manageEbd,
      managePastoral: customPermissions.managePastoral ?? base.capabilities.managePastoral,
      manageEvents: customPermissions.manageEvents ?? base.capabilities.manageEvents,
      manageCommunications:
        customPermissions.manageCommunications ?? base.capabilities.manageCommunications,
    },
  };
}

export function getAllowedNavSections(
  role: SystemUserRole,
  _supportAccessGranted = false,
  customPermissions?: UserAccessPermissions
): NavSection[] {
  const def = resolveEffectivePermissions(role, customPermissions);
  if (def.level === 1) {
    return ['super_admin'];
  }
  return def.allowedSections;
}
