import React, { useMemo, useState } from 'react';

export type PipelineStatusKey =
  | 'pending_kvkk'
  | 'approved'
  | 'contracted'
  | 'initial';

export interface PipelineDistributionDatum {
  key: PipelineStatusKey;
  label: string;
  count: number;
  color: string;
  bgClass: string;
  textClass: string;
}

interface D3PieArcDatum {
  data: PipelineDistributionDatum;
  value: number;
  index: number;
  startAngle: number;
  endAngle: number;
  padAngle: number;
  percentage: number;
  pathD: string;
  centroid: [number, number];
}

/**
 * Pure D3-compatible pie() + arc() generator producing standard SVG arc paths
 * and centroids for a responsive donut chart.
 */
function computeD3DonutArcs(
  dataset: PipelineDistributionDatum[],
  innerRadius: number,
  outerRadius: number,
  padAngle = 0.035
): D3PieArcDatum[] {
  const total = dataset.reduce((acc, item) => acc + Math.max(0, item.count), 0);
  const fullCircle = Math.PI * 2;

  if (total === 0) {
    return [];
  }

  const nonZeroCount = dataset.filter((d) => d.count > 0).length;
  const effectivePad = nonZeroCount > 1 ? padAngle : 0;
  const availableAngle = Math.max(0, fullCircle - nonZeroCount * effectivePad);

  let currentAngle = -Math.PI / 2; // Start at 12 o'clock

  const polarToCartesian = (radius: number, angleRad: number): [number, number] => [
    Number((radius * Math.cos(angleRad)).toFixed(3)),
    Number((radius * Math.sin(angleRad)).toFixed(3)),
  ];

  const buildSvgArcPath = (
    startAngle: number,
    endAngle: number,
    rInner: number,
    rOuter: number
  ): string => {
    const delta = Math.min(fullCircle - 0.0001, Math.max(0, endAngle - startAngle));
    if (delta <= 0.0001) return '';

    const actualEnd = startAngle + delta;
    const largeArcFlag = delta > Math.PI ? 1 : 0;

    const [x0, y0] = polarToCartesian(rOuter, startAngle);
    const [x1, y1] = polarToCartesian(rOuter, actualEnd);
    const [x2, y2] = polarToCartesian(rInner, actualEnd);
    const [x3, y3] = polarToCartesian(rInner, startAngle);

    return [
      `M ${x0} ${y0}`,
      `A ${rOuter} ${rOuter} 0 ${largeArcFlag} 1 ${x1} ${y1}`,
      `L ${x2} ${y2}`,
      `A ${rInner} ${rInner} 0 ${largeArcFlag} 0 ${x3} ${y3}`,
      'Z',
    ].join(' ');
  };

  return dataset.map((item, index) => {
    const value = Math.max(0, item.count);
    const percentage = total > 0 ? Math.round((value / total) * 100) : 0;

    if (value === 0) {
      return {
        data: item,
        value: 0,
        index,
        startAngle: currentAngle,
        endAngle: currentAngle,
        padAngle: 0,
        percentage: 0,
        pathD: '',
        centroid: [0, 0],
      };
    }

    const sliceAngle = (value / total) * availableAngle;
    const startAngle = currentAngle;
    const endAngle = startAngle + sliceAngle;
    currentAngle = endAngle + effectivePad;

    const midAngle = (startAngle + endAngle) / 2;
    const midRadius = (innerRadius + outerRadius) / 2;

    return {
      data: item,
      value,
      index,
      startAngle,
      endAngle,
      padAngle: effectivePad,
      percentage,
      pathD: buildSvgArcPath(startAngle, endAngle, innerRadius, outerRadius),
      centroid: polarToCartesian(midRadius, midAngle),
    };
  });
}

interface PipelineStatusDonutChartProps {
  pendingKvkkCount: number;
  approvedCount: number;
  contractedCount: number;
  initialCount: number;
  activeFilterStatus: 'ALL' | PipelineStatusKey;
  onSelectStatusFilter: (status: PipelineStatusKey) => void;
}

export const PipelineStatusDonutChart: React.FC<PipelineStatusDonutChartProps> = ({
  pendingKvkkCount,
  approvedCount,
  contractedCount,
  initialCount,
  activeFilterStatus,
  onSelectStatusFilter,
}) => {
  const [hoveredKey, setHoveredKey] = useState<PipelineStatusKey | null>(null);

  const dataset: PipelineDistributionDatum[] = useMemo(
    () => [
      {
        key: 'pending_kvkk',
        label: 'Pending KVKK',
        count: pendingKvkkCount,
        color: '#D68910',
        bgClass: 'bg-amber-50 border-amber-200',
        textClass: 'text-[#D68910]',
      },
      {
        key: 'approved',
        label: 'Approved',
        count: approvedCount,
        color: '#15803D',
        bgClass: 'bg-emerald-50 border-emerald-200',
        textClass: 'text-[#15803D]',
      },
      {
        key: 'contracted',
        label: 'Contracted',
        count: contractedCount,
        color: '#0d47a1',
        bgClass: 'bg-blue-50 border-blue-200',
        textClass: 'text-[#0d47a1]',
      },
      {
        key: 'initial',
        label: 'Initial',
        count: initialCount,
        color: '#64748B',
        bgClass: 'bg-slate-100 border-slate-200',
        textClass: 'text-slate-600',
      },
    ],
    [pendingKvkkCount, approvedCount, contractedCount, initialCount]
  );

  const totalCandidates = useMemo(
    () => dataset.reduce((sum, item) => sum + item.count, 0),
    [dataset]
  );

  const arcs = useMemo(
    () => computeD3DonutArcs(dataset, 30, 48, 0.04),
    [dataset]
  );

  const focusedArc = useMemo(() => {
    if (hoveredKey) {
      return arcs.find((a) => a.data.key === hoveredKey) || null;
    }
    if (activeFilterStatus !== 'ALL') {
      return arcs.find((a) => a.data.key === activeFilterStatus) || null;
    }
    return null;
  }, [arcs, hoveredKey, activeFilterStatus]);

  return (
    <div
      id="candidate-pool-pipeline-donut-chart"
      data-testid="candidate-pool-d3-donut-chart"
      data-d3-chart="pipeline-status-donut"
      className="p-3.5 rounded-xl bg-[#f5f7fa] border border-[#BAE6FD] flex flex-col sm:flex-row items-center justify-between gap-4"
    >
      {/* Left: D3 SVG Donut Chart with Interactive Arcs & Center Readout */}
      <div className="flex items-center gap-3.5 shrink-0">
        <div className="relative w-28 h-28 flex items-center justify-center shrink-0">
          <svg
            viewBox="-56 -56 112 112"
            width={112}
            height={112}
            role="img"
            aria-label="D3 Pipeline Status Distribution Donut Chart (Pending KVKK, Approved, Contracted, Initial)"
            className="d3-donut-svg overflow-visible"
          >
            {/* Subtle background track ring */}
            <circle
              cx={0}
              cy={0}
              r={39}
              fill="none"
              stroke="#BAE6FD"
              strokeWidth={18}
            />

            <g className="d3-donut-arcs-group">
              {arcs.map((arc) => {
                if (!arc.pathD) return null;
                const isHovered = hoveredKey === arc.data.key;
                const isSelected = activeFilterStatus === arc.data.key;
                const isDimmed =
                  (hoveredKey && !isHovered) ||
                  (!hoveredKey &&
                    activeFilterStatus !== 'ALL' &&
                    !isSelected);

                return (
                  <path
                    key={arc.data.key}
                    d={arc.pathD}
                    fill={arc.data.color}
                    stroke="#FFFFFF"
                    strokeWidth={1.5}
                    data-testid={`d3-donut-slice-${arc.data.key}`}
                    data-pipeline-status={arc.data.label}
                    data-count={arc.value}
                    data-percentage={arc.percentage}
                    onMouseEnter={() => setHoveredKey(arc.data.key)}
                    onMouseLeave={() => setHoveredKey(null)}
                    onClick={() => onSelectStatusFilter(arc.data.key)}
                    className={`d3-arc-slice cursor-pointer transition-all duration-200 ease-out ${
                      isHovered || isSelected ? 'scale-105' : ''
                    }`}
                    style={{
                      opacity: isDimmed ? 0.45 : 1,
                      transformOrigin: '0px 0px',
                    }}
                  >
                    <title>
                      {`${arc.data.label}: ${arc.value} Aday (%${arc.percentage})`}
                    </title>
                  </path>
                );
              })}
            </g>
          </svg>

          {/* Center Donut Readout */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-2">
            {focusedArc ? (
              <>
                <span
                  className="text-sm font-bold font-mono tabular-nums leading-none"
                  style={{ color: focusedArc.data.color }}
                >
                  %{focusedArc.percentage}
                </span>
                <span className="text-[9px] font-bold text-[#1a2b4a] truncate max-w-[54px] mt-0.5">
                  {focusedArc.data.label}
                </span>
                <span className="text-[9px] font-mono text-[#475569]">
                  {focusedArc.value} Aday
                </span>
              </>
            ) : (
              <>
                <span className="text-base font-bold font-mono tabular-nums text-[#1a2b4a] leading-none">
                  {totalCandidates}
                </span>
                <span className="text-[9px] font-semibold uppercase tracking-wider text-[#475569] mt-0.5">
                  Pipeline
                </span>
              </>
            )}
          </div>
        </div>

        <div className="space-y-1 text-xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#1565c0]">
            D3 Pipeline Dağılımı
          </div>
          <div className="font-bold text-[#1a2b4a] text-xs sm:text-sm font-display">
            Süreç Durumu Dağılım Grafiği
          </div>
          <p className="text-[11px] text-[#475569] leading-snug max-w-xs">
            Dilimlerin üzerine gelerek oranları inceleyebilir veya tıklayarak
            havuzu ilgili duruma göre filtreleyebilirsiniz.
          </p>
        </div>
      </div>

      {/* Right: Compact High-Density Pipeline Distribution Matrix */}
      <div className="w-full sm:w-auto grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        {arcs.map((arc) => {
          const isSelected = activeFilterStatus === arc.data.key;
          return (
            <button
              key={arc.data.key}
              type="button"
              onClick={() => onSelectStatusFilter(arc.data.key)}
              onMouseEnter={() => setHoveredKey(arc.data.key)}
              onMouseLeave={() => setHoveredKey(null)}
              data-testid={`d3-donut-legend-${arc.data.key}`}
              className={`px-3 py-2 rounded-xl border text-left transition-all flex flex-col justify-between gap-1 ${
                isSelected
                  ? 'bg-white border-[#1565c0] ring-1 ring-[#1565c0] shadow-xs'
                  : 'bg-white/80 border-[#BAE6FD] hover:border-[#00acc1]'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="inline-flex items-center gap-1.5 font-bold text-[10px] text-[#1a2b4a] truncate">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: arc.data.color }}
                  />
                  <span className="truncate">{arc.data.label}</span>
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2 pt-0.5">
                <span
                  className="text-sm font-bold font-mono tabular-nums"
                  style={{ color: arc.data.color }}
                >
                  {arc.value}
                </span>
                <span className="text-[10px] font-mono font-semibold text-[#475569]">
                  %{arc.percentage}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
