import React from 'react';
import { RotateCcw, ShieldCheck } from 'lucide-react';
import { SystemUserRole, UserAccessPermissions } from '../types/church';
import {
  ORG_ACCESS_SECTION_OPTIONS,
  buildDefaultCustomPermissions,
} from '../utils/permissions';
import { NavSection } from './Sidebar';

interface UserAccessPermissionsEditorProps {
  role: SystemUserRole;
  value: UserAccessPermissions;
  onChange: (next: UserAccessPermissions) => void;
  title?: string;
}

type CapabilityKey = Exclude<keyof UserAccessPermissions, 'allowedSections'>;

const CAPABILITY_OPTIONS: {
  key: CapabilityKey;
  label: string;
  requiresSection?: NavSection;
}[] = [
  { key: 'readMembers', label: 'Consultar Lista de Fiéis', requiresSection: 'members' },
  { key: 'manageMembers', label: 'Cadastrar & Editar Fiéis', requiresSection: 'members' },
  { key: 'issueDeclarations', label: 'Emitir Declarações Oficiais', requiresSection: 'members' },
  { key: 'manageBaptisms', label: 'Registar Baptismos', requiresSection: 'baptisms' },
  { key: 'manageCongregations', label: 'Gerir Congregações / Filiais', requiresSection: 'congregations' },
  { key: 'manageDepartments', label: 'Gerir Departamentos', requiresSection: 'departments' },
  { key: 'manageEbd', label: 'Gerir Escola Bíblica (EBD)', requiresSection: 'departments' },
  { key: 'manageEvents', label: 'Gerir Cultos & Eventos', requiresSection: 'events' },
  { key: 'managePastoral', label: 'Registar Ação Pastoral', requiresSection: 'pastoral' },
  { key: 'manageFinance', label: 'Lançar & Gerir Finanças', requiresSection: 'finance' },
  { key: 'readReports', label: 'Aceder a Relatórios', requiresSection: 'reports' },
  { key: 'manageCommunications', label: 'Publicar Comunicados', requiresSection: 'communications' },
];

export const UserAccessPermissionsEditor: React.FC<UserAccessPermissionsEditorProps> = ({
  role,
  value,
  onChange,
  title = 'Permissões & Módulos de Acesso (Definido pelo Administrador)',
}) => {
  const toggleSection = (sectionId: NavSection) => {
    const exists = value.allowedSections.includes(sectionId);
    let nextSections = exists
      ? value.allowedSections.filter((s) => s !== sectionId)
      : [...value.allowedSections, sectionId];

    if (nextSections.length === 0) {
      nextSections = ['overview'];
    }

    const next: UserAccessPermissions = {
      ...value,
      allowedSections: nextSections,
    };

    if (exists) {
      if (sectionId === 'members') {
        next.readMembers = false;
        next.manageMembers = false;
        next.issueDeclarations = false;
      } else if (sectionId === 'baptisms') {
        next.manageBaptisms = false;
      } else if (sectionId === 'congregations') {
        next.manageCongregations = false;
      } else if (sectionId === 'departments') {
        next.manageDepartments = false;
        next.manageEbd = false;
      } else if (sectionId === 'events') {
        next.manageEvents = false;
      } else if (sectionId === 'pastoral') {
        next.managePastoral = false;
      } else if (sectionId === 'finance') {
        next.manageFinance = false;
      } else if (sectionId === 'reports') {
        next.readReports = false;
      } else if (sectionId === 'communications') {
        next.manageCommunications = false;
      }
    }

    onChange(next);
  };

  const toggleCapability = (key: CapabilityKey, requiresSection?: NavSection) => {
    const nextVal = !Boolean(value[key]);
    let nextSections = [...value.allowedSections];
    if (nextVal && requiresSection && !nextSections.includes(requiresSection)) {
      nextSections.push(requiresSection);
    }

    const next: UserAccessPermissions = {
      ...value,
      allowedSections: nextSections,
      [key]: nextVal,
    };

    if (key === 'manageMembers' && nextVal) {
      next.readMembers = true;
    }

    onChange(next);
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[#1666F5]" />
          <span className="text-xs font-semibold text-[#0F2347]">{title}</span>
        </div>
        <button
          type="button"
          onClick={() => onChange(buildDefaultCustomPermissions(role))}
          className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
        >
          <RotateCcw className="h-3 w-3" />
          Restaurar padrão do perfil
        </button>
      </div>

      <div>
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
          Painéis / Módulos Visíveis ({value.allowedSections.length})
        </p>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
          {ORG_ACCESS_SECTION_OPTIONS.map((sec) => {
            const checked = value.allowedSections.includes(sec.id);
            return (
              <label
                key={sec.id}
                className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] transition-colors ${
                  checked
                    ? 'border-blue-200 bg-blue-50/70 font-medium text-[#0F2347]'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleSection(sec.id)}
                  className="rounded border-slate-300 text-[#1666F5] focus:ring-[#1666F5]"
                />
                <span className="truncate">{sec.label}</span>
              </label>
            );
          })}
        </div>
      </div>

      <div>
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
          Acções & Permissões Operacionais
        </p>
        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {CAPABILITY_OPTIONS.map((cap) => {
            const checked = Boolean(value[cap.key]);
            return (
              <label
                key={cap.key}
                className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] transition-colors ${
                  checked
                    ? 'border-emerald-200 bg-emerald-50/60 font-medium text-emerald-950'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleCapability(cap.key, cap.requiresSection)}
                  className="rounded border-slate-300 text-[#137A3D] focus:ring-[#137A3D]"
                />
                <span className="truncate">{cap.label}</span>
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
};
