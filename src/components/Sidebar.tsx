import React from 'react';
import {
  LayoutDashboard,
  Users,
  Droplets,
  ShieldCheck,
  Building2,
  Layers,
  CalendarDays,
  HeartHandshake,
  Wallet,
  FileText,
  Megaphone,
  Settings,
  X,
  Plus,
  Crown,
  Heart,
  Lock,
} from 'lucide-react';
import {
  AuthenticatedSession,
  ChurchProfile,
} from '../types/church';
import { BrandLogoMark, ChurchSilhouette } from './BrandMark';

export type NavSection =
  | 'super_admin'
  | 'overview'
  | 'members'
  | 'baptisms'
  | 'roles'
  | 'congregations'
  | 'departments'
  | 'events'
  | 'pastoral'
  | 'finance'
  | 'reports'
  | 'communications'
  | 'settings';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  authSession: AuthenticatedSession;
  allowedSections: NavSection[];
  profile: ChurchProfile;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: {
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'overview', label: 'Painel principal', icon: LayoutDashboard },
  { id: 'members', label: 'Membros', icon: Users },
  { id: 'baptisms', label: 'Baptismos', icon: Droplets },
  { id: 'roles', label: 'Cargos e responsabilidades', icon: ShieldCheck },
  { id: 'congregations', label: 'Congregações e filiais', icon: Building2 },
  { id: 'departments', label: 'Departamentos', icon: Layers },
  { id: 'events', label: 'Cultos e actividades', icon: CalendarDays },
  { id: 'pastoral', label: 'Acompanhamento pastoral', icon: HeartHandshake },
  { id: 'finance', label: 'Finanças', icon: Wallet },
  { id: 'reports', label: 'Documentos e relatórios', icon: FileText },
  { id: 'communications', label: 'Comunicações', icon: Megaphone },
  { id: 'settings', label: 'Configurações e utilizadores', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onSelectSection,
  authSession,
  allowedSections,
  profile,
  mobileOpen,
  onCloseMobile,
}) => {
  const handleNav = (id: NavSection) => {
    onSelectSection(id);
    onCloseMobile();
  };

  const isSuperAdmin = authSession.permissionLevel === 1;
  const visibleNavItems = NAV_ITEMS.filter((item) => allowedSections.includes(item.id));

  const scopeLabel =
    authSession.permissionLevel === 4 && authSession.provinceScope
      ? `Província: ${authSession.provinceScope}`
      : authSession.permissionLevel === 5 && authSession.municipalityScope
      ? `Município: ${authSession.municipalityScope}`
      : authSession.permissionLevel === 9 && authSession.departmentScope
      ? `Dept.: ${authSession.departmentScope}`
      : authSession.permissionLevel === 10
      ? 'Escola Bíblica Dominical'
      : authSession.congregation
      ? authSession.congregation
      : `${profile.organizationType} · ${profile.province}`;

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-[1px] lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 flex w-[276px] flex-col overflow-hidden bg-gradient-to-b from-[#0A2760] via-[#092256] to-[#06183D] text-white transition-transform duration-200 ease-out lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Top Brand Area */}
        <div className="relative flex flex-col items-center border-b border-white/10 px-5 pt-6 pb-4 text-center">
          <button
            type="button"
            onClick={onCloseMobile}
            className="absolute right-3 top-3 rounded-lg p-1.5 text-blue-200 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Fechar menu"
          >
            <X className="h-4 w-4" />
          </button>

          <BrandLogoMark className="h-10 w-10 text-white" />
          <span className="mt-2 font-display text-lg font-bold tracking-wide text-white">
            ECLESIAGEST
          </span>
          <span className="mt-0.5 text-[11px] font-medium text-blue-200/75">
            Gerir. Conectar. Servir.
          </span>
        </div>

        {/* Context Banner (Strictly isolated per profile) */}
        <div className="border-b border-white/10 px-4 py-3 space-y-0.5">
          {isSuperAdmin ? (
            <>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-blue-200/65">
                Plataforma EclesiaGest
              </p>
              <p className="text-xs font-semibold text-white truncate">
                Administração Técnica Global
              </p>
              <p className="text-[11px] text-blue-200/75 truncate">
                Acesso exclusivo ao Painel Super Admin
              </p>
            </>
          ) : (
            <>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-blue-200/65">
                Organização Ativa
              </p>
              <p className="text-xs font-semibold text-white truncate">{profile.name}</p>
              <p className="text-[11px] text-blue-200/75 truncate">{scopeLabel}</p>
            </>
          )}
        </div>

        <nav className="relative z-10 flex-1 overflow-y-auto px-3 py-4" aria-label="Navegação principal">
          {allowedSections.includes('super_admin') && (
            <div className="mb-4 pb-3 border-b border-white/10">
              <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-blue-200/60">
                Super Administração
              </p>
              <button
                type="button"
                onClick={() => handleNav('super_admin')}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-[13px] font-medium transition-colors whitespace-nowrap ${
                  activeSection === 'super_admin'
                    ? 'bg-[#1666F5] text-white shadow-sm'
                    : 'text-blue-100/85 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Crown
                  className={`h-4 w-4 shrink-0 ${
                    activeSection === 'super_admin' ? 'text-amber-300' : 'text-amber-400'
                  }`}
                />
                <span className="truncate">Painel Super Admin</span>
              </button>
            </div>
          )}

          {visibleNavItems.length > 0 ? (
            <>
              <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-blue-200/60">
                {authSession.permissionLevel === 11 ? 'Portal do Membro' : 'Administração'}
              </p>
              <div className="space-y-0.5">
                {visibleNavItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeSection === item.id;
                  const label =
                    item.id === 'overview' && authSession.permissionLevel === 11
                      ? 'Meu Cartão & Perfil'
                      : item.id === 'departments' && authSession.permissionLevel === 10
                      ? 'Escola Bíblica (EBD)'
                      : item.label;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNav(item.id)}
                      className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-[13px] font-medium transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-[#1666F5] text-white shadow-sm'
                          : 'text-blue-100/80 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          isActive ? 'text-white' : 'text-blue-200/75'
                        }`}
                      />
                      <span className="truncate">{label}</span>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="mx-1 rounded-xl border border-white/15 bg-white/5 p-3.5 text-xs leading-relaxed text-blue-100/85">
              <div className="flex items-center gap-2 font-semibold text-white mb-1">
                <Lock className="h-3.5 w-3.5 text-amber-300 shrink-0" />
                <span>Privacidade Garantida</span>
              </div>
              <p className="text-[11px] text-blue-200/80">
                O Nível 1 gere apenas a plataforma, subscrições e suporte. Os dados privados das igrejas não são acedidos automaticamente.
              </p>
            </div>
          )}
        </nav>

        {/* Bottom Mission Box (Strictly single-profile session — no role switching inside app) */}
        <div className="relative z-10 px-4 pb-4 pt-2 space-y-2">
          <div className="rounded-xl border border-white/15 bg-white/5 px-3 py-3 text-center backdrop-blur-[2px]">
            <Heart className="mx-auto mb-1.5 h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            <p className="text-[11px] leading-snug text-blue-100/90">
              Juntos na missão
              <br />
              de fazer discípulos.
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#071A42]/90 px-3 py-2 text-center">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-blue-200/70">
              Nível {authSession.permissionLevel} · Acesso Exclusivo
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-white truncate">
              {authSession.permissionRole}
            </p>
          </div>
        </div>

        {/* Wireframe church silhouette at the bottom */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 text-blue-300/20">
          <ChurchSilhouette className="h-24 w-full" />
        </div>
      </aside>
    </>
  );
};
