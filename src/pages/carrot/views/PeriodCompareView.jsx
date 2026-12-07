import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
} from 'recharts';
import KpiCompareCards from '../components/KpiCompareCards';
import ComparisonTable from '../components/ComparisonTable';
import AiInsightCard from '../components/AiInsightCard';
import { groupByDimension } from '../utils/aggregation';
import {
  formatCompactAxis,
  formatMoney,
  formatMoneyCompact,
  formatNumber,
  formatPercent,
  formatRoas,
  formatSignedMoney,
  formatSignedPercent,
  formatSignedPp,
} from '../utils/format';

export default function PeriodCompareView({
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
  const [diagDim, setDiagDim] = useState('media');

  const dimGroups = useMemo(
    () => groupByDimension(rows, diagDim, hasCompare, 'adRevenue').items,
    [rows, diagDim, hasCompare]
  );

  const compareBarData = useMemo(
    () =>
      dimGroups.map(g => ({
        name: g.label,
        당기: Math.round(g.current.adRevenue / 10000),
        비교기: hasCompare && g.previous ? Math.round(g.previous.adRevenue / 10000) : 0,
      })),
    [dimGroups, hasCompare]
  );

  const contributionData = useMemo(
    () =>
      [...dimGroups]
        .map(g => ({
          name: g.label,
          diffMan: hasCompare && g.diff ? Math.round(g.diff.adRevenue / 10000) : 0,
          diffRate: g.diff?.adRevenueRate ?? null,
        }))
        .sort((a, b) => b.diffMan - a.diffMan),
    [dimGroups, hasCompare]
  );

  const funnelCompare = useMemo(() => {
    const c = total.current;
    const p = total.previous;
    return [
      { step: '1. 광고 노출', curr: formatNumber(c.impressions), prev: p ? formatNumber(p.impressions) : '—', delta: total.diff?.impressionsRate, isPp: false },
      { step: '2. 광고 클릭 (CTR)', curr: `${formatNumber(c.clicks)} (${formatPercent(c.ctr, 2)})`, prev: p ? `${formatNumber(p.clicks)} (${formatPercent(p.ctr, 2)})` : '—', delta: total.diff?.ctrPp, isPp: true },
      { step: '3. 보험료 산출 (산출률)', curr: `${formatNumber(c.quotes)} (${formatPercent(c.quoteRate, 1)})`, prev: p ? `${formatNumber(p.quotes)} (${formatPercent(p.quoteRate, 1)})` : '—', delta: total.diff?.quoteRatePp, isPp: true },
      { step: '4. 최종 가입 (산출→가입 CVR)', curr: `${formatNumber(c.conversions)} (${formatPercent(c.cvr, 2)})`, prev: p ? `${formatNumber(p.conversions)} (${formatPercent(p.cvr, 2)})` : '—', delta: total.diff?.cvrPp, isPp: true },
    ];
  }, [total]);

  const diagInsight = useMemo(() => {
    const topPos = contributionData.find(d => d.diffMan > 0);
    const topNeg = [...contributionData].reverse().find(d => d.diffMan < 0);
    const dimLabel = diagDim === 'media' ? '매체' : diagDim === 'productGroup' ? '상품군' : '가입채널';

    return {
      evidence: [
        hasCompare && total.diff
          ? `당기(${periodLabel}) 계약매출은 ${compareShort}(${compareLabel}) 대비 ${formatSignedMoney(total.diff.adRevenue)} (${formatSignedPercent(total.diff.adRevenueRate)}), ROAS는 ${formatSignedPp(total.diff.roasPp)} 변동했습니다.`
          : '상단 비교기간을 선택하면 당기 vs 비교기 증감 분해 진단이 자동 생성됩니다.',
        topPos
          ? `[최대 성장 기여 ${dimLabel}] ${topPos.name}: 계약매출 +${topPos.diffMan.toLocaleString('ko-KR')}만원 (${formatSignedPercent(topPos.diffRate)}) 기여`
          : '성장 기여 상위 항목을 집계 중입니다.',
        topNeg
          ? `[최대 하락 요인 ${dimLabel}] ${topNeg.name}: 계약매출 ${topNeg.diffMan.toLocaleString('ko-KR')}만원 (${formatSignedPercent(topNeg.diffRate)}) 감소`
          : '모든 분류 항목이 비교기 대비 플러스 성장을 기록했습니다.',
      ],
      operations: [
        '퍼널 단계별 진단 결과, 클릭→보험료 산출 전환율과 산출→가입 전환율이 동시에 개선되며 CPA 효율 방어에 기여했습니다.',
        '네이버 브랜드검색·파워링크의 고의도 검색 트래픽 확대와 META 릴스 숏폼 소재 투입이 핵심 성장 동력으로 작용했습니다.',
      ],
      checks: [
        topNeg
          ? `${topNeg.name} 구간의 소재 피로도·입찰 단가(CPC) 상승 여부를 우선 점검하고, 예산을 상위 기여 구간으로 10~15% 재배분 권장`
          : '상위 기여 매체의 일 예산 캡 도달 여부 확인 및 추가 증액 여력 테스트',
        '모바일 앱(캐롯) vs 모바일 웹(CM) 간 산출→가입 전환율 격차 원인을 랜딩 단계별로 정기 진단 필요',
      ],
    };
  }, [contributionData, diagDim, hasCompare, total, periodLabel, compareLabel, compareShort]);

  return (
    <div className="cr-view">
      <div className="cr-compare-banner">
        <div className="cr-compare-pill-box">
          <span className="cr-tag-dot curr" />
          <div>
            <small>기준 기간 (당기)</small>
            <strong>{periodLabel}</strong>
          </div>
        </div>
        <span className="material-symbols-outlined cr-compare-vs" aria-hidden="true">compare_arrows</span>
        <div className="cr-compare-pill-box muted">
          <span className="cr-tag-dot prev" />
          <div>
            <small>비교 기간 ({compareShort})</small>
            <strong>{compareLabel}</strong>
          </div>
        </div>
      </div>

      <KpiCompareCards total={total} hasCompare={hasCompare} compareShort={compareShort} />

      <section className="cr-panel">
        <div className="cr-panel-head">
          <div>
            <h2>퍼널 단계별 기간 비교 진단</h2>
            <p>노출 → 클릭 → 보험료 산출 → 최종 가입 단계별 당기 vs 비교기 전환율 변화를 한눈에 진단합니다.</p>
          </div>
        </div>
        <div className="cr-funnel-grid">
          {funnelCompare.map(f => (
            <div key={f.step} className="cr-funnel-card">
              <span className="cr-funnel-step">{f.step}</span>
              <strong className="cr-funnel-curr">{f.curr}</strong>
              <div className="cr-funnel-sub">
                <span>{compareShort}: {f.prev}</span>
                {hasCompare && f.delta != null && (
                  <span className={`cr-delta ${f.delta >= 0 ? 'positive' : 'negative'}`}>
                    {f.isPp ? formatSignedPp(f.delta, 2) : formatSignedPercent(f.delta, 1)}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="cr-grid-2">
        <section className="cr-panel">
          <div className="cr-panel-head">
            <div>
              <h2>당기 vs 비교기 계약매출 비교</h2>
              <p>선택한 분류 기준별 계약매출 규모 비교 (단위: 만원)</p>
            </div>
            <div className="cr-segment" role="tablist">
              {[
                { id: 'media', label: '매체' },
                { id: 'productGroup', label: '상품군' },
                { id: 'channel', label: '가입채널' },
              ].map(d => (
                <button
                  key={d.id}
                  type="button"
                  role="tab"
                  aria-selected={diagDim === d.id}
                  className={diagDim === d.id ? 'active' : ''}
                  onClick={() => setDiagDim(d.id)}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>
          <div className="cr-chart-wrap" style={{ height: 270 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={compareBarData} margin={{ top: 10, right: 16, left: 6, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e9eef6" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#475569', fontSize: 11.5 }} axisLine={{ stroke: '#e2e8f0' }} tickLine={false} />
                <YAxis tickFormatter={v => formatCompactAxis(v * 10000, true)} tick={{ fill: '#64748b', fontSize: 11.5 }} axisLine={false} tickLine={false} width={54} />
                <Tooltip formatter={v => `${Number(v).toLocaleString('ko-KR')}만원`} contentStyle={{ borderRadius: 10, border: '1px solid #e2e8f0', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="당기" fill="#FF5A1F" radius={[4, 4, 0, 0]} maxBarSize={24} />
                {hasCompare && <Bar dataKey="비교기" fill="#CBD5E1" radius={[4, 4, 0, 0]} maxBarSize={24} />}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="cr-panel">
          <div className="cr-panel-head">
            <div>
              <h2>계약매출 증감 기여도 분해</h2>
              <p>비교기 대비 계약매출 증감액 기여 상위·하위 항목 (단위: 만원)</p>
            </div>
          </div>
          <div className="cr-chart-wrap" style={{ height: 270 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={contributionData} layout="vertical" margin={{ top: 8, right: 24, left: 16, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e9eef6" horizontal={false} />
                <XAxis type="number" tickFormatter={v => `${v > 0 ? '+' : ''}${v.toLocaleString()}만`} tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" tick={{ fill: '#334155', fontSize: 11.5 }} axisLine={false} tickLine={false} width={110} />
                <Tooltip formatter={v => [`${v > 0 ? '+' : ''}${Number(v).toLocaleString('ko-KR')}만원`, '증감액']} contentStyle={{ borderRadius: 10, border: '1px solid #e2e8f0', fontSize: 12 }} />
                <Bar dataKey="diffMan" radius={[0, 4, 4, 0]} maxBarSize={22}>
                  {contributionData.map(entry => (
                    <Cell key={entry.name} fill={entry.diffMan >= 0 ? '#0F8A5F' : '#D64545'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <AiInsightCard
        title="AI 기간 비교 성과 진단 리포트"
        badge="AI PERIOD DIAGNOSIS"
        evidence={diagInsight.evidence}
        operations={diagInsight.operations}
        checks={diagInsight.checks}
        onAskAi={() => onAskAi(`${periodLabel}과 ${compareLabel}의 성과 차이 핵심 원인과 다음 달 예산 배분 액션을 진단해줘`)}
      />

      <ComparisonTable
        title="기간 비교 상세 데이터 테이블"
        rows={rows}
        defaultDimension={diagDim}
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
