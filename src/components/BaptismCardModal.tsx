import React, { useState } from 'react';
import { FileDown, Printer, X, CheckCircle2, Droplets } from 'lucide-react';
import { ChurchProfile, Member } from '../types/church';
import { formatDateAO } from '../utils/formatters';
import { isSafeImageSrc, resolveDocumentHeader } from '../utils/documentHeader';
import { BaptismPdfFormat, exportBaptismCardPdf } from '../utils/baptismCardPdf';
import { DocumentHeaderBanner, DocumentFooterNote } from './DocumentHeaderBanner';

interface BaptismCardModalProps {
  member: Member;
  profile: ChurchProfile;
  onClose: () => void;
}

export const BaptismCardModal: React.FC<BaptismCardModalProps> = ({
  member,
  profile,
  onClose,
}) => {
  const [format, setFormat] = useState<BaptismPdfFormat>('card_a4');
  const [officiantName, setOfficiantName] = useState(profile.pastorName || '');
  const [issueDate, setIssueDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [exporting, setExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const header = resolveDocumentHeader(profile);
  const hasLogo = isSafeImageSrc(header.logoUrl);

  const initials = member.fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  async function handleExportPdf() {
    setExporting(true);
    setExportError(null);
    setExportMessage(null);
    try {
      await exportBaptismCardPdf(member, profile, {
        format,
        officiantName: officiantName.trim() || profile.pastorName,
        issueDate,
        notes: notes.trim() || undefined,
      });
      setExportMessage('Cartão de baptismo exportado em PDF com sucesso.');
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : 'Não foi possível gerar o PDF do cartão de baptismo.'
      );
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 print:static print:bg-white print:p-0">
      <div className="max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl print:max-h-none print:overflow-visible print:border-0 print:shadow-none">
        {/* Header */}
        <div className="no-print flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="min-w-0">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Cartão de Baptismo — Exportação PDF
            </h2>
            <p className="truncate text-xs text-slate-500">
              {member.fullName} · {member.memberCode} · {member.baptismStatus}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Fechar janela"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 p-6 print:p-2">
          {/* Controls */}
          <div className="no-print grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Formato do PDF
              </label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as BaptismPdfFormat)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-[#1666F5] focus:outline-none"
              >
                <option value="card_a4">Cartão Frente & Verso (A4)</option>
                <option value="certificate_a5">Cartão Oficial (A5 Paisagem)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Ministro Oficiante
              </label>
              <input
                type="text"
                value={officiantName}
                onChange={(e) => setOfficiantName(e.target.value)}
                placeholder="Nome do pastor/ministro"
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-[#1666F5] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Data de Emissão
              </label>
              <input
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-[#1666F5] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Observação (opcional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ex: Livro 03, Folha 42"
                maxLength={120}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-[#1666F5] focus:outline-none"
              />
            </div>
          </div>

          {exportMessage && (
            <div className="no-print flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{exportMessage}</span>
            </div>
          )}

          {exportError && (
            <div className="no-print rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {exportError}
            </div>
          )}

          {/* Preview */}
          {format === 'card_a4' ? (
            <div className="space-y-4">
              {/* FRENTE PREVIEW */}
              <div>
                <p className="no-print mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Pré-visualização — Frente do Cartão
                </p>
                <div className="overflow-hidden rounded-xl border-2 border-[#0B2D6D] bg-white shadow-xs">
                  {/* Top Navy Header */}
                  <div className="border-b-2 border-[#C59B27] bg-[#0B2D6D] px-5 py-3.5 text-white">
                    <div
                      className={`flex items-center gap-3.5 ${
                        header.alignment === 'center' && !hasLogo
                          ? 'justify-center text-center'
                          : 'justify-start text-left'
                      }`}
                    >
                      {hasLogo && (
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-white p-1">
                          <img
                            src={header.logoUrl}
                            alt={`Logomarca de ${profile.name}`}
                            className="h-full w-full object-contain"
                          />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-bold tracking-wide text-white">
                          {header.headerLines[0] || profile.name}
                        </p>
                        {header.headerLines[1] && (
                          <p className="truncate text-[11px] text-blue-100">
                            {header.headerLines[1]}
                          </p>
                        )}
                        {header.headerLines[2] && (
                          <p className="truncate text-[11px] text-blue-200/80">
                            {header.headerLines[2]}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-5">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                      <div className="flex items-center gap-2">
                        <Droplets className="h-4 w-4 text-[#0B2D6D]" />
                        <h3 className="font-display text-sm font-bold tracking-wide text-[#0B2D6D]">
                          CARTÃO DE BAPTISMO NAS ÁGUAS
                        </h3>
                      </div>
                      <span className="font-mono text-xs font-bold text-slate-800 tabular-nums">
                        Nº {member.memberCode}
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-12">
                      <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:col-span-9">
                        <div className="col-span-2">
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                            Nome Completo do(a) Batizado(a)
                          </p>
                          <p className="mt-0.5 text-sm font-bold text-slate-900">
                            {member.fullName}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                            Data do Baptismo
                          </p>
                          <p className="mt-0.5 font-mono text-xs font-medium text-slate-900 tabular-nums">
                            {member.baptismDate ? formatDateAO(member.baptismDate) : 'A registar'}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                            Situação Batismal
                          </p>
                          <p className="mt-0.5 text-xs font-semibold text-emerald-700">
                            {member.baptismStatus}
                          </p>
                        </div>
                        <div className="col-span-2">
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                            Local do Baptismo
                          </p>
                          <p className="mt-0.5 text-xs text-slate-800">
                            {member.baptismPlace || profile.congregation}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                            Congregação / Filial
                          </p>
                          <p className="mt-0.5 text-xs text-slate-800">
                            {member.congregationName || profile.congregation}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                            Membro Desde
                          </p>
                          <p className="mt-0.5 font-mono text-xs text-slate-800 tabular-nums">
                            {member.memberSince ? formatDateAO(member.memberSince) : '—'}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col items-center justify-center rounded-lg border border-slate-200 bg-slate-50 p-3 text-center sm:col-span-3">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#0B2D6D] font-display text-sm font-bold text-white">
                          {initials || 'MB'}
                        </div>
                        <p className="mt-2 text-[10px] font-bold uppercase tracking-wider text-[#0B2D6D]">
                          Registo Oficial
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-600">{member.role}</p>
                        {member.birthDate && (
                          <p className="mt-0.5 font-mono text-[10px] text-slate-500 tabular-nums">
                            Nasc: {formatDateAO(member.birthDate)}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
                      <span>
                        {[profile.municipality, profile.province].filter(Boolean).join(', ')}
                      </span>
                      <span className="font-mono tabular-nums">
                        Emitido em {formatDateAO(issueDate)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* VERSO PREVIEW */}
              <div>
                <p className="no-print mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Pré-visualização — Verso do Cartão
                </p>
                <div className="rounded-xl border-2 border-[#0B2D6D] bg-white p-1.5 shadow-xs">
                  <div className="rounded-lg border border-[#C59B27] p-5">
                    <div className="border-b border-slate-200 pb-2.5">
                      <p className="font-display text-xs font-bold tracking-wider text-[#0B2D6D]">
                        DECLARAÇÃO DE BAPTISMO E COMUNHÃO
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-slate-500">
                        {header.headerLines.join(' · ')}
                      </p>
                    </div>

                    <p className="mt-3 text-xs leading-relaxed text-slate-700">
                      {member.baptismStatus === 'Batizado'
                        ? `Certificamos para os devidos fins eclesiásticos que ${member.fullName}, portador(a) do registo ${member.memberCode}, confessou publicamente a sua fé em Jesus Cristo e foi batizado(a) por imersão nas águas em nome do Pai, do Filho e do Espírito Santo no dia ${
                            member.baptismDate ? formatDateAO(member.baptismDate) : 'data registada'
                          }, em ${member.baptismPlace || profile.congregation}.`
                        : `Certificamos que ${member.fullName} (registo ${member.memberCode}) encontra-se registado(a) nesta igreja com situação batismal: ${member.baptismStatus}.`}
                    </p>

                    <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-center text-xs italic text-slate-600">
                      “Portanto, ide, ensinai todas as nações, batizando-as em nome do Pai, e do
                      Filho, e do Espírito Santo.” — Mateus 28:19
                    </div>

                    {notes.trim() && (
                      <p className="mt-2.5 text-[11px] text-slate-600">
                        <strong>Obs.:</strong> {notes.trim()}
                      </p>
                    )}

                    <div className="mt-6 grid grid-cols-2 gap-8 pt-2 text-center text-xs">
                      <div>
                        <div className="border-t border-slate-400 pt-1.5">
                          <p className="font-semibold text-slate-900">
                            {officiantName.trim() || profile.pastorName || 'Pastor Titular'}
                          </p>
                          <p className="text-[10px] text-slate-500">Ministro Oficiante / Pastor</p>
                        </div>
                      </div>
                      <div>
                        <div className="border-t border-slate-400 pt-1.5">
                          <p className="font-semibold text-slate-900">Secretaria da Igreja</p>
                          <p className="text-[10px] text-slate-500">Carimbo & Registo</p>
                        </div>
                      </div>
                    </div>

                    <DocumentFooterNote profile={profile} />
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border-2 border-[#0B2D6D] bg-white p-1.5">
              <div className="rounded-lg border border-[#C59B27] p-6">
                <DocumentHeaderBanner
                  profile={profile}
                  documentTitle="Cartão de Baptismo nas Águas"
                  documentSubtitle={`Registo nº ${member.memberCode}`}
                />

                <div className="my-6 space-y-3 text-center text-sm leading-relaxed text-slate-700">
                  <p>
                    Certificamos para os devidos fins eclesiásticos que{' '}
                    <strong className="text-slate-900">{member.fullName}</strong>, portador(a) do
                    Cartão de Membro nº{' '}
                    <span className="font-mono font-semibold">{member.memberCode}</span>, congregado(a)
                    em <strong>{member.congregationName || profile.congregation}</strong>,
                    {member.baptismStatus === 'Batizado'
                      ? ` foi batizado(a) por imersão nas águas em nome do Pai, do Filho e do Espírito Santo no dia ${
                          member.baptismDate ? formatDateAO(member.baptismDate) : '—'
                        }, em ${member.baptismPlace || profile.congregation}.`
                      : ` encontra-se registado(a) com situação batismal: ${member.baptismStatus}.`}
                  </p>
                  <p className="italic text-slate-600">
                    “Portanto, ide, ensinai todas as nações, batizando-as em nome do Pai, e do
                    Filho, e do Espírito Santo.” — Mateus 28:19
                  </p>
                  {notes.trim() && (
                    <p className="text-xs text-slate-500">Obs.: {notes.trim()}</p>
                  )}
                </div>

                <div className="mt-8 flex flex-col justify-between gap-6 pt-4 text-xs text-slate-600 sm:flex-row sm:items-end">
                  <p>
                    {[profile.municipality, profile.province].filter(Boolean).join(', ')},{' '}
                    {formatDateAO(issueDate)}
                  </p>
                  <div className="grid grid-cols-2 gap-6 text-center">
                    <div className="border-t border-slate-400 pt-1.5">
                      <p className="font-semibold text-slate-900">
                        {officiantName.trim() || profile.pastorName || 'Pastor Titular'}
                      </p>
                      <p className="text-[10px] text-slate-500">Ministro Oficiante</p>
                    </div>
                    <div className="border-t border-slate-400 pt-1.5">
                      <p className="font-semibold text-slate-900">Secretaria da Igreja</p>
                      <p className="text-[10px] text-slate-500">Carimbo Oficial</p>
                    </div>
                  </div>
                </div>

                <DocumentFooterNote profile={profile} />
              </div>
            </div>
          )}

          {/* Footer Actions */}
          <div className="no-print flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              Fechar
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Printer className="h-3.5 w-3.5" />
              Imprimir
            </button>
            <button
              type="button"
              disabled={exporting}
              onClick={handleExportPdf}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1666F5] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F54D6] disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <FileDown className="h-3.5 w-3.5" />
              {exporting ? 'A gerar PDF...' : 'Exportar PDF'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
