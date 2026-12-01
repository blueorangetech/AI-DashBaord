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
  { id: 'adRevenue', label: '광고매출', currKey: 'currAdRevenue', prevKey: 'prevAdRevenue', type: 'money' },
  { id: 'spend', label: '광고비', currKey: 'currSpend', prevKey: 'prevSpend', type: 'money' },
  { id: 'roas', label: 'ROAS', currKey: 'currRoas', prevKey: 'prevRoas', type: 'roas' },
  { id: 'impressions', label: '노출수', currKey: 'currImpressions', prevKey: 'prevImpressions', type: 'count' },
  { id: 'clicks', label: '클릭수', currKey: 'currClicks', prevKey: 'prevClicks', type: 'count' },
];

export default function IntegratedAdView({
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
    const byBrand = groupByDimension(rows, 'brand', hasCompare, 'adRevenue').items;
    const gainers = byBrand.filter(b => (b.diff?.adRevenue || 0) > 0).sort((a, b) => b.diff.adRevenue - a.diff.adRevenue);
    const decliners = byBrand.filter(b => (b.diff?.adRevenue || 0) < 0).sort((a, b) => a.diff.adRevenue - b.diff.adRevenue);

    const topGain = gainers[0];
    const topDrop = decliners[0];
    const evidence = [];

    if (hasCompare && topGain) {
      evidence.push(
        `[상승 1위] ${topGain.label}: 광고매출 ${formatSignedMoney(topGain.diff.adRevenue)} (${formatSignedPercent(topGain.diff.adRevenueRate)}) · 당기 ${formatMoney(topGain.current.adRevenue)} · ROAS ${formatRoas(topGain.current.roas, 1)} (${formatSignedPp(topGain.diff.roasPp)})`
      );
    } else if (!hasCompare && byBrand[0]) {
      evidence.push(
        `[매출 1위] ${byBrand[0].label}: 당기 광고매출 ${formatMoney(byBrand[0].current.adRevenue)}, ROAS ${formatRoas(byBrand[0].current.roas, 1)}, 구매전환수 ${formatNumber(byBrand[0].current.conversions)}건`
      );
    }

    if (hasCompare && topDrop) {
      evidence.push(
        `[하락 1위] ${topDrop.label}: 광고매출 ${formatSignedMoney(topDrop.diff.adRevenue)} (${formatSignedPercent(topDrop.diff.adRevenueRate)}) · 당기 ${formatMoney(topDrop.current.adRevenue)} · ROAS ${formatRoas(topDrop.current.roas, 1)} (${formatSignedPp(topDrop.diff.roasPp)})`
      );
    }

    if (!evidence.length) {
      evidence.push('선택된 필터 조건에 해당하는 비교 데이터가 충분하지 않습니다.');
    }

    const operations = [
      topGain
        ? `${topGain.label} 주력 SKU 네이버 쇼핑검색 상위 노출 입찰 강화 및 META 협력광고 멀티팩 소재 집행`
        : '전사 주력 브랜드 검색 및 쇼핑검색 캠페인 상시 최적화 운영',
      topDrop
        ? `${topDrop.label} 디스플레이·비즈보드 소재 교체 주기 지연 및 경쟁사 시즌 할인 프로모션 중첩`
        : '현재 필터 범위 내 모든 브랜드가 전년 동기 대비 성장 흐름을 유지 중',
    ];

    const checks = [
      topGain
        ? `${topGain.label}의 고효율 매체 예산 증액 시 한계 ROAS 유지 구간(노출 점유율) 점검`
        : '상위 매출 브랜드의 주간 전환율 추이 모니터링',
      topDrop
        ? `${topDrop.label} 랜딩페이지 혜택·가격 경쟁력 및 신규 소재 A/B 테스트 즉시 투입 여부 확인`
        : '전체 매체 믹스 중 저효율 구간 선제 점검',
    ];

    return { evidence, operations, checks };
  }, [rows, hasCompare]);

  const formatTooltipValue = value => {
    if (activeMetric.type === 'money') return formatMoney(value);
    if (activeMetric.type === 'roas') return formatRoas(value, 1);
    return formatNumber(value);
  };

  return (
    <div className="ml-view">
      <KpiCompareCards total={total} hasCompare={hasCompare} compareShort={compareShort} />

      <section className="ml-panel">
        <div className="ml-panel-head">
          <div>
            <h2>월별 광고 성과 추이</h2>
            <p>조회 종료월(11월)까지 올해(2026)와 전년(2025)을 월별 두 선으로 비교합니다. 진행월은 동일 일자까지 집계됩니다.</p>
          </div>
          <div className="ml-segment" role="tablist" aria-label="월별 추이 지표 선택">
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

        <div className="ml-chart-wrap" style={{ height: 300 }}>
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
                contentStyle={{ borderRadius: 10, border: '1px solid #dbe4f0', boxShadow: '0 8px 24px rgba(0,46,109,0.08)', fontSize: 12 }}
              />
              <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
              <Line
                type="monotone"
                dataKey={activeMetric.currKey}
                name={`2026년 ${activeMetric.label}`}
                stroke="#004EA2"
                strokeWidth={2.6}
                dot={{ r: 3.5, fill: '#004EA2', strokeWidth: 0 }}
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
        <div className="ml-chart-foot">
          <span>
            <i className="ml-dot primary" /> 2026년 당해 연도 · <i className="ml-dot muted" /> 2025년 전년 동기
          </span>
          <span>11월(진행)은 전일(11/30) 누적 동일 일자 기준 집계</span>
        </div>
      </section>

      <ComparisonTable
        title="분류별 성과 비교"
        rows={rows}
        mode="ad"
        defaultDimension="business"
        hasCompare={hasCompare}
        periodLabel={periodLabel}
        compareLabel={compareLabel}
        compareShort={compareShort}
        filterSummary={filterSummary}
        onNotify={onNotify}
      />

      <AiInsightCard
        title="AI 성과 분석 (상승·하락 1위 원인 진단)"
        evidence={aiInsight.evidence}
        operations={aiInsight.operations}
        checks={aiInsight.checks}
        onAskAi={() => onAskAi('이번 기간 광고매출이 가장 크게 늘어난 브랜드와 감소한 브랜드는?')}
      />
    </div>
  );
}
