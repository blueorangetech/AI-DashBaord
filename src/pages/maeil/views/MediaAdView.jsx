import { useMemo, useState } from 'react';
import KpiCompareCards from '../components/KpiCompareCards';
import ComparisonTable from '../components/ComparisonTable';
import AiInsightCard from '../components/AiInsightCard';
import MediaLogo from '../components/MediaLogo';
import { BrandBadge } from '../components/BrandCiVisual';
import { MEDIA_PLANS } from '../data/mockData';
import { groupByDimension, computeMetrics } from '../utils/aggregation';
import { downloadTableExcel } from '../utils/exportExcel';
import {
  formatMoney,
  formatMoneyCompact,
  formatNumber,
  formatPercent,
  formatRoas,
  formatSignedMoney,
  formatSignedPp,
} from '../utils/format';

const KPI_TARGETS = [
  { id: 'adRevenue', label: '광고매출', planKey: 'targetAdRevenue', isMoney: true },
  { id: 'conversions', label: '구매전환수', planKey: 'targetConversions', isMoney: false },
  { id: 'clicks', label: '클릭수', planKey: 'targetClicks', isMoney: false },
  { id: 'impressions', label: '노출수', planKey: 'targetImpressions', isMoney: false },
];

export default function MediaAdView({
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
  const [targetKpi, setTargetKpi] = useState('adRevenue');
  const activeKpi = KPI_TARGETS.find(k => k.id === targetKpi) || KPI_TARGETS[0];

  const mediaGroups = useMemo(() => groupByDimension(rows, 'media', hasCompare, 'spend').items, [rows, hasCompare]);

  const budgetProgress = useMemo(
    () =>
      mediaGroups.map(m => {
        const plan = MEDIA_PLANS[m.label] || { budget: Math.max(m.current.spend, 10000000) };
        const budget = plan.budget;
        const spend = m.current.spend;
        const remaining = budget - spend;
        const rate = budget ? (spend / budget) * 100 : 0;
        return { media: m.label, budget, spend, remaining, rate };
      }),
    [mediaGroups]
  );

  const kpiProgress = useMemo(
    () =>
      mediaGroups.map(m => {
        const plan = MEDIA_PLANS[m.label] || {};
        const target = plan[activeKpi.planKey] || Math.max(m.current[activeKpi.id], 1);
        const actual = m.current[activeKpi.id] || 0;
        const remaining = target - actual;
        const rate = target ? (actual / target) * 100 : 0;
        return { media: m.label, target, actual, remaining, rate };
      }),
    [mediaGroups, activeKpi]
  );

  const aiSummaryText = useMemo(() => {
    if (!mediaGroups.length) return '선택된 조건에 매체 성과 데이터가 없습니다.';
    const best = [...mediaGroups].sort((a, b) => (b.current.roas || 0) - (a.current.roas || 0))[0];
    const reviewList = mediaGroups
      .filter(m => (m.current.roas || 0) < (total.current.roas || 400) * 0.85)
      .sort((a, b) => (a.current.roas || 0) - (b.current.roas || 0));
    const review = reviewList[0];

    const bestText = `${best.label}는 광고비 비중 ${best.spendShare.toFixed(1)}%${hasCompare ? `(${formatSignedPp(best.spendSharePp)})` : ''}, 광고매출 ${formatMoney(best.current.adRevenue)}${hasCompare ? `(${formatSignedMoney(best.diff?.adRevenue)})` : ''}, ROAS ${formatRoas(best.current.roas, 1)}${hasCompare ? `(${formatSignedPp(best.diff?.roasPp)})` : ''}로 가장 높은 효율을 보였습니다.`;
    const reviewText = review
      ? ` 반면 ${review.label}는 ROAS ${formatRoas(review.current.roas, 1)}${hasCompare ? `(${formatSignedPp(review.diff?.roasPp)})` : ''}로 전체 평균(${formatRoas(total.current.roas, 1)})을 하회하여 예산 재배분 및 타겟·소재 재검토 대상으로 분류됩니다.`
      : ' 현재 필터 내 모든 매체가 기준 효율 범위 내에서 안정적으로 운영되고 있습니다.';
    return bestText + reviewText;
  }, [mediaGroups, total, hasCompare]);

  const tableRows = useMemo(
    () => [...rows].map(r => ({ ...r, m: computeMetrics(r) })).sort((a, b) => b.spend - a.spend),
    [rows]
  );

  const handleExport = () => {
    downloadTableExcel({
      filename: 'maeil_media_performance',
      title: '매체별 성과 테이블',
      periodLabel,
      compareLabel,
      filterSummary,
      headers: ['매체', '브랜드', '노출', '클릭', 'CTR(%)', 'CPC(원)', '광고비(원)', '구매전환수', '광고매출(원)', 'CVR(%)', 'ROAS(%)'],
      rows: tableRows.map(r => [
        r.media,
        r.brand,
        r.impressions,
        r.clicks,
        r.m.ctr != null ? (r.m.ctr * 100).toFixed(2) : '—',
        r.m.cpc != null ? Math.round(r.m.cpc) : '—',
        r.spend,
        r.conversions,
        r.adRevenue,
        r.m.cvr != null ? (r.m.cvr * 100).toFixed(2) : '—',
        r.m.roas != null ? r.m.roas.toFixed(1) : '—',
      ]),
    });
    onNotify?.('매체별 성과 테이블을 엑셀(CSV)로 다운로드했습니다.');
  };

  return (
    <div className="ml-view">
      <KpiCompareCards total={total} hasCompare={hasCompare} compareShort={compareShort} />

      <div className="ml-grid-2">
        {/* 매체별 광고비 달성률 */}
        <section className="ml-panel">
          <div className="ml-panel-head">
            <div>
              <h2>매체별 광고비 달성률 (소진율)</h2>
              <p>소진율 = 당월 누적 광고비 ÷ 월 계획 예산 × 100</p>
            </div>
            <span className="ml-pill">월 계획 예산 기준</span>
          </div>

          <div className="ml-progress-list">
            {budgetProgress.map(item => {
              const over = item.rate > 100;
              return (
                <div key={item.media} className="ml-progress-item">
                  <div className="ml-progress-top">
                    <div className="ml-cell-flex">
                      <MediaLogo media={item.media} size={18} />
                      <strong>{item.media}</strong>
                    </div>
                    <span className={`ml-rate-badge ${over ? 'over' : item.rate >= 85 ? 'good' : 'low'}`}>
                      {item.rate.toFixed(1)}%
                    </span>
                  </div>
                  <div className="ml-progress-track">
                    <div
                      className={`ml-progress-fill ${over ? 'over' : ''}`}
                      style={{ width: `${Math.min(100, item.rate)}%` }}
                    />
                  </div>
                  <div className="ml-progress-meta">
                    <span>누적 <strong>{formatMoneyCompact(item.spend)}</strong> / 계획 {formatMoneyCompact(item.budget)}</span>
                    <span className={item.remaining < 0 ? 'ml-neg-text' : ''}>
                      {item.remaining >= 0 ? `잔여 ${formatMoneyCompact(item.remaining)}` : `초과 ${formatMoneyCompact(Math.abs(item.remaining))}`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 매체별 목표 KPI 달성률 */}
        <section className="ml-panel">
          <div className="ml-panel-head">
            <div>
              <h2>매체별 목표 KPI 달성률</h2>
              <p>목표 KPI 대비 당월 누적 달성률 및 잔여 목표치</p>
            </div>
            <div className="ml-segment" role="tablist">
              {KPI_TARGETS.map(k => (
                <button
                  key={k.id}
                  type="button"
                  role="tab"
                  aria-selected={targetKpi === k.id}
                  className={targetKpi === k.id ? 'active' : ''}
                  onClick={() => setTargetKpi(k.id)}
                >
                  {k.label}
                </button>
              ))}
            </div>
          </div>

          <div className="ml-progress-list">
            {kpiProgress.map(item => {
              const achieved = item.rate >= 100;
              const fmt = val => (activeKpi.isMoney ? formatMoneyCompact(val) : formatNumber(val));
              return (
                <div key={item.media} className="ml-progress-item">
                  <div className="ml-progress-top">
                    <div className="ml-cell-flex">
                      <MediaLogo media={item.media} size={18} />
                      <strong>{item.media}</strong>
                    </div>
                    <span className={`ml-rate-badge ${achieved ? 'achieved' : item.rate >= 80 ? 'good' : 'low'}`}>
                      {item.rate.toFixed(1)}%
                    </span>
                  </div>
                  <div className="ml-progress-track">
                    <div
                      className={`ml-progress-fill kpi ${achieved ? 'achieved' : ''}`}
                      style={{ width: `${Math.min(100, item.rate)}%` }}
                    />
                  </div>
                  <div className="ml-progress-meta">
                    <span>실적 <strong>{fmt(item.actual)}</strong> / 목표 {fmt(item.target)}</span>
                    <span>
                      {item.remaining > 0 ? `잔여 ${fmt(item.remaining)}` : `목표 초과 +${fmt(Math.abs(item.remaining))}`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <ComparisonTable
        title="분류별 성과 비교"
        rows={rows}
        mode="ad"
        defaultDimension="media"
        hasCompare={hasCompare}
        periodLabel={periodLabel}
        compareLabel={compareLabel}
        compareShort={compareShort}
        filterSummary={filterSummary}
        onNotify={onNotify}
      />

      <AiInsightCard
        title="AI 성과 분석 (매체 믹스 및 예산 재검토)"
        summaryText={aiSummaryText}
        onAskAi={() => onAskAi('예산 대비 ROAS 효율이 높은 매체와 재배분이 필요한 매체는?')}
      />

      <section className="ml-panel">
        <div className="ml-panel-head">
          <div>
            <h2>매체별 성과 테이블</h2>
            <p>매체 · 브랜드 단위 세부 성과 지표</p>
          </div>
          <div className="ml-panel-actions">
            <span className="ml-pill">총 {tableRows.length}건</span>
            <button type="button" className="ml-btn-export" onClick={handleExport}>
              <span className="material-symbols-outlined" aria-hidden="true">download</span>
              엑셀 다운로드
            </button>
          </div>
        </div>
        <div className="ml-table-scroll">
          <table className="ml-table">
            <thead>
              <tr>
                <th className="ml-text-left">매체</th>
                <th className="ml-text-left">브랜드</th>
                <th>노출</th>
                <th>클릭</th>
                <th>CTR</th>
                <th>CPC</th>
                <th>광고비</th>
                <th>구매전환수</th>
                <th>광고매출</th>
                <th>CVR</th>
                <th>ROAS</th>
              </tr>
            </thead>
            <tbody>
              {tableRows.map(r => (
                <tr key={r.id}>
                  <td>
                    <div className="ml-cell-flex">
                      <MediaLogo media={r.media} size={18} />
                      <strong>{r.media}</strong>
                    </div>
                  </td>
                  <td className="ml-text-left">
                    <div className="ml-cell-flex">
                      <BrandBadge brand={r.brand} size={20} />
                      <span>{r.brand}</span>
                    </div>
                  </td>
                  <td>{formatNumber(r.impressions)}</td>
                  <td>{formatNumber(r.clicks)}</td>
                  <td>{formatPercent(r.m.ctr, 2)}</td>
                  <td>{formatMoney(r.m.cpc)}</td>
                  <td><strong>{formatMoney(r.spend)}</strong></td>
                  <td className="ml-accent-cell">{formatNumber(r.conversions)}</td>
                  <td><strong>{formatMoney(r.adRevenue)}</strong></td>
                  <td>{formatPercent(r.m.cvr, 2)}</td>
                  <td className="ml-accent-cell"><strong>{formatRoas(r.m.roas, 1)}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
