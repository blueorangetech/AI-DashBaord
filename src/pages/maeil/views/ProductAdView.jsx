import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import KpiCompareCards from '../components/KpiCompareCards';
import AiInsightCard from '../components/AiInsightCard';
import { computeMetrics } from '../utils/aggregation';
import { downloadTableExcel } from '../utils/exportExcel';
import {
  formatCompactAxis,
  formatMoney,
  formatMoneyCompact,
  formatNumber,
  formatPercent,
  formatRoas,
  formatSignedMoney,
  formatSignedPp,
} from '../utils/format';

const PRODUCT_METRICS = [
  { id: 'adRevenue', label: '광고매출', type: 'money' },
  { id: 'spend', label: '광고비', type: 'money' },
  { id: 'roas', label: 'ROAS', type: 'roas' },
  { id: 'impressions', label: '노출수', type: 'count' },
  { id: 'clicks', label: '클릭수', type: 'count' },
];

function SkuDetailTooltip({ active, payload, metric }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;

  const fmt = val => {
    if (metric.type === 'money') return formatMoney(val);
    if (metric.type === 'roas') return formatRoas(val, 1);
    return formatNumber(val);
  };

  return (
    <div className="ml-sku-tooltip">
      <div className="ml-sku-tooltip-head">
        <strong>{item.product}</strong>
        <span>{item.brand} · {item.category}</span>
      </div>
      <div className="ml-sku-tooltip-total">
        <span>선택 지표 ({metric.label})</span>
        <strong>{fmt(item.metricValue)}</strong>
      </div>
      <div className="ml-sku-tooltip-divider" />
      <p className="ml-sku-tooltip-sub">SKU별 {metric.label} 상세</p>
      <ul className="ml-sku-tooltip-list">
        {item.skuBreakdown.map(sku => (
          <li key={sku.sku}>
            <div>
              <strong>{sku.name}</strong>
              <small>{sku.sku}</small>
            </div>
            <span>{fmt(sku.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function ProductAdView({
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
  const [selectedMetric, setSelectedMetric] = useState('adRevenue');
  const activeMetric = PRODUCT_METRICS.find(m => m.id === selectedMetric) || PRODUCT_METRICS[0];

  // 상품 단위 집계 + SKU별 선택 지표 분해 (TOP 20)
  const { topProducts, skuTableRows } = useMemo(() => {
    const productMap = new Map();
    for (const r of rows) {
      if (!productMap.has(r.product)) {
        productMap.set(r.product, {
          product: r.product,
          shortName: r.product.length > 13 ? `${r.product.slice(0, 13)}…` : r.product,
          brand: r.brand,
          category: r.category,
          spend: 0,
          impressions: 0,
          clicks: 0,
          conversions: 0,
          adRevenue: 0,
          prevAdRevenue: 0,
          prevSpend: 0,
          skus: r.skus || [{ sku: 'DEFAULT', name: r.product, share: 1 }],
        });
      }
      const acc = productMap.get(r.product);
      acc.spend += r.spend;
      acc.impressions += r.impressions;
      acc.clicks += r.clicks;
      acc.conversions += r.conversions;
      acc.adRevenue += r.adRevenue;
      acc.prevAdRevenue += r.prevAdRevenue || 0;
      acc.prevSpend += r.prevSpend || 0;
    }

    const enriched = [...productMap.values()].map(p => {
      const m = computeMetrics(p);
      const prevRoas = p.prevSpend ? (p.prevAdRevenue / p.prevSpend) * 100 : null;
      const metricValue = m[activeMetric.id] || 0;
      const skuBreakdown = p.skus.map((s, idx) => {
        const skuSpend = Math.round(p.spend * s.share);
        const skuRev = Math.round(p.adRevenue * s.share * (1 + (idx === 0 ? 0.03 : -0.02)));
        const skuImp = Math.round(p.impressions * s.share);
        const skuClk = Math.round(p.clicks * s.share);
        const skuConv = Math.round(p.conversions * s.share);
        const skuRoas = skuSpend ? (skuRev / skuSpend) * 100 : 0;
        const valMap = {
          adRevenue: skuRev,
          spend: skuSpend,
          roas: skuRoas,
          impressions: skuImp,
          clicks: skuClk,
        };
        return {
          ...s,
          spend: skuSpend,
          adRevenue: skuRev,
          impressions: skuImp,
          clicks: skuClk,
          conversions: skuConv,
          roas: skuRoas,
          ctr: skuImp ? skuClk / skuImp : null,
          cpc: skuClk ? skuSpend / skuClk : null,
          cvr: skuClk ? skuConv / skuClk : null,
          value: valMap[activeMetric.id],
        };
      });

      return {
        ...p,
        ...m,
        prevRoas,
        adRevenueDiff: hasCompare ? p.adRevenue - p.prevAdRevenue : null,
        roasPp: hasCompare && prevRoas != null && m.roas != null ? m.roas - prevRoas : null,
        metricValue,
        skuBreakdown,
      };
    });

    enriched.sort((a, b) => (b.metricValue || 0) - (a.metricValue || 0));
    const top20 = enriched.slice(0, 20);

    const flatSkuRows = enriched.flatMap(p =>
      p.skuBreakdown.map(sku => ({
        product: p.product,
        brand: p.brand,
        skuCode: sku.sku,
        skuName: sku.name,
        impressions: sku.impressions,
        clicks: sku.clicks,
        ctr: sku.ctr,
        cpc: sku.cpc,
        spend: sku.spend,
        conversions: sku.conversions,
        adRevenue: sku.adRevenue,
        cvr: sku.cvr,
        roas: sku.roas,
      }))
    );

    return { topProducts: top20, skuTableRows: flatSkuRows };
  }, [rows, activeMetric.id, hasCompare]);

  const aiSummaryText = useMemo(() => {
    const minSpend = 10000000;
    const eligible = topProducts.filter(p => p.spend >= minSpend);
    const expandCandidate = [...eligible].sort((a, b) => (b.roas || 0) - (a.roas || 0))[0];
    const reduceCandidate = [...eligible].sort((a, b) => (a.roas || 0) - (b.roas || 0))[0];

    if (!expandCandidate) {
      return '최소 집행 기준(광고비 1,000만원 이상)을 충족하는 식별 상품이 없습니다. 필터 범위를 넓혀 확인해 주세요.';
    }
    return `최소 집행 기준(광고비 1,000만원 이상) 충족 상품 중 확대 검토 1순위는 '${expandCandidate.product}'(광고매출 ${formatMoney(expandCandidate.adRevenue)}${hasCompare ? `, ${formatSignedMoney(expandCandidate.adRevenueDiff)}` : ''}, ROAS ${formatRoas(expandCandidate.roas, 1)}${hasCompare ? `, ${formatSignedPp(expandCandidate.roasPp)}` : ''})입니다. 반면 '${reduceCandidate?.product || '하위 상품'}'은 ROAS ${formatRoas(reduceCandidate?.roas, 1)}${hasCompare ? `(${formatSignedPp(reduceCandidate?.roasPp)})` : ''}로 효율 개선 전까지 입찰 단가 조정 및 예산 축소 검토를 권장합니다.`;
  }, [topProducts, hasCompare]);

  const handleExport = () => {
    downloadTableExcel({
      filename: 'maeil_product_sku_performance',
      title: '상품/SKU별 성과 테이블',
      periodLabel,
      compareLabel,
      filterSummary,
      headers: ['상품', 'SKU코드', 'SKU명', '노출', '클릭', 'CTR(%)', 'CPC(원)', '광고비(원)', '구매전환수', '광고매출(원)', 'CVR(%)', 'ROAS(%)'],
      rows: skuTableRows.map(r => [
        r.product,
        r.skuCode,
        r.skuName,
        r.impressions,
        r.clicks,
        r.ctr != null ? (r.ctr * 100).toFixed(2) : '—',
        r.cpc != null ? Math.round(r.cpc) : '—',
        r.spend,
        r.conversions,
        r.adRevenue,
        r.cvr != null ? (r.cvr * 100).toFixed(2) : '—',
        r.roas != null ? r.roas.toFixed(1) : '—',
      ]),
    });
    onNotify?.('상품/SKU별 성과 테이블을 엑셀(CSV)로 다운로드했습니다.');
  };

  return (
    <div className="ml-view">
      <KpiCompareCards total={total} hasCompare={hasCompare} compareShort={compareShort} />

      <section className="ml-panel">
        <div className="ml-panel-head">
          <div>
            <h2>상품 · SKU별 성과 (TOP {topProducts.length})</h2>
            <p>상품 막대에 마우스를 올리면 해당 상품의 SKU별 선택 지표 상세 값이 표시됩니다.</p>
          </div>
          <div className="ml-segment" role="tablist">
            {PRODUCT_METRICS.map(m => (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={selectedMetric === m.id}
                className={selectedMetric === m.id ? 'active' : ''}
                onClick={() => setSelectedMetric(m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="ml-chart-wrap" style={{ height: 350 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={topProducts} margin={{ top: 12, right: 16, left: 10, bottom: 72 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e9eef6" vertical={false} />
              <XAxis
                dataKey="shortName"
                interval={0}
                angle={-32}
                textAnchor="end"
                height={74}
                tick={{ fill: '#475569', fontSize: 11 }}
                axisLine={{ stroke: '#e2e8f0' }}
                tickLine={false}
              />
              <YAxis
                tickFormatter={v => (activeMetric.type === 'roas' ? `${Math.round(v)}%` : formatCompactAxis(v, activeMetric.type === 'money'))}
                tick={{ fill: '#64748b', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                width={64}
              />
              <Tooltip content={<SkuDetailTooltip metric={activeMetric} />} cursor={{ fill: '#eaf2fb80' }} />
              <Bar dataKey="metricValue" radius={[5, 5, 0, 0]} maxBarSize={32}>
                {topProducts.map((entry, idx) => (
                  <Cell key={entry.product} fill={idx < 3 ? '#004EA2' : idx < 8 ? '#1B6CC8' : '#7BA8DB'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="ml-chart-foot">
          <span><i className="ml-dot primary" /> TOP 3 주력 상품 · <i className="ml-dot teal" /> 마우스 호버 시 SKU별 상세 수치 확인</span>
          <span>최소 집행 기준 충족 상품 기준 확대·축소 검토</span>
        </div>
      </section>

      <AiInsightCard
        title="AI 성과 분석 (주력 상품 확대·축소 검토)"
        summaryText={aiSummaryText}
        onAskAi={() => onAskAi('이번 기간 광고매출이 가장 크게 늘어난 브랜드와 감소한 브랜드는?')}
      />

      <section className="ml-panel">
        <div className="ml-panel-head">
          <div>
            <h2>상품별 성과 테이블 (SKU 상세)</h2>
            <p>식별 가능한 상품 및 하위 SKU별 광고 성과 지표</p>
          </div>
          <div className="ml-panel-actions">
            <span className="ml-pill">총 {skuTableRows.length}개 SKU</span>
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
                <th>상품</th>
                <th>SKU</th>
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
              {skuTableRows.map((r, i) => (
                <tr key={`${r.skuCode}-${i}`}>
                  <td className="ml-text-left ml-product-col" title={r.product}>
                    <strong>{r.product}</strong>
                  </td>
                  <td className="ml-text-left">
                    <div className="ml-sku-cell">
                      <span>{r.skuName}</span>
                      <small>{r.skuCode}</small>
                    </div>
                  </td>
                  <td>{formatNumber(r.impressions)}</td>
                  <td>{formatNumber(r.clicks)}</td>
                  <td>{formatPercent(r.ctr, 2)}</td>
                  <td>{formatMoney(r.cpc)}</td>
                  <td>{formatMoney(r.spend)}</td>
                  <td className="ml-accent-cell">{formatNumber(r.conversions)}</td>
                  <td><strong>{formatMoney(r.adRevenue)}</strong></td>
                  <td>{formatPercent(r.cvr, 2)}</td>
                  <td className="ml-accent-cell"><strong>{formatRoas(r.roas, 1)}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="ml-table-foot">
          <span>상위 SKU 합계: {formatMoneyCompact(skuTableRows.reduce((s, x) => s + x.adRevenue, 0))}</span>
          <span>광고 상품 식별 완료 건 기준</span>
        </div>
      </section>
    </div>
  );
}
