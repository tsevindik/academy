import React, { useState } from 'react';
import {
  ArrowUp,
  BookOpen,
  Calendar,
  CheckCircle2,
  Globe,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  Phone,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { AkademikIkLogo } from './AkademikIkLogo';
import { downloadVercelProjectZip } from '../lib/vercelZipDownloader';

interface SiteFooterProps {
  profilesCount: number;
  postingsCount: number;
  partnerUniversitiesCount: number;
  onGoHome: () => void;
  onFocusUnifiedLogin: () => void;
}

interface LegalDocModalContent {
  id: string;
  title: string;
  badge: string;
  summary: string;
  clauses: string[];
}

const LEGAL_DOCS: Record<string, LegalDocModalContent> = {
  kvkk: {
    id: 'kvkk',
    title: '6698 Sayılı KVKK Aydınlatma Metni ve Kişisel Verilerin Korunması',
    badge: 'KVKK Madde 10 & 12 Uyumlu',
    summary:
      'AkademiK İK platformunda öğretim elemanlarının kimlik ve iletişim verileri, genel aday havuzundan izole edilmiş güvenli veri katmanında saklanır ve açık rıza olmadan üçüncü taraflarla paylaşılmaz.',
    clauses: [
      'Adayların ad, soyad, e-posta, telefon ve mevcut kurum bilgileri yükseköğretim kurumlarına kapalı tutulur.',
      'Ön değerlendirme süreçleri yalnızca akademik unvan, bilim alanı, yabancı dil puanı ve bilimsel yayın/proje metrikleri üzerinden yürütülür.',
      'Kimlik ve iletişim bilgileri yalnızca adayın ilgili üniversite için vereceği açık onay sonrasında paylaşılır.',
      'Veri sahipleri diledikleri anda profillerini gizli konuma alabilir veya KVKK Madde 11 kapsamındaki haklarını kullanabilir.',
    ],
  },
  consent: {
    id: 'consent',
    title: 'Açık Rıza ve Kademeli İletişim Paylaşım Protokolü',
    badge: 'Aday Onaylı Güvenlik',
    summary:
      'Mevcut kurumunda görev yapan akademisyenlerin mesleki mahremiyetini korumak amacıyla kademeli iletişim protokolü uygulanır.',
    clauses: [
      '1. Aşama: Yükseköğretim kurumu, akademik yetkinlik profili uygun olan aday için görüşme talebi iletir.',
      '2. Aşama: Adaya başvuran üniversitenin ve ilgili fakülte/bölüm kadrosunun bilgileri bildirilir.',
      '3. Aşama: Akademisyen görüşme talebini onayladığında iletişim bilgileri yalnızca o üniversite yetkilisinin erişimine açılır.',
    ],
  },
  iskur: {
    id: 'iskur',
    title: 'İŞKUR Mevzuat Uyumu & Aday Ücretsizlik Güvencesi',
    badge: 'Öğretim Elemanına %100 Ücretsiz',
    summary:
      '4904 sayılı Türkiye İş Kurumu Kanunu uyarınca iş arayan öğretim elemanlarından hiçbir ad altında üyelik, komisyon veya hizmet bedeli talep edilmez.',
    clauses: [
      'Akademisyenlerin özgeçmiş oluşturması, akademik kadro ilanlarıyla eşleşmesi ve uluslararası online ders programlarına başvurması tamamen ücretsizdir.',
      'Platformdaki tüm kariyer ve bilgilendirme servisleri öğretim elemanlarına ücretsiz olarak sunulur.',
    ],
  },
  security: {
    id: 'security',
    title: 'Kurumsal Veri Güvenliği ve Gizlilik İlkeleri',
    badge: 'ISO 27001 & Şifreli Altyapı',
    summary:
      'Yükseköğretim kurumları ve öğretim üyeleri arasındaki tüm veri trafiği uçtan uca şifrelenmiş ve rol tabanlı erişim kurallarıyla korunmaktadır.',
    clauses: [
      'Tüm kullanıcılar tek merkezi kimlik doğrulama noktasından güvenli oturum açar.',
      'Yetkisiz erişimlere karşı tüm veritabanı işlemleri kullanıcı kimliği ve rol doğrulaması ile denetlenir.',
      'Kurumsal ve akademik hesap bilgileri reklam veya üçüncü taraf pazarlama amacıyla kesinlikle kullanılmaz.',
    ],
  },
};

export const SiteFooter: React.FC<SiteFooterProps> = ({
  profilesCount,
  postingsCount,
  partnerUniversitiesCount,
  onGoHome,
  onFocusUnifiedLogin,
}) => {
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSubmitted, setNewsletterSubmitted] = useState(false);
  const [zipStatusMessage, setZipStatusMessage] = useState<string | null>(null);
  const [activeLegalModal, setActiveLegalModal] =
    useState<LegalDocModalContent | null>(null);

  const handleDownloadVercelZip = () => {
    const res = downloadVercelProjectZip();
    setZipStatusMessage(res.message);
    window.setTimeout(() => setZipStatusMessage(null), 7000);
  };

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setNewsletterSubmitted(true);
    setNewsletterEmail('');
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer
      id="site-footer"
      className="mt-16 bg-[#0d47a1] text-white border-t-2 border-[#00acc1]"
    >
      {/* 1. ÜST KURUMSAL GÜVENCE ŞERİDİ (Gizli Ticari Formül İçermez) */}
      <div className="bg-[#091e42] border-b border-[#00acc1]/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#00acc1]/20 border border-[#00acc1]/50 flex items-center justify-center shrink-0 text-[#00bcd4]">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <div className="font-bold text-white">6698 KVKK Tam Gizlilik</div>
              <div className="text-[11px] text-slate-300 mt-0.5">
                Adayın açık rızası olmadan kimlik bilgileri paylaşılmaz
              </div>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-center shrink-0 text-emerald-300">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div>
              <div className="font-bold text-white">
                İŞKUR Uyumlu · Adaya Ücretsiz
              </div>
              <div className="text-[11px] text-slate-300 mt-0.5">
                Öğretim elemanlarından hiçbir ücret talep edilmez
              </div>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#00acc1]/15 border border-[#00acc1]/40 flex items-center justify-center shrink-0 text-[#E0F2FE]">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <div className="font-bold text-white">
                Tek Merkezden Güvenli Giriş
              </div>
              <div className="text-[11px] text-slate-300 mt-0.5">
                Rol bazlı yetkilendirme ile korunan kurumsal erişim
              </div>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-500/15 border border-blue-400/40 flex items-center justify-center shrink-0 text-blue-300">
              <Globe className="w-4 h-4" />
            </div>
            <div>
              <div className="font-bold text-white">
                Ulusal & Uluslararası Akademik Ağ
              </div>
              <div className="text-[11px] text-slate-300 mt-0.5">
                Vakıf, devlet ve yurt dışı yükseköğretim işbirlikleri
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. ANA 4 SÜTUNLU KURUMSAL FOOTER İÇERİĞİ */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
          {/* Sütun 1: Marka, Amblem Logo ve İletişim (4 kolon) */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-4">
              <div className="p-2.5 rounded-xl bg-[#13253B] border border-[#00acc1]/35 shrink-0">
                <AkademikIkLogo
                  variant="emblem"
                  theme="dark"
                  className="w-24 h-14"
                />
              </div>
              <div>
                <div className="text-lg font-bold text-[#E0F2FE] font-display tracking-tight">
                  AkademiK <span className="text-white">İK</span>
                </div>
                <div className="text-[10px] font-semibold tracking-[0.14em] uppercase text-slate-300">
                  Akademik İnsan Kaynakları
                </div>
                <div className="inline-flex items-center gap-1.5 mt-1.5 px-2 py-0.5 rounded bg-emerald-950/90 border border-emerald-700/70 text-[10px] text-emerald-300 font-medium">
                  <Lock className="w-2.5 h-2.5" />
                  KVKK Uyumlu Kurumsal Platform
                </div>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Yükseköğretim kurumları ile öğretim üyelerini ve araştırmacıları
              kişisel verilerin korunması ilkeleri çerçevesinde güvenli, şeffaf
              ve akademik liyakat odaklı bir yapıda buluşturan kariyer platformu.
            </p>

            <div className="space-y-2 pt-1 text-xs text-slate-300">
              <div className="flex items-center gap-2.5">
                <MapPin className="w-3.5 h-3.5 text-[#00acc1] shrink-0" />
                <span>
                  Teknopark İstanbul, Sanayi Mah. Havaalanı İç Yolu Cad. Pendik /
                  İstanbul
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="w-3.5 h-3.5 text-[#00acc1] shrink-0" />
                <span className="font-mono">+90 (212) 400 20 26</span>
                <span className="text-slate-500">·</span>
                <span className="text-[11px] text-[#E0F2FE]">
                  Hafta İçi 09:00 – 18:30
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="w-3.5 h-3.5 text-[#00acc1] shrink-0" />
                <span className="font-mono">iletisim@akademik-ik.com.tr</span>
              </div>
            </div>
          </div>

          {/* Sütun 2: Kurumsal Bağlantılar (2 kolon) */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#E0F2FE] border-b border-[#00acc1]/40 pb-2">
              Kurumsal Menü
            </h3>
            <ul className="space-y-2 text-xs text-slate-300">
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onGoHome();
                    scrollToTop();
                  }}
                  className="hover:text-[#E0F2FE] transition-colors text-left"
                >
                  Ana Sayfa
                </button>
              </li>
              <li>
                <a
                  href="#nasil-calisir"
                  onClick={onGoHome}
                  className="hover:text-[#E0F2FE] transition-colors block"
                >
                  Nasıl Çalışır?
                </a>
              </li>
              <li>
                <a
                  href="#kvkk-guvence"
                  onClick={onGoHome}
                  className="hover:text-[#E0F2FE] transition-colors block"
                >
                  Kurumsal Çözümler
                </a>
              </li>
              <li>
                <a
                  href="#akademik-gundem"
                  onClick={onGoHome}
                  className="hover:text-[#E0F2FE] transition-colors block"
                >
                  Sempozyum & Dergiler
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onFocusUnifiedLogin}
                  className="hover:text-[#E0F2FE] transition-colors text-left font-semibold text-[#E0F2FE]"
                >
                  Merkezi Üye Girişi →
                </button>
              </li>
            </ul>
          </div>

          {/* Sütun 3: Akademik Hizmet Alanları (3 kolon) */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#E0F2FE] border-b border-[#00acc1]/40 pb-2">
              Akademik Hizmet Alanları
            </h3>
            <ul className="space-y-2 text-xs text-slate-300">
              <li className="flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-[#00acc1] shrink-0" />
                <span>Gizli Akademik Özgeçmiş & Portföy Yönetimi</span>
              </li>
              <li className="flex items-center gap-2">
                <Globe className="w-3.5 h-3.5 text-[#00acc1] shrink-0" />
                <span>Uluslararası Ortak Program & Uzaktan Öğretim</span>
              </li>
              <li className="flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 text-[#00acc1] shrink-0" />
                <span>Akademik Kongre & Sempozyum Duyuru Ağı</span>
              </li>
              <li className="flex items-center gap-2">
                <BookOpen className="w-3.5 h-3.5 text-[#00acc1] shrink-0" />
                <span>Hakemli Dergi Özel Sayı & Makale Çağrıları</span>
              </li>
            </ul>
          </div>

          {/* Sütun 4: Hukuki Çerçeve, KVKK & Akademik Bülten (3 kolon) */}
          <div className="lg:col-span-3 space-y-4">
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#E0F2FE] border-b border-[#00acc1]/40 pb-2">
                Hukuki Çerçeve & KVKK
              </h3>
              <ul className="space-y-1.5 text-xs text-slate-300">
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveLegalModal(LEGAL_DOCS.kvkk)}
                    className="hover:text-[#E0F2FE] transition-colors text-left underline decoration-[#00acc1]/40 underline-offset-2"
                  >
                    6698 KVKK Aydınlatma Metni
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveLegalModal(LEGAL_DOCS.consent)}
                    className="hover:text-[#E0F2FE] transition-colors text-left underline decoration-[#00acc1]/40 underline-offset-2"
                  >
                    Açık Rıza ve Gizlilik Politikası
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveLegalModal(LEGAL_DOCS.iskur)}
                    className="hover:text-[#E0F2FE] transition-colors text-left underline decoration-[#00acc1]/40 underline-offset-2"
                  >
                    İŞKUR Aday Ücretsizlik Güvencesi
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveLegalModal(LEGAL_DOCS.security)}
                    className="hover:text-[#E0F2FE] transition-colors text-left underline decoration-[#00acc1]/40 underline-offset-2"
                  >
                    Kurumsal Veri Güvenliği İlkeleri
                  </button>
                </li>
              </ul>
            </div>

            {/* Akademik Kadro & Sempozyum Bülteni */}
            <div className="p-3.5 rounded-xl bg-[#1565c0]/60 border border-[#00acc1]/50 space-y-2">
              <div className="text-[11px] font-bold text-[#00bcd4] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Akademik Gündem & Sempozyum Bülteni</span>
              </div>
              {newsletterSubmitted ? (
                <div className="text-[11px] text-emerald-300 bg-emerald-950/60 border border-emerald-700/60 rounded-lg px-2.5 py-2">
                  ✓ E-posta adresiniz akademik duyuru bültenine kaydedildi.
                </div>
              ) : (
                <form
                  onSubmit={handleNewsletterSubmit}
                  className="flex items-center gap-1.5"
                >
                  <input
                    type="email"
                    required
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    placeholder="akademik@universite.edu.tr"
                    className="w-full px-2.5 py-1.5 text-xs bg-[#0d47a1] border border-[#00acc1]/50 rounded-lg text-white placeholder:text-blue-200/70 focus:outline-none focus:border-[#00bcd4]"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 text-xs font-bold text-white bg-[#00acc1] hover:bg-[#00bcd4] rounded-lg shrink-0 inline-flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Send className="w-3 h-3" />
                    <span>Kayıt</span>
                  </button>
                </form>
              )}
              <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 font-mono">
                <span>{profilesCount}+ Akademisyen</span>
                <span>·</span>
                <span>{postingsCount} Kadro</span>
                <span>·</span>
                <span>{partnerUniversitiesCount} Üniversite</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. ALT TELİF HAKKI VE BELİRGİN 6698 KVKK GÜVENLİ BAĞLANTI ROZETİ */}
      <div className="bg-[#071630] border-t border-[#00acc1]/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-300">
          <div className="flex flex-wrap items-center gap-2 text-center sm:text-left">
            <span className="font-semibold text-white">
              © 2026 AkademiK İK — Akademik İnsan Kaynakları Platformu.
            </span>
            <span>Tüm Hakları Saklıdır.</span>
          </div>

          <div className="flex flex-wrap items-center gap-3.5">
            {/* Belirginleştirilmiş 6698 KVKK Güvenli Bağlantı Aktif Rozeti */}
            <span
              id="footer-kvkk-trust-badge"
              data-testid="footer-kvkk-trust-badge"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-950/90 border-2 border-[#00acc1] text-white font-bold text-xs sm:text-sm shadow-md"
            >
              <ShieldCheck className="w-4 h-4 text-[#00bcd4] shrink-0" />
              <span>6698 KVKK Güvenli Bağlantı Aktif</span>
            </span>
            <button
              id="download-vercel-zip-btn"
              type="button"
              onClick={handleDownloadVercelZip}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1565c0] hover:bg-[#00acc1] border border-[#00bcd4]/60 text-white font-bold transition-colors cursor-pointer"
              title="Vercel'de yayınlamaya hazır tam kaynak kod ve Firebase yapılandırma .ZIP paketi (Tarayıcı Belleğinden Doğrulanmış PKZIP)"
            >
              <span>📦 Vercel .ZIP Paketi İndir</span>
            </button>
            {zipStatusMessage && (
              <span className="text-[11px] font-semibold text-emerald-300 bg-emerald-950/80 border border-emerald-500/50 px-2.5 py-1 rounded-lg">
                ✓ {zipStatusMessage}
              </span>
            )}
            <button
              type="button"
              onClick={scrollToTop}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#00acc1] hover:bg-[#00bcd4] text-white font-bold transition-colors cursor-pointer"
            >
              <span>Yukarı Dön</span>
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* HUKUKİ & KVKK BİLGİLENDİRME MODALI */}
      {activeLegalModal && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setActiveLegalModal(null)}
        >
          <div
            className="bg-white text-[#1a2b4a] border border-[#BAE6FD] rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#BAE6FD] pb-3">
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#1565c0] text-[#E0F2FE] mb-1">
                  {activeLegalModal.badge}
                </span>
                <h4 className="text-base font-bold text-[#1a2b4a] font-display">
                  {activeLegalModal.title}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setActiveLegalModal(null)}
                className="p-1.5 rounded-lg text-[#475569] hover:text-[#1a2b4a] hover:bg-[#f5f7fa]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#1a2b4a] bg-[#f5f7fa] p-3.5 rounded-xl border border-[#BAE6FD] leading-relaxed">
              {activeLegalModal.summary}
            </p>

            <ul className="space-y-2 text-xs text-[#1a2b4a]">
              {activeLegalModal.clauses.map((clause, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200/80"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{clause}</span>
                </li>
              ))}
            </ul>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setActiveLegalModal(null)}
                className="px-4 py-2 text-xs font-bold text-[#1a2b4a] bg-[#00acc1] hover:bg-[#E0F2FE] rounded-xl"
              >
                Anladım, Kapat
              </button>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
};
