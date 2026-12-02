import React, { useMemo, useState } from 'react';
import {
  Bell,
  Building2,
  CalendarDays,
  ChevronDown,
  LogOut,
  Menu,
  Plus,
  Search,
  Users,
} from 'lucide-react';
import {
  AuthenticatedSession,
  ChurchNotice,
  ChurchStoreData,
} from '../types/church';
import { NavSection } from './Sidebar';

interface TopBarProps {
  activeSection: NavSection;
  activeOrg: ChurchStoreData;
  organizations: ChurchStoreData[];
  authSession: AuthenticatedSession;
  allowedSections: NavSection[];
  canTriggerPrimaryAction: boolean;
  notices: ChurchNotice[];
  pendingTasksCount: number;
  onOpenMobileMenu: () => void;
  onPrimaryAction: () => void;
  onSelectSection: (section: NavSection) => void;
  onSwitchOrg: (orgId: string) => void;
  onLogout: () => void;
}

const SECTION_META: Record<NavSection, { title: string; cta: string | null }> = {
  super_admin: { title: 'Painel do Super Administrador', cta: 'Cadastrar Organização' },
  overview: { title: 'Painel principal', cta: 'Registar Contribuição' },
  members: { title: 'Membros', cta: 'Novo Membro' },
  baptisms: { title: 'Baptismos', cta: 'Registar Baptismo' },
  roles: { title: 'Cargos e responsabilidades', cta: 'Escalar Obreiro' },
  congregations: { title: 'Congregações e filiais', cta: 'Nova Congregação' },
  departments: { title: 'Departamentos', cta: 'Novo Departamento' },
  events: { title: 'Cultos e actividades', cta: 'Registar Actividade' },
  pastoral: { title: 'Acompanhamento pastoral', cta: 'Novo Atendimento' },
  finance: { title: 'Finanças', cta: 'Novo Lançamento' },
  reports: { title: 'Documentos e relatórios', cta: 'Imprimir Documento' },
  communications: { title: 'Comunicações', cta: 'Novo Comunicado' },
  settings: { title: 'Configurações e utilizadores', cta: 'Novo Utilizador' },
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AD';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const TopBar: React.FC<TopBarProps> = ({
  activeSection,
  activeOrg,
  organizations,
  authSession,
  allowedSections,
  canTriggerPrimaryAction,
  notices,
  pendingTasksCount,
  onOpenMobileMenu,
  onPrimaryAction,
  onSelectSection,
  onSwitchOrg,
  onLogout,
}) => {
  const meta = SECTION_META[activeSection];
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const isSuperAdmin = authSession.permissionLevel === 1;

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];

    const items: {
      id: string;
      label: string;
      sub: string;
      kind: 'org' | 'member' | 'event';
      onClick: () => void;
    }[] = [];

    if (allowedSections.includes('super_admin')) {
      organizations
        .filter((o) => o.profile.name.toLowerCase().includes(q))
        .slice(0, 4)
        .forEach((o) =>
          items.push({
            id: `org-${o.id}`,
            label: o.profile.name,
            sub: `${o.profile.organizationType} · ${o.profile.province}`,
            kind: 'org',
            onClick: () => {
              onSwitchOrg(o.id);
              onSelectSection('super_admin');
              setSearchQuery('');
            },
          })
        );
    }

    if (allowedSections.includes('members')) {
      activeOrg.members
        .filter((m) => m.fullName.toLowerCase().includes(q))
        .slice(0, 4)
        .forEach((m) =>
          items.push({
            id: `mem-${m.id}`,
            label: m.fullName,
            sub: `${m.role} · ${m.baptismStatus}`,
            kind: 'member',
            onClick: () => {
              onSelectSection('members');
              setSearchQuery('');
            },
          })
        );
    }

    if (allowedSections.includes('events')) {
      activeOrg.events
        .filter((e) => e.title.toLowerCase().includes(q))
        .slice(0, 3)
        .forEach((e) =>
          items.push({
            id: `evt-${e.id}`,
            label: e.title,
            sub: `${e.type} · ${e.date}`,
            kind: 'event',
            onClick: () => {
              onSelectSection('events');
              setSearchQuery('');
            },
          })
        );
    }

    return items.slice(0, 7);
  }, [searchQuery, allowedSections, organizations, activeOrg, onSwitchOrg, onSelectSection]);

  const badgeCount = isSuperAdmin
    ? 0
    : Math.max(notices.length > 0 ? notices.length : 0, pendingTasksCount);

  const displayName = authSession.userName || activeOrg.profile.pastorName;
  const displayRole = `Nível ${authSession.permissionLevel} · ${authSession.permissionRole}`;

  const ctaLabel =
    activeSection === 'departments' && authSession.permissionLevel === 10
      ? 'Nova Turma EBD'
      : meta.cta;

  return (
    <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200/80 bg-white px-4 sm:px-6 lg:px-8">
      <div className="flex flex-1 items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 hover:text-[#0F2347] lg:hidden"
          aria-label="Abrir menu de navegação"
        >
          <Menu className="h-5 w-5" />
        </button>

        {/* Search Input */}
        <div className="relative w-full max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Pesquisar..."
            aria-label="Pesquisar no sistema"
            className="w-full rounded-xl bg-[#EFF3FA] py-2 pl-10 pr-4 text-sm text-[#0F2347] placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1666F5]/25"
          />

          {searchResults.length > 0 && (
            <div className="absolute left-0 right-0 top-12 z-50 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg">
              {searchResults.map((res) => (
                <button
                  key={res.id}
                  type="button"
                  onClick={res.onClick}
                  className="flex w-full items-center gap-3 px-3.5 py-2 text-left hover:bg-[#F4F7FC]"
                >
                  {res.kind === 'org' && <Building2 className="h-4 w-4 shrink-0 text-[#1666F5]" />}
                  {res.kind === 'member' && <Users className="h-4 w-4 shrink-0 text-[#00A884]" />}
                  {res.kind === 'event' && (
                    <CalendarDays className="h-4 w-4 shrink-0 text-[#7B42F6]" />
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#0F2347] truncate">{res.label}</p>
                    <p className="text-[11px] text-slate-500 truncate">{res.sub}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Current section indicator on larger screens */}
        {activeSection !== 'overview' && (
          <div className="hidden xl:flex items-center gap-2 text-xs text-slate-400 pl-2">
            <span>/</span>
            <span className="font-semibold text-[#0F2347] truncate">{meta.title}</span>
          </div>
        )}
      </div>

      {/* Right Action Controls */}
      <div className="flex items-center gap-3 shrink-0">
        {ctaLabel && canTriggerPrimaryAction && (
          <button
            type="button"
            onClick={onPrimaryAction}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-[#1666F5] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#0F54D6] whitespace-nowrap shrink-0"
          >
            {activeSection !== 'reports' && <Plus className="h-3.5 w-3.5 shrink-0" />}
            <span>{ctaLabel}</span>
          </button>
        )}

        {/* Notifications Bell */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((v) => !v);
              setProfileMenuOpen(false);
            }}
            className="relative rounded-xl p-2 text-slate-600 hover:bg-[#EFF3FA] hover:text-[#0F2347]"
            aria-label="Notificações"
          >
            <Bell className="h-5 w-5" />
            {badgeCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white tabular-nums">
                {badgeCount > 9 ? '9+' : badgeCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 top-12 z-50 w-72 rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <p className="text-xs font-semibold text-[#0F2347]">Avisos & Pendências</p>
                {allowedSections.includes('communications') && (
                  <button
                    type="button"
                    onClick={() => {
                      onSelectSection('communications');
                      setNotifOpen(false);
                    }}
                    className="text-[11px] font-medium text-[#1666F5] hover:underline"
                  >
                    Ver mural
                  </button>
                )}
              </div>
              <div className="mt-2 space-y-2 max-h-60 overflow-y-auto">
                {isSuperAdmin ? (
                  <p className="py-3 text-center text-xs text-slate-500">
                    Os avisos internos das igrejas permanecem privados.
                  </p>
                ) : notices.length === 0 ? (
                  <p className="py-3 text-center text-xs text-slate-400">
                    Sem novos avisos publicados.
                  </p>
                ) : (
                  notices.slice(0, 3).map((n) => (
                    <div key={n.id} className="rounded-lg bg-[#F4F7FC] p-2.5">
                      <p className="text-xs font-semibold text-[#0F2347] truncate">{n.title}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500 truncate">
                        {n.audience} · {n.channel}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Avatar & Profile Menu */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileMenuOpen((v) => !v);
              setNotifOpen(false);
            }}
            className="flex items-center gap-2.5 rounded-xl py-1 pl-1 pr-2 hover:bg-[#EFF3FA]"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#0F62FE] to-[#092256] text-xs font-bold text-white">
              {getInitials(displayName)}
            </div>
            <div className="hidden md:block text-left leading-tight">
              <p className="text-xs font-semibold text-[#0F2347] max-w-[165px] truncate">
                {displayName}
              </p>
              <p className="text-[11px] text-slate-500 max-w-[165px] truncate">{displayRole}</p>
            </div>
            <ChevronDown className="hidden md:block h-3.5 w-3.5 text-slate-400" />
          </button>

          {profileMenuOpen && (
            <div className="absolute right-0 top-12 z-50 w-64 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg">
              <div className="border-b border-slate-100 px-4 py-2">
                <p className="text-xs font-semibold text-[#0F2347] truncate">{displayName}</p>
                <p className="text-[11px] font-medium text-[#1666F5] truncate">{displayRole}</p>
                <p className="font-mono text-[11px] text-slate-500 truncate">
                  {authSession.userEmail}
                </p>
              </div>
              {allowedSections.includes('settings') && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectSection('settings');
                    setProfileMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2 px-4 py-2 text-left text-xs text-slate-700 hover:bg-[#F4F7FC]"
                >
                  Configurações e utilizadores
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false);
                  onLogout();
                }}
                className="flex w-full items-center gap-2 px-4 py-2 text-left text-xs font-medium text-red-600 hover:bg-red-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                Terminar Sessão
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
