import {
  formatMoney,
  formatRoas,
  formatSignedMoney,
  formatSignedPercent,
  formatSignedPp,
} from '../utils/format';

function DeltaBadge({ value, label, isPositive }) {
  if (value == null) return <span className="ml-delta neutral">—</span>;
  const cls = value === 0 ? 'neutral' : isPositive ? 'positive' : 'negative';
  const arrow = value > 0 ? '↗' : value < 0 ? '↘' : '→';
  return (
    <span className={`ml-delta ${cls}`}>
      {arrow} {label}
    </span>
  );
}

export default function KpiCompareCards({ total, hasCompare, compareShort }) {
  const { current, previous, diff } = total;

  return (
    <div className="ml-kpi-grid ml-kpi-grid-3">
      <section className="ml-kpi-card">
        <div className="ml-kpi-head">
          <span>광고비</span>
          <span className="material-symbols-outlined" aria-hidden="true">account_balance_wallet</span>
        </div>
        <strong className="ml-kpi-value">{formatMoney(current.spend)}</strong>
        <div className="ml-kpi-compare">
          {hasCompare && previous ? (
            <>
              <span className="ml-kpi-prev">{compareShort} {formatMoney(previous.spend)}</span>
              <div className="ml-kpi-deltas">
                <span className="ml-kpi-diff-amt">{formatSignedMoney(diff.spend)}</span>
                <DeltaBadge
                  value={diff.spendRate}
                  label={formatSignedPercent(diff.spendRate)}
                  isPositive={diff.spendRate <= 0}
                />
              </div>
            </>
          ) : (
            <span className="ml-kpi-prev">비교 기간 미선택</span>
          )}
        </div>
      </section>

      <section className="ml-kpi-card ml-kpi-highlight">
        <div className="ml-kpi-head">
          <span>매체 보고 광고매출</span>
          <span className="material-symbols-outlined" aria-hidden="true">trending_up</span>
        </div>
        <strong className="ml-kpi-value">{formatMoney(current.adRevenue)}</strong>
        <div className="ml-kpi-compare">
          {hasCompare && previous ? (
            <>
              <span className="ml-kpi-prev">{compareShort} {formatMoney(previous.adRevenue)}</span>
              <div className="ml-kpi-deltas">
                <span className="ml-kpi-diff-amt">{formatSignedMoney(diff.adRevenue)}</span>
                <DeltaBadge
                  value={diff.adRevenueRate}
                  label={formatSignedPercent(diff.adRevenueRate)}
                  isPositive={diff.adRevenueRate >= 0}
                />
              </div>
            </>
          ) : (
            <span className="ml-kpi-prev">비교 기간 미선택</span>
          )}
        </div>
      </section>

      <section className="ml-kpi-card">
        <div className="ml-kpi-head">
          <span>ROAS</span>
          <span className="material-symbols-outlined" aria-hidden="true">speed</span>
        </div>
        <strong className="ml-kpi-value ml-accent-text">{formatRoas(current.roas, 1)}</strong>
        <div className="ml-kpi-compare">
          {hasCompare && previous ? (
            <>
              <span className="ml-kpi-prev">{compareShort} {formatRoas(previous.roas, 1)}</span>
              <div className="ml-kpi-deltas">
                <DeltaBadge
                  value={diff.roasPp}
                  label={formatSignedPp(diff.roasPp, 1)}
                  isPositive={diff.roasPp >= 0}
                />
              </div>
            </>
          ) : (
            <span className="ml-kpi-prev">비교 기간 미선택</span>
          )}
        </div>
      </section>
    </div>
  );
}
