import { useMemo, useState } from 'react';
import { DIMENSION_OPTIONS } from '../data/constants';
import { groupByDimension } from '../utils/aggregation';
import {
  formatMoney,
  formatMoneyCompact,
  formatNumber,
  formatPercent,
  formatRoas,
  formatSignedPercent,
  formatSignedPp,
} from '../utils/format';
import { downloadTableExcel } from '../utils/exportExcel';

function DeltaCell({ value, isPp = false, inverse = false }) {
  if (value == null || Number.isNaN(value)) {
    return <span className="cr-diff-val neutral">—</span>;
  }
  const positive = value === 0 ? null : inverse ? value < 0 : value > 0;
  const cls = positive === null ? 'neutral' : positive ? 'positive' : 'negative';
  return (
    <span className={`cr-diff-val ${cls}`}>
      {isPp ? formatSignedPp(value, 1) : formatSignedPercent(value, 1)}
    </span>
  );
}

export default function ComparisonTable({
  title = '분류별 성과 비교',
  subtitle = '항목·합계별 비교기 / 당기 / 증감 3행 비교 (합계는 전체 필터 기준)',
  rows,
  defaultDimension = 'productGroup',
  hasCompare,
  periodLabel,
  compareLabel,
  compareShort,
  filterSummary,
  onNotify,
}) {
  const [dimension, setDimension] = useState(defaultDimension);

  const { items, total } = useMemo(
    () => groupByDimension(rows, dimension, hasCompare, 'adRevenue'),
    [rows, dimension, hasCompare]
  );

  const dimLabel = DIMENSION_OPTIONS.find(o => o.id === dimension)?.label || dimension;

  const handleExport = () => {
    const headers = [
      dimLabel,
      '구분',
      '노출수',
      '클릭수',
      'CTR(%)',
      '광고비(원)',
      '보험료산출(건)',
      '가입전환(건)',
      '산출→가입CVR(%)',
      'CPA(원)',
      '계약매출(원)',
      'ROAS(%)',
    ];
    const exportRows = [];
    const pushGroup = (label, agg) => {
      if (hasCompare && agg.previous) {
        exportRows.push([
          label,
          compareShort,
          agg.previous.impressions,
          agg.previous.clicks,
          agg.previous.ctr != null ? (agg.previous.ctr * 100).toFixed(2) : '—',
          agg.previous.spend,
          agg.previous.quotes,
          agg.previous.conversions,
          agg.previous.cvr != null ? (agg.previous.cvr * 100).toFixed(2) : '—',
          agg.previous.cpa != null ? Math.round(agg.previous.cpa) : '—',
          agg.previous.adRevenue,
          agg.previous.roas != null ? agg.previous.roas.toFixed(1) : '—',
        ]);
      }
      exportRows.push([
        label,
        '당기',
        agg.current.impressions,
        agg.current.clicks,
        agg.current.ctr != null ? (agg.current.ctr * 100).toFixed(2) : '—',
        agg.current.spend,
        agg.current.quotes,
        agg.current.conversions,
        agg.current.cvr != null ? (agg.current.cvr * 100).toFixed(2) : '—',
        agg.current.cpa != null ? Math.round(agg.current.cpa) : '—',
        agg.current.adRevenue,
        agg.current.roas != null ? agg.current.roas.toFixed(1) : '—',
      ]);
      if (hasCompare && agg.diff) {
        exportRows.push([
          label,
          '증감',
          formatSignedPercent(agg.diff.impressionsRate),
          formatSignedPercent(agg.diff.clicksRate),
          formatSignedPp(agg.diff.ctrPp),
          formatSignedPercent(agg.diff.spendRate),
          formatSignedPercent(agg.diff.quotesRate),
          formatSignedPercent(agg.diff.conversionsRate),
          formatSignedPp(agg.diff.cvrPp),
          formatSignedPercent(agg.diff.cpaRate),
          formatSignedPercent(agg.diff.adRevenueRate),
          formatSignedPp(agg.diff.roasPp),
        ]);
      }
    };
    pushGroup('전체 합계', total);
    items.forEach(item => pushGroup(item.label, item));

    downloadTableExcel({
      filename: `carrot_comparison_${dimension}`,
      title: `${title} (${dimLabel})`,
      periodLabel,
      compareLabel,
      filterSummary,
      headers,
      rows: exportRows,
    });
    onNotify?.(`${title}(${dimLabel}) 테이블을 엑셀(CSV)로 다운로드했습니다.`);
  };

  const renderGroupRows = (label, agg, isTotal = false) => {
    const rowSpan = hasCompare ? 3 : 1;
    return [
      hasCompare && agg.previous && (
        <tr key={`${label}-prev`} className={`cr-row-prev${isTotal ? ' cr-row-total' : ''}`}>
          <td rowSpan={rowSpan} className="cr-sticky-dim">
            <strong>{label}</strong>
          </td>
          <td className="cr-row-kind">{compareShort}</td>
          <td>{formatNumber(agg.previous.impressions)}</td>
          <td>{formatNumber(agg.previous.clicks)}</td>
          <td>{formatPercent(agg.previous.ctr, 2)}</td>
          <td>{formatMoneyCompact(agg.previous.spend)}</td>
          <td>{formatNumber(agg.previous.quotes)}</td>
          <td>{formatNumber(agg.previous.conversions)}</td>
          <td>{formatPercent(agg.previous.cvr, 2)}</td>
          <td>{formatMoney(agg.previous.cpa)}</td>
          <td>{formatMoneyCompact(agg.previous.adRevenue)}</td>
          <td>{formatRoas(agg.previous.roas, 1)}</td>
        </tr>
      ),
      <tr key={`${label}-curr`} className={`cr-row-curr${isTotal ? ' cr-row-total' : ''}`}>
        {!hasCompare && (
          <td className="cr-sticky-dim">
            <strong>{label}</strong>
          </td>
        )}
        <td className="cr-row-kind curr">당기</td>
        <td>{formatNumber(agg.current.impressions)}</td>
        <td>{formatNumber(agg.current.clicks)}</td>
        <td>{formatPercent(agg.current.ctr, 2)}</td>
        <td><strong>{formatMoneyCompact(agg.current.spend)}</strong></td>
        <td>{formatNumber(agg.current.quotes)}</td>
        <td className="cr-accent-cell"><strong>{formatNumber(agg.current.conversions)}</strong></td>
        <td>{formatPercent(agg.current.cvr, 2)}</td>
        <td>{formatMoney(agg.current.cpa)}</td>
        <td><strong>{formatMoneyCompact(agg.current.adRevenue)}</strong></td>
        <td className="cr-accent-cell"><strong>{formatRoas(agg.current.roas, 1)}</strong></td>
      </tr>,
      hasCompare && agg.diff && (
        <tr key={`${label}-diff`} className={`cr-row-diff${isTotal ? ' cr-row-total' : ''}`}>
          <td className="cr-row-kind diff">증감</td>
          <td><DeltaCell value={agg.diff.impressionsRate} /></td>
          <td><DeltaCell value={agg.diff.clicksRate} /></td>
          <td><DeltaCell value={agg.diff.ctrPp} isPp /></td>
          <td><DeltaCell value={agg.diff.spendRate} inverse /></td>
          <td><DeltaCell value={agg.diff.quotesRate} /></td>
          <td><DeltaCell value={agg.diff.conversionsRate} /></td>
          <td><DeltaCell value={agg.diff.cvrPp} isPp /></td>
          <td><DeltaCell value={agg.diff.cpaRate} inverse /></td>
          <td><DeltaCell value={agg.diff.adRevenueRate} /></td>
          <td><DeltaCell value={agg.diff.roasPp} isPp /></td>
        </tr>
      ),
    ];
  };

  return (
    <section className="cr-panel">
      <div className="cr-panel-head">
        <div>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>
        <div className="cr-panel-actions">
          <div className="cr-segment" role="tablist" aria-label="분류 기준 선택">
            {DIMENSION_OPTIONS.map(opt => (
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
          <button type="button" className="cr-btn-export" onClick={handleExport}>
            <span className="material-symbols-outlined" aria-hidden="true">download</span>
            엑셀 다운로드
          </button>
        </div>
      </div>

      <div className="cr-table-scroll">
        <table className="cr-table cr-compare-table">
          <thead>
            <tr>
              <th className="cr-text-left">{dimLabel}</th>
              <th>구분</th>
              <th>노출수</th>
              <th>클릭수</th>
              <th>CTR</th>
              <th>광고비</th>
              <th>보험료 산출</th>
              <th>가입 전환</th>
              <th>산출→가입 CVR</th>
              <th>CPA</th>
              <th>계약매출</th>
              <th>ROAS</th>
            </tr>
          </thead>
          <tbody>
            {renderGroupRows('전체 합계', total, true)}
            {items.map(item => renderGroupRows(item.label, item, false))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
