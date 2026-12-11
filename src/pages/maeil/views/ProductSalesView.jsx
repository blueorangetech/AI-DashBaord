import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { SingleSelect } from '../components/MultiSelectFilter';
import { INFLOW_CHANNELS } from '../data/constants';
import {
  buildMonthlyVisitSalesTrend,
  buildInflowByDimension,
  groupByDimension,
} from '../utils/aggregation';
import {
  formatCompactAxis,
  formatMoney,
  formatMoneyCompact,
  formatNumber,
  formatRoas,
  formatSignedMoney,
  formatSignedPercent,
} from '../utils/format';

const VISIT_SALES_TREND_METRICS = [
  { id: 'actualRevenue', label: '실매출', currKey: 'currActualRevenue', prevKey: 'prevActualRevenue', type: 'money' },
  { id: 'orders', label: '주문수', currKey: 'currOrders', prevKey: 'prevOrders', type: 'count', unit: '건' },
  { id: 'quantity', label: '판매수량', currKey: 'currQuantity', prevKey: 'prevQuantity', type: 'count', unit: '개' },
  { id: 'mer', label: 'MER', currKey: 'currMer', prevKey: 'prevMer', type: 'roas' },
  { id: 'visits', label: '방문자수', currKey: 'currVisits', prevKey: 'prevVisits', type: 'count', unit: '명' },
];

const INFLOW_AXIS_OPTIONS = [
  { id: 'brand', label: '브랜드' },
  { id: 'brandLine', label: '브랜드라인' },
];

const INFLOW_METRICS = [
  { id: 'actualRevenue', label: '판매금액(총)', type: 'money' },
  { id: 'orders', label: '주문수', type: 'count' },
  { id: 'quantity', label: '판매수량', type: 'count' },
];

function BrandInflowTooltip({ active, payload, label, metric }) {
  if (!active || !payload?.length) return null;
  const rows = [...payload]
    .filter(p => p.value != null)
    .sort((a, b) => (b.value || 0) - (a.value || 0));
  const totalVal = rows.reduce((s, r) => s + (r.value || 0), 0);
  const fmt = val =>
    metric.type === 'money'
      ? formatMoneyCompact(val)
      : `${formatNumber(val)}${metric.id === 'orders' ? '건' : '개'}`;

  return (
    <div className="ml-inflow-tooltip">
      <div className="ml-inflow-tooltip-head">
        <strong>{label}</strong>
        <span>합계 {fmt(totalVal)}</span>
      </div>
      <ul className="ml-inflow-tooltip-list">
        {rows.map(entry => {
          const share = totalVal ? ((entry.value / totalVal) * 100).toFixed(1) : '0.0';
          return (
            <li key={entry.dataKey}>
              <span className="ml-inflow-tt-name">
                <i style={{ background: entry.color }} />
                {entry.name}
              </span>
              <strong>{fmt(entry.value)} ({share}%)</strong>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function ProductSalesView({
  rows,
  hasCompare,
  periodLabel,
  onAskAi,
}) {
  const [trendMetric, setTrendMetric] = useState('actualRevenue');
  const [inflowAxis, setInflowAxis] = useState('brand');
  const [inflowMetric, setInflowMetric] = useState('actualRevenue');

  const activeTrendMetric =
    VISIT_SALES_TREND_METRICS.find(m => m.id === trendMetric) || VISIT_SALES_TREND_METRICS[0];
  const activeAxisOption =
    INFLOW_AXIS_OPTIONS.find(a => a.id === inflowAxis) || INFLOW_AXIS_OPTIONS[0];
  const activeInflowMetric =
    INFLOW_METRICS.find(m => m.id === inflowMetric) || INFLOW_METRICS[0];

  const monthlyVisitData = useMemo(() => buildMonthlyVisitSalesTrend(rows), [rows]);

  const inflowDimensionData = useMemo(
    () => buildInflowByDimension(rows, inflowAxis, inflowMetric, 25),
    [rows, inflowAxis, inflowMetric]
  );

  // 브랜드별 AI 성과 분석 (텍스트 형태)
  const brandAiAnalysis = useMemo(() => {
    const brandGroups = groupByDimension(rows, 'brand', hasCompare, 'actualRevenue').items.filter(
      item => item.key !== '미분류(미등록 브랜드)'
    );
    const brandInflows = buildInflowByDimension(rows, 'brand', 'actualRevenue', 20);
    const inflowMap = new Map(brandInflows.map(b => [b.label, b]));

    const topBrands = brandGroups.slice(0, 5);
    const leadBrand = topBrands[0];
    const fastestBrand = hasCompare
      ? [...brandGroups].sort(
          (a, b) => (b.diff?.actualRevenueRate ?? -Infinity) - (a.diff?.actualRevenueRate ?? -Infinity)
        )[0]
      : topBrands[1] || leadBrand;

    const summaryLead = leadBrand
      ? `조회기간(${periodLabel}) 기준 브랜드별 방문·실매출 분석 결과, '${leadBrand.label}'이 실매출 ${formatMoney(leadBrand.current.actualRevenue)}(전체 비중 ${leadBrand.salesShare.toFixed(1)}%)로 전체 매출을 견인하고 있습니다.${
          hasCompare && fastestBrand
            ? ` 전년 동기 대비 성장률은 '${fastestBrand.label}'이 ${formatSignedPercent(fastestBrand.diff?.actualRevenueRate)}(${formatSignedMoney(fastestBrand.diff?.actualRevenue)})로 가장 높은 상승세를 기록했습니다.`
            : ''
        }`
      : '조회 조건에 해당하는 브랜드 실매출 데이터가 없습니다. 상단 필터를 조정해 주세요.';

    const brandNarratives = topBrands.map(item => {
      const inflow = inflowMap.get(item.label);
      const topChName = inflow?.topChannel || '네이버 서비스';
      const topChShare = inflow ? inflow.topChannelShare.toFixed(1) : '—';
      const adSum = inflow
        ? (inflow['네이버 광고'] || 0) + (inflow['네이버 광고 외 마케팅채널'] || 0)
        : 0;
      const adRatio = inflow?.total ? ((adSum / inflow.total) * 100).toFixed(1) : '—';

      const comparePhrase =
        hasCompare && item.diff
          ? ` 전년 동기 대비 ${formatSignedMoney(item.diff.actualRevenue)}(${formatSignedPercent(item.diff.actualRevenueRate)}) 변동했으며,`
          : '';

      const actionHint =
        Number(adRatio) >= 35
          ? `광고 유입 비중(${adRatio}%)이 높아 고효율 검색·쇼핑 캠페인 예산 유지와 자사몰 재방문 전환 보강이 효과적입니다.`
          : `자연·서비스 유입 기반(${topChName} ${topChShare}%)이 탄탄하므로 프로모션 구간의 추가 광고 확장을 통해 증분 매출을 기대할 수 있습니다.`;

      return {
        brand: item.label,
        share: `${item.salesShare.toFixed(1)}%`,
        topChannel: `${topChName} (${topChShare}%)`,
        text: `${item.label}은 실매출 ${formatMoney(item.current.actualRevenue)}, 주문수 ${formatNumber(item.current.orders)}건, 객단가 ${formatMoney(item.current.aov)}를 기록했습니다.${comparePhrase} 핵심 유입경로는 '${topChName}(${topChShare}%)'이며, ${actionHint}`,
      };
    });

    return { summaryLead, brandNarratives };
  }, [rows, hasCompare, periodLabel]);

  const formatTrendTooltipValue = val => {
    if (activeTrendMetric.type === 'money') return formatMoney(val);
    if (activeTrendMetric.type === 'roas') return formatRoas(val, 1);
    return `${formatNumber(val)}${activeTrendMetric.unit || ''}`;
  };

  return (
    <div className="ml-view">
      {/* 1. 월별 방문분석 매출 성과 추이 (통합 매출 현황 월별 실매출 성과 추이 양식) */}
      <section className="ml-panel">
        <div className="ml-panel-head">
          <div>
            <h2>월별 방문분석 매출 성과 추이</h2>
            <p>조회 종료월까지 올해(2026)와 전년(2025)의 방문·매출 흐름을 두 선으로 비교합니다. 진행월은 동일 일자까지 집계됩니다.</p>
          </div>
          <div className="ml-segment" role="tablist" aria-label="월별 방문분석 지표 선택">
            {VISIT_SALES_TREND_METRICS.map(m => (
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
        <div className="ml-chart-wrap" style={{ height: 290 }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={monthlyVisitData} margin={{ top: 12, right: 24, left: 12, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e9eef6" vertical={false} />
              <XAxis
                dataKey="month"
                tick={{ fill: '#64748b', fontSize: 12 }}
                axisLine={{ stroke: '#e2e8f0' }}
                tickLine={false}
              />
              <YAxis
                tickFormatter={v =>
                  activeTrendMetric.type === 'roas'
                    ? `${v}%`
                    : formatCompactAxis(v, activeTrendMetric.type === 'money')
                }
                tick={{ fill: '#64748b', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                width={66}
              />
              <Tooltip
                formatter={(value, name) => [formatTrendTooltipValue(value), name]}
                contentStyle={{ borderRadius: 10, border: '1px solid #dbe4f0', fontSize: 12 }}
              />
              <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
              <Line
                type="monotone"
                dataKey={activeTrendMetric.currKey}
                name={`2026년 ${activeTrendMetric.label}`}
                stroke="#004EA2"
                strokeWidth={2.6}
                dot={{ r: 3.5 }}
              />
              <Line
                type="monotone"
                dataKey={activeTrendMetric.prevKey}
                name={`2025년 ${activeTrendMetric.label}`}
                stroke="#94A3B8"
                strokeWidth={2}
                strokeDasharray="5 4"
                dot={{ r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="ml-chart-foot">
          <span>실매출·주문수·판매수량·MER·방문자수 월별 전년 대비 비교</span>
          <span>조회기간: {periodLabel}</span>
        </div>
      </section>

      {/* 2. 상품별 유입경로분석 (기존 유입경로별 성과 추이 양식 + 가로축 브랜드/브랜드라인 전환) */}
      <section className="ml-panel">
        <div className="ml-panel-head">
          <div>
            <h2>상품별 유입경로분석 ({activeAxisOption.label}별)</h2>
            <p>
              선택한 조회기간({periodLabel})의 {activeAxisOption.label}별 7대 유입경로 {activeInflowMetric.label} 누적 분포 (비교기간 미포함)
            </p>
          </div>
          <div className="ml-panel-actions">
            <div className="ml-segment" role="tablist" aria-label="유입경로 분석 가로축 기준">
              {INFLOW_AXIS_OPTIONS.map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={inflowAxis === opt.id}
                  className={inflowAxis === opt.id ? 'active' : ''}
                  onClick={() => setInflowAxis(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <span className="ml-pill">
              조회기간 전용 · {inflowDimensionData.length}개 {activeAxisOption.label}
            </span>
            <SingleSelect
              compact
              label="유입경로 지표"
              value={inflowMetric}
              onChange={setInflowMetric}
              options={INFLOW_METRICS}
            />
          </div>
        </div>

        <div className="ml-chart-wrap" style={{ height: 350 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={inflowDimensionData} margin={{ top: 12, right: 20, left: 10, bottom: 32 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e9eef6" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: '#334155', fontSize: 11, fontWeight: 600 }}
                axisLine={{ stroke: '#e2e8f0' }}
                tickLine={false}
                interval={0}
                angle={inflowDimensionData.length > 8 ? -28 : 0}
                textAnchor={inflowDimensionData.length > 8 ? 'end' : 'middle'}
                height={inflowDimensionData.length > 8 ? 64 : 30}
              />
              <YAxis
                tickFormatter={v => formatCompactAxis(v, activeInflowMetric.type === 'money')}
                tick={{ fill: '#64748b', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                width={66}
              />
              <Tooltip
                content={<BrandInflowTooltip metric={activeInflowMetric} />}
                cursor={{ fill: '#eaf2fb70' }}
              />
              <Legend
                iconType="circle"
                iconSize={9}
                wrapperStyle={{ fontSize: 12, paddingTop: 10 }}
              />
              {[...INFLOW_CHANNELS].reverse().map((ch, idx, arr) => (
                <Bar
                  key={ch.id}
                  dataKey={ch.label}
                  name={ch.label}
                  stackId="inflow"
                  fill={ch.color}
                  maxBarSize={42}
                  radius={idx === arr.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="ml-chart-foot">
          <span>
            7개 표준 유입경로 기준 {activeAxisOption.label}별 누적 합계 · 막대에 마우스를 올리면 유입경로별 상세 수치와 비중을 확인할 수 있습니다.
          </span>
          <span>조회기간: {periodLabel}</span>
        </div>
      </section>

      {/* 3. AI 성과 분석 (브랜드별 텍스트 요약) */}
      <section className="ml-panel ml-ai-panel">
        <div className="ml-panel-head">
          <div className="ml-ai-head-title">
            <span className="ml-ai-badge">
              <span className="material-symbols-outlined" aria-hidden="true">auto_awesome</span>
              AI BRAND SALES INSIGHT
            </span>
            <h2>AI 성과 분석 (브랜드별)</h2>
          </div>
          {onAskAi && (
            <button
              type="button"
              className="ml-btn-ai-inline"
              onClick={() =>
                onAskAi('실 매출 분석 상품별 분석 기준으로 주요 브랜드별 방문·매출 추이와 핵심 유입경로 전략을 정리해줘')
              }
            >
              <span className="material-symbols-outlined" aria-hidden="true">chat</span>
              이 분석으로 AI 챗 이어서 묻기
            </button>
          )}
        </div>

        <div className="ml-brand-ai-text-wrap">
          <p className="ml-brand-ai-lead">{brandAiAnalysis.summaryLead}</p>

          <div className="ml-brand-ai-list">
            {brandAiAnalysis.brandNarratives.map(item => (
              <article key={item.brand} className="ml-brand-ai-item">
                <div className="ml-brand-ai-item-head">
                  <strong>{item.brand}</strong>
                  <div className="ml-brand-ai-chips">
                    <span className="ml-pill">실매출 비중 {item.share}</span>
                    <span className="ml-tag-pill">주요 유입: {item.topChannel}</span>
                  </div>
                </div>
                <p>{item.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
