import { createClient, SupabaseClient } from '@supabase/supabase-js';

function normalizeSupabaseUrl(rawUrl?: string): string {
  if (!rawUrl) return '';
  return rawUrl
    .trim()
    .replace(/\/rest\/v1\/?$/i, '')
    .replace(/\/+$/, '');
}

const supabaseUrl = normalizeSupabaseUrl(import.meta.env.VITE_SUPABASE_URL);
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: 'eclesiagest_supabase_auth_v1',
      },
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    })
  : null;

/**
 * Creates a non-persisting client used strictly when an admin provisions
 * a new user account via Auth signUp without replacing their own session.
 */
export function createEphemeralAuthClient(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export function isSchemaMissingError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const err = error as { code?: string; message?: string; status?: number };
  const msg = (err.message ?? '').toLowerCase();
  return (
    err.code === 'PGRST205' ||
    err.code === '42P01' ||
    err.status === 404 ||
    msg.includes('could not find the table') ||
    msg.includes('does not exist')
  );
}

export function formatSupabaseError(error: unknown, fallback = 'Ocorreu um erro ao comunicar com o servidor.'): string {
  if (!error) return fallback;
  if (typeof error === 'string') return error;
  const err = error as { code?: string; message?: string };
  const msg = (err.message ?? '').toLowerCase();

  if (isSchemaMissingError(error)) {
    return 'As tabelas da base de dados ainda não foram criadas no Supabase. Execute o script SQL de estrutura na sua consola Supabase.';
  }
  if (msg.includes('invalid login credentials')) {
    return 'E-mail ou palavra-passe incorretos.';
  }
  if (msg.includes('email not confirmed')) {
    return 'Confirme o seu e-mail através da ligação enviada para a sua caixa de correio antes de entrar.';
  }
  if (msg.includes('user already registered')) {
    return 'Este endereço de e-mail já está registado.';
  }
  if (msg.includes('password should be at least')) {
    return 'A palavra-passe deve ter pelo menos 6 caracteres.';
  }
  if (msg.includes('permission denied for table')) {
    return 'Permissão de acesso à tabela ainda não concedida no Supabase. Execute o comando GRANT para o papel authenticated no SQL Editor.';
  }
  if (msg.includes('row-level security') || err.code === '42501') {
    return 'Acesso negado pelas regras de segurança (RLS): o seu perfil não tem permissão para esta operação.';
  }
  if (msg.includes('rate limit') || msg.includes('too many requests')) {
    return 'Demasiadas tentativas seguidas. Aguarde alguns instantes e tente novamente.';
  }
  if (msg.includes('network') || msg.includes('failed to fetch')) {
    return 'Sem ligação ao servidor Supabase. Verifique a sua ligação à internet.';
  }
  return err.message || fallback;
}
