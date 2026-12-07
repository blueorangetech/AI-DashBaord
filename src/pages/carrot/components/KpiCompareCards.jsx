import {
  formatMoney,
  formatMoneyCompact,
  formatNumber,
  formatRoas,
  formatSignedMoney,
  formatSignedNumber,
  formatSignedPercent,
  formatSignedPp,
} from '../utils/format';

function DeltaBadge({ value, label, isPositive }) {
  if (value == null) return <span className="cr-delta neutral">—</span>;
  const cls = value === 0 ? 'neutral' : isPositive ? 'positive' : 'negative';
  const arrow = value > 0 ? '↗' : value < 0 ? '↘' : '→';
  return (
    <span className={`cr-delta ${cls}`}>
      {arrow} {label}
    </span>
  );
}

export default function KpiCompareCards({ total, hasCompare, compareShort }) {
  const { current, previous, diff } = total;

  return (
    <div className="cr-kpi-grid cr-kpi-grid-4">
      <section className="cr-kpi-card">
        <div className="cr-kpi-head">
          <span>집행 광고비</span>
          <span className="material-symbols-outlined" aria-hidden="true">account_balance_wallet</span>
        </div>
        <strong className="cr-kpi-value">{formatMoneyCompact(current.spend)}</strong>
        <div className="cr-kpi-compare">
          {hasCompare && previous ? (
            <>
              <span className="cr-kpi-prev">{compareShort} {formatMoneyCompact(previous.spend)}</span>
              <div className="cr-kpi-deltas">
                <DeltaBadge
                  value={diff.spendRate}
                  label={formatSignedPercent(diff.spendRate)}
                  isPositive={diff.spendRate <= 0}
                />
              </div>
            </>
          ) : (
            <span className="cr-kpi-prev">비교 기간 미선택</span>
          )}
        </div>
      </section>

      <section className="cr-kpi-card">
        <div className="cr-kpi-head">
          <span>가입 전환수 (보험료 산출)</span>
          <span className="material-symbols-outlined" aria-hidden="true">verified_user</span>
        </div>
        <strong className="cr-kpi-value">
          {formatNumber(current.conversions)}건
          <small className="cr-kpi-sub-inline">산출 {formatNumber(current.quotes)}</small>
        </strong>
        <div className="cr-kpi-compare">
          {hasCompare && previous ? (
            <>
              <span className="cr-kpi-prev">{compareShort} {formatNumber(previous.conversions)}건</span>
              <div className="cr-kpi-deltas">
                <span className="cr-kpi-diff-amt">{formatSignedNumber(diff.conversions)}건</span>
                <DeltaBadge
                  value={diff.conversionsRate}
                  label={formatSignedPercent(diff.conversionsRate)}
                  isPositive={diff.conversionsRate >= 0}
                />
              </div>
            </>
          ) : (
            <span className="cr-kpi-prev">비교 기간 미선택</span>
          )}
        </div>
      </section>

      <section className="cr-kpi-card cr-kpi-highlight">
        <div className="cr-kpi-head">
          <span>초회 계약매출</span>
          <span className="material-symbols-outlined" aria-hidden="true">trending_up</span>
        </div>
        <strong className="cr-kpi-value">{formatMoneyCompact(current.adRevenue)}</strong>
        <div className="cr-kpi-compare">
          {hasCompare && previous ? (
            <>
              <span className="cr-kpi-prev">{compareShort} {formatMoneyCompact(previous.adRevenue)}</span>
              <div className="cr-kpi-deltas">
                <span className="cr-kpi-diff-amt">{formatSignedMoney(diff.adRevenue)}</span>
                <DeltaBadge
                  value={diff.adRevenueRate}
                  label={formatSignedPercent(diff.adRevenueRate)}
                  isPositive={diff.adRevenueRate >= 0}
                />
              </div>
            </>
          ) : (
            <span className="cr-kpi-prev">비교 기간 미선택</span>
          )}
        </div>
      </section>

      <section className="cr-kpi-card">
        <div className="cr-kpi-head">
          <span>ROAS · 가입 CPA</span>
          <span className="material-symbols-outlined" aria-hidden="true">speed</span>
        </div>
        <strong className="cr-kpi-value cr-accent-text">
          {formatRoas(current.roas, 1)}
          <small className="cr-kpi-sub-inline">CPA {formatMoney(current.cpa)}</small>
        </strong>
        <div className="cr-kpi-compare">
          {hasCompare && previous ? (
            <>
              <span className="cr-kpi-prev">{compareShort} {formatRoas(previous.roas, 1)}</span>
              <div className="cr-kpi-deltas">
                <DeltaBadge
                  value={diff.roasPp}
                  label={formatSignedPp(diff.roasPp, 1)}
                  isPositive={diff.roasPp >= 0}
                />
              </div>
            </>
          ) : (
            <span className="cr-kpi-prev">비교 기간 미선택</span>
          )}
        </div>
      </section>
    </div>
  );
}
