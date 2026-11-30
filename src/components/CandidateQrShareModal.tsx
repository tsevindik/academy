import React, { useState } from 'react';
import { QRCodeSVG } from '../lib/qrCodeGenerator';
import {
  Award,
  Check,
  Copy,
  ExternalLink,
  FlaskConical,
  GraduationCap,
  Lock,
  QrCode,
  ShieldCheck,
  Smartphone,
  Star,
  X,
} from 'lucide-react';
import { AcademicProfileRecord } from '../lib/matchingEngine';
import { AkademikIkLogo } from './AkademikIkLogo';

export interface CandidateExtendedDetails {
  academicHistory: string[];
  projectDetails: { code: string; title: string; role: string }[];
  certifications: string[];
}

interface CandidateQrShareModalProps {
  profile: AcademicProfileRecord | null;
  matchScore: number;
  pipelineLabel: string;
  pipelineBadgeClass: string;
  extendedDetails: CandidateExtendedDetails | null;
  initialMode?: 'qr_generator' | 'mobile_screening';
  isFavorite: boolean;
  onToggleFavorite: (profile: AcademicProfileRecord) => void;
  onRequestKvkkReveal: (profile: AcademicProfileRecord) => void;
  onClose: () => void;
}

export const buildCandidateAnonymizedUrl = (anonymousCode: string): string => {
  if (typeof window === 'undefined') {
    return `https://akademik-ik.edu.tr/?qr_profile=${encodeURIComponent(anonymousCode)}`;
  }
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}?qr_profile=${encodeURIComponent(anonymousCode)}`;
};

export const CandidateQrShareModal: React.FC<CandidateQrShareModalProps> = ({
  profile,
  matchScore,
  pipelineLabel,
  pipelineBadgeClass,
  extendedDetails,
  initialMode = 'qr_generator',
  isFavorite,
  onToggleFavorite,
  onRequestKvkkReveal,
  onClose,
}) => {
  const [viewMode, setViewMode] = useState<'qr_generator' | 'mobile_screening'>(
    initialMode
  );
  const [copied, setCopied] = useState(false);

  if (!profile) return null;

  const anonymizedUrl = buildCandidateAnonymizedUrl(profile.anonymousCode);

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(anonymizedUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <div
      id="candidate-qr-modal"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white text-[#1a2b4a] border border-[#BAE6FD] rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="bg-[#1565c0] text-white px-5 py-4 flex items-center justify-between gap-3 border-b border-[#00acc1]/40">
          <div className="flex items-center gap-3">
            <AkademikIkLogo variant="mark" theme="dark" className="w-9 h-7" />
            <div>
              <div className="text-xs font-bold text-[#E0F2FE] uppercase tracking-wider flex items-center gap-1.5">
                <QrCode className="w-3.5 h-3.5" />
                <span>Akademik Konferans Mobil QR Tarama</span>
              </div>
              <div className="text-sm font-bold font-mono text-white">
                {profile.anonymousCode} · {profile.title}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="QR Modalını Kapat"
            className="p-1.5 rounded-lg bg-[#0d47a1] text-slate-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switcher Tabs: Scannable QR Badge vs Mobile Secure Anonymized View */}
        <div className="bg-[#f5f7fa] px-5 py-2.5 border-b border-[#BAE6FD] flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setViewMode('qr_generator')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                viewMode === 'qr_generator'
                  ? 'bg-[#1565c0] text-[#E0F2FE]'
                  : 'text-[#475569] hover:text-[#1a2b4a]'
              }`}
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>Taranabilir QR Kod</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('mobile_screening')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                viewMode === 'mobile_screening'
                  ? 'bg-[#1565c0] text-[#E0F2FE]'
                  : 'text-[#475569] hover:text-[#1a2b4a]'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Mobil Anonim Profil Görünümü</span>
            </button>
          </div>

          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#15803D] bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
            <ShieldCheck className="w-3 h-3" />
            KVKK Anonim URL
          </span>
        </div>

        {viewMode === 'qr_generator' ? (
          <div className="p-6 space-y-5 text-center">
            <div className="space-y-1">
              <div className="text-xs font-semibold text-[#475569]">
                İK Yöneticisi Hızlı Mobil Ön Değerlendirme Kartı
              </div>
              <h3 className="text-base font-bold text-[#1a2b4a] font-display">
                {profile.title} ({profile.anonymousCode})
              </h3>
              <p className="text-xs text-[#475569]">{profile.field}</p>
            </div>

            {/* Scannable QR Code Container */}
            <div className="mx-auto w-fit p-5 bg-white border-2 border-[#1565c0] rounded-2xl shadow-md flex flex-col items-center space-y-3">
              <QRCodeSVG
                value={anonymizedUrl}
                size={196}
                bgColor="#FFFFFF"
                fgColor="#1a2b4a"
                level="M"
                includeMargin={false}
              />
              <div className="flex items-center gap-2 text-[11px] font-mono font-bold text-[#1a2b4a] bg-[#f5f7fa] px-3 py-1 rounded-full border border-[#BAE6FD]">
                <Lock className="w-3 h-3 text-[#C0392B]" />
                <span>{profile.anonymousCode}</span>
                <span>·</span>
                <span className="text-[#15803D]">%{matchScore} Uyum</span>
              </div>
            </div>

            <p className="text-xs text-[#475569] max-w-md mx-auto leading-relaxed">
              Akademik konferans ve sempozyumlarda İK yöneticileri telefon
              kamerasıyla bu QR kodu okutarak adayın{' '}
              <strong className="text-[#1a2b4a]">
                KVKK uyumlu anonim profil bağlantısını
              </strong>{' '}
              mobil cihazlarında güvenle inceleyebilir.
            </p>

            {/* Anonymized Profile URL Box */}
            <div className="bg-[#f5f7fa] border border-[#BAE6FD] rounded-xl p-3 flex items-center justify-between gap-2 text-left">
              <div className="truncate text-[11px] font-mono text-[#1a2b4a]">
                {anonymizedUrl}
              </div>
              <button
                type="button"
                onClick={handleCopyUrl}
                className="px-3 py-1.5 rounded-lg bg-[#1565c0] text-[#E0F2FE] hover:bg-[#0d47a1] text-xs font-bold shrink-0 inline-flex items-center gap-1.5"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Kopyalandı</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>URL Kopyala</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setViewMode('mobile_screening')}
                className="w-full sm:flex-1 py-2.5 px-4 rounded-xl bg-[#00acc1] hover:bg-[#00bcd4] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Mobil Anonim Görünümü Aç</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto py-2.5 px-4 rounded-xl bg-[#f5f7fa] hover:bg-[#BAE6FD] text-[#1a2b4a] text-xs font-semibold"
              >
                Kapat
              </button>
            </div>
          </div>
        ) : (
          /* SECURE MOBILE ANONYMIZED SCREENING VIEW */
          <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto text-xs">
            <div className="p-3.5 rounded-xl bg-[#1565c0] text-white flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="text-[10px] font-mono uppercase tracking-wider text-[#E0F2FE] flex items-center gap-1">
                  <Lock className="w-3 h-3" />
                  <span>KVKK 6698 · Kimlik Bilgileri Maskeli</span>
                </div>
                <div className="text-base font-bold font-mono">
                  {profile.anonymousCode}
                </div>
                <div className="text-xs text-slate-300">
                  {profile.title} · {profile.city} ·{' '}
                  {profile.workModes.join(', ')}
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-2xl font-bold font-mono text-[#E0F2FE]">
                  %{matchScore}
                </div>
                <span
                  className={`inline-block mt-1 px-2 py-0.5 rounded-full border text-[10px] font-bold ${pipelineBadgeClass}`}
                >
                  {pipelineLabel}
                </span>
              </div>
            </div>

            {/* Key Academic Metrics Grid */}
            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="p-2.5 rounded-xl bg-[#f5f7fa] border border-[#BAE6FD]">
                <div className="text-[10px] text-[#475569]">H-İndeks</div>
                <div className="text-sm font-bold font-mono text-[#1a2b4a]">
                  {profile.hIndex}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-[#f5f7fa] border border-[#BAE6FD]">
                <div className="text-[10px] text-[#475569]">SCI/SSCI</div>
                <div className="text-sm font-bold font-mono text-[#1a2b4a]">
                  {profile.sciPublications}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-[#f5f7fa] border border-[#BAE6FD]">
                <div className="text-[10px] text-[#475569]">Atıf</div>
                <div className="text-sm font-bold font-mono text-[#1a2b4a]">
                  {profile.citations}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-[#f5f7fa] border border-[#BAE6FD]">
                <div className="text-[10px] text-[#475569]">YDS/YÖKDİL</div>
                <div className="text-sm font-bold font-mono text-[#15803D]">
                  {profile.languageScore}
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#f5f7fa] border border-[#BAE6FD] space-y-1">
              <div className="font-bold text-[#1a2b4a]">{profile.field}</div>
              <div className="text-[#475569] leading-relaxed">
                {profile.specialty}
              </div>
            </div>

            {extendedDetails && (
              <div className="space-y-3">
                <div className="p-3.5 rounded-xl bg-white border border-[#BAE6FD] space-y-1.5">
                  <div className="font-bold text-[#1a2b4a] flex items-center gap-1.5">
                    <GraduationCap className="w-4 h-4 text-[#0d47a1]" />
                    <span>Akademik Geçmiş (Academic History)</span>
                  </div>
                  <ul className="space-y-1 text-[#475569] pl-5 list-disc">
                    {extendedDetails.academicHistory.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-3.5 rounded-xl bg-white border border-[#BAE6FD] space-y-1.5">
                  <div className="font-bold text-[#1a2b4a] flex items-center gap-1.5">
                    <FlaskConical className="w-4 h-4 text-[#15803D]" />
                    <span>Ar-Ge & Projeler (Project Details)</span>
                  </div>
                  <div className="space-y-1.5">
                    {extendedDetails.projectDetails.map((proj, idx) => (
                      <div
                        key={idx}
                        className="p-2 rounded-lg bg-[#f5f7fa] border border-[#BAE6FD]"
                      >
                        <div className="flex items-center justify-between font-mono text-[10px]">
                          <span className="font-bold text-[#0d47a1]">
                            {proj.code}
                          </span>
                          <span className="text-[#475569]">{proj.role}</span>
                        </div>
                        <div className="font-medium text-[#1a2b4a] mt-0.5">
                          {proj.title}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-white border border-[#BAE6FD] space-y-1.5">
                  <div className="font-bold text-[#1a2b4a] flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-[#00acc1]" />
                    <span>Sertifikalar & Ödüller (Certifications)</span>
                  </div>
                  <ul className="space-y-1 text-[#475569] pl-5 list-disc">
                    {extendedDetails.certifications.map((cert, idx) => (
                      <li key={idx}>{cert}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {/* Quick Mobile HR Conference Actions */}
            <div className="flex flex-col sm:flex-row items-center gap-2 pt-2 border-t border-[#BAE6FD]">
              <button
                type="button"
                onClick={() => onToggleFavorite(profile)}
                className={`w-full sm:w-auto px-3.5 py-2.5 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 ${
                  isFavorite
                    ? 'bg-[#00acc1] text-white border-[#00acc1]'
                    : 'bg-[#f5f7fa] text-[#1a2b4a] border-[#BAE6FD]'
                }`}
              >
                <Star
                  className={`w-3.5 h-3.5 ${
                    isFavorite ? 'fill-[#1a2b4a]' : 'text-[#00acc1]'
                  }`}
                />
                <span>{isFavorite ? 'Favorilerde Kayıtlı' : 'Favoriye Ekle'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onRequestKvkkReveal(profile);
                  onClose();
                }}
                className="w-full sm:flex-1 py-2.5 px-4 rounded-xl bg-[#00acc1] hover:bg-[#00bcd4] text-white text-xs font-bold"
              >
                KVKK Kimlik Açma Talebi Gönder (Admin’e Bildir)
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
