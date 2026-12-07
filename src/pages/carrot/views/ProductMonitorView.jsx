import { useMemo } from 'react';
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
import ComparisonTable from '../components/ComparisonTable';
import AiInsightCard from '../components/AiInsightCard';
import { ProductBadge } from '../components/BrandCiVisual';
import { CHART_PALETTE } from '../data/constants';
import { groupByDimension } from '../utils/aggregation';
import {
  formatCompactAxis,
  formatMoney,
  formatMoneyCompact,
  formatNumber,
  formatPercent,
  formatRoas,
  formatSignedPercent,
} from '../utils/format';

export default function ProductMonitorView({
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
  const productGroups = useMemo(
    () => groupByDimension(rows, 'productGroup', hasCompare, 'adRevenue').items,
    [rows, hasCompare]
  );

  const chartData = useMemo(
    () =>
      productGroups.map(p => ({
        name: p.label,
        계약매출: Math.round(p.current.adRevenue / 10000),
        ROAS: Number((p.current.roas || 0).toFixed(1)),
      })),
    [productGroups]
  );

  const aiInsight = useMemo(() => {
    const topRev = productGroups[0];
    const bestCvr = [...productGroups].sort((a, b) => (b.current.cvr || 0) - (a.current.cvr || 0))[0];
    return {
      evidence: [
        topRev
          ? `[핵심 볼륨] ${topRev.label}: 계약매출 ${formatMoneyCompact(topRev.current.adRevenue)} (비중 ${topRev.revenueShare.toFixed(1)}%), 가입 ${formatNumber(topRev.current.conversions)}건, ROAS ${formatRoas(topRev.current.roas, 1)}`
          : '상품군 데이터가 없습니다.',
        bestCvr
          ? `[최고 전환율] ${bestCvr.label}: 산출→가입 CVR ${formatPercent(bestCvr.current.cvr, 2)}, 가입 CPA ${formatMoney(bestCvr.current.cpa)}`
          : '',
      ].filter(Boolean),
      operations: [
        '퍼마일자동차보험은 브랜드검색·파워링크·META 릴스 풀퍼널 운영으로 전체 계약매출의 과반을 안정적으로 견인 중',
        '캐롯 해외여행보험은 출국 직전 모바일 간편 가입 수요 증가로 최상위 전환율과 최저 CPA 달성',
      ],
      checks: [
        '시그니처 여성건강보험 3.0의 TM 상담 연계 전환 비중과 모바일 웹 직접 가입 전환율 균형 점검',
        '캐롯 펫보험의 슬개골 보장 소구 소재를 유튜브 숏츠·네이버GFA로 확장 테스트 권장',
      ],
    };
  }, [productGroups]);

  return (
    <div className="cr-view">
      <KpiCompareCards total={total} hasCompare={hasCompare} compareShort={compareShort} />

      <div className="cr-grid-2">
        <section className="cr-panel">
          <div className="cr-panel-head">
            <div>
              <h2>상품군별 계약매출 규모</h2>
              <p>보험 상품군별 당기 초회 계약매출 비교 (단위: 만원)</p>
            </div>
          </div>
          <div className="cr-chart-wrap" style={{ height: 270 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 16, left: 6, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e9eef6" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#475569', fontSize: 11 }} axisLine={{ stroke: '#e2e8f0' }} tickLine={false} />
                <YAxis tickFormatter={v => formatCompactAxis(v * 10000, true)} tick={{ fill: '#64748b', fontSize: 11.5 }} axisLine={false} tickLine={false} width={54} />
                <Tooltip formatter={v => `${Number(v).toLocaleString('ko-KR')}만원`} contentStyle={{ borderRadius: 10, border: '1px solid #e2e8f0', fontSize: 12 }} />
                <Bar dataKey="계약매출" radius={[5, 5, 0, 0]} maxBarSize={36}>
                  {chartData.map((entry, idx) => (
                    <Cell key={entry.name} fill={CHART_PALETTE[idx % CHART_PALETTE.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="cr-panel">
          <div className="cr-panel-head">
            <div>
              <h2>상품군별 핵심 효율 요약</h2>
              <p>상품별 매출 비중, 산출→가입 CVR, 가입 CPA 및 ROAS</p>
            </div>
          </div>
          <div className="cr-table-scroll">
            <table className="cr-table cr-compact-table">
              <thead>
                <tr>
                  <th className="cr-text-left">상품군</th>
                  <th>매출비중</th>
                  <th>가입전환</th>
                  <th>CVR</th>
                  <th>CPA</th>
                  <th>ROAS</th>
                </tr>
              </thead>
              <tbody>
                {productGroups.map(p => (
                  <tr key={p.label}>
                    <td className="cr-text-left"><ProductBadge productGroup={p.label} /></td>
                    <td>{p.revenueShare.toFixed(1)}%</td>
                    <td>
                      <strong>{formatNumber(p.current.conversions)}건</strong>
                      {hasCompare && p.diff?.conversionsRate != null && (
                        <small className={`cr-inline-delta ${p.diff.conversionsRate >= 0 ? 'pos' : 'neg'}`}>
                          {formatSignedPercent(p.diff.conversionsRate, 1)}
                        </small>
                      )}
                    </td>
                    <td>{formatPercent(p.current.cvr, 1)}</td>
                    <td>{formatMoney(p.current.cpa)}</td>
                    <td className="cr-accent-cell"><strong>{formatRoas(p.current.roas, 0)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <AiInsightCard
        title="AI 상품 포트폴리오 성과 분석"
        evidence={aiInsight.evidence}
        operations={aiInsight.operations}
        checks={aiInsight.checks}
        onAskAi={() => onAskAi('퍼마일자동차보험의 매체별 CPA·ROAS 효율을 비교해줘')}
      />

      <ComparisonTable
        title="세부 플랜별 기간 비교"
        rows={rows}
        defaultDimension="productLine"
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
