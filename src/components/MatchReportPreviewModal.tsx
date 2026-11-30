import React from 'react';
import {
  Award,
  CheckCircle2,
  Download,
  FileBarChart2,
  Printer,
  Sparkles,
  X,
} from 'lucide-react';
import {
  generateAndDownloadMatchReportPdf,
  MatchReportPdfPayload,
} from '../lib/matchReportPdfGenerator';

interface MatchReportPreviewModalProps {
  payload: MatchReportPdfPayload | null;
  previewImageUrl?: string;
  onClose: () => void;
}

export const MatchReportPreviewModal: React.FC<MatchReportPreviewModalProps> = ({
  payload,
  previewImageUrl,
  onClose,
}) => {
  if (!payload) return null;

  const { profile, posting, evaluation, keyStrengths, prestigeIndex } = payload;

  const handleDownloadPdf = () => {
    generateAndDownloadMatchReportPdf(profile, posting, evaluation, true);
  };

  const handlePrintReport = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 overflow-y-auto">
      <div className="bg-white border-2 border-[#00acc1] rounded-2xl max-w-5xl w-full overflow-hidden shadow-2xl my-8">
        {/* Modal Üst Başlık */}
        <div className="bg-[#1565c0] text-white px-6 py-4 flex flex-wrap items-center justify-between gap-4 border-b border-[#00acc1]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#00acc1]/20 border border-[#00acc1] flex items-center justify-center text-[#E0F2FE]">
              <FileBarChart2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-mono text-[#E0F2FE]">
                GENERATE MATCH REPORT · 8 KRİTER RADAR ANALİZİ · NO:{' '}
                {payload.reportNo}
              </div>
              <h3 className="text-base font-bold text-white font-display">
                Üniversite İK Departmanı Aday Eşleşme & Güçlü Yönler Raporu (PDF)
              </h3>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrintReport}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0d47a1] border border-slate-600 rounded-lg hover:bg-slate-800 transition-colors"
            >
              <Printer className="w-3.5 h-3.5 text-[#E0F2FE]" />
              Raporu Yazdır
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-[#1a2b4a] bg-[#00acc1] rounded-lg hover:bg-[#E0F2FE] transition-colors"
            >
              <Download className="w-4 h-4" />
              PDF Raporu İndir (.pdf)
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-300 hover:text-white rounded-lg bg-[#0d47a1]"
              aria-label="Kapat"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Rapor İçeriği */}
        <div className="p-6 space-y-5 max-h-[82vh] overflow-y-auto bg-[#f5f7fa]">
          {/* Üst Özet Kartı */}
          <div className="bg-white border border-[#BAE6FD] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono font-bold text-sm text-[#1a2b4a]">
                  {profile.anonymousCode}
                </span>
                <span className="font-bold text-sm text-[#1a2b4a]">
                  ({profile.title} · {profile.field})
                </span>
                <span className="px-2.5 py-0.5 rounded bg-emerald-50 text-[#15803D] border border-emerald-200 font-bold">
                  {evaluation.gradeLabel}
                </span>
              </div>
              <div className="text-[#475569]">
                <strong>Hedef Kadro:</strong> {posting.universityName} —{' '}
                {posting.department} ({posting.requiredTitle} · {posting.city})
              </div>
            </div>

            <div className="flex items-center gap-4 shrink-0 font-mono tabular-nums">
              <div className="text-right">
                <div className="text-[11px] text-[#475569]">
                  Kadro Prestij Endeksi
                </div>
                <div className="text-lg font-bold text-[#1a2b4a]">
                  {prestigeIndex} / 100
                </div>
              </div>
              <div className="h-9 w-px bg-[#BAE6FD]" />
              <div className="text-right">
                <div className="text-[11px] text-[#475569]">
                  8 Kriter YZ Skoru
                </div>
                <div className="text-2xl font-bold text-[#15803D]">
                  %{evaluation.totalScore}
                </div>
              </div>
            </div>
          </div>

          {/* KEY STRENGTH INDICATORS (Temel Güçlü Yön Göstergeleri) */}
          <div className="bg-white border border-[#BAE6FD] rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#BAE6FD] pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#00acc1]" />
                <h4 className="text-sm font-bold text-[#1a2b4a] font-display">
                  Key Strength Indicators (Temel Güçlü Yön Göstergeleri)
                </h4>
              </div>
              <span className="text-[11px] font-mono text-[#475569]">
                En Yüksek Performans Gösterilen 4 Kriter
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
              {keyStrengths.map((ks) => (
                <div
                  key={ks.code}
                  className="p-4 bg-[#f5f7fa] border border-[#BAE6FD] border-l-4 border-l-[#15803D] rounded-xl space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#1a2b4a]">
                      {ks.code} · {ks.title}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-50 text-[#15803D] border border-emerald-200 shrink-0">
                      {ks.badge} · %{ks.scorePct}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-white border border-[#BAE6FD] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#15803D]"
                      style={{ width: `${ks.scorePct}%` }}
                    />
                  </div>
                  <div className="text-[#1a2b4a] font-medium">
                    {ks.benchmarkText}
                  </div>
                  <div className="text-[11px] font-mono text-[#475569]">
                    Kazanılan Ağırlık: {ks.earned} / {ks.weight} Puan ·{' '}
                    {ks.summary}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* İK Komitesi Değerlendirme Önerisi */}
          <div className="bg-[#1565c0] text-white rounded-xl p-5 space-y-2 text-xs">
            <div className="flex items-center gap-2 text-[#E0F2FE] font-mono font-bold">
              <Award className="w-4 h-4" />
              ÜNİVERSİTE İK KOMİTESİ ATAMA DEĞERLENDİRME ÖZETİ
            </div>
            <p className="text-slate-200 leading-relaxed">
              {payload.hrRecommendation}
            </p>
          </div>

          {/* Yazdırılabilir A4 PDF Görünümü (Vektör Radar Grafiği + 8 Kriter Tablosu) */}
          {previewImageUrl && (
            <div className="bg-white border border-[#BAE6FD] rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-[#1a2b4a] flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
                  Oluşturulan Yazdırılabilir A4 PDF Raporu (8 Eksenli Radar Grafiği + Güçlü Yönler + Tablo)
                </span>
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 font-bold text-[#1a2b4a] bg-[#00acc1] rounded-lg hover:bg-[#E0F2FE]"
                >
                  <Download className="w-3.5 h-3.5" />
                  A4 PDF İndir (.pdf)
                </button>
              </div>
              <div className="border border-[#BAE6FD] rounded-lg overflow-hidden bg-slate-100 flex justify-center p-3">
                <img
                  src={previewImageUrl}
                  alt="8 Kriterli Radar Analiz Raporu A4 PDF Önizleme"
                  className="max-h-[560px] w-auto shadow-md rounded border border-slate-300"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
