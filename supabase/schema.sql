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
  baptism_status TEXT NOT NULL CHECK (baptism_status IN ('Batizado', 'Não Batizado', 'Em Preparação')),
  baptism_date TEXT,
  baptism_place TEXT,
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
BEGIN
  -- Se o utilizador foi pré-cadastrado numa organização pelo email, vincula automaticamente
  SELECT * INTO matched_org_user
  FROM public.organization_users
  WHERE lower(email) = lower(NEW.email)
    AND status = 'Ativo'
  ORDER BY created_at DESC
  LIMIT 1;

  IF FOUND THEN
    INSERT INTO public.user_profiles (
      id, organization_id, full_name, email, username, phone, role, church_role,
      congregation, province_scope, municipality_scope, department_scope, member_id, status, last_access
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
      'Ativo',
      to_char(NOW(), 'YYYY-MM-DD')
    ) ON CONFLICT (id) DO NOTHING;

    UPDATE public.organization_users SET auth_user_id = NEW.id WHERE id = matched_org_user.id;
  ELSE
    meta_role := COALESCE(NEW.raw_user_meta_data->>'role', 'Administrador Geral da Organização');
    -- Bloqueia auto-promoção para Super Administrador no registo público
    IF meta_role = 'Super Administrador da Plataforma' THEN
      meta_role := 'Membro';
    END IF;

    INSERT INTO public.user_profiles (
      id, full_name, email, phone, role, congregation, status, last_access
    ) VALUES (
      NEW.id,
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
    public.has_org_role(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Presidente / Líder Nacional',
      'Administrador Provincial',
      'Administrador Municipal',
      'Pastor / Dirigente Local',
      'Secretário'
    ])
    OR (
      public.has_org_role(organization_id, ARRAY['Membro'])
      AND id = public.current_user_member_id()
    )
  );

DROP POLICY IF EXISTS members_insert ON public.members;
CREATE POLICY members_insert ON public.members FOR INSERT
  WITH CHECK (
    public.has_org_role(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Pastor / Dirigente Local',
      'Secretário'
    ])
  );

DROP POLICY IF EXISTS members_update ON public.members;
CREATE POLICY members_update ON public.members FOR UPDATE
  USING (
    public.has_org_role(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Administrador Provincial',
      'Pastor / Dirigente Local',
      'Secretário'
    ])
  )
  WITH CHECK (
    public.has_org_role(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Administrador Provincial',
      'Pastor / Dirigente Local',
      'Secretário'
    ])
  );

DROP POLICY IF EXISTS members_delete ON public.members;
CREATE POLICY members_delete ON public.members FOR DELETE
  USING (
    public.has_org_role(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Pastor / Dirigente Local',
      'Secretário'
    ])
  );

-- FINANCIAL TRANSACTIONS (Exclusivo Tesoureiro, Admin Geral e Presidente Nacional)
DROP POLICY IF EXISTS finance_select ON public.financial_transactions;
CREATE POLICY finance_select ON public.financial_transactions FOR SELECT
  USING (
    public.has_org_role(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Presidente / Líder Nacional',
      'Tesoureiro'
    ])
  );

DROP POLICY IF EXISTS finance_write ON public.financial_transactions;
CREATE POLICY finance_write ON public.financial_transactions FOR ALL
  USING (
    public.has_org_role(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Tesoureiro'
    ])
  )
  WITH CHECK (
    public.has_org_role(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Tesoureiro'
    ])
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
    public.has_org_role(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Administrador Provincial',
      'Administrador Municipal',
      'Pastor / Dirigente Local',
      'Secretário',
      'Chefe de Departamento'
    ])
  )
  WITH CHECK (
    public.has_org_role(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Administrador Provincial',
      'Administrador Municipal',
      'Pastor / Dirigente Local',
      'Secretário',
      'Chefe de Departamento'
    ])
  );

-- WORKER SCHEDULES
DROP POLICY IF EXISTS schedules_select ON public.worker_schedules;
CREATE POLICY schedules_select ON public.worker_schedules FOR SELECT
  USING (
    public.has_org_role(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Pastor / Dirigente Local',
      'Secretário',
      'Chefe de Departamento'
    ])
  );

DROP POLICY IF EXISTS schedules_write ON public.worker_schedules;
CREATE POLICY schedules_write ON public.worker_schedules FOR ALL
  USING (
    public.has_org_role(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Pastor / Dirigente Local',
      'Secretário',
      'Chefe de Departamento'
    ])
  )
  WITH CHECK (
    public.has_org_role(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Pastor / Dirigente Local',
      'Secretário',
      'Chefe de Departamento'
    ])
  );

-- CONGREGATIONS
DROP POLICY IF EXISTS congregations_select ON public.congregations;
CREATE POLICY congregations_select ON public.congregations FOR SELECT
  USING (
    public.has_org_role(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Presidente / Líder Nacional',
      'Administrador Provincial',
      'Administrador Municipal'
    ])
  );

DROP POLICY IF EXISTS congregations_write ON public.congregations;
CREATE POLICY congregations_write ON public.congregations FOR ALL
  USING (
    public.has_org_role(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Administrador Provincial',
      'Administrador Municipal'
    ])
  )
  WITH CHECK (
    public.has_org_role(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Administrador Provincial',
      'Administrador Municipal'
    ])
  );

-- DEPARTMENTS
DROP POLICY IF EXISTS departments_select ON public.departments;
CREATE POLICY departments_select ON public.departments FOR SELECT
  USING (
    public.has_org_role(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Presidente / Líder Nacional',
      'Pastor / Dirigente Local',
      'Chefe de Departamento',
      'Professor / Monitor'
    ])
  );

DROP POLICY IF EXISTS departments_write ON public.departments;
CREATE POLICY departments_write ON public.departments FOR ALL
  USING (
    public.has_org_role(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Pastor / Dirigente Local',
      'Chefe de Departamento'
    ])
  )
  WITH CHECK (
    public.has_org_role(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Pastor / Dirigente Local',
      'Chefe de Departamento'
    ])
  );

-- EBD CLASSES
DROP POLICY IF EXISTS ebd_select ON public.ebd_classes;
CREATE POLICY ebd_select ON public.ebd_classes FOR SELECT
  USING (
    public.has_org_role(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Presidente / Líder Nacional',
      'Pastor / Dirigente Local',
      'Chefe de Departamento',
      'Professor / Monitor'
    ])
  );

DROP POLICY IF EXISTS ebd_write ON public.ebd_classes;
CREATE POLICY ebd_write ON public.ebd_classes FOR ALL
  USING (
    public.has_org_role(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Pastor / Dirigente Local',
      'Chefe de Departamento',
      'Professor / Monitor'
    ])
  )
  WITH CHECK (
    public.has_org_role(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Pastor / Dirigente Local',
      'Chefe de Departamento',
      'Professor / Monitor'
    ])
  );

-- PASTORAL VISITS (Sigilo Pastoral)
DROP POLICY IF EXISTS pastoral_select ON public.pastoral_visits;
CREATE POLICY pastoral_select ON public.pastoral_visits FOR SELECT
  USING (
    public.has_org_role(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Pastor / Dirigente Local'
    ])
  );

DROP POLICY IF EXISTS pastoral_write ON public.pastoral_visits;
CREATE POLICY pastoral_write ON public.pastoral_visits FOR ALL
  USING (
    public.has_org_role(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Pastor / Dirigente Local'
    ])
  )
  WITH CHECK (
    public.has_org_role(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Pastor / Dirigente Local'
    ])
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
    public.has_org_role(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Presidente / Líder Nacional',
      'Administrador Provincial',
      'Administrador Municipal',
      'Pastor / Dirigente Local',
      'Secretário',
      'Chefe de Departamento'
    ])
  )
  WITH CHECK (
    public.has_org_role(organization_id, ARRAY[
      'Administrador Geral da Organização',
      'Presidente / Líder Nacional',
      'Administrador Provincial',
      'Administrador Municipal',
      'Pastor / Dirigente Local',
      'Secretário',
      'Chefe de Departamento'
    ])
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

-- 5. ATIVAR REALTIME EM TODAS AS TABELAS SINCRONIZADAS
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
