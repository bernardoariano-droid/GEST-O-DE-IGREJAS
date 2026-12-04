import writeXlsxFile from 'write-excel-file/browser';
import type { Sheet, SheetData } from 'write-excel-file/browser';
import { readSheet } from 'read-excel-file/browser';
import {
  BaptismStatus,
  ChurchStoreData,
  Gender,
  MaritalStatus,
  Member,
  MemberStatus,
} from '../types/church';
import { generateId } from './formatters';
import { sanitizeText, validateRequiredText } from './validation';

const MAX_EXCEL_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_IMPORT_ROWS = 2000;

const SAMPLE_MEMBER_NAME = 'Maria João Baptista (Exemplo)';

export interface ParsedMemberRow {
  rowNumber: number;
  member?: Member;
  fullNameRaw: string;
  valid: boolean;
  isSampleRow: boolean;
  isDuplicateName: boolean;
  error?: string;
}

export interface ExcelParseResult {
  rows: ParsedMemberRow[];
  totalRows: number;
  validCount: number;
  errorCount: number;
  fileError?: string;
}

function normalizeHeader(value: unknown): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[*()]/g, ' ')
    .replace(/[/\\_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function normalizeToken(value: unknown): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function toIsoDate(value: unknown): string {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const yyyy = value.getUTCFullYear();
    const mm = String(value.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(value.getUTCDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }
  if (typeof value === 'number' && Number.isFinite(value) && value > 1000 && value < 100000) {
    // Excel serial date epoch (1899-12-30)
    const utcMillis = Math.round((value - 25569) * 86400 * 1000);
    const d = new Date(utcMillis);
    if (!Number.isNaN(d.getTime())) {
      return d.toISOString().slice(0, 10);
    }
  }
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const dmY = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmY) {
    const dd = dmY[1].padStart(2, '0');
    const mm = dmY[2].padStart(2, '0');
    const yyyy = dmY[3];
    return `${yyyy}-${mm}-${dd}`;
  }
  return '';
}

function parseGender(value: unknown): Gender {
  const tok = normalizeToken(value);
  if (tok === 'f' || tok.startsWith('fem')) return 'Feminino';
  return 'Masculino';
}

function parseMaritalStatus(value: unknown): MaritalStatus {
  const tok = normalizeToken(value);
  if (tok.startsWith('casad')) return 'Casado(a)';
  if (tok.startsWith('viuv')) return 'Viúvo(a)';
  if (tok.startsWith('divorc')) return 'Divorciado(a)';
  return 'Solteiro(a)';
}

function parseBaptismStatus(value: unknown, baptismDate: string): BaptismStatus {
  const tok = normalizeToken(value);
  if (tok.includes('nao') || tok.includes('não')) return 'Não Batizado';
  if (tok.includes('prep') || tok.includes('catec')) return 'Em Preparação';
  if (tok.includes('batiz') || tok.includes('baptiz') || tok === 'sim') return 'Batizado';
  if (baptismDate) return 'Batizado';
  return 'Não Batizado';
}

function parseMemberStatus(value: unknown): MemberStatus {
  const tok = normalizeToken(value);
  if (tok.startsWith('afast')) return 'Afastado';
  if (tok.startsWith('transf')) return 'Transferido';
  return 'Ativo';
}

function makeSlug(name: string): string {
  const slug = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'organizacao';
}

export async function downloadMembersExcelTemplate(org: ChurchStoreData): Promise<void> {
  const defaultRole = org.structure.roles[org.structure.roles.length - 1] ?? 'Membro';
  const defaultCategory = org.structure.memberCategories[0] ?? 'Membro Efetivo';
  const defaultCongregation = org.congregations[0]?.name ?? org.profile.congregation ?? 'Sede Principal';
  const today = new Date().toISOString().slice(0, 10);

  const headerStyle = {
    backgroundColor: '#0F2347',
    textColor: '#FFFFFF',
    fontWeight: 'bold' as const,
    align: 'center' as const,
    alignVertical: 'center' as const,
    wrap: true,
  };

  const requiredHeaderStyle = {
    ...headerStyle,
    backgroundColor: '#137A3D',
  };

  const headers = [
    { value: 'Nome Completo *', ...requiredHeaderStyle },
    { value: 'Código / Nº Cartão', ...headerStyle },
    { value: 'Género', ...headerStyle },
    { value: 'Data de Nascimento', ...headerStyle },
    { value: 'Telefone', ...headerStyle },
    { value: 'Província', ...headerStyle },
    { value: 'Município', ...headerStyle },
    { value: 'Bairro / Zona', ...headerStyle },
    { value: 'Estado Civil', ...headerStyle },
    { value: 'Cargo / Função', ...headerStyle },
    { value: 'Categoria de Membro', ...headerStyle },
    { value: 'Unidade / Congregação', ...headerStyle },
    { value: 'Data de Conversão', ...headerStyle },
    { value: 'Situação Batismal', ...headerStyle },
    { value: 'Data de Baptismo', ...headerStyle },
    { value: 'Local do Baptismo', ...headerStyle },
    { value: 'Data de Consagração', ...headerStyle },
    { value: 'Tipo de Cargo da Consagração', ...headerStyle },
    { value: 'Membro Desde', ...headerStyle },
    { value: 'Estado', ...headerStyle },
    { value: 'Observações', ...headerStyle },
  ];

  const sampleRow = [
    { value: SAMPLE_MEMBER_NAME, textColor: '#475569' },
    { value: '', textColor: '#475569' },
    { value: 'Feminino', textColor: '#475569' },
    { value: '1992-05-14', textColor: '#475569' },
    { value: '+244 923 000 000', textColor: '#475569' },
    { value: org.profile.province || 'Luanda', textColor: '#475569' },
    { value: org.profile.municipality || 'Luanda', textColor: '#475569' },
    { value: 'Centro', textColor: '#475569' },
    { value: 'Casado(a)', textColor: '#475569' },
    { value: defaultRole, textColor: '#475569' },
    { value: defaultCategory, textColor: '#475569' },
    { value: defaultCongregation, textColor: '#475569' },
    { value: '2017-03-12', textColor: '#475569' },
    { value: 'Batizado', textColor: '#475569' },
    { value: '2018-08-20', textColor: '#475569' },
    { value: defaultCongregation, textColor: '#475569' },
    { value: '2022-11-06', textColor: '#475569' },
    { value: 'Diaconisa', textColor: '#475569' },
    { value: today, textColor: '#475569' },
    { value: 'Ativo', textColor: '#475569' },
    { value: 'Linha de exemplo — substitua ou adicione novos fiéis abaixo', textColor: '#475569' },
  ];

  const mainSheetData: SheetData = [headers, sampleRow];

  const congregationList = Array.from(
    new Set([org.profile.congregation, ...org.congregations.map((c) => c.name)].filter(Boolean))
  );

  const infoSheetData: SheetData = [
    [
      { value: 'Campo do Modelo', ...headerStyle },
      { value: 'Obrigatoriedade', ...headerStyle },
      { value: 'Valores Aceites / Padrão', ...headerStyle },
    ],
    [
      { value: 'Nome Completo *', fontWeight: 'bold' },
      { value: 'OBRIGATÓRIO', textColor: '#137A3D', fontWeight: 'bold' },
      { value: 'Nome completo do fiel (mínimo 2 caracteres). Único campo obrigatório.' },
    ],
    [
      { value: 'Código / Nº Cartão' },
      { value: 'Opcional' },
      { value: 'Ex: MB-2026-001. Se vazio, é gerado automaticamente.' },
    ],
    [
      { value: 'Género' },
      { value: 'Opcional' },
      { value: 'Masculino | Feminino (padrão: Masculino)' },
    ],
    [
      { value: 'Data de Nascimento' },
      { value: 'Opcional' },
      { value: 'AAAA-MM-DD ou DD/MM/AAAA (ou formato de data do Excel)' },
    ],
    [
      { value: 'Telefone' },
      { value: 'Opcional' },
      { value: 'Ex: +244 923 000 000' },
    ],
    [
      { value: 'Província / Município / Bairro' },
      { value: 'Opcional' },
      { value: `Padrão da organização: ${org.profile.province} / ${org.profile.municipality}` },
    ],
    [
      { value: 'Estado Civil' },
      { value: 'Opcional' },
      { value: 'Solteiro(a) | Casado(a) | Viúvo(a) | Divorciado(a)' },
    ],
    [
      { value: 'Cargo / Função' },
      { value: 'Opcional' },
      { value: `Cargos configurados: ${org.structure.roles.join(', ')}` },
    ],
    [
      { value: 'Categoria de Membro' },
      { value: 'Opcional' },
      { value: `Categorias configuradas: ${org.structure.memberCategories.join(', ')}` },
    ],
    [
      { value: 'Unidade / Congregação' },
      { value: 'Opcional' },
      { value: `Unidades: ${congregationList.join(', ')}` },
    ],
    [
      { value: 'Data de Conversão' },
      { value: 'Opcional' },
      { value: 'AAAA-MM-DD ou DD/MM/AAAA (ou formato de data do Excel). Exibido na Declaração Oficial se preenchido.' },
    ],
    [
      { value: 'Situação Batismal' },
      { value: 'Opcional' },
      { value: 'Batizado | Em Preparação | Não Batizado (padrão: Não Batizado; se indicar Data de Baptismo, assume Batizado)' },
    ],
    [
      { value: 'Data de Baptismo' },
      { value: 'Opcional' },
      { value: 'AAAA-MM-DD ou DD/MM/AAAA (ou formato de data do Excel). Exibido na Declaração Oficial se preenchido.' },
    ],
    [
      { value: 'Local do Baptismo' },
      { value: 'Opcional' },
      { value: 'Congregação ou local onde o fiel foi batizado.' },
    ],
    [
      { value: 'Data de Consagração' },
      { value: 'Opcional' },
      { value: 'AAAA-MM-DD ou DD/MM/AAAA (ou formato de data do Excel). Exibido na Declaração Oficial se preenchido.' },
    ],
    [
      { value: 'Tipo de Cargo da Consagração' },
      { value: 'Opcional' },
      { value: `Ex: Diácono, Diaconisa, Evangelista, Presbítero, Pastor. Cargos da igreja: ${org.structure.roles.join(', ')}` },
    ],
    [
      { value: 'Estado' },
      { value: 'Opcional' },
      { value: 'Ativo | Afastado | Transferido (padrão: Ativo)' },
    ],
  ];

  const sheets: Sheet<Blob | File>[] = [
    {
      sheet: 'Modelo_Fieis',
      stickyRowsCount: 1,
      columns: [
        { width: 32 },
        { width: 18 },
        { width: 14 },
        { width: 18 },
        { width: 18 },
        { width: 16 },
        { width: 20 },
        { width: 20 },
        { width: 16 },
        { width: 20 },
        { width: 22 },
        { width: 26 },
        { width: 18 },
        { width: 20 },
        { width: 18 },
        { width: 22 },
        { width: 20 },
        { width: 28 },
        { width: 16 },
        { width: 14 },
        { width: 36 },
      ],
      data: mainSheetData,
    },
    {
      sheet: 'Instrucoes',
      stickyRowsCount: 1,
      columns: [{ width: 30 }, { width: 18 }, { width: 74 }],
      data: infoSheetData,
    },
  ];

  const filename = `modelo-importacao-fieis-${makeSlug(org.profile.name)}.xlsx`;
  await writeXlsxFile(sheets, {
    fontFamily: 'Calibri',
    fontSize: 11,
  }).toFile(filename);
}

type FieldKey =
  | 'fullName'
  | 'memberCode'
  | 'gender'
  | 'birthDate'
  | 'phone'
  | 'province'
  | 'municipality'
  | 'neighborhood'
  | 'maritalStatus'
  | 'role'
  | 'memberCategory'
  | 'congregationName'
  | 'conversionDate'
  | 'baptismStatus'
  | 'baptismDate'
  | 'baptismPlace'
  | 'consecrationDate'
  | 'consecrationRole'
  | 'memberSince'
  | 'status'
  | 'notes';

function matchHeaderToField(header: string): FieldKey | null {
  if (!header) return null;
  if (header === 'nome' || header.includes('nome completo') || header.includes('nome do fiel')) {
    return 'fullName';
  }
  if (header.includes('codigo') || header.includes('cartao') || header.includes('numero')) {
    return 'memberCode';
  }
  if (header.includes('genero') || header === 'sexo') return 'gender';
  if (header.includes('nascimento')) return 'birthDate';
  if (header.includes('telefone') || header.includes('telemovel') || header.includes('contacto')) {
    return 'phone';
  }
  if (header.includes('provincia')) return 'province';
  if (header.includes('municipio')) return 'municipality';
  if (header.includes('bairro') || header.includes('zona') || header.includes('morada')) {
    return 'neighborhood';
  }
  if (header.includes('estado civil')) return 'maritalStatus';
  if (
    (header.includes('consagrac') || header.includes('consagrad') || header.includes('ordenac')) &&
    (header.includes('cargo') ||
      header.includes('tipo') ||
      header.includes('funcao') ||
      header.includes('ministerio'))
  ) {
    return 'consecrationRole';
  }
  if (header.includes('consagrac') || header.includes('ordenac')) {
    return 'consecrationDate';
  }
  if (header.includes('conversao') || header.includes('convertid')) {
    return 'conversionDate';
  }
  if (header.includes('cargo') || header.includes('funcao')) return 'role';
  if (header.includes('categoria')) return 'memberCategory';
  if (
    header.includes('congregacao') ||
    header.includes('unidade') ||
    header.includes('filial') ||
    header.includes('igreja')
  ) {
    return 'congregationName';
  }
  if (header.includes('situacao batismal') || header.includes('situacao baptis')) {
    return 'baptismStatus';
  }
  if (
    header.includes('data do baptismo') ||
    header.includes('data de baptismo') ||
    header.includes('data do batismo') ||
    header.includes('data de batismo') ||
    header === 'baptismo' ||
    header === 'batismo'
  ) {
    return 'baptismDate';
  }
  if (
    header.includes('local do baptismo') ||
    header.includes('local de baptismo') ||
    header.includes('local do batismo') ||
    header.includes('local de batismo')
  ) {
    return 'baptismPlace';
  }
  if (header.includes('membro desde') || header.includes('data de admissao')) {
    return 'memberSince';
  }
  if (header === 'estado' || header === 'situacao') return 'status';
  if (header.includes('observac') || header.includes('notas')) return 'notes';
  return null;
}

export async function parseMembersExcelFile(
  file: File,
  org: ChurchStoreData
): Promise<ExcelParseResult> {
  if (!file.name.toLowerCase().endsWith('.xlsx')) {
    return {
      rows: [],
      totalRows: 0,
      validCount: 0,
      errorCount: 0,
      fileError: 'Formato inválido. Utilize o ficheiro modelo em Excel (.xlsx) do sistema.',
    };
  }

  if (file.size > MAX_EXCEL_FILE_BYTES) {
    return {
      rows: [],
      totalRows: 0,
      validCount: 0,
      errorCount: 0,
      fileError: 'O ficheiro excede o tamanho máximo permitido de 5 MB.',
    };
  }

  let sheetRows;
  try {
    sheetRows = await readSheet(file, 1);
  } catch {
    return {
      rows: [],
      totalRows: 0,
      validCount: 0,
      errorCount: 0,
      fileError:
        'Não foi possível ler o ficheiro Excel. Certifique-se de que utilizou o modelo .xlsx oficial do sistema.',
    };
  }

  if (!sheetRows || sheetRows.length === 0) {
    return {
      rows: [],
      totalRows: 0,
      validCount: 0,
      errorCount: 0,
      fileError: 'A folha do Excel está vazia.',
    };
  }

  const headerRow = sheetRows[0];
  const columnMap = new Map<number, FieldKey>();
  headerRow.forEach((cell, idx) => {
    const field = matchHeaderToField(normalizeHeader(cell));
    if (field && !Array.from(columnMap.values()).includes(field)) {
      columnMap.set(idx, field);
    }
  });

  if (!Array.from(columnMap.values()).includes('fullName')) {
    return {
      rows: [],
      totalRows: 0,
      validCount: 0,
      errorCount: 0,
      fileError:
        'Coluna obrigatória "Nome Completo" não encontrada no cabeçalho. Descarregue e utilize o modelo oficial do sistema.',
    };
  }

  const existingCodes = new Set(org.members.map((m) => m.memberCode.trim().toUpperCase()));
  const existingNames = new Set(org.members.map((m) => normalizeToken(m.fullName)));
  const year = new Date().getFullYear();
  let nextSeq = org.members.length + 1;

  const generateUniqueCode = (): string => {
    let candidate = '';
    do {
      candidate = `MB-${year}-${String(nextSeq).padStart(3, '0')}`;
      nextSeq += 1;
    } while (existingCodes.has(candidate.toUpperCase()));
    existingCodes.add(candidate.toUpperCase());
    return candidate;
  };

  const defaultRole = org.structure.roles[org.structure.roles.length - 1] ?? 'Membro';
  const defaultCategory = org.structure.memberCategories[0] ?? 'Membro Efetivo';
  const defaultCongregation =
    org.congregations[0]?.name ?? org.profile.congregation ?? 'Sede Principal';
  const today = new Date().toISOString().slice(0, 10);

  const parsedRows: ParsedMemberRow[] = [];
  const dataRows = sheetRows.slice(1, 1 + MAX_IMPORT_ROWS);

  dataRows.forEach((rowCells, idx) => {
    const excelRowNumber = idx + 2;
    const isCompletelyEmpty = rowCells.every(
      (cell) => cell === null || cell === undefined || String(cell).trim() === ''
    );
    if (isCompletelyEmpty) return;

    const rawValues: Partial<Record<FieldKey, unknown>> = {};
    columnMap.forEach((fieldKey, colIdx) => {
      rawValues[fieldKey] = rowCells[colIdx];
    });

    const fullNameRaw = sanitizeText(String(rawValues.fullName ?? ''), 150);
    const nameCheck = validateRequiredText(fullNameRaw, 'Nome Completo', 2, 150);
    const isSampleRow = normalizeToken(fullNameRaw) === normalizeToken(SAMPLE_MEMBER_NAME);

    if (!nameCheck.valid) {
      parsedRows.push({
        rowNumber: excelRowNumber,
        fullNameRaw: fullNameRaw || '(Vazio)',
        valid: false,
        isSampleRow,
        isDuplicateName: false,
        error: nameCheck.error ?? 'O campo Nome Completo é obrigatório.',
      });
      return;
    }

    const providedCode = sanitizeText(String(rawValues.memberCode ?? ''), 40);
    let finalCode = providedCode;
    if (!finalCode || existingCodes.has(finalCode.toUpperCase())) {
      finalCode = generateUniqueCode();
    } else {
      existingCodes.add(finalCode.toUpperCase());
    }

    const conversionDate = toIsoDate(rawValues.conversionDate);
    const baptismDate = toIsoDate(rawValues.baptismDate);
    const baptismStatus = parseBaptismStatus(rawValues.baptismStatus, baptismDate);
    const consecrationDate = toIsoDate(rawValues.consecrationDate);
    const consecrationRole = sanitizeText(String(rawValues.consecrationRole ?? ''), 80);
    const birthDate = toIsoDate(rawValues.birthDate);
    const memberSince = toIsoDate(rawValues.memberSince) || today;

    const roleText = sanitizeText(String(rawValues.role ?? ''), 80);
    const categoryText = sanitizeText(String(rawValues.memberCategory ?? ''), 80);
    const congregationText = sanitizeText(String(rawValues.congregationName ?? ''), 120);

    const isDuplicateName = existingNames.has(normalizeToken(fullNameRaw));
    existingNames.add(normalizeToken(fullNameRaw));

    const member: Member = {
      id: generateId('MEM'),
      memberCode: finalCode,
      fullName: fullNameRaw,
      gender: parseGender(rawValues.gender),
      birthDate,
      phone: sanitizeText(String(rawValues.phone ?? ''), 40),
      province: sanitizeText(String(rawValues.province ?? ''), 80) || org.profile.province || 'Luanda',
      municipality:
        sanitizeText(String(rawValues.municipality ?? ''), 100) ||
        org.profile.municipality ||
        'Luanda',
      neighborhood: sanitizeText(String(rawValues.neighborhood ?? ''), 120),
      maritalStatus: parseMaritalStatus(rawValues.maritalStatus),
      role: roleText || defaultRole,
      memberCategory: categoryText || defaultCategory,
      congregationName: congregationText || defaultCongregation,
      conversionDate: conversionDate || undefined,
      baptismStatus,
      baptismDate: baptismStatus === 'Batizado' && baptismDate ? baptismDate : undefined,
      baptismPlace:
        baptismStatus === 'Batizado'
          ? sanitizeText(String(rawValues.baptismPlace ?? ''), 120) || undefined
          : undefined,
      consecrationDate: consecrationDate || undefined,
      consecrationRole: consecrationRole || undefined,
      memberSince,
      status: parseMemberStatus(rawValues.status),
      notes: sanitizeText(String(rawValues.notes ?? ''), 500) || undefined,
    };

    parsedRows.push({
      rowNumber: excelRowNumber,
      member,
      fullNameRaw,
      valid: true,
      isSampleRow,
      isDuplicateName,
    });
  });

  const validCount = parsedRows.filter((r) => r.valid).length;
  const errorCount = parsedRows.filter((r) => !r.valid).length;

  return {
    rows: parsedRows,
    totalRows: parsedRows.length,
    validCount,
    errorCount,
    fileError:
      parsedRows.length === 0
        ? 'Nenhum registo encontrado abaixo do cabeçalho. Preencha os dados dos fiéis no modelo e tente novamente.'
        : sheetRows.length - 1 > MAX_IMPORT_ROWS
          ? `Limite de ${MAX_IMPORT_ROWS} linhas por importação excedido. Divida o ficheiro em lotes menores.`
          : undefined,
  };
}
