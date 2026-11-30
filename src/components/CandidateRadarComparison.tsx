import React, { useState } from 'react';
import {
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import {
  Download,
  Eye,
  FileBarChart2,
  Sparkles,
} from 'lucide-react';
import {
  AcademicProfileRecord,
  EightCriteriaMatchResult,
  JobPostingRecord,
} from '../lib/matchingEngine';
import {
  buildMatchReportPayload,
  generateAndDownloadMatchReportPdf,
  MatchReportPdfPayload,
} from '../lib/matchReportPdfGenerator';
import { MatchReportPreviewModal } from './MatchReportPreviewModal';

interface CandidateRadarComparisonProps {
  candidates: {
    profile: AcademicProfileRecord;
    evaluation: EightCriteriaMatchResult;
  }[];
  selectedCandidateId: string;
  onSelectCandidate: (profileId: string) => void;
  posting: JobPostingRecord;
}

const SHORT_CRITERIA_LABELS: Record<string, string> = {
  publications: '01. Yayın (%25)',
  discipline: '02. Uzmanlık (%20)',
  title: '03. Unvan (%15)',
  location: '04. Konum (%12)',
  salary: '05. Maaş (%10)',
  conditions: '06. Koşullar (%8)',
  language: '07. Dil (%7)',
  experience: '08. Deneyim (%3)',
};

export const CandidateRadarComparison: React.FC<CandidateRadarComparisonProps> = ({
  candidates,
  selectedCandidateId,
  onSelectCandidate,
  posting,
}) => {
  const [reportModalState, setReportModalState] = useState<{
    payload: MatchReportPdfPayload;
    previewImageUrl: string;
  } | null>(null);

  if (candidates.length === 0) {
    return null;
  }

  const activeEntry =
    candidates.find((c) => c.profile.id === selectedCandidateId) || candidates[0];
  const { profile, evaluation } = activeEntry;

  const radarData = evaluation.breakdown.map((item) => {
    const candidatePct =
      item.weight > 0 ? Math.round((item.earned / item.weight) * 100) : 0;
    return {
      criterion: `${item.label.split(' ')[0]} ${item.label.split(' ')[1]} (%${item.weight})`,
      shortLabel: SHORT_CRITERIA_LABELS[item.key] || item.label,
      fullLabel: item.label,
      candidatePct,
      requirementPct: 100,
      earnedPoints: item.earned,
      maxWeight: item.weight,
      detail: item.detail,
    };
  });

  // Compute live Key Strength Indicators for the selected candidate
  const reportPreviewPayload = buildMatchReportPayload(
    profile,
    posting,
    evaluation
  );

  const handleGenerateMatchReport = (autoDownloadPdf: boolean) => {
    const { payload, previewImageUrl } = generateAndDownloadMatchReportPdf(
      profile,
      posting,
      evaluation,
      autoDownloadPdf
    );
    setReportModalState({
      payload,
      previewImageUrl,
    });
  };

  return (
    <div className="bg-white border border-[#BAE6FD] rounded-xl p-6 space-y-5">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-[#BAE6FD] pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569]">
            <span>8 Kriterli YZ Radar Analizi</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-[#1a2b4a]">{posting.requiredTitle}</span>
            <span aria-hidden="true">·</span>
            <span>{posting.universityName}</span>
          </div>
          <h3 className="text-base font-bold text-[#1a2b4a] mt-0.5 font-display">
            Aday Performansı ({profile.anonymousCode}) ve İlan Hedef Kriterleri
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Interactive Candidate Switcher Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg">
            {candidates.map((entry) => {
              const isSelected = entry.profile.id === profile.id;
              return (
                <button
                  key={entry.profile.id}
                  type="button"
                  onClick={() => onSelectCandidate(entry.profile.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 font-mono tabular-nums ${
                    isSelected
                      ? 'bg-[#1565c0] text-[#00acc1] font-semibold'
                      : 'text-[#1a2b4a] hover:bg-white'
                  }`}
                >
                  {entry.profile.anonymousCode} (%{entry.evaluation.totalScore})
                </button>
              );
            })}
          </div>

          {/* Generate Match Report (PDF) Action Buttons */}
          <button
            type="button"
            onClick={() => handleGenerateMatchReport(false)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#1a2b4a] bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
            title="8 kriterli radar raporunu ve güçlü yön göstergelerini önizle"
          >
            <Eye className="w-3.5 h-3.5 text-[#1a2b4a]" />
            Raporu Önizle
          </button>

          <button
            type="button"
            onClick={() => handleGenerateMatchReport(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#1a2b4a] bg-[#00acc1] rounded-lg hover:bg-[#E0F2FE] transition-colors whitespace-nowrap shrink-0 shadow-xs"
          >
            <FileBarChart2 className="w-3.5 h-3.5" />
            Generate Match Report (PDF)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Left 7 Cols: Recharts Radar Chart */}
        <div className="lg:col-span-7 h-80 w-full bg-[#f5f7fa] border border-[#BAE6FD] rounded-xl p-3">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
              <PolarGrid stroke="#d6d1c7" />
              <PolarAngleAxis
                dataKey="shortLabel"
                tick={{ fill: '#1a2b4a', fontSize: 11, fontWeight: 600 }}
              />
              <PolarRadiusAxis
                angle={30}
                domain={[0, 100]}
                tick={{ fill: '#475569', fontSize: 10 }}
                tickFormatter={(v) => `%${v}`}
              />
              <Radar
                name={`İlan Hedef Kriteri (${posting.requiredTitle})`}
                dataKey="requirementPct"
                stroke="#00acc1"
                strokeWidth={2}
                strokeDasharray="4 4"
                fill="#00acc1"
                fillOpacity={0.16}
              />
              <Radar
                name={`Aday Performansı (${profile.anonymousCode})`}
                dataKey="candidatePct"
                stroke="#1a2b4a"
                strokeWidth={2.2}
                fill="#1a2b4a"
                fillOpacity={0.32}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  const row = payload[0].payload as (typeof radarData)[number];
                  return (
                    <div className="bg-[#1565c0] text-white text-xs p-3 rounded-lg shadow-md border border-[#00acc1]/40 space-y-1">
                      <div className="font-semibold text-white">{row.fullLabel}</div>
                      <div className="font-mono tabular-nums text-[#E0F2FE]">
                        Kazanılan: {row.earnedPoints} / {row.maxWeight} Puan (%{row.candidatePct})
                      </div>
                      <div className="text-[11px] text-slate-300">{row.detail}</div>
                    </div>
                  );
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
            </RadarChart>
          </ResponsiveContainer>
        </div>

        {/* Right 5 Cols: 8 Criteria Breakdown Table */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-[#BAE6FD]">
            <div>
              <div className="text-xs text-[#475569]">Seçili Aday Skoru</div>
              <div className="text-sm font-bold text-[#1a2b4a]">
                {profile.anonymousCode} · {profile.title}
              </div>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold font-mono tabular-nums text-[#1a2b4a]">
                %{evaluation.totalScore}
              </div>
              <div className="text-[11px] text-[#15803D] font-semibold">
                {evaluation.gradeLabel}
              </div>
            </div>
          </div>

          <div className="divide-y divide-[#BAE6FD] text-xs">
            {radarData.map((row) => (
              <div
                key={row.fullLabel}
                className="py-1.5 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="font-medium text-[#1a2b4a] truncate">
                    {row.fullLabel}
                  </div>
                  <div className="text-[11px] text-[#475569] truncate">
                    {row.detail}
                  </div>
                </div>
                <div className="text-right font-mono tabular-nums shrink-0">
                  <span className="font-bold text-[#1a2b4a]">
                    {row.earnedPoints}/{row.maxWeight}
                  </span>
                  <span className="text-[#475569] ml-1.5">(%{row.candidatePct})</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Key Strength Indicators (Temel Güçlü Yön Göstergeleri) Strip + Printable PDF Report Bar */}
      <div className="pt-4 border-t border-[#BAE6FD] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs">
            <Sparkles className="w-4 h-4 text-[#00acc1]" />
            <span className="font-bold text-[#1a2b4a] font-display">
              Key Strength Indicators (Adayın Öne Çıkan 4 Güçlü Yön Göstergesi)
            </span>
          </div>
          <span className="text-[11px] font-mono text-[#475569]">
            Kadro Prestij Endeksi:{' '}
            <strong className="text-[#15803D]">
              {reportPreviewPayload.prestigeIndex}/100
            </strong>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {reportPreviewPayload.keyStrengths.map((ks) => (
            <div
              key={ks.code}
              className="p-3 bg-[#f5f7fa] border border-[#BAE6FD] border-l-4 border-l-[#15803D] rounded-lg space-y-1.5"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-bold text-[#1a2b4a] truncate">
                  {ks.title}
                </span>
                <span className="font-mono font-bold text-[#15803D] shrink-0">
                  %{ks.scorePct}
                </span>
              </div>
              <div className="text-[10px] font-mono font-semibold text-[#1565c0]">
                {ks.badge} ({ks.earned}/{ks.weight} Puan)
              </div>
              <div className="text-[11px] text-[#475569] line-clamp-2">
                {ks.benchmarkText}
              </div>
            </div>
          ))}
        </div>

        <div className="bg-[#1565c0] text-white rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
          <div className="space-y-0.5">
            <div className="text-[11px] font-mono text-[#E0F2FE]">
              ÜNİVERSİTE İK KOMİTESİ YAZDIRILABİLİR RAPORU
            </div>
            <p className="text-slate-300">
              {profile.anonymousCode} ({profile.title}) için 8 eksenli radar grafiği, güçlü yön
              göstergeleri ve mali projeksiyonu içeren A4 PDF raporunu indirin.
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleGenerateMatchReport(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 font-bold text-[#1a2b4a] bg-[#00acc1] rounded-lg hover:bg-[#E0F2FE] transition-colors shrink-0"
          >
            <Download className="w-4 h-4" />
            Generate Match Report (PDF İndir)
          </button>
        </div>
      </div>

      {/* Printable Match Report Preview Modal */}
      <MatchReportPreviewModal
        payload={reportModalState?.payload || null}
        previewImageUrl={reportModalState?.previewImageUrl}
        onClose={() => setReportModalState(null)}
      />
    </div>
  );
};
