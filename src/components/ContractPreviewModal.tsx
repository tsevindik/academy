import React from 'react';
import {
  CheckCircle2,
  Download,
  FileSignature,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  ContractPdfPayload,
  generateAndDownloadContractPdf,
} from '../lib/contractPdfGenerator';

interface ContractPreviewModalProps {
  payload: ContractPdfPayload | null;
  previewImageUrl?: string;
  onClose: () => void;
}

export const ContractPreviewModal: React.FC<ContractPreviewModalProps> = ({
  payload,
  previewImageUrl,
  onClose,
}) => {
  if (!payload) return null;

  const handleDownloadPdf = () => {
    generateAndDownloadContractPdf(payload, true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 overflow-y-auto">
      <div className="bg-white border-2 border-[#00acc1] rounded-2xl max-w-4xl w-full overflow-hidden shadow-2xl my-8">
        {/* Modal Üst Başlık */}
        <div className="bg-[#1565c0] text-white px-6 py-4 flex flex-wrap items-center justify-between gap-4 border-b border-[#00acc1]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#00acc1]/20 border border-[#00acc1] flex items-center justify-center text-[#E0F2FE]">
              <FileSignature className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-mono text-[#E0F2FE]">
                RESMİ DİJİTAL SÖZLEŞME BELGESİ · NO: {payload.contractNo}
              </div>
              <h3 className="text-base font-bold text-white font-display">
                Akademik İstihdam ve Başarı Ücreti Sözleşmesi (PDF)
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-[#1a2b4a] bg-[#00acc1] rounded-lg hover:bg-[#E0F2FE] transition-colors"
            >
              <Download className="w-4 h-4" />
              Sözleşmeyi PDF İndir (.pdf)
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

        {/* Sözleşme Özet Kartları (Taraflar, Başarı Ücreti ve Şartlar) */}
        <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto bg-[#f5f7fa]">
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5 text-[#1565c0]">
              <CheckCircle2 className="w-5 h-5 text-[#15803D] shrink-0" />
              <div>
                <div className="font-bold">
                  Dijital Sözleşme İmzalandı ve Otomatik PDF Oluşturuldu
                </div>
                <div className="text-[#475569] font-mono">
                  İmza Zaman Damgası: {payload.signedAt} · SHA-256:{' '}
                  {payload.signatureHash.slice(0, 28)}...
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 font-semibold text-white bg-[#15803D] rounded-lg hover:opacity-95 shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              PDF Dosyasını Tekrar İndir
            </button>
          </div>

          {/* 1. Taraflar */}
          <div className="bg-white border border-[#BAE6FD] rounded-xl p-5 space-y-3 text-xs">
            <div className="text-xs font-bold text-[#1a2b4a] font-display border-b border-[#BAE6FD] pb-2">
              1. SÖZLEŞMENİN TARAFLARI
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="p-3.5 bg-[#f5f7fa] rounded-lg border-l-4 border-[#00acc1] space-y-1">
                <div className="text-[11px] font-mono text-[#475569] font-bold">
                  TARAF A · ARACI KURUM
                </div>
                <div className="font-bold text-[#1a2b4a]">
                  {payload.agencyName}
                </div>
                <div className="text-[#475569]">
                  İŞKUR Özel İstihdam Bürosu & KVKK Veri Sorumlusu
                </div>
              </div>

              <div className="p-3.5 bg-[#f5f7fa] rounded-lg border-l-4 border-[#1565c0] space-y-1">
                <div className="text-[11px] font-mono text-[#475569] font-bold">
                  TARAF B · İŞVEREN ÜNİVERSİTE
                </div>
                <div className="font-bold text-[#1a2b4a]">
                  {payload.universityName}
                </div>
                <div className="text-[#475569]">
                  {payload.department} · {payload.universityCity} (
                  {payload.workMode})
                </div>
              </div>

              <div className="p-3.5 bg-[#f5f7fa] rounded-lg border-l-4 border-[#15803D] space-y-1">
                <div className="text-[11px] font-mono text-[#475569] font-bold">
                  TARAF C · ÖĞRETİM ELEMANI
                </div>
                <div className="font-bold text-[#1a2b4a]">
                  {payload.candidateName} ({payload.candidateTitle})
                </div>
                <div className="text-[#475569] font-mono">
                  Kod: {payload.candidateAnonymousCode} · YDS:{' '}
                  {payload.candidateLanguageScore} · H: {payload.candidateHIndex}
                </div>
              </div>
            </div>
          </div>

          {/* 2. Başarı Ücreti ve Garanti Saat Mali Şartları */}
          <div className="bg-[#1565c0] text-white rounded-xl p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[#00acc1]/40 pb-2">
              <span className="font-bold text-[#E0F2FE] font-display text-sm">
                2. BAŞARI ÜCRETİ VE GARANTİ SAAT MALİ TABLOSU
              </span>
              <span className="font-mono text-[#E0F2FE]">
                YZ Eşleşme Skoru: %{payload.matchScore}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 font-mono tabular-nums">
              <div className="p-3 bg-[#0d47a1] rounded-lg">
                <div className="text-[11px] text-slate-300">Aylık Brüt Maaş</div>
                <div className="text-base font-bold text-white mt-1">
                  ₺{payload.monthlyGrossSalaryTl.toLocaleString('tr-TR')}
                </div>
              </div>
              <div className="p-3 bg-[#0d47a1] rounded-lg">
                <div className="text-[11px] text-slate-300">
                  Uygulanan Çarpan
                </div>
                <div className="text-base font-bold text-[#E0F2FE] mt-1">
                  {payload.multiplier.toString().replace('.', ',')} × Brüt Maaş
                </div>
              </div>
              <div className="p-3 bg-[#0d47a1] rounded-lg border border-[#00acc1]">
                <div className="text-[11px] text-[#E0F2FE]">
                  Toplam Başarı Ücreti
                </div>
                <div className="text-base font-bold text-[#00acc1] mt-1">
                  ₺{payload.successFeeTl.toLocaleString('tr-TR')}
                </div>
              </div>
              <div className="p-3 bg-[#0d47a1] rounded-lg">
                <div className="text-[11px] text-slate-300">
                  Öğretim Elemanı Bedeli
                </div>
                <div className="text-base font-bold text-[#15803D] mt-1">
                  ₺0 (Ücretsiz)
                </div>
              </div>
            </div>

            <div className="p-3 bg-[#0d47a1]/70 rounded-lg border border-[#00acc1]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2 font-mono">
              <span className="text-slate-300">
                Garanti Saat = ({payload.weeklyHours} Saat/Hafta ×{' '}
                {payload.semesterWeeks} Hafta) ÷ 3 ={' '}
                <strong className="text-[#E0F2FE]">
                  {payload.guaranteedHours} Saat Garanti
                </strong>
              </span>
              <span className="text-white font-bold">
                Garanti Ders Hakedişi: ₺
                {payload.guaranteedOnlinePaymentTl.toLocaleString('tr-TR')}
              </span>
            </div>
          </div>

          {/* 3. Sözleşme Şartları Özeti */}
          <div className="bg-white border border-[#BAE6FD] rounded-xl p-5 space-y-2.5 text-xs">
            <div className="text-xs font-bold text-[#1a2b4a] font-display border-b border-[#BAE6FD] pb-2 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#15803D]" />
              3. SÖZLEŞME ŞARTLARI VE HUKUKİ HÜKÜMLER
            </div>
            <ul className="space-y-1.5 text-[#0d47a1] leading-relaxed list-disc pl-4">
              <li>
                <strong>Konu ve Kapsam:</strong> {payload.universityName} (
                {payload.department}) kadro/ders ihtiyacı için{' '}
                {payload.candidateName} ({payload.candidateAnonymousCode}) ile
                yapılan eşleştirme sözleşmesidir.
              </li>
              <li>
                <strong>İŞKUR Mevzuatı Uyumu:</strong> 4904 sayılı Kanun gereği
                öğretim elemanından hiçbir ücret veya komisyon talep edilmez.
              </li>
              <li>
                <strong>Başarı Ücreti Tahakkuku:</strong> Dil şartsız pozisyonda
                2× Brüt Maaş, YDS ≥ 85 / IELTS 7.0+ / TOEFL ≥ 90 dil şartlı
                pozisyonda 2,5× Brüt Maaş uygulanır. Atama onayından itibaren 15
                iş günü içinde ödenir.
              </li>
              <li>
                <strong>Garanti Saat Güvencesi:</strong> Saatlik ve online
                derslerde (Haftalık Saat × Dönem Haftası) ÷ 3 formülüyle{' '}
                {payload.guaranteedHours} saatlik ders ücreti garanti
                edilmektedir.
              </li>
              <li>
                <strong>6698 Sayılı KVKK ve 90 Gün Kadro Garantisi:</strong>{' '}
                Kişisel veriler yalnızca açık rıza ve Admin onayıyla paylaşılmış
                olup, ilk 90 gün içinde ayrılık durumunda ücretsiz yedek aday
                garantisi geçerlidir.
              </li>
            </ul>
          </div>

          {/* 4. Oluşturulan A4 PDF Sayfa Görünümü */}
          {previewImageUrl && (
            <div className="bg-white border border-[#BAE6FD] rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#1a2b4a]">
                  Oluşturulan A4 PDF Belgesi Önizlemesi
                </span>
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#1a2b4a] hover:underline"
                >
                  <Download className="w-3.5 h-3.5" />
                  A4 PDF İndir
                </button>
              </div>
              <div className="border border-[#BAE6FD] rounded-lg overflow-hidden bg-slate-100 flex justify-center p-3">
                <img
                  src={previewImageUrl}
                  alt="Dijital Sözleşme PDF Önizleme"
                  className="max-h-[520px] w-auto shadow-md rounded border border-slate-300"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
