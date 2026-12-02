import { ChurchProfile, DocumentHeaderConfig } from '../types/church';

export function isSafeImageSrc(src?: string): boolean {
  if (!src) return false;
  const trimmed = src.trim();
  if (!trimmed) return false;
  if (
    trimmed.startsWith('data:image/png;base64,') ||
    trimmed.startsWith('data:image/jpeg;base64,') ||
    trimmed.startsWith('data:image/jpg;base64,') ||
    trimmed.startsWith('data:image/webp;base64,') ||
    trimmed.startsWith('data:image/svg+xml;base64,')
  ) {
    return true;
  }
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function buildDefaultDocumentHeader(profile?: Partial<ChurchProfile>): DocumentHeaderConfig {
  const nameLine = (profile?.name || 'Organização Religiosa').trim().toUpperCase();
  const unitAndLocation = [
    profile?.congregation?.trim(),
    [profile?.municipality?.trim(), profile?.province?.trim()].filter(Boolean).join(', '),
  ]
    .filter(Boolean)
    .join(' · ');

  const addressAndReg = [
    profile?.address?.trim(),
    profile?.taxId?.trim() ? `Registo: ${profile.taxId.trim()}` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  const contactLine = profile?.phone?.trim() ? `Tel: ${profile.phone.trim()}` : '';

  const lines = [
    nameLine,
    unitAndLocation ? `${unitAndLocation} — Angola` : '',
    addressAndReg,
    contactLine,
  ].filter(Boolean);

  return {
    logoUrl: profile?.documentHeader?.logoUrl,
    headerLines: lines.length > 0 ? lines : [nameLine],
    footerNote: profile?.documentHeader?.footerNote ?? '',
    alignment: profile?.documentHeader?.alignment ?? 'center',
  };
}

export function resolveDocumentHeader(profile?: Partial<ChurchProfile>): DocumentHeaderConfig {
  const custom = profile?.documentHeader;
  if (!custom) {
    return buildDefaultDocumentHeader(profile);
  }
  const cleanLines = Array.isArray(custom.headerLines)
    ? custom.headerLines.map((l) => l.trim()).filter(Boolean)
    : [];
  const fallback = buildDefaultDocumentHeader(profile);
  return {
    logoUrl: isSafeImageSrc(custom.logoUrl) ? custom.logoUrl?.trim() : undefined,
    headerLines: cleanLines.length > 0 ? cleanLines : fallback.headerLines,
    footerNote: custom.footerNote?.trim() || '',
    alignment: custom.alignment === 'left' ? 'left' : 'center',
  };
}
