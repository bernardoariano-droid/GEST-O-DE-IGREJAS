import { SystemUserRole } from '../types/church';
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

export function getAllowedNavSections(
  role: SystemUserRole,
  _supportAccessGranted = false
): NavSection[] {
  const def = getPermissionDefinition(role);
  if (def.level === 1) {
    return ['super_admin'];
  }
  return def.allowedSections;
}
