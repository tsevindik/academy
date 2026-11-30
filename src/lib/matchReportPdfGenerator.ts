/**
 * AkademiK İK — 8-Criteria Radar Analysis & Key Strength Indicators PDF Generator
 * Üniversite İK departmanları için seçili adayın 8 kriterli radar grafiğini,
 * temel güçlü yön göstergelerini (Key Strength Indicators), kriter puan tablosunu
 * ve mali/garanti saat özetini içeren yazdırılabilir A4 (%PDF-1.4) raporu üretir.
 */

import {
  AcademicProfileRecord,
  EightCriteriaMatchResult,
  JobPostingRecord,
} from './matchingEngine';

export interface KeyStrengthIndicator {
  code: string;
  title: string;
  scorePct: number;
  earned: number;
  weight: number;
  badge: 'ÜSTÜN GÜÇLÜ YÖN' | 'GÜÇLÜ UYUM' | 'DENGELİ UYUM';
  summary: string;
  benchmarkText: string;
}

export interface MatchReportPdfPayload {
  reportNo: string;
  generatedAt: string;
  profile: AcademicProfileRecord;
  posting: JobPostingRecord;
  evaluation: EightCriteriaMatchResult;
  prestigeIndex: number;
  keyStrengths: KeyStrengthIndicator[];
  hrRecommendation: string;
}

const SHORT_AXIS_LABELS: Record<string, string> = {
  publications: '01.Yayın(%25)',
  discipline: '02.Uzmanlık(%20)',
  title: '03.Unvan(%15)',
  location: '04.Konum(%12)',
  salary: '05.Maaş(%10)',
  conditions: '06.Koşul(%8)',
  language: '07.Dil(%7)',
  experience: '08.Deneyim(%3)',
};

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && currentLine) {
      lines.push(currentLine);
      currentLine = word;
    } else {
      currentLine = testLine;
    }
  }
  if (currentLine) lines.push(currentLine);
  return lines;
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
    `6 0 obj\n<< /Title (${safeTitle}) /Producer (AkademiK IK 8-Criteria Radar Report Engine) /Creator (AkademiK IK Platformu) >>\nendobj\n`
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

/**
 * Adayın 8 kriter puanlarından Temel Güçlü Yön Göstergelerini (Key Strength Indicators) üretir
 */
export function buildMatchReportPayload(
  profile: AcademicProfileRecord,
  posting: JobPostingRecord,
  evaluation: EightCriteriaMatchResult
): MatchReportPdfPayload {
  const codeSuffix = profile.anonymousCode.split('-').pop() || '8412';
  const reportNo = `RPR-2026-${codeSuffix}`;
  const generatedAt = new Date().toLocaleString('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const prestigeIndex = Math.min(
    100,
    Math.round(
      profile.hIndex * 1.4 +
        profile.sciPublications * 0.8 +
        profile.languageScore * 0.3
    )
  );

  const sortedCriteria = [...evaluation.breakdown]
    .map((b, idx) => {
      const scorePct =
        b.weight > 0 ? Math.round((b.earned / b.weight) * 100) : 0;
      return {
        ...b,
        code: `K-0${idx + 1}`,
        scorePct,
      };
    })
    .sort((a, b) => b.scorePct - a.scorePct || b.weight - a.weight);

  const keyStrengths: KeyStrengthIndicator[] = sortedCriteria
    .slice(0, 4)
    .map((item) => {
      const badge: KeyStrengthIndicator['badge'] =
        item.scorePct >= 92
          ? 'ÜSTÜN GÜÇLÜ YÖN'
          : item.scorePct >= 80
            ? 'GÜÇLÜ UYUM'
            : 'DENGELİ UYUM';

      let benchmarkText = item.detail;
      if (item.key === 'publications') {
        benchmarkText = `Aday H-İndeks: ${profile.hIndex} (Hedef: ${posting.minHIndex}) · SCI/Q1 Yayın: ${profile.sciPublications} (Hedef: ${posting.minSciPublications})`;
      } else if (item.key === 'discipline') {
        benchmarkText = `${profile.field} uzmanlığı ve araştırma odak alanı ilan profiliyle doğrudan örtüşmektedir.`;
      } else if (item.key === 'language') {
        benchmarkText = `YDS/Eşdeğeri: ${profile.languageScore} Puan (İlan Barajı: ${posting.minLanguageScore}) · İngilizce Ders: ${profile.englishTeaching ? 'Tam Yetkin' : 'Türkçe'}`;
      } else if (item.key === 'title') {
        benchmarkText = `Aday Unvanı: ${profile.title} · İlan Kadro Unvanı: ${posting.requiredTitle}`;
      }

      return {
        code: item.code,
        title: item.label,
        scorePct: item.scorePct,
        earned: item.earned,
        weight: item.weight,
        badge,
        summary: item.detail,
        benchmarkText,
      };
    });

  const hrRecommendation =
    evaluation.totalScore >= 85
      ? `YÜKSEK ÖNCELİKLİ ATAMA ÖNERİSİ: ${profile.anonymousCode} kodlu aday, 8 kriterli ağırlıklı değerlendirmede %${evaluation.totalScore} toplam uyum ve ${prestigeIndex}/100 Kadro Prestij Endeksi elde etmiştir. Özellikle ${keyStrengths[0]?.title} (%${keyStrengths[0]?.scorePct}) ve ${keyStrengths[1]?.title} (%${keyStrengths[1]?.scorePct}) göstergelerinde üniversite hedef kriterlerini aşmaktadır. Fakülte yönetim kurulu mülakatı ve KVKK kimlik açma süreci önerilir.`
      : `DENGELİ ADAY ÖNERİSİ: ${profile.anonymousCode} kodlu aday %${evaluation.totalScore} uyum skoru ile temel kadro kriterlerini karşılamaktadır. Güçlü yönler: ${keyStrengths[0]?.title} (%${keyStrengths[0]?.scorePct}).`;

  return {
    reportNo,
    generatedAt,
    profile,
    posting,
    evaluation,
    prestigeIndex,
    keyStrengths,
    hrRecommendation,
  };
}

/**
 * 8 Eksenli Radar Grafiğini doğrudan PDF Canvas'ı üzerine vektörel poligon olarak çizer
 */
function drawRadarChartOnCanvas(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  radius: number,
  payload: MatchReportPdfPayload
) {
  const items = payload.evaluation.breakdown;
  const count = items.length; // 8 eksen
  const angleStep = (Math.PI * 2) / count;
  const startAngle = -Math.PI / 2; // Üst noktadan başla

  // 1. Konsantrik 4 Kademe Sekizgen Izgara (%25, %50, %75, %100)
  const levels = [0.25, 0.5, 0.75, 1.0];
  levels.forEach((lvl) => {
    const r = radius * lvl;
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const angle = startAngle + i * angleStep;
      const x = centerX + r * Math.cos(angle);
      const y = centerY + r * Math.sin(angle);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.strokeStyle = lvl === 1.0 ? '#475569' : '#D6D1C7';
    ctx.lineWidth = lvl === 1.0 ? 1.5 : 1;
    ctx.stroke();

    // Yüzde etiketi
    ctx.fillStyle = '#475569';
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.fillText(`%${Math.round(lvl * 100)}`, centerX + 4, centerY - r + 11);
  });

  // 2. Eksen Çizgileri ve Eksen Etiketleri
  items.forEach((item, i) => {
    const angle = startAngle + i * angleStep;
    const x = centerX + radius * Math.cos(angle);
    const y = centerY + radius * Math.sin(angle);

    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.lineTo(x, y);
    ctx.strokeStyle = '#D6D1C7';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Eksen başlığı
    const labelRadius = radius + 28;
    const lx = centerX + labelRadius * Math.cos(angle);
    const ly = centerY + labelRadius * Math.sin(angle);
    const shortText = SHORT_AXIS_LABELS[item.key] || item.label;

    ctx.fillStyle = '#1a2b4a';
    ctx.font = 'bold 11.5px "DM Sans", sans-serif';
    ctx.textAlign =
      Math.abs(Math.cos(angle)) < 0.2
        ? 'center'
        : Math.cos(angle) > 0
          ? 'left'
          : 'right';
    ctx.fillText(shortText, lx, ly + 4);
  });
  ctx.textAlign = 'left';

  // 3. İlan Hedef Poligonu (%100 Dış Çerçeve — Kesikli Altın #00acc1)
  ctx.beginPath();
  for (let i = 0; i < count; i++) {
    const angle = startAngle + i * angleStep;
    const x = centerX + radius * Math.cos(angle);
    const y = centerY + radius * Math.sin(angle);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.save();
  ctx.setLineDash([6, 4]);
  ctx.strokeStyle = '#00acc1';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = 'rgba(201, 168, 76, 0.14)';
  ctx.fill();
  ctx.restore();

  // 4. Aday Performans Poligonu (Dolgulu Lacivert #1a2b4a)
  const points: { x: number; y: number; pct: number }[] = [];
  ctx.beginPath();
  items.forEach((item, i) => {
    const pct =
      item.weight > 0 ? Math.max(0.1, Math.min(1, item.earned / item.weight)) : 0;
    const r = radius * pct;
    const angle = startAngle + i * angleStep;
    const x = centerX + r * Math.cos(angle);
    const y = centerY + r * Math.sin(angle);
    points.push({ x, y, pct: Math.round(pct * 100) });
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.fillStyle = 'rgba(13, 27, 42, 0.36)';
  ctx.fill();
  ctx.strokeStyle = '#1a2b4a';
  ctx.lineWidth = 3;
  ctx.stroke();

  // 5. Köşe Noktaları
  points.forEach((pt) => {
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#1a2b4a';
    ctx.fill();
    ctx.strokeStyle = '#00acc1';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  });
}

/**
 * Yazdırılabilir A4 8 Kriterli Radar Analiz Raporunu Canvas üzerine çizer
 */
export function renderMatchReportCanvas(
  payload: MatchReportPdfPayload
): HTMLCanvasElement {
  const width = 1240;
  const height = 1754; // Tam A4
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const { profile, posting, evaluation, keyStrengths, prestigeIndex } = payload;

  // Beyaz A4 Arka Plan
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  // Çift Çerçeve
  ctx.strokeStyle = '#1a2b4a';
  ctx.lineWidth = 3.5;
  ctx.strokeRect(28, 28, width - 56, height - 56);

  ctx.strokeStyle = '#00acc1';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(36, 36, width - 72, height - 72);

  // Üst Kurumsal Başlık Bandı (#1a2b4a)
  ctx.fillStyle = '#1a2b4a';
  ctx.fillRect(36, 36, width - 72, 152);

  ctx.fillStyle = '#00acc1';
  ctx.fillRect(36, 188, width - 72, 6);

  ctx.fillStyle = '#E0F2FE';
  ctx.font = 'bold 14px "JetBrains Mono", monospace';
  ctx.fillText(
    'AKADEMİK İK · ÜNİVERSİTE İK DEPARTMANI ADAY EŞLEŞME VE RADAR ANALİZ RAPORU',
    64,
    76
  );

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 28px "Playfair Display", Georgia, serif';
  ctx.fillText(
    `8 Kriterli YZ Radar Analizi: ${profile.anonymousCode} (${profile.title})`,
    64,
    118
  );

  ctx.fillStyle = '#BAE6FD';
  ctx.font = '14.5px "DM Sans", sans-serif';
  ctx.fillText(
    `İlgili Kadro: ${posting.universityName} · ${posting.department} (${posting.requiredTitle} · ${posting.city})`,
    64,
    154
  );

  // Sağ Üst Skor Rozeti
  ctx.textAlign = 'right';
  ctx.fillStyle = '#E0F2FE';
  ctx.font = 'bold 14px "JetBrains Mono", monospace';
  ctx.fillText(`RAPOR NO: ${payload.reportNo}`, width - 64, 74);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '13px "JetBrains Mono", monospace';
  ctx.fillText(`TARİH: ${payload.generatedAt}`, width - 64, 98);

  ctx.fillStyle = '#15803D';
  ctx.font = 'bold 28px "JetBrains Mono", monospace';
  ctx.fillText(`%${evaluation.totalScore} UYUM`, width - 64, 138);

  ctx.fillStyle = '#E0F2FE';
  ctx.font = 'bold 13px "JetBrains Mono", monospace';
  ctx.fillText(
    `PRESTİJ ENDEKSİ: ${prestigeIndex}/100 · ${evaluation.gradeLabel.toUpperCase()}`,
    width - 64,
    164
  );
  ctx.textAlign = 'left';

  let y = 224;

  // BÖLÜM 1: SOLDA 8 KRİTER RADAR GRAFİĞİ + SAĞDA TEMEL GÜÇLÜ YÖN GÖSTERGELERİ (KEY STRENGTH INDICATORS)
  ctx.fillStyle = '#1a2b4a';
  ctx.font = 'bold 18px "Playfair Display", Georgia, serif';
  ctx.fillText('1. 8 KRİTERLİ RADAR GRAFİĞİ', 64, y);
  ctx.fillText(
    '2. TEMEL GÜÇLÜ YÖN GÖSTERGELERİ (KEY STRENGTH INDICATORS)',
    610,
    y
  );

  ctx.fillStyle = '#00acc1';
  ctx.fillRect(64, y + 8, 516, 2);
  ctx.fillRect(610, y + 8, width - 674, 2);
  y += 22;

  // Sol Kutu: Radar Grafiği Alanı
  ctx.fillStyle = '#f5f7fa';
  ctx.fillRect(64, y, 516, 386);
  ctx.strokeStyle = '#BAE6FD';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(64, y, 516, 386);

  drawRadarChartOnCanvas(ctx, 64 + 258, y + 178, 120, payload);

  // Radar Lejantı
  ctx.fillStyle = '#1a2b4a';
  ctx.fillRect(110, y + 354, 16, 12);
  ctx.font = 'bold 12px "DM Sans", sans-serif';
  ctx.fillText(`Aday Performansı (${profile.anonymousCode})`, 134, y + 364);

  ctx.fillStyle = '#00acc1';
  ctx.fillRect(345, y + 354, 16, 12);
  ctx.fillStyle = '#1a2b4a';
  ctx.fillText('İlan Hedef Kriteri (%100)', 369, y + 364);

  // Sağ Kutu: 4 Adet Key Strength Indicator Kartı
  const rightX = 610;
  const rightW = width - 674;
  keyStrengths.forEach((ks, idx) => {
    const cardY = y + idx * 99;
    ctx.fillStyle = '#f5f7fa';
    ctx.fillRect(rightX, cardY, rightW, 89);
    ctx.strokeStyle = '#BAE6FD';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(rightX, cardY, rightW, 89);

    // Sol vurgu şeridi
    ctx.fillStyle = idx === 0 ? '#15803D' : '#00acc1';
    ctx.fillRect(rightX, cardY, 6, 89);

    // Başlık & Güçlü Yön Rozeti
    ctx.fillStyle = '#1a2b4a';
    ctx.font = 'bold 14.5px "DM Sans", sans-serif';
    ctx.fillText(`${ks.code} · ${ks.title}`, rightX + 18, cardY + 25);

    ctx.textAlign = 'right';
    ctx.fillStyle = ks.scorePct >= 90 ? '#15803D' : '#1565c0';
    ctx.font = 'bold 12.5px "JetBrains Mono", monospace';
    ctx.fillText(
      `[${ks.badge}] · ${ks.earned}/${ks.weight} Puan (%${ks.scorePct})`,
      rightX + rightW - 14,
      cardY + 25
    );
    ctx.textAlign = 'left';

    // İlerleme çubuğu
    ctx.fillStyle = '#BAE6FD';
    ctx.fillRect(rightX + 18, cardY + 36, rightW - 32, 8);
    ctx.fillStyle = ks.scorePct >= 90 ? '#15803D' : '#1a2b4a';
    ctx.fillRect(
      rightX + 18,
      cardY + 36,
      Math.round(((rightW - 32) * ks.scorePct) / 100),
      8
    );

    // Açıklama
    ctx.fillStyle = '#0d47a1';
    ctx.font = '12.5px "DM Sans", sans-serif';
    const shortBench =
      ks.benchmarkText.length > 78
        ? `${ks.benchmarkText.slice(0, 76)}...`
        : ks.benchmarkText;
    ctx.fillText(shortBench, rightX + 18, cardY + 63);

    ctx.fillStyle = '#475569';
    ctx.font = '11.5px "JetBrains Mono", monospace';
    ctx.fillText(`Analiz: ${ks.summary}`, rightX + 18, cardY + 80);
  });

  y += 416;

  // BÖLÜM 3: 8 KRİTERLİ KARŞILAŞTIRMALI PUAN VE PERFORMANS TABLOSU
  ctx.fillStyle = '#1a2b4a';
  ctx.font = 'bold 18px "Playfair Display", Georgia, serif';
  ctx.fillText(
    '3. 8 KRİTERLİ AĞIRLIKLI PERFORMANS VE İLAN KARŞILAŞTIRMA TABLOSU',
    64,
    y
  );
  ctx.fillStyle = '#00acc1';
  ctx.fillRect(64, y + 8, width - 128, 2);
  y += 22;

  const tableW = width - 128;
  // Tablo Başlığı
  ctx.fillStyle = '#1a2b4a';
  ctx.fillRect(64, y, tableW, 38);

  ctx.fillStyle = '#E0F2FE';
  ctx.font = 'bold 12.5px "JetBrains Mono", monospace';
  ctx.fillText('KRİTER ADI', 80, y + 24);
  ctx.fillText('AĞIRLIK', 370, y + 24);
  ctx.fillText('KAZANILAN', 470, y + 24);
  ctx.fillText('UYUM ORANI', 585, y + 24);
  ctx.fillText('GÜÇ GÖSTERGESİ', 725, y + 24);
  ctx.fillText('ADAY & İLAN KARŞILAŞTIRMA DETAYI', 880, y + 24);
  y += 38;

  evaluation.breakdown.forEach((b, idx) => {
    const rowH = 44;
    const pct = b.weight > 0 ? Math.round((b.earned / b.weight) * 100) : 0;
    ctx.fillStyle = idx % 2 === 0 ? '#FFFFFF' : '#f5f7fa';
    ctx.fillRect(64, y, tableW, rowH);
    ctx.strokeStyle = '#BAE6FD';
    ctx.lineWidth = 1;
    ctx.strokeRect(64, y, tableW, rowH);

    ctx.fillStyle = '#1a2b4a';
    ctx.font = 'bold 13.5px "DM Sans", sans-serif';
    ctx.fillText(b.label, 80, y + 27);

    ctx.font = '13px "JetBrains Mono", monospace';
    ctx.fillStyle = '#475569';
    ctx.fillText(`%${b.weight}`, 380, y + 27);

    ctx.fillStyle = '#1a2b4a';
    ctx.font = 'bold 13.5px "JetBrains Mono", monospace';
    ctx.fillText(`${b.earned} / ${b.weight}`, 475, y + 27);

    // Mini Bar + %
    ctx.fillStyle = '#BAE6FD';
    ctx.fillRect(585, y + 17, 64, 10);
    ctx.fillStyle = pct >= 85 ? '#15803D' : pct >= 70 ? '#00acc1' : '#D68910';
    ctx.fillRect(585, y + 17, Math.round((64 * pct) / 100), 10);

    ctx.fillStyle = '#1a2b4a';
    ctx.font = 'bold 12.5px "JetBrains Mono", monospace';
    ctx.fillText(`%${pct}`, 656, y + 27);

    // Güç Göstergesi Etiketi
    const indicatorText =
      pct >= 90 ? '★ Güçlü Yön' : pct >= 75 ? '✓ Tam Uyum' : '● Dengeli';
    ctx.fillStyle = pct >= 90 ? '#15803D' : pct >= 75 ? '#1a2b4a' : '#1565c0';
    ctx.font = 'bold 12.5px "DM Sans", sans-serif';
    ctx.fillText(indicatorText, 725, y + 27);

    // Detay
    ctx.fillStyle = '#0d47a1';
    ctx.font = '12.5px "DM Sans", sans-serif';
    const cleanDetail =
      b.detail.length > 42 ? `${b.detail.slice(0, 40)}...` : b.detail;
    ctx.fillText(cleanDetail, 880, y + 27);

    y += rowH;
  });

  y += 26;

  // BÖLÜM 4: İK KOMİTESİ DEĞERLENDİRME ÖZETİ & MALİ PROJEKSİYON (2x / 2,5x & ÷3 GARANTİ SAAT)
  ctx.fillStyle = '#1a2b4a';
  ctx.font = 'bold 18px "Playfair Display", Georgia, serif';
  ctx.fillText(
    '4. İK KOMİTESİ KARAR ÖNERİSİ VE MALİ / GARANTİ SAAT PROJEKSİYONU',
    64,
    y
  );
  ctx.fillStyle = '#00acc1';
  ctx.fillRect(64, y + 8, tableW, 2);
  y += 22;

  // Öneri Kutusu
  ctx.fillStyle = '#f5f7fa';
  ctx.fillRect(64, y, tableW, 92);
  ctx.strokeStyle = '#00acc1';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(64, y, tableW, 92);

  ctx.fillStyle = '#1a2b4a';
  ctx.font = '13.5px "DM Sans", sans-serif';
  const recLines = wrapText(ctx, payload.hrRecommendation, tableW - 36);
  recLines.slice(0, 3).forEach((line, idx) => {
    ctx.fillText(line, 82, y + 28 + idx * 22);
  });

  y += 108;

  // 4'lü Mali & Garanti Saat Bandı
  ctx.fillStyle = '#1a2b4a';
  ctx.fillRect(64, y, tableW, 96);

  const colW = tableW / 4;
  const finCols = [
    {
      label: 'AYLIK BRÜT BÜTÇE',
      val: `₺${posting.monthlyBudgetTl.toLocaleString('tr-TR')}`,
      sub: `Aday Beklentisi: ₺${profile.expectedMonthlyFee.toLocaleString('tr-TR')}`,
    },
    {
      label: 'BAŞARI ÜCRETİ ÇARPANI',
      val: `${evaluation.financials.successFeeMultiplier} × Brüt Maaş`,
      sub:
        evaluation.financials.successFeeMultiplier === 2.5
          ? 'YDS ≥ 85 / IELTS 7.0+ Dil Şartlı'
          : 'Standart Kadro Çarpanı',
    },
    {
      label: 'TAHMİNİ BAŞARI ÜCRETİ',
      val: `₺${evaluation.financials.placementSuccessFeeTl.toLocaleString('tr-TR')}`,
      sub: 'Öğretim Elemanı Bedeli: ₺0 (İŞKUR)',
    },
    {
      label: 'GARANTİ DERS SAATİ (÷3)',
      val: `${evaluation.financials.guaranteedHoursFormulaResult} Saat Garanti`,
      sub: `Hakediş: ₺${evaluation.financials.guaranteedLecturePaymentTl.toLocaleString('tr-TR')}`,
    },
  ];

  finCols.forEach((c, idx) => {
    const cx = 64 + idx * colW + 20;
    ctx.fillStyle = '#E0F2FE';
    ctx.font = 'bold 11.5px "JetBrains Mono", monospace';
    ctx.fillText(c.label, cx, y + 28);

    ctx.fillStyle = idx === 2 ? '#00acc1' : '#FFFFFF';
    ctx.font = 'bold 20px "JetBrains Mono", monospace';
    ctx.fillText(c.val, cx, y + 58);

    ctx.fillStyle = '#BAE6FD';
    ctx.font = '12px "DM Sans", sans-serif';
    ctx.fillText(c.sub, cx, y + 80);
  });

  // Alt İmza / Onay Satırı ve Footer
  const sigY = height - 188;
  const sigW = (tableW - 32) / 3;
  [
    ['ÜNİVERSİTE İK DİREKTÖRLÜĞÜ', posting.universityName, 'İnceleme & Mülakat Onayı'],
    ['FAKÜLTE / BÖLÜM KOMİTESİ', posting.department, 'Akademik Kadro Uygunluk Onayı'],
    ['AKADEMİK İK YZ MOTORU', `Rapor No: ${payload.reportNo}`, '✓ 8 Kriter Kalibrasyon Onaylı'],
  ].forEach(([role, org, note], idx) => {
    const bx = 64 + idx * (sigW + 16);
    ctx.fillStyle = '#f5f7fa';
    ctx.fillRect(bx, sigY, sigW, 82);
    ctx.strokeStyle = '#BAE6FD';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bx, sigY, sigW, 82);

    ctx.fillStyle = '#475569';
    ctx.font = 'bold 11px "JetBrains Mono", monospace';
    ctx.fillText(role, bx + 14, sigY + 24);

    ctx.fillStyle = '#1a2b4a';
    ctx.font = 'bold 13px "DM Sans", sans-serif';
    const shortOrg = org.length > 34 ? `${org.slice(0, 32)}...` : org;
    ctx.fillText(shortOrg, bx + 14, sigY + 46);

    ctx.fillStyle = '#15803D';
    ctx.font = '12px "JetBrains Mono", monospace';
    ctx.fillText(note, bx + 14, sigY + 68);
  });

  // En Alt Lacivert Bant
  ctx.fillStyle = '#1a2b4a';
  ctx.fillRect(36, height - 86, width - 72, 50);

  ctx.fillStyle = '#E0F2FE';
  ctx.font = '12px "JetBrains Mono", monospace';
  ctx.fillText(
    `6698 SAYILI KVKK UYARISI: Bu rapor anonim aday (${profile.anonymousCode}) değerlendirmesi için üretilmiştir.`,
    64,
    height - 56
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '12px "DM Sans", sans-serif';
  ctx.fillText(
    'AkademiK İK Platformu · Yazdırılabilir Resmi İK Komite Raporu (Sayfa 1/1)',
    width - 64,
    height - 56
  );
  ctx.textAlign = 'left';

  return canvas;
}

/**
 * 8 Kriterli Radar Analiz Raporunu PDF (%PDF-1.4) olarak üretir ve indirir
 */
export function generateAndDownloadMatchReportPdf(
  profile: AcademicProfileRecord,
  posting: JobPostingRecord,
  evaluation: EightCriteriaMatchResult,
  autoDownload = true
): {
  payload: MatchReportPdfPayload;
  pdfBlobUrl: string;
  previewImageUrl: string;
  fileName: string;
} {
  const payload = buildMatchReportPayload(profile, posting, evaluation);
  const canvas = renderMatchReportCanvas(payload);
  const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.95);
  const jpegBytes = dataUrlToUint8Array(jpegDataUrl);

  const pdfBytes = buildPdf14FromJpeg(
    jpegBytes,
    canvas.width,
    canvas.height,
    `AkademiK IK Radar Eslestirme Raporu - ${payload.reportNo}`
  );

  const blob = new Blob([pdfBytes.buffer as ArrayBuffer], {
    type: 'application/pdf',
  });
  const pdfBlobUrl = URL.createObjectURL(blob);
  const cleanCode = profile.anonymousCode.replace(/[^a-zA-Z0-9_-]/g, '');
  const fileName = `AkademiK_IK_Radar_Eslestirme_Raporu_${cleanCode}.pdf`;

  if (autoDownload) {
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
    previewImageUrl: jpegDataUrl,
    fileName,
  };
}
