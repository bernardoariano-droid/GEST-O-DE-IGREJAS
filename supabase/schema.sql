-- =============================================================================
-- EclesiaGest — Schema Completo, Triggers, Realtime & Row Level Security (RLS)
-- Execute este script no SQL Editor do seu projecto Supabase.
-- =============================================================================

-- 1. TABELAS PRINCIPAIS
CREATE TABLE IF NOT EXISTS public.organizations (
  id TEXT PRIMARY KEY,
  owner_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 2),
  organization_type TEXT NOT NULL,
  congregation TEXT NOT NULL DEFAULT 'Sede Principal',
  province TEXT NOT NULL,
  municipality TEXT NOT NULL,
  address TEXT NOT NULL DEFAULT '',
  pastor_name TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  tax_id TEXT,
  account_status TEXT NOT NULL DEFAULT 'Ativa' CHECK (account_status IN ('Ativa', 'Em Verificação', 'Suspensa')),
  subscription_plan TEXT NOT NULL DEFAULT 'Essencial' CHECK (subscription_plan IN ('Gratuito', 'Essencial', 'Institucional', 'Denominação')),
  subscription_status TEXT NOT NULL DEFAULT 'Ativa' CHECK (subscription_status IN ('Ativa', 'Em Teste', 'Suspensa')),
  support_access_granted BOOLEAN NOT NULL DEFAULT FALSE,
  document_header JSONB,
  structure JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  organization_id TEXT REFERENCES public.organizations(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  username TEXT,
  phone TEXT,
  role TEXT NOT NULL DEFAULT 'Administrador Geral da Organização',
  church_role TEXT,
  congregation TEXT NOT NULL DEFAULT 'Sede Principal',
  province_scope TEXT,
  municipality_scope TEXT,
  department_scope TEXT,
  member_id TEXT,
  custom_permissions JSONB,
  status TEXT NOT NULL DEFAULT 'Ativo' CHECK (status IN ('Ativo', 'Suspenso')),
  last_access TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.organization_users (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  auth_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  email TEXT,
  username TEXT,
  phone TEXT,
  role TEXT NOT NULL,
  church_role TEXT,
  congregation TEXT NOT NULL DEFAULT 'Sede Principal',
  province_scope TEXT,
  municipality_scope TEXT,
  department_scope TEXT,
  member_id TEXT,
  custom_permissions JSONB,
  status TEXT NOT NULL DEFAULT 'Ativo' CHECK (status IN ('Ativo', 'Suspenso')),
  last_access TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.members (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  member_code TEXT NOT NULL,
  full_name TEXT NOT NULL,
  gender TEXT NOT NULL CHECK (gender IN ('Masculino', 'Feminino')),
  birth_date TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  province TEXT NOT NULL DEFAULT 'Luanda',
  municipality TEXT NOT NULL DEFAULT '',
  neighborhood TEXT NOT NULL DEFAULT '',
  marital_status TEXT NOT NULL DEFAULT 'Solteiro(a)',
  role TEXT NOT NULL DEFAULT 'Membro',
  member_category TEXT,
  congregation_name TEXT,
  conversion_date TEXT,
  baptism_status TEXT NOT NULL CHECK (baptism_status IN ('Batizado', 'Não Batizado', 'Em Preparação')),
  baptism_date TEXT,
  baptism_place TEXT,
  consecration_date TEXT,
  consecration_role TEXT,
  member_since TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Ativo' CHECK (status IN ('Ativo', 'Afastado', 'Transferido')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.financial_transactions (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  receipt_code TEXT NOT NULL,
  date TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('Entrada', 'Saída')),
  category TEXT NOT NULL,
  amount NUMERIC(15, 2) NOT NULL CHECK (amount > 0),
  payment_method TEXT NOT NULL,
  member_id TEXT,
  member_name TEXT,
  service_ref TEXT,
  description TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.church_events (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  type TEXT NOT NULL,
  date TEXT NOT NULL,
  time TEXT NOT NULL,
  location TEXT NOT NULL DEFAULT '',
  preacher TEXT NOT NULL DEFAULT '',
  theme TEXT,
  status TEXT NOT NULL CHECK (status IN ('Realizado', 'Agendado', 'Cancelado')),
  attendance_adults INTEGER NOT NULL DEFAULT 0 CHECK (attendance_adults >= 0),
  attendance_children INTEGER NOT NULL DEFAULT 0 CHECK (attendance_children >= 0),
  visitors INTEGER NOT NULL DEFAULT 0 CHECK (visitors >= 0),
  decisions INTEGER NOT NULL DEFAULT 0 CHECK (decisions >= 0),
  offering_amount NUMERIC(15, 2) NOT NULL DEFAULT 0 CHECK (offering_amount >= 0),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.worker_schedules (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  time TEXT NOT NULL,
  service_name TEXT NOT NULL,
  department TEXT NOT NULL,
  worker_id TEXT,
  worker_name TEXT NOT NULL,
  backup_worker_name TEXT,
  status TEXT NOT NULL CHECK (status IN ('Confirmado', 'Pendente', 'Concluído', 'Substituído')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.congregations (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  province TEXT NOT NULL,
  municipality TEXT NOT NULL,
  address TEXT NOT NULL DEFAULT '',
  leader_name TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  members_estimate INTEGER NOT NULL DEFAULT 0 CHECK (members_estimate >= 0),
  status TEXT NOT NULL CHECK (status IN ('Ativa', 'Em Implantação')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.departments (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  leader_name TEXT NOT NULL DEFAULT '',
  meeting_schedule TEXT NOT NULL DEFAULT '',
  members_count INTEGER NOT NULL DEFAULT 0 CHECK (members_count >= 0),
  description TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK (status IN ('Ativo', 'Inativo')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.ebd_classes (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  age_group TEXT NOT NULL DEFAULT '',
  teacher_name TEXT NOT NULL DEFAULT '',
  schedule TEXT NOT NULL DEFAULT '',
  room TEXT NOT NULL DEFAULT '',
  enrolled_count INTEGER NOT NULL DEFAULT 0 CHECK (enrolled_count >= 0),
  last_lesson_title TEXT NOT NULL DEFAULT '',
  last_lesson_date TEXT NOT NULL DEFAULT '',
  last_attendance_count INTEGER NOT NULL DEFAULT 0 CHECK (last_attendance_count >= 0),
  status TEXT NOT NULL CHECK (status IN ('Ativa', 'Concluída')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.pastoral_visits (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  member_id TEXT,
  member_name TEXT NOT NULL,
  care_type TEXT NOT NULL,
  assigned_to TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK (status IN ('Pendente', 'Em Acompanhamento', 'Concluído')),
  summary TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.church_notices (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  title TEXT NOT NULL,
  audience TEXT NOT NULL,
  channel TEXT NOT NULL,
  author TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL DEFAULT '',
  pinned BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id TEXT PRIMARY KEY,
  organization_id TEXT REFERENCES public.organizations(id) ON DELETE SET NULL,
  timestamp TEXT NOT NULL,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  target TEXT NOT NULL,
  details TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.support_tickets (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  organization_name TEXT NOT NULL,
  requester_name TEXT NOT NULL,
  subject TEXT NOT NULL,
  priority TEXT NOT NULL CHECK (priority IN ('Normal', 'Alta', 'Crítica')),
  status TEXT NOT NULL CHECK (status IN ('Aberto', 'Em Análise', 'Resolvido')),
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ÍNDICES PARA PERFORMANCE POR ORGANIZAÇÃO
CREATE INDEX IF NOT EXISTS idx_user_profiles_org ON public.user_profiles(organization_id);
CREATE INDEX IF NOT EXISTS idx_org_users_org ON public.organization_users(organization_id);
CREATE INDEX IF NOT EXISTS idx_members_org ON public.members(organization_id);
CREATE INDEX IF NOT EXISTS idx_transactions_org ON public.financial_transactions(organization_id);
CREATE INDEX IF NOT EXISTS idx_events_org ON public.church_events(organization_id);
CREATE INDEX IF NOT EXISTS idx_schedules_org ON public.worker_schedules(organization_id);
CREATE INDEX IF NOT EXISTS idx_congregations_org ON public.congregations(organization_id);
CREATE INDEX IF NOT EXISTS idx_departments_org ON public.departments(organization_id);
CREATE INDEX IF NOT EXISTS idx_ebd_org ON public.ebd_classes(organization_id);
CREATE INDEX IF NOT EXISTS idx_pastoral_org ON public.pastoral_visits(organization_id);
CREATE INDEX IF NOT EXISTS idx_notices_org ON public.church_notices(organization_id);
CREATE INDEX IF NOT EXISTS idx_tickets_org ON public.support_tickets(organization_id);

-- Garantir colunas em bases de dados já existentes (migração segura idempotente)
ALTER TABLE public.user_profiles ADD COLUMN IF NOT EXISTS username TEXT;
ALTER TABLE public.user_profiles ADD COLUMN IF NOT EXISTS church_role TEXT;
ALTER TABLE public.user_profiles ADD COLUMN IF NOT EXISTS congregation TEXT NOT NULL DEFAULT 'Sede Principal';
ALTER TABLE public.user_profiles ADD COLUMN IF NOT EXISTS province_scope TEXT;
ALTER TABLE public.user_profiles ADD COLUMN IF NOT EXISTS municipality_scope TEXT;
ALTER TABLE public.user_profiles ADD COLUMN IF NOT EXISTS department_scope TEXT;
ALTER TABLE public.user_profiles ADD COLUMN IF NOT EXISTS member_id TEXT;
ALTER TABLE public.user_profiles ADD COLUMN IF NOT EXISTS custom_permissions JSONB;

ALTER TABLE public.organization_users ADD COLUMN IF NOT EXISTS auth_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.organization_users ADD COLUMN IF NOT EXISTS username TEXT;
ALTER TABLE public.organization_users ADD COLUMN IF NOT EXISTS church_role TEXT;
ALTER TABLE public.organization_users ADD COLUMN IF NOT EXISTS congregation TEXT NOT NULL DEFAULT 'Sede Principal';
ALTER TABLE public.organization_users ADD COLUMN IF NOT EXISTS province_scope TEXT;
ALTER TABLE public.organization_users ADD COLUMN IF NOT EXISTS municipality_scope TEXT;
ALTER TABLE public.organization_users ADD COLUMN IF NOT EXISTS department_scope TEXT;
ALTER TABLE public.organization_users ADD COLUMN IF NOT EXISTS member_id TEXT;
ALTER TABLE public.organization_users ADD COLUMN IF NOT EXISTS custom_permissions JSONB;

ALTER TABLE public.members ADD COLUMN IF NOT EXISTS conversion_date TEXT;
ALTER TABLE public.members ADD COLUMN IF NOT EXISTS consecration_date TEXT;
ALTER TABLE public.members ADD COLUMN IF NOT EXISTS consecration_role TEXT;

-- 2. FUNÇÕES AUXILIARES DE SEGURANÇA (SECURITY DEFINER)
CREATE OR REPLACE FUNCTION public.current_user_org_id()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT organization_id FROM public.user_profiles WHERE id = auth.uid() LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.user_profiles WHERE id = auth.uid() AND status = 'Ativo' LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.current_user_member_id()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT member_id FROM public.user_profiles WHERE id = auth.uid() LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(public.current_user_role() = 'Super Administrador da Plataforma', FALSE);
$$;

CREATE OR REPLACE FUNCTION public.same_active_org(org_id TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT org_id IS NOT NULL AND org_id = public.current_user_org_id();
$$;

CREATE OR REPLACE FUNCTION public.has_org_role(org_id TEXT, allowed_roles TEXT[])
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.same_active_org(org_id) AND (public.current_user_role() = ANY(allowed_roles));
$$;

CREATE OR REPLACE FUNCTION public.has_org_permission(
  org_id TEXT,
  allowed_roles TEXT[],
  perm_key TEXT DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.same_active_org(org_id)
    AND EXISTS (
      SELECT 1
      FROM public.user_profiles up
      WHERE up.id = auth.uid()
        AND up.status = 'Ativo'
        AND (
          up.role = ANY(allowed_roles)
          OR (
            perm_key IS NOT NULL
            AND COALESCE((up.custom_permissions ->> perm_key)::boolean, FALSE) = TRUE
          )
        )
    );
$$;

-- Trigger para manter updated_at atualizado automaticamente
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Trigger automático ao criar utilizador no Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  matched_org_user RECORD;
  meta_role TEXT;
  new_org_id TEXT;
  org_name TEXT;
BEGIN
  SELECT * INTO matched_org_user
  FROM public.organization_users
  WHERE lower(trim(COALESCE(email, ''))) = lower(trim(NEW.email))
    AND status = 'Ativo'
  ORDER BY created_at DESC
  LIMIT 1;

  IF FOUND THEN
    INSERT INTO public.user_profiles (
      id, organization_id, full_name, email, username, phone, role, church_role,
      congregation, province_scope, municipality_scope, department_scope, member_id,
      custom_permissions, status, last_access
    ) VALUES (
      NEW.id,
      matched_org_user.organization_id,
      COALESCE(NEW.raw_user_meta_data->>'full_name', matched_org_user.full_name, split_part(NEW.email, '@', 1)),
      NEW.email,
      matched_org_user.username,
      COALESCE(NEW.raw_user_meta_data->>'phone', matched_org_user.phone),
      CASE WHEN matched_org_user.role = 'Super Administrador da Plataforma' THEN 'Membro' ELSE matched_org_user.role END,
      matched_org_user.church_role,
      matched_org_user.congregation,
      matched_org_user.province_scope,
      matched_org_user.municipality_scope,
      matched_org_user.department_scope,
      matched_org_user.member_id,
      matched_org_user.custom_permissions,
      'Ativo',
      to_char(NOW(), 'YYYY-MM-DD')
    ) ON CONFLICT (id) DO NOTHING;

    UPDATE public.organization_users SET auth_user_id = NEW.id WHERE id = matched_org_user.id;
  ELSE
    meta_role := COALESCE(NEW.raw_user_meta_data->>'role', 'Administrador Geral da Organização');
    IF meta_role = 'Super Administrador da Plataforma' THEN
      meta_role := 'Membro';
    END IF;

    new_org_id := 'ORG-' || upper(substr(replace(NEW.id::text, '-', ''), 1, 8));
    org_name := COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'organization_name'), ''), 'Minha Igreja');

    IF meta_role = 'Administrador Geral da Organização' THEN
      INSERT INTO public.organizations (
        id, owner_id, name, organization_type, congregation, province, municipality,
        address, pastor_name, phone, structure
      ) VALUES (
        new_org_id,
        NEW.id,
        org_name,
        'Igreja Evangélica',
        COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'congregation'), ''), 'Sede Principal'),
        'Luanda',
        'Luanda',
        '',
        COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'full_name'), ''), split_part(NEW.email, '@', 1)),
        COALESCE(NEW.raw_user_meta_data->>'phone', ''),
        jsonb_build_object(
          'roles', jsonb_build_array('Pastor Titular', 'Pastor Auxiliar', 'Presbítero', 'Evangelista', 'Diácono / Diaconisa', 'Obreiro(a)', 'Membro'),
          'memberCategories', jsonb_build_array('Membro Efetivo', 'Catecúmeno', 'Congregado', 'Jovem', 'Adolescente'),
          'hierarchyLevels', jsonb_build_array('Centro', 'Subcentro', 'Congregação', 'Subcongregação', 'Ponto de Pregação', 'Outros'),
          'workerTerm', 'Obreiros Locais'
        )
      ) ON CONFLICT (id) DO NOTHING;
    ELSE
      new_org_id := NULL;
    END IF;

    INSERT INTO public.user_profiles (
      id, organization_id, full_name, email, phone, role, congregation, status, last_access
    ) VALUES (
      NEW.id,
      new_org_id,
      COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
      NEW.email,
      NEW.raw_user_meta_data->>'phone',
      meta_role,
      COALESCE(NEW.raw_user_meta_data->>'congregation', 'Sede Principal'),
      'Ativo',
      to_char(NOW(), 'YYYY-MM-DD')
    ) ON CONFLICT (id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- Função segura para resolver e-mail a partir de nome de utilizador ou telefone no login
CREATE OR REPLACE FUNCTION public.resolve_login_email(identifier_input TEXT)
RETURNS TEXT
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  clean_input TEXT;
  clean_username TEXT;
  digits_only TEXT;
  found_email TEXT;
BEGIN
  clean_input := lower(trim(COALESCE(identifier_input, '')));
  IF clean_input = '' THEN
    RETURN NULL;
  END IF;
  IF position('@' IN clean_input) > 1 THEN
    RETURN clean_input;
  END IF;
  clean_username := ltrim(clean_input, '@');
  digits_only := regexp_replace(clean_input, '\D', '', 'g');

  SELECT lower(email) INTO found_email
  FROM public.user_profiles
  WHERE status = 'Ativo'
    AND email <> ''
    AND (
      lower(COALESCE(username, '')) = clean_username
      OR (char_length(digits_only) >= 6 AND regexp_replace(COALESCE(phone, ''), '\D', '', 'g') = digits_only)
    )
  LIMIT 1;

  IF found_email IS NOT NULL THEN
    RETURN found_email;
  END IF;

  SELECT lower(trim(email)) INTO found_email
  FROM public.organization_users
  WHERE status = 'Ativo'
    AND COALESCE(trim(email), '') <> ''
    AND (
      lower(COALESCE(username, '')) = clean_username
      OR (char_length(digits_only) >= 6 AND regexp_replace(COALESCE(phone, ''), '\D', '', 'g') = digits_only)
    )
  LIMIT 1;

  RETURN found_email;
END;
$$;

-- Sincroniza automaticamente o perfil em user_profiles a partir de organization_users ao iniciar sessão
CREATE OR REPLACE FUNCTION public.sync_my_org_profile()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid UUID;
  user_email TEXT;
  matched_org_user RECORD;
  safe_role TEXT;
BEGIN
  uid := auth.uid();
  IF uid IS NULL THEN
    RETURN FALSE;
  END IF;

  user_email := lower(trim(COALESCE(auth.jwt() ->> 'email', '')));

  SELECT * INTO matched_org_user
  FROM public.organization_users
  WHERE status = 'Ativo'
    AND (
      auth_user_id = uid
      OR (user_email <> '' AND lower(trim(COALESCE(email, ''))) = user_email)
    )
  ORDER BY CASE WHEN auth_user_id = uid THEN 0 ELSE 1 END, created_at DESC
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;

  safe_role := CASE
    WHEN matched_org_user.role = 'Super Administrador da Plataforma' THEN 'Membro'
    ELSE matched_org_user.role
  END;

  INSERT INTO public.user_profiles (
    id, organization_id, full_name, email, username, phone, role, church_role,
    congregation, province_scope, municipality_scope, department_scope, member_id,
    custom_permissions, status, last_access
  ) VALUES (
    uid,
    matched_org_user.organization_id,
    matched_org_user.full_name,
    COALESCE(NULLIF(user_email, ''), NULLIF(lower(trim(COALESCE(matched_org_user.email, ''))), ''), ''),
    matched_org_user.username,
    matched_org_user.phone,
    safe_role,
    matched_org_user.church_role,
    matched_org_user.congregation,
    matched_org_user.province_scope,
    matched_org_user.municipality_scope,
    matched_org_user.department_scope,
    matched_org_user.member_id,
    matched_org_user.custom_permissions,
    'Ativo',
    to_char(NOW(), 'YYYY-MM-DD')
  )
  ON CONFLICT (id) DO UPDATE SET
    organization_id = EXCLUDED.organization_id,
    full_name = COALESCE(NULLIF(EXCLUDED.full_name, ''), public.user_profiles.full_name),
    username = COALESCE(EXCLUDED.username, public.user_profiles.username),
    phone = COALESCE(EXCLUDED.phone, public.user_profiles.phone),
    role = EXCLUDED.role,
    church_role = EXCLUDED.church_role,
    congregation = EXCLUDED.congregation,
    province_scope = EXCLUDED.province_scope,
    municipality_scope = EXCLUDED.municipality_scope,
    department_scope = EXCLUDED.department_scope,
    member_id = EXCLUDED.member_id,
    custom_permissions = EXCLUDED.custom_permissions,
    last_access = EXCLUDED.last_access;

  UPDATE public.organization_users
  SET auth_user_id = uid
  WHERE id = matched_org_user.id AND auth_user_id IS DISTINCT FROM uid;

  RETURN TRUE;
END;
$$;

-- Função administrativa (exclusiva do SQL Editor / postgres) para promover ou criar perfil de Super Administrador
CREATE OR REPLACE FUNCTION public.promote_super_admin(target_email TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  clean_email TEXT;
  target_user RECORD;
BEGIN
  clean_email := lower(trim(COALESCE(target_email, '')));
  IF clean_email = '' THEN
    RAISE EXCEPTION 'Informe um e-mail válido.';
  END IF;

  SELECT id, email, raw_user_meta_data INTO target_user
  FROM auth.users
  WHERE lower(trim(COALESCE(email, ''))) = clean_email
  ORDER BY created_at DESC
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Utilizador "%" não encontrado em auth.users. Crie primeiro a conta em Authentication -> Users ou no ecrã Criar Conta.', clean_email;
  END IF;

  UPDATE auth.users
  SET email_confirmed_at = COALESCE(email_confirmed_at, NOW())
  WHERE id = target_user.id;

  DELETE FROM public.organizations o
  WHERE o.owner_id = target_user.id
    AND o.name = 'Minha Igreja'
    AND NOT EXISTS (SELECT 1 FROM public.members m WHERE m.organization_id = o.id)
    AND NOT EXISTS (SELECT 1 FROM public.financial_transactions f WHERE f.organization_id = o.id);

  INSERT INTO public.user_profiles (
    id, organization_id, full_name, email, role, congregation, status, last_access
  ) VALUES (
    target_user.id,
    NULL,
    COALESCE(NULLIF(trim(target_user.raw_user_meta_data->>'full_name'), ''), 'Super Administrador'),
    target_user.email,
    'Super Administrador da Plataforma',
    'Administração da Plataforma',
    'Ativo',
    to_char(NOW(), 'YYYY-MM-DD')
  )
  ON CONFLICT (id) DO UPDATE SET
    organization_id = NULL,
    role = 'Super Administrador da Plataforma',
    congregation = 'Administração da Plataforma',
    status = 'Ativo',
    last_access = to_char(NOW(), 'YYYY-MM-DD');

  RETURN 'Super Administrador configurado para: ' || target_user.email;
END;
$$;

-- 3. ATIVAR ROW LEVEL SECURITY (RLS) EM TODAS AS TABELAS
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.financial_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.church_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.worker_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.congregations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ebd_classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pastoral_visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.church_notices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;

-- 4. POLÍTICAS RLS ESTRITAS (ISOLAMENTO POR UTILIZADOR, ORGANIZAÇÃO E PERFIL)

-- ORGANIZATIONS
DROP POLICY IF EXISTS org_select ON public.organizations;
CREATE POLICY org_select ON public.organizations FOR SELECT
  USING (
    owner_id = auth.uid()
    OR id = public.current_user_org_id()
    OR public.is_super_admin()
  );

DROP POLICY IF EXISTS org_insert ON public.organizations;
CREATE POLICY org_insert ON public.organizations FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL AND (owner_id = auth.uid() OR public.is_super_admin())
  );

DROP POLICY IF EXISTS org_update ON public.organizations;
CREATE POLICY org_update ON public.organizations FOR UPDATE
  USING (
    owner_id = auth.uid()
    OR public.has_org_role(id, ARRAY['Administrador Geral da Organização'])
    OR public.is_super_admin()
  )
  WITH CHECK (
    owner_id = auth.uid()
    OR public.has_org_role(id, ARRAY['Administrador Geral da Organização'])
    OR public.is_super_admin()
  );

DROP POLICY IF EXISTS org_delete ON public.organizations;
CREATE POLICY org_delete ON public.organizations FOR DELETE
  USING (owner_id = auth.uid() OR public.is_super_admin());

-- USER PROFILES (Nunca permite auto-atribuição de Super Admin via cliente)
DROP POLICY IF EXISTS profiles_select ON public.user_profiles;
CREATE POLICY profiles_select ON public.user_profiles FOR SELECT
  USING (
    id = auth.uid()
    OR public.has_org_role(organization_id, ARRAY['Administrador Geral da Organização'])
    OR public.is_super_admin()
  );

DROP POLICY IF EXISTS profiles_insert ON public.user_profiles;
CREATE POLICY profiles_insert ON public.user_profiles FOR INSERT
  WITH CHECK (
    id = auth.uid() AND role <> 'Super Administrador da Plataforma'
  );

DROP POLICY IF EXISTS profiles_update ON public.user_profiles;
CREATE POLICY profiles_update ON public.user_profiles FOR UPDATE
  USING (
    id = auth.uid()
    OR public.has_org_role(organization_id, ARRAY['Administrador Geral da Organização'])
  )
  WITH CHECK (
    role <> 'Super Administrador da Plataforma'
    AND (
      (id = auth.uid() AND role = public.current_user_role())
      OR public.has_org_role(organization_id, ARRAY['Administrador Geral da Organização'])
    )
  );

-- ORGANIZATION USERS
DROP POLICY IF EXISTS org_users_select ON public.organization_users;
CREATE POLICY org_users_select ON public.organization_users FOR SELECT
  USING (
    auth_user_id = auth.uid()
    OR public.has_org_role(organization_id, ARRAY['Administrador Geral da Organização'])
  );

DROP POLICY IF EXISTS org_users_write ON public.organization_users;
CREATE POLICY org_users_write ON public.organization_users FOR ALL
  USING (public.has_org_role(organization_id, ARRAY['Administrador Geral da Organização']))
  WITH CHECK (
    public.has_org_role(organization_id, ARRAY['Administrador Geral da Organização'])
    AND role <> 'Super Administrador da Plataforma'
  );

-- MEMBERS (Membro Nível 11 só lê a própria ficha; Super Admin sem acesso)
DROP POLICY IF EXISTS members_select ON public.members;
CREATE POLICY members_select ON public.members FOR SELECT
  USING (
    public.has_org_permission(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Presidente / Líder Nacional',
      'Administrador Provincial',
      'Administrador Municipal',
      'Pastor / Dirigente Local',
      'Secretário'
    ], 'readMembers')
    OR public.has_org_permission(organization_id, ARRAY['Administrador Geral da Organização'], 'manageMembers')
    OR (
      public.has_org_role(organization_id, ARRAY['Membro'])
      AND id = public.current_user_member_id()
    )
  );

DROP POLICY IF EXISTS members_insert ON public.members;
CREATE POLICY members_insert ON public.members FOR INSERT
  WITH CHECK (
    public.has_org_permission(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Pastor / Dirigente Local',
      'Secretário'
    ], 'manageMembers')
  );

DROP POLICY IF EXISTS members_update ON public.members;
CREATE POLICY members_update ON public.members FOR UPDATE
  USING (
    public.has_org_permission(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Administrador Provincial',
      'Pastor / Dirigente Local',
      'Secretário'
    ], 'manageMembers')
  )
  WITH CHECK (
    public.has_org_permission(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Administrador Provincial',
      'Pastor / Dirigente Local',
      'Secretário'
    ], 'manageMembers')
  );

DROP POLICY IF EXISTS members_delete ON public.members;
CREATE POLICY members_delete ON public.members FOR DELETE
  USING (
    public.has_org_permission(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Pastor / Dirigente Local',
      'Secretário'
    ], 'manageMembers')
  );

-- FINANCIAL TRANSACTIONS (Exclusivo Tesoureiro, Admin Geral, Presidente Nacional ou permissão explícita)
DROP POLICY IF EXISTS finance_select ON public.financial_transactions;
CREATE POLICY finance_select ON public.financial_transactions FOR SELECT
  USING (
    public.has_org_permission(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Presidente / Líder Nacional',
      'Tesoureiro'
    ], 'manageFinance')
  );

DROP POLICY IF EXISTS finance_write ON public.financial_transactions;
CREATE POLICY finance_write ON public.financial_transactions FOR ALL
  USING (
    public.has_org_permission(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Tesoureiro'
    ], 'manageFinance')
  )
  WITH CHECK (
    public.has_org_permission(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Tesoureiro'
    ], 'manageFinance')
  );

-- CHURCH EVENTS
DROP POLICY IF EXISTS events_select ON public.church_events;
CREATE POLICY events_select ON public.church_events FOR SELECT
  USING (
    public.same_active_org(organization_id) AND NOT public.is_super_admin()
  );

DROP POLICY IF EXISTS events_write ON public.church_events;
CREATE POLICY events_write ON public.church_events FOR ALL
  USING (
    public.has_org_permission(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Administrador Provincial',
      'Administrador Municipal',
      'Pastor / Dirigente Local',
      'Secretário',
      'Chefe de Departamento'
    ], 'manageEvents')
  )
  WITH CHECK (
    public.has_org_permission(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Administrador Provincial',
      'Administrador Municipal',
      'Pastor / Dirigente Local',
      'Secretário',
      'Chefe de Departamento'
    ], 'manageEvents')
  );

-- WORKER SCHEDULES
DROP POLICY IF EXISTS schedules_select ON public.worker_schedules;
CREATE POLICY schedules_select ON public.worker_schedules FOR SELECT
  USING (
    public.has_org_permission(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Pastor / Dirigente Local',
      'Secretário',
      'Chefe de Departamento'
    ], 'manageDepartments')
  );

DROP POLICY IF EXISTS schedules_write ON public.worker_schedules;
CREATE POLICY schedules_write ON public.worker_schedules FOR ALL
  USING (
    public.has_org_permission(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Pastor / Dirigente Local',
      'Secretário',
      'Chefe de Departamento'
    ], 'manageDepartments')
  )
  WITH CHECK (
    public.has_org_permission(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Pastor / Dirigente Local',
      'Secretário',
      'Chefe de Departamento'
    ], 'manageDepartments')
  );

-- CONGREGATIONS
DROP POLICY IF EXISTS congregations_select ON public.congregations;
CREATE POLICY congregations_select ON public.congregations FOR SELECT
  USING (
    public.has_org_permission(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Presidente / Líder Nacional',
      'Administrador Provincial',
      'Administrador Municipal'
    ], 'manageCongregations')
  );

DROP POLICY IF EXISTS congregations_write ON public.congregations;
CREATE POLICY congregations_write ON public.congregations FOR ALL
  USING (
    public.has_org_permission(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Administrador Provincial',
      'Administrador Municipal'
    ], 'manageCongregations')
  )
  WITH CHECK (
    public.has_org_permission(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Administrador Provincial',
      'Administrador Municipal'
    ], 'manageCongregations')
  );

-- DEPARTMENTS
DROP POLICY IF EXISTS departments_select ON public.departments;
CREATE POLICY departments_select ON public.departments FOR SELECT
  USING (
    public.has_org_permission(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Presidente / Líder Nacional',
      'Pastor / Dirigente Local',
      'Chefe de Departamento',
      'Professor / Monitor'
    ], 'manageDepartments')
  );

DROP POLICY IF EXISTS departments_write ON public.departments;
CREATE POLICY departments_write ON public.departments FOR ALL
  USING (
    public.has_org_permission(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Pastor / Dirigente Local',
      'Chefe de Departamento'
    ], 'manageDepartments')
  )
  WITH CHECK (
    public.has_org_permission(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Pastor / Dirigente Local',
      'Chefe de Departamento'
    ], 'manageDepartments')
  );

-- EBD CLASSES
DROP POLICY IF EXISTS ebd_select ON public.ebd_classes;
CREATE POLICY ebd_select ON public.ebd_classes FOR SELECT
  USING (
    public.has_org_permission(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Presidente / Líder Nacional',
      'Pastor / Dirigente Local',
      'Chefe de Departamento',
      'Professor / Monitor'
    ], 'manageEbd')
  );

DROP POLICY IF EXISTS ebd_write ON public.ebd_classes;
CREATE POLICY ebd_write ON public.ebd_classes FOR ALL
  USING (
    public.has_org_permission(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Pastor / Dirigente Local',
      'Chefe de Departamento',
      'Professor / Monitor'
    ], 'manageEbd')
  )
  WITH CHECK (
    public.has_org_permission(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Pastor / Dirigente Local',
      'Chefe de Departamento',
      'Professor / Monitor'
    ], 'manageEbd')
  );

-- PASTORAL VISITS (Sigilo Pastoral)
DROP POLICY IF EXISTS pastoral_select ON public.pastoral_visits;
CREATE POLICY pastoral_select ON public.pastoral_visits FOR SELECT
  USING (
    public.has_org_permission(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Pastor / Dirigente Local'
    ], 'managePastoral')
  );

DROP POLICY IF EXISTS pastoral_write ON public.pastoral_visits;
CREATE POLICY pastoral_write ON public.pastoral_visits FOR ALL
  USING (
    public.has_org_permission(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Pastor / Dirigente Local'
    ], 'managePastoral')
  )
  WITH CHECK (
    public.has_org_permission(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Pastor / Dirigente Local'
    ], 'managePastoral')
  );

-- CHURCH NOTICES
DROP POLICY IF EXISTS notices_select ON public.church_notices;
CREATE POLICY notices_select ON public.church_notices FOR SELECT
  USING (
    public.same_active_org(organization_id) AND NOT public.is_super_admin()
  );

DROP POLICY IF EXISTS notices_write ON public.church_notices;
CREATE POLICY notices_write ON public.church_notices FOR ALL
  USING (
    public.has_org_permission(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Presidente / Líder Nacional',
      'Administrador Provincial',
      'Administrador Municipal',
      'Pastor / Dirigente Local',
      'Secretário',
      'Chefe de Departamento'
    ], 'manageCommunications')
  )
  WITH CHECK (
    public.has_org_permission(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Presidente / Líder Nacional',
      'Administrador Provincial',
      'Administrador Municipal',
      'Pastor / Dirigente Local',
      'Secretário',
      'Chefe de Departamento'
    ], 'manageCommunications')
  );

-- AUDIT LOGS & SUPPORT TICKETS
DROP POLICY IF EXISTS audit_select ON public.audit_logs;
CREATE POLICY audit_select ON public.audit_logs FOR SELECT
  USING (public.is_super_admin() OR public.same_active_org(organization_id));

DROP POLICY IF EXISTS audit_insert ON public.audit_logs;
CREATE POLICY audit_insert ON public.audit_logs FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL AND (public.is_super_admin() OR public.same_active_org(organization_id) OR organization_id IS NULL));

DROP POLICY IF EXISTS audit_delete ON public.audit_logs;
CREATE POLICY audit_delete ON public.audit_logs FOR DELETE
  USING (public.is_super_admin());

DROP POLICY IF EXISTS tickets_select ON public.support_tickets;
CREATE POLICY tickets_select ON public.support_tickets FOR SELECT
  USING (public.is_super_admin() OR public.same_active_org(organization_id));

DROP POLICY IF EXISTS tickets_write ON public.support_tickets;
CREATE POLICY tickets_write ON public.support_tickets FOR ALL
  USING (public.is_super_admin() OR public.has_org_role(organization_id, ARRAY['Administrador Geral da Organização']))
  WITH CHECK (public.is_super_admin() OR public.has_org_role(organization_id, ARRAY['Administrador Geral da Organização']));

-- 5. PRIVILÉGIOS DE ESQUEMA E TABELAS (O RLS CONTINUA A APLICAR-SE ESTRITAMENTE)
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON FUNCTION public.resolve_login_email(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sync_my_org_profile() TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_org_permission(TEXT, TEXT[], TEXT) TO authenticated;
REVOKE ALL ON FUNCTION public.promote_super_admin(TEXT) FROM PUBLIC, anon, authenticated;

-- 6. ATIVAR REALTIME EM TODAS AS TABELAS SINCRONIZADAS
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'organizations',
    'user_profiles',
    'organization_users',
    'members',
    'financial_transactions',
    'church_events',
    'worker_schedules',
    'congregations',
    'departments',
    'ebd_classes',
    'pastoral_visits',
    'church_notices',
    'audit_logs',
    'support_tickets'
  ]
  LOOP
    BEGIN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
    EXCEPTION WHEN duplicate_object THEN
      NULL;
    END;
  END LOOP;
END $$;

-- 7. SUPABASE STORAGE — LOGOMARCAS DAS ORGANIZAÇÕES (BUCKET & RLS)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'organization-logos',
  'organization-logos',
  TRUE,
  2097152,
  ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS logos_public_read ON storage.objects;
CREATE POLICY logos_public_read ON storage.objects FOR SELECT
  USING (bucket_id = 'organization-logos');

DROP POLICY IF EXISTS logos_org_insert ON storage.objects;
CREATE POLICY logos_org_insert ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'organization-logos'
    AND auth.uid() IS NOT NULL
    AND (
      public.is_super_admin()
      OR public.has_org_role(
        (storage.foldername(name))[1],
        ARRAY['Administrador Geral da Organização']
      )
      OR EXISTS (
        SELECT 1 FROM public.organizations o
        WHERE o.id = (storage.foldername(name))[1]
          AND o.owner_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS logos_org_update ON storage.objects;
CREATE POLICY logos_org_update ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'organization-logos'
    AND auth.uid() IS NOT NULL
    AND (
      public.is_super_admin()
      OR public.has_org_role(
        (storage.foldername(name))[1],
        ARRAY['Administrador Geral da Organização']
      )
      OR EXISTS (
        SELECT 1 FROM public.organizations o
        WHERE o.id = (storage.foldername(name))[1]
          AND o.owner_id = auth.uid()
      )
    )
  )
  WITH CHECK (
    bucket_id = 'organization-logos'
    AND auth.uid() IS NOT NULL
    AND (
      public.is_super_admin()
      OR public.has_org_role(
        (storage.foldername(name))[1],
        ARRAY['Administrador Geral da Organização']
      )
      OR EXISTS (
        SELECT 1 FROM public.organizations o
        WHERE o.id = (storage.foldername(name))[1]
          AND o.owner_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS logos_org_delete ON storage.objects;
CREATE POLICY logos_org_delete ON storage.objects FOR DELETE
  USING (
    bucket_id = 'organization-logos'
    AND auth.uid() IS NOT NULL
    AND (
      public.is_super_admin()
      OR public.has_org_role(
        (storage.foldername(name))[1],
        ARRAY['Administrador Geral da Organização']
      )
      OR EXISTS (
        SELECT 1 FROM public.organizations o
        WHERE o.id = (storage.foldername(name))[1]
          AND o.owner_id = auth.uid()
      )
    )
  );

