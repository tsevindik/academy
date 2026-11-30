/**
 * AkademiK İK — Candidate Pool Summary Report PDF Generator (%PDF-1.4)
 * Generates and downloads an official A4 PDF report containing current Candidate Pool
 * metrics: average match scores, distribution of academic titles, active recruitment
 * pipeline counts (Pending KVKK, Approved, Contracted, Initial), Active/Inactive pool
 * counts, Urgent flagged candidates, and the top ranked candidate roster.
 */

import {
  ACADEMIC_TITLES,
  AcademicProfileRecord,
  EightCriteriaMatchResult,
  JobPostingRecord,
} from './matchingEngine';

export interface CandidatePoolReportItem {
  profile: AcademicProfileRecord;
  evaluation: EightCriteriaMatchResult;
  pipelineStatus: 'pending_kvkk' | 'approved' | 'contracted' | 'initial';
  poolStatus: 'Active' | 'Inactive';
  isUrgent: boolean;
  isFavorite: boolean;
}

export interface CandidatePoolReportPdfPayload {
  reportNo: string;
  generatedAt: string;
  universityName: string;
  departmentName: string;
  activeFilterSummary: string;
  totalPoolCount: number;
  filteredPoolCount: number;
  activePoolCount: number;
  inactivePoolCount: number;
  urgentCount: number;
  favoriteCount: number;
  avgMatchScore: number;
  avgHIndex: number;
  avgSciPublications: number;
  avgLanguageScore: number;
  titleDistribution: {
    title: string;
    count: number;
    percentage: number;
  }[];
  pipelineCounts: {
    key: 'pending_kvkk' | 'approved' | 'contracted' | 'initial';
    label: string;
    count: number;
    percentage: number;
    color: string;
  }[];
  topCandidates: CandidatePoolReportItem[];
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] || '';
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function buildPdf14FromJpeg(
  jpegBytes: Uint8Array,
  imgWidth: number,
  imgHeight: number,
  title: string
): Uint8Array {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let currentOffset = 0;

  const pushStr = (str: string) => {
    const bytes = encoder.encode(str);
    chunks.push(bytes);
    currentOffset += bytes.length;
  };

  const pushBytes = (bytes: Uint8Array) => {
    chunks.push(bytes);
    currentOffset += bytes.length;
  };

  const markObj = (objNum: number) => {
    offsets[objNum] = currentOffset;
  };

  pushStr('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

  markObj(1);
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  markObj(2);
  pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  markObj(3);
  pushStr(
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n'
  );

  markObj(4);
  pushStr(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgWidth} /Height ${imgHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  );
  pushBytes(jpegBytes);
  pushStr('\nendstream\nendobj\n');

  const contentStream = 'q\n595.28 0 0 841.89 0 0 cm\n/Im0 Do\nQ\n';
  markObj(5);
  pushStr(
    `5 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`
  );

  const safeTitle = title.replace(/[()\\]/g, '');
  markObj(6);
  pushStr(
    `6 0 obj\n<< /Title (${safeTitle}) /Producer (AkademiK IK Candidate Pool Report Engine) /Creator (AkademiK IK Platformu) >>\nendobj\n`
  );

  const xrefOffset = currentOffset;
  pushStr('xref\n0 7\n');
  pushStr('0000000000 65535 f \n');
  for (let i = 1; i <= 6; i++) {
    const padded = String(offsets[i] || 0).padStart(10, '0');
    pushStr(`${padded} 00000 n \n`);
  }

  pushStr(
    `trailer\n<< /Size 7 /Root 1 0 R /Info 6 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  );

  const totalBytes = new Uint8Array(currentOffset);
  let pos = 0;
  for (const chunk of chunks) {
    totalBytes.set(chunk, pos);
    pos += chunk.length;
  }
  return totalBytes;
}

export function buildCandidatePoolReportPayload(params: {
  items: CandidatePoolReportItem[];
  totalPoolCount: number;
  posting?: JobPostingRecord;
  activeFilterSummary?: string;
}): CandidatePoolReportPdfPayload {
  const { items, totalPoolCount, posting, activeFilterSummary } = params;
  const count = items.length;
  const safeDiv = Math.max(1, count);

  const avgMatchScore =
    count > 0
      ? Math.round(
          items.reduce((sum, item) => sum + item.evaluation.totalScore, 0) /
            safeDiv
        )
      : 0;

  const avgHIndex =
    count > 0
      ? Number(
          (
            items.reduce((sum, item) => sum + item.profile.hIndex, 0) / safeDiv
          ).toFixed(1)
        )
      : 0;

  const avgSciPublications =
    count > 0
      ? Number(
          (
            items.reduce(
              (sum, item) => sum + item.profile.sciPublications,
              0
            ) / safeDiv
          ).toFixed(1)
        )
      : 0;

  const avgLanguageScore =
    count > 0
      ? Math.round(
          items.reduce((sum, item) => sum + item.profile.languageScore, 0) /
            safeDiv
        )
      : 0;

  const activePoolCount = items.filter((i) => i.poolStatus === 'Active').length;
  const inactivePoolCount = items.filter(
    (i) => i.poolStatus === 'Inactive'
  ).length;
  const urgentCount = items.filter((i) => i.isUrgent).length;
  const favoriteCount = items.filter((i) => i.isFavorite).length;

  const titleDistribution = ACADEMIC_TITLES.map((title) => {
    const titleCount = items.filter((i) => i.profile.title === title).length;
    return {
      title,
      count: titleCount,
      percentage: count > 0 ? Math.round((titleCount / count) * 100) : 0,
    };
  });

  const pipelineDefs: {
    key: 'pending_kvkk' | 'approved' | 'contracted' | 'initial';
    label: string;
    color: string;
  }[] = [
    { key: 'pending_kvkk', label: 'Pending KVKK (Açık Rıza Bekleyen)', color: '#D68910' },
    { key: 'approved', label: 'Approved (KVKK Onaylı & Mülakata Hazır)', color: '#15803D' },
    { key: 'contracted', label: 'Contracted (Sözleşmesi İmzalanan)', color: '#0d47a1' },
    { key: 'initial', label: 'Initial (Yeni Havuz Eşleşmesi)', color: '#64748B' },
  ];

  const pipelineCounts = pipelineDefs.map((def) => {
    const c = items.filter((i) => i.pipelineStatus === def.key).length;
    return {
      ...def,
      count: c,
      percentage: count > 0 ? Math.round((c / count) * 100) : 0,
    };
  });

  const stamp = String(Date.now()).slice(-4);
  return {
    reportNo: `POOL-2026-${stamp}`,
    generatedAt: new Date().toLocaleString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }),
    universityName:
      posting?.universityName || 'Yükseköğretim Kurumu İK Direktörlüğü',
    departmentName:
      posting?.department || 'Akademik Kadro & Aday Havuzu Değerlendirme Birimi',
    activeFilterSummary: activeFilterSummary || 'Tüm Aday Havuzu (Filtresiz)',
    totalPoolCount,
    filteredPoolCount: count,
    activePoolCount,
    inactivePoolCount,
    urgentCount,
    favoriteCount,
    avgMatchScore,
    avgHIndex,
    avgSciPublications,
    avgLanguageScore,
    titleDistribution,
    pipelineCounts,
    topCandidates: items.slice(0, 8),
  };
}

export function renderCandidatePoolReportCanvas(
  payload: CandidatePoolReportPdfPayload
): HTMLCanvasElement {
  const width = 1240;
  const height = 1754; // Standard A4 @ 150 DPI
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  // White A4 background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  // Double institutional border
  ctx.strokeStyle = '#1a2b4a';
  ctx.lineWidth = 3.5;
  ctx.strokeRect(28, 28, width - 56, height - 56);

  ctx.strokeStyle = '#00acc1';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(36, 36, width - 72, height - 72);

  // Header Banner (#1a2b4a)
  ctx.fillStyle = '#1a2b4a';
  ctx.fillRect(36, 36, width - 72, 150);

  ctx.fillStyle = '#00acc1';
  ctx.fillRect(36, 186, width - 72, 6);

  ctx.fillStyle = '#E0F2FE';
  ctx.font = 'bold 14px "JetBrains Mono", monospace';
  ctx.fillText(
    'AKADEMİK İK · ADAY HAVUZU ÖZET METRİK, UNVAN DAĞILIMI VE PIPELINE RAPORU',
    64,
    74
  );

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 27px "Playfair Display", Georgia, serif';
  ctx.fillText(
    'Candidate Pool Executive Summary & Pipeline Health Report',
    64,
    114
  );

  ctx.fillStyle = '#BAE6FD';
  ctx.font = '14px "DM Sans", sans-serif';
  ctx.fillText(
    `${payload.universityName} · ${payload.departmentName} | Filtre: ${payload.activeFilterSummary}`,
    64,
    150
  );

  // Header Right Badges
  ctx.textAlign = 'right';
  ctx.fillStyle = '#E0F2FE';
  ctx.font = 'bold 14px "JetBrains Mono", monospace';
  ctx.fillText(`RAPOR NO: ${payload.reportNo}`, width - 64, 74);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '13px "JetBrains Mono", monospace';
  ctx.fillText(`TARİH: ${payload.generatedAt}`, width - 64, 98);

  ctx.fillStyle = '#15803D';
  ctx.font = 'bold 26px "JetBrains Mono", monospace';
  ctx.fillText(`ORT. UYUM: %${payload.avgMatchScore}`, width - 64, 136);

  ctx.fillStyle = '#E0F2FE';
  ctx.font = 'bold 13px "JetBrains Mono", monospace';
  ctx.fillText(
    `AKTİF HAVUZ: ${payload.activePoolCount}/${payload.filteredPoolCount} ADAY · URGENT: ${payload.urgentCount}`,
    width - 64,
    162
  );
  ctx.textAlign = 'left';

  let y = 224;
  const contentW = width - 128;

  // SECTION 1: KEY POOL KPI SUMMARY CARDS (Average Match Score, Active Pool, Urgent, Academic Averages)
  ctx.fillStyle = '#1a2b4a';
  ctx.font = 'bold 18px "Playfair Display", Georgia, serif';
  ctx.fillText(
    '1. ADAY HAVUZU TEMEL KPI GÖSTERGELERİ VE ORTALAMA UYUM SKORLARI',
    64,
    y
  );
  ctx.fillStyle = '#00acc1';
  ctx.fillRect(64, y + 8, contentW, 2);
  y += 24;

  const kpiCards = [
    {
      label: 'ORTALAMA UYUM SKORU',
      value: `%${payload.avgMatchScore}`,
      sub: `${payload.filteredPoolCount} Adayın 8 Kriter Ortalaması`,
      accent: '#15803D',
    },
    {
      label: 'AKTİF HAVUZ DURUMU',
      value: `${payload.activePoolCount} Active`,
      sub: `Inactive: ${payload.inactivePoolCount} · Toplam: ${payload.totalPoolCount}`,
      accent: '#1a2b4a',
    },
    {
      label: 'URGENT & FAVORİ ADAYLAR',
      value: `${payload.urgentCount} Urgent`,
      sub: `Favori Kısa Liste: ${payload.favoriteCount} Aday`,
      accent: '#C0392B',
    },
    {
      label: 'AKADEMİK METRİK ORT.',
      value: `H:${payload.avgHIndex} · SCI:${payload.avgSciPublications}`,
      sub: `Ortalama Yabancı Dil (YDS): ${payload.avgLanguageScore}`,
      accent: '#00acc1',
    },
  ];

  const cardGap = 16;
  const cardW = (contentW - cardGap * 3) / 4;
  kpiCards.forEach((card, idx) => {
    const cx = 64 + idx * (cardW + cardGap);
    ctx.fillStyle = '#f5f7fa';
    ctx.fillRect(cx, y, cardW, 108);
    ctx.strokeStyle = '#BAE6FD';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx, y, cardW, 108);

    ctx.fillStyle = card.accent;
    ctx.fillRect(cx, y, cardW, 5);

    ctx.fillStyle = '#475569';
    ctx.font = 'bold 11.5px "JetBrains Mono", monospace';
    ctx.fillText(card.label, cx + 16, y + 28);

    ctx.fillStyle = '#1a2b4a';
    ctx.font = 'bold 24px "JetBrains Mono", monospace';
    ctx.fillText(card.value, cx + 16, y + 64);

    ctx.fillStyle = '#5A5248';
    ctx.font = '12px "DM Sans", sans-serif';
    ctx.fillText(card.sub, cx + 16, y + 90);
  });

  y += 142;

  // SECTION 2 (LEFT): DISTRIBUTION OF ACADEMIC TITLES & SECTION 3 (RIGHT): ACTIVE RECRUITMENT PIPELINE COUNTS
  const colW = (contentW - 24) / 2;
  const leftX = 64;
  const rightX = 64 + colW + 24;

  ctx.fillStyle = '#1a2b4a';
  ctx.font = 'bold 18px "Playfair Display", Georgia, serif';
  ctx.fillText('2. AKADEMİK UNVAN DAĞILIMI (TITLE DISTRIBUTION)', leftX, y);
  ctx.fillText(
    '3. İŞE ALIM SÜREÇ DURUMU (ACTIVE PIPELINE COUNTS)',
    rightX,
    y
  );

  ctx.fillStyle = '#00acc1';
  ctx.fillRect(leftX, y + 8, colW, 2);
  ctx.fillRect(rightX, y + 8, colW, 2);
  y += 24;

  // Left Panel: Distribution of Titles
  ctx.fillStyle = '#f5f7fa';
  ctx.fillRect(leftX, y, colW, 310);
  ctx.strokeStyle = '#BAE6FD';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(leftX, y, colW, 310);

  payload.titleDistribution.forEach((td, idx) => {
    const rowY = y + 22 + idx * 47;
    ctx.fillStyle = '#1a2b4a';
    ctx.font = 'bold 13.5px "DM Sans", sans-serif';
    ctx.fillText(td.title, leftX + 20, rowY + 14);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#1a2b4a';
    ctx.font = 'bold 13px "JetBrains Mono", monospace';
    ctx.fillText(
      `${td.count} Aday (%${td.percentage})`,
      leftX + colW - 20,
      rowY + 14
    );
    ctx.textAlign = 'left';

    // Bar background
    const barW = colW - 40;
    ctx.fillStyle = '#BAE6FD';
    ctx.fillRect(leftX + 20, rowY + 22, barW, 10);

    // Bar fill
    ctx.fillStyle = td.count > 0 ? '#1a2b4a' : '#BAE6FD';
    ctx.fillRect(
      leftX + 20,
      rowY + 22,
      Math.max(td.count > 0 ? 10 : 0, Math.round((barW * td.percentage) / 100)),
      10
    );
  });

  // Right Panel: Active Recruitment Pipeline Counts
  ctx.fillStyle = '#f5f7fa';
  ctx.fillRect(rightX, y, colW, 310);
  ctx.strokeStyle = '#BAE6FD';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(rightX, y, colW, 310);

  payload.pipelineCounts.forEach((pc, idx) => {
    const cardY = y + 18 + idx * 70;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(rightX + 16, cardY, colW - 32, 56);
    ctx.strokeStyle = '#BAE6FD';
    ctx.lineWidth = 1;
    ctx.strokeRect(rightX + 16, cardY, colW - 32, 56);

    // Left status color bar
    ctx.fillStyle = pc.color;
    ctx.fillRect(rightX + 16, cardY, 7, 56);

    // Colored status dot
    ctx.beginPath();
    ctx.arc(rightX + 36, cardY + 20, 5, 0, Math.PI * 2);
    ctx.fillStyle = pc.color;
    ctx.fill();

    ctx.fillStyle = '#1a2b4a';
    ctx.font = 'bold 13.5px "DM Sans", sans-serif';
    ctx.fillText(pc.label, rightX + 48, cardY + 24);

    ctx.textAlign = 'right';
    ctx.fillStyle = pc.color;
    ctx.font = 'bold 16px "JetBrains Mono", monospace';
    ctx.fillText(
      `${pc.count} Aday (%${pc.percentage})`,
      rightX + colW - 30,
      cardY + 25
    );
    ctx.textAlign = 'left';

    // Mini pipeline progress bar
    const pBarW = colW - 68;
    ctx.fillStyle = '#BAE6FD';
    ctx.fillRect(rightX + 34, cardY + 37, pBarW, 8);
    ctx.fillStyle = pc.color;
    ctx.fillRect(
      rightX + 34,
      cardY + 37,
      Math.max(pc.count > 0 ? 8 : 0, Math.round((pBarW * pc.percentage) / 100)),
      8
    );
  });

  y += 344;

  // SECTION 4: CANDIDATE POOL ROSTER & MATCH SCORE BREAKDOWN TABLE
  ctx.fillStyle = '#1a2b4a';
  ctx.font = 'bold 18px "Playfair Display", Georgia, serif';
  ctx.fillText(
    '4. ADAY HAVUZU SIRALI LİSTESİ (UYUM SKORU, UNVAN, BİLİM ALANI VE PIPELINE DURUMU)',
    64,
    y
  );
  ctx.fillStyle = '#00acc1';
  ctx.fillRect(64, y + 8, contentW, 2);
  y += 22;

  // Table Header
  ctx.fillStyle = '#1a2b4a';
  ctx.fillRect(64, y, contentW, 38);

  ctx.fillStyle = '#E0F2FE';
  ctx.font = 'bold 12px "JetBrains Mono", monospace';
  ctx.fillText('ANONİM KOD', 80, y + 24);
  ctx.fillText('UNVAN', 230, y + 24);
  ctx.fillText('BİLİM ALANI & UZMANLIK', 370, y + 24);
  ctx.fillText('H / SCI / YDS', 725, y + 24);
  ctx.fillText('HAVUZ / PIPELINE', 875, y + 24);
  ctx.fillText('UYUM SKORU', 1065, y + 24);
  y += 38;

  payload.topCandidates.forEach((item, idx) => {
    const rowH = 48;
    ctx.fillStyle = idx % 2 === 0 ? '#FFFFFF' : '#f5f7fa';
    ctx.fillRect(64, y, contentW, rowH);
    ctx.strokeStyle = '#BAE6FD';
    ctx.lineWidth = 1;
    ctx.strokeRect(64, y, contentW, rowH);

    // Anonymous Code + Urgent indicator
    ctx.fillStyle = '#1a2b4a';
    ctx.font = 'bold 13px "JetBrains Mono", monospace';
    ctx.fillText(
      `${item.profile.anonymousCode}${item.isUrgent ? ' [URGENT]' : ''}`,
      80,
      y + 29
    );

    // Title
    ctx.font = 'bold 13px "DM Sans", sans-serif';
    ctx.fillText(item.profile.title, 230, y + 29);

    // Field & Specialty
    ctx.fillStyle = '#0d47a1';
    ctx.font = '12.5px "DM Sans", sans-serif';
    const fieldSpec = `${item.profile.field} — ${item.profile.specialty}`;
    const cleanField =
      fieldSpec.length > 44 ? `${fieldSpec.slice(0, 42)}...` : fieldSpec;
    ctx.fillText(cleanField, 370, y + 29);

    // H / SCI / YDS
    ctx.fillStyle = '#1a2b4a';
    ctx.font = '12.5px "JetBrains Mono", monospace';
    ctx.fillText(
      `H:${item.profile.hIndex} · SCI:${item.profile.sciPublications} · YDS:${item.profile.languageScore}`,
      725,
      y + 29
    );

    // Pool & Pipeline Status
    const statusLabelMap: Record<string, string> = {
      pending_kvkk: 'Pending KVKK',
      approved: 'Approved',
      contracted: 'Contracted',
      initial: 'Initial',
    };
    ctx.fillStyle =
      item.pipelineStatus === 'approved'
        ? '#15803D'
        : item.pipelineStatus === 'contracted'
          ? '#0d47a1'
          : item.pipelineStatus === 'pending_kvkk'
            ? '#D68910'
            : '#475569';
    ctx.font = 'bold 12px "JetBrains Mono", monospace';
    ctx.fillText(
      `${item.poolStatus} · ${statusLabelMap[item.pipelineStatus]}`,
      875,
      y + 29
    );

    // Match Score
    ctx.fillStyle = '#15803D';
    ctx.font = 'bold 15px "JetBrains Mono", monospace';
    ctx.fillText(`%${item.evaluation.totalScore}`, 1085, y + 29);

    y += rowH;
  });

  // Footer Institutional Sign-off
  const sigY = height - 180;
  const sigW = (contentW - 32) / 3;
  [
    [
      'ÜNİVERSİTE İK DİREKTÖRLÜĞÜ',
      payload.universityName,
      'Aday Havuzu & Norm Kadro İnceleme',
    ],
    [
      'AKADEMİK DEĞERLENDİRME KOMİTESİ',
      payload.departmentName,
      `Ortalama Havuz Uyumu: %${payload.avgMatchScore}`,
    ],
    [
      'AKADEMİK İK RAPORLAMA MOTORU',
      `Rapor No: ${payload.reportNo}`,
      '✓ 6698 KVKK Anonim Veri Onaylı',
    ],
  ].forEach(([role, org, note], idx) => {
    const bx = 64 + idx * (sigW + 16);
    ctx.fillStyle = '#f5f7fa';
    ctx.fillRect(bx, sigY, sigW, 76);
    ctx.strokeStyle = '#BAE6FD';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bx, sigY, sigW, 76);

    ctx.fillStyle = '#475569';
    ctx.font = 'bold 11px "JetBrains Mono", monospace';
    ctx.fillText(role, bx + 14, sigY + 22);

    ctx.fillStyle = '#1a2b4a';
    ctx.font = 'bold 13px "DM Sans", sans-serif';
    const shortOrg = org.length > 34 ? `${org.slice(0, 32)}...` : org;
    ctx.fillText(shortOrg, bx + 14, sigY + 44);

    ctx.fillStyle = '#15803D';
    ctx.font = '12px "JetBrains Mono", monospace';
    ctx.fillText(note, bx + 14, sigY + 64);
  });

  // Bottom Navy Strip
  ctx.fillStyle = '#1a2b4a';
  ctx.fillRect(36, height - 86, width - 72, 50);

  ctx.fillStyle = '#E0F2FE';
  ctx.font = '12px "JetBrains Mono", monospace';
  ctx.fillText(
    '6698 SAYILI KVKK GÜVENCESİ: Aday kimlik bilgileri açık rıza onayı olmadan anonim kod ile raporlanır.',
    64,
    height - 56
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '12px "DM Sans", sans-serif';
  ctx.fillText(
    'AkademiK İK Platformu · Resmi Aday Havuzu Özet PDF Raporu (Sayfa 1/1)',
    width - 64,
    height - 56
  );
  ctx.textAlign = 'left';

  return canvas;
}

export function generateAndDownloadCandidatePoolReportPdf(params: {
  items: CandidatePoolReportItem[];
  totalPoolCount: number;
  posting?: JobPostingRecord;
  activeFilterSummary?: string;
  autoDownload?: boolean;
}): {
  payload: CandidatePoolReportPdfPayload;
  pdfBlobUrl: string;
  fileName: string;
} {
  const payload = buildCandidatePoolReportPayload(params);
  const canvas = renderCandidatePoolReportCanvas(payload);
  const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.95);
  const jpegBytes = dataUrlToUint8Array(jpegDataUrl);

  const pdfBytes = buildPdf14FromJpeg(
    jpegBytes,
    canvas.width,
    canvas.height,
    `AkademiK IK Candidate Pool Summary Report - ${payload.reportNo}`
  );

  const blob = new Blob([pdfBytes.buffer as ArrayBuffer], {
    type: 'application/pdf',
  });
  const pdfBlobUrl = URL.createObjectURL(blob);
  const dateStamp = new Date().toISOString().slice(0, 10);
  const fileName = `AkademiK_IK_Candidate_Pool_Report_${dateStamp}.pdf`;

  if (params.autoDownload !== false) {
    const link = document.createElement('a');
    link.href = pdfBlobUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return {
    payload,
    pdfBlobUrl,
    fileName,
  };
}
