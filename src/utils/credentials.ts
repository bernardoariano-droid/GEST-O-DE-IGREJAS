import { SystemUser } from '../types/church';

export function normalizePhoneDigits(phone?: string): string {
  if (!phone) return '';
  return phone.replace(/\D+/g, '');
}

export function phonesMatch(a?: string, b?: string): boolean {
  const digitsA = normalizePhoneDigits(a);
  const digitsB = normalizePhoneDigits(b);
  if (!digitsA || !digitsB || digitsA.length < 6 || digitsB.length < 6) {
    return false;
  }
  if (digitsA === digitsB) return true;

  // Allow matching with or without +244 Angola country code (9-digit local number)
  const localA = digitsA.startsWith('244') && digitsA.length > 9 ? digitsA.slice(3) : digitsA;
  const localB = digitsB.startsWith('244') && digitsB.length > 9 ? digitsB.slice(3) : digitsB;
  return localA.length >= 6 && localA === localB;
}

export function getUserPrimaryCredential(user?: Partial<SystemUser>): string {
  if (!user) return 'gestor@eclesiagest.ao';
  if (user.email?.trim()) return user.email.trim();
  if (user.username?.trim()) return `@${user.username.trim()}`;
  if (user.phone?.trim()) return user.phone.trim();
  return user.fullName?.trim() || 'utilizador@eclesiagest.ao';
}
