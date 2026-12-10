import { useMemo, useState } from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import KpiCompareCards from '../components/KpiCompareCards';
import ComparisonTable from '../components/ComparisonTable';
import AiInsightCard from '../components/AiInsightCard';
import { BrandBadge } from '../components/BrandCiVisual';
import { CHART_PALETTE } from '../data/constants';
import { groupByDimension, computeMetrics } from '../utils/aggregation';
import { downloadTableExcel } from '../utils/exportExcel';
import {
  formatMoney,
  formatMoneyCompact,
  formatNumber,
  formatPercent,
  formatRoas,
  formatSignedMoney,
  formatSignedPercent,
  formatSignedPp,
} from '../utils/format';

function buildTop10WithOthers(items, metricKey) {
  const sorted = [...items].sort((a, b) => (b.current[metricKey] || 0) - (a.current[metricKey] || 0));
  const totalVal = sorted.reduce((s, x) => s + (x.current[metricKey] || 0), 0);
  const top10 = sorted.slice(0, 10);
  const rest = sorted.slice(10);

  const list = top10.map((item, idx) => ({
    name: item.label,
    value: item.current[metricKey] || 0,
    share: totalVal ? ((item.current[metricKey] || 0) / totalVal) * 100 : 0,
    spend: item.current.spend,
    adRevenue: item.current.adRevenue,
    roas: item.current.roas,
    color: CHART_PALETTE[idx % (CHART_PALETTE.length - 1)],
  }));

  if (rest.length > 0) {
    const restSpend = rest.reduce((s, x) => s + x.current.spend, 0);
    const restRev = rest.reduce((s, x) => s + x.current.adRevenue, 0);
    const restVal = rest.reduce((s, x) => s + (x.current[metricKey] || 0), 0);
    list.push({
      name: `그 외 (${rest.length}개)`,
      value: restVal,
      share: totalVal ? (restVal / totalVal) * 100 : 0,
      spend: restSpend,
      adRevenue: restRev,
      roas: restSpend ? (restRev / restSpend) * 100 : null,
      color: '#94A3B8',
    });
  }

  return list;
}

function ShareDonutPanel({ title, subtitle, items, metric, onMetricChange }) {
  const data = useMemo(() => buildTop10WithOthers(items, metric), [items, metric]);

  return (
    <section className="ml-panel ml-donut-panel">
      <div className="ml-panel-head">
        <div>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>
        <div className="ml-segment" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={metric === 'adRevenue'}
            className={metric === 'adRevenue' ? 'active' : ''}
            onClick={() => onMetricChange('adRevenue')}
          >
            광고매출
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={metric === 'spend'}
            className={metric === 'spend' ? 'active' : ''}
            onClick={() => onMetricChange('spend')}
          >
            광고비
          </button>
        </div>
      </div>

      <div className="ml-donut-top">
        <div className="ml-donut-chart">
          <ResponsiveContainer width="100%" height={210}>
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={56}
                outerRadius={88}
                paddingAngle={1.5}
              >
                {data.map(entry => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                formatter={value => formatMoney(value)}
                contentStyle={{ borderRadius: 10, border: '1px solid #dbe4f0', fontSize: 12 }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <ul className="ml-donut-legend">
          {data.map(item => (
            <li key={item.name}>
              <span className="ml-legend-dot" style={{ background: item.color }} />
              <span className="ml-legend-name" title={item.name}>{item.name}</span>
              <strong className="ml-legend-pct">{item.share.toFixed(1)}%</strong>
            </li>
          ))}
        </ul>
      </div>

      <div className="ml-donut-summary-list">
        <div className="ml-donut-list-head">
          <span>항목 (TOP10 + 그외)</span>
          <span>광고비</span>
          <span>광고매출</span>
          <span>ROAS</span>
        </div>
        {data.map(item => (
          <div key={item.name} className="ml-donut-list-row">
            <span className="ml-donut-row-name">
              <i style={{ background: item.color }} />
              {item.name}
            </span>
            <span>{formatMoneyCompact(item.spend)}</span>
            <strong>{formatMoneyCompact(item.adRevenue)}</strong>
            <span className="ml-accent-cell">{formatRoas(item.roas, 0)}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function BrandAdView({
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
  const [brandMetric, setBrandMetric] = useState('adRevenue');
  const [lineMetric, setLineMetric] = useState('adRevenue');

  const brandGroups = useMemo(() => groupByDimension(rows, 'brand', hasCompare, 'adRevenue').items, [rows, hasCompare]);
  const lineGroups = useMemo(() => groupByDimension(rows, 'brandLine', hasCompare, 'adRevenue').items, [rows, hasCompare]);

  const detailRows = useMemo(
    () => [...rows].map(r => ({ ...r, m: computeMetrics(r) })).sort((a, b) => b.adRevenue - a.adRevenue),
    [rows]
  );

  const aiInsight = useMemo(() => {
    const sorted = [...brandGroups].sort((a, b) => (b.diff?.adRevenue || 0) - (a.diff?.adRevenue || 0));
    const top = sorted[0];
    const bottom = [...brandGroups].sort((a, b) => (a.diff?.adRevenue || 0) - (b.diff?.adRevenue || 0))[0];

    const evidence = [];
    if (top) {
      evidence.push(
        `[상위 브랜드] ${top.label}: 광고매출 ${formatMoney(top.current.adRevenue)}${hasCompare ? ` (${formatSignedMoney(top.diff?.adRevenue)}, ${formatSignedPercent(top.diff?.adRevenueRate)})` : ''} · 광고비 ${formatMoney(top.current.spend)} · 구매전환수 ${formatNumber(top.current.conversions)}건 · ROAS ${formatRoas(top.current.roas, 1)}${hasCompare ? ` (${formatSignedPp(top.diff?.roasPp)})` : ''}`
      );
    }
    if (bottom && bottom.key !== top?.key) {
      evidence.push(
        `[하위 브랜드] ${bottom.label}: 광고매출 ${formatMoney(bottom.current.adRevenue)}${hasCompare ? ` (${formatSignedMoney(bottom.diff?.adRevenue)}, ${formatSignedPercent(bottom.diff?.adRevenueRate)})` : ''} · 광고비 ${formatMoney(bottom.current.spend)} · 구매전환수 ${formatNumber(bottom.current.conversions)}건 · ROAS ${formatRoas(bottom.current.roas, 1)}${hasCompare ? ` (${formatSignedPp(bottom.diff?.roasPp)})` : ''}`
      );
    }

    return {
      evidence,
      operations: [
        top ? `${top.label} 브랜드라인 주력 번들 구성 및 검색·협력광고 집중 집행` : '브랜드별 핵심 상품 중심 운영',
        bottom ? `${bottom.label} 시즌 프로모션 종료 이후 전환율 둔화 및 리타겟팅 모수 축소` : '브랜드별 소재 교체 주기 정기 점검',
      ],
      checks: [
        bottom ? `${bottom.label}의 키워드·소재 CTR 변화 및 경쟁 브랜드 할인 행사 여부 확인` : '하위 브랜드 라인업의 노출 점유율 점검',
        '미분류(미등록 브랜드) 캠페인 트래킹 코드 정리 및 브랜드 매핑 보완',
      ],
    };
  }, [brandGroups, hasCompare]);

  const handleExportDetail = () => {
    downloadTableExcel({
      filename: 'maeil_brand_product_detail',
      title: '브랜드/브랜드라인/상품별 성과 테이블',
      periodLabel,
      compareLabel,
      filterSummary,
      headers: ['브랜드', '브랜드라인', '상품', '노출', '클릭', 'CTR(%)', 'CPC(원)', '광고비(원)', '구매전환수', '광고매출(원)', 'CVR(%)', 'ROAS(%)'],
      rows: detailRows.map(r => [
        r.brand,
        r.brandLine,
        r.product,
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
    onNotify?.('브랜드/브랜드라인/상품별 성과 테이블을 엑셀(CSV)로 다운로드했습니다.');
  };

  return (
    <div className="ml-view">
      <KpiCompareCards total={total} hasCompare={hasCompare} compareShort={compareShort} />

      <div className="ml-grid-2">
        <ShareDonutPanel
          title="브랜드별 성과"
          subtitle="브랜드별 비중 (TOP10 + 그외)"
          items={brandGroups}
          metric={brandMetric}
          onMetricChange={setBrandMetric}
        />
        <ShareDonutPanel
          title="브랜드라인별 성과"
          subtitle="브랜드라인별 비중 (TOP10 + 그외)"
          items={lineGroups}
          metric={lineMetric}
          onMetricChange={setLineMetric}
        />
      </div>

      <ComparisonTable
        title="분류별 성과 비교"
        rows={rows}
        mode="ad"
        defaultDimension="brand"
        hasCompare={hasCompare}
        periodLabel={periodLabel}
        compareLabel={compareLabel}
        compareShort={compareShort}
        filterSummary={filterSummary}
        onNotify={onNotify}
      />

      <AiInsightCard
        title="AI 브랜드 증감 분석"
        evidence={aiInsight.evidence}
        operations={aiInsight.operations}
        checks={aiInsight.checks}
        onAskAi={() => onAskAi('이번 기간 광고매출이 가장 크게 늘어난 브랜드와 감소한 브랜드는?')}
      />

      <section className="ml-panel">
        <div className="ml-panel-head">
          <div>
            <h2>브랜드 / 브랜드라인 / 상품별 성과 테이블</h2>
            <p>브랜드 및 브랜드라인 하위 상품별 세부 광고 효율 지표</p>
          </div>
          <div className="ml-panel-actions">
            <span className="ml-pill">총 {detailRows.length}건</span>
            <button type="button" className="ml-btn-export" onClick={handleExportDetail}>
              <span className="material-symbols-outlined" aria-hidden="true">download</span>
              엑셀 다운로드
            </button>
          </div>
        </div>
        <div className="ml-table-scroll">
          <table className="ml-table">
            <thead>
              <tr>
                <th className="ml-text-left">브랜드</th>
                <th className="ml-text-left">브랜드라인</th>
                <th className="ml-text-left">상품</th>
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
              {detailRows.map(r => (
                <tr key={r.id}>
                  <td>
                    <div className="ml-cell-flex">
                      <BrandBadge brand={r.brand} size={22} />
                      <strong>{r.brand}</strong>
                    </div>
                  </td>
                  <td className="ml-text-left">{r.brandLine}</td>
                  <td className="ml-text-left ml-product-col" title={r.product}>{r.product}</td>
                  <td>{formatNumber(r.impressions)}</td>
                  <td>{formatNumber(r.clicks)}</td>
                  <td>{formatPercent(r.m.ctr, 2)}</td>
                  <td>{formatMoney(r.m.cpc)}</td>
                  <td>{formatMoney(r.spend)}</td>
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
