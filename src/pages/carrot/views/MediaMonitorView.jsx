import { useMemo, useState } from 'react';
import KpiCompareCards from '../components/KpiCompareCards';
import ComparisonTable from '../components/ComparisonTable';
import AiInsightCard from '../components/AiInsightCard';
import MediaLogo from '../components/MediaLogo';
import { ProductBadge } from '../components/BrandCiVisual';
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
  { id: 'adRevenue', label: '계약매출', planKey: 'targetAdRevenue', isMoney: true },
  { id: 'conversions', label: '가입전환수', planKey: 'targetConversions', isMoney: false },
  { id: 'quotes', label: '보험료산출', planKey: 'targetQuotes', isMoney: false },
];

export default function MediaMonitorView({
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
    const review = mediaGroups
      .filter(m => (m.current.roas || 0) < (total.current.roas || 600) * 0.85)
      .sort((a, b) => (a.current.roas || 0) - (b.current.roas || 0))[0];

    const bestText = `${best.label}는 광고비 비중 ${best.spendShare.toFixed(1)}%${hasCompare ? `(${formatSignedPp(best.spendSharePp)})` : ''}, 계약매출 ${formatMoney(best.current.adRevenue)}${hasCompare ? `(${formatSignedMoney(best.diff?.adRevenue)})` : ''}, ROAS ${formatRoas(best.current.roas, 1)}${hasCompare ? `(${formatSignedPp(best.diff?.roasPp)})` : ''}로 가장 높은 효율을 기록했습니다.`;
    const reviewText = review
      ? ` 반면 ${review.label}는 ROAS ${formatRoas(review.current.roas, 1)}${hasCompare ? `(${formatSignedPp(review.diff?.roasPp)})` : ''}로 전체 평균(${formatRoas(total.current.roas, 1)})을 하회하여 소재 교체 및 예산 재배분 점검 대상으로 분류됩니다.`
      : ' 현재 필터 내 모든 매체가 기준 효율 범위 내에서 안정적으로 운영 중입니다.';
    return bestText + reviewText;
  }, [mediaGroups, total, hasCompare]);

  const tableRows = useMemo(
    () => [...rows].map(r => ({ ...r, m: computeMetrics(r) })).sort((a, b) => b.spend - a.spend),
    [rows]
  );

  const handleExport = () => {
    downloadTableExcel({
      filename: 'carrot_media_performance',
      title: '매체별 성과 테이블',
      periodLabel,
      compareLabel,
      filterSummary,
      headers: ['매체', '상품군', '가입채널', '노출', '클릭', 'CTR(%)', '광고비(원)', '보험료산출', '가입전환', 'CPA(원)', '계약매출(원)', 'ROAS(%)'],
      rows: tableRows.map(r => [
        r.media,
        r.productGroup,
        r.channel,
        r.impressions,
        r.clicks,
        r.m.ctr != null ? (r.m.ctr * 100).toFixed(2) : '—',
        r.spend,
        r.quotes,
        r.conversions,
        r.m.cpa != null ? Math.round(r.m.cpa) : '—',
        r.adRevenue,
        r.m.roas != null ? r.m.roas.toFixed(1) : '—',
      ]),
    });
    onNotify?.('매체별 성과 테이블을 엑셀(CSV)로 다운로드했습니다.');
  };

  return (
    <div className="cr-view">
      <KpiCompareCards total={total} hasCompare={hasCompare} compareShort={compareShort} />

      <div className="cr-grid-2">
        <section className="cr-panel">
          <div className="cr-panel-head">
            <div>
              <h2>매체별 광고비 소진율</h2>
              <p>당월 계획 예산 대비 집행 광고비 및 잔여 예산 현황</p>
            </div>
          </div>
          <div className="cr-progress-list">
            {budgetProgress.map(item => (
              <div key={item.media} className="cr-progress-row">
                <div className="cr-progress-head">
                  <div className="cr-cell-flex">
                    <MediaLogo media={item.media} size={18} />
                    <strong>{item.media}</strong>
                  </div>
                  <span className="cr-progress-nums">
                    <b>{item.rate.toFixed(1)}%</b> · {formatMoneyCompact(item.spend)} / {formatMoneyCompact(item.budget)}
                  </span>
                </div>
                <div className="cr-progress-track">
                  <div className="cr-progress-fill" style={{ width: `${Math.min(100, item.rate)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="cr-panel">
          <div className="cr-panel-head">
            <div>
              <h2>매체별 목표 KPI 달성률</h2>
              <p>선택한 핵심 KPI의 계획 목표 대비 실제 달성 현황</p>
            </div>
            <div className="cr-segment" role="tablist">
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
          <div className="cr-progress-list">
            {kpiProgress.map(item => (
              <div key={item.media} className="cr-progress-row">
                <div className="cr-progress-head">
                  <div className="cr-cell-flex">
                    <MediaLogo media={item.media} size={18} />
                    <strong>{item.media}</strong>
                  </div>
                  <span className="cr-progress-nums">
                    <b className={item.rate >= 100 ? 'pos' : ''}>{item.rate.toFixed(1)}%</b> ·{' '}
                    {activeKpi.isMoney ? formatMoneyCompact(item.actual) : `${formatNumber(item.actual)}건`} /{' '}
                    {activeKpi.isMoney ? formatMoneyCompact(item.target) : `${formatNumber(item.target)}건`}
                  </span>
                </div>
                <div className="cr-progress-track">
                  <div
                    className={`cr-progress-fill${item.rate >= 100 ? ' pos' : ''}`}
                    style={{ width: `${Math.min(100, item.rate)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <AiInsightCard
        title="AI 매체 믹스 효율 분석"
        summaryText={aiSummaryText}
        onAskAi={() => onAskAi('매체별 CPA·ROAS 효율과 예산 재배분 우선순위를 분석해줘')}
      />

      <section className="cr-panel">
        <div className="cr-panel-head">
          <div>
            <h2>매체 × 상품 캠페인 성과 테이블</h2>
            <p>매체·상품군·가입채널 단위 상세 집행 지표</p>
          </div>
          <button type="button" className="cr-btn-export" onClick={handleExport}>
            <span className="material-symbols-outlined" aria-hidden="true">download</span>
            엑셀 다운로드
          </button>
        </div>
        <div className="cr-table-scroll">
          <table className="cr-table">
            <thead>
              <tr>
                <th className="cr-text-left">매체</th>
                <th className="cr-text-left">상품군</th>
                <th>가입채널</th>
                <th>노출</th>
                <th>클릭</th>
                <th>CTR</th>
                <th>광고비</th>
                <th>보험료산출</th>
                <th>가입전환</th>
                <th>CPA</th>
                <th>계약매출</th>
                <th>ROAS</th>
              </tr>
            </thead>
            <tbody>
              {tableRows.map(r => (
                <tr key={r.id}>
                  <td className="cr-text-left">
                    <div className="cr-cell-flex">
                      <MediaLogo media={r.media} size={18} />
                      <strong>{r.media}</strong>
                    </div>
                  </td>
                  <td className="cr-text-left"><ProductBadge productGroup={r.productGroup} /></td>
                  <td>{r.channel}</td>
                  <td>{formatNumber(r.impressions)}</td>
                  <td>{formatNumber(r.clicks)}</td>
                  <td>{formatPercent(r.m.ctr, 2)}</td>
                  <td>{formatMoneyCompact(r.spend)}</td>
                  <td>{formatNumber(r.quotes)}</td>
                  <td className="cr-accent-cell"><strong>{formatNumber(r.conversions)}</strong></td>
                  <td>{formatMoney(r.m.cpa)}</td>
                  <td><strong>{formatMoneyCompact(r.adRevenue)}</strong></td>
                  <td className="cr-accent-cell"><strong>{formatRoas(r.m.roas, 1)}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <ComparisonTable
        title="매체별 기간 비교"
        rows={rows}
        defaultDimension="media"
        hasCompare={hasCompare}
        periodLabel={periodLabel}
        compareLabel={compareLabel}
        compareShort={compareShort}
        filterSummary={filterSummary}
        onNotify={onNotify}
      />
    </div>
  );
}
