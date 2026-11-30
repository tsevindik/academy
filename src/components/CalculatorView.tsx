import React, { useState } from 'react';
import {
  ACADEMIC_FIELDS,
  ACADEMIC_TITLES,
  AcademicProfileRecord,
  AcademicTitle,
  calculateEightCriteriaMatch,
  JobPostingRecord,
  MatchWeights,
  TURKISH_CITIES,
  WORK_MODES,
  WorkMode,
} from '../lib/matchingEngine';
import { Calculator, FileCode, Layers, ShieldCheck, Sliders } from 'lucide-react';
import { EmailNotificationRecord } from '../lib/firestoreEmailTrigger';
import { MobileAppShowcaseView } from './MobileAppShowcaseView';

interface CalculatorViewProps {
  profiles: AcademicProfileRecord[];
  postings: JobPostingRecord[];
  weights?: MatchWeights;
  activeSubTab: 'simulator' | 'architecture';
  onSubTabChange: (tab: 'simulator' | 'architecture') => void;
  emailNotifications?: EmailNotificationRecord[];
  onTriggerDemoMatchRequestEmail?: (
    profile: AcademicProfileRecord,
    posting: JobPostingRecord
  ) => void;
}

export const CalculatorView: React.FC<CalculatorViewProps> = ({
  profiles,
  postings,
  weights,
  activeSubTab,
  onSubTabChange,
  emailNotifications = [],
  onTriggerDemoMatchRequestEmail,
}) => {
  // Interactive Simulator State
  const [simCandTitle, setSimCandTitle] = useState<AcademicTitle>('Doç. Dr.');
  const [simCandField, setSimCandField] = useState<string>(ACADEMIC_FIELDS[2]);
  const [simCandSpecialty, setSimCandSpecialty] = useState<string>(
    'Tedarik Zinciri Optimizasyonu, Stokastik Modelleme ve Karar Destek'
  );
  const [simCandHIndex, setSimCandHIndex] = useState<number>(17);
  const [simCandSci, setSimCandSci] = useState<number>(24);
  const [simCandCitations, setSimCandCitations] = useState<number>(1280);
  const [simCandLang, setSimCandLang] = useState<number>(88);
  const [simCandEngTeach, setSimCandEngTeach] = useState<boolean>(true);
  const [simCandMode, setSimCandMode] = useState<WorkMode>('Tam Zamanlı');
  const [simCandOnlineHours, setSimCandOnlineHours] = useState<number>(6);
  const [simCandCity, setSimCandCity] = useState<string>('Ankara');
  const [simCandExpectedFee, setSimCandExpectedFee] = useState<number>(85000);

  // University Requirement State (Defaulting to PROJE_DOKUMANI.md §2 example: Brüt 85.000 TL, YDS 88 -> 2.5x = 212.500 TL; 3 saat/hafta x 16 hafta / 3 = 16 saat garanti)
  const [simReqTitle, setSimReqTitle] = useState<AcademicTitle>('Doç. Dr.');
  const [simReqField, setSimReqField] = useState<string>(ACADEMIC_FIELDS[2]);
  const [simReqSpecialty, setSimReqSpecialty] = useState<string>(
    'Tedarik Zinciri Optimizasyonu, Karar Destek ve Stokastik Modelleme'
  );
  const [simReqMinH, setSimReqMinH] = useState<number>(14);
  const [simReqMinSci, setSimReqMinSci] = useState<number>(18);
  const [simReqMinLang, setSimReqMinLang] = useState<number>(85);
  const [simReqEngTeach, setSimReqEngTeach] = useState<boolean>(true);
  const [simReqMode, setSimReqMode] = useState<WorkMode>('Tam Zamanlı');
  const [simReqWeeklyHours, setSimReqWeeklyHours] = useState<number>(3);
  const [simReqSemesterWeeks, setSimReqSemesterWeeks] = useState<number>(16);
  const [simReqHourlyRate, setSimReqHourlyRate] = useState<number>(3200);
  const [simReqMonthlyBudget, setSimReqMonthlyBudget] = useState<number>(85000);
  const [simReqCity, setSimReqCity] = useState<string>('Ankara');

  const simulatedProfile: AcademicProfileRecord = {
    id: 'sim_profile',
    authorId: 'sim_user',
    anonymousCode: 'AKD-SIM-2026',
    title: simCandTitle,
    field: simCandField,
    specialty: simCandSpecialty,
    hIndex: simCandHIndex,
    sciPublications: simCandSci,
    citations: simCandCitations,
    languageScore: simCandLang,
    englishTeaching: simCandEngTeach,
    workModes: [simCandMode, 'Online Ders'],
    guaranteedOnlineHours: simCandOnlineHours,
    city: simCandCity,
    expectedMonthlyFee: simCandExpectedFee,
    kvkkStatus: 'masked',
    visibility: 'public',
  };

  const simulatedPosting: JobPostingRecord = {
    id: 'sim_posting',
    universityId: 'sim_uni',
    universityName: 'Simülasyon Vakıf Üniversitesi',
    department: 'Mühendislik Fakültesi',
    requiredTitle: simReqTitle,
    field: simReqField,
    specialty: simReqSpecialty,
    minHIndex: simReqMinH,
    minSciPublications: simReqMinSci,
    minLanguageScore: simReqMinLang,
    requiresEnglishTeaching: simReqEngTeach,
    workMode: simReqMode,
    guaranteedOnlineHours: simReqWeeklyHours,
    hourlyRateTl: simReqHourlyRate,
    monthlyBudgetTl: simReqMonthlyBudget,
    city: simReqCity,
    status: 'active',
  };

  const matchResult = calculateEightCriteriaMatch(
    simulatedProfile,
    simulatedPosting,
    weights,
    simReqSemesterWeeks
  );

  const loadPresetPair = (
    profile: AcademicProfileRecord,
    posting: JobPostingRecord
  ) => {
    setSimCandTitle(profile.title);
    setSimCandField(profile.field);
    setSimCandSpecialty(profile.specialty);
    setSimCandHIndex(profile.hIndex);
    setSimCandSci(profile.sciPublications);
    setSimCandCitations(profile.citations);
    setSimCandLang(profile.languageScore);
    setSimCandEngTeach(profile.englishTeaching);
    setSimCandMode(profile.workModes[0] || 'Hibrit');
    setSimCandOnlineHours(profile.guaranteedOnlineHours);
    setSimCandCity(profile.city);
    setSimCandExpectedFee(profile.expectedMonthlyFee);

    setSimReqTitle(posting.requiredTitle);
    setSimReqField(posting.field);
    setSimReqSpecialty(posting.specialty);
    setSimReqMinH(posting.minHIndex);
    setSimReqMinSci(posting.minSciPublications);
    setSimReqMinLang(posting.minLanguageScore);
    setSimReqEngTeach(posting.requiresEnglishTeaching);
    setSimReqMode(posting.workMode);
    setSimReqWeeklyHours(posting.guaranteedOnlineHours);
    setSimReqHourlyRate(posting.hourlyRateTl);
    setSimReqMonthlyBudget(posting.monthlyBudgetTl);
    setSimReqCity(posting.city);
  };

  return (
    <div className="space-y-8">
      {/* Sub-navigation bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#BAE6FD]">
        <div>
          <p className="text-xs text-[#475569]">
            Bölüm 2 & Bölüm 5 · Başarı Ücreti (2× / 2,5× Brüt Maaş) · Garanti Saat = (Haftalık × Dönem) ÷ 3
          </p>
          <h2 className="text-2xl font-bold text-[#1a2b4a] mt-1 font-display">
            8 Kriterli YZ Simülatörü, Başarı Ücreti ve Paket Mimarisi
          </h2>
        </div>
        <div className="flex items-center gap-1 p-1 bg-white border border-[#BAE6FD] rounded-lg">
          <button
            type="button"
            onClick={() => onSubTabChange('simulator')}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeSubTab === 'simulator'
                ? 'bg-[#1565c0] text-[#00acc1] font-semibold'
                : 'text-[#1a2b4a] hover:bg-[#f5f7fa]'
            }`}
          >
            8 Kriter & Ücret Hesaplayıcı
          </button>
          <button
            type="button"
            onClick={() => onSubTabChange('architecture')}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeSubTab === 'architecture'
                ? 'bg-[#1565c0] text-[#00acc1] font-semibold'
                : 'text-[#1a2b4a] hover:bg-[#f5f7fa]'
            }`}
          >
            Proje Paketi & Flutter/Docker Mimarisi
          </button>
        </div>
      </div>

      {activeSubTab === 'simulator' ? (
        <div className="space-y-8">
          {/* Quick Presets */}
          {profiles.length > 0 && postings.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-[#BAE6FD] rounded-xl p-4">
              <div className="text-xs text-[#475569]">
                <span className="font-semibold text-[#1a2b4a]">
                  Hızlı Senaryo Yükle:
                </span>{' '}
                Dokümandaki örnek hesaplamaları veya canlı aday-ilan çiftlerini tek tıkla test edin.
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {profiles.slice(0, 3).map((prof, idx) => {
                  const post = postings[idx % postings.length];
                  return (
                    <button
                      key={prof.id}
                      type="button"
                      onClick={() => loadPresetPair(prof, post)}
                      className="px-3 py-1.5 text-xs font-medium text-[#1a2b4a] bg-[#f5f7fa] hover:bg-[#BAE6FD] border border-[#BAE6FD] rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      {prof.anonymousCode} × {post.requiredTitle}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Dual Parameter Configuration Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Candidate Parameters */}
            <div className="lg:col-span-4 bg-white border border-[#BAE6FD] rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[#BAE6FD] pb-3">
                <div>
                  <span className="text-xs text-[#475569]">Aday Parametreleri</span>
                  <h3 className="text-base font-bold text-[#1a2b4a] font-display">
                    Anonim Akademisyen Profili
                  </h3>
                </div>
                <Sliders className="w-4 h-4 text-[#1565c0]" />
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-medium text-[#1a2b4a] mb-1">
                    Akademik Unvan (%15)
                  </label>
                  <select
                    value={simCandTitle}
                    onChange={(e) => setSimCandTitle(e.target.value as AcademicTitle)}
                    className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg"
                  >
                    {ACADEMIC_TITLES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-[#1a2b4a] mb-1">
                    Bilim Alanı & Uzmanlık (%20)
                  </label>
                  <select
                    value={simCandField}
                    onChange={(e) => setSimCandField(e.target.value)}
                    className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg"
                  >
                    {ACADEMIC_FIELDS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-[#1a2b4a] mb-1">
                    Uzmanlık Anahtar Kelimeleri
                  </label>
                  <input
                    type="text"
                    value={simCandSpecialty}
                    onChange={(e) => setSimCandSpecialty(e.target.value)}
                    className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-[#1a2b4a] mb-1">
                      SCI/Q1 Yayın (%25)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={500}
                      value={simCandSci}
                      onChange={(e) => setSimCandSci(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-[#1a2b4a] mb-1">
                      H-İndeksi
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={150}
                      value={simCandHIndex}
                      onChange={(e) => setSimCandHIndex(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg font-mono tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-[#1a2b4a] mb-1">
                      YDS/YÖKDİL (%7)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={simCandLang}
                      onChange={(e) => setSimCandLang(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg font-mono tabular-nums"
                    />
                  </div>
                  <div className="flex flex-col justify-end">
                    <label className="inline-flex items-center gap-2 py-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={simCandEngTeach}
                        onChange={(e) => setSimCandEngTeach(e.target.checked)}
                        className="rounded border-slate-300"
                      />
                      <span className="font-medium text-[#1a2b4a]">
                        İngilizce Ders (IELTS 7+)
                      </span>
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-[#1a2b4a] mb-1">
                      Konum (%12)
                    </label>
                    <select
                      value={simCandCity}
                      onChange={(e) => setSimCandCity(e.target.value)}
                      className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg"
                    >
                      {TURKISH_CITIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-[#1a2b4a] mb-1">
                      Maaş Beklentisi (%10)
                    </label>
                    <input
                      type="number"
                      step={5000}
                      value={simCandExpectedFee}
                      onChange={(e) => setSimCandExpectedFee(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg font-mono tabular-nums"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Middle: University Job Posting Parameters */}
            <div className="lg:col-span-4 bg-white border border-[#BAE6FD] rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[#BAE6FD] pb-3">
                <div>
                  <span className="text-xs text-[#475569]">Üniversite Kriterleri</span>
                  <h3 className="text-base font-bold text-[#1a2b4a] font-display">
                    Kadro & Ders Saatli İstihdam
                  </h3>
                </div>
                <Calculator className="w-4 h-4 text-[#1565c0]" />
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-medium text-[#1a2b4a] mb-1">
                    Aranan Unvan
                  </label>
                  <select
                    value={simReqTitle}
                    onChange={(e) => setSimReqTitle(e.target.value as AcademicTitle)}
                    className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg"
                  >
                    {ACADEMIC_TITLES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-[#1a2b4a] mb-1">
                    İlan Bilim Alanı
                  </label>
                  <select
                    value={simReqField}
                    onChange={(e) => setSimReqField(e.target.value)}
                    className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg"
                  >
                    {ACADEMIC_FIELDS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-[#1a2b4a] mb-1">
                      Hedef SCI Yayın
                    </label>
                    <input
                      type="number"
                      value={simReqMinSci}
                      onChange={(e) => setSimReqMinSci(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-[#1a2b4a] mb-1">
                      Hedef H-İndeksi
                    </label>
                    <input
                      type="number"
                      value={simReqMinH}
                      onChange={(e) => setSimReqMinH(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg font-mono tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-[#1a2b4a] mb-1">
                      Asgari YDS (≥85 → 2,5x)
                    </label>
                    <input
                      type="number"
                      value={simReqMinLang}
                      onChange={(e) => setSimReqMinLang(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg font-mono tabular-nums"
                    />
                  </div>
                  <div className="flex flex-col justify-end">
                    <label className="inline-flex items-center gap-2 py-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={simReqEngTeach}
                        onChange={(e) => setSimReqEngTeach(e.target.checked)}
                        className="rounded border-slate-300"
                      />
                      <span className="font-medium text-[#1a2b4a]">
                        Dil Şartı Var (2,5×)
                      </span>
                    </label>
                  </div>
                </div>

                {/* Garanti Saat Formülü Girdileri: (Haftalık Saat × Dönem Haftası) ÷ 3 */}
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block font-medium text-[#1a2b4a] mb-1">
                      Haftalık Ders Saati
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={40}
                      value={simReqWeeklyHours}
                      onChange={(e) => setSimReqWeeklyHours(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-[#1a2b4a] mb-1">
                      Dönem Haftası (Örn: 16)
                    </label>
                    <input
                      type="number"
                      min={8}
                      max={20}
                      value={simReqSemesterWeeks}
                      onChange={(e) => setSimReqSemesterWeeks(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg font-mono tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-[#1a2b4a] mb-1">
                      Aylık Brüt Maaş (₺)
                    </label>
                    <input
                      type="number"
                      step={5000}
                      value={simReqMonthlyBudget}
                      onChange={(e) => setSimReqMonthlyBudget(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-[#1a2b4a] mb-1">
                      Saatlik Ders Ücreti (₺)
                    </label>
                    <input
                      type="number"
                      step={250}
                      value={simReqHourlyRate}
                      onChange={(e) => setSimReqHourlyRate(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg font-mono tabular-nums"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Right: 8-Criteria Output Breakdown & Exact PROJE_DOKUMANI Formulas */}
            <div className="lg:col-span-4 bg-white border border-[#BAE6FD] rounded-xl p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-[#BAE6FD] pb-4">
                <div>
                  <span className="text-xs text-[#475569]">8 Kriterli Algoritma Sonucu</span>
                  <h3 className="text-lg font-bold text-[#1a2b4a] mt-0.5 font-display">
                    {matchResult.gradeLabel}
                  </h3>
                </div>
                <div className="text-right">
                  <div className="text-3xl font-bold font-mono tabular-nums text-[#1a2b4a]">
                    %{matchResult.totalScore}
                  </div>
                  <div className="text-xs text-[#475569]">100 Puan Üzerinden</div>
                </div>
              </div>

              {/* 8 Criteria Progress Bars */}
              <div className="space-y-2.5">
                {matchResult.breakdown.map((item) => {
                  const pct =
                    item.weight > 0
                      ? Math.round((item.earned / item.weight) * 100)
                      : 0;
                  return (
                    <div key={item.key} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#1a2b4a]">
                          {item.label}
                        </span>
                        <span className="font-mono tabular-nums font-bold text-[#1a2b4a]">
                          {item.earned} / {item.weight}
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-[#f5f7fa] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#1565c0] transition-all duration-150"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* PROJE_DOKUMANI.md §2 Financial Formulas */}
              <div className="pt-4 border-t border-[#BAE6FD] space-y-3">
                <h4 className="text-xs font-bold text-[#1a2b4a]">
                  1. Başarı Ücreti Hesabı (2× / 2,5× Brüt Maaş)
                </h4>
                <div className="p-3.5 bg-[#1565c0] text-white rounded-lg space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-300">Aylık Brüt Maaş:</span>
                    <span className="font-mono tabular-nums font-bold">
                      ₺{matchResult.financials.grossMonthlySalaryTl.toLocaleString('tr-TR')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-300">Uygulanan Dil Çarpanı:</span>
                    <span className="font-mono tabular-nums font-bold text-[#E0F2FE]">
                      {matchResult.financials.successFeeMultiplier}× Brüt Maaş
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-1.5 border-t border-[#00acc1]/40">
                    <span className="font-semibold text-[#E0F2FE]">
                      Toplam Başarı Ücreti:
                    </span>
                    <span className="font-mono tabular-nums text-base font-bold text-[#15803D]">
                      ₺{matchResult.financials.placementSuccessFeeTl.toLocaleString('tr-TR')}
                    </span>
                  </div>
                </div>

                <h4 className="text-xs font-bold text-[#1a2b4a] pt-1">
                  2. Ders Saatli İstihdam — Garanti Saat Formülü
                </h4>
                <div className="p-3.5 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg space-y-1.5 text-xs">
                  <div className="text-[11px] font-mono text-[#475569]">
                    Formül: Garanti Saat = (Haftalık Saat × Dönem Haftası) ÷ 3
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#1a2b4a]">Toplam Dönem Ders Saati:</span>
                    <span className="font-mono tabular-nums font-semibold">
                      {matchResult.financials.weeklyHours} sa ×{' '}
                      {matchResult.financials.semesterWeeks} hf ={' '}
                      {matchResult.financials.totalSemesterHours} Saat
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#1a2b4a]">
                      Garanti Edilen Ders Saati (÷ 3):
                    </span>
                    <span className="font-mono tabular-nums font-bold text-[#15803D]">
                      {matchResult.financials.guaranteedHoursFormulaResult} Saat Garanti
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-1 border-t border-[#BAE6FD]">
                    <span className="text-[#475569]">Garanti Ücret Tutarı:</span>
                    <span className="font-mono tabular-nums font-bold text-[#1a2b4a]">
                      ₺{matchResult.financials.guaranteedLecturePaymentTl.toLocaleString('tr-TR')}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Proje Paketi & Flutter/Docker Mimari Dokümantasyonu (Bölüm 7 & 10) */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white border border-[#BAE6FD] rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#BAE6FD] pb-3">
              <div>
                <span className="text-xs text-[#475569]">Bölüm 7 & 10 · Teslim Edilen Paket</span>
                <h3 className="text-base font-bold text-[#1a2b4a] font-display">
                  AkademiK İK Klasör & Flutter Mobil Yapısı
                </h3>
              </div>
              <Layers className="w-4 h-4 text-[#1565c0]" />
            </div>

            <pre className="text-xs font-mono bg-[#1565c0] text-slate-100 p-4 rounded-lg overflow-x-auto leading-relaxed">
{`akademik_ik_paket/
├── README.md
├── docs/
│   └── PROJE_DOKUMANI.md
├── web/
│   └── akademik_ik_web.html       (~1.536 satır)
├── admin/
│   └── akademik_ik_admin.html     (~661 satır, #1565c0)
└── flutter/
    └── akademik_ik_flutter/       (~2.081 satır Dart)
        ├── pubspec.yaml
        └── lib/
            ├── main.dart          (MaterialApp, router)
            ├── constants.dart     (AppColors, AppTextStyles)
            ├── widgets/
            │   └── shared.dart    (AkademikLogo, AppBadge, StatCard)
            └── screens/
                ├── landing_screen.dart
                ├── login_screen.dart
                ├── academic_dashboard.dart
                └── university_dashboard.dart`}
            </pre>
          </div>

          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white border border-[#BAE6FD] rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[#BAE6FD] pb-3">
                <div>
                  <span className="text-xs text-[#475569]">Bölüm 10 · Flutter Mobil App</span>
                  <h3 className="text-base font-bold text-[#1a2b4a] font-display">
                    Flutter Paylaşılan Bileşenler & pubspec.yaml Bağımlılıkları
                  </h3>
                </div>
                <FileCode className="w-4 h-4 text-[#1565c0]" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-semibold text-[#1a2b4a] mb-2">
                    pubspec.yaml
                  </p>
                  <pre className="text-[11px] font-mono bg-[#1565c0] text-slate-100 p-3.5 rounded-lg overflow-x-auto">
{`dependencies:
  http: ^1.1.0
  shared_preferences: ^2.2.2
  file_picker: ^6.1.1
  url_launcher: ^6.2.2
  fl_chart: ^0.65.0
  google_fonts: ^6.1.0
  flutter_svg: ^2.0.7`}
                  </pre>
                </div>

                <div>
                  <p className="text-xs font-semibold text-[#1a2b4a] mb-2">
                    docker-compose.yml (PostgreSQL + API)
                  </p>
                  <pre className="text-[11px] font-mono bg-[#1565c0] text-slate-100 p-3.5 rounded-lg overflow-x-auto">
{`services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: akademik_ik
      POSTGRES_USER: akademik
  api:
    build: ./backend
    ports:
      - "3000:3000"`}
                  </pre>
                </div>
              </div>
            </div>

            <div className="bg-white border border-[#BAE6FD] rounded-xl p-6 space-y-3">
              <div className="flex items-center justify-between border-b border-[#BAE6FD] pb-3">
                <div>
                  <span className="text-xs text-[#475569]">Bölüm 3 · Yetki Matrisi</span>
                  <h3 className="text-base font-bold text-[#1a2b4a] font-display">
                    Üç Taraflı KVKK ve Admin Onay Mekanizması
                  </h3>
                </div>
                <ShieldCheck className="w-4 h-4 text-[#15803D]" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="p-3.5 bg-[#f5f7fa] rounded-lg border border-[#BAE6FD]">
                  <div className="font-bold text-[#1a2b4a]">1. Öğretim Elemanı</div>
                  <p className="text-[#475569] mt-1">
                    CV, yayın, proje, ödül girer; 6 gizlilik anahtarını yönetir ve dilediğinde
                    profilini havuzdan çeker.
                  </p>
                </div>
                <div className="p-3.5 bg-[#f5f7fa] rounded-lg border border-[#BAE6FD]">
                  <div className="font-bold text-[#1a2b4a]">2. Üniversite</div>
                  <p className="text-[#475569] mt-1">
                    Kadro talebi ekler, anonim aday havuzunu inceler, beğendiği adayı Admin’e
                    bildirir ve 2x/2,5x sözleşmeyi imzalar.
                  </p>
                </div>
                <div className="p-3.5 bg-[#f5f7fa] rounded-lg border border-[#BAE6FD]">
                  <div className="font-bold text-[#1a2b4a]">3. Admin</div>
                  <p className="text-[#475569] mt-1">
                    8 kriter ağırlığını ayarlar, aday-üniversite iletişimini onaylayarak açar,
                    sözleşme ve ödeme takibini yürütür.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-12">
            <MobileAppShowcaseView
              profiles={profiles}
              postings={postings}
              matchRequests={[]}
              emailNotifications={emailNotifications}
              onTriggerDemoMatchRequestEmail={(prof, post) =>
                onTriggerDemoMatchRequestEmail?.(prof, post)
              }
            />
          </div>
        </div>
      )}
    </div>
  );
};
