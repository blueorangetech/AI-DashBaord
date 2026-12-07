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
  formatMoneyCompact,
  formatNumber,
  formatPercent,
  formatRoas,
  safeDiv,
} from '../utils/format';

const SORT_OPTIONS = [
  { id: 'spend', label: '광고비 높은 순 (기본)' },
  { id: 'adRevenue', label: '계약매출 높은 순' },
  { id: 'roas', label: 'ROAS 높은 순' },
  { id: 'ctr', label: 'CTR 높은 순' },
  { id: 'conversions', label: '가입전환수 많은 순' },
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
  onSendToAb,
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
      if (filters.productGroup.length && !filters.productGroup.includes(item.productGroup)) return false;
      if (filters.productLine.length && !filters.productLine.includes(item.productLine)) return false;
      if (filters.media.length && !filters.media.includes(item.media)) return false;
      return true;
    }).map(item => {
      const spend = Math.round(item.spend * scale);
      const impressions = Math.round(item.impressions * scale);
      const clicks = Math.round(item.clicks * scale);
      const quotes = Math.round(item.quotes * scale);
      const conversions = Math.round(item.conversions * scale);
      const adRevenue = Math.round(item.adRevenue * scale);
      const ctr = safeDiv(clicks, impressions);
      const cpc = safeDiv(spend, clicks);
      const cvr = safeDiv(conversions, quotes);
      const cpa = safeDiv(spend, conversions);
      const roas = spend ? (adRevenue / spend) * 100 : null;

      const prevSpend = hasCompare ? Math.round(item.prevSpend * scale * cmpFactor) : null;
      const prevImpressions = hasCompare ? Math.round(item.prevImpressions * scale * cmpFactor) : null;
      const prevClicks = hasCompare ? Math.round(item.prevClicks * scale * cmpFactor) : null;
      const prevQuotes = hasCompare ? Math.round(item.prevQuotes * scale * cmpFactor) : null;
      const prevConversions = hasCompare ? Math.round(item.prevConversions * scale * cmpFactor) : null;
      const prevAdRevenue = hasCompare ? Math.round(item.prevAdRevenue * scale * cmpFactor) : null;
      const prevCtr = hasCompare ? safeDiv(prevClicks, prevImpressions) : null;
      const prevCvr = hasCompare ? safeDiv(prevConversions, prevQuotes) : null;
      const prevCpa = hasCompare ? safeDiv(prevSpend, prevConversions) : null;
      const prevRoas = hasCompare && prevSpend ? (prevAdRevenue / prevSpend) * 100 : null;

      return {
        ...item,
        spend,
        impressions,
        clicks,
        quotes,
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
        prevQuotes,
        prevConversions,
        prevAdRevenue,
        prevCtr,
        prevCvr,
        prevCpa,
        prevRoas,
        spendRate: calcGrowthRate(spend, prevSpend),
        impressionsRate: calcGrowthRate(impressions, prevImpressions),
        clicksRate: calcGrowthRate(clicks, prevClicks),
        quotesRate: calcGrowthRate(quotes, prevQuotes),
        ctrPp: ctr != null && prevCtr != null ? (ctr - prevCtr) * 100 : null,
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

  const visibleCards = showAll ? enrichedCreatives : enrichedCreatives.slice(0, 8);

  const aiCreativeClusters = useMemo(() => {
    const winners = enrichedCreatives.filter(c => c.goalMet);
    const groups = [
      {
        id: 'cluster-mileage',
        label: '주행거리·환급 수치 직관형',
        sample: winners.find(w => w.productGroup === '퍼마일자동차보험') || winners[0],
        tags: ['#탄만큼만', '#연1만km이하', '#안전귀국10%환급'],
        items: winners.filter(w => w.business === '캐롯 다이렉트'),
        nextTest: '첫 2초 내 절감 금액("연 최대 32만원")과 1분 보험료 산출 CTA를 결합한 숏폼 A/B 테스트 권장',
      },
      {
        id: 'cluster-trust',
        label: '보장 점검·신뢰 소구형',
        sample: winners.find(w => w.business === '한화손보 다이렉트') || winners[1] || winners[0],
        tags: ['#시그니처여성3.0', '#3040진단비점검', '#공식다이렉트'],
        items: winners.filter(w => w.business === '한화손보 다이렉트'),
        nextTest: '연령대별(30대/40대) 맞춤 보장 체크리스트 배지를 상단에 배치한 배너 변형 테스트 권장',
      },
    ].filter(g => g.items.length > 0 && g.sample);

    return groups.map(g => {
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
      filename: 'carrot_creative_performance',
      title: '소재별 성과 테이블',
      periodLabel,
      compareLabel,
      filterSummary,
      headers: ['매체', '디바이스', '소재형태', '소재명', '노출', '클릭', 'CTR(%)', '광고비(원)', '보험료산출', '가입전환', 'CPA(원)', '계약매출(원)', 'ROAS(%)'],
      rows: enrichedCreatives.map(r => [
        r.media,
        r.device,
        r.format,
        r.title,
        r.impressions,
        r.clicks,
        r.ctr != null ? (r.ctr * 100).toFixed(2) : '—',
        r.spend,
        r.quotes,
        r.conversions,
        r.cpa != null ? Math.round(r.cpa) : '—',
        r.adRevenue,
        r.roas != null ? r.roas.toFixed(1) : '—',
      ]),
    });
    onNotify?.('소재별 성과 테이블을 엑셀(CSV)로 다운로드했습니다.');
  };

  return (
    <div className="cr-view">
      <KpiCompareCards total={total} hasCompare={hasCompare} compareShort={compareShort} />

      <section className="cr-panel">
        <div className="cr-panel-head">
          <div>
            <h2>소재별 성과 카드 (소재 리포트)</h2>
            <p>카드를 클릭하면 뒷면에서 10개 지표의 당기·비교기 증감을 확인할 수 있으며, 바로 A/B 테스트 비교로 보낼 수 있습니다.</p>
          </div>
          <div className="cr-panel-actions">
            <SingleSelect
              compact
              label="정렬 기준"
              value={sortBy}
              onChange={setSortBy}
              options={SORT_OPTIONS}
            />
            {enrichedCreatives.length > 8 && (
              <button type="button" className="cr-btn-ghost" onClick={() => setShowAll(v => !v)}>
                {showAll ? '상위 8개만 보기' : `전체 보기 (${enrichedCreatives.length}개)`}
              </button>
            )}
            <span className="cr-pill">표시 {visibleCards.length} / {enrichedCreatives.length}개</span>
          </div>
        </div>

        <div className="cr-creative-grid">
          {visibleCards.map(item => (
            <CreativeCard
              key={item.id}
              item={item}
              hasCompare={hasCompare}
              compareShort={compareShort}
              onSendToAb={onSendToAb}
            />
          ))}
        </div>
      </section>

      <section className="cr-panel cr-ai-panel">
        <div className="cr-panel-head">
          <div className="cr-ai-head-title">
            <span className="cr-ai-badge">
              <span className="material-symbols-outlined" aria-hidden="true">auto_awesome</span>
              AI CREATIVE INSIGHT
            </span>
            <h2>AI 소재 패턴 분석 (목표 충족 소재 그룹 및 후속 테스트)</h2>
          </div>
        </div>

        <div className="cr-ai-creative-grid">
          {aiCreativeClusters.map(cluster => (
            <article key={cluster.id} className="cr-ai-creative-card">
              <div className="cr-ai-creative-thumb">
                <BrandCiVisual
                  productGroup={cluster.sample.productGroup}
                  productLine={cluster.sample.productLine}
                  format={cluster.sample.format}
                  tags={cluster.tags}
                  image={cluster.sample.image}
                  alt={cluster.sample.title}
                  compact
                />
              </div>
              <div className="cr-ai-creative-info">
                <div className="cr-ai-creative-head">
                  <h3>{cluster.label}</h3>
                  <span className="cr-pill">목표 충족 {cluster.count}개 소재</span>
                </div>
                <div className="cr-ai-creative-tags">
                  {cluster.tags.map(t => <span key={t}>{t}</span>)}
                </div>
                <div className="cr-ai-creative-kpis">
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
                    <strong className="cr-accent-text">{formatRoas(cluster.roas, 1)}</strong>
                  </div>
                </div>
                <div className="cr-ai-creative-next">
                  <strong>후속 A/B 테스트 제안</strong>
                  <p>{cluster.nextTest}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="cr-panel">
        <div className="cr-panel-head">
          <div>
            <h2>소재별 전체 성과 테이블</h2>
            <p>매체 · 디바이스 · 소재형태 · 소재명 단위 전체 성과 지표</p>
          </div>
          <div className="cr-panel-actions">
            <span className="cr-pill">총 {enrichedCreatives.length}개 소재</span>
            <button type="button" className="cr-btn-export" onClick={handleExport}>
              <span className="material-symbols-outlined" aria-hidden="true">download</span>
              엑셀 다운로드
            </button>
          </div>
        </div>
        <div className="cr-table-scroll">
          <table className="cr-table">
            <thead>
              <tr>
                <th className="cr-text-left">매체</th>
                <th>소재형태</th>
                <th className="cr-text-left">소재명</th>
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
              {enrichedCreatives.map(r => (
                <tr key={r.id}>
                  <td className="cr-text-left">
                    <div className="cr-cell-flex">
                      <MediaLogo media={r.media} size={18} />
                      <span>{r.media}</span>
                    </div>
                  </td>
                  <td><span className="cr-tag-pill">{r.format}</span></td>
                  <td className="cr-text-left cr-product-col" title={r.title}><strong>{r.title}</strong></td>
                  <td>{formatNumber(r.impressions)}</td>
                  <td>{formatNumber(r.clicks)}</td>
                  <td>{formatPercent(r.ctr, 2)}</td>
                  <td>{formatMoneyCompact(r.spend)}</td>
                  <td>{formatNumber(r.quotes)}</td>
                  <td className="cr-accent-cell"><strong>{formatNumber(r.conversions)}</strong></td>
                  <td>{formatMoney(r.cpa)}</td>
                  <td><strong>{formatMoneyCompact(r.adRevenue)}</strong></td>
                  <td className="cr-accent-cell"><strong>{formatRoas(r.roas, 1)}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
