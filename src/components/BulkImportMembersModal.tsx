import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  Upload,
  X,
} from 'lucide-react';
import { ChurchStoreData, Member } from '../types/church';
import {
  ExcelParseResult,
  downloadMembersExcelTemplate,
  parseMembersExcelFile,
} from '../utils/memberExcel';

interface BulkImportMembersModalProps {
  organization: ChurchStoreData;
  onClose: () => void;
  onImport: (members: Member[]) => Promise<{ ok: boolean; count: number; error?: string }>;
  onSuccess: (importedCount: number) => void;
}

export const BulkImportMembersModal: React.FC<BulkImportMembersModalProps> = ({
  organization,
  onClose,
  onImport,
  onSuccess,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [downloadingTemplate, setDownloadingTemplate] = useState(false);
  const [parsingFile, setParsingFile] = useState(false);
  const [importing, setImporting] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [parseResult, setParseResult] = useState<ExcelParseResult | null>(null);
  const [selectedRows, setSelectedRows] = useState<Set<number>>(new Set());
  const [submitError, setSubmitError] = useState<string | null>(null);

  const validRows = useMemo(
    () => (parseResult?.rows ?? []).filter((r) => r.valid && r.member),
    [parseResult]
  );

  const selectedValidMembers = useMemo(
    () =>
      validRows
        .filter((r) => selectedRows.has(r.rowNumber) && r.member)
        .map((r) => r.member as Member),
    [validRows, selectedRows]
  );

  const allValidSelected =
    validRows.length > 0 && validRows.every((r) => selectedRows.has(r.rowNumber));

  async function handleDownloadTemplate() {
    setDownloadingTemplate(true);
    setSubmitError(null);
    try {
      await downloadMembersExcelTemplate(organization);
    } catch {
      setSubmitError('Não foi possível gerar o modelo Excel. Tente novamente.');
    } finally {
      setDownloadingTemplate(false);
    }
  }

  async function processFile(file: File) {
    setParsingFile(true);
    setSubmitError(null);
    setFileName(file.name);
    const result = await parseMembersExcelFile(file, organization);
    setParseResult(result);

    const initialSelected = new Set<number>();
    for (const row of result.rows) {
      if (row.valid && !row.isSampleRow) {
        initialSelected.add(row.rowNumber);
      }
    }
    setSelectedRows(initialSelected);
    setParsingFile(false);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      void processFile(file);
    }
    e.target.value = '';
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processFile(file);
    }
  }

  function toggleRow(rowNumber: number) {
    setSelectedRows((prev) => {
      const next = new Set(prev);
      if (next.has(rowNumber)) {
        next.delete(rowNumber);
      } else {
        next.add(rowNumber);
      }
      return next;
    });
  }

  function toggleAllValid() {
    if (allValidSelected) {
      setSelectedRows(new Set());
    } else {
      setSelectedRows(new Set(validRows.map((r) => r.rowNumber)));
    }
  }

  async function handleConfirmImport() {
    if (selectedValidMembers.length === 0) return;
    setImporting(true);
    setSubmitError(null);
    const res = await onImport(selectedValidMembers);
    setImporting(false);
    if (!res.ok) {
      setSubmitError(res.error ?? 'Erro ao importar fiéis.');
      return;
    }
    onSuccess(res.count);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-[#137A3D]">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Cadastro de Fiéis em Massa (Excel)
              </h2>
              <p className="text-xs text-slate-500">
                Importação estruturada através do modelo oficial .xlsx — único campo obrigatório:{' '}
                <strong className="text-slate-700">Nome Completo</strong>.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Fechar janela de importação"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {/* Step 1: Download official Excel template */}
          <div className="flex flex-col justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#137A3D]">
                Passo 1 · Modelo Oficial do Sistema
              </p>
              <p className="text-sm font-medium text-slate-900">
                Descarregue a folha Excel modelo já preparada para {organization.profile.name}
              </p>
              <p className="text-xs text-slate-600">
                Preencha pelo menos a coluna <strong>Nome Completo *</strong>. Os demais campos
                (telefone, género, cargo, congregação, data de conversão, baptismo, data e cargo de
                consagração) são todos opcionais.
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadTemplate}
              disabled={downloadingTemplate}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#137A3D] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#0F6331] disabled:opacity-60"
            >
              {downloadingTemplate ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              Descarregar Modelo Excel (.xlsx)
            </button>
          </div>

          {/* Step 2: Upload filled Excel file */}
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Passo 2 · Carregar Ficheiro Preenchido
            </p>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-7 text-center transition-colors ${
                dragActive
                  ? 'border-[#1666F5] bg-blue-50/70'
                  : 'border-slate-300 bg-slate-50/60 hover:border-[#1666F5] hover:bg-blue-50/30'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx"
                onChange={handleFileChange}
                className="hidden"
              />
              {parsingFile ? (
                <>
                  <Loader2 className="h-8 w-8 animate-spin text-[#1666F5]" />
                  <p className="mt-2 text-sm font-medium text-slate-700">
                    A validar registos do ficheiro Excel...
                  </p>
                </>
              ) : (
                <>
                  <Upload className="h-8 w-8 text-slate-400" />
                  <p className="mt-2 text-sm font-medium text-slate-800">
                    {fileName
                      ? `Ficheiro selecionado: ${fileName}`
                      : 'Clique aqui ou arraste o ficheiro .xlsx preenchido'}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Formato aceite: Excel (.xlsx) até 5 MB · Máximo 2.000 fiéis por lote
                  </p>
                </>
              )}
            </div>
          </div>

          {submitError && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          {parseResult?.fileError && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{parseResult.fileError}</span>
            </div>
          )}

          {/* Step 3: Preview parsed records */}
          {parseResult && parseResult.rows.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <span className="font-semibold text-slate-800">
                    Passo 3 · Pré-visualização ({parseResult.totalRows} linha(s))
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {parseResult.validCount} válido(s)
                  </span>
                  {parseResult.errorCount > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-red-50 px-2 py-0.5 font-medium text-red-700">
                      <AlertCircle className="h-3.5 w-3.5" />
                      {parseResult.errorCount} com erro
                    </span>
                  )}
                </div>

                {validRows.length > 0 && (
                  <button
                    type="button"
                    onClick={toggleAllValid}
                    className="text-xs font-semibold text-[#1666F5] hover:underline"
                  >
                    {allValidSelected ? 'Desmarcar todos' : 'Selecionar todos os válidos'}
                  </button>
                )}
              </div>

              <div className="max-h-72 overflow-auto rounded-xl border border-slate-200">
                <table className="w-full border-collapse text-left text-xs">
                  <thead className="sticky top-0 z-10 bg-slate-50 text-slate-600 shadow-2xs">
                    <tr className="border-b border-slate-200">
                      <th className="w-10 px-3 py-2.5 text-center">
                        <input
                          type="checkbox"
                          checked={allValidSelected}
                          onChange={toggleAllValid}
                          disabled={validRows.length === 0}
                          aria-label="Selecionar todos os registos válidos"
                        />
                      </th>
                      <th className="px-3 py-2.5">Linha</th>
                      <th className="px-3 py-2.5">Código</th>
                      <th className="px-3 py-2.5">Nome Completo *</th>
                      <th className="px-3 py-2.5">Telefone</th>
                      <th className="px-3 py-2.5">Cargo / Unidade</th>
                      <th className="px-3 py-2.5">Validação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {parseResult.rows.map((row) => {
                      const isChecked = selectedRows.has(row.rowNumber);
                      return (
                        <tr
                          key={row.rowNumber}
                          className={
                            !row.valid
                              ? 'bg-red-50/50 text-red-900'
                              : row.isSampleRow
                                ? 'bg-slate-50/70 text-slate-500'
                                : 'hover:bg-slate-50'
                          }
                        >
                          <td className="px-3 py-2 text-center">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              disabled={!row.valid}
                              onChange={() => toggleRow(row.rowNumber)}
                              aria-label={`Selecionar linha ${row.rowNumber}`}
                            />
                          </td>
                          <td className="px-3 py-2 font-mono text-slate-500 tabular-nums">
                            {row.rowNumber}
                          </td>
                          <td className="px-3 py-2 font-mono text-slate-600 whitespace-nowrap">
                            {row.member?.memberCode ?? '—'}
                          </td>
                          <td className="px-3 py-2 font-medium text-slate-900">
                            {row.fullNameRaw}
                            {row.isSampleRow && (
                              <span className="ml-2 rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                                Exemplo
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2 font-mono text-slate-600 whitespace-nowrap">
                            {row.member?.phone || '—'}
                          </td>
                          <td className="px-3 py-2 text-slate-600">
                            {row.member
                              ? `${row.member.role} · ${row.member.congregationName ?? 'Sede'}`
                              : '—'}
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap">
                            {!row.valid ? (
                              <span className="font-medium text-red-700">{row.error}</span>
                            ) : row.isDuplicateName ? (
                              <span className="font-medium text-amber-700">
                                Válido (nome já existente)
                              </span>
                            ) : (
                              <span className="font-medium text-emerald-700">Pronto a importar</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
          <p className="text-xs text-slate-500">
            Os fiéis importados são registados sem conta automática de acesso ao sistema.
          </p>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={importing}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleConfirmImport}
              disabled={importing || selectedValidMembers.length === 0}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1666F5] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0F54D6] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {importing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  A importar...
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4" />
                  Importar {selectedValidMembers.length} Fiel(éis)
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
