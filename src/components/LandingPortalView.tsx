import React, { useState } from 'react';
import {
  ACADEMIC_FIELDS,
  ACADEMIC_TITLES,
  AcademicProfileRecord,
  AcademicTitle,
  JobPostingRecord,
  TURKISH_CITIES,
} from '../lib/matchingEngine';
import {
  ArrowRight,
  Award,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  Globe,
  GraduationCap,
  KeyRound,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { AkademikIkLogo } from './AkademikIkLogo';

export interface SymposiumItem {
  id: string;
  title: string;
  organizer: string;
  date: string;
  city: string;
}

export interface JournalItem {
  id: string;
  title: string;
  indexInfo: string;
  issue: string;
  callDeadline: string;
}

export type UnifiedAuthRole = 'academic' | 'university' | 'admin';

interface LandingPortalViewProps {
  profilesCount: number;
  postingsCount: number;
  matchesCount: number;
  profiles: AcademicProfileRecord[];
  postings: JobPostingRecord[];
  partnerUniversities: string[];
  symposiums: SymposiumItem[];
  journals: JournalItem[];
  isSignedIn: boolean;
  isBusy: boolean;
  onUnifiedLogin: (email: string, password?: string) => void;
  onGoogleLogin: () => void;
  onCompleteWizardAcademic: (data: {
    fullName: string;
    email: string;
    phone: string;
    institution: string;
    title: AcademicTitle;
    field: string;
    specialty: string;
    city: string;
  }) => Promise<void>;
  onCompleteWizardUniversity: (data: {
    universityName: string;
    department: string;
    requiredTitle: AcademicTitle;
    field: string;
    city: string;
  }) => Promise<void>;
}

export const LandingPortalView: React.FC<LandingPortalViewProps> = ({
  profilesCount,
  postingsCount,
  partnerUniversities,
  symposiums,
  journals,
  isBusy,
  onUnifiedLogin,
  onGoogleLogin,
  onCompleteWizardAcademic,
  onCompleteWizardUniversity,
}) => {
  // Unified Single Login State ("herkez bir yerden login olur")
  const [loginEmail, setLoginEmail] = useState<string>('');
  const [loginPassword, setLoginPassword] = useState<string>('');
  const [loginError, setLoginError] = useState<string | null>(null);

  // Registration Application Wizard State
  const [wizardOpen, setWizardOpen] = useState<boolean>(false);
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3 | 4>(1);
  const [univMode, setUnivMode] = useState<boolean>(false);

  // Registration Fields (Basic non-sensitive public registration info only)
  const [wizName, setWizName] = useState<string>('');
  const [wizEmail, setWizEmail] = useState<string>('');
  const [wizPhone, setWizPhone] = useState<string>('');
  const [wizInstitution, setWizInstitution] = useState<string>('');
  const [wizDepartment, setWizDepartment] = useState<string>('');
  const [wizTitle, setWizTitle] = useState<AcademicTitle>('Doç. Dr.');
  const [wizField, setWizField] = useState<string>(ACADEMIC_FIELDS[0]);
  const [wizSpecialty, setWizSpecialty] = useState<string>('');
  const [wizCity, setWizCity] = useState<string>('İstanbul');
  const [wizKvkkAccepted, setWizKvkkAccepted] = useState<boolean>(true);

  const handleLoginFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = loginEmail.trim();
    if (!trimmed) {
      setLoginError('Lütfen kurumsal veya akademik e-posta adresinizi girin.');
      return;
    }
    setLoginError(null);
    onUnifiedLogin(trimmed, loginPassword);
  };

  const handleWizardSubmit = async () => {
    if (!wizKvkkAccepted) return;
    if (univMode) {
      await onCompleteWizardUniversity({
        universityName: wizInstitution || 'Yükseköğretim Kurumu',
        department: wizDepartment || 'Mühendislik Fakültesi',
        requiredTitle: wizTitle,
        field: wizField,
        city: wizCity,
      });
      setWizardOpen(false);
    } else {
      await onCompleteWizardAcademic({
        fullName: wizName || 'Akademisyen Üye',
        email: wizEmail || 'akademik@edu.tr',
        phone: wizPhone || '+90 532 000 00 00',
        institution: wizInstitution || 'Araştırma Üniversitesi',
        title: wizTitle,
        field: wizField,
        specialty: wizSpecialty || 'Yapay Zeka ve Veri Bilimi',
        city: wizCity,
      });
      setWizardOpen(false);
    }
  };

  return (
    <div className="space-y-12">
      {/* HERO SECTION & TEK NOKTADAN MERKEZİ ÜYE GİRİŞİ */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Sol Kolon: Kurumsal Tanıtım (Primary #1565c0 Koyu Mavi) */}
        <div className="lg:col-span-7 bg-[#1565c0] text-white rounded-2xl p-8 sm:p-10 flex flex-col justify-between space-y-7 border border-[#00acc1]/40 shadow-md">
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/15">
              <div className="flex items-center gap-4">
                <div className="px-3.5 py-2 rounded-xl bg-[#0d47a1] border border-[#00acc1]/40 shadow-inner flex items-center justify-center">
                  <AkademikIkLogo
                    variant="emblem"
                    theme="dark"
                    className="w-32 h-18"
                  />
                </div>
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider uppercase text-[#00bcd4]">
                    <span>AKADEMİK İNSAN KAYNAKLARI</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-blue-100">
                    <span>KVKK Güvenceli Akademik Kariyer Ağı</span>
                    <span aria-hidden="true" className="text-[#00bcd4]">
                      ·
                    </span>
                    <span>Yükseköğretim Kadro Çözümleri</span>
                  </div>
                </div>
              </div>
              <div className="hidden xl:flex items-center justify-center px-3 py-1.5 rounded-xl bg-white border border-blue-100">
                <AkademikIkLogo
                  variant="stacked"
                  theme="light"
                  className="w-28 h-16"
                />
              </div>
            </div>

            {/* Hero Başlığı: 48px+ (lg:text-[50px]) */}
            <h1 className="text-3xl sm:text-5xl lg:text-[50px] font-extrabold text-white tracking-tight leading-[1.14] font-display">
              Akademik Kariyer ve Yükseköğretim Kadro Süreçlerinde Güvenli Köprü
            </h1>

            <p className="text-base sm:text-lg text-blue-50/95 leading-relaxed max-w-2xl">
              Öğretim üyeleri ve araştırmacılar mevcut kurumları ile kimlik bilgileri{' '}
              <strong className="text-[#00bcd4] font-bold">tamamen gizli kalarak</strong> akademik
              yetkinlik profillerini oluşturur; üniversiteler ise ihtiyaç duydukları
              akademik kadrolar için yalnızca adayın açık rızasıyla güvenli şekilde
              iletişime geçer.
            </p>

            {/* Hero Altındaki 3 Özellik Kartı (KVKK, Ücretsiz, Küresel) — Artırılmış Padding (p-6) ve Gap (gap-5) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-2 text-xs">
              <div className="p-5 sm:p-6 rounded-2xl bg-[#0d47a1]/85 border border-[#00acc1]/40 space-y-2.5 shadow-sm">
                <div className="font-bold text-sm text-[#00bcd4] flex items-center gap-2">
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>KVKK Mahremiyeti</span>
                </div>
                <p className="text-blue-50/90 text-xs leading-relaxed">
                  Adayın açık onayı olmadan isim ve iletişim bilgileri paylaşılmaz.
                </p>
              </div>
              <div className="p-5 sm:p-6 rounded-2xl bg-[#0d47a1]/85 border border-[#00acc1]/40 space-y-2.5 shadow-sm">
                <div className="font-bold text-sm text-[#00bcd4] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Adaya %100 Ücretsiz</span>
                </div>
                <p className="text-blue-50/90 text-xs leading-relaxed">
                  İŞKUR mevzuatı uyarınca öğretim elemanlarından ücret talep edilmez.
                </p>
              </div>
              <div className="p-5 sm:p-6 rounded-2xl bg-[#0d47a1]/85 border border-[#00acc1]/40 space-y-2.5 shadow-sm">
                <div className="font-bold text-sm text-[#00bcd4] flex items-center gap-2">
                  <Globe className="w-4 h-4 shrink-0" />
                  <span>Küresel Akademik Ağ</span>
                </div>
                <p className="text-blue-50/90 text-xs leading-relaxed">
                  Yurt içi kampüs ve yurt dışı ortak programlarda ders fırsatları.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3.5 pt-2">
            <button
              type="button"
              onClick={() => {
                setWizardStep(1);
                setWizardOpen((prev) => !prev);
              }}
              className="inline-flex items-center gap-2 px-6 py-3 text-xs sm:text-sm font-bold text-white bg-[#00acc1] hover:bg-[#00bcd4] rounded-xl transition-colors whitespace-nowrap shrink-0 shadow-sm cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Yeni Üyelik Başvurusu Oluştur</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <a
              href="#nasil-calisir"
              className="px-5 py-3 text-xs sm:text-sm font-semibold text-white bg-[#0d47a1] hover:bg-[#0d47a1]/80 border border-white/20 rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              Süreç Nasıl İşliyor?
            </a>
          </div>
        </div>

        {/* Sağ Kolon: TEK NOKTADAN MERKEZİ ÜYE GİRİŞİ + 🔒 SSL GÜVENLİK GÖSTERGESİ */}
        <div
          id="unified-login-card"
          className="lg:col-span-5 bg-white border border-[#d8e2ef] rounded-2xl p-7 sm:p-8 flex flex-col justify-between space-y-5 shadow-md"
        >
          <div className="space-y-2.5 border-b border-[#d8e2ef] pb-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#00acc1]">
                <KeyRound className="w-3.5 h-3.5" />
                <span>Merkezi Kimlik Doğrulama</span>
              </div>
              {/* 🔒 SSL Güvenlik Göstergesi */}
              <span
                id="login-ssl-indicator"
                data-testid="login-ssl-indicator"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-emerald-800"
              >
                <Lock className="w-3 h-3 text-[#00acc1]" />
                <span>🔒 256-Bit SSL Güvenli Giriş</span>
              </span>
            </div>
            <h2 className="text-2xl font-bold text-[#1a2b4a] font-display">
              Üye Girişi
            </h2>
            <p className="text-xs text-[#4a5d79] leading-relaxed">
              Tüm kullanıcılar tek merkezden giriş yapar. Sistem, hesabınızın
              yetki profilini otomatik tanıyarak sizi ilgili çalışma alanına
              yönlendirir.
            </p>
          </div>

          <form onSubmit={handleLoginFormSubmit} className="space-y-4 text-xs">
            <div>
              <label
                htmlFor="unified-login-email"
                className="block font-semibold text-[#1a2b4a] mb-1.5"
              >
                Kurumsal veya Akademik E-Posta Adresi
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#4a5d79] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="unified-login-email"
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="ad.soyad@universite.edu.tr"
                  className="w-full pl-10 pr-3 py-3 bg-[#f5f7fa] border border-[#d8e2ef] rounded-xl text-[#1a2b4a] focus:outline-none focus:border-[#00acc1] focus:bg-white transition-colors"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="unified-login-password"
                className="block font-semibold text-[#1a2b4a] mb-1.5"
              >
                Parola
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#4a5d79] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="unified-login-password"
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-3 py-3 bg-[#f5f7fa] border border-[#d8e2ef] rounded-xl text-[#1a2b4a] focus:outline-none focus:border-[#00acc1] focus:bg-white transition-colors"
                />
              </div>
            </div>

            {loginError && (
              <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-[#d32f2f] text-[11px] font-medium">
                {loginError}
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3 px-4 rounded-xl bg-[#00acc1] hover:bg-[#00bcd4] text-white font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors shadow-sm cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>Güvenli Giriş Yap</span>
            </button>

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#4a5d79] pt-0.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#00acc1] shrink-0" />
              <span>🔒 Uçtan Uca SSL Şifreleme & 6698 KVKK Veri Koruması Aktif</span>
            </div>
          </form>

          <div className="space-y-3 pt-1">
            <div className="relative flex items-center justify-center">
              <div className="border-t border-[#d8e2ef] w-full" />
              <span className="bg-white px-3 text-[11px] text-[#4a5d79] shrink-0">
                veya
              </span>
              <div className="border-t border-[#d8e2ef] w-full" />
            </div>

            <button
              type="button"
              onClick={onGoogleLogin}
              className="w-full py-2.5 px-4 rounded-xl bg-[#f5f7fa] hover:bg-[#e9eff6] border border-[#d8e2ef] text-[#1a2b4a] font-semibold text-xs inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <span>Google Hesabı ile Giriş Yap</span>
            </button>

            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => {
                  setWizardStep(1);
                  setWizardOpen(true);
                }}
                className="text-xs font-semibold text-[#1565c0] hover:text-[#00acc1] underline underline-offset-2"
              >
                Henüz hesabınız yok mu? Yeni Üyelik Başvurusu Oluşturun
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4-COLUMN PUBLIC OVERVIEW STATS (No Confidential Internal Metrics) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#BAE6FD] rounded-xl p-5">
          <div className="text-xs text-[#475569]">Akademik Yetkinlik Havuzu</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#1a2b4a] mt-1">
            {profilesCount}+ Akademisyen
          </div>
          <div className="text-xs text-[#15803D] mt-1">
            KVKK Korumalı · İŞKUR Uyumlu
          </div>
        </div>
        <div className="bg-white border border-[#BAE6FD] rounded-xl p-5">
          <div className="text-xs text-[#475569]">Yükseköğretim Kadro İlanı</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#1a2b4a] mt-1">
            {postingsCount} Aktif Pozisyon
          </div>
          <div className="text-xs text-[#475569] mt-1">
            Vakıf, Devlet ve Uluslararası Üniversiteler
          </div>
        </div>
        <div className="bg-white border border-[#BAE6FD] rounded-xl p-5">
          <div className="text-xs text-[#475569]">Kurumsal İşbirliği Ağı</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#1a2b4a] mt-1">
            {partnerUniversities.length} Üniversite
          </div>
          <div className="text-xs text-[#475569] mt-1">
            Ulusal ve Yurt Dışı Yükseköğretim Kurumları
          </div>
        </div>
        <div className="bg-white border border-[#BAE6FD] rounded-xl p-5">
          <div className="text-xs text-[#475569]">Veri Güvenliği Standardı</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#1a2b4a] mt-1">
            6698 KVKK
          </div>
          <div className="text-xs text-[#1565c0] mt-1">
            Açık Rıza Olmadan Kimlik Paylaşılmaz
          </div>
        </div>
      </section>

      {/* YENİ ÜYELİK BAŞVURU SİHİRBAZI */}
      {wizardOpen && (
        <section className="bg-white border-2 border-[#00acc1] rounded-xl p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#BAE6FD] pb-4">
            <div>
              <span className="text-xs text-[#1565c0] font-semibold">
                Üyelik Başvurusu · Adım {wizardStep} / 4
              </span>
              <h3 className="text-lg font-bold text-[#1a2b4a] font-display">
                {wizardStep === 1 && '1. Adım: Başvuru Türünüzü Seçin'}
                {wizardStep === 2 &&
                  (univMode
                    ? '2. Adım: Üniversite ve Kurumsal İletişim Bilgileri'
                    : '2. Adım: Kişisel İletişim Bilgileri (KVKK Güvencesinde Saklanır)')}
                {wizardStep === 3 &&
                  (univMode
                    ? '3. Adım: Fakülte ve Kadro İhtiyacı Bilgileri'
                    : '3. Adım: Akademik Unvan, Alan ve Uzmanlık Bilgileri')}
                {wizardStep === 4 && '4. Adım: KVKK Aydınlatma Metni Onayı'}
              </h3>
            </div>

            <div className="flex items-center gap-2">
              {[1, 2, 3, 4].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setWizardStep(s as 1 | 2 | 3 | 4)}
                  className={`px-3 py-1 text-xs font-mono rounded-md ${
                    wizardStep === s
                      ? 'bg-[#1565c0] text-[#00acc1] font-bold'
                      : 'bg-[#f5f7fa] text-[#475569]'
                  }`}
                >
                  0{s}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setWizardOpen(false)}
                className="ml-2 text-xs text-[#475569] hover:text-[#1a2b4a] underline"
              >
                Kapat
              </button>
            </div>
          </div>

          {wizardStep === 1 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => {
                  setUnivMode(false);
                  setWizardStep(2);
                }}
                className={`p-5 rounded-xl border text-left transition-all ${
                  !univMode
                    ? 'border-[#1565c0] bg-[#f5f7fa]'
                    : 'border-[#BAE6FD] bg-white hover:bg-[#f5f7fa]'
                }`}
              >
                <div className="text-xs text-[#15803D] font-semibold">
                  Öğretim Üyesi & Araştırmacı · Ücretsiz Üyelik
                </div>
                <div className="text-base font-bold text-[#1a2b4a] mt-1 font-display">
                  Akademisyen Üyelik Başvurusu
                </div>
                <p className="text-xs text-[#475569] mt-1">
                  Akademik özgeçmişinizi oluşturun, mevcut kurumunuz ve kimliğiniz gizli
                  kalarak uygun üniversite kadro fırsatlarından haberdar olun.
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setUnivMode(true);
                  setWizardStep(2);
                }}
                className={`p-5 rounded-xl border text-left transition-all ${
                  univMode
                    ? 'border-[#1565c0] bg-[#f5f7fa]'
                    : 'border-[#BAE6FD] bg-white hover:bg-[#f5f7fa]'
                }`}
              >
                <div className="text-xs text-[#1565c0] font-semibold">
                  Yükseköğretim Kurumu Başvurusu
                </div>
                <div className="text-base font-bold text-[#1a2b4a] mt-1 font-display">
                  Üniversite Kurumsal Hesap Başvurusu
                </div>
                <p className="text-xs text-[#475569] mt-1">
                  Fakülte ve bölümlerinizin öğretim üyesi ihtiyaçları için kurumsal
                  yetkili hesabı oluşturun.
                </p>
              </button>
            </div>
          )}

          {wizardStep === 2 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-medium text-[#1a2b4a] mb-1">
                  {univMode ? 'Üniversite Adı' : 'Ad Soyad'}
                </label>
                <input
                  type="text"
                  placeholder={univMode ? 'Örn: Boğaziçi Teknoloji Üniversitesi' : 'Örn: Doç. Dr. Elif Demir'}
                  value={univMode ? wizInstitution : wizName}
                  onChange={(e) =>
                    univMode
                      ? setWizInstitution(e.target.value)
                      : setWizName(e.target.value)
                  }
                  className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-[#1a2b4a] mb-1">
                  {univMode ? 'Fakülte / Birim Adı' : 'Mevcut Kurum (Gizli Tutulur)'}
                </label>
                <input
                  type="text"
                  placeholder={univMode ? 'Örn: Mühendislik Fakültesi' : 'Örn: Araştırma Üniversitesi'}
                  value={univMode ? wizDepartment : wizInstitution}
                  onChange={(e) =>
                    univMode
                      ? setWizDepartment(e.target.value)
                      : setWizInstitution(e.target.value)
                  }
                  className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-[#1a2b4a] mb-1">
                  Kurumsal E-Posta Adresi
                </label>
                <input
                  type="email"
                  placeholder="ad.soyad@universite.edu.tr"
                  value={wizEmail}
                  onChange={(e) => setWizEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-[#1a2b4a] mb-1">
                  İletişim Telefonu
                </label>
                <input
                  type="text"
                  placeholder="+90 5XX XXX XX XX"
                  value={wizPhone}
                  onChange={(e) => setWizPhone(e.target.value)}
                  className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg font-mono"
                />
              </div>
            </div>
          )}

          {wizardStep === 3 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block font-medium text-[#1a2b4a] mb-1">
                  {univMode ? 'Aranan Akademik Unvan' : 'Akademik Unvanınız'}
                </label>
                <select
                  value={wizTitle}
                  onChange={(e) => setWizTitle(e.target.value as AcademicTitle)}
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
                  Bilim Alanı
                </label>
                <select
                  value={wizField}
                  onChange={(e) => setWizField(e.target.value)}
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
                  Şehir
                </label>
                <select
                  value={wizCity}
                  onChange={(e) => setWizCity(e.target.value)}
                  className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg"
                >
                  {TURKISH_CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-3">
                <label className="block font-medium text-[#1a2b4a] mb-1">
                  {univMode
                    ? 'Bölüm / Program Akademik Uzmanlık Alanı'
                    : 'Uzmanlık ve Araştırma Alanları (Detaylı metrikler hesap girişi sonrasında tanımlanır)'}
                </label>
                <input
                  type="text"
                  placeholder="Örn: Yapay Zeka, Veri Güvenliği, Robotik"
                  value={wizSpecialty}
                  onChange={(e) => setWizSpecialty(e.target.value)}
                  className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg"
                />
              </div>
            </div>
          )}

          {wizardStep === 4 && (
            <div className="space-y-4 text-xs">
              <div className="p-4 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg space-y-2">
                <div className="font-bold text-[#1a2b4a]">
                  6698 Sayılı KVKK Aydınlatma ve Gizlilik Taahhütnamesi
                </div>
                <p className="text-[#475569] leading-relaxed">
                  AkademiK İK platformunda öğretim elemanlarının kimlik ve iletişim
                  bilgileri gizli tutulur. İletişim bilgileri yalnızca adayın açık
                  onayı sonrasında ilgili yükseköğretim kurumu ile paylaşılır.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={wizKvkkAccepted}
                  onChange={(e) => setWizKvkkAccepted(e.target.checked)}
                  className="rounded border-slate-300"
                />
                <span className="font-semibold text-[#1a2b4a]">
                  KVKK Aydınlatma Metnini Okudum ve Onaylıyorum
                </span>
              </label>
            </div>
          )}

          <div className="flex items-center justify-between pt-3 border-t border-[#BAE6FD]">
            <button
              type="button"
              disabled={wizardStep === 1}
              onClick={() =>
                setWizardStep((prev) => Math.max(1, prev - 1) as 1 | 2 | 3 | 4)
              }
              className="px-4 py-2 text-xs font-medium text-[#1a2b4a] bg-[#f5f7fa] rounded-lg disabled:opacity-40"
            >
              ← Önceki Adım
            </button>
            {wizardStep < 4 ? (
              <button
                type="button"
                onClick={() =>
                  setWizardStep((prev) => Math.min(4, prev + 1) as 1 | 2 | 3 | 4)
                }
                className="px-5 py-2 text-xs font-semibold text-[#1a2b4a] bg-[#00acc1] hover:bg-[#E0F2FE] rounded-lg"
              >
                Sonraki Adım →
              </button>
            ) : (
              <button
                type="button"
                onClick={handleWizardSubmit}
                disabled={!wizKvkkAccepted || isBusy}
                className="px-5 py-2 text-xs font-semibold text-white bg-[#15803D] hover:opacity-95 rounded-lg disabled:opacity-40"
              >
                Kaydı Tamamla ve Hesabıma Giriş Yap
              </button>
            )}
          </div>
        </section>
      )}

      {/* NASIL ÇALIŞIR — 4 ADIMLI KURUMSAL AKIŞ (Gizli Algoritma / Ücret Formülü İçermez) */}
      <section
        id="nasil-calisir"
        className="bg-white border border-[#BAE6FD] rounded-2xl p-7 space-y-5"
      >
        <div>
          <span className="text-xs text-[#475569]">Güvenli Akademik Süreç</span>
          <h2 className="text-xl font-bold text-[#1a2b4a] font-display">
            Platform Nasıl Çalışır?
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          {[
            [
              '01. Üyelik ve Akademik Özgeçmiş',
              'Öğretim elemanları yayın, proje, tez ve akademik uzmanlık bilgileriyle profillerini oluşturur.',
            ],
            [
              '02. KVKK Korumalı Gizli Değerlendirme',
              'Adayların kimlik ve mevcut kurum bilgileri gizli tutularak yalnızca akademik yetkinlikleri değerlendirilir.',
            ],
            [
              '03. Açık Rıza ve Karşılıklı Onay',
              'Üniversiteden gelen görüşme talebi adaya iletilir; adayın açık onayı olmadan kimlik bilgisi paylaşılmaz.',
            ],
            [
              '04. Kurumsal Görüşme ve Atama',
              'Karşılıklı onay sonrasında üniversite yetkilileri ile öğretim üyesi resmi akademik görüşme sürecini başlatır.',
            ],
          ].map(([stepTitle, desc]) => (
            <div
              key={stepTitle}
              className="p-4 bg-[#f5f7fa] border border-[#BAE6FD] rounded-xl space-y-1.5"
            >
              <div className="font-bold text-[#1a2b4a]">{stepTitle}</div>
              <p className="text-[#475569] leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* KURUMSAL GÜVENCE VE ÇÖZÜMLER (İki Sütunlu Genel Tanıtım — Ayrı Panel Butonları Yok) */}
      <section id="kvkk-guvence" className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-[#BAE6FD] rounded-2xl p-6 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#15803D] uppercase tracking-wider">
              Öğretim Üyeleri & Araştırmacılar İçin
            </span>
            <GraduationCap className="w-5 h-5 text-[#1a2b4a]" />
          </div>
          <h3 className="text-lg font-bold text-[#1a2b4a] font-display">
            Gizliliğiniz Korunarak Akademik Fırsatlara Ulaşın
          </h3>
          <p className="text-xs text-[#475569] leading-relaxed">
            Halen bir yükseköğretim kurumunda görev yapan öğretim üyeleri, mevcut
            kurumları ve kişisel bilgileri ifşa olmadan yeni fakülte kadroları ve
            uluslararası online ders fırsatlarını değerlendirebilir.
          </p>
          <ul className="space-y-1.5 text-xs text-[#1a2b4a] pt-1">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" />
              <span>SCI/SSCI yayın, proje, tez ve ödül portföyü yönetimi</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" />
              <span>Kişisel iletişim ve kurum bilgisi için tam gizlilik kontrolü</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" />
              <span>Yurt içi kadro ve yurt dışı uzaktan öğretim programları</span>
            </li>
          </ul>
        </div>

        <div className="bg-white border border-[#BAE6FD] rounded-2xl p-6 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#1565c0] uppercase tracking-wider">
              Yükseköğretim Kurumları İçin
            </span>
            <Building2 className="w-5 h-5 text-[#1a2b4a]" />
          </div>
          <h3 className="text-lg font-bold text-[#1a2b4a] font-display">
            Nitelikli Akademik Kadroya Doğrudan ve Güvenli Erişim
          </h3>
          <p className="text-xs text-[#475569] leading-relaxed">
            Rektörlükler, dekanlıklar ve üniversite insan kaynakları birimleri; yeni
            açılan bölüm veya programları için gereken unvan, yabancı dil ve yayın
            yetkinliğine sahip öğretim üyelerine tek merkezden ulaşır.
          </p>
          <ul className="space-y-1.5 text-xs text-[#1a2b4a] pt-1">
            <li className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#1565c0] shrink-0" />
              <span>Bilim alanı, akademik unvan ve yabancı dil yetkinliğine göre tarama</span>
            </li>
            <li className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#1565c0] shrink-0" />
              <span>Akademik konferans ve sempozyumlarda hızlı mobil değerlendirme</span>
            </li>
            <li className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#1565c0] shrink-0" />
              <span>KVKK mevzuatına tam uyumlu kurumsal süreç yönetimi</span>
            </li>
          </ul>
        </div>
      </section>

      {/* ÜNİVERSİTE VİTRİN ŞERİDİ & AKADEMİK GÜNDEM (Sempozyum + Dergi Çağrıları) */}
      <section id="akademik-gundem" className="space-y-6">
        <div className="bg-[#1565c0] text-white rounded-2xl p-5 border border-[#00acc1]/40">
          <div className="text-xs text-[#E0F2FE] mb-3 font-semibold">
            Platformda Yer Alan Yükseköğretim Kurumları
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {partnerUniversities.map((uni) => (
              <span
                key={uni}
                className="px-3.5 py-2 text-xs font-medium bg-[#0d47a1] text-slate-100 rounded-lg border border-slate-700"
              >
                {uni}
              </span>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Sempozyum İlanları */}
          <div className="bg-white border border-[#BAE6FD] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#BAE6FD] pb-3">
              <div>
                <span className="text-xs text-[#475569]">Akademik Etkinlikler</span>
                <h3 className="text-base font-bold text-[#1a2b4a] font-display">
                  Güncel Akademik Sempozyum ve Kongre Takvimi
                </h3>
              </div>
              <Calendar className="w-4 h-4 text-[#1565c0]" />
            </div>

            <div className="divide-y divide-[#BAE6FD] text-xs">
              {symposiums.map((sym) => (
                <div key={sym.id} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <div className="font-semibold text-[#1a2b4a]">{sym.title}</div>
                    <div className="text-[#475569] mt-0.5">
                      {sym.organizer} · {sym.city}
                    </div>
                  </div>
                  <span className="font-mono tabular-nums text-[#1565c0] font-semibold shrink-0">
                    {sym.date}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Akademik Dergi Vitrini */}
          <div className="bg-white border border-[#BAE6FD] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#BAE6FD] pb-3">
              <div>
                <span className="text-xs text-[#475569]">Makale Çağrıları</span>
                <h3 className="text-base font-bold text-[#1a2b4a] font-display">
                  Hakemli Akademik Dergi & Özel Sayı Çağrıları
                </h3>
              </div>
              <BookOpen className="w-4 h-4 text-[#1565c0]" />
            </div>

            <div className="divide-y divide-[#BAE6FD] text-xs">
              {journals.map((jr) => (
                <div key={jr.id} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <div className="font-semibold text-[#1a2b4a]">{jr.title}</div>
                    <div className="text-[#475569] mt-0.5">
                      {jr.indexInfo} · {jr.issue}
                    </div>
                  </div>
                  <span className="font-mono tabular-nums text-[#1a2b4a] font-semibold shrink-0">
                    Son: {jr.callDeadline}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
