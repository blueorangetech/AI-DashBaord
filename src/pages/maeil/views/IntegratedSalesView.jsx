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
import ComparisonTable from '../components/ComparisonTable';
import AiInsightCard from '../components/AiInsightCard';
import { SingleSelect } from '../components/MultiSelectFilter';
import { SALES_TARGET_BASE } from '../data/mockData';
import { PERIOD_PRESETS, INFLOW_CHANNELS } from '../data/constants';
import { buildMonthlyTrend, buildInflowDailyTrend, groupByDimension } from '../utils/aggregation';
import { downloadTableExcel } from '../utils/exportExcel';
import {
  formatCompactAxis,
  formatMoney,
  formatMoneyCompact,
  formatNumber,
  formatRoas,
  formatSignedMoney,
  formatSignedPercent,
  formatSignedPp,
} from '../utils/format';

const SALES_TREND_METRICS = [
  { id: 'actualRevenue', label: '실매출', currKey: 'currActualRevenue', prevKey: 'prevActualRevenue', type: 'money' },
  { id: 'orders', label: '주문수', currKey: 'currOrders', prevKey: 'prevOrders', type: 'count' },
  { id: 'quantity', label: '판매수량', currKey: 'currQuantity', prevKey: 'prevQuantity', type: 'count' },
  { id: 'mer', label: 'MER', currKey: 'currMer', prevKey: 'prevMer', type: 'roas' },
];

const INFLOW_METRICS = [
  { id: 'actualRevenue', label: '판매금액(총)', type: 'money' },
  { id: 'orders', label: '주문수', type: 'count' },
  { id: 'quantity', label: '판매수량', type: 'count' },
];

function InflowTooltip({ active, payload, label, metric }) {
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
        {rows.map(entry => (
          <li key={entry.dataKey}>
            <span className="ml-inflow-tt-name">
              <i style={{ background: entry.color }} />
              {entry.name}
            </span>
            <strong>{fmt(entry.value)}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

function MiniKpi({ label, value, prevText, diffText, isPositive, highlight = false, icon }) {
  return (
    <section className={`ml-kpi-card ml-kpi-compact${highlight ? ' ml-kpi-highlight' : ''}`}>
      <div className="ml-kpi-head">
        <span>{label}</span>
        <span className="material-symbols-outlined" aria-hidden="true">{icon}</span>
      </div>
      <strong className="ml-kpi-value">{value}</strong>
      <div className="ml-kpi-compare">
        <span className="ml-kpi-prev">{prevText}</span>
        {diffText && (
          <span className={`ml-delta ${isPositive === null ? 'neutral' : isPositive ? 'positive' : 'negative'}`}>
            {diffText}
          </span>
        )}
      </div>
    </section>
  );
}

export default function IntegratedSalesView({
  rows,
  total,
  filters,
  hasCompare,
  periodStart,
  periodEnd,
  periodLabel,
  compareLabel,
  compareShort,
  filterSummary,
  onNotify,
  onAskAi,
}) {
  const [trendMetric, setTrendMetric] = useState('actualRevenue');
  const [inflowMetric, setInflowMetric] = useState('actualRevenue');
  const activeMetric = SALES_TREND_METRICS.find(m => m.id === trendMetric) || SALES_TREND_METRICS[0];
  const activeInflowMetric = INFLOW_METRICS.find(m => m.id === inflowMetric) || INFLOW_METRICS[0];
  const monthlyData = useMemo(() => buildMonthlyTrend(rows), [rows]);
  const inflowDailyData = useMemo(
    () => buildInflowDailyTrend(rows, periodStart, periodEnd, inflowMetric),
    [rows, periodStart, periodEnd, inflowMetric]
  );

  const { current, previous, diff } = total;

  // 월 매출 목표 달성 현황
  const targetRows = useMemo(() => {
    const periodPreset = PERIOD_PRESETS.find(p => p.id === filters.periodPreset) || PERIOD_PRESETS[0];
    const scale = periodPreset.scale;
    return SALES_TARGET_BASE.map(t => {
      const matched = rows.filter(r => {
        if (t.business && r.business !== t.business) return false;
        if (t.channel && r.channel !== t.channel) return false;
        return true;
      });
      const actual = matched.reduce((s, r) => s + r.actualRevenue, 0);
      const scaledTarget = Math.round(t.target * scale);
      const rate = scaledTarget ? (actual / scaledTarget) * 100 : 0;
      return {
        ...t,
        target: scaledTarget,
        actual,
        gap: actual - scaledTarget,
        rate,
      };
    });
  }, [rows, filters.periodPreset]);

  const aiInsight = useMemo(() => {
    const byBiz = groupByDimension(rows, 'business', hasCompare, 'actualRevenue').items;
    const byChannel = groupByDimension(rows, 'channel', hasCompare, 'actualRevenue').items;
    const topBiz = [...byBiz].sort((a, b) => (b.diff?.actualRevenue || 0) - (a.diff?.actualRevenue || 0))[0];
    const topCh = [...byChannel].sort((a, b) => (b.diff?.actualRevenue || 0) - (a.diff?.actualRevenue || 0))[0];

    const evidence = [
      topBiz
        ? `[사업구분 견인] ${topBiz.label}: 실매출 ${formatMoney(topBiz.current.actualRevenue)}${hasCompare ? ` (${formatSignedMoney(topBiz.diff?.actualRevenue)}, ${formatSignedPercent(topBiz.diff?.actualRevenueRate)})` : ''} · 주문수 ${formatNumber(topBiz.current.orders)}건${hasCompare ? ` (${formatSignedPercent(topBiz.diff?.ordersRate)})` : ''} · 객단가 ${formatMoney(topBiz.current.aov)}${hasCompare ? ` (${formatSignedPercent(topBiz.diff?.aovRate)})` : ''}`
        : '사업구분 실매출 데이터를 확인하세요.',
      topCh
        ? `[판매채널 견인] ${topCh.label === '스토어' ? '네이버 스토어' : topCh.label}: 실매출 ${formatMoney(topCh.current.actualRevenue)}${hasCompare ? ` (${formatSignedMoney(topCh.diff?.actualRevenue)})` : ''} · 주문수 ${formatSignedPercent(topCh.diff?.ordersRate)} · 객단가 ${formatSignedPercent(topCh.diff?.aovRate)}`
        : '판매채널 실매출 데이터를 확인하세요.',
    ];

    const operations = [
      '셀렉스 대용량 번들(3캔·4캔) 및 매일유업 멸균팩 24·48입 정기배송 프로모션으로 주문수와 객단가가 동반 개선되었습니다.',
      '네이버 브랜드데이·라이브 커머스 집중 구간에서 스토어 신규 주문이 확대되며 전체 MER 효율이 안정적으로 유지되었습니다.',
    ];

    const checks = [
      '실매출 성장 기여도 중 주문수 확대 비중과 객단가 상승 비중을 브랜드별로 분리 점검하여 12월 프로모션 단가 전략에 반영 필요',
      '목표 달성률이 95% 미만인 세부 채널의 잔여 기간 라이브·쿠폰 추가 투입 여부 확인',
    ];

    return { evidence, operations, checks };
  }, [rows, hasCompare]);

  const handleExportTargets = () => {
    downloadTableExcel({
      filename: 'maeil_sales_target_achievement',
      title: '월 매출 목표 달성 현황',
      periodLabel,
      compareLabel,
      filterSummary,
      headers: ['구분', '목표 매출액(원)', '실 매출액(원)', '목표 대비 차액(원)', '목표 달성률(%)'],
      rows: targetRows.map(t => [t.label, t.target, t.actual, t.gap, t.rate.toFixed(1)]),
    });
    onNotify?.('월 매출 목표 달성 현황 표를 엑셀(CSV)로 다운로드했습니다.');
  };

  return (
    <div className="ml-view">
      {/* KPI 요약 카드 8개 (4x2) */}
      <div className="ml-kpi-grid ml-kpi-grid-4">
        <MiniKpi
          highlight
          label="실매출"
          icon="payments"
          value={formatMoney(current.actualRevenue)}
          prevText={hasCompare ? `${compareShort} ${formatMoneyCompact(previous?.actualRevenue)}` : '비교 미선택'}
          diffText={hasCompare ? formatSignedPercent(diff?.actualRevenueRate) : null}
          isPositive={hasCompare ? (diff?.actualRevenueRate ?? 0) >= 0 : null}
        />
        <MiniKpi
          label="광고매출"
          icon="trending_up"
          value={formatMoney(current.adRevenue)}
          prevText={hasCompare ? `${compareShort} ${formatMoneyCompact(previous?.adRevenue)}` : '비교 미선택'}
          diffText={hasCompare ? formatSignedPercent(diff?.adRevenueRate) : null}
          isPositive={hasCompare ? (diff?.adRevenueRate ?? 0) >= 0 : null}
        />
        <MiniKpi
          label="광고비"
          icon="account_balance_wallet"
          value={formatMoney(current.spend)}
          prevText={hasCompare ? `${compareShort} ${formatMoneyCompact(previous?.spend)}` : '비교 미선택'}
          diffText={hasCompare ? formatSignedPercent(diff?.spendRate) : null}
          isPositive={hasCompare ? (diff?.spendRate ?? 0) <= 0 : null}
        />
        <MiniKpi
          label="MER (실매출/광고비)"
          icon="insights"
          value={formatRoas(current.mer, 1)}
          prevText={hasCompare ? `${compareShort} ${formatRoas(previous?.mer, 1)}` : '비교 미선택'}
          diffText={hasCompare ? formatSignedPp(diff?.merPp, 1) : null}
          isPositive={hasCompare ? (diff?.merPp ?? 0) >= 0 : null}
        />
        <MiniKpi
          label="주문수"
          icon="shopping_cart"
          value={`${formatNumber(current.orders)}건`}
          prevText={hasCompare ? `${compareShort} ${formatNumber(previous?.orders)}건` : '비교 미선택'}
          diffText={hasCompare ? formatSignedPercent(diff?.ordersRate) : null}
          isPositive={hasCompare ? (diff?.ordersRate ?? 0) >= 0 : null}
        />
        <MiniKpi
          label="판매수량"
          icon="inventory_2"
          value={`${formatNumber(current.quantity)}개`}
          prevText={hasCompare ? `${compareShort} ${formatNumber(previous?.quantity)}개` : '비교 미선택'}
          diffText={hasCompare ? formatSignedPercent(diff?.quantityRate) : null}
          isPositive={hasCompare ? (diff?.quantityRate ?? 0) >= 0 : null}
        />
        <MiniKpi
          label="객단가"
          icon="receipt_long"
          value={formatMoney(current.aov)}
          prevText={hasCompare ? `${compareShort} ${formatMoney(previous?.aov)}` : '비교 미선택'}
          diffText={hasCompare ? formatSignedPercent(diff?.aovRate) : null}
          isPositive={hasCompare ? (diff?.aovRate ?? 0) >= 0 : null}
        />
        <MiniKpi
          label="ROAS"
          icon="speed"
          value={formatRoas(current.roas, 1)}
          prevText={hasCompare ? `${compareShort} ${formatRoas(previous?.roas, 1)}` : '비교 미선택'}
          diffText={hasCompare ? formatSignedPp(diff?.roasPp, 1) : null}
          isPositive={hasCompare ? (diff?.roasPp ?? 0) >= 0 : null}
        />
      </div>

      {/* 월별 성과 추이 */}
      <section className="ml-panel">
        <div className="ml-panel-head">
          <div>
            <h2>월별 실매출 성과 추이</h2>
            <p>조회 종료월까지 올해(2026)와 전년(2025)을 두 선으로 비교합니다. 진행월은 동일 일자까지 집계됩니다.</p>
          </div>
          <div className="ml-segment" role="tablist">
            {SALES_TREND_METRICS.map(m => (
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
                formatter={(value, name) => [
                  activeMetric.type === 'money' ? formatMoney(value) : activeMetric.type === 'roas' ? formatRoas(value, 1) : formatNumber(value),
                  name,
                ]}
                contentStyle={{ borderRadius: 10, border: '1px solid #dbe4f0', fontSize: 12 }}
              />
              <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
              <Line type="monotone" dataKey={activeMetric.currKey} name={`2026년 ${activeMetric.label}`} stroke="#004EA2" strokeWidth={2.6} dot={{ r: 3.5 }} />
              <Line type="monotone" dataKey={activeMetric.prevKey} name={`2025년 ${activeMetric.label}`} stroke="#94A3B8" strokeWidth={2} strokeDasharray="5 4" dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* 유입경로별 성과 추이 (조회기간 전용 누적 세로 막대그래프) */}
      <section className="ml-panel">
        <div className="ml-panel-head">
          <div>
            <h2>유입경로별 성과 추이</h2>
            <p>선택한 조회기간({periodLabel})의 일별 유입경로별 {activeInflowMetric.label} 누적 추이 (비교기간 미포함)</p>
          </div>
          <div className="ml-panel-actions">
            <span className="ml-pill">조회기간 전용 · {inflowDailyData.length}일</span>
            <SingleSelect
              compact
              label="유입경로 추이 지표"
              value={inflowMetric}
              onChange={setInflowMetric}
              options={INFLOW_METRICS}
            />
          </div>
        </div>
        <div className="ml-chart-wrap" style={{ height: 320 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={inflowDailyData} margin={{ top: 12, right: 20, left: 10, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e9eef6" vertical={false} />
              <XAxis
                dataKey="date"
                tick={{ fill: '#64748b', fontSize: 11 }}
                axisLine={{ stroke: '#e2e8f0' }}
                tickLine={false}
                interval={inflowDailyData.length > 16 ? Math.ceil(inflowDailyData.length / 12) - 1 : 0}
              />
              <YAxis
                tickFormatter={v => formatCompactAxis(v, activeInflowMetric.type === 'money')}
                tick={{ fill: '#64748b', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                width={66}
              />
              <Tooltip
                content={<InflowTooltip metric={activeInflowMetric} />}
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
                  maxBarSize={38}
                  radius={idx === arr.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="ml-chart-foot">
          <span>7개 표준 유입경로 기준 일별 누적 합계 · 막대에 마우스를 올리면 일자별 경로 상세 수치를 확인할 수 있습니다.</span>
          <span>조회기간: {periodLabel}</span>
        </div>
      </section>

      {/* 월 매출 목표 달성 현황 (진행률 그래프 + 표) */}
      <section className="ml-panel">
        <div className="ml-panel-head">
          <div>
            <h2>월 매출 목표 달성 현황</h2>
            <p>전체 및 사업부·판매채널별 목표 매출액, 실 매출액, 목표 달성률</p>
          </div>
          <button type="button" className="ml-btn-export" onClick={handleExportTargets}>
            <span className="material-symbols-outlined" aria-hidden="true">download</span>
            엑셀 다운로드
          </button>
        </div>

        <div className="ml-target-layout">
          <div className="ml-progress-list">
            {targetRows.map(item => (
              <div key={item.id} className={`ml-progress-item${item.id === 'total' ? ' is-total' : ''}`}>
                <div className="ml-progress-top">
                  <strong>{item.label}</strong>
                  <span className={`ml-rate-badge ${item.rate >= 100 ? 'achieved' : item.rate >= 85 ? 'good' : 'low'}`}>
                    {item.rate.toFixed(1)}%
                  </span>
                </div>
                <div className="ml-progress-track">
                  <div
                    className={`ml-progress-fill ${item.id === 'total' ? 'total' : item.rate >= 100 ? 'achieved' : ''}`}
                    style={{ width: `${Math.min(100, item.rate)}%` }}
                  />
                </div>
                <div className="ml-progress-meta">
                  <span>실매출 <strong>{formatMoneyCompact(item.actual)}</strong></span>
                  <span>목표 {formatMoneyCompact(item.target)}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="ml-table-scroll">
            <table className="ml-table ml-compact-table">
              <thead>
                <tr>
                  <th>구분</th>
                  <th>목표 매출액</th>
                  <th>실 매출액</th>
                  <th>목표 대비 차액</th>
                  <th>달성률</th>
                </tr>
              </thead>
              <tbody>
                {targetRows.map(item => (
                  <tr key={item.id} className={item.id === 'total' ? 'ml-row-total-highlight' : ''}>
                    <td><strong>{item.label}</strong></td>
                    <td>{formatMoney(item.target)}</td>
                    <td><strong>{formatMoney(item.actual)}</strong></td>
                    <td className={item.gap >= 0 ? 'ml-pos-text' : 'ml-neg-text'}>
                      {formatSignedMoney(item.gap)}
                    </td>
                    <td className="ml-accent-cell"><strong>{item.rate.toFixed(1)}%</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 분류별 성과 비교 (유입경로 포함) */}
      <ComparisonTable
        title="분류별 실매출 성과 비교"
        subtitle="사업구분·판매채널·카테고리·브랜드·브랜드라인·유입경로별 비교기 / 당기 / 증감 3행 비교"
        rows={rows}
        mode="sales"
        defaultDimension="business"
        hasCompare={hasCompare}
        periodLabel={periodLabel}
        compareLabel={compareLabel}
        compareShort={compareShort}
        filterSummary={filterSummary}
        onNotify={onNotify}
      />

      <AiInsightCard
        title="AI 성과 분석 (실매출·주문수·객단가 요인 분해)"
        evidence={aiInsight.evidence}
        operations={aiInsight.operations}
        checks={aiInsight.checks}
        onAskAi={() => onAskAi('셀렉스 사업부의 목표 달성률과 객단가·주문수 변화를 요약해줘')}
      />
    </div>
  );
}
