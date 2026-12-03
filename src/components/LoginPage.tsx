import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  CircleDollarSign,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Loader2,
  Lock,
  LogIn,
  Mail,
  Phone,
  ShieldAlert,
  ShieldCheck,
  User,
  UserPlus,
  Users,
} from 'lucide-react';
import { SystemUserRole } from '../types/church';

interface LoginPageProps {
  passwordRecoveryMode?: boolean;
  externalError?: string | null;
  onLogin: (
    identifier: string,
    password: string
  ) => Promise<{
    ok: boolean;
    error?: string;
    role?: SystemUserRole;
    needsEmailConfirmation?: boolean;
  }>;
  onRegister: (input: {
    fullName: string;
    organizationName: string;
    email: string;
    phone?: string;
    password: string;
  }) => Promise<{ ok: boolean; error?: string; needsEmailConfirmation?: boolean }>;
  onResendConfirmation?: (identifier: string) => Promise<{ ok: boolean; error?: string }>;
  onRequestPasswordReset: (email: string) => Promise<{ ok: boolean; error?: string }>;
  onCompletePasswordRecovery: (newPassword: string) => Promise<{ ok: boolean; error?: string }>;
  onGoogleLogin: () => Promise<{ ok: boolean; error?: string }>;
}

const EclesiaBrandIcon: React.FC<{ variant: 'hero' | 'card'; className?: string }> = ({
  variant,
  className = 'h-12 w-12',
}) => {
  const bookColor = variant === 'hero' ? '#FFFFFF' : '#0E6B37';
  const crossColor = variant === 'hero' ? '#FACC15' : '#F5B700';
  const accentColor = variant === 'hero' ? '#FACC15' : '#0E6B37';

  return (
    <svg viewBox="0 0 64 56" fill="none" className={className} aria-hidden="true">
      {/* Glowing golden cross */}
      <path
        d="M32 5V28M23.5 13H40.5"
        stroke={crossColor}
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      {/* Downward arrow stem into open Bible */}
      <path
        d="M27.5 23L32 29L36.5 23"
        stroke={crossColor}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Open Bible pages */}
      <path
        d="M8 29C15.5 25.5 24 27 32 33.5C40 27 48.5 25.5 56 29V43.5C48 40 39.5 41 32 47.5C24.5 41 16 40 8 43.5V29Z"
        stroke={bookColor}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M12.5 34.5C18.5 32.8 24.5 34 30 38.2M51.5 34.5C45.5 32.8 39.5 34 34 38.2"
        stroke={bookColor}
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      {/* Outer bottom golden/green arc */}
      <path
        d="M9 47.5C17 44 25 45.2 32 50.5C39 45.2 47 44 55 47.5"
        stroke={variant === 'hero' ? '#FACC15' : accentColor}
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </svg>
  );
};

const ScenicChurchBackdrop: React.FC = () => (
  <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
    {/* Twilight sky + warm sunset horizon */}
    <div
      className="absolute inset-0"
      style={{
        background:
          'linear-gradient(135deg, #072A6E 0%, #0D3E8F 38%, #1C5FA8 62%, #D49A7A 88%, #F4B982 100%)',
      }}
    />
    {/* Soft atmospheric sunset glow behind the sanctuary */}
    <div
      className="absolute left-[46%] top-[38%] h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-55 blur-3xl"
      style={{
        background:
          'radial-gradient(circle, rgba(255,214,140,0.85) 0%, rgba(235,140,95,0.4) 45%, transparent 75%)',
      }}
    />

    {/* Vector architectural modern church + trees + garden walkway */}
    <svg
      viewBox="0 0 1000 720"
      preserveAspectRatio="xMidYMax slice"
      className="absolute inset-0 h-full w-full"
    >
      <defs>
        <linearGradient id="skyWash" x1="0" y1="0" x2="1" y2="0.8">
          <stop offset="0%" stopColor="#07225A" stopOpacity="0.92" />
          <stop offset="55%" stopColor="#0E3B84" stopOpacity="0.48" />
          <stop offset="100%" stopColor="#F5BA8C" stopOpacity="0.12" />
        </linearGradient>
        <linearGradient id="churchWallLeft" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#DDE6F2" />
          <stop offset="100%" stopColor="#8DA2C0" />
        </linearGradient>
        <linearGradient id="churchTower" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#F2F6FC" />
          <stop offset="65%" stopColor="#C8D6E8" />
          <stop offset="100%" stopColor="#94A8C4" />
        </linearGradient>
        <linearGradient id="warmWindow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFE082" />
          <stop offset="55%" stopColor="#FF9800" />
          <stop offset="100%" stopColor="#C2410C" />
        </linearGradient>
        <radialGradient id="crossGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.95" />
          <stop offset="45%" stopColor="#FACC15" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#FACC15" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="gardenGrass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1B5E20" />
          <stop offset="100%" stopColor="#092E14" />
        </linearGradient>
      </defs>

      {/* Atmospheric cloud wisps */}
      <ellipse cx="420" cy="130" rx="220" ry="38" fill="#FFFFFF" opacity="0.1" />
      <ellipse cx="590" cy="190" rx="180" ry="26" fill="#FDE68A" opacity="0.14" />

      {/* Distant dark tree line */}
      <path
        d="M0 490 Q70 430 140 475 Q220 420 310 470 Q390 430 470 485 L470 640 L0 640 Z"
        fill="#0A281A"
        opacity="0.75"
      />

      {/* Modern Sloped Sanctuary Building (Center-Right of left hero) */}
      <g transform="translate(245, 110)">
        {/* Sloped main nave wall */}
        <polygon points="10,335 280,150 280,455 10,455" fill="url(#churchWallLeft)" />
        {/* Roof overhang trim */}
        <polygon points="0,338 286,142 292,152 6,348" fill="#1E293B" />
        {/* Warm illuminated tall nave windows */}
        <polygon points="145,260 190,232 190,445 145,445" fill="url(#warmWindow)" opacity="0.95" />
        <polygon points="200,225 245,198 245,445 200,445" fill="url(#warmWindow)" opacity="0.95" />
        <polygon points="252,193 274,180 274,445 252,445" fill="url(#warmWindow)" opacity="0.88" />
        {/* Window mullions */}
        <g stroke="#1E293B" strokeWidth="3">
          <line x1="145" y1="320" x2="274" y2="320" />
          <line x1="145" y1="380" x2="274" y2="380" />
          <line x1="195" y1="228" x2="195" y2="445" />
          <line x1="248" y1="196" x2="248" y2="445" />
        </g>

        {/* Tall Main Tower */}
        <polygon points="280,25 362,48 362,455 280,455" fill="url(#churchTower)" />
        <polygon points="362,48 415,82 415,455 362,455" fill="#7D93B0" />
        {/* Side right wing */}
        <polygon points="415,240 540,295 540,455 415,455" fill="#4B6282" />
        <rect x="435" y="305" width="38" height="140" fill="url(#warmWindow)" opacity="0.82" />
        <rect x="485" y="325" width="32" height="120" fill="url(#warmWindow)" opacity="0.72" />

        {/* Glowing Golden Cross on Tower */}
        <circle cx="321" cy="128" r="64" fill="url(#crossGlow)" />
        <rect x="316" y="78" width="10" height="86" rx="2" fill="#FEF08A" />
        <rect x="294" y="102" width="54" height="10" rx="2" fill="#FEF08A" />
        <rect x="318" y="80" width="6" height="82" rx="1.5" fill="#FFFFFF" opacity="0.9" />
        <rect x="296" y="104" width="50" height="6" rx="1.5" fill="#FFFFFF" opacity="0.9" />

        {/* Entrance steps */}
        <polygon points="150,455 365,455 395,488 125,488" fill="#CBD5E1" />
        <polygon points="135,472 380,472 395,488 125,488" fill="#94A3B8" />
      </g>

      {/* Left Tropical Canopy Silhouette */}
      <g fill="#072114" opacity="0.92">
        <circle cx="48" cy="390" r="88" />
        <circle cx="132" cy="410" r="76" />
        <circle cx="215" cy="448" r="64" />
        <circle cx="95" cy="485" r="72" />
      </g>

      {/* Palm trees near facade */}
      <g stroke="#0C291B" strokeWidth="5" fill="none">
        <path d="M510 560 Q520 470 505 405" />
        <path d="M585 570 Q575 495 595 430" />
      </g>
      <g fill="#0F3B24">
        <path d="M505 405 Q465 390 448 415 Q482 415 505 405 Z" />
        <path d="M505 405 Q545 388 565 412 Q530 412 505 405 Z" />
        <path d="M505 405 Q490 365 512 355 Q516 385 505 405 Z" />
        <path d="M595 430 Q560 415 545 438 Q575 438 595 430 Z" />
        <path d="M595 430 Q632 415 648 438 Q618 438 595 430 Z" />
      </g>

      {/* Foreground lush garden & curved stone path */}
      <path d="M0 545 Q320 515 740 555 L740 720 L0 720 Z" fill="url(#gardenGrass)" />
      <path
        d="M390 598 C450 565 540 570 660 610 L660 650 C540 605 450 605 390 635 Z"
        fill="#CBD5E1"
        opacity="0.35"
      />
      {/* Warm garden lamp highlights */}
      <circle cx="430" cy="575" r="14" fill="#FBBF24" opacity="0.45" />
      <circle cx="515" cy="566" r="12" fill="#FBBF24" opacity="0.4" />
      <circle cx="290" cy="585" r="16" fill="#F59E0B" opacity="0.35" />

      {/* Left dark-blue readability scrim */}
      <rect x="0" y="0" width="700" height="720" fill="url(#skyWash)" />
    </svg>
  </div>
);

type AuthViewMode = 'login' | 'register' | 'forgot' | 'recovery';

export const LoginPage: React.FC<LoginPageProps> = ({
  passwordRecoveryMode = false,
  externalError = null,
  onLogin,
  onRegister,
  onResendConfirmation,
  onRequestPasswordReset,
  onCompletePasswordRecovery,
  onGoogleLogin,
}) => {
  const [mode, setMode] = useState<AuthViewMode>(passwordRecoveryMode ? 'recovery' : 'login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [phone, setPhone] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [language, setLanguage] = useState<'Português' | 'English'>('Português');
  const [submitting, setSubmitting] = useState(false);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (passwordRecoveryMode) {
      setMode('recovery');
      setError(null);
      setSuccessMsg(null);
    }
  }, [passwordRecoveryMode]);

  useEffect(() => {
    if (externalError) {
      setError(externalError);
    }
  }, [externalError]);

  const switchMode = (next: AuthViewMode) => {
    setMode(next);
    setError(null);
    setSuccessMsg(null);
    setNeedsConfirmation(false);
  };

  const handleSubmitLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setNeedsConfirmation(false);
    setSubmitting(true);
    try {
      const res = await onLogin(identifier, password);
      if (!res.ok && res.error) {
        setError(res.error);
        setNeedsConfirmation(Boolean(res.needsEmailConfirmation));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendEmail = async () => {
    if (!onResendConfirmation) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await onResendConfirmation(identifier);
      if (res.ok) {
        setSuccessMsg('Reenviámos o e-mail de confirmação. Verifique a caixa de entrada e spam.');
        setNeedsConfirmation(false);
      } else if (res.error) {
        setError(res.error);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    if (password !== confirmPassword) {
      setError('As palavras-passe não coincidem.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await onRegister({
        fullName,
        organizationName,
        email: identifier,
        phone,
        password,
      });
      if (!res.ok) {
        setError(res.error ?? 'Não foi possível concluir o registo.');
      } else if (res.needsEmailConfirmation) {
        setSuccessMsg(
          'Conta criada com sucesso! Verifique a sua caixa de entrada para confirmar o e-mail antes de iniciar sessão.'
        );
        setPassword('');
        setConfirmPassword('');
        setMode('login');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setSubmitting(true);
    try {
      const res = await onRequestPasswordReset(identifier);
      if (!res.ok) {
        setError(res.error ?? 'Não foi possível enviar o e-mail de recuperação.');
      } else {
        setSuccessMsg(
          'Enviámos uma ligação segura de recuperação de palavra-passe para o seu e-mail.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    if (password !== confirmPassword) {
      setError('As palavras-passe não coincidem.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await onCompletePasswordRecovery(password);
      if (!res.ok) {
        setError(res.error ?? 'Não foi possível atualizar a palavra-passe.');
      } else {
        setSuccessMsg('Palavra-passe atualizada com sucesso!');
        setPassword('');
        setConfirmPassword('');
        setMode('login');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleClick = async () => {
    setError(null);
    setSuccessMsg(null);
    setSubmitting(true);
    try {
      const res = await onGoogleLogin();
      if (!res.ok && res.error) {
        setError(res.error);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const featureTiles = [
    { label: 'Membros', icon: Users },
    { label: 'Congregações', icon: Building2 },
    { label: 'Eventos', icon: CalendarDays },
    { label: 'Finanças', icon: CircleDollarSign },
    { label: 'Relatórios', icon: BarChart3 },
  ];

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#EAF0F8] lg:flex-row">
      {/* Left Scenic Twilight Church Backdrop (covers full left + curves under right side) */}
      <div className="relative flex flex-col justify-between overflow-hidden lg:w-[60%] xl:w-[62%]">
        <ScenicChurchBackdrop />

        {/* Subtle diagonal light curve on right edge on desktop */}
        <svg
          viewBox="0 0 180 900"
          preserveAspectRatio="none"
          className="pointer-events-none absolute right-0 top-0 hidden h-full w-32 text-[#EAF0F8] lg:block"
          aria-hidden="true"
        >
          <path d="M180 0 L180 900 L0 900 C65 620 95 290 180 0 Z" fill="currentColor" />
        </svg>

        {/* Top-left Hero Branding + Copy + 5 Glass Feature Tiles */}
        <div className="relative z-10 flex flex-1 flex-col justify-between px-6 pt-8 pb-28 sm:px-12 lg:px-14 lg:pt-10 lg:pb-36">
          {/* Logo */}
          <div className="flex items-center gap-3.5">
            <EclesiaBrandIcon variant="hero" className="h-14 w-14 shrink-0 drop-shadow" />
            <div>
              <div className="font-display text-3xl font-bold tracking-tight leading-none">
                <span className="text-white">Eclesia</span>
                <span className="text-[#FACC15]">Gest</span>
              </div>
              <p className="mt-1 text-xs font-medium tracking-wide text-blue-100/90">
                Sistema de Gestão de Igrejas
              </p>
              <div className="mt-2 h-[2px] w-20 rounded-full bg-gradient-to-r from-[#FACC15]/80 to-transparent" />
            </div>
          </div>

          {/* Center Hero Headline & 5 Module Tiles */}
          <div className="my-10 max-w-xl space-y-6 lg:my-0">
            <div>
              <h1 className="font-display text-3xl font-semibold leading-[1.14] tracking-tight text-white sm:text-4xl xl:text-[44px] drop-shadow-sm">
                Gestão organizada,
                <span className="block font-bold text-[#FACC15]">missão fortalecida.</span>
              </h1>
              <p className="mt-3.5 max-w-md text-sm leading-relaxed text-slate-100/90 sm:text-base">
                Administre a sua igreja de forma simples, eficiente e segura.
              </p>
            </div>

            {/* 5 Frosted Module Cards matching mockup */}
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5 sm:gap-3">
              {featureTiles.map((tile) => {
                const Icon = tile.icon;
                return (
                  <div
                    key={tile.label}
                    className="flex flex-col items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#0B2038]/55 px-2.5 py-3.5 text-center backdrop-blur-md shadow-[0_6px_20px_rgba(0,0,0,0.22)]"
                  >
                    <Icon className="h-6 w-6 text-[#FACC15]" />
                    <span className="text-[11px] font-medium text-white whitespace-nowrap">
                      {tile.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="hidden lg:block h-4" />
        </div>

        {/* Bottom Triple Sweeping Wave (Green -> Gold -> White) + Scripture Verse */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-32 sm:h-36">
          <svg
            viewBox="0 0 1200 180"
            preserveAspectRatio="none"
            className="h-full w-full"
            aria-hidden="true"
          >
            {/* Forest Green wave */}
            <path
              d="M0 35 C220 105 560 155 1200 118 L1200 180 L0 180 Z"
              fill="#15803D"
            />
            {/* Warm Gold wave */}
            <path
              d="M0 68 C260 122 580 158 1200 132 L1200 180 L0 180 Z"
              fill="#FACC15"
            />
            {/* Clean White foreground wave */}
            <path
              d="M0 98 C290 136 620 165 1200 144 L1200 180 L0 180 Z"
              fill="#FFFFFF"
            />
          </svg>
          <div className="absolute bottom-3 left-6 sm:left-12 lg:left-14">
            <p className="text-xs font-semibold italic text-[#0F2347] sm:text-sm">
              “Até aqui nos ajudou o Senhor.”
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-slate-600">
              <span className="inline-block mr-1.5 h-2 w-0.5 align-middle bg-[#F5B700]" />
              1 Samuel 7:12
            </p>
          </div>
        </div>
      </div>

      {/* Right Login Card Area */}
      <main className="relative z-30 flex flex-1 flex-col justify-between bg-[#EAF0F8] px-5 py-6 sm:px-10 lg:bg-transparent lg:pl-0 lg:pr-12 xl:pr-16">
        {/* Top-right Language Selector matching mockup */}
        <div className="flex justify-end">
          <div className="relative inline-flex items-center">
            <Globe className="pointer-events-none absolute left-3 h-4 w-4 text-[#0F2347]" />
            <select
              aria-label="Selecionar idioma"
              value={language}
              onChange={(e) => setLanguage(e.target.value as 'Português' | 'English')}
              className="appearance-none rounded-full border border-slate-200/90 bg-white/95 py-1.5 pl-9 pr-8 text-xs font-semibold text-[#0F2347] shadow-xs hover:border-slate-300 focus:outline-none cursor-pointer"
            >
              <option value="Português">Português</option>
              <option value="English">Português (Angola)</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-slate-500" />
          </div>
        </div>

        {/* Centered Floating White Login Card */}
        <div className="my-auto flex items-center justify-center py-4 lg:-ml-16 xl:-ml-24">
          <div className="w-full max-w-[440px] rounded-2xl border border-slate-200/70 bg-white p-7 sm:p-9 shadow-[0_22px_55px_rgba(15,35,71,0.12)]">
            {/* Centered Green & Gold EclesiaGest Logo */}
            <div className="flex flex-col items-center text-center">
              <EclesiaBrandIcon variant="card" className="h-14 w-14" />
              <div className="mt-1.5 font-display text-3xl font-bold tracking-tight leading-none">
                <span className="text-[#0D6E36]">Eclesia</span>
                <span className="text-[#F5B700]">Gest</span>
              </div>
              <p className="mt-1 text-xs font-medium text-[#0F2347]/80">
                Sistema de Gestão de Igrejas
              </p>
              <div className="mt-3 flex w-full items-center justify-center gap-2">
                <span className="h-[1px] w-14 bg-slate-200" />
                <span className="h-[2.5px] w-12 rounded-full bg-[#F5B700]" />
                <span className="h-[1px] w-14 bg-slate-200" />
              </div>
            </div>

            <div className="mt-5 text-center">
              <h2 className="font-display text-2xl font-bold text-[#0F2347]">
                {mode === 'login'
                  ? 'Bem-vindo de volta!'
                  : mode === 'register'
                  ? 'Criar Nova Conta'
                  : mode === 'forgot'
                  ? 'Recuperar Palavra-passe'
                  : 'Definir Nova Palavra-passe'}
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-500">
                {mode === 'login'
                  ? 'Faça o seu login para continuar'
                  : mode === 'register'
                  ? 'Registe a sua igreja ou conta no EclesiaGest'
                  : mode === 'forgot'
                  ? 'Informe o seu e-mail para receber o link de redefinição'
                  : 'Escolha uma nova palavra-passe segura'}
              </p>
            </div>

            {error && (
              <div className="mt-4 space-y-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                <div className="flex items-start gap-2">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
                {needsConfirmation && onResendConfirmation && (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleResendEmail}
                    className="ml-6 inline-flex items-center rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-red-700 border border-red-200 hover:bg-red-100/60"
                  >
                    Reenviar e-mail de confirmação
                  </button>
                )}
              </div>
            )}

            {successMsg && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            {mode === 'login' && (
              <form onSubmit={handleSubmitLogin} className="mt-6 space-y-3.5">
                <div>
                  <label htmlFor="login-identifier" className="sr-only">
                    E-mail
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                    <input
                      id="login-identifier"
                      type="text"
                      required
                      autoComplete="email"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="E-mail ou Utilizador"
                      className="w-full rounded-xl border border-slate-200 bg-[#F3F6FA] py-2.5 pl-10 pr-4 text-sm text-[#0F2347] placeholder:text-slate-400 focus:border-[#137A3D] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="login-password" className="sr-only">
                    Palavra-passe
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Palavra-passe"
                      className="w-full rounded-xl border border-slate-200 bg-[#F3F6FA] py-2.5 pl-10 pr-10 text-sm text-[#0F2347] placeholder:text-slate-400 focus:border-[#137A3D] focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                      aria-label={showPassword ? 'Ocultar palavra-passe' : 'Mostrar palavra-passe'}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs pt-0.5">
                  <label className="inline-flex items-center gap-2 font-medium text-[#0F2347] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 accent-[#137A3D]"
                    />
                    <span>Lembrar-me</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="font-medium text-[#1666F5] hover:underline"
                  >
                    Esqueceu a palavra-passe?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl bg-[#137A3D] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0E6431] disabled:opacity-60"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <LogIn className="h-4 w-4" />
                  )}
                  <span>{submitting ? 'A autenticar...' : 'Entrar'}</span>
                </button>
              </form>
            )}

            {mode === 'register' && (
              <form onSubmit={handleSubmitRegister} className="mt-5 space-y-3">
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Nome completo do responsável"
                    className="w-full rounded-xl border border-slate-200 bg-[#F3F6FA] py-2.5 pl-10 pr-4 text-sm text-[#0F2347] placeholder:text-slate-400 focus:border-[#137A3D] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="relative">
                  <Building2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    required
                    value={organizationName}
                    onChange={(e) => setOrganizationName(e.target.value)}
                    placeholder="Nome da Igreja ou Organização"
                    className="w-full rounded-xl border border-slate-200 bg-[#F3F6FA] py-2.5 pl-10 pr-4 text-sm text-[#0F2347] placeholder:text-slate-400 focus:border-[#137A3D] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="E-mail institucional ou pessoal"
                    className="w-full rounded-xl border border-slate-200 bg-[#F3F6FA] py-2.5 pl-10 pr-4 text-sm text-[#0F2347] placeholder:text-slate-400 focus:border-[#137A3D] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Telefone (opcional)"
                    className="w-full rounded-xl border border-slate-200 bg-[#F3F6FA] py-2.5 pl-10 pr-4 text-sm text-[#0F2347] placeholder:text-slate-400 focus:border-[#137A3D] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Palavra-passe (mín. 6 caracteres)"
                    className="w-full rounded-xl border border-slate-200 bg-[#F3F6FA] py-2.5 pl-10 pr-10 text-sm text-[#0F2347] placeholder:text-slate-400 focus:border-[#137A3D] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    aria-label={showPassword ? 'Ocultar palavra-passe' : 'Mostrar palavra-passe'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirmar palavra-passe"
                    className="w-full rounded-xl border border-slate-200 bg-[#F3F6FA] py-2.5 pl-10 pr-4 text-sm text-[#0F2347] placeholder:text-slate-400 focus:border-[#137A3D] focus:bg-white focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#137A3D] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0E6431] disabled:opacity-60"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <UserPlus className="h-4 w-4" />
                  )}
                  <span>{submitting ? 'A criar conta...' : 'Criar Conta'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="w-full text-center text-xs font-semibold text-[#1666F5] hover:underline"
                >
                  Já tenho uma conta · Voltar ao Login
                </button>
              </form>
            )}

            {mode === 'forgot' && (
              <form onSubmit={handleSubmitForgot} className="mt-6 space-y-3.5">
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="Seu e-mail de acesso"
                    className="w-full rounded-xl border border-slate-200 bg-[#F3F6FA] py-2.5 pl-10 pr-4 text-sm text-[#0F2347] placeholder:text-slate-400 focus:border-[#137A3D] focus:bg-white focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#137A3D] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0E6431] disabled:opacity-60"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <KeyRound className="h-4 w-4" />
                  )}
                  <span>{submitting ? 'A enviar...' : 'Enviar Link de Recuperação'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="w-full text-center text-xs font-semibold text-[#1666F5] hover:underline"
                >
                  Voltar para o Login
                </button>
              </form>
            )}

            {mode === 'recovery' && (
              <form onSubmit={handleSubmitRecovery} className="mt-6 space-y-3.5">
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Nova palavra-passe (mín. 6 caracteres)"
                    className="w-full rounded-xl border border-slate-200 bg-[#F3F6FA] py-2.5 pl-10 pr-10 text-sm text-[#0F2347] placeholder:text-slate-400 focus:border-[#137A3D] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirmar nova palavra-passe"
                    className="w-full rounded-xl border border-slate-200 bg-[#F3F6FA] py-2.5 pl-10 pr-4 text-sm text-[#0F2347] placeholder:text-slate-400 focus:border-[#137A3D] focus:bg-white focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#137A3D] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0E6431] disabled:opacity-60"
                >
                  <KeyRound className="h-4 w-4" />
                  <span>Guardar Nova Palavra-passe</span>
                </button>
              </form>
            )}

            {mode === 'login' && (
              <>
                <div className="my-4 flex items-center gap-3 text-xs text-slate-400">
                  <span className="h-px flex-1 bg-slate-200" />
                  <span>ou</span>
                  <span className="h-px flex-1 bg-slate-200" />
                </div>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleGoogleClick}
                  className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-[#0F2347] transition-colors hover:bg-slate-50 disabled:opacity-60"
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                  <span>Entrar com Google</span>
                </button>

                <div className="mt-4 text-center">
                  <button
                    type="button"
                    onClick={() => switchMode('register')}
                    className="text-xs font-semibold text-[#137A3D] hover:underline"
                  >
                    Não tem conta? Registar nova igreja ou utilizador
                  </button>
                </div>
              </>
            )}

            {/* Security Footer Banner matching mockup */}
            <div className="mt-5 flex items-center justify-center gap-2.5 rounded-xl bg-[#EAF6EE] px-4 py-3 text-left">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#137A3D] text-white">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div className="leading-tight">
                <p className="text-xs font-semibold text-[#0F2347]">
                  Os seus dados estão seguros connosco.
                </p>
                <p className="text-[11px] text-[#0D6E36]">
                  Protegemos a sua privacidade.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Subtle bottom spacer on desktop to keep floating card balanced */}
        <div className="hidden lg:block h-6" />
      </main>
    </div>
  );
};
