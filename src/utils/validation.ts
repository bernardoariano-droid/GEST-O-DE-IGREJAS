export interface ValidationResult {
  valid: boolean;
  error?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function sanitizeText(value: string, maxLength = 500): string {
  return value.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLength);
}

export function validateEmail(email: string): ValidationResult {
  const clean = email.trim().toLowerCase();
  if (!clean) {
    return { valid: false, error: 'Informe o endereço de e-mail.' };
  }
  if (!EMAIL_REGEX.test(clean) || clean.length > 254) {
    return { valid: false, error: 'Formato de e-mail inválido.' };
  }
  return { valid: true };
}

export function validatePassword(password: string): ValidationResult {
  if (!password || password.length < 6) {
    return { valid: false, error: 'A palavra-passe deve conter no mínimo 6 caracteres.' };
  }
  if (password.length > 128) {
    return { valid: false, error: 'A palavra-passe excede o limite permitido.' };
  }
  return { valid: true };
}

export function validateRequiredText(value: string, fieldLabel: string, minLen = 2, maxLen = 200): ValidationResult {
  const clean = sanitizeText(value, maxLen);
  if (clean.length < minLen) {
    return {
      valid: false,
      error: `O campo "${fieldLabel}" deve ter pelo menos ${minLen} caracteres.`,
    };
  }
  return { valid: true };
}

export function validatePositiveAmount(amount: number, fieldLabel = 'Valor'): ValidationResult {
  if (!Number.isFinite(amount) || amount <= 0) {
    return { valid: false, error: `${fieldLabel} deve ser um montante numérico positivo.` };
  }
  if (amount > 1_000_000_000_000) {
    return { valid: false, error: `${fieldLabel} excede o limite suportado.` };
  }
  return { valid: true };
}

export function validateIsoDate(dateStr: string, fieldLabel = 'Data'): ValidationResult {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return { valid: false, error: `${fieldLabel} inválida (use o formato AAAA-MM-DD).` };
  }
  const parsed = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return { valid: false, error: `${fieldLabel} inválida.` };
  }
  return { valid: true };
}
