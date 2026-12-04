import { jsPDF } from 'jspdf';
import { ChurchProfile, Member } from '../types/church';
import { formatDateAO } from './formatters';
import { isSafeImageSrc, resolveDocumentHeader } from './documentHeader';

export type BaptismPdfFormat = 'card_a4' | 'certificate_a5';

export interface BaptismPdfOptions {
  format?: BaptismPdfFormat;
  officiantName?: string;
  issueDate?: string;
  notes?: string;
}

interface LoadedLogoAsset {
  dataUrl: string;
  width: number;
  height: number;
}

function pdfSafeText(value: string | undefined | null): string {
  if (!value) return '';
  return value
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u00B7/g, ' · ')
    .replace(/\s+/g, ' ')
    .trim();
}

function sanitizeFileSlug(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

async function loadLogoAsPng(src?: string): Promise<LoadedLogoAsset | null> {
  if (!src || !isSafeImageSrc(src)) return null;

  let resolvedSrc = src;
  let objectUrlToRevoke: string | null = null;

  if (/^https?:\/\//i.test(src)) {
    try {
      const resp = await fetch(src, { mode: 'cors' });
      if (resp.ok) {
        const blob = await resp.blob();
        objectUrlToRevoke = URL.createObjectURL(blob);
        resolvedSrc = objectUrlToRevoke;
      }
    } catch {
      // Fallback to direct Image loading below
    }
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    let settled = false;

    const finish = (result: LoadedLogoAsset | null) => {
      if (settled) return;
      settled = true;
      if (objectUrlToRevoke) {
        URL.revokeObjectURL(objectUrlToRevoke);
      }
      resolve(result);
    };

    const timer = window.setTimeout(() => finish(null), 4000);

    img.onload = () => {
      window.clearTimeout(timer);
      try {
        const naturalW = img.naturalWidth || img.width || 240;
        const naturalH = img.naturalHeight || img.height || 240;
        const maxDim = 480;
        const scale = Math.min(1, maxDim / Math.max(naturalW, naturalH));
        const targetW = Math.max(1, Math.round(naturalW * scale));
        const targetH = Math.max(1, Math.round(naturalH * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          finish(null);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const dataUrl = canvas.toDataURL('image/png');
        finish({ dataUrl, width: targetW, height: targetH });
      } catch {
        finish(null);
      }
    };

    img.onerror = () => {
      window.clearTimeout(timer);
      finish(null);
    };

    img.src = resolvedSrc;
  });
}

function getMemberInitials(fullName: string): string {
  const parts = fullName
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'MB';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function drawCrossEmblem(doc: jsPDF, cx: number, cy: number, size: number) {
  doc.setDrawColor(197, 155, 39);
  doc.setLineWidth(0.5);
  doc.circle(cx, cy, size, 'S');
  doc.setDrawColor(11, 45, 109);
  doc.setLineWidth(0.7);
  doc.line(cx, cy - size * 0.55, cx, cy + size * 0.55);
  doc.line(cx - size * 0.38, cy - size * 0.14, cx + size * 0.38, cy - size * 0.14);
}

function renderCardA4Page(
  doc: jsPDF,
  member: Member,
  profile: ChurchProfile,
  logo: LoadedLogoAsset | null,
  options: BaptismPdfOptions
) {
  const header = resolveDocumentHeader(profile);
  const issueDate = options.issueDate || new Date().toISOString().slice(0, 10);
  const officiant = pdfSafeText(options.officiantName || profile.pastorName || 'Pastor Titular');
  const cardW = 168;
  const cardH = 104;
  const x = (210 - cardW) / 2;
  const frontY = 24;
  const backY = 152;

  // Page header note (subtle)
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text('CARTÃO OFICIAL DE BAPTISMO (FRENTE E VERSO - RECORTÁVEL)', 105, 13, {
    align: 'center',
  });

  // Cut label FRENTE
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text('FRENTE DO CARTÃO', x, frontY - 2.5);

  // =========================================================
  // FRONT CARD
  // =========================================================
  doc.setDrawColor(148, 163, 184);
  doc.setLineDashPattern([2, 1.5], 0);
  doc.setLineWidth(0.25);
  doc.rect(x - 1.5, frontY - 1.5, cardW + 3, cardH + 3);
  doc.setLineDashPattern([], 0);

  // Outer card frame
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(11, 45, 109);
  doc.setLineWidth(0.6);
  doc.roundedRect(x, frontY, cardW, cardH, 2.5, 2.5, 'FD');

  // Top Navy Header Band
  const bandH = 26;
  doc.setFillColor(11, 45, 109);
  doc.roundedRect(x, frontY, cardW, bandH, 2.5, 2.5, 'F');
  doc.rect(x, frontY + bandH - 4, cardW, 4, 'F');

  // Gold accent strip
  doc.setFillColor(197, 155, 39);
  doc.rect(x, frontY + bandH, cardW, 1.1, 'F');

  // Logo inside band
  let headerTextStartX = x + 6;
  let headerMaxW = cardW - 12;
  if (logo) {
    const maxLogoW = 19;
    const maxLogoH = 19;
    const ratio = Math.min(maxLogoW / logo.width, maxLogoH / logo.height);
    const drawW = logo.width * ratio;
    const drawH = logo.height * ratio;
    const logoBoxX = x + 5.5;
    const logoBoxY = frontY + (bandH - 19) / 2;
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(logoBoxX, logoBoxY, 20, 20, 1.5, 1.5, 'F');
    doc.addImage(
      logo.dataUrl,
      'PNG',
      logoBoxX + (20 - drawW) / 2,
      logoBoxY + (20 - drawH) / 2,
      drawW,
      drawH
    );
    headerTextStartX = x + 29;
    headerMaxW = cardW - 35;
  }

  // Header Lines inside navy band
  const visibleHeaderLines = header.headerLines.slice(0, 3);
  const useCenter = header.alignment === 'center' && !logo;
  const textAnchorX = useCenter ? x + cardW / 2 : headerTextStartX;
  const textAlign = useCenter ? 'center' : 'left';

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  const orgLine = pdfSafeText(visibleHeaderLines[0] || profile.name);
  const wrappedOrg = doc.splitTextToSize(orgLine, headerMaxW);
  doc.text(wrappedOrg[0] || orgLine, textAnchorX, frontY + 9.5, { align: textAlign });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(219, 234, 254);
  if (visibleHeaderLines[1]) {
    const l2 = doc.splitTextToSize(pdfSafeText(visibleHeaderLines[1]), headerMaxW);
    doc.text(l2[0] || '', textAnchorX, frontY + 15.2, { align: textAlign });
  }
  if (visibleHeaderLines[2]) {
    const l3 = doc.splitTextToSize(pdfSafeText(visibleHeaderLines[2]), headerMaxW);
    doc.text(l3[0] || '', textAnchorX, frontY + 20.2, { align: textAlign });
  }

  // Title Row on Front Body
  const bodyY = frontY + bandH + 6.5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(11, 45, 109);
  doc.text('CARTÃO DE BAPTISMO NAS ÁGUAS', x + 6, bodyY);

  doc.setFont('courier', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`Nº ${pdfSafeText(member.memberCode)}`, x + cardW - 6, bodyY, { align: 'right' });

  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.line(x + 6, bodyY + 2.5, x + cardW - 6, bodyY + 2.5);

  // Member data grid on Front
  const dataLeftX = x + 6;
  const rightBoxW = 34;
  const colSpanW = cardW - 18 - rightBoxW;
  let curY = bodyY + 8.5;

  const drawField = (
    fx: number,
    fy: number,
    fw: number,
    label: string,
    val: string,
    highlight = false
  ) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(label, fx, fy);

    doc.setFont('helvetica', highlight ? 'bold' : 'normal');
    doc.setFontSize(highlight ? 10.5 : 8.5);
    doc.setTextColor(15, 23, 42);
    const clipped = doc.splitTextToSize(pdfSafeText(val) || '-', fw);
    doc.text(clipped[0] || '-', fx, fy + 4.3);
  };

  drawField(dataLeftX, curY, colSpanW, 'NOME COMPLETO DO(A) BATIZADO(A)', member.fullName, true);
  curY += 12.5;

  const halfW = colSpanW / 2 - 2;
  drawField(
    dataLeftX,
    curY,
    halfW,
    'DATA DO BAPTISMO',
    member.baptismDate ? formatDateAO(member.baptismDate) : 'A registar'
  );
  drawField(
    dataLeftX + halfW + 4,
    curY,
    halfW,
    'SITUAÇÃO BATISMAL',
    member.baptismStatus
  );
  curY += 12.5;

  drawField(
    dataLeftX,
    curY,
    colSpanW,
    'LOCAL DO BAPTISMO',
    member.baptismPlace || profile.congregation || '-'
  );
  curY += 12.5;

  drawField(
    dataLeftX,
    curY,
    halfW,
    'CONGREGAÇÃO / FILIAL',
    member.congregationName || profile.congregation || '-'
  );
  drawField(
    dataLeftX + halfW + 4,
    curY,
    halfW,
    'MEMBRO DESDE',
    member.memberSince ? formatDateAO(member.memberSince) : '-'
  );

  // Right Identity Box on Front
  const idBoxX = x + cardW - 6 - rightBoxW;
  const idBoxY = bodyY + 6.5;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.35);
  doc.roundedRect(idBoxX, idBoxY, rightBoxW, 40, 2, 2, 'FD');

  // Monogram circle
  const centerBoxX = idBoxX + rightBoxW / 2;
  doc.setFillColor(11, 45, 109);
  doc.circle(centerBoxX, idBoxY + 13, 8.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(255, 255, 255);
  doc.text(getMemberInitials(member.fullName), centerBoxX, idBoxY + 14.3, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(11, 45, 109);
  doc.text('REGISTO OFICIAL', centerBoxX, idBoxY + 26.5, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(71, 85, 105);
  const roleLines = doc.splitTextToSize(pdfSafeText(member.role || 'Membro'), rightBoxW - 4);
  doc.text(roleLines[0] || 'Membro', centerBoxX, idBoxY + 31.2, { align: 'center' });
  if (member.birthDate) {
    doc.text(`Nasc: ${formatDateAO(member.birthDate)}`, centerBoxX, idBoxY + 35.8, {
      align: 'center',
    });
  }

  // Front Bottom Footer Strip
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  const locationLine = pdfSafeText(
    [profile.municipality, profile.province].filter(Boolean).join(', ')
  );
  doc.text(locationLine || 'Angola', x + 6, frontY + cardH - 4.2);
  doc.text(
    `Emitido em ${formatDateAO(issueDate)}`,
    x + cardW - 6,
    frontY + cardH - 4.2,
    { align: 'right' }
  );

  // =========================================================
  // CUT GUIDE SEPARATOR
  // =========================================================
  doc.setDrawColor(203, 213, 225);
  doc.setLineDashPattern([3, 2], 0);
  doc.setLineWidth(0.25);
  doc.line(18, 139, 192, 139);
  doc.setLineDashPattern([], 0);

  // Cut label VERSO
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text('VERSO DO CARTÃO', x, backY - 2.5);

  // =========================================================
  // BACK CARD
  // =========================================================
  doc.setDrawColor(148, 163, 184);
  doc.setLineDashPattern([2, 1.5], 0);
  doc.setLineWidth(0.25);
  doc.rect(x - 1.5, backY - 1.5, cardW + 3, cardH + 3);
  doc.setLineDashPattern([], 0);

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(11, 45, 109);
  doc.setLineWidth(0.6);
  doc.roundedRect(x, backY, cardW, cardH, 2.5, 2.5, 'FD');

  // Subtle inner gold border
  doc.setDrawColor(197, 155, 39);
  doc.setLineWidth(0.3);
  doc.roundedRect(x + 2.5, backY + 2.5, cardW - 5, cardH - 5, 1.5, 1.5, 'S');

  // Cross emblem + Back title
  drawCrossEmblem(doc, x + 13, backY + 12.5, 5.5);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(11, 45, 109);
  doc.text('DECLARAÇÃO DE BAPTISMO E COMUNHÃO', x + 22, backY + 11.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(100, 116, 139);
  const churchHeaderSummary = pdfSafeText(header.headerLines.join(' · '));
  const summaryLines = doc.splitTextToSize(churchHeaderSummary, cardW - 28);
  doc.text(summaryLines[0] || '', x + 22, backY + 16);

  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.line(x + 7, backY + 20.5, x + cardW - 7, backY + 20.5);

  // Ecclesial attestation paragraph
  const baptismDateLabel = member.baptismDate ? formatDateAO(member.baptismDate) : 'data registada';
  const baptismPlaceLabel = pdfSafeText(member.baptismPlace || profile.congregation);
  const attestation =
    member.baptismStatus === 'Batizado'
      ? `Certificamos para os devidos fins eclesiásticos que ${pdfSafeText(
          member.fullName
        )}, portador(a) do registo ${pdfSafeText(
          member.memberCode
        )}, confessou publicamente a sua fé em Jesus Cristo e foi batizado(a) por imersão nas águas em nome do Pai, do Filho e do Espírito Santo no dia ${baptismDateLabel}, em ${baptismPlaceLabel}.`
      : `Certificamos que ${pdfSafeText(
          member.fullName
        )} (registo ${pdfSafeText(
          member.memberCode
        )}) encontra-se registado(a) nesta igreja com situação batismal: ${pdfSafeText(
          member.baptismStatus
        )}.`;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.3);
  doc.setTextColor(30, 41, 59);
  const attLines = doc.splitTextToSize(attestation, cardW - 14);
  doc.text(attLines, x + 7, backY + 27);

  // Verse box
  const verseY = backY + 46;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(x + 7, verseY, cardW - 14, 14, 1.5, 1.5, 'FD');
  doc.setFont('times', 'italic');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  const verseText =
    '"Portanto, ide, ensinai todas as nações, batizando-as em nome do Pai, e do Filho, e do Espírito Santo." - Mateus 28:19';
  const verseLines = doc.splitTextToSize(verseText, cardW - 20);
  doc.text(verseLines, x + cardW / 2, verseY + 5.5, { align: 'center' });

  // Optional notes
  if (options.notes?.trim()) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(71, 85, 105);
    const noteLines = doc.splitTextToSize(`Obs.: ${pdfSafeText(options.notes)}`, cardW - 14);
    doc.text(noteLines[0] || '', x + 7, verseY + 19.5);
  }

  // Signatures
  const sigY = backY + cardH - 18.5;
  const sigWidth = 58;
  const leftSigX = x + 12;
  const rightSigX = x + cardW - 12 - sigWidth;

  doc.setDrawColor(100, 116, 139);
  doc.setLineWidth(0.35);
  doc.line(leftSigX, sigY, leftSigX + sigWidth, sigY);
  doc.line(rightSigX, sigY, rightSigX + sigWidth, sigY);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(15, 23, 42);
  doc.text(officiant, leftSigX + sigWidth / 2, sigY + 4, { align: 'center' });
  doc.text('Secretaria da Igreja', rightSigX + sigWidth / 2, sigY + 4, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(100, 116, 139);
  doc.text('Ministro Oficiante / Pastor', leftSigX + sigWidth / 2, sigY + 7.5, { align: 'center' });
  doc.text('Carimbo & Registo', rightSigX + sigWidth / 2, sigY + 7.5, { align: 'center' });

  // Footer note on back
  if (header.footerNote) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    const footLines = doc.splitTextToSize(pdfSafeText(header.footerNote), cardW - 14);
    doc.text(footLines[0] || '', x + cardW / 2, backY + cardH - 4.5, { align: 'center' });
  }
}

function renderCertificateA5Page(
  doc: jsPDF,
  member: Member,
  profile: ChurchProfile,
  logo: LoadedLogoAsset | null,
  options: BaptismPdfOptions
) {
  const header = resolveDocumentHeader(profile);
  const issueDate = options.issueDate || new Date().toISOString().slice(0, 10);
  const officiant = pdfSafeText(options.officiantName || profile.pastorName || 'Pastor Titular');
  const pageW = 210;
  const pageH = 148;

  // Outer & Inner Borders
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, pageW, pageH, 'F');

  doc.setDrawColor(11, 45, 109);
  doc.setLineWidth(1.1);
  doc.rect(7, 7, pageW - 14, pageH - 14);

  doc.setDrawColor(197, 155, 39);
  doc.setLineWidth(0.45);
  doc.rect(9.5, 9.5, pageW - 19, pageH - 19);

  // Header section
  let curY = 16;
  const isLeft = header.alignment === 'left';

  if (logo) {
    const maxW = 20;
    const maxH = 18;
    const ratio = Math.min(maxW / logo.width, maxH / logo.height);
    const drawW = logo.width * ratio;
    const drawH = logo.height * ratio;
    if (isLeft) {
      doc.addImage(logo.dataUrl, 'PNG', 14, curY - 1, drawW, drawH);
    } else {
      doc.addImage(logo.dataUrl, 'PNG', pageW / 2 - drawW / 2, curY - 1, drawW, drawH);
      curY += drawH + 3;
    }
  }

  const textStartX = isLeft && logo ? 38 : isLeft ? 15 : pageW / 2;
  const align = isLeft ? 'left' : 'center';
  const maxHeaderW = isLeft && logo ? pageW - 54 : pageW - 32;

  const lines = header.headerLines.slice(0, 4);
  lines.forEach((line, idx) => {
    doc.setFont('helvetica', idx === 0 ? 'bold' : 'normal');
    doc.setFontSize(idx === 0 ? 11.5 : 8);
    if (idx === 0) {
      doc.setTextColor(11, 45, 109);
    } else {
      doc.setTextColor(71, 85, 105);
    }
    const wrapped = doc.splitTextToSize(pdfSafeText(line), maxHeaderW);
    doc.text(wrapped[0] || '', textStartX, curY + (idx === 0 ? 3.5 : 3), { align });
    curY += idx === 0 ? 5.2 : 4;
  });

  if (isLeft && logo) {
    curY = Math.max(curY, 35);
  }

  // Divider line
  doc.setDrawColor(197, 155, 39);
  doc.setLineWidth(0.4);
  doc.line(15, curY + 2, pageW - 15, curY + 2);
  curY += 9;

  // Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(11, 45, 109);
  doc.text('CARTÃO DE BAPTISMO NAS ÁGUAS', pageW / 2, curY, { align: 'center' });
  curY += 5.5;

  doc.setFont('courier', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(`REGISTO Nº ${pdfSafeText(member.memberCode)}`, pageW / 2, curY, { align: 'center' });
  curY += 7;

  // Attestation
  const baptismDateLabel = member.baptismDate ? formatDateAO(member.baptismDate) : 'data registada';
  const baptismPlaceLabel = pdfSafeText(member.baptismPlace || profile.congregation);
  const bodyCopy =
    member.baptismStatus === 'Batizado'
      ? `Certificamos para os devidos fins eclesiásticos que ${pdfSafeText(
          member.fullName
        )}, portador(a) do Cartão de Membro nº ${pdfSafeText(
          member.memberCode
        )}, congregado(a) em ${pdfSafeText(
          member.congregationName || profile.congregation
        )}, foi batizado(a) por imersão nas águas em nome do Pai, do Filho e do Espírito Santo no dia ${baptismDateLabel}, em ${baptismPlaceLabel}.`
      : `Certificamos que ${pdfSafeText(
          member.fullName
        )} (Cartão nº ${pdfSafeText(
          member.memberCode
        )}) encontra-se registado(a) nesta igreja com situação batismal: ${pdfSafeText(
          member.baptismStatus
        )}.`;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(30, 41, 59);
  const wrappedBody = doc.splitTextToSize(bodyCopy, pageW - 36);
  doc.text(wrappedBody, pageW / 2, curY, { align: 'center' });
  curY += wrappedBody.length * 4.6 + 4;

  // Verse
  doc.setFont('times', 'italic');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(
    '"Portanto, ide, ensinai todas as nações, batizando-as em nome do Pai, e do Filho, e do Espírito Santo." - Mateus 28:19',
    pageW / 2,
    curY,
    { align: 'center' }
  );

  if (options.notes?.trim()) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    const noteLine = doc.splitTextToSize(`Obs.: ${pdfSafeText(options.notes)}`, pageW - 36);
    doc.text(noteLine[0] || '', pageW / 2, curY + 5.5, { align: 'center' });
  }

  // Bottom location + Signatures
  const sigY = pageH - 27;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  const locText = pdfSafeText(
    `${[profile.municipality, profile.province].filter(Boolean).join(', ')}, ${formatDateAO(
      issueDate
    )}`
  );
  doc.text(locText, 16, sigY + 3);

  doc.setDrawColor(100, 116, 139);
  doc.setLineWidth(0.35);
  doc.line(pageW - 128, sigY, pageW - 76, sigY);
  doc.line(pageW - 68, sigY, pageW - 16, sigY);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text(officiant, pageW - 102, sigY + 4.2, { align: 'center' });
  doc.text('Secretaria da Igreja', pageW - 42, sigY + 4.2, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(100, 116, 139);
  doc.text('Ministro Oficiante / Pastor', pageW - 102, sigY + 7.8, { align: 'center' });
  doc.text('Carimbo Oficial', pageW - 42, sigY + 7.8, { align: 'center' });

  if (header.footerNote) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    const footLines = doc.splitTextToSize(pdfSafeText(header.footerNote), pageW - 32);
    doc.text(footLines[0] || '', pageW / 2, pageH - 12.5, { align: 'center' });
  }
}

export async function exportBaptismCardPdf(
  member: Member,
  profile: ChurchProfile,
  options: BaptismPdfOptions = {}
): Promise<void> {
  const format = options.format ?? 'card_a4';
  const header = resolveDocumentHeader(profile);
  const logo = await loadLogoAsPng(header.logoUrl);

  const doc =
    format === 'certificate_a5'
      ? new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a5' })
      : new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  if (format === 'certificate_a5') {
    renderCertificateA5Page(doc, member, profile, logo, options);
  } else {
    renderCardA4Page(doc, member, profile, logo, options);
  }

  const codeSlug = sanitizeFileSlug(member.memberCode || 'membro');
  const nameSlug = sanitizeFileSlug(member.fullName || 'baptismo');
  doc.save(`cartao-baptismo-${codeSlug}-${nameSlug}.pdf`);
}

export async function exportBaptismCardsBatchPdf(
  members: Member[],
  profile: ChurchProfile,
  options: BaptismPdfOptions = {}
): Promise<void> {
  if (members.length === 0) return;

  const format = options.format ?? 'card_a4';
  const header = resolveDocumentHeader(profile);
  const logo = await loadLogoAsPng(header.logoUrl);

  const doc =
    format === 'certificate_a5'
      ? new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a5' })
      : new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  members.forEach((member, idx) => {
    if (idx > 0) {
      doc.addPage(
        format === 'certificate_a5' ? 'a5' : 'a4',
        format === 'certificate_a5' ? 'landscape' : 'portrait'
      );
    }
    if (format === 'certificate_a5') {
      renderCertificateA5Page(doc, member, profile, logo, options);
    } else {
      renderCardA4Page(doc, member, profile, logo, options);
    }
  });

  const dateSlug = new Date().toISOString().slice(0, 10);
  doc.save(`cartoes-baptismo-${dateSlug}.pdf`);
}
