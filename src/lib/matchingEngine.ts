export type AcademicTitle =
  | 'Prof. Dr.'
  | 'Doç. Dr.'
  | 'Dr. Öğr. Üyesi'
  | 'Öğr. Gör. Dr.'
  | 'Arş. Gör. Dr.';

export type WorkMode = 'Tam Zamanlı' | 'Yarı Zamanlı' | 'Online Ders' | 'Hibrit';

export const ACADEMIC_TITLES: AcademicTitle[] = [
  'Prof. Dr.',
  'Doç. Dr.',
  'Dr. Öğr. Üyesi',
  'Öğr. Gör. Dr.',
  'Arş. Gör. Dr.',
];

export const WORK_MODES: WorkMode[] = [
  'Tam Zamanlı',
  'Yarı Zamanlı',
  'Online Ders',
  'Hibrit',
];

export const ACADEMIC_FIELDS: string[] = [
  'Bilgisayar Mühendisliği ve Yapay Zeka',
  'Elektrik-Elektronik Mühendisliği',
  'Endüstri Mühendisliği ve Yöneylem',
  'Mekatronik ve Robotik Mühendisliği',
  'Petrol ve Doğalgaz Mühendisliği',
  'Tıp ve Klinik Bilimler',
  'Hukuk ve Bilişim Hukuku',
  'İktisat, Finans ve Ekonometri',
  'İşletme ve Yönetim Bilişim Sistemleri',
  'Mimarlık ve Şehir Planlama',
];

export const TURKISH_CITIES: string[] = [
  'İstanbul',
  'Ankara',
  'İzmir',
  'Bursa',
  'Antalya',
  'Eskişehir',
  'Kocaeli',
  'Kayseri',
  'Konya',
  'Uzaktan / Online',
];

// Blueprint Validation Constants (Synchronized with firebase-blueprint.json & firestore.rules)
export const BLUEPRINT_LIMITS = {
  ID_REGEX: /^[a-zA-Z0-9_\-]+$/,
  ID_MAX_LEN: 128,
  ANON_CODE_MIN_LEN: 3,
  ANON_CODE_MAX_LEN: 32,
  FIELD_MIN_LEN: 2,
  FIELD_MAX_LEN: 120,
  SPECIALTY_MIN_LEN: 2,
  SPECIALTY_MAX_LEN: 200,
  CITY_MIN_LEN: 2,
  CITY_MAX_LEN: 80,
  NAME_MIN_LEN: 2,
  NAME_MAX_LEN: 140,
  INSTITUTION_MAX_LEN: 160,
  ORCID_MAX_LEN: 40,
  H_INDEX_MAX: 300,
  SCI_PUB_MAX: 1000,
  CITATIONS_MAX: 200000,
  LANG_SCORE_MAX: 100,
  ONLINE_HOURS_MAX: 40,
  HOURLY_RATE_MAX: 50000,
  MONTHLY_FEE_MAX: 1000000,
};

export interface AcademicProfileRecord {
  id: string;
  authorId: string;
  anonymousCode: string;
  title: AcademicTitle;
  field: string;
  specialty: string;
  hIndex: number;
  sciPublications: number;
  citations: number;
  languageScore: number;
  englishTeaching: boolean;
  workModes: WorkMode[];
  guaranteedOnlineHours: number;
  city: string;
  expectedMonthlyFee: number;
  kvkkStatus: 'masked' | 'open_to_verified';
  visibility: 'public' | 'private';
  isUrgent?: boolean;
  poolStatus?: 'Active' | 'Inactive';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AcademicPrivateInfoRecord {
  authorId: string;
  fullName: string;
  email: string;
  phone: string;
  currentInstitution: string;
  orcidId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface JobPostingRecord {
  id: string;
  universityId: string;
  universityName: string;
  department: string;
  requiredTitle: AcademicTitle;
  field: string;
  specialty: string;
  minHIndex: number;
  minSciPublications: number;
  minLanguageScore: number;
  requiresEnglishTeaching: boolean;
  workMode: WorkMode;
  guaranteedOnlineHours: number;
  hourlyRateTl: number;
  monthlyBudgetTl: number;
  city: string;
  status: 'active' | 'closed';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MatchRequestRecord {
  id: string;
  postingId: string;
  profileId: string;
  universityId: string;
  academicUserId: string;
  universityName: string;
  anonymousCode: string;
  positionTitle: string;
  matchScore: number;
  successFeeTl: number;
  guaranteedOnlineTotalTl: number;
  status: 'pending_kvkk' | 'approved' | 'rejected' | 'contracted';
  revealedName: string;
  revealedContact: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

/**
 * Section 5 of PROJE_DOKUMANI.md:
 * 8 Kriterli Ağırlıklı Skor Sistemi
 * Yayın Puanı: %25, Uzmanlık Uyumu: %20, Unvan: %15, Konum: %12,
 * Maaş Uyumu: %10, Çalışma Koşulları: %8, Dil Yetkinliği: %7, Deneyim: %3
 */
export interface MatchWeights {
  publications: number; // %25
  discipline: number;   // %20
  title: number;        // %15
  location: number;     // %12
  salary: number;       // %10
  conditions: number;   // %8
  language: number;     // %7
  experience: number;   // %3
}

export const DEFAULT_MATCH_WEIGHTS: MatchWeights = {
  publications: 25,
  discipline: 20,
  title: 15,
  location: 12,
  salary: 10,
  conditions: 8,
  language: 7,
  experience: 3,
};

export interface CriterionBreakdown {
  key: keyof MatchWeights;
  label: string;
  weight: number;
  earned: number;
  rawRatio: number; // 0 to 1
  detail: string;
}

export interface EightCriteriaMatchResult {
  totalScore: number;
  gradeLabel: 'Çok Yüksek Uyum' | 'Yüksek Uyum' | 'Orta Uyum' | 'Kısmi Uyum';
  breakdown: CriterionBreakdown[];
  financials: {
    semesterWeeks: number;
    weeklyHours: number;
    totalSemesterHours: number;
    guaranteedHoursFormulaResult: number; // (Haftalık Saat × Dönem Haftası) ÷ 3
    guaranteedLecturePaymentTl: number;
    grossMonthlySalaryTl: number;
    successFeeMultiplier: 2.0 | 2.5;
    placementSuccessFeeTl: number; // 2x or 2.5x Brüt Maaş
  };
}

const TITLE_RANK: Record<AcademicTitle, number> = {
  'Prof. Dr.': 5,
  'Doç. Dr.': 4,
  'Dr. Öğr. Üyesi': 3,
  'Öğr. Gör. Dr.': 2,
  'Arş. Gör. Dr.': 1,
};

/**
 * PROJE_DOKUMANI.md Bölüm 2 & Bölüm 5:
 * - 8 Kriterli YZ Eşleştirme Algoritması (%25 Yayın, %20 Uzmanlık, %15 Unvan, %12 Konum, %10 Maaş, %8 Çalışma Koşulları, %7 Dil, %3 Deneyim)
 * - Başarı Ücreti: Dil şartı yok -> 2 × Brüt Maaş; YDS >= 85 / TOEFL >= 90 / IELTS 7.0+ / Akıcı İngilizce -> 2,5 × Brüt Maaş
 * - Ders Saatli İstihdam Garanti Saat Formülü: Garanti Saat = (Haftalık Saat × Dönem Haftası) ÷ 3
 */
export function calculateEightCriteriaMatch(
  profile: AcademicProfileRecord,
  posting: JobPostingRecord,
  weights: MatchWeights = DEFAULT_MATCH_WEIGHTS,
  semesterWeeks = 16
): EightCriteriaMatchResult {
  const breakdown: CriterionBreakdown[] = [];

  // 1. Yayın Puanı (Varsayılan %25)
  const reqSci = Math.max(1, posting.minSciPublications);
  const reqH = Math.max(1, posting.minHIndex);
  const sciRatio = Math.min(1, profile.sciPublications / reqSci);
  const hRatio = Math.min(1, profile.hIndex / reqH);
  const pubRaw = Math.min(1, sciRatio * 0.65 + hRatio * 0.35);
  const pubEarned = Number((pubRaw * weights.publications).toFixed(1));
  breakdown.push({
    key: 'publications',
    label: '01. Yayın Puanı (SCI/Q1 & H-İndeks)',
    weight: weights.publications,
    earned: pubEarned,
    rawRatio: pubRaw,
    detail: `${profile.sciPublications} SCI Yayın (Hedef: ${posting.minSciPublications}) · H-İndeks: ${profile.hIndex}`,
  });

  // 2. Uzmanlık Uyumu (Varsayılan %20)
  const sameField =
    profile.field.trim().toLowerCase() === posting.field.trim().toLowerCase();
  const profileTokens = profile.specialty
    .toLowerCase()
    .split(/[\s,;/-]+/)
    .filter((t) => t.length > 2);
  const postingSpecLower = posting.specialty.toLowerCase();
  const matchedKeywords = profileTokens.filter((token) =>
    postingSpecLower.includes(token)
  );
  let fieldRaw = 0.35;
  if (sameField && matchedKeywords.length >= 1) {
    fieldRaw = 1.0;
  } else if (sameField) {
    fieldRaw = 0.82;
  } else if (matchedKeywords.length >= 1) {
    fieldRaw = 0.65;
  }
  const fieldEarned = Number((fieldRaw * weights.discipline).toFixed(1));
  breakdown.push({
    key: 'discipline',
    label: '02. Uzmanlık ve Bilim Alanı Uyumu',
    weight: weights.discipline,
    earned: fieldEarned,
    rawRatio: fieldRaw,
    detail: sameField
      ? `Tam Alan Uyumu (${profile.field})`
      : `Disiplinlerarası (${profile.field})`,
  });

  // 3. Unvan Uyumu (Varsayılan %15)
  const candRank = TITLE_RANK[profile.title] || 3;
  const reqRank = TITLE_RANK[posting.requiredTitle] || 3;
  let titleRaw = 0.25;
  if (candRank === reqRank) {
    titleRaw = 1.0;
  } else if (candRank > reqRank) {
    titleRaw = 0.9;
  } else if (reqRank - candRank === 1) {
    titleRaw = 0.6;
  }
  const titleEarned = Number((titleRaw * weights.title).toFixed(1));
  breakdown.push({
    key: 'title',
    label: '03. Akademik Unvan Uyumu',
    weight: weights.title,
    earned: titleEarned,
    rawRatio: titleRaw,
    detail: `Aday: ${profile.title} · İlan: ${posting.requiredTitle}`,
  });

  // 4. Konum Uyumu (Varsayılan %12)
  let locRaw = 0.45;
  if (
    posting.workMode === 'Online Ders' ||
    posting.city === 'Uzaktan / Online' ||
    profile.city.toLowerCase() === posting.city.toLowerCase()
  ) {
    locRaw = 1.0;
  } else if (
    profile.workModes.includes('Online Ders') ||
    profile.workModes.includes('Hibrit')
  ) {
    locRaw = 0.78;
  }
  const locEarned = Number((locRaw * weights.location).toFixed(1));
  breakdown.push({
    key: 'location',
    label: '04. Konum ve Kampüs Uyumu',
    weight: weights.location,
    earned: locEarned,
    rawRatio: locRaw,
    detail: `Aday: ${profile.city} · Kampüs: ${posting.city}`,
  });

  // 5. Maaş Uyumu (Varsayılan %10)
  let salaryRaw = 0.3;
  if (posting.monthlyBudgetTl >= profile.expectedMonthlyFee) {
    salaryRaw = 1.0;
  } else {
    const gapRatio =
      (profile.expectedMonthlyFee - posting.monthlyBudgetTl) /
      Math.max(1, posting.monthlyBudgetTl);
    if (gapRatio <= 0.15) {
      salaryRaw = 0.82;
    } else if (gapRatio <= 0.3) {
      salaryRaw = 0.55;
    }
  }
  const salaryEarned = Number((salaryRaw * weights.salary).toFixed(1));
  breakdown.push({
    key: 'salary',
    label: '05. Maaş ve Bütçe Uyumu',
    weight: weights.salary,
    earned: salaryEarned,
    rawRatio: salaryRaw,
    detail: `Beklenti: ₺${profile.expectedMonthlyFee.toLocaleString('tr-TR')} · Bütçe: ₺${posting.monthlyBudgetTl.toLocaleString('tr-TR')}`,
  });

  // 6. Çalışma Koşulları (Varsayılan %8)
  let condRaw = 0.4;
  if (profile.workModes.includes(posting.workMode)) {
    condRaw =
      profile.guaranteedOnlineHours >= posting.guaranteedOnlineHours ? 1.0 : 0.85;
  } else if (profile.workModes.includes('Hibrit')) {
    condRaw = 0.75;
  }
  const condEarned = Number((condRaw * weights.conditions).toFixed(1));
  breakdown.push({
    key: 'conditions',
    label: '06. Çalışma Koşulları & Ders Saati',
    weight: weights.conditions,
    earned: condEarned,
    rawRatio: condRaw,
    detail: `${profile.workModes.join(', ')} · Haftalık ${profile.guaranteedOnlineHours} Saat`,
  });

  // 7. Dil Yetkinliği (Varsayılan %7)
  let langRaw = 0.3;
  const langScoreOk = profile.languageScore >= posting.minLanguageScore;
  const engTeachOk = !posting.requiresEnglishTeaching || profile.englishTeaching;
  if (langScoreOk && engTeachOk) {
    langRaw = 1.0;
  } else if (langScoreOk || engTeachOk) {
    langRaw = 0.65;
  }
  const langEarned = Number((langRaw * weights.language).toFixed(1));
  breakdown.push({
    key: 'language',
    label: '07. Dil Yetkinliği (YDS/IELTS/TOEFL)',
    weight: weights.language,
    earned: langEarned,
    rawRatio: langRaw,
    detail: `YDS/YÖKDİL: ${profile.languageScore} (Şart: ${posting.minLanguageScore}) · İngilizce Ders: ${
      profile.englishTeaching ? 'Var' : 'Yok'
    }`,
  });

  // 8. Deneyim (Varsayılan %3)
  // Deneyim skoru ünvan kademesi ve atıf derinliğinden hesaplanır
  const estimatedYears = Math.min(25, candRank * 4 + Math.round(profile.hIndex / 3));
  const expRaw = Math.min(1.0, Math.max(0.5, estimatedYears / 15));
  const expEarned = Number((expRaw * weights.experience).toFixed(1));
  breakdown.push({
    key: 'experience',
    label: '08. Akademik & İdari Deneyim',
    weight: weights.experience,
    earned: expEarned,
    rawRatio: expRaw,
    detail: `Tahmini Kıdem: ~${estimatedYears} Yıl · ${profile.citations.toLocaleString('tr-TR')} Atıf`,
  });

  const totalScore = Math.min(
    100,
    Math.round(breakdown.reduce((acc, item) => acc + item.earned, 0))
  );

  let gradeLabel: EightCriteriaMatchResult['gradeLabel'] = 'Kısmi Uyum';
  if (totalScore >= 85) {
    gradeLabel = 'Çok Yüksek Uyum';
  } else if (totalScore >= 72) {
    gradeLabel = 'Yüksek Uyum';
  } else if (totalScore >= 58) {
    gradeLabel = 'Orta Uyum';
  }

  // PROJE_DOKUMANI.md Bölüm 2:
  // 1) Ders Saatli İstihdam Garanti Saat Formülü:
  // Garanti Saat = (Haftalık Saat × Dönem Haftası) ÷ 3
  const weeklyHours = Math.max(1, posting.guaranteedOnlineHours || 3);
  const totalSemesterHours = weeklyHours * semesterWeeks;
  const guaranteedHoursFormulaResult = Math.round(
    (weeklyHours * semesterWeeks) / 3
  );
  const guaranteedLecturePaymentTl =
    guaranteedHoursFormulaResult * posting.hourlyRateTl;

  // 2) Başarı Ücreti Kuralları:
  // Dil şartı yok -> 2 × Brüt Maaş
  // YDS >= 85 veya TOEFL >= 90 veya IELTS 7.0+ veya akıcı İngilizce -> 2,5 × Brüt Maaş
  const hasHighLanguageCredential =
    posting.minLanguageScore >= 85 ||
    posting.requiresEnglishTeaching ||
    profile.languageScore >= 85 ||
    profile.englishTeaching;

  const successFeeMultiplier: 2.0 | 2.5 = hasHighLanguageCredential ? 2.5 : 2.0;
  const grossMonthlySalaryTl = posting.monthlyBudgetTl;
  const placementSuccessFeeTl = Math.round(
    grossMonthlySalaryTl * successFeeMultiplier
  );

  return {
    totalScore,
    gradeLabel,
    breakdown,
    financials: {
      semesterWeeks,
      weeklyHours,
      totalSemesterHours,
      guaranteedHoursFormulaResult,
      guaranteedLecturePaymentTl,
      grossMonthlySalaryTl,
      successFeeMultiplier,
      placementSuccessFeeTl,
    },
  };
}

export function sanitizeString(
  val: string,
  minLen: number,
  maxLen: number,
  fallback: string
): string {
  const trimmed = (val || '').trim().slice(0, maxLen);
  if (trimmed.length < minLen) {
    return fallback.slice(0, maxLen);
  }
  return trimmed;
}

export function clampNumber(val: number, min: number, max: number): number {
  if (Number.isNaN(val) || !Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, Math.round(val)));
}

export function sanitizeId(id: string): string {
  const cleaned = id
    .replace(/[^a-zA-Z0-9_\-]/g, '')
    .slice(0, BLUEPRINT_LIMITS.ID_MAX_LEN);
  return cleaned.length >= 1 ? cleaned : `id_${Date.now()}`;
}

// PROJE_DOKUMANI.md Bölüm 6: Yurt Dışı Online Ders Modülü Pozisyonları
export interface InternationalOnlinePosition {
  id: string;
  countryCode: string;
  countryName: string;
  university: string;
  field: string;
  courseTitle: string;
  monthlyCompensation: string;
  monthlyTryEquivalent: number;
  languageRequirement: string;
  multiplier: '2,5x' | '2x';
  weeklyHours: number;
  semesterWeeks: number;
  guaranteedHours: number; // (Haftalık Saat × Dönem Haftası) ÷ 3
}

export const INTERNATIONAL_ONLINE_POSITIONS: InternationalOnlinePosition[] = [
  {
    id: 'intl_qatar_01',
    countryCode: 'QA',
    countryName: 'Katar',
    university: 'Qatar Foundation University',
    field: 'YZ & Veri Bilimi',
    courseTitle: 'Deep Learning & Large Language Models (Graduate Online)',
    monthlyCompensation: '$4.200 / ay',
    monthlyTryEquivalent: 147000,
    languageRequirement: 'IELTS 7.0+ (Akıcı İngilizce)',
    multiplier: '2,5x',
    weeklyHours: 6,
    semesterWeeks: 16,
    guaranteedHours: 32, // (6 * 16) / 3 = 32 saat garanti
  },
  {
    id: 'intl_uae_02',
    countryCode: 'AE',
    countryName: 'BAE',
    university: 'Khalifa University',
    field: 'Elektrik-Elektronik Mühendisliği',
    courseTitle: 'Power Electronics & Smart Grid Control Systems',
    monthlyCompensation: '$5.800 / ay',
    monthlyTryEquivalent: 203000,
    languageRequirement: 'TOEFL 100+ / CELTA',
    multiplier: '2,5x',
    weeklyHours: 6,
    semesterWeeks: 15,
    guaranteedHours: 30, // (6 * 15) / 3 = 30 saat garanti
  },
  {
    id: 'intl_sa_03',
    countryCode: 'SA',
    countryName: 'Suudi Arabistan',
    university: 'KFUPM (King Fahd University)',
    field: 'Petrol ve Doğalgaz Mühendisliği',
    courseTitle: 'Reservoir Simulation & Enhanced Energy Recovery',
    monthlyCompensation: '$6.200 / ay',
    monthlyTryEquivalent: 217000,
    languageRequirement: 'IELTS 6.5+ (Akıcı İngilizce)',
    multiplier: '2,5x',
    weeklyHours: 9,
    semesterWeeks: 16,
    guaranteedHours: 48, // (9 * 16) / 3 = 48 saat garanti
  },
  {
    id: 'intl_de_04',
    countryCode: 'DE',
    countryName: 'Almanya',
    university: 'TU Berlin (Ortak Lisansüstü Programı)',
    field: 'Mekatronik ve Robotik Mühendisliği',
    courseTitle: 'Autonomous Robotics & Cyber-Physical Mechatronics',
    monthlyCompensation: '€4.800 / ay',
    monthlyTryEquivalent: 178000,
    languageRequirement: 'YDS 85+ / İngilizce Eğitim',
    multiplier: '2,5x',
    weeklyHours: 3,
    semesterWeeks: 16,
    guaranteedHours: 16, // (3 * 16) / 3 = 16 saat garanti (Doküman Örneği)
  },
];

// Akademisyen CV Alt Modülleri: Yayınlar, Projeler & Tezler, Ödüller & Sertifikalar
export interface AcademicPublicationItem {
  id: string;
  indexType: 'SCI/SCIE' | 'Scopus' | 'ESCI' | 'Ulusal (TR Dizin)' | 'Konferans';
  quartile: 'Q1' | 'Q2' | 'Q3' | 'Q4' | '-';
  title: string;
  journal: string;
  year: number;
  citations: number;
}

export interface AcademicProjectThesisItem {
  id: string;
  category: 'TÜBİTAK 1001' | 'AB Horizon Europe' | 'BAP' | 'Doktora Tez Danışmanlığı' | 'Yüksek Lisans Tez Danışmanlığı';
  title: string;
  role: string;
  yearRange: string;
  status: 'Tamamlandı' | 'Devam Ediyor';
}

export interface AcademicAwardCertItem {
  id: string;
  group: 'Ödül' | 'Sertifika (Dil & Pedagoji)' | 'Akademik Üyelik';
  title: string;
  issuer: string;
  year: number;
}

export const INITIAL_PUBLICATIONS: AcademicPublicationItem[] = [
  {
    id: 'pub_1',
    indexType: 'SCI/SCIE',
    quartile: 'Q1',
    title: 'Privacy-Preserving Federated Learning for Clinical Decision Support Systems',
    journal: 'IEEE Transactions on Neural Networks and Learning Systems',
    year: 2026,
    citations: 142,
  },
  {
    id: 'pub_2',
    indexType: 'SCI/SCIE',
    quartile: 'Q1',
    title: 'Multi-Objective Academic Resource Allocation via Stochastic Optimization',
    journal: 'European Journal of Operational Research',
    year: 2025,
    citations: 98,
  },
  {
    id: 'pub_3',
    indexType: 'Scopus',
    quartile: 'Q2',
    title: 'Explainable Transformer Architectures in Higher Education Analytics',
    journal: 'Computers & Education: Artificial Intelligence',
    year: 2025,
    citations: 64,
  },
  {
    id: 'pub_4',
    indexType: 'Ulusal (TR Dizin)',
    quartile: '-',
    title: 'Yükseköğretimde KVKK Uyumlu Anonim Akademik İK Eşleştirme Modelleri',
    journal: 'Bilişim Hukuku ve Yönetim Araştırmaları Dergisi',
    year: 2026,
    citations: 19,
  },
];

export const INITIAL_PROJECTS_THESES: AcademicProjectThesisItem[] = [
  {
    id: 'prj_1',
    category: 'TÜBİTAK 1001',
    title: 'Büyük Dil Modellerinde Türkçe Akademik Metin Madenciliği ve Semantik Eşleştirme',
    role: 'Proje Yürütücüsü',
    yearRange: '2024 - 2026',
    status: 'Devam Ediyor',
  },
  {
    id: 'prj_2',
    category: 'AB Horizon Europe',
    title: 'Cross-Border Digital Higher Education & Faculty Mobility Consortium',
    role: 'Araştırmacı / WP Lideri',
    yearRange: '2023 - 2026',
    status: 'Tamamlandı',
  },
  {
    id: 'ths_1',
    category: 'Doktora Tez Danışmanlığı',
    title: 'Dağıtık Bulut Mimarilerinde Sıfır Güven (Zero-Trust) Veri İzolasyonu',
    role: 'Tez Danışmanı',
    yearRange: '2022 - 2026',
    status: 'Tamamlandı',
  },
];

export const INITIAL_AWARDS_CERTS: AcademicAwardCertItem[] = [
  {
    id: 'awd_1',
    group: 'Sertifika (Dil & Pedagoji)',
    title: 'Cambridge CELTA (Certificate in Teaching English to Speakers of Other Languages)',
    issuer: 'Cambridge Assessment English',
    year: 2023,
  },
  {
    id: 'awd_2',
    group: 'Ödül',
    title: 'TÜBİTAK Teşvik Ödülü — Mühendislik ve Yapay Zeka Bilimleri',
    issuer: 'TÜBİTAK',
    year: 2025,
  },
  {
    id: 'awd_3',
    group: 'Akademik Üyelik',
    title: 'IEEE Senior Member — Computational Intelligence Society',
    issuer: 'IEEE',
    year: 2024,
  },
];

export const INITIAL_DEMO_PROFILES: AcademicProfileRecord[] = [
  {
    id: 'demo_prof_ai_01',
    authorId: 'demo_system_uid',
    anonymousCode: 'AKD-2026-8412',
    title: 'Prof. Dr.',
    field: 'Bilgisayar Mühendisliği ve Yapay Zeka',
    specialty: 'Derin Öğrenme, Büyük Dil Modelleri, Dağıtık Sistemler, Doğal Dil İşleme',
    hIndex: 28,
    sciPublications: 42,
    citations: 3450,
    languageScore: 95,
    englishTeaching: true,
    workModes: ['Tam Zamanlı', 'Online Ders', 'Hibrit'],
    guaranteedOnlineHours: 12,
    city: 'İstanbul',
    expectedMonthlyFee: 120000,
    kvkkStatus: 'masked',
    visibility: 'public',
  },
  {
    id: 'demo_doc_ind_02',
    authorId: 'demo_system_uid',
    anonymousCode: 'AKD-2026-5190',
    title: 'Doç. Dr.',
    field: 'Endüstri Mühendisliği ve Yöneylem',
    specialty: 'Tedarik Zinciri Optimizasyonu, Stokastik Modelleme, Karar Destek Sistemleri',
    hIndex: 17,
    sciPublications: 24,
    citations: 1280,
    languageScore: 88,
    englishTeaching: true,
    workModes: ['Yarı Zamanlı', 'Online Ders', 'Hibrit'],
    guaranteedOnlineHours: 9,
    city: 'Ankara',
    expectedMonthlyFee: 85000,
    kvkkStatus: 'masked',
    visibility: 'public',
  },
  {
    id: 'demo_dr_mech_03',
    authorId: 'demo_system_uid',
    anonymousCode: 'AKD-2026-3074',
    title: 'Dr. Öğr. Üyesi',
    field: 'Mekatronik ve Robotik Mühendisliği',
    specialty: 'Otonom Robotik, Siber-Fiziksel Sistemler, Gömülü Kontrol ve Sensör Füzyonu',
    hIndex: 14,
    sciPublications: 19,
    citations: 740,
    languageScore: 91,
    englishTeaching: true,
    workModes: ['Online Ders', 'Hibrit'],
    guaranteedOnlineHours: 6,
    city: 'İzmir',
    expectedMonthlyFee: 82000,
    kvkkStatus: 'masked',
    visibility: 'public',
  },
  {
    id: 'demo_prof_ee_04',
    authorId: 'demo_system_uid',
    anonymousCode: 'AKD-2026-9621',
    title: 'Prof. Dr.',
    field: 'Elektrik-Elektronik Mühendisliği',
    specialty: 'Güç Elektroniği, Akıllı Şebekeler, Yenilenebilir Enerji Kontrol Sistemleri',
    hIndex: 25,
    sciPublications: 38,
    citations: 2690,
    languageScore: 96,
    englishTeaching: true,
    workModes: ['Tam Zamanlı', 'Online Ders'],
    guaranteedOnlineHours: 9,
    city: 'İstanbul',
    expectedMonthlyFee: 135000,
    kvkkStatus: 'masked',
    visibility: 'public',
  },
];

export const INITIAL_DEMO_POSTINGS: JobPostingRecord[] = [
  {
    id: 'demo_post_01',
    universityId: 'demo_uni_uid',
    universityName: 'Boğaziçi Teknoloji ve Araştırma Üniversitesi (Vakıf)',
    department: 'Mühendislik Fakültesi · Yapay Zeka Mühendisliği',
    requiredTitle: 'Prof. Dr.',
    field: 'Bilgisayar Mühendisliği ve Yapay Zeka',
    specialty: 'Derin Öğrenme, Büyük Dil Modelleri ve Dağıtık Yapay Zeka Mimari Tasarımı',
    minHIndex: 20,
    minSciPublications: 30,
    minLanguageScore: 85,
    requiresEnglishTeaching: true,
    workMode: 'Hibrit',
    guaranteedOnlineHours: 6,
    hourlyRateTl: 3200,
    monthlyBudgetTl: 125000,
    city: 'İstanbul',
    status: 'active',
  },
  {
    id: 'demo_post_02',
    universityId: 'demo_uni_uid',
    universityName: 'Başkent İnovasyon ve Mühendislik Üniversitesi',
    department: 'Mühendislik Fakültesi · Endüstri Mühendisliği',
    requiredTitle: 'Doç. Dr.',
    field: 'Endüstri Mühendisliği ve Yöneylem',
    specialty: 'Tedarik Zinciri Optimizasyonu, Karar Destek ve Stokastik Modelleme',
    minHIndex: 14,
    minSciPublications: 18,
    minLanguageScore: 85,
    requiresEnglishTeaching: true,
    workMode: 'Tam Zamanlı',
    guaranteedOnlineHours: 3,
    hourlyRateTl: 2800,
    monthlyBudgetTl: 85000, // Doküman Örneği: ₺85.000 × 2,5 = ₺212.500 Başarı Ücreti
    city: 'Ankara',
    status: 'active',
  },
  {
    id: 'demo_post_03',
    universityId: 'demo_uni_uid',
    universityName: 'TU Berlin & Ege Ortak Lisansüstü Programı',
    department: 'Fen Bilimleri Enstitüsü · Mekatronik ve Robotik',
    requiredTitle: 'Dr. Öğr. Üyesi',
    field: 'Mekatronik ve Robotik Mühendisliği',
    specialty: 'Otonom Robotik, Siber-Fiziksel Sistemler ve İngilizce Online Ders',
    minHIndex: 10,
    minSciPublications: 12,
    minLanguageScore: 85,
    requiresEnglishTeaching: true,
    workMode: 'Online Ders',
    guaranteedOnlineHours: 3, // Doküman Örneği: 3 saat/hafta × 16 hafta ÷ 3 = 16 saat garanti
    hourlyRateTl: 3500,
    monthlyBudgetTl: 85000,
    city: 'İzmir',
    status: 'active',
  },
];
