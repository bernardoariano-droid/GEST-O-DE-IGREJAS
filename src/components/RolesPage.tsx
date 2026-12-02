import React, { useState, useMemo } from 'react';
import { ShieldCheck, ClipboardList } from 'lucide-react';
import {
  ChurchProfile,
  ChurchRole,
  Department,
  Member,
  OrganizationStructureConfig,
  WorkerSchedule,
} from '../types/church';
import { WorkersPage } from './WorkersPage';

interface RolesPageProps {
  profile: ChurchProfile;
  structure: OrganizationStructureConfig;
  departments: Department[];
  members: Member[];
  schedules: WorkerSchedule[];
  onUpdateMember: (member: Member) => void;
  onAddSchedule: (sch: WorkerSchedule) => void;
  onUpdateSchedule: (sch: WorkerSchedule) => void;
  onDeleteSchedule: (id: string) => void;
  openCreateTrigger: number;
  canManageRoles?: boolean;
}

export const RolesPage: React.FC<RolesPageProps> = ({
  profile,
  structure,
  departments,
  members,
  schedules,
  onUpdateMember,
  onAddSchedule,
  onUpdateSchedule,
  onDeleteSchedule,
  openCreateTrigger,
  canManageRoles = true,
}) => {
  const [activeTab, setActiveTab] = useState<'escala' | 'cargos'>('escala');

  const roleList = useMemo(() => {
    const combined = new Set<string>(structure.roles);
    for (const m of members) {
      if (m.role) combined.add(m.role);
    }
    return Array.from(combined);
  }, [structure.roles, members]);

  const roleGroups = useMemo(() => {
    return roleList.map((role) => ({
      role,
      members: members.filter((m) => m.role === role && m.status === 'Ativo'),
    }));
  }, [roleList, members]);

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-1">
          <button
            type="button"
            onClick={() => setActiveTab('escala')}
            className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'escala'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ClipboardList className="h-3.5 w-3.5" />
            Escala · {structure.workerTerm}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('cargos')}
            className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'cargos'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Cargos Configurados ({structure.roles.length})
          </button>
        </div>
      </div>

      {activeTab === 'escala' ? (
        <WorkersPage
          profile={profile}
          departments={departments}
          schedules={schedules}
          members={members}
          onAddSchedule={onAddSchedule}
          onUpdateSchedule={onUpdateSchedule}
          onDeleteSchedule={onDeleteSchedule}
          openCreateTrigger={openCreateTrigger}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {roleGroups.map((group) => (
            <div key={group.role} className="rounded-xl border border-slate-200 bg-white">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  {group.role}
                </h3>
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  {group.members.length} ativo(s)
                </span>
              </div>
              <div className="divide-y divide-slate-100">
                {group.members.length === 0 ? (
                  <p className="px-5 py-4 text-xs text-slate-400">
                    Nenhum membro atribuído a este cargo.
                  </p>
                ) : (
                  group.members.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between gap-3 px-5 py-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-slate-900 truncate">{m.fullName}</p>
                        <p className="text-slate-500 truncate">
                          {m.neighborhood} · {m.phone}
                        </p>
                      </div>
                      {canManageRoles ? (
                        <select
                          value={m.role}
                          onChange={(e) =>
                            onUpdateMember({ ...m, role: e.target.value as ChurchRole })
                          }
                          aria-label={`Alterar cargo de ${m.fullName}`}
                          className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-700 focus:border-[#1666F5] focus:outline-none"
                        >
                          {roleList.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 whitespace-nowrap">
                          {m.role}
                        </span>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
