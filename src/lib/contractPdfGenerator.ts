/**
 * AkademiK İK — Otomatik Dijital Sözleşme PDF Üretici (PDF 1.4 Standardı)
 * Sözleşme imzalandığı aşamada Taraflar, Başarı Ücreti (2x / 2,5x Brüt Maaş),
 * Garanti Saat ((Haftalık Saat × Dönem Haftası) ÷ 3) ve Sözleşme Şartlarını içeren
 * Türkçe karakter uyumlu A4 PDF belgesi oluşturur ve indirir.
 */

export interface ContractPdfPayload {
  contractNo: string;
  signedAt: string;
  // Taraflar (Parties)
  agencyName: string;
  universityName: string;
  department: string;
  universityCity: string;
  candidateAnonymousCode: string;
  candidateName: string;
  candidateContact: string;
  candidateTitle: string;
  candidateField: string;
  candidateLanguageScore: number;
  candidateHIndex: number;
  candidateSciCount: number;
  workMode: string;
  // Başarı Ücreti & Mali Şartlar (Success Fee & Financials)
  monthlyGrossSalaryTl: number;
  multiplier: 2.0 | 2.5;
  successFeeTl: number;
  weeklyHours: number;
  semesterWeeks: number;
  guaranteedHours: number;
  hourlyRateTl: number;
  guaranteedOnlinePaymentTl: number;
  matchScore: number;
  signatureHash: string;
}

/**
 * Uzun metinleri belirli bir piksel genişliğine göre satırlara böler
 */
function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && currentLine) {
      lines.push(currentLine);
      currentLine = word;
    } else {
      currentLine = testLine;
    }
  }
  if (currentLine) {
    lines.push(currentLine);
  }
  return lines;
}

/**
 * Base64 JPEG verisini ikili Uint8Array dizisine dönüştürür
 */
function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] || '';
  const binaryString = window.atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

/**
 * JPEG görüntü baytlarını standart A4 (%PDF-1.4) ikili konteynerine sarar
 */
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

  // PDF 1.4 Başlığı
  pushStr('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

  // 1: Catalog
  markObj(1);
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // 2: Pages
  markObj(2);
  pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  // 3: Page (A4: 595.28 x 841.89 pt)
  markObj(3);
  pushStr(
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n'
  );

  // 4: Image XObject (/DCTDecode JPEG)
  markObj(4);
  pushStr(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgWidth} /Height ${imgHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  );
  pushBytes(jpegBytes);
  pushStr('\nendstream\nendobj\n');

  // 5: Page Content Stream
  const contentStream = 'q\n595.28 0 0 841.89 0 0 cm\n/Im0 Do\nQ\n';
  markObj(5);
  pushStr(
    `5 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`
  );

  // 6: Document Info
  const safeTitle = title.replace(/[()\\]/g, '');
  markObj(6);
  pushStr(
    `6 0 obj\n<< /Title (${safeTitle}) /Producer (AkademiK IK Dijital Sozlesme Motoru) /Creator (AkademiK IK Platformu) >>\nendobj\n`
  );

  // XRef Table
  const xrefOffset = currentOffset;
  pushStr('xref\n0 7\n');
  pushStr('0000000000 65535 f \n');
  for (let i = 1; i <= 6; i++) {
    const padded = String(offsets[i] || 0).padStart(10, '0');
    pushStr(`${padded} 00000 n \n`);
  }

  // Trailer
  pushStr(
    `trailer\n<< /Size 7 /Root 1 0 R /Info 6 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  );

  // Birleştir
  const totalBytes = new Uint8Array(currentOffset);
  let pos = 0;
  for (const chunk of chunks) {
    totalBytes.set(chunk, pos);
    pos += chunk.length;
  }
  return totalBytes;
}

/**
 * Sözleşme verilerini yüksek çözünürlüklü A4 tuval üzerine çizer
 */
export function renderContractCanvas(
  payload: ContractPdfPayload
): HTMLCanvasElement {
  const width = 1240;
  const height = 1754; // Tam A4 oranı (1 : 1.4142)
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return canvas;
  }

  // Arka Plan (#FFFFFF)
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  // Dış Çerçeve (Altın #00acc1 ve Lacivert #1a2b4a çift çerçeve)
  ctx.strokeStyle = '#1a2b4a';
  ctx.lineWidth = 4;
  ctx.strokeRect(32, 32, width - 64, height - 64);

  ctx.strokeStyle = '#00acc1';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(40, 40, width - 80, height - 80);

  // Üst Başlık Bandı (#1a2b4a Lacivert)
  ctx.fillStyle = '#1a2b4a';
  ctx.fillRect(40, 40, width - 80, 155);

  // Altın Şerit
  ctx.fillStyle = '#00acc1';
  ctx.fillRect(40, 195, width - 80, 6);

  // Başlık Metinleri
  ctx.fillStyle = '#00acc1';
  ctx.font = 'bold 15px "JetBrains Mono", monospace';
  ctx.fillText(
    'AKADEMİK İK · AKADEMİK İNSAN KAYNAKLARI MENAJERLİK OFİSİ',
    72,
    82
  );

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 30px "Playfair Display", Georgia, serif';
  ctx.fillText(
    'AKADEMİK İSTİHDAM VE BAŞARI ÜCRETİ SÖZLEŞMESİ',
    72,
    126
  );

  ctx.fillStyle = '#E0F2FE';
  ctx.font = '15px "DM Sans", sans-serif';
  ctx.fillText(
    'İŞKUR Özel İstihdam Bürosu Mevzuatı ve 6698 Sayılı KVKK Uyumlu Resmi Dijital Sözleşme',
    72,
    162
  );

  // Sağ Üst Sözleşme No ve Tarih Kutusu
  ctx.textAlign = 'right';
  ctx.fillStyle = '#E0F2FE';
  ctx.font = 'bold 15px "JetBrains Mono", monospace';
  ctx.fillText(`SÖZLEŞME NO: ${payload.contractNo}`, width - 72, 86);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '14px "JetBrains Mono", monospace';
  ctx.fillText(`İMZA TARİHİ: ${payload.signedAt}`, width - 72, 116);
  ctx.fillText(`YZ UYUM SKORU: %${payload.matchScore} (8 Kriter)`, width - 72, 144);
  ctx.fillStyle = '#15803D';
  ctx.font = 'bold 14px "JetBrains Mono", monospace';
  ctx.fillText('DURUM: DİJİTAL İMZALANDI & ONAYLANDI', width - 72, 172);
  ctx.textAlign = 'left';

  let y = 236;

  // BÖLÜM 1: SÖZLEŞMENİN TARAFLARI
  ctx.fillStyle = '#1a2b4a';
  ctx.font = 'bold 19px "Playfair Display", Georgia, serif';
  ctx.fillText('1. SÖZLEŞMENİN TARAFLARI', 72, y);

  ctx.fillStyle = '#00acc1';
  ctx.fillRect(72, y + 8, width - 144, 2);
  y += 26;

  // 3 Taraf Kartı
  const boxW = width - 144;
  const drawPartyRow = (
    roleTitle: string,
    primaryName: string,
    detailLine1: string,
    detailLine2: string,
    rowY: number
  ) => {
    ctx.fillStyle = '#f5f7fa';
    ctx.fillRect(72, rowY, boxW, 76);
    ctx.strokeStyle = '#BAE6FD';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(72, rowY, boxW, 76);

    // Sol altın vurgu
    ctx.fillStyle = '#00acc1';
    ctx.fillRect(72, rowY, 6, 76);

    ctx.fillStyle = '#475569';
    ctx.font = 'bold 13px "JetBrains Mono", monospace';
    ctx.fillText(roleTitle, 94, rowY + 23);

    ctx.fillStyle = '#1a2b4a';
    ctx.font = 'bold 17px "DM Sans", sans-serif';
    ctx.fillText(primaryName, 94, rowY + 46);

    ctx.fillStyle = '#0d47a1';
    ctx.font = '14px "DM Sans", sans-serif';
    ctx.fillText(detailLine1, 94, rowY + 66);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#1a2b4a';
    ctx.font = '13px "JetBrains Mono", monospace';
    ctx.fillText(detailLine2, width - 92, rowY + 46);
    ctx.textAlign = 'left';
  };

  drawPartyRow(
    'TARAF A — ARACI MENAJERLİK KURUMU (VERİ SORUMLUSU)',
    payload.agencyName,
    'İŞKUR Özel İstihdam Bürosu Lisanslı Platform · 6698 Sayılı KVKK Kısmi Havuz Yöneticisi',
    'Merkez: İstanbul / Türkiye',
    y
  );
  y += 88;

  drawPartyRow(
    'TARAF B — YÜKSEKÖĞRETİM KURUMU (İŞVEREN ÜNİVERSİTE)',
    payload.universityName,
    `Fakülte / Bölüm: ${payload.department} · Çalışma Modeli: ${payload.workMode}`,
    `Kampüs: ${payload.universityCity}`,
    y
  );
  y += 88;

  drawPartyRow(
    'TARAF C — ÖĞRETİM ELEMANI (AKADEMİK ADAY)',
    `${payload.candidateName} (${payload.candidateTitle}) — Kod: ${payload.candidateAnonymousCode}`,
    `Uzmanlık: ${payload.candidateField} · İletişim: ${payload.candidateContact}`,
    `YDS: ${payload.candidateLanguageScore} · H-İndeks: ${payload.candidateHIndex} · SCI: ${payload.candidateSciCount}`,
    y
  );
  y += 108;

  // BÖLÜM 2: BAŞARI ÜCRETİ VE MALİ HÜKÜMLER TABLOSU
  ctx.fillStyle = '#1a2b4a';
  ctx.font = 'bold 19px "Playfair Display", Georgia, serif';
  ctx.fillText('2. BAŞARI ÜCRETİ (2× / 2,5×) VE GARANTİ SAAT MALİ TABLOSU', 72, y);

  ctx.fillStyle = '#00acc1';
  ctx.fillRect(72, y + 8, width - 144, 2);
  y += 26;

  // Mali Özet Kutusu (Navy #1a2b4a)
  ctx.fillStyle = '#1a2b4a';
  ctx.fillRect(72, y, boxW, 130);

  const colW = boxW / 4;
  const finItems = [
    {
      label: 'AYLIK BRÜT MAAŞ',
      val: `₺${payload.monthlyGrossSalaryTl.toLocaleString('tr-TR')}`,
      sub: 'Kadro Teklif Bütçesi',
    },
    {
      label: 'BAŞARI ÜCRETİ ÇARPANI',
      val: `${payload.multiplier.toString().replace('.', ',')} × Brüt Maaş`,
      sub:
        payload.multiplier === 2.5
          ? 'YDS ≥ 85 / IELTS 7.0+ Dil Şartlı'
          : 'Standart (Dil Şartsız Kadro)',
    },
    {
      label: 'TOPLAM BAŞARI ÜCRETİ',
      val: `₺${payload.successFeeTl.toLocaleString('tr-TR')}`,
      sub: 'Üniversite Tarafından Ödenir (+KDV)',
    },
    {
      label: 'ÖĞRETİM ELEMANI BEDELİ',
      val: '₺0 (ÜCRETSİZ)',
      sub: 'İŞKUR Yasal Uyum Garantisi',
    },
  ];

  finItems.forEach((item, idx) => {
    const cx = 72 + idx * colW + 24;
    if (idx > 0) {
      ctx.strokeStyle = '#0d47a1';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(72 + idx * colW, y + 18);
      ctx.lineTo(72 + idx * colW, y + 112);
      ctx.stroke();
    }

    ctx.fillStyle = '#E0F2FE';
    ctx.font = 'bold 12px "JetBrains Mono", monospace';
    ctx.fillText(item.label, cx, y + 36);

    ctx.fillStyle = idx === 2 ? '#00acc1' : idx === 3 ? '#15803D' : '#FFFFFF';
    ctx.font = 'bold 23px "JetBrains Mono", monospace';
    ctx.fillText(item.val, cx, y + 74);

    ctx.fillStyle = '#BAE6FD';
    ctx.font = '13px "DM Sans", sans-serif';
    ctx.fillText(item.sub, cx, y + 102);
  });

  y += 144;

  // Garanti Saat Alt Bandı ((Haftalık Saat × Dönem Haftası) ÷ 3)
  ctx.fillStyle = '#f5f7fa';
  ctx.fillRect(72, y, boxW, 56);
  ctx.strokeStyle = '#00acc1';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(72, y, boxW, 56);

  ctx.fillStyle = '#1a2b4a';
  ctx.font = 'bold 14px "DM Sans", sans-serif';
  ctx.fillText(
    'Saatlik / Online Ders Garanti Saat Formülü: Garanti Saat = (Haftalık Saat × Dönem Haftası) ÷ 3',
    92,
    y + 23
  );

  ctx.fillStyle = '#0d47a1';
  ctx.font = '14px "JetBrains Mono", monospace';
  ctx.fillText(
    `Hesaplama: (${payload.weeklyHours} Saat/Hafta × ${payload.semesterWeeks} Hafta) ÷ 3 = ${payload.guaranteedHours} Saat Garanti × ₺${payload.hourlyRateTl.toLocaleString('tr-TR')}/saat = ₺${payload.guaranteedOnlinePaymentTl.toLocaleString('tr-TR')} Garanti Ders Hakedişi`,
    92,
    y + 44
  );

  y += 88;

  // BÖLÜM 3: SÖZLEŞME ŞARTLARI VE HUKUKİ HÜKÜMLER
  ctx.fillStyle = '#1a2b4a';
  ctx.font = 'bold 19px "Playfair Display", Georgia, serif';
  ctx.fillText('3. SÖZLEŞME ŞARTLARI VE HUKUKİ HÜKÜMLER', 72, y);

  ctx.fillStyle = '#00acc1';
  ctx.fillRect(72, y + 8, width - 144, 2);
  y += 30;

  const clauses = [
    {
      title: 'Madde 1 — Sözleşmenin Konusu ve Kapsamı:',
      body: `İşbu sözleşme, ${payload.agencyName} ("Platform") aracılığıyla ${payload.universityName} (${payload.department}) bünyesindeki akademik kadro / ders ihtiyacının karşılanması amacıyla ${payload.candidateName} (${payload.candidateAnonymousCode}) ile gerçekleştirilen eşleştirme, kimlik açma ve istihdam sürecinin mali ve hukuki şartlarını düzenler.`,
    },
    {
      title: 'Madde 2 — İŞKUR Mevzuatı Uyumu ve Aday Ücretsizlik Garantisi:',
      body: '4904 sayılı Türkiye İş Kurumu Kanunu ve Özel İstihdam Büroları Yönetmeliği uyarınca öğretim elemanından (Taraf C) aracılık, menajerlik veya komisyon adı altında hiçbir ücret talep edilemez. Tüm hizmet ve başarı ücreti yükümlülüğü münhasıran işveren yükseköğretim kurumuna (Taraf B) aittir.',
    },
    {
      title: 'Madde 3 — Başarı Ücreti Hesaplaması ve Ödeme Koşulları:',
      body: `Dil şartı bulunmayan kadrolarda aylık brüt maaşın 2 katı (2×); YDS ≥ 85, TOEFL IBT ≥ 90 veya IELTS ≥ 7.0 şartı aranan kadrolarda aylık brüt maaşın 2,5 katı (2,5×) başarı ücreti uygulanır. İşbu eşleşmede aylık brüt maaş ₺${payload.monthlyGrossSalaryTl.toLocaleString('tr-TR')} üzerinden ${payload.multiplier.toString().replace('.', ',')}× çarpan ile toplam ₺${payload.successFeeTl.toLocaleString('tr-TR')} (+KDV) başarı ücreti tahakkuk etmiştir. Ödeme, adayın sözleşme imzalaması veya YÖK atama onayını takip eden 15 (on beş) iş günü içinde Platform hesabına yapılır.`,
    },
    {
      title: 'Madde 4 — Saatlik ve Online Derslerde Garanti Saat Kuralı:',
      body: `Saatlik veya yurt dışı/yurt içi online ders görevlendirmelerinde öğretim elemanına ödenecek asgari ders saati "Garanti Saat = (Haftalık Ders Saati × Dönem Haftası) ÷ 3" formülü ile güvence altına alınır. İlgili dönem için (${payload.weeklyHours} × ${payload.semesterWeeks}) ÷ 3 = ${payload.guaranteedHours} saatlik ücret üniversite tarafından garanti edilmiştir.`,
    },
    {
      title: 'Madde 5 — 6698 Sayılı KVKK ve Kısmi Havuz Gizlilik Protokolü:',
      body: 'Adayın anonim havuzdaki kimlik ve iletişim verileri yalnızca adayın açık rızası ve Admin Eşleştirme Merkezi onayı ile işveren üniversiteye açılmıştır. Üniversite, paylaşılan kişisel verileri yalnızca bu istihdam süreci kapsamında kullanmayı ve üçüncü kişilerle paylaşmamayı taahhüt eder.',
    },
    {
      title: 'Madde 6 — Kadro Güvencesi, Uyuşmazlıkların Çözümü ve Dijital İmza:',
      body: 'Adayın göreve başladıktan sonra ilk 90 gün içinde haklı bir neden olmaksızın görevden ayrılması halinde Platform, ücretsiz yedek aday eşleştirmesi sağlar. İşbu sözleşme 5070 sayılı Elektronik İmza Kanunu ve HMK m.199 uyarınca zaman damgalı dijital onay ile imzalanmış olup taraflarca bağlayıcıdır.',
    },
  ];

  clauses.forEach((clause) => {
    ctx.fillStyle = '#1a2b4a';
    ctx.font = 'bold 14.5px "DM Sans", sans-serif';
    ctx.fillText(clause.title, 72, y);
    y += 20;

    ctx.fillStyle = '#0d47a1';
    ctx.font = '13.5px "DM Sans", sans-serif';
    const lines = wrapCanvasText(ctx, clause.body, boxW - 10);
    lines.forEach((line) => {
      ctx.fillText(line, 72, y);
      y += 19;
    });
    y += 10;
  });

  // BÖLÜM 4: DİJİTAL İMZA VE ZAMAN DAMGASI ONAY BLOKLARI
  const sigY = height - 255;
  ctx.fillStyle = '#1a2b4a';
  ctx.font = 'bold 18px "Playfair Display", Georgia, serif';
  ctx.fillText('4. DİJİTAL İMZA VE ONAY MÜHÜRLERİ', 72, sigY - 14);

  ctx.fillStyle = '#00acc1';
  ctx.fillRect(72, sigY - 6, boxW, 2);

  const sigBoxW = (boxW - 32) / 3;
  const sigBoxes = [
    {
      role: 'ARACI KURUM ONAYI',
      party: 'AkademiK İK Menajerlik Ofisi',
      status: '✓ DİJİTAL MÜHÜR ONAYLI',
      detail: 'Admin Eşleştirme Merkezi',
    },
    {
      role: 'İŞVEREN ÜNİVERSİTE ONAYI',
      party: payload.universityName,
      status: '✓ DİJİTAL İMZALANDI',
      detail: `Yetkili İK · ${payload.signedAt}`,
    },
    {
      role: 'ÖĞRETİM ELEMANI KVKK RIZASI',
      party: `${payload.candidateName}`,
      status: '✓ AÇIK RIZA & KİMLİK ONAYLI',
      detail: `Kod: ${payload.candidateAnonymousCode}`,
    },
  ];

  sigBoxes.forEach((b, idx) => {
    const bx = 72 + idx * (sigBoxW + 16);
    ctx.fillStyle = '#f5f7fa';
    ctx.fillRect(bx, sigY + 8, sigBoxW, 132);
    ctx.strokeStyle = '#00acc1';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bx, sigY + 8, sigBoxW, 132);

    ctx.fillStyle = '#475569';
    ctx.font = 'bold 12px "JetBrains Mono", monospace';
    ctx.fillText(b.role, bx + 16, sigY + 34);

    ctx.fillStyle = '#1a2b4a';
    ctx.font = 'bold 14.5px "DM Sans", sans-serif';
    const partyShort =
      b.party.length > 32 ? `${b.party.slice(0, 30)}...` : b.party;
    ctx.fillText(partyShort, bx + 16, sigY + 60);

    // Yeşil Onay Rozeti
    ctx.fillStyle = '#ECFDF5';
    ctx.fillRect(bx + 16, sigY + 74, sigBoxW - 32, 30);
    ctx.strokeStyle = '#15803D';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx + 16, sigY + 74, sigBoxW - 32, 30);

    ctx.fillStyle = '#15803D';
    ctx.font = 'bold 12.5px "JetBrains Mono", monospace';
    ctx.fillText(b.status, bx + 26, sigY + 94);

    ctx.fillStyle = '#475569';
    ctx.font = '12px "JetBrains Mono", monospace';
    ctx.fillText(b.detail, bx + 16, sigY + 126);
  });

  // Alt Bilgi (Footer & SHA-256 Doğrulama Özeti)
  ctx.fillStyle = '#1a2b4a';
  ctx.fillRect(40, height - 92, width - 80, 52);

  ctx.fillStyle = '#E0F2FE';
  ctx.font = '12.5px "JetBrains Mono", monospace';
  ctx.fillText(
    `DİJİTAL DOĞRULAMA ÖZETİ (SHA-256): ${payload.signatureHash}`,
    72,
    height - 62
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '12.5px "DM Sans", sans-serif';
  ctx.fillText(
    'AkademiK İK Platformu · Sayfa 1 / 1 · Resmi Dijital Nüsha',
    width - 72,
    height - 62
  );
  ctx.textAlign = 'left';

  return canvas;
}

/**
 * Sözleşme PDF dosyasını oluşturur, Blob URL ve önizleme görüntüsü döndürür,
 * autoDownload=true ise tarayıcıda otomatik olarak .pdf dosyasını indirir.
 */
export function generateAndDownloadContractPdf(
  payload: ContractPdfPayload,
  autoDownload = true
): { pdfBlobUrl: string; previewImageUrl: string; fileName: string } {
  const canvas = renderContractCanvas(payload);
  const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.95);
  const jpegBytes = dataUrlToUint8Array(jpegDataUrl);

  const pdfBytes = buildPdf14FromJpeg(
    jpegBytes,
    canvas.width,
    canvas.height,
    `AkademiK IK Sozlesme - ${payload.contractNo}`
  );

  const blob = new Blob([pdfBytes.buffer as ArrayBuffer], {
    type: 'application/pdf',
  });
  const pdfBlobUrl = URL.createObjectURL(blob);
  const cleanCode = payload.candidateAnonymousCode.replace(/[^a-zA-Z0-9_-]/g, '');
  const fileName = `AkademiK_IK_Sozlesme_${payload.contractNo}_${cleanCode}.pdf`;

  if (autoDownload) {
    const link = document.createElement('a');
    link.href = pdfBlobUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return {
    pdfBlobUrl,
    previewImageUrl: jpegDataUrl,
    fileName,
  };
}
