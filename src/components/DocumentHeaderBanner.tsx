import React from 'react';
import { ChurchProfile } from '../types/church';
import { isSafeImageSrc, resolveDocumentHeader } from '../utils/documentHeader';

interface DocumentHeaderBannerProps {
  profile?: Partial<ChurchProfile>;
  documentTitle?: string;
  documentSubtitle?: string;
  rightMeta?: React.ReactNode;
  compact?: boolean;
}

export const DocumentHeaderBanner: React.FC<DocumentHeaderBannerProps> = ({
  profile,
  documentTitle,
  documentSubtitle,
  rightMeta,
  compact = false,
}) => {
  const header = resolveDocumentHeader(profile);
  const hasLogo = isSafeImageSrc(header.logoUrl);
  const isLeft = header.alignment === 'left';

  if (isLeft) {
    return (
      <div className={`border-b border-slate-200 ${compact ? 'pb-4' : 'pb-5'}`}>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4 min-w-0">
            {hasLogo && (
              <img
                src={header.logoUrl}
                alt={`Logomarca de ${profile?.name || 'Organização'}`}
                className={`${
                  compact ? 'h-14 w-14' : 'h-16 w-16 sm:h-20 sm:w-20'
                } shrink-0 rounded-lg object-contain border border-slate-200 bg-white p-1`}
              />
            )}
            <div className="min-w-0 space-y-0.5">
              {header.headerLines.map((line, idx) =>
                idx === 0 ? (
                  <p
                    key={`${idx}-${line}`}
                    className={`font-display font-bold tracking-wide text-slate-900 ${
                      compact ? 'text-sm sm:text-base' : 'text-base sm:text-lg'
                    }`}
                  >
                    {line}
                  </p>
                ) : (
                  <p key={`${idx}-${line}`} className="text-xs text-slate-600 leading-snug">
                    {line}
                  </p>
                )
              )}
            </div>
          </div>

          {rightMeta && <div className="shrink-0 text-left sm:text-right">{rightMeta}</div>}
        </div>

        {(documentTitle || documentSubtitle) && (
          <div className={`${compact ? 'mt-3 pt-3' : 'mt-4 pt-4'} border-t border-slate-100`}>
            {documentTitle && (
              <h2
                className={`font-display font-bold text-slate-900 ${
                  compact ? 'text-base sm:text-lg' : 'text-xl sm:text-2xl'
                }`}
              >
                {documentTitle}
              </h2>
            )}
            {documentSubtitle && (
              <p className="mt-0.5 text-xs font-medium text-slate-500">{documentSubtitle}</p>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={`border-b border-slate-200 text-center ${compact ? 'pb-4' : 'pb-6'}`}>
      {hasLogo && (
        <div className="mb-3 flex justify-center">
          <img
            src={header.logoUrl}
            alt={`Logomarca de ${profile?.name || 'Organização'}`}
            className={`${
              compact ? 'h-14 max-w-[160px]' : 'h-16 sm:h-20 max-w-[220px]'
            } object-contain rounded-lg`}
          />
        </div>
      )}

      <div className="space-y-0.5">
        {header.headerLines.map((line, idx) =>
          idx === 0 ? (
            <p
              key={`${idx}-${line}`}
              className={`font-display font-bold tracking-wider text-slate-900 ${
                compact ? 'text-sm sm:text-base' : 'text-base sm:text-lg'
              }`}
            >
              {line}
            </p>
          ) : (
            <p key={`${idx}-${line}`} className="text-xs text-slate-600 leading-snug">
              {line}
            </p>
          )
        )}
      </div>

      {(documentTitle || documentSubtitle || rightMeta) && (
        <div className={`${compact ? 'mt-3 pt-3' : 'mt-5 pt-4'} border-t border-slate-100`}>
          {documentTitle && (
            <h2
              className={`font-display font-bold text-slate-900 ${
                compact ? 'text-base sm:text-lg' : 'text-xl sm:text-2xl'
              }`}
            >
              {documentTitle}
            </h2>
          )}
          {documentSubtitle && (
            <p className="mt-0.5 text-xs font-medium text-slate-500">{documentSubtitle}</p>
          )}
          {rightMeta && <div className="mt-2">{rightMeta}</div>}
        </div>
      )}
    </div>
  );
};

export const DocumentFooterNote: React.FC<{ profile?: Partial<ChurchProfile> }> = ({ profile }) => {
  const header = resolveDocumentHeader(profile);
  if (!header.footerNote) return null;
  return (
    <p className="mt-4 border-t border-slate-100 pt-3 text-center text-[11px] text-slate-500">
      {header.footerNote}
    </p>
  );
};
