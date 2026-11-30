import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ACADEMIC_TITLES,
  AcademicProfileRecord,
  AcademicTitle,
} from '../lib/matchingEngine';

export interface CandidateWithMatchScore {
  profile: AcademicProfileRecord;
  matchScore: number;
  pipelineStatus: 'pending_kvkk' | 'approved' | 'contracted' | 'initial';
}

interface UniversityKpiRechartsGridProps {
  candidates: CandidateWithMatchScore[];
  onSelectTitleFilter?: (title: AcademicTitle) => void;
  onSelectPipelineFilter?: (
    status: 'pending_kvkk' | 'approved' | 'contracted' | 'initial'
  ) => void;
  onSelectFieldFilter?: (field: string) => void;
}

const TITLE_SHORT_LABELS: Record<string, string> = {
  'Prof. Dr.': 'Prof.',
  'Doç. Dr.': 'Doç.',
  'Dr. Öğr. Üyesi': 'Dr.Öğr.',
  'Öğr. Gör. Dr.': 'Öğr.Gör.',
  'Arş. Gör. Dr.': 'Arş.Gör.',
};

const FIELD_SHORT_LABELS: Record<string, string> = {
  'Bilgisayar ve Bilişim Mühendisliği': 'Bilişim & YZ',
  'Elektrik-Elektronik ve Haberleşme': 'Elektrik-Elek.',
  'Makine, Endüstri ve Enerji Sistemleri': 'Endüstri & Enerji',
  'Tıp ve Sağlık Bilimleri': 'Tıp & Sağlık',
  'Hukuk, İktisat ve İşletme': 'Hukuk & İİBF',
  'Temel Bilimler ve Eğitim': 'Temel Bilimler',
};

const SKY_PALETTE = [
  '#1565c0', // Sky 600
  '#00acc1', // Sky 500
  '#00acc1', // Sky 400
  '#0d47a1', // Sky 700
  '#7DD3FC', // Sky 300
  '#0D9488', // Teal 600
];

export const UniversityKpiRechartsGrid: React.FC<
  UniversityKpiRechartsGridProps
> = ({
  candidates,
  onSelectTitleFilter,
  onSelectPipelineFilter,
  onSelectFieldFilter,
}) => {
  // 1. Academic Title Distribution
  const academicTitleData = useMemo(() => {
    return ACADEMIC_TITLES.map((title, idx) => {
      const count = candidates.filter((c) => c.profile.title === title).length;
      return {
        title,
        shortTitle: TITLE_SHORT_LABELS[title] || title,
        count,
        fill: SKY_PALETTE[idx % SKY_PALETTE.length],
      };
    });
  }, [candidates]);

  // 2. Current Pipeline Status Distribution
  const pipelineStatusData = useMemo(() => {
    const counts = {
      pending_kvkk: 0,
      approved: 0,
      contracted: 0,
      initial: 0,
    };
    candidates.forEach((c) => {
      counts[c.pipelineStatus] = (counts[c.pipelineStatus] || 0) + 1;
    });

    return [
      {
        key: 'pending_kvkk' as const,
        name: 'Pending KVKK',
        count: counts.pending_kvkk,
        fill: '#D97706', // Amber
      },
      {
        key: 'approved' as const,
        name: 'Approved',
        count: counts.approved,
        fill: '#059669', // Emerald
      },
      {
        key: 'contracted' as const,
        name: 'Contracted',
        count: counts.contracted,
        fill: '#1565c0', // Sky 600
      },
      {
        key: 'initial' as const,
        name: 'Initial',
        count: counts.initial,
        fill: '#00acc1', // Sky 400
      },
    ];
  }, [candidates]);

  // 3. Field of Expertise Distribution
  const fieldExpertiseData = useMemo(() => {
    const fieldMap = new Map<string, number>();
    candidates.forEach((c) => {
      const f = c.profile.field || 'Diğer';
      fieldMap.set(f, (fieldMap.get(f) || 0) + 1);
    });

    return Array.from(fieldMap.entries())
      .map(([field, count], idx) => ({
        field,
        shortField:
          FIELD_SHORT_LABELS[field] ||
          (field.length > 14 ? `${field.slice(0, 13)}…` : field),
        count,
        fill: SKY_PALETTE[idx % SKY_PALETTE.length],
      }))
      .sort((a, b) => b.count - a.count);
  }, [candidates]);

  // 4. Match Score Ranges Distribution
  const matchScoreRangesData = useMemo(() => {
    const brackets = [
      {
        range: '90-100%',
        label: '%90–100 (A+)',
        min: 90,
        max: 100,
        count: 0,
        fill: '#059669',
      },
      {
        range: '80-89%',
        label: '%80–89 (A)',
        min: 80,
        max: 89,
        count: 0,
        fill: '#1565c0',
      },
      {
        range: '70-79%',
        label: '%70–79 (B)',
        min: 70,
        max: 79,
        count: 0,
        fill: '#00acc1',
      },
      {
        range: '<70%',
        label: '<%70 (C)',
        min: 0,
        max: 69,
        count: 0,
        fill: '#D97706',
      },
    ];

    candidates.forEach((c) => {
      const score = Math.round(c.matchScore);
      for (const b of brackets) {
        if (score >= b.min && score <= b.max) {
          b.count += 1;
          break;
        }
      }
    });

    return brackets;
  }, [candidates]);

  return (
    <div
      id="university-kpi-recharts-grid"
      data-testid="university-kpi-recharts-grid"
      className="pt-3 border-t border-[#BAE6FD] space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#1565c0]">
            Interactive Recharts Visual Analytics · 4-Dimension Candidate Distribution
          </span>
          <h3 className="text-xs sm:text-sm font-bold text-[#1a2b4a] font-display">
            Aday Dağılım Grafikleri (Academic Title · Current Pipeline Status · Field of Expertise · Match Score Ranges)
          </h3>
        </div>
        <span className="text-[11px] font-mono font-semibold text-[#0d47a1] bg-[#f5f7fa] px-2.5 py-1 rounded-lg border border-[#BAE6FD]">
          Toplam Analiz Edilen Havuz: {candidates.length} Aday
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        {/* CHART 1: ACADEMIC TITLE */}
        <div
          id="kpi-chart-academic-title"
          data-testid="kpi-recharts-academic-title"
          className="p-3.5 rounded-xl bg-[#f5f7fa] border border-[#BAE6FD] flex flex-col justify-between space-y-2"
        >
          <div className="flex items-center justify-between gap-1.5">
            <span className="font-bold text-[#1a2b4a] text-[11px]">
              1. Academic Title
            </span>
            <span className="text-[10px] font-mono text-[#1565c0] font-semibold">
              Unvan Dağılımı
            </span>
          </div>

          <div className="w-full h-36">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={academicTitleData}
                margin={{ top: 6, right: 6, left: -24, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#BAE6FD"
                  vertical={false}
                />
                <XAxis
                  dataKey="shortTitle"
                  tick={{ fontSize: 10, fill: '#1a2b4a', fontWeight: 600 }}
                  axisLine={{ stroke: '#7DD3FC' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 10, fill: '#0d47a1' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#E0F2FE' }}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#00acc1',
                    borderRadius: '10px',
                    fontSize: '11px',
                    color: '#1a2b4a',
                  }}
                  formatter={(value) => [`${value ?? 0} Aday`, 'Aday Sayısı']}
                  labelFormatter={(_, payload) =>
                    payload?.[0]?.payload?.title || 'Academic Title'
                  }
                />
                <Bar
                  dataKey="count"
                  radius={[6, 6, 0, 0]}
                  className="cursor-pointer"
                >
                  {academicTitleData.map((entry) => (
                    <Cell
                      key={entry.title}
                      fill={entry.fill}
                      onClick={() => {
                        if (onSelectTitleFilter) {
                          onSelectTitleFilter(entry.title as AcademicTitle);
                        }
                      }}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] text-[#0d47a1] pt-1 border-t border-[#BAE6FD]/70">
            {academicTitleData
              .filter((d) => d.count > 0)
              .map((d) => (
                <span key={d.title} className="font-mono font-semibold">
                  {d.shortTitle}:{d.count}
                </span>
              ))}
          </div>
        </div>

        {/* CHART 2: CURRENT PIPELINE STATUS */}
        <div
          id="kpi-chart-pipeline-status"
          data-testid="kpi-recharts-pipeline-status"
          className="p-3.5 rounded-xl bg-[#f5f7fa] border border-[#BAE6FD] flex flex-col justify-between space-y-2"
        >
          <div className="flex items-center justify-between gap-1.5">
            <span className="font-bold text-[#1a2b4a] text-[11px]">
              2. Current Pipeline Status
            </span>
            <span className="text-[10px] font-mono text-[#1565c0] font-semibold">
              Süreç Durumu
            </span>
          </div>

          <div className="w-full h-36">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pipelineStatusData}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={26}
                  outerRadius={48}
                  paddingAngle={3}
                  className="cursor-pointer"
                >
                  {pipelineStatusData.map((entry) => (
                    <Cell
                      key={entry.key}
                      fill={entry.fill}
                      stroke="#FFFFFF"
                      strokeWidth={1.5}
                      onClick={() => {
                        if (onSelectPipelineFilter) {
                          onSelectPipelineFilter(entry.key);
                        }
                      }}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#00acc1',
                    borderRadius: '10px',
                    fontSize: '11px',
                    color: '#1a2b4a',
                  }}
                  formatter={(value, name) => [
                    `${value ?? 0} Aday`,
                    String(name ?? ''),
                  ]}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-1 text-[10px] text-[#1a2b4a] pt-1 border-t border-[#BAE6FD]/70">
            {pipelineStatusData.map((d) => (
              <span
                key={d.key}
                className="inline-flex items-center gap-1 font-mono font-semibold truncate"
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: d.fill }}
                />
                <span className="truncate">
                  {d.name}: {d.count}
                </span>
              </span>
            ))}
          </div>
        </div>

        {/* CHART 3: FIELD OF EXPERTISE */}
        <div
          id="kpi-chart-field-expertise"
          data-testid="kpi-recharts-field-of-expertise"
          className="p-3.5 rounded-xl bg-[#f5f7fa] border border-[#BAE6FD] flex flex-col justify-between space-y-2"
        >
          <div className="flex items-center justify-between gap-1.5">
            <span className="font-bold text-[#1a2b4a] text-[11px]">
              3. Field of Expertise
            </span>
            <span className="text-[10px] font-mono text-[#1565c0] font-semibold">
              Uzmanlık Alanı
            </span>
          </div>

          <div className="w-full h-36">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={fieldExpertiseData}
                layout="vertical"
                margin={{ top: 4, right: 12, left: 4, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#BAE6FD"
                  horizontal={false}
                />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fontSize: 10, fill: '#0d47a1' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="shortField"
                  width={78}
                  tick={{ fontSize: 9.5, fill: '#1a2b4a', fontWeight: 600 }}
                  axisLine={{ stroke: '#7DD3FC' }}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#E0F2FE' }}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#00acc1',
                    borderRadius: '10px',
                    fontSize: '11px',
                    color: '#1a2b4a',
                  }}
                  formatter={(value) => [`${value ?? 0} Aday`, 'Uzmanlık Alanı']}
                  labelFormatter={(_, payload) =>
                    payload?.[0]?.payload?.field || 'Field of Expertise'
                  }
                />
                <Bar
                  dataKey="count"
                  radius={[0, 6, 6, 0]}
                  className="cursor-pointer"
                >
                  {fieldExpertiseData.map((entry) => (
                    <Cell
                      key={entry.field}
                      fill={entry.fill}
                      onClick={() => {
                        if (onSelectFieldFilter) {
                          onSelectFieldFilter(entry.field);
                        }
                      }}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="flex items-center justify-between text-[10px] text-[#0d47a1] pt-1 border-t border-[#BAE6FD]/70 font-mono">
            <span>{fieldExpertiseData.length} Aktif Disiplin</span>
            <span className="font-semibold text-[#1565c0]">
              Lider: {fieldExpertiseData[0]?.shortField || '-'} (
              {fieldExpertiseData[0]?.count || 0})
            </span>
          </div>
        </div>

        {/* CHART 4: MATCH SCORE RANGES */}
        <div
          id="kpi-chart-match-score-ranges"
          data-testid="kpi-recharts-match-score-ranges"
          className="p-3.5 rounded-xl bg-[#f5f7fa] border border-[#BAE6FD] flex flex-col justify-between space-y-2"
        >
          <div className="flex items-center justify-between gap-1.5">
            <span className="font-bold text-[#1a2b4a] text-[11px]">
              4. Match Score Ranges
            </span>
            <span className="text-[10px] font-mono text-[#1565c0] font-semibold">
              Uyum Skoru Dağılımı
            </span>
          </div>

          <div className="w-full h-36">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={matchScoreRangesData}
                margin={{ top: 6, right: 6, left: -24, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#BAE6FD"
                  vertical={false}
                />
                <XAxis
                  dataKey="range"
                  tick={{ fontSize: 10, fill: '#1a2b4a', fontWeight: 600 }}
                  axisLine={{ stroke: '#7DD3FC' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 10, fill: '#0d47a1' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#E0F2FE' }}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#00acc1',
                    borderRadius: '10px',
                    fontSize: '11px',
                    color: '#1a2b4a',
                  }}
                  formatter={(value) => [`${value ?? 0} Aday`, 'Uyum Aralığı']}
                  labelFormatter={(_, payload) =>
                    payload?.[0]?.payload?.label || 'Match Score Range'
                  }
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {matchScoreRangesData.map((entry) => (
                    <Cell key={entry.range} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] text-[#0d47a1] pt-1 border-t border-[#BAE6FD]/70">
            {matchScoreRangesData.map((b) => (
              <span
                key={b.range}
                className="font-mono font-semibold"
                style={{ color: b.fill }}
              >
                {b.range}:{b.count}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
