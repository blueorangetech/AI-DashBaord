import { useMemo, useState } from 'react';
import { DIMENSION_OPTIONS, SALES_DIMENSION_OPTIONS } from '../data/constants';
import { groupByDimension } from '../utils/aggregation';
import {
  formatMoney,
  formatNumber,
  formatPercent,
  formatRoas,
  formatSignedPercent,
  formatSignedPp,
} from '../utils/format';
import { downloadTableExcel } from '../utils/exportExcel';

function DeltaCell({ value, isPp = false, inverse = false }) {
  if (value == null || Number.isNaN(value)) {
    return <span className="ml-diff-val neutral">—</span>;
  }
  const positive = value === 0 ? null : inverse ? value < 0 : value > 0;
  const cls = positive === null ? 'neutral' : positive ? 'positive' : 'negative';
  return (
    <span className={`ml-diff-val ${cls}`}>
      {isPp ? formatSignedPp(value, 1) : formatSignedPercent(value, 1)}
    </span>
  );
}

export default function ComparisonTable({
  title = '분류별 성과 비교',
  subtitle = '항목·합계별 비교기 / 당기 / 증감 3행 비교 (합계는 전체 필터 기준)',
  rows,
  mode = 'ad', // 'ad' | 'sales'
  defaultDimension = 'business',
  hasCompare,
  periodLabel,
  compareLabel,
  compareShort,
  filterSummary,
  onNotify,
}) {
  const options = mode === 'sales' ? SALES_DIMENSION_OPTIONS : DIMENSION_OPTIONS;
  const [dimension, setDimension] = useState(defaultDimension);

  const { items, total } = useMemo(
    () => groupByDimension(rows, dimension, hasCompare, mode === 'sales' ? 'actualRevenue' : 'adRevenue'),
    [rows, dimension, hasCompare, mode]
  );

  const dimLabel = options.find(o => o.id === dimension)?.label || dimension;

  const handleExport = () => {
    if (mode === 'sales') {
      const headers = [dimLabel, '구분', '광고비(원)', '실매출(원)', '매출 비중(%)', '주문수(건)', '판매수량(개)', '객단가(원)', 'MER(%)'];
      const exportRows = [];
      const pushGroup = (label, agg, share, prevShare, sharePp) => {
        if (hasCompare && agg.previous) {
          exportRows.push([
            label, compareShort, agg.previous.spend, agg.previous.actualRevenue,
            prevShare != null ? prevShare.toFixed(1) : '—', agg.previous.orders, agg.previous.quantity,
            agg.previous.aov != null ? Math.round(agg.previous.aov) : '—',
            agg.previous.mer != null ? agg.previous.mer.toFixed(1) : '—',
          ]);
        }
        exportRows.push([
          label, '당기', agg.current.spend, agg.current.actualRevenue, share.toFixed(1),
          agg.current.orders, agg.current.quantity,
          agg.current.aov != null ? Math.round(agg.current.aov) : '—',
          agg.current.mer != null ? agg.current.mer.toFixed(1) : '—',
        ]);
        if (hasCompare && agg.diff) {
          exportRows.push([
            label, '증감', formatSignedPercent(agg.diff.spendRate), formatSignedPercent(agg.diff.actualRevenueRate),
            formatSignedPp(sharePp), formatSignedPercent(agg.diff.ordersRate), formatSignedPercent(agg.diff.quantityRate),
            formatSignedPercent(agg.diff.aovRate), formatSignedPp(agg.diff.merPp),
          ]);
        }
      };
      pushGroup('전체 합계', total, 100, hasCompare ? 100 : null, 0);
      items.forEach(item => pushGroup(item.label, item, item.salesShare, item.prevSalesShare, item.salesSharePp));
      downloadTableExcel({
        filename: `maeil_sales_comparison_${dimension}`,
        title: `${title} (${dimLabel})`,
        periodLabel,
        compareLabel,
        filterSummary,
        unit: '원 / 건 / 개 / % / %p',
        headers,
        rows: exportRows,
      });
    } else {
      const headers = [dimLabel, '구분', '노출수', '클릭수', 'CTR(%)', 'CPC(원)', '광고비(원)', '구매전환수', '광고매출(원)', 'CVR(%)', 'ROAS(%)'];
      const exportRows = [];
      const pushGroup = (label, agg) => {
        if (hasCompare && agg.previous) {
          exportRows.push([
            label, compareShort, agg.previous.impressions, agg.previous.clicks,
            agg.previous.ctr != null ? (agg.previous.ctr * 100).toFixed(2) : '—',
            agg.previous.cpc != null ? Math.round(agg.previous.cpc) : '—',
            agg.previous.spend, agg.previous.conversions, agg.previous.adRevenue,
            agg.previous.cvr != null ? (agg.previous.cvr * 100).toFixed(2) : '—',
            agg.previous.roas != null ? agg.previous.roas.toFixed(1) : '—',
          ]);
        }
        exportRows.push([
          label, '당기', agg.current.impressions, agg.current.clicks,
          agg.current.ctr != null ? (agg.current.ctr * 100).toFixed(2) : '—',
          agg.current.cpc != null ? Math.round(agg.current.cpc) : '—',
          agg.current.spend, agg.current.conversions, agg.current.adRevenue,
          agg.current.cvr != null ? (agg.current.cvr * 100).toFixed(2) : '—',
          agg.current.roas != null ? agg.current.roas.toFixed(1) : '—',
        ]);
        if (hasCompare && agg.diff) {
          exportRows.push([
            label, '증감', formatSignedPercent(agg.diff.impressionsRate), formatSignedPercent(agg.diff.clicksRate),
            formatSignedPp(agg.diff.ctrPp), formatSignedPercent(agg.diff.cpcRate), formatSignedPercent(agg.diff.spendRate),
            formatSignedPercent(agg.diff.conversionsRate), formatSignedPercent(agg.diff.adRevenueRate),
            formatSignedPp(agg.diff.cvrPp), formatSignedPp(agg.diff.roasPp),
          ]);
        }
      };
      pushGroup('전체 합계', total);
      items.forEach(item => pushGroup(item.label, item));
      downloadTableExcel({
        filename: `maeil_ad_comparison_${dimension}`,
        title: `${title} (${dimLabel})`,
        periodLabel,
        compareLabel,
        filterSummary,
        unit: '원 / 건 / % / %p',
        headers,
        rows: exportRows,
      });
    }
    onNotify?.(`'${title} (${dimLabel})' 표를 엑셀(CSV)로 다운로드했습니다.`);
  };

  const rowSpan = hasCompare ? 3 : 1;

  const renderAdRows = (key, label, agg, isTotal = false) => (
    <tbody key={key} className={isTotal ? 'ml-tbody-total' : 'ml-tbody-group'}>
      {hasCompare && agg.previous && (
        <tr className="ml-row-prev">
          <td rowSpan={rowSpan} className="ml-dim-cell">
            <strong>{label}</strong>
          </td>
          <td className="ml-period-cell"><span className="ml-row-tag prev">{compareShort}</span></td>
          <td>{formatNumber(agg.previous.impressions)}</td>
          <td>{formatNumber(agg.previous.clicks)}</td>
          <td>{formatPercent(agg.previous.ctr, 2)}</td>
          <td>{formatMoney(agg.previous.cpc)}</td>
          <td>{formatMoney(agg.previous.spend)}</td>
          <td>{formatNumber(agg.previous.conversions)}</td>
          <td>{formatMoney(agg.previous.adRevenue)}</td>
          <td>{formatPercent(agg.previous.cvr, 2)}</td>
          <td>{formatRoas(agg.previous.roas, 1)}</td>
        </tr>
      )}
      <tr className="ml-row-curr">
        {!hasCompare && (
          <td className="ml-dim-cell">
            <strong>{label}</strong>
          </td>
        )}
        <td className="ml-period-cell"><span className="ml-row-tag curr">당기</span></td>
        <td>{formatNumber(agg.current.impressions)}</td>
        <td>{formatNumber(agg.current.clicks)}</td>
        <td>{formatPercent(agg.current.ctr, 2)}</td>
        <td>{formatMoney(agg.current.cpc)}</td>
        <td><strong>{formatMoney(agg.current.spend)}</strong></td>
        <td className="ml-accent-cell">{formatNumber(agg.current.conversions)}</td>
        <td><strong>{formatMoney(agg.current.adRevenue)}</strong></td>
        <td>{formatPercent(agg.current.cvr, 2)}</td>
        <td className="ml-accent-cell"><strong>{formatRoas(agg.current.roas, 1)}</strong></td>
      </tr>
      {hasCompare && agg.diff && (
        <tr className="ml-row-diff">
          <td className="ml-period-cell"><span className="ml-row-tag diff">증감</span></td>
          <td><DeltaCell value={agg.diff.impressionsRate} /></td>
          <td><DeltaCell value={agg.diff.clicksRate} /></td>
          <td><DeltaCell value={agg.diff.ctrPp} isPp /></td>
          <td><DeltaCell value={agg.diff.cpcRate} inverse /></td>
          <td><DeltaCell value={agg.diff.spendRate} inverse /></td>
          <td><DeltaCell value={agg.diff.conversionsRate} /></td>
          <td><DeltaCell value={agg.diff.adRevenueRate} /></td>
          <td><DeltaCell value={agg.diff.cvrPp} isPp /></td>
          <td><DeltaCell value={agg.diff.roasPp} isPp /></td>
        </tr>
      )}
    </tbody>
  );

  const renderSalesRows = (key, label, agg, share, prevShare, sharePp, isTotal = false, color = null) => (
    <tbody key={key} className={isTotal ? 'ml-tbody-total' : 'ml-tbody-group'}>
      {hasCompare && agg.previous && (
        <tr className="ml-row-prev">
          <td rowSpan={rowSpan} className="ml-dim-cell">
            <span className="ml-dim-label-wrap">
              {color && <i className="ml-inflow-dot" style={{ background: color }} />}
              <strong>{label}</strong>
            </span>
          </td>
          <td className="ml-period-cell"><span className="ml-row-tag prev">{compareShort}</span></td>
          <td>{formatMoney(agg.previous.spend)}</td>
          <td>{formatMoney(agg.previous.actualRevenue)}</td>
          <td>{prevShare != null ? `${prevShare.toFixed(1)}%` : '—'}</td>
          <td>{formatNumber(agg.previous.orders)}</td>
          <td>{formatNumber(agg.previous.quantity)}</td>
          <td>{formatMoney(agg.previous.aov)}</td>
          <td>{formatRoas(agg.previous.mer, 1)}</td>
        </tr>
      )}
      <tr className="ml-row-curr">
        {!hasCompare && (
          <td className="ml-dim-cell">
            <span className="ml-dim-label-wrap">
              {color && <i className="ml-inflow-dot" style={{ background: color }} />}
              <strong>{label}</strong>
            </span>
          </td>
        )}
        <td className="ml-period-cell"><span className="ml-row-tag curr">당기</span></td>
        <td>{formatMoney(agg.current.spend)}</td>
        <td><strong>{formatMoney(agg.current.actualRevenue)}</strong></td>
        <td>{share.toFixed(1)}%</td>
        <td className="ml-accent-cell">{formatNumber(agg.current.orders)}</td>
        <td>{formatNumber(agg.current.quantity)}</td>
        <td>{formatMoney(agg.current.aov)}</td>
        <td className="ml-accent-cell"><strong>{formatRoas(agg.current.mer, 1)}</strong></td>
      </tr>
      {hasCompare && agg.diff && (
        <tr className="ml-row-diff">
          <td className="ml-period-cell"><span className="ml-row-tag diff">증감</span></td>
          <td><DeltaCell value={agg.diff.spendRate} inverse /></td>
          <td><DeltaCell value={agg.diff.actualRevenueRate} /></td>
          <td><DeltaCell value={sharePp} isPp /></td>
          <td><DeltaCell value={agg.diff.ordersRate} /></td>
          <td><DeltaCell value={agg.diff.quantityRate} /></td>
          <td><DeltaCell value={agg.diff.aovRate} /></td>
          <td><DeltaCell value={agg.diff.merPp} isPp /></td>
        </tr>
      )}
    </tbody>
  );

  return (
    <section className="ml-panel">
      <div className="ml-panel-head">
        <div>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>
        <div className="ml-panel-actions">
          <div className="ml-segment" role="tablist" aria-label="분류 기준 선택">
            {options.map(opt => (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={dimension === opt.id}
                className={dimension === opt.id ? 'active' : ''}
                onClick={() => setDimension(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <button type="button" className="ml-btn-export" onClick={handleExport}>
            <span className="material-symbols-outlined" aria-hidden="true">download</span>
            엑셀 다운로드
          </button>
        </div>
      </div>

      <div className="ml-table-scroll">
        <table className="ml-table ml-compare-table">
          <thead>
            {mode === 'sales' ? (
              <tr>
                <th>{dimLabel}</th>
                <th className="ml-col-period">구분</th>
                <th>광고비</th>
                <th>실매출</th>
                <th>매출 비중</th>
                <th>주문수</th>
                <th>판매수량</th>
                <th>객단가</th>
                <th>MER</th>
              </tr>
            ) : (
              <tr>
                <th>{dimLabel}</th>
                <th className="ml-col-period">구분</th>
                <th>노출수</th>
                <th>클릭수</th>
                <th>CTR</th>
                <th>CPC</th>
                <th>광고비</th>
                <th>구매전환수</th>
                <th>광고매출</th>
                <th>CVR</th>
                <th>ROAS</th>
              </tr>
            )}
          </thead>
          {mode === 'sales' ? (
            <>
              {renderSalesRows('total', '전체 합계', total, 100, hasCompare ? 100 : null, 0, true)}
              {items.map(item =>
                renderSalesRows(item.key, item.label, item, item.salesShare, item.prevSalesShare, item.salesSharePp, false, item.color)
              )}
            </>
          ) : (
            <>
              {renderAdRows('total', '전체 합계', total, true)}
              {items.map(item => renderAdRows(item.key, item.label, item))}
            </>
          )}
        </table>
      </div>
      <div className="ml-table-foot">
        <span>총 {items.length}개 {dimLabel} 항목</span>
        <span>
          {mode === 'sales'
            ? '비중·MER 증감은 %p, 그 외 지표는 증감률(%) · 비교기 0 또는 미수집은 — 표시'
            : 'CTR·CVR·ROAS 증감은 %p, 그 외 지표는 증감률(%) · 비교기 0 또는 미수집은 — 표시'}
        </span>
      </div>
    </section>
  );
}
