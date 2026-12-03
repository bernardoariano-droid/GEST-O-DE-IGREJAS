import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUp,
  BarChart3,
  BookOpen,
  Building2,
  Calendar,
  CalendarDays,
  ChevronRight,
  CircleDollarSign,
  CreditCard,
  FileDown,
  HandHeart,
  Layers,
  MapPin,
  Megaphone,
  Phone,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  AuthenticatedSession,
  ChurchEvent,
  ChurchNotice,
  ChurchProfile,
  Congregation,
  EbdClass,
  FinancialTransaction,
  Member,
  WorkerSchedule,
} from '../types/church';
import {
  formatDateAO,
  formatKz,
  formatKzCompact,
  formatMonthShortAO,
  formatMonthYearAO,
  getMonthKey,
} from '../utils/formatters';
import { getPermissionDefinition } from '../utils/permissions';
import { NavSection } from './Sidebar';
import { ChurchMiniThumb } from './BrandMark';
import { BaptismCardModal } from './BaptismCardModal';

interface OverviewPageProps {
  profile: ChurchProfile;
  members: Member[];
  transactions: FinancialTransaction[];
  events: ChurchEvent[];
  schedules: WorkerSchedule[];
  congregations: Congregation[];
  ebdClasses: EbdClass[];
  notices: ChurchNotice[];
  authSession: AuthenticatedSession;
  allowedSections: NavSection[];
  onNavigate: (section: NavSection) => void;
}

const CardWave: React.FC = () => (
  <svg
    viewBox="0 0 320 60"
    preserveAspectRatio="none"
    className="pointer-events-none absolute inset-x-0 bottom-0 h-10 w-full opacity-20"
    aria-hidden="true"
  >
    <path
      d="M0 35C55 12 105 55 170 28C230 3 275 42 320 18V60H0V35Z"
      fill="white"
    />
    <path
      d="M0 44C75 26 140 58 215 32C265 16 295 36 320 26"
      stroke="white"
      strokeWidth="2"
      fill="none"
    />
  </svg>
);

export const OverviewPage: React.FC<OverviewPageProps> = ({
  profile,
  members,
  transactions,
  events,
  congregations,
  ebdClasses,
  notices,
  authSession,
  allowedSections,
  onNavigate,
}) => {
  const [periodFilter, setPeriodFilter] = useState<'month' | '6months' | 'all'>('month');
  const [selectedCongregation, setSelectedCongregation] = useState<string>('Todas');
  const [hoveredMonthIdx, setHoveredMonthIdx] = useState<number | null>(null);
  const [baptismCardOpen, setBaptismCardOpen] = useState(false);

  const permDef = useMemo(
    () => getPermissionDefinition(authSession.permissionRole),
    [authSession.permissionRole]
  );

  const canSeeFinances =
    permDef.capabilities.manageFinance || permDef.level === 3;

  const currentMonthKey = useMemo(() => {
    const sorted = [...transactions].sort((a, b) => b.date.localeCompare(a.date));
    return sorted[0] ? getMonthKey(sorted[0].date) : new Date().toISOString().slice(0, 7);
  }, [transactions]);

  const scopedMembers = useMemo(() => {
    let list = members.filter((m) => m.status === 'Ativo');
    if (authSession.permissionLevel === 4 && authSession.provinceScope) {
      const provMatch = list.filter(
        (m) => m.province.toLowerCase() === authSession.provinceScope?.toLowerCase()
      );
      if (provMatch.length > 0) list = provMatch;
    } else if (authSession.permissionLevel === 5 && authSession.municipalityScope) {
      const munMatch = list.filter((m) =>
        m.municipality.toLowerCase().includes(authSession.municipalityScope!.toLowerCase())
      );
      if (munMatch.length > 0) list = munMatch;
    }
    if (selectedCongregation !== 'Todas') {
      list = list.filter((m) => m.congregationName === selectedCongregation);
    }
    return list;
  }, [members, selectedCongregation, authSession]);

  const scopedCongregations = useMemo(() => {
    if (authSession.permissionLevel === 4 && authSession.provinceScope) {
      const match = congregations.filter(
        (c) => c.province.toLowerCase() === authSession.provinceScope?.toLowerCase()
      );
      return match.length > 0 ? match : congregations;
    }
    if (authSession.permissionLevel === 5 && authSession.municipalityScope) {
      const match = congregations.filter((c) =>
        c.municipality.toLowerCase().includes(authSession.municipalityScope!.toLowerCase())
      );
      return match.length > 0 ? match : congregations;
    }
    return congregations;
  }, [congregations, authSession]);

  const memberStats = useMemo(() => {
    const baptized = scopedMembers.filter((m) => m.baptismStatus === 'Batizado').length;
    const preparing = scopedMembers.filter((m) => m.baptismStatus === 'Em Preparação').length;
    const notBaptized = scopedMembers.filter((m) => m.baptismStatus === 'Não Batizado').length;
    const baptizedPct =
      scopedMembers.length > 0 ? Math.round((baptized / scopedMembers.length) * 100) : 0;
    return {
      total: scopedMembers.length,
      baptized,
      preparing,
      notBaptized,
      baptizedPct,
    };
  }, [scopedMembers]);

  const filteredTransactions = useMemo(() => {
    if (periodFilter === 'month') {
      return transactions.filter((t) => getMonthKey(t.date) === currentMonthKey);
    }
    if (periodFilter === '6months') {
      const sortedMonths = Array.from(new Set(transactions.map((t) => getMonthKey(t.date))))
        .sort()
        .slice(-6);
      const set = new Set(sortedMonths);
      return transactions.filter((t) => set.has(getMonthKey(t.date)));
    }
    return transactions;
  }, [transactions, periodFilter, currentMonthKey]);

  const financeSummary = useMemo(() => {
    const income = filteredTransactions
      .filter((t) => t.type === 'Entrada')
      .reduce((acc, t) => acc + t.amount, 0);
    const tithes = filteredTransactions
      .filter((t) => t.type === 'Entrada' && t.category === 'Dízimo')
      .reduce((acc, t) => acc + t.amount, 0);
    const offerings = filteredTransactions
      .filter((t) => t.type === 'Entrada' && t.category !== 'Dízimo')
      .reduce((acc, t) => acc + t.amount, 0);
    const expenses = filteredTransactions
      .filter((t) => t.type === 'Saída')
      .reduce((acc, t) => acc + t.amount, 0);
    return {
      income,
      tithes,
      offerings,
      expenses,
      balance: income - expenses,
    };
  }, [filteredTransactions]);

  const eventsSummary = useMemo(() => {
    const done = events.filter((e) => e.status === 'Realizado').length;
    const scheduled = events.filter((e) => e.status === 'Agendado').length;
    const totalAttendance = events.reduce(
      (acc, e) => acc + e.attendanceAdults + e.attendanceChildren,
      0
    );
    return { total: events.length, done, scheduled, totalAttendance };
  }, [events]);

  const ebdSummary = useMemo(() => {
    const active = ebdClasses.filter((c) => c.status === 'Ativa').length;
    const enrolled = ebdClasses.reduce((acc, c) => acc + c.enrolledCount, 0);
    const lastAttendance = ebdClasses.reduce((acc, c) => acc + c.lastAttendanceCount, 0);
    return { active, enrolled, lastAttendance };
  }, [ebdClasses]);

  const monthlySeries = useMemo(() => {
    const map = new Map<string, { income: number; expenses: number; attendance: number }>();
    for (const t of transactions) {
      const mk = getMonthKey(t.date);
      const curr = map.get(mk) ?? { income: 0, expenses: 0, attendance: 0 };
      if (t.type === 'Entrada') curr.income += t.amount;
      else curr.expenses += t.amount;
      map.set(mk, curr);
    }
    for (const e of events) {
      const mk = getMonthKey(e.date);
      const curr = map.get(mk) ?? { income: 0, expenses: 0, attendance: 0 };
      curr.attendance += e.attendanceAdults + e.attendanceChildren;
      map.set(mk, curr);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([month, vals]) => ({ month, ...vals }));
  }, [transactions, events]);

  const maxChartValue = useMemo(() => {
    const maxVal = Math.max(100_000, ...monthlySeries.flatMap((m) => [m.income, m.expenses]));
    return Math.ceil(maxVal / 100_000) * 100_000;
  }, [monthlySeries]);

  const activePointIdx =
    hoveredMonthIdx !== null
      ? hoveredMonthIdx
      : monthlySeries.length > 0
      ? monthlySeries.length - 1
      : 0;

  const chartGeometry = useMemo(() => {
    const W = 560;
    const H = 195;
    const leftPad = 68;
    const rightPad = 24;
    const topPad = 22;
    const bottomPad = 32;
    const plotW = W - leftPad - rightPad;
    const plotH = H - topPad - bottomPad;

    const points = monthlySeries.map((item, i) => {
      const x =
        monthlySeries.length <= 1
          ? leftPad + plotW / 2
          : leftPad + (i / (monthlySeries.length - 1)) * plotW;
      const yIncome = topPad + plotH - (item.income / maxChartValue) * plotH;
      const yExpenses = topPad + plotH - (item.expenses / maxChartValue) * plotH;
      return { ...item, x, yIncome, yExpenses };
    });

    const buildSmoothPath = (coords: { x: number; y: number }[]) => {
      if (coords.length === 0) return '';
      if (coords.length === 1) return `M ${coords[0].x} ${coords[0].y}`;
      let d = `M ${coords[0].x} ${coords[0].y}`;
      for (let i = 0; i < coords.length - 1; i++) {
        const p0 = coords[i];
        const p1 = coords[i + 1];
        const cx = (p0.x + p1.x) / 2;
        d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
      }
      return d;
    };

    return {
      W,
      H,
      leftPad,
      rightPad,
      topPad,
      plotH,
      points,
      incomePath: buildSmoothPath(points.map((p) => ({ x: p.x, y: p.yIncome }))),
      expensesPath: buildSmoothPath(points.map((p) => ({ x: p.x, y: p.yExpenses }))),
    };
  }, [monthlySeries, maxChartValue]);

  const recentActivities = useMemo(() => {
    const items: {
      id: string;
      title: string;
      subtitle: string;
      date: string;
      tone: 'orange' | 'blue' | 'amber' | 'purple';
      target: NavSection;
    }[] = [];

    if (allowedSections.includes('members')) {
      const latestMember = [...members].sort((a, b) =>
        b.memberSince.localeCompare(a.memberSince)
      )[0];
      if (latestMember) {
        items.push({
          id: `act-mem-${latestMember.id}`,
          title: 'Novo membro registado',
          subtitle: `${latestMember.fullName} · ${formatDateAO(latestMember.memberSince)}`,
          date: latestMember.memberSince,
          tone: 'orange',
          target: 'members',
        });
      }
    }

    if (allowedSections.includes('events')) {
      const latestEvent = [...events].sort((a, b) => b.date.localeCompare(a.date))[0];
      if (latestEvent) {
        items.push({
          id: `act-evt-${latestEvent.id}`,
          title:
            latestEvent.status === 'Agendado' ? 'Evento agendado' : 'Culto / Actividade registada',
          subtitle: `${latestEvent.title} · ${formatDateAO(latestEvent.date)}`,
          date: latestEvent.date,
          tone: 'blue',
          target: 'events',
        });
      }
    }

    if (allowedSections.includes('finance') && canSeeFinances) {
      const latestIncome = [...transactions]
        .filter((t) => t.type === 'Entrada')
        .sort((a, b) => b.date.localeCompare(a.date))[0];
      if (latestIncome) {
        items.push({
          id: `act-trx-${latestIncome.id}`,
          title: `${latestIncome.category} registada`,
          subtitle: `${formatKz(latestIncome.amount)} · ${formatDateAO(latestIncome.date)}`,
          date: latestIncome.date,
          tone: 'amber',
          target: 'finance',
        });
      }
    }

    if (allowedSections.includes('departments')) {
      const latestEbd = ebdClasses[0];
      if (latestEbd) {
        items.push({
          id: `act-ebd-${latestEbd.id}`,
          title: 'Aula EBD registada',
          subtitle: `${latestEbd.name} · ${latestEbd.lastAttendanceCount} presentes`,
          date: latestEbd.lastLessonDate,
          tone: 'purple',
          target: 'departments',
        });
      }
    }

    if (allowedSections.includes('reports') && canSeeFinances) {
      items.push({
        id: 'act-rep',
        title: 'Relatório mensal disponível',
        subtitle: `${formatMonthYearAO(currentMonthKey)} · Balancete em Kz`,
        date: currentMonthKey,
        tone: 'purple',
        target: 'reports',
      });
    }

    return items.slice(0, 4);
  }, [
    members,
    events,
    transactions,
    ebdClasses,
    currentMonthKey,
    allowedSections,
    canSeeFinances,
  ]);

  const linkedMember = useMemo(() => {
    if (authSession.memberId) {
      const exact = members.find((m) => m.id === authSession.memberId);
      if (exact) return exact;
    }
    const byName = members.find(
      (m) => m.fullName.trim().toLowerCase() === authSession.userName.trim().toLowerCase()
    );
    return byName ?? members[0];
  }, [members, authSession.memberId, authSession.userName]);

  // NÍVEL 11 — PORTAL PESSOAL DO MEMBRO (Cartão Digital + Perfil + Actividades + Comunicados)
  if (authSession.permissionLevel === 11) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F2347]">
              Portal do Membro
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {profile.name} · Consulta do cartão digital, informações pessoais e agenda autorizada.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-[#1666F5]">
            <UserCheck className="h-3.5 w-3.5" />
            Nível 11 — Membro
          </span>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Cartão Digital de Membro */}
          <div className="lg:col-span-5">
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#061A40] via-[#0B2D6D] to-[#1353C7] p-6 text-white shadow-lg">
              <div className="flex items-start justify-between gap-3 border-b border-white/15 pb-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-200">
                    Cartão Digital de Membro
                  </p>
                  <h2 className="mt-1 font-display text-lg font-bold text-white">
                    {profile.name}
                  </h2>
                  <p className="text-xs text-blue-100/80">{profile.organizationType}</p>
                </div>
                <CreditCard className="h-7 w-7 shrink-0 text-amber-300" />
              </div>

              {linkedMember ? (
                <div className="mt-5 space-y-4">
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-white/15 font-display text-lg font-bold text-white border border-white/20">
                      {linkedMember.fullName
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((p) => p[0])
                        .join('')
                        .toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="font-display text-lg font-bold text-white truncate">
                        {linkedMember.fullName}
                      </p>
                      <p className="text-xs text-amber-200 font-medium">
                        {linkedMember.role} · {linkedMember.memberCategory || 'Membro Efetivo'}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 rounded-xl bg-white/10 p-3.5 text-xs">
                    <div>
                      <p className="text-blue-200/80 text-[11px]">Código do Membro</p>
                      <p className="mt-0.5 font-mono font-semibold text-white tabular-nums">
                        {linkedMember.memberCode}
                      </p>
                    </div>
                    <div>
                      <p className="text-blue-200/80 text-[11px]">Estado de Baptismo</p>
                      <p className="mt-0.5 font-semibold text-emerald-300">
                        {linkedMember.baptismStatus}
                      </p>
                    </div>
                    <div>
                      <p className="text-blue-200/80 text-[11px]">Congregação</p>
                      <p className="mt-0.5 font-semibold text-white truncate">
                        {linkedMember.congregationName || profile.congregation}
                      </p>
                    </div>
                    <div>
                      <p className="text-blue-200/80 text-[11px]">Membro Desde</p>
                      <p className="mt-0.5 font-mono font-semibold text-white tabular-nums">
                        {formatDateAO(linkedMember.memberSince)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-blue-100/80">
                    <span>
                      {profile.province} · {profile.municipality}
                    </span>
                    <span className="font-semibold text-white">Situação: {linkedMember.status}</span>
                  </div>

                  {linkedMember.baptismStatus === 'Batizado' && (
                    <button
                      type="button"
                      onClick={() => setBaptismCardOpen(true)}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/15 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/25"
                    >
                      <FileDown className="h-3.5 w-3.5" />
                      Exportar Cartão de Baptismo (PDF)
                    </button>
                  )}
                </div>
              ) : (
                <div className="mt-5 text-sm text-blue-100">
                  Ficha pessoal vinculada a {authSession.userName} ({authSession.congregation}).
                </div>
              )}
            </div>
          </div>

          {/* Informações Pessoais */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs lg:col-span-7">
            <h2 className="font-display text-lg font-bold text-[#0F2347]">
              Informações Pessoais & Vínculo Eclesiástico
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Dados de consulta autorizados para o seu perfil. Caso necessite alterar informações,
              contacte a secretaria da sua congregação.
            </p>

            {linkedMember ? (
              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                  <p className="text-xs text-slate-500">Nome Completo</p>
                  <p className="mt-1 font-semibold text-[#0F2347]">{linkedMember.fullName}</p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                  <p className="text-xs text-slate-500 flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    Telefone
                  </p>
                  <p className="mt-1 font-mono font-semibold text-[#0F2347] tabular-nums">
                    {linkedMember.phone || '—'}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                  <p className="text-xs text-slate-500 flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    Residência
                  </p>
                  <p className="mt-1 font-semibold text-[#0F2347]">
                    {linkedMember.neighborhood}, {linkedMember.municipality} ({linkedMember.province})
                  </p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                  <p className="text-xs text-slate-500">Estado Civil & Data de Nascimento</p>
                  <p className="mt-1 font-semibold text-[#0F2347] tabular-nums">
                    {linkedMember.maritalStatus} · {formatDateAO(linkedMember.birthDate)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 sm:col-span-2">
                  <p className="text-xs text-slate-500">Registo de Baptismo</p>
                  <p className="mt-1 font-semibold text-[#0F2347]">
                    {linkedMember.baptismStatus}
                    {linkedMember.baptismDate ? ` em ${formatDateAO(linkedMember.baptismDate)}` : ''}
                    {linkedMember.baptismPlace ? ` · ${linkedMember.baptismPlace}` : ''}
                  </p>
                </div>
              </div>
            ) : (
              <p className="mt-4 text-sm text-slate-600">
                Conta de utilizador: <strong>{authSession.userName}</strong> ({authSession.userEmail})
              </p>
            )}
          </div>
        </div>

        {/* Cultos & Comunicados para o Membro */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#0F2347]">
                Cultos e Actividades Autorizadas
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('events')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1666F5] hover:underline whitespace-nowrap"
              >
                Ver agenda
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="mt-4 divide-y divide-slate-100">
              {events.slice(0, 4).map((evt) => (
                <div key={evt.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0F2347] truncate">{evt.title}</p>
                    <p className="text-xs text-slate-500 truncate">
                      {formatDateAO(evt.date)} às {evt.time} · {evt.location}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[#1666F5] whitespace-nowrap">
                    {evt.status}
                  </span>
                </div>
              ))}
              {events.length === 0 && (
                <p className="py-6 text-center text-xs text-slate-400">
                  Sem cultos registados no momento.
                </p>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#0F2347]">
                Comunicados da Igreja
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('communications')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1666F5] hover:underline whitespace-nowrap"
              >
                Ver todos
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="mt-4 divide-y divide-slate-100">
              {notices.slice(0, 4).map((n) => (
                <div key={n.id} className="py-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[#0F2347] truncate">{n.title}</p>
                    <span className="text-[11px] font-mono text-slate-400 tabular-nums shrink-0">
                      {formatDateAO(n.date)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600 line-clamp-2">{n.content}</p>
                </div>
              ))}
              {notices.length === 0 && (
                <p className="py-6 text-center text-xs text-slate-400">
                  Sem comunicados publicados.
                </p>
              )}
            </div>
          </div>
        </div>

        {baptismCardOpen && linkedMember && (
          <BaptismCardModal
            member={linkedMember}
            profile={profile}
            onClose={() => setBaptismCardOpen(false)}
          />
        )}
      </div>
    );
  }

  const activePoint = chartGeometry.points[activePointIdx];
  const scopeBannerText =
    authSession.permissionLevel === 4 && authSession.provinceScope
      ? `Âmbito Provincial: ${authSession.provinceScope}`
      : authSession.permissionLevel === 5 && authSession.municipalityScope
      ? `Âmbito Municipal: ${authSession.municipalityScope}`
      : authSession.permissionLevel === 9 && authSession.departmentScope
      ? `Âmbito Departamental: ${authSession.departmentScope}`
      : authSession.permissionLevel === 10 && authSession.departmentScope
      ? `Âmbito EBD: ${authSession.departmentScope}`
      : authSession.congregation
      ? `Unidade: ${authSession.congregation}`
      : null;

  const moduleTiles: {
    id: NavSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    bg: string;
    iconColor: string;
  }[] = [
    {
      id: 'members',
      label: 'Membros',
      icon: Users,
      bg: 'bg-[#EEF4FF] hover:bg-blue-100/80',
      iconColor: 'text-[#0F62FE]',
    },
    {
      id: 'departments',
      label: authSession.permissionLevel === 10 ? 'Turmas EBD' : 'Departamentos',
      icon: authSession.permissionLevel === 10 ? BookOpen : Layers,
      bg: 'bg-[#EEF4FF] hover:bg-blue-100/80',
      iconColor: 'text-[#0F62FE]',
    },
    {
      id: 'events',
      label: 'Eventos',
      icon: CalendarDays,
      bg: 'bg-[#EFF6FF] hover:bg-sky-100/80',
      iconColor: 'text-[#1666F5]',
    },
    {
      id: 'finance',
      label: 'Financeiro',
      icon: CircleDollarSign,
      bg: 'bg-[#E9FAF4] hover:bg-emerald-100/80',
      iconColor: 'text-[#00A884]',
    },
    {
      id: 'reports',
      label: 'Relatórios',
      icon: BarChart3,
      bg: 'bg-[#F3EEFF] hover:bg-purple-100/80',
      iconColor: 'text-[#7B42F6]',
    },
    {
      id: 'congregations',
      label: 'Congregações',
      icon: Building2,
      bg: 'bg-[#FFF5EC] hover:bg-amber-100/80',
      iconColor: 'text-[#F5821F]',
    },
    {
      id: 'communications',
      label: 'Comunicações',
      icon: Megaphone,
      bg: 'bg-[#F3EEFF] hover:bg-purple-100/80',
      iconColor: 'text-[#7B42F6]',
    },
  ];

  const visibleModules = moduleTiles
    .filter((m) => allowedSections.includes(m.id))
    .slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Greeting & Quick Filters Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F2347]">
            Bem-vindo de volta!
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Resumo autorizado de <span className="font-medium text-[#0F2347]">{profile.name}</span>{' '}
            ({profile.organizationType}) ·{' '}
            <span className="font-medium text-[#1666F5]">
              Nível {authSession.permissionLevel} — {authSession.permissionRole}
            </span>
            {scopeBannerText ? ` · ${scopeBannerText}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {scopedCongregations.length > 0 && permDef.capabilities.readMembers && (
            <select
              value={selectedCongregation}
              onChange={(e) => setSelectedCongregation(e.target.value)}
              aria-label="Filtrar por congregação"
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F2347] shadow-2xs focus:border-[#1666F5] focus:outline-none"
            >
              <option value="Todas">Todas as Congregações</option>
              {scopedCongregations.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          )}

          {canSeeFinances && (
            <select
              value={periodFilter}
              onChange={(e) => setPeriodFilter(e.target.value as 'month' | '6months' | 'all')}
              aria-label="Filtrar período financeiro"
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F2347] shadow-2xs focus:border-[#1666F5] focus:outline-none"
            >
              <option value="month">Mês: {formatMonthYearAO(currentMonthKey)}</option>
              <option value="6months">Últimos 6 meses</option>
              <option value="all">Todo o histórico</option>
            </select>
          )}
        </div>
      </div>

      {/* 4 Vibrant Gradient KPI Cards strictly scoped to the active profile */}
      <section aria-label="Indicadores principais">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {canSeeFinances && permDef.capabilities.readMembers ? (
            <>
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0F62FE] to-[#2778FF] p-5 text-white shadow-sm">
                <div className="relative z-10 flex items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/20">
                    <Users className="h-5 w-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-blue-100">Total de Membros</p>
                    <p className="mt-1 font-display text-2xl font-bold tracking-tight tabular-nums">
                      {memberStats.total}
                    </p>
                    <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-blue-50 tabular-nums">
                      <ArrowUp className="h-3 w-3" />
                      {memberStats.baptizedPct}% batizados ({memberStats.baptized})
                    </p>
                  </div>
                </div>
                <CardWave />
              </div>

              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#00A884] to-[#1AD1A5] p-5 text-white shadow-sm">
                <div className="relative z-10 flex items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/20">
                    <Calendar className="h-5 w-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-emerald-50">Eventos Realizados</p>
                    <p className="mt-1 font-display text-2xl font-bold tracking-tight tabular-nums">
                      {eventsSummary.done}
                    </p>
                    <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-emerald-50 tabular-nums">
                      <ArrowUp className="h-3 w-3" />
                      {eventsSummary.scheduled} agendado(s) · {memberStats.preparing} em baptismo
                    </p>
                  </div>
                </div>
                <CardWave />
              </div>

              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#7B42F6] to-[#A66BFF] p-5 text-white shadow-sm">
                <div className="relative z-10 flex items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/20">
                    <CircleDollarSign className="h-5 w-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-purple-100">Receitas (Financeiro)</p>
                    <p className="mt-1 font-display text-xl font-bold tracking-tight tabular-nums truncate">
                      {formatKz(financeSummary.income)}
                    </p>
                    <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-purple-100 tabular-nums">
                      <ArrowUp className="h-3 w-3" />
                      Saldo: {formatKzCompact(financeSummary.balance)}
                    </p>
                  </div>
                </div>
                <CardWave />
              </div>

              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#F5821F] to-[#FFAD4C] p-5 text-white shadow-sm">
                <div className="relative z-10 flex items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/20">
                    <HandHeart className="h-5 w-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-amber-50">Ofertas & Primícias</p>
                    <p className="mt-1 font-display text-xl font-bold tracking-tight tabular-nums truncate">
                      {formatKz(financeSummary.offerings)}
                    </p>
                    <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-amber-50 tabular-nums">
                      <ArrowUp className="h-3 w-3" />
                      Dízimos: {formatKzCompact(financeSummary.tithes)}
                    </p>
                  </div>
                </div>
                <CardWave />
              </div>
            </>
          ) : canSeeFinances ? (
            <>
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0F62FE] to-[#2778FF] p-5 text-white shadow-sm">
                <div className="relative z-10 flex items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/20">
                    <CircleDollarSign className="h-5 w-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-blue-100">Receitas Totais</p>
                    <p className="mt-1 font-display text-xl font-bold tracking-tight tabular-nums truncate">
                      {formatKz(financeSummary.income)}
                    </p>
                    <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-blue-50 tabular-nums">
                      <ArrowUp className="h-3 w-3" />
                      Entradas no período
                    </p>
                  </div>
                </div>
                <CardWave />
              </div>

              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#00A884] to-[#1AD1A5] p-5 text-white shadow-sm">
                <div className="relative z-10 flex items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/20">
                    <HandHeart className="h-5 w-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-emerald-50">Dízimos Registados</p>
                    <p className="mt-1 font-display text-xl font-bold tracking-tight tabular-nums truncate">
                      {formatKz(financeSummary.tithes)}
                    </p>
                    <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-emerald-50 tabular-nums">
                      Registo de tesouraria
                    </p>
                  </div>
                </div>
                <CardWave />
              </div>

              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#F5821F] to-[#FFAD4C] p-5 text-white shadow-sm">
                <div className="relative z-10 flex items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/20">
                    <HandHeart className="h-5 w-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-amber-50">Ofertas & Primícias</p>
                    <p className="mt-1 font-display text-xl font-bold tracking-tight tabular-nums truncate">
                      {formatKz(financeSummary.offerings)}
                    </p>
                    <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-amber-50 tabular-nums">
                      Ofertas e contribuições
                    </p>
                  </div>
                </div>
                <CardWave />
              </div>

              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#7B42F6] to-[#A66BFF] p-5 text-white shadow-sm">
                <div className="relative z-10 flex items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/20">
                    <BarChart3 className="h-5 w-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-purple-100">Saldo Líquido</p>
                    <p className="mt-1 font-display text-xl font-bold tracking-tight tabular-nums truncate">
                      {formatKz(financeSummary.balance)}
                    </p>
                    <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-purple-100 tabular-nums">
                      Saídas: {formatKzCompact(financeSummary.expenses)}
                    </p>
                  </div>
                </div>
                <CardWave />
              </div>
            </>
          ) : permDef.capabilities.readMembers ? (
            <>
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0F62FE] to-[#2778FF] p-5 text-white shadow-sm">
                <div className="relative z-10 flex items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/20">
                    <Users className="h-5 w-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-blue-100">Total de Membros</p>
                    <p className="mt-1 font-display text-2xl font-bold tracking-tight tabular-nums">
                      {memberStats.total}
                    </p>
                    <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-blue-50 tabular-nums">
                      <ArrowUp className="h-3 w-3" />
                      {memberStats.baptizedPct}% batizados
                    </p>
                  </div>
                </div>
                <CardWave />
              </div>

              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#00A884] to-[#1AD1A5] p-5 text-white shadow-sm">
                <div className="relative z-10 flex items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/20">
                    <UserCheck className="h-5 w-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-emerald-50">Membros Batizados</p>
                    <p className="mt-1 font-display text-2xl font-bold tracking-tight tabular-nums">
                      {memberStats.baptized}
                    </p>
                    <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-emerald-50 tabular-nums">
                      {memberStats.preparing} em classe de baptismo
                    </p>
                  </div>
                </div>
                <CardWave />
              </div>

              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#7B42F6] to-[#A66BFF] p-5 text-white shadow-sm">
                <div className="relative z-10 flex items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/20">
                    <Calendar className="h-5 w-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-purple-100">Cultos & Actividades</p>
                    <p className="mt-1 font-display text-2xl font-bold tracking-tight tabular-nums">
                      {eventsSummary.done}
                    </p>
                    <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-purple-100 tabular-nums">
                      {eventsSummary.scheduled} agendado(s)
                    </p>
                  </div>
                </div>
                <CardWave />
              </div>

              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#F5821F] to-[#FFAD4C] p-5 text-white shadow-sm">
                <div className="relative z-10 flex items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/20">
                    {allowedSections.includes('congregations') ? (
                      <Building2 className="h-5 w-5 text-white" />
                    ) : (
                      <Megaphone className="h-5 w-5 text-white" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-amber-50">
                      {allowedSections.includes('congregations')
                        ? 'Congregações / Filiais'
                        : 'Comunicados Ativos'}
                    </p>
                    <p className="mt-1 font-display text-2xl font-bold tracking-tight tabular-nums">
                      {allowedSections.includes('congregations')
                        ? scopedCongregations.length
                        : notices.length}
                    </p>
                    <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-amber-50 tabular-nums">
                      {allowedSections.includes('congregations')
                        ? 'Unidades no seu âmbito'
                        : `${memberStats.notBaptized} não batizados`}
                    </p>
                  </div>
                </div>
                <CardWave />
              </div>
            </>
          ) : (
            <>
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0F62FE] to-[#2778FF] p-5 text-white shadow-sm">
                <div className="relative z-10 flex items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/20">
                    <BookOpen className="h-5 w-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-blue-100">Turmas EBD Ativas</p>
                    <p className="mt-1 font-display text-2xl font-bold tracking-tight tabular-nums">
                      {ebdSummary.active}
                    </p>
                    <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-blue-50 tabular-nums">
                      {ebdSummary.enrolled} alunos inscritos
                    </p>
                  </div>
                </div>
                <CardWave />
              </div>

              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#00A884] to-[#1AD1A5] p-5 text-white shadow-sm">
                <div className="relative z-10 flex items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/20">
                    <UserCheck className="h-5 w-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-emerald-50">Presenças EBD (Últ. Aula)</p>
                    <p className="mt-1 font-display text-2xl font-bold tracking-tight tabular-nums">
                      {ebdSummary.lastAttendance}
                    </p>
                    <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-emerald-50 tabular-nums">
                      Controlo de frequência escolar
                    </p>
                  </div>
                </div>
                <CardWave />
              </div>

              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#7B42F6] to-[#A66BFF] p-5 text-white shadow-sm">
                <div className="relative z-10 flex items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/20">
                    <Calendar className="h-5 w-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-purple-100">Cultos & Actividades</p>
                    <p className="mt-1 font-display text-2xl font-bold tracking-tight tabular-nums">
                      {eventsSummary.total}
                    </p>
                    <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-purple-100 tabular-nums">
                      {eventsSummary.scheduled} agendado(s)
                    </p>
                  </div>
                </div>
                <CardWave />
              </div>

              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#F5821F] to-[#FFAD4C] p-5 text-white shadow-sm">
                <div className="relative z-10 flex items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/20">
                    <Megaphone className="h-5 w-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-amber-50">Comunicados Ativos</p>
                    <p className="mt-1 font-display text-2xl font-bold tracking-tight tabular-nums">
                      {notices.length}
                    </p>
                    <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-amber-50 tabular-nums">
                      Escopo departamental / EBD
                    </p>
                  </div>
                </div>
                <CardWave />
              </div>
            </>
          )}
        </div>
      </section>

      {/* Main Bento Grid: Chart or EBD/Department Panel (7 cols) + Recent Activities (5 cols) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {canSeeFinances ? (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_2px_10px_rgba(15,35,71,0.03)] lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F2347]">
                  Evolução Financeira da Igreja
                </h2>
                <p className="text-xs text-slate-500">Comparativo mensal em Kwanzas (AOA)</p>
              </div>

              <div className="flex items-center gap-5 text-xs font-medium text-slate-600">
                <span className="inline-flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#0F62FE]" />
                  Entradas
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#7B42F6]" />
                  Saídas
                </span>
              </div>
            </div>

            <div className="mt-4">
              {monthlySeries.length === 0 ? (
                <div className="py-16 text-center text-sm text-slate-400">
                  Sem lançamentos financeiros registados nesta organização.
                </div>
              ) : (
                <div className="relative w-full overflow-x-auto">
                  <svg
                    viewBox={`0 0 ${chartGeometry.W} ${chartGeometry.H}`}
                    className="h-56 w-full min-w-[440px]"
                    role="img"
                    aria-label="Gráfico de evolução mensal de entradas e saídas"
                  >
                    {[0, 0.33, 0.66, 1].map((ratio) => {
                      const y =
                        chartGeometry.topPad +
                        chartGeometry.plotH -
                        ratio * chartGeometry.plotH;
                      const val = Math.round(maxChartValue * ratio);
                      return (
                        <g key={ratio}>
                          <line
                            x1={chartGeometry.leftPad}
                            y1={y}
                            x2={chartGeometry.W - chartGeometry.rightPad}
                            y2={y}
                            stroke="#E8EEF7"
                            strokeWidth="1"
                          />
                          <text
                            x={chartGeometry.leftPad - 10}
                            y={y + 4}
                            textAnchor="end"
                            className="fill-slate-400 text-[10px] font-mono"
                          >
                            {formatKzCompact(val).replace(' Kz', '')}
                          </text>
                        </g>
                      );
                    })}

                    {chartGeometry.points.map((pt) => (
                      <line
                        key={`v-${pt.month}`}
                        x1={pt.x}
                        y1={chartGeometry.topPad}
                        x2={pt.x}
                        y2={chartGeometry.topPad + chartGeometry.plotH}
                        stroke="#F1F5FA"
                        strokeWidth="1"
                      />
                    ))}

                    <path
                      d={chartGeometry.incomePath}
                      fill="none"
                      stroke="#0F62FE"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                    />
                    <path
                      d={chartGeometry.expensesPath}
                      fill="none"
                      stroke="#7B42F6"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />

                    {chartGeometry.points.map((pt, idx) => (
                      <g
                        key={pt.month}
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredMonthIdx(idx)}
                        onClick={() => setHoveredMonthIdx(idx)}
                      >
                        <circle
                          cx={pt.x}
                          cy={pt.yIncome}
                          r={activePointIdx === idx ? 5.5 : 4}
                          fill="#0F62FE"
                          stroke="#FFFFFF"
                          strokeWidth="2"
                        />
                        <circle
                          cx={pt.x}
                          cy={pt.yExpenses}
                          r={activePointIdx === idx ? 5 : 3.5}
                          fill="#7B42F6"
                          stroke="#FFFFFF"
                          strokeWidth="2"
                        />
                        <text
                          x={pt.x}
                          y={chartGeometry.H - 8}
                          textAnchor="middle"
                          className={`text-[11px] ${
                            activePointIdx === idx
                              ? 'fill-[#0F2347] font-semibold'
                              : 'fill-slate-500 font-medium'
                          }`}
                        >
                          {formatMonthShortAO(pt.month)}
                        </text>
                      </g>
                    ))}

                    {activePoint && (
                      <g
                        transform={`translate(${Math.min(
                          Math.max(activePoint.x - 68, chartGeometry.leftPad),
                          chartGeometry.W - 152
                        )}, ${Math.max(activePoint.yIncome - 48, 4)})`}
                      >
                        <rect width="144" height="38" rx="8" fill="#092256" />
                        <text x="10" y="15" className="fill-blue-200 text-[10px] font-medium">
                          {formatMonthYearAO(activePoint.month)}
                        </text>
                        <text x="10" y="30" className="fill-white text-[11px] font-bold font-mono">
                          {formatKz(activePoint.income)}
                        </text>
                      </g>
                    )}
                  </svg>
                </div>
              )}
            </div>
          </div>
        ) : permDef.capabilities.readMembers ? (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_2px_10px_rgba(15,35,71,0.03)] lg:col-span-7">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F2347]">
                  Resumo de Membresia & Baptismos
                </h2>
                <p className="text-xs text-slate-500">
                  Situação nominal e preparação espiritual no âmbito autorizado
                </p>
              </div>
              {allowedSections.includes('members') && (
                <button
                  type="button"
                  onClick={() => onNavigate('members')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#1666F5] hover:underline whitespace-nowrap"
                >
                  Ver membros
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-4">
                <p className="text-xs font-medium text-emerald-800">Batizados</p>
                <p className="mt-1 font-display text-2xl font-bold text-emerald-900 tabular-nums">
                  {memberStats.baptized}
                </p>
                <p className="mt-0.5 text-[11px] text-emerald-700 tabular-nums">
                  {memberStats.baptizedPct}% dos ativos
                </p>
              </div>
              <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 p-4">
                <p className="text-xs font-medium text-amber-800">Em Preparação</p>
                <p className="mt-1 font-display text-2xl font-bold text-amber-900 tabular-nums">
                  {memberStats.preparing}
                </p>
                <p className="mt-0.5 text-[11px] text-amber-700">Classe de baptismo</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-medium text-slate-600">Não Batizados</p>
                <p className="mt-1 font-display text-2xl font-bold text-[#0F2347] tabular-nums">
                  {memberStats.notBaptized}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">Para acompanhamento</p>
              </div>
            </div>

            <div className="mt-4 divide-y divide-slate-100">
              {scopedMembers.slice(0, 3).map((m) => (
                <div key={m.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#0F2347] truncate">{m.fullName}</p>
                    <p className="text-slate-500 truncate">
                      {m.role} · {m.congregationName || profile.congregation}
                    </p>
                  </div>
                  <span className="font-mono text-[11px] font-semibold text-[#1666F5] whitespace-nowrap">
                    {m.baptismStatus}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_2px_10px_rgba(15,35,71,0.03)] lg:col-span-7">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F2347]">
                  Turmas EBD & Frequência
                </h2>
                <p className="text-xs text-slate-500">
                  Resumo das turmas e lições da Escola Bíblica Dominical
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('departments')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1666F5] hover:underline whitespace-nowrap"
              >
                Gerir turmas
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="mt-4 divide-y divide-slate-100">
              {ebdClasses.slice(0, 4).map((ebd) => (
                <div key={ebd.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0F2347] truncate">{ebd.name}</p>
                    <p className="text-xs text-slate-500 truncate">
                      {ebd.teacherName} · {ebd.lastLessonTitle || ebd.schedule}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-semibold text-emerald-700 tabular-nums whitespace-nowrap">
                    {ebd.lastAttendanceCount}/{ebd.enrolledCount} presentes
                  </span>
                </div>
              ))}
              {ebdClasses.length === 0 && (
                <p className="py-10 text-center text-sm text-slate-400">
                  Sem turmas EBD registadas.
                </p>
              )}
            </div>
          </div>
        )}

        {/* Atividades Recentes */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_2px_10px_rgba(15,35,71,0.03)] lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#0F2347]">Atividades Recentes</h2>
            {allowedSections.includes('events') && (
              <button
                type="button"
                onClick={() => onNavigate('events')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1666F5] hover:underline whitespace-nowrap"
              >
                Ver todas
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="mt-5 space-y-4">
            {recentActivities.map((act) => {
              const badgeStyles =
                act.tone === 'orange'
                  ? 'bg-orange-100 text-orange-600'
                  : act.tone === 'blue'
                  ? 'bg-sky-100 text-[#0F62FE]'
                  : act.tone === 'amber'
                  ? 'bg-amber-100 text-amber-600'
                  : 'bg-purple-100 text-[#7B42F6]';

              return (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => onNavigate(act.target)}
                  className="flex w-full items-center gap-3.5 rounded-xl p-1.5 text-left transition-colors hover:bg-[#F4F7FC]"
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${badgeStyles}`}
                  >
                    {act.tone === 'orange' && <Users className="h-4 w-4" />}
                    {act.tone === 'blue' && <CalendarDays className="h-4 w-4" />}
                    {act.tone === 'amber' && <CircleDollarSign className="h-4 w-4" />}
                    {act.tone === 'purple' && <BarChart3 className="h-4 w-4" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#0F2347] truncate">{act.title}</p>
                    <p className="text-xs text-slate-500 truncate">{act.subtitle}</p>
                  </div>
                </button>
              );
            })}
            {recentActivities.length === 0 && (
              <p className="py-8 text-center text-xs text-slate-400">
                Sem actividades recentes no seu perfil.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Bento Row: Módulos Principais (7 cols) + Congregações e Filiais (5 cols) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_2px_10px_rgba(15,35,71,0.03)] lg:col-span-7">
          <h2 className="font-display text-lg font-bold text-[#0F2347]">Módulos Principais</h2>

          <div className="mt-4 grid grid-cols-2 gap-3.5 sm:grid-cols-4">
            {visibleModules.map((mod) => {
              const Icon = mod.icon;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => onNavigate(mod.id)}
                  className={`flex flex-col items-center justify-center gap-2.5 rounded-2xl px-4 py-6 transition-colors ${mod.bg}`}
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white shadow-2xs">
                    <Icon className={`h-5 w-5 ${mod.iconColor}`} />
                  </div>
                  <span className="text-xs font-semibold text-[#0F2347]">{mod.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_2px_10px_rgba(15,35,71,0.03)] lg:col-span-5">
          {allowedSections.includes('congregations') ? (
            <>
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-[#0F2347]">
                  Congregações e Filiais
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('congregations')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#1666F5] hover:underline whitespace-nowrap"
                >
                  Ver todas
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="mt-4 divide-y divide-slate-100">
                {scopedCongregations.slice(0, 3).map((con, idx) => (
                  <button
                    key={con.id}
                    type="button"
                    onClick={() => onNavigate('congregations')}
                    className="flex w-full items-center justify-between gap-3 py-3 first:pt-1 last:pb-1 text-left hover:bg-[#F4F7FC] rounded-xl px-2 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <ChurchMiniThumb variant={idx} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-[#0F2347] truncate">
                            {con.name}
                          </span>
                          <span className="text-[11px] font-semibold text-emerald-700">
                            {con.status}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {con.membersEstimate} membros · {con.municipality}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                  </button>
                ))}
              </div>
            </>
          ) : canSeeFinances ? (
            <>
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-[#0F2347]">
                  Movimentos Recentes
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('finance')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#1666F5] hover:underline whitespace-nowrap"
                >
                  Abrir tesouraria
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="mt-4 divide-y divide-slate-100">
                {filteredTransactions.slice(0, 4).map((trx) => (
                  <div key={trx.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#0F2347] truncate">{trx.description}</p>
                      <p className="text-slate-500 truncate">
                        {trx.category} · {formatDateAO(trx.date)}
                      </p>
                    </div>
                    <span
                      className={`font-mono font-semibold tabular-nums whitespace-nowrap ${
                        trx.type === 'Entrada' ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {trx.type === 'Entrada' ? '+' : '-'} {formatKz(trx.amount)}
                    </span>
                  </div>
                ))}
                {filteredTransactions.length === 0 && (
                  <p className="py-8 text-center text-xs text-slate-400">
                    Sem movimentos no período selecionado.
                  </p>
                )}
              </div>
            </>
          ) : allowedSections.includes('events') ? (
            <>
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-[#0F2347]">
                  Próximos Cultos & Actividades
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('events')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#1666F5] hover:underline whitespace-nowrap"
                >
                  Ver agenda
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="mt-4 divide-y divide-slate-100">
                {events.slice(0, 4).map((evt) => (
                  <div key={evt.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#0F2347] truncate">{evt.title}</p>
                      <p className="text-slate-500 truncate">
                        {formatDateAO(evt.date)} às {evt.time} · {evt.location}
                      </p>
                    </div>
                    <span className="font-semibold text-[#1666F5] whitespace-nowrap">
                      {evt.status}
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-[#0F2347]">
                  Comunicados & Avisos
                </h2>
                {allowedSections.includes('communications') && (
                  <button
                    type="button"
                    onClick={() => onNavigate('communications')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1666F5] hover:underline whitespace-nowrap"
                  >
                    Ver todos
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <div className="mt-4 divide-y divide-slate-100">
                {notices.slice(0, 3).map((n) => (
                  <div key={n.id} className="py-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-[#0F2347] truncate">{n.title}</p>
                      <span className="font-mono text-[11px] text-slate-400 shrink-0">
                        {formatDateAO(n.date)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-slate-500 line-clamp-2">{n.content}</p>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
