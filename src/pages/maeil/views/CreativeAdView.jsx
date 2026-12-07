import { useMemo, useState } from 'react';
import KpiCompareCards from '../components/KpiCompareCards';
import CreativeCard from '../components/CreativeCard';
import BrandCiVisual from '../components/BrandCiVisual';
import MediaLogo from '../components/MediaLogo';
import { SingleSelect } from '../components/MultiSelectFilter';
import { CREATIVE_ITEMS } from '../data/mockData';
import { PERIOD_PRESETS, COMPARE_PRESETS } from '../data/constants';
import { downloadTableExcel } from '../utils/exportExcel';
import {
  calcGrowthRate,
  formatMoney,
  formatNumber,
  formatPercent,
  formatRoas,
  safeDiv,
} from '../utils/format';

const SORT_OPTIONS = [
  { id: 'spend', label: '광고비 높은 순 (기본)' },
  { id: 'adRevenue', label: '광고매출 높은 순' },
  { id: 'roas', label: 'ROAS 높은 순' },
  { id: 'ctr', label: 'CTR 높은 순' },
  { id: 'conversions', label: '구매전환수 많은 순' },
  { id: 'cpa', label: 'CPA 낮은 순' },
];

export default function CreativeAdView({
  filters,
  total,
  hasCompare,
  periodLabel,
  compareLabel,
  compareShort,
  filterSummary,
  onNotify,
}) {
  const [sortBy, setSortBy] = useState('spend');
  const [showAll, setShowAll] = useState(false);

  const enrichedCreatives = useMemo(() => {
    const periodPreset = PERIOD_PRESETS.find(p => p.id === filters.periodPreset) || PERIOD_PRESETS[0];
    const comparePreset = COMPARE_PRESETS.find(c => c.id === filters.comparePreset) || COMPARE_PRESETS[0];
    const scale = periodPreset.scale;
    const cmpFactor = comparePreset.factor;

    const filtered = CREATIVE_ITEMS.filter(item => {
      if (filters.business.length && !filters.business.includes(item.business)) return false;
      if (filters.channel.length && !filters.channel.includes(item.channel)) return false;
      if (filters.brand.length && !filters.brand.includes(item.brand)) return false;
      if (filters.brandLine.length && !filters.brandLine.includes(item.brandLine)) return false;
      if (filters.category.length && !filters.category.includes(item.category)) return false;
      if (filters.media.length && !filters.media.includes(item.media)) return false;
      return true;
    }).map(item => {
      const spend = Math.round(item.spend * scale);
      const impressions = Math.round(item.impressions * scale);
      const clicks = Math.round(item.clicks * scale);
      const conversions = Math.round(item.conversions * scale);
      const adRevenue = Math.round(item.adRevenue * scale);
      const ctr = safeDiv(clicks, impressions);
      const cpc = safeDiv(spend, clicks);
      const cvr = safeDiv(conversions, clicks);
      const cpa = safeDiv(spend, conversions);
      const roas = spend ? (adRevenue / spend) * 100 : null;

      const prevSpend = hasCompare ? Math.round(item.prevSpend * scale * cmpFactor) : null;
      const prevImpressions = hasCompare ? Math.round(item.prevImpressions * scale * cmpFactor) : null;
      const prevClicks = hasCompare ? Math.round(item.prevClicks * scale * cmpFactor) : null;
      const prevConversions = hasCompare ? Math.round(item.prevConversions * scale * cmpFactor) : null;
      const prevAdRevenue = hasCompare ? Math.round(item.prevAdRevenue * scale * cmpFactor) : null;
      const prevCtr = hasCompare ? safeDiv(prevClicks, prevImpressions) : null;
      const prevCpc = hasCompare ? safeDiv(prevSpend, prevClicks) : null;
      const prevCvr = hasCompare ? safeDiv(prevConversions, prevClicks) : null;
      const prevCpa = hasCompare ? safeDiv(prevSpend, prevConversions) : null;
      const prevRoas = hasCompare && prevSpend ? (prevAdRevenue / prevSpend) * 100 : null;

      return {
        ...item,
        spend,
        impressions,
        clicks,
        conversions,
        adRevenue,
        ctr,
        cpc,
        cvr,
        cpa,
        roas,
        prevSpend,
        prevImpressions,
        prevClicks,
        prevConversions,
        prevAdRevenue,
        prevCtr,
        prevCpc,
        prevCvr,
        prevCpa,
        prevRoas,
        spendRate: calcGrowthRate(spend, prevSpend),
        impressionsRate: calcGrowthRate(impressions, prevImpressions),
        clicksRate: calcGrowthRate(clicks, prevClicks),
        ctrPp: ctr != null && prevCtr != null ? (ctr - prevCtr) * 100 : null,
        cpcRate: calcGrowthRate(cpc, prevCpc),
        conversionsRate: calcGrowthRate(conversions, prevConversions),
        cvrPp: cvr != null && prevCvr != null ? (cvr - prevCvr) * 100 : null,
        cpaRate: calcGrowthRate(cpa, prevCpa),
        adRevenueRate: calcGrowthRate(adRevenue, prevAdRevenue),
        roasPp: roas != null && prevRoas != null ? roas - prevRoas : null,
      };
    });

    filtered.sort((a, b) => {
      if (sortBy === 'cpa') return (a.cpa || Infinity) - (b.cpa || Infinity);
      return (b[sortBy] || 0) - (a[sortBy] || 0);
    });

    return filtered;
  }, [filters, hasCompare, sortBy]);

  const visibleCards = showAll ? enrichedCreatives : enrichedCreatives.slice(0, 10);

  // AI 소재 분석: 목표 충족 소재 그룹 요약 (소재 이미지 + 텍스트)
  const aiCreativeClusters = useMemo(() => {
    const winners = enrichedCreatives.filter(c => c.goalMet);
    const byTagGroup = [
      {
        id: 'cluster-benefit',
        label: '기능·성분 수치 강조형',
        sample: winners.find(w => w.brand === '셀렉스') || winners[0],
        tags: ['#성분강조', '#WPI20g', '#혈당케어'],
        items: winners.filter(w => w.business === '셀렉스'),
        nextTest: '첫 프레임 3초 내 핵심 성분 함량(20g·100% 구아검) 숫자와 실제 섭취 장면을 결합한 숏폼 변형 테스트 권장',
      },
      {
        id: 'cluster-bundle',
        label: '멀티팩·특가 혜택 소구형',
        sample: winners.find(w => w.brand === '상하' || w.brand === '매일') || winners[1] || winners[0],
        tags: ['#대용량특가', '#유기농인증', '#무료배송'],
        items: winners.filter(w => w.business === '매일유업'),
        nextTest: '24입·48입 개당 환산 단가 비교 배지와 정기배송 추가 할인 문구를 CTA 상단에 배치하는 A/B 테스트 권장',
      },
    ].filter(g => g.items.length > 0 && g.sample);

    return byTagGroup.map(g => {
      const spend = g.items.reduce((s, x) => s + x.spend, 0);
      const imp = g.items.reduce((s, x) => s + x.impressions, 0);
      const clk = g.items.reduce((s, x) => s + x.clicks, 0);
      const conv = g.items.reduce((s, x) => s + x.conversions, 0);
      const rev = g.items.reduce((s, x) => s + x.adRevenue, 0);
      return {
        ...g,
        count: g.items.length,
        ctr: safeDiv(clk, imp),
        cpa: safeDiv(spend, conv),
        roas: spend ? (rev / spend) * 100 : null,
      };
    });
  }, [enrichedCreatives]);

  const handleExport = () => {
    downloadTableExcel({
      filename: 'maeil_creative_performance',
      title: '소재별 성과 테이블',
      periodLabel,
      compareLabel,
      filterSummary,
      headers: ['매체', '소재형태', '소재명', '노출', '클릭', 'CTR(%)', 'CPC(원)', '광고비(원)', '구매전환수', '광고매출(원)', 'CVR(%)', 'ROAS(%)'],
      rows: enrichedCreatives.map(r => [
        r.media,
        r.format,
        r.title,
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
    onNotify?.('소재별 성과 테이블을 엑셀(CSV)로 다운로드했습니다.');
  };

  return (
    <div className="ml-view">
      <KpiCompareCards total={total} hasCompare={hasCompare} compareShort={compareShort} />

      {/* 소재별 성과 (사람인 소재리포트 UI 활용) */}
      <section className="ml-panel">
        <div className="ml-panel-head">
          <div>
            <h2>소재별 성과 (소재 리포트)</h2>
            <p>카드를 클릭하면 뒷면에서 당기·비교기·증감 상세 지표를 확인할 수 있습니다.</p>
          </div>
          <div className="ml-panel-actions">
            <SingleSelect
              compact
              label="정렬 기준"
              value={sortBy}
              onChange={setSortBy}
              options={SORT_OPTIONS}
            />
            {enrichedCreatives.length > 10 && (
              <button
                type="button"
                className="ml-btn-ghost"
                onClick={() => setShowAll(v => !v)}
              >
                {showAll ? '상위 10개만 보기' : `전체 보기 (${enrichedCreatives.length}개)`}
              </button>
            )}
            <span className="ml-pill">표시 {visibleCards.length} / {enrichedCreatives.length}개</span>
          </div>
        </div>

        <div className="ml-creative-grid">
          {visibleCards.map(item => (
            <CreativeCard
              key={item.id}
              item={item}
              hasCompare={hasCompare}
              compareShort={compareShort}
            />
          ))}
        </div>
      </section>

      {/* AI 소재 분석 (소재 이미지 + 텍스트) */}
      <section className="ml-panel ml-ai-panel">
        <div className="ml-panel-head">
          <div className="ml-ai-head-title">
            <span className="ml-ai-badge">
              <span className="material-symbols-outlined" aria-hidden="true">auto_awesome</span>
              AI CREATIVE INSIGHT
            </span>
            <h2>AI 소재 분석 (목표 충족 소재 패턴 및 후속 테스트)</h2>
          </div>
        </div>

        <div className="ml-ai-creative-grid">
          {aiCreativeClusters.map(cluster => (
            <article key={cluster.id} className="ml-ai-creative-card">
              <div className="ml-ai-creative-thumb">
                <BrandCiVisual
                  brand={cluster.sample.brand}
                  brandLine={cluster.sample.brandLine}
                  format={cluster.sample.format}
                  tags={cluster.tags}
                  image={cluster.sample.image}
                  alt={cluster.sample.title}
                  compact
                />
              </div>
              <div className="ml-ai-creative-info">
                <div className="ml-ai-creative-head">
                  <h3>{cluster.label}</h3>
                  <span className="ml-pill">목표 충족 {cluster.count}개 소재</span>
                </div>
                <div className="ml-ai-creative-tags">
                  {cluster.tags.map(t => (
                    <span key={t}>{t}</span>
                  ))}
                </div>
                <div className="ml-ai-creative-kpis">
                  <div>
                    <small>평균 CTR</small>
                    <strong>{formatPercent(cluster.ctr, 2)}</strong>
                  </div>
                  <div>
                    <small>평균 CPA</small>
                    <strong>{formatMoney(cluster.cpa)}</strong>
                  </div>
                  <div>
                    <small>평균 ROAS</small>
                    <strong className="ml-accent-text">{formatRoas(cluster.roas, 1)}</strong>
                  </div>
                </div>
                <div className="ml-ai-creative-next">
                  <strong>후속 테스트 제안</strong>
                  <p>{cluster.nextTest}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 소재별 성과 테이블 */}
      <section className="ml-panel">
        <div className="ml-panel-head">
          <div>
            <h2>소재별 성과 테이블</h2>
            <p>매체 · 소재형태 · 소재명 단위 전체 성과 지표</p>
          </div>
          <div className="ml-panel-actions">
            <span className="ml-pill">총 {enrichedCreatives.length}개 소재</span>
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
                <th>매체</th>
                <th>소재형태</th>
                <th>소재명</th>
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
              {enrichedCreatives.map(r => (
                <tr key={r.id}>
                  <td>
                    <div className="ml-cell-flex">
                      <MediaLogo media={r.media} size={18} />
                      <span>{r.media}</span>
                    </div>
                  </td>
                  <td><span className="ml-tag-pill">{r.format}</span></td>
                  <td className="ml-text-left ml-product-col" title={r.title}><strong>{r.title}</strong></td>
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
      </section>
    </div>
  );
}
