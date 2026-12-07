import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import KpiCompareCards from '../components/KpiCompareCards';
import ComparisonTable from '../components/ComparisonTable';
import AiInsightCard from '../components/AiInsightCard';
import { buildMonthlyTrend, groupByDimension } from '../utils/aggregation';
import {
  formatCompactAxis,
  formatMoney,
  formatNumber,
  formatRoas,
  formatSignedMoney,
  formatSignedPercent,
  formatSignedPp,
} from '../utils/format';

const TREND_METRICS = [
  { id: 'adRevenue', label: '계약매출', currKey: 'currAdRevenue', prevKey: 'prevAdRevenue', type: 'money' },
  { id: 'spend', label: '광고비', currKey: 'currSpend', prevKey: 'prevSpend', type: 'money' },
  { id: 'conversions', label: '가입전환수', currKey: 'currConversions', prevKey: 'prevConversions', type: 'count' },
  { id: 'quotes', label: '보험료 산출수', currKey: 'currQuotes', prevKey: 'prevQuotes', type: 'count' },
  { id: 'roas', label: 'ROAS', currKey: 'currRoas', prevKey: 'prevRoas', type: 'roas' },
];

export default function PerformanceMonitorView({
  rows,
  total,
  hasCompare,
  periodLabel,
  compareLabel,
  compareShort,
  filterSummary,
  onNotify,
  onAskAi,
}) {
  const [trendMetric, setTrendMetric] = useState('adRevenue');
  const activeMetric = TREND_METRICS.find(m => m.id === trendMetric) || TREND_METRICS[0];

  const monthlyData = useMemo(() => buildMonthlyTrend(rows), [rows]);

  const aiInsight = useMemo(() => {
    const byProd = groupByDimension(rows, 'productGroup', hasCompare, 'adRevenue').items;
    const gainers = byProd.filter(b => (b.diff?.adRevenue || 0) > 0).sort((a, b) => b.diff.adRevenue - a.diff.adRevenue);
    const decliners = byProd.filter(b => (b.diff?.adRevenue || 0) < 0).sort((a, b) => a.diff.adRevenue - b.diff.adRevenue);

    const topGain = gainers[0];
    const topDrop = decliners[0];
    const evidence = [];

    if (hasCompare && topGain) {
      evidence.push(
        `[상승 1위] ${topGain.label}: 계약매출 ${formatSignedMoney(topGain.diff.adRevenue)} (${formatSignedPercent(topGain.diff.adRevenueRate)}) · 당기 ${formatMoney(topGain.current.adRevenue)} · ROAS ${formatRoas(topGain.current.roas, 1)} (${formatSignedPp(topGain.diff.roasPp)})`
      );
    } else if (!hasCompare && byProd[0]) {
      evidence.push(
        `[매출 1위] ${byProd[0].label}: 당기 계약매출 ${formatMoney(byProd[0].current.adRevenue)}, 가입 ${formatNumber(byProd[0].current.conversions)}건, ROAS ${formatRoas(byProd[0].current.roas, 1)}`
      );
    }

    if (hasCompare && topDrop) {
      evidence.push(
        `[하락 1위] ${topDrop.label}: 계약매출 ${formatSignedMoney(topDrop.diff.adRevenue)} (${formatSignedPercent(topDrop.diff.adRevenueRate)}) · 당기 ${formatMoney(topDrop.current.adRevenue)} · ROAS ${formatRoas(topDrop.current.roas, 1)} (${formatSignedPp(topDrop.diff.roasPp)})`
      );
    } else {
      evidence.push(
        `전사 평균 가입 CPA ${formatMoney(total.current.cpa)}, 보험료 산출→가입 전환율 ${total.current.cvr != null ? (total.current.cvr * 100).toFixed(2) : '—'}% 유지 중`
      );
    }

    const operations = [
      topGain
        ? `${topGain.label} 네이버 브랜드검색·파워링크 상위 입찰 강화 및 META 숏폼/릴스 주행거리 절감 소재 집중 집행`
        : '전사 주력 보험 상품군 검색 및 퍼포먼스 캠페인 상시 최적화 운영',
      topDrop
        ? `${topDrop.label} 시즌 전환기 유입 감소 및 기존 배너 소재 피로도 누적으로 클릭·산출 전환 하락`
        : '현재 필터 범위 내 주요 상품군이 비교 기간 대비 안정적인 성장 흐름 유지',
    ];

    const checks = [
      topGain
        ? `${topGain.label} 고효율 매체(네이버 검색·META) 예산 증액 시 한계 CPA 유지 구간 점검`
        : '상위 매출 상품군의 주간 보험료 산출→가입 전환율 추이 모니터링',
      topDrop
        ? `${topDrop.label} 랜딩 산출 퍼널 이탈 구간 점검 및 신규 소재 A/B 테스트 즉시 투입 권장`
        : '카카오모먼트 등 하위 효율 매체의 소재 교체 주기 단축 검토',
    ];

    return { evidence, operations, checks };
  }, [rows, total, hasCompare]);

  const formatTooltipValue = value => {
    if (activeMetric.type === 'money') return formatMoney(value);
    if (activeMetric.type === 'roas') return formatRoas(value, 1);
    return `${formatNumber(value)}건`;
  };

  return (
    <div className="cr-view">
      <KpiCompareCards total={total} hasCompare={hasCompare} compareShort={compareShort} />

      <section className="cr-panel">
        <div className="cr-panel-head">
          <div>
            <h2>월별 통합 성과 추이</h2>
            <p>올해(2026)와 전년(2025) 동기를 월별 두 선으로 비교하여 시즌성 및 성장 추세를 모니터링합니다.</p>
          </div>
          <div className="cr-segment" role="tablist" aria-label="월별 추이 지표 선택">
            {TREND_METRICS.map(m => (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={trendMetric === m.id}
                className={trendMetric === m.id ? 'active' : ''}
                onClick={() => setTrendMetric(m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="cr-chart-wrap" style={{ height: 300 }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={monthlyData} margin={{ top: 12, right: 24, left: 12, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e9eef6" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 12 }} axisLine={{ stroke: '#e2e8f0' }} tickLine={false} />
              <YAxis
                tickFormatter={v => (activeMetric.type === 'roas' ? `${v}%` : formatCompactAxis(v, activeMetric.type === 'money'))}
                tick={{ fill: '#64748b', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                width={66}
              />
              <Tooltip
                formatter={(value, name) => [formatTooltipValue(value), name]}
                contentStyle={{ borderRadius: 10, border: '1px solid #e2e8f0', boxShadow: '0 8px 24px rgba(15,23,42,0.08)', fontSize: 12 }}
              />
              <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
              <Line
                type="monotone"
                dataKey={activeMetric.currKey}
                name={`2026년 ${activeMetric.label}`}
                stroke="#FF5A1F"
                strokeWidth={2.6}
                dot={{ r: 3.5, fill: '#FF5A1F', strokeWidth: 0 }}
                activeDot={{ r: 5.5 }}
              />
              <Line
                type="monotone"
                dataKey={activeMetric.prevKey}
                name={`2025년 ${activeMetric.label}`}
                stroke="#94A3B8"
                strokeWidth={2}
                strokeDasharray="5 4"
                dot={{ r: 3, fill: '#94A3B8', strokeWidth: 0 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="cr-chart-foot">
          <span>
            <i className="cr-dot primary" /> 2026년 당해 연도 · <i className="cr-dot muted" /> 2025년 전년 동기
          </span>
          <span>11월(진행)은 전일(11/30) 누적 동일 일자 기준 집계</span>
        </div>
      </section>

      <ComparisonTable
        title="분류별 성과 비교"
        rows={rows}
        defaultDimension="productGroup"
        hasCompare={hasCompare}
        periodLabel={periodLabel}
        compareLabel={compareLabel}
        compareShort={compareShort}
        filterSummary={filterSummary}
        onNotify={onNotify}
      />

      <AiInsightCard
        title="AI 기반 성과 분석 (상승·하락 1위 원인 진단)"
        evidence={aiInsight.evidence}
        operations={aiInsight.operations}
        checks={aiInsight.checks}
        onAskAi={() => onAskAi('이번 기간 계약매출이 가장 크게 성장한 상품군과 하락한 매체는?')}
      />
    </div>
  );
}
