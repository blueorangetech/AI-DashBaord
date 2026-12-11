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
  LabelList,
} from 'recharts';
import CreativeCard from '../components/CreativeCard';
import CreativeAbCompareSection from '../components/CreativeAbCompareSection';
import BrandCiVisual from '../components/BrandCiVisual';
import MediaLogo from '../components/MediaLogo';
import { SingleSelect } from '../components/MultiSelectFilter';
import { CREATIVE_ITEMS } from '../data/mockData';
import {
  PERIOD_PRESETS,
  COMPARE_PRESETS,
  CREATIVE_USPS,
  CREATIVE_TYPES,
  CREATIVE_IMAGE_TYPES,
  CREATIVE_FORMATS,
  CREATIVE_SPECS,
} from '../data/constants';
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

const ATTR_DIMENSIONS = [
  { id: 'usp', label: 'USP', orderedValues: CREATIVE_USPS },
  { id: 'creativeType', label: '소재구분', orderedValues: CREATIVE_TYPES },
  { id: 'imageType', label: '이미지구분', orderedValues: CREATIVE_IMAGE_TYPES },
  { id: 'creativeFormat', label: '소재포맷', orderedValues: CREATIVE_FORMATS },
  { id: 'creativeSpec', label: '소재규격', orderedValues: CREATIVE_SPECS },
];

const ATTR_METRICS = [
  { id: 'roas', label: 'ROAS', type: 'roas', lowerIsBetter: false },
  { id: 'ctr', label: 'CTR', type: 'percent', lowerIsBetter: false },
  { id: 'cvr', label: 'CVR', type: 'percent', lowerIsBetter: false },
  { id: 'cpa', label: 'CPA', type: 'money', lowerIsBetter: true },
];

const SORT_OPTIONS = [
  { id: 'spend', label: '광고비 높은 순 (기본)' },
  { id: 'adRevenue', label: '광고매출 높은 순' },
  { id: 'roas', label: 'ROAS 높은 순' },
  { id: 'ctr', label: 'CTR 높은 순' },
  { id: 'conversions', label: '구매전환수 많은 순' },
  { id: 'cpa', label: 'CPA 낮은 순' },
];

function formatAttrMetric(val, metric) {
  if (val == null || Number.isNaN(val)) return '—';
  if (metric.type === 'roas') return formatRoas(val, 1);
  if (metric.type === 'percent') return `${val.toFixed(2)}%`;
  return formatMoney(val);
}

function AttrChartTooltip({ active, payload, dimLabel, metric }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;

  return (
    <div className="ml-sku-tooltip">
      <div className="ml-sku-tooltip-head">
        <strong>{item.label} {item.isWin ? '· WIN' : ''}</strong>
        <span>{dimLabel} 기준 합산 실적</span>
      </div>
      <div className="ml-sku-tooltip-total">
        <span>선택 지표 ({metric.label})</span>
        <strong>{formatAttrMetric(item.metricValue, metric)}</strong>
      </div>
      <div className="ml-sku-tooltip-divider" />
      <ul className="ml-sku-tooltip-list">
        <li>
          <div><strong>소재 수</strong></div>
          <span>{formatNumber(item.count)}개</span>
        </li>
        <li>
          <div><strong>광고비</strong></div>
          <span>{formatMoney(item.spend)}</span>
        </li>
        <li>
          <div><strong>구매전환수</strong></div>
          <span>{formatNumber(item.conversions)}건</span>
        </li>
        <li>
          <div><strong>광고매출</strong></div>
          <span>{formatMoney(item.adRevenue)}</span>
        </li>
      </ul>
    </div>
  );
}

export default function CreativeAdView({
  filters,
  hasCompare,
  periodLabel,
  compareLabel,
  compareShort,
  filterSummary,
  onNotify,
  onAskAi,
}) {
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'ab-compare'
  const [selectedAbCreativeId, setSelectedAbCreativeId] = useState(null);
  const [attrDimension, setAttrDimension] = useState('usp');
  const [attrMetric, setAttrMetric] = useState('roas');
  const [sortBy, setSortBy] = useState('spend');
  const [showAll, setShowAll] = useState(false);

  const handleSelectForAb = item => {
    setSelectedAbCreativeId(item.id);
    setActiveTab('ab-compare');
    onNotify?.(`'${item.title}' 소재를 A/B 소재 분석(소재 A)에 적용했습니다.`);
  };

  const activeDim = ATTR_DIMENSIONS.find(d => d.id === attrDimension) || ATTR_DIMENSIONS[0];
  const activeAttrMetric = ATTR_METRICS.find(m => m.id === attrMetric) || ATTR_METRICS[0];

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

  // 1) 소재 특성별 성과: 분류별 합산 실적으로 효율 지표 산출
  const attrChartRows = useMemo(() => {
    const groups = new Map();
    for (const item of enrichedCreatives) {
      const key = item[activeDim.id] || '미분류';
      if (!groups.has(key)) {
        groups.set(key, {
          label: key,
          count: 0,
          spend: 0,
          impressions: 0,
          clicks: 0,
          conversions: 0,
          adRevenue: 0,
        });
      }
      const acc = groups.get(key);
      acc.count += 1;
      acc.spend += item.spend;
      acc.impressions += item.impressions;
      acc.clicks += item.clicks;
      acc.conversions += item.conversions;
      acc.adRevenue += item.adRevenue;
    }

    const computed = [...groups.values()].map(g => {
      const roas = g.spend ? (g.adRevenue / g.spend) * 100 : 0;
      const ctr = g.impressions ? (g.clicks / g.impressions) * 100 : 0;
      const cvr = g.clicks ? (g.conversions / g.clicks) * 100 : 0;
      const cpa = g.conversions ? g.spend / g.conversions : 0;
      const metricMap = { roas, ctr, cvr, cpa };
      return {
        ...g,
        roas,
        ctr,
        cvr,
        cpa,
        metricValue: metricMap[activeAttrMetric.id] || 0,
      };
    });

    computed.sort((a, b) =>
      activeAttrMetric.lowerIsBetter
        ? (a.metricValue || Infinity) - (b.metricValue || Infinity)
        : (b.metricValue || 0) - (a.metricValue || 0)
    );

    return computed.map((row, idx) => ({
      ...row,
      isWin: idx === 0 && row.count > 0,
      labelText: formatAttrMetric(row.metricValue, activeAttrMetric),
    }));
  }, [enrichedCreatives, activeDim.id, activeAttrMetric]);

  const winRow = attrChartRows[0] || null;
  const visibleCards = showAll ? enrichedCreatives : enrichedCreatives.slice(0, 10);

  // 2) AI 소재 분석: 동일 목적·조건 목표 충족 소재 그룹 요약 (대표 소재 이미지 + 텍스트)
  const aiCreativeClusters = useMemo(() => {
    const winners = enrichedCreatives.filter(c => c.goalMet);
    const byTagGroup = [
      {
        id: 'cluster-lowsugar',
        label: '셀렉스 프로핏 · 저당·고단백 25g 운동·식단 그룹',
        sample: winners.find(w => w.id === 'cr06') || winners.find(w => w.usp === '저당') || winners[0],
        tags: ['#당함유0%', '#단백질25g', '#오운완·러닝', '#탄단지밸런스'],
        items: winners.filter(w => w.usp === '저당' || w.usp === '식단관리'),
        nextTest: '저당·식단관리 USP의 ROAS·CVR 우위가 뚜렷합니다. 당 0%·단백질 25g 수치와 계란 3개 비교 같은 직관적 1:1 비주얼을 9:16 숏폼으로 확장한 A/B 테스트를 우선 권장합니다.',
      },
      {
        id: 'cluster-meal',
        label: '셀렉스 프로틴 · 근력 개선·간편한끼 기능성 그룹',
        sample: winners.find(w => w.id === 'cr01') || winners.find(w => w.usp === '식사대용') || winners[1] || winners[0],
        tags: ['#근력부족', '#식약처기능성인정', '#누적리뷰7만', '#간편한끼'],
        items: winners.filter(w => w.usp === '식사대용' || w.usp === '트렌드' || w.usp === '카페'),
        nextTest: '건강검진 근력부족·부모님 선물·직장인 간편한끼 등 구체적 상황 연출컷의 전환 효율이 우수합니다. 누적리뷰 7만+ 신뢰 배지와 식약처 기능성 인정 카피를 결합한 후속 테스트를 권장합니다.',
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
      headers: [
        '매체', '소재포맷', '소재규격', '소재명',
        '브랜드', '브랜드라인', 'USP', '소재구분', '이미지구분',
        '노출', '클릭', 'CTR(%)', 'CPC(원)', '광고비(원)', '구매전환수', '광고매출(원)', 'CVR(%)', 'ROAS(%)',
      ],
      rows: enrichedCreatives.map(r => [
        r.media,
        r.creativeFormat || r.format,
        r.creativeSpec || '—',
        r.title,
        r.brand,
        r.brandLine,
        r.usp,
        r.creativeType,
        r.imageType,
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
      {/* 광고 소재 분석 서브 탭 (소재 성과 분석 / A/B 소재 분석) */}
      <div className="ml-ab-subtab-bar">
        <div className="ml-segment ml-segment-lg" role="tablist" aria-label="광고 소재 분석 모드">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'overview'}
            className={activeTab === 'overview' ? 'active' : ''}
            onClick={() => setActiveTab('overview')}
          >
            <span className="material-symbols-outlined" aria-hidden="true">palette</span>
            소재 성과 분석
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'ab-compare'}
            className={activeTab === 'ab-compare' ? 'active' : ''}
            onClick={() => setActiveTab('ab-compare')}
          >
            <span className="material-symbols-outlined" aria-hidden="true">compare</span>
            소재 변경 &amp; A/B 소재 분석
          </button>
        </div>
        <span className="ml-pill">
          {activeTab === 'overview'
            ? `조회 소재 ${enrichedCreatives.length}개`
            : '1:1 소재 변경 · AI 비교 진단'}
        </span>
      </div>

      {activeTab === 'ab-compare' ? (
        <CreativeAbCompareSection
          creatives={enrichedCreatives}
          initialCreativeAId={selectedAbCreativeId}
          periodLabel={periodLabel}
          compareLabel={compareLabel}
          filterSummary={filterSummary}
          onNotify={onNotify}
          onAskAi={onAskAi}
        />
      ) : (
        <>
          {/* 1. 소재 특성별 성과 (분류·지표 선택 + 가로 막대그래프 + 합산 실적 Hover 툴팁) */}
      <section className="ml-panel">
        <div className="ml-panel-head">
          <div>
            <h2>소재 특성별 성과 ({activeDim.label} × {activeAttrMetric.label})</h2>
            <p>
              효율 지표는 분류별 합산 실적으로 계산됩니다. 막대에 마우스를 올리면 소재 수·광고비·구매전환수·광고매출을 확인할 수 있습니다.
            </p>
          </div>
          <div className="ml-panel-actions">
            <div className="ml-segment" role="tablist" aria-label="소재 특성 분류 선택">
              {ATTR_DIMENSIONS.map(dim => (
                <button
                  key={dim.id}
                  type="button"
                  role="tab"
                  aria-selected={attrDimension === dim.id}
                  className={attrDimension === dim.id ? 'active' : ''}
                  onClick={() => setAttrDimension(dim.id)}
                >
                  {dim.label}
                </button>
              ))}
            </div>
            <div className="ml-segment" role="tablist" aria-label="성과 지표 선택">
              {ATTR_METRICS.map(m => (
                <button
                  key={m.id}
                  type="button"
                  role="tab"
                  aria-selected={attrMetric === m.id}
                  className={attrMetric === m.id ? 'active' : ''}
                  onClick={() => setAttrMetric(m.id)}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="ml-attr-chart-layout">
          <div className="ml-chart-wrap" style={{ height: Math.max(240, attrChartRows.length * 46 + 40) }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={attrChartRows}
                layout="vertical"
                margin={{ top: 8, right: 86, left: 16, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e9eef6" horizontal={false} />
                <XAxis
                  type="number"
                  tickFormatter={v =>
                    activeAttrMetric.type === 'roas'
                      ? `${Math.round(v)}%`
                      : activeAttrMetric.type === 'percent'
                        ? `${v.toFixed(1)}%`
                        : `${Math.round(v / 1000)}천원`
                  }
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  axisLine={{ stroke: '#e2e8f0' }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="label"
                  width={108}
                  tick={{ fill: '#1E293B', fontSize: 12, fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  content={<AttrChartTooltip dimLabel={activeDim.label} metric={activeAttrMetric} />}
                  cursor={{ fill: '#eaf2fb70' }}
                />
                <Bar dataKey="metricValue" radius={[0, 6, 6, 0]} maxBarSize={26}>
                  {attrChartRows.map(entry => (
                    <Cell
                      key={entry.label}
                      fill={entry.isWin ? '#004EA2' : '#649BE0'}
                    />
                  ))}
                  <LabelList
                    dataKey="labelText"
                    position="right"
                    style={{ fill: '#0F172A', fontSize: 12, fontWeight: 700 }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {winRow && (
            <aside className="ml-attr-win-card">
              <div className="ml-attr-win-head">
                <span className="ml-win-badge">WIN</span>
                <small>{activeDim.label} 최우수</small>
              </div>
              <h3>{winRow.label}</h3>
              <strong className="ml-attr-win-kpi">
                {activeAttrMetric.label} {formatAttrMetric(winRow.metricValue, activeAttrMetric)}
              </strong>
              <dl className="ml-attr-win-stats">
                <div><dt>소재 수</dt><dd>{formatNumber(winRow.count)}개</dd></div>
                <div><dt>합산 광고비</dt><dd>{formatMoneyCompact(winRow.spend)}</dd></div>
                <div><dt>합산 전환수</dt><dd>{formatNumber(winRow.conversions)}건</dd></div>
                <div><dt>합산 광고매출</dt><dd>{formatMoneyCompact(winRow.adRevenue)}</dd></div>
              </dl>
              {onAskAi && (
                <button
                  type="button"
                  className="ml-btn-ai-inline full"
                  onClick={() => onAskAi(`${activeDim.label} 기준 '${winRow.label}' 소재의 성과 우위 요인과 다음 제작 우선순위를 제안해줘`)}
                >
                  <span className="material-symbols-outlined" aria-hidden="true">auto_awesome</span>
                  AI 소재 전략 질의
                </button>
              )}
            </aside>
          )}
        </div>
        <div className="ml-chart-foot">
          <span><i className="ml-dot primary" /> 1위 WIN 특성 ({activeAttrMetric.lowerIsBetter ? '낮을수록 우수' : '높을수록 우수'}) · 전체 {enrichedCreatives.length}개 소재 합산 집계</span>
          <span>기본값: USP × ROAS</span>
        </div>
      </section>

      {/* 2. AI 소재 분석 (대표 소재 이미지 + 텍스트) */}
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
                  format={`${cluster.sample.creativeFormat} · ${cluster.sample.creativeSpec}`}
                  tags={cluster.tags}
                  image={cluster.sample.image}
                  alt={cluster.sample.title}
                  compact
                  cleanPhoto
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
                    <small>합산 CTR</small>
                    <strong>{formatPercent(cluster.ctr, 2)}</strong>
                  </div>
                  <div>
                    <small>합산 CPA</small>
                    <strong>{formatMoney(cluster.cpa)}</strong>
                  </div>
                  <div>
                    <small>합산 ROAS</small>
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

      {/* 3. 소재별 성과 (사람인 소재리포트 UI 활용 + 7대 분류 속성 기재) */}
      <section className="ml-panel">
        <div className="ml-panel-head">
          <div>
            <h2>소재별 성과 (소재 리포트)</h2>
            <p>썸네일·소재명과 함께 소재포맷·규격·브랜드·브랜드라인·USP·소재구분·이미지구분을 표시합니다. 카드 클릭 시 10개 전체 비교 지표가 펼쳐집니다.</p>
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
              onSelectForAb={handleSelectForAb}
            />
          ))}
        </div>
      </section>

      {/* 4. 소재별 성과 테이블 (소재포맷 · 소재규격 컬럼 분리 반영) */}
      <section className="ml-panel">
        <div className="ml-panel-head">
          <div>
            <h2>소재별 성과 테이블</h2>
            <p>매체 · 소재포맷 · 소재규격 · 소재명 단위 전체 성과 지표</p>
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
                <th className="ml-text-left">매체</th>
                <th className="ml-text-left">소재포맷</th>
                <th className="ml-text-left">소재규격</th>
                <th className="ml-text-left">소재명</th>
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
                  <td className="ml-text-left">
                    <div className="ml-cell-flex">
                      <MediaLogo media={r.media} size={18} />
                      <span>{r.media}</span>
                    </div>
                  </td>
                  <td className="ml-text-left"><span className="ml-tag-pill">{r.creativeFormat || r.format}</span></td>
                  <td className="ml-text-left"><span className="ml-tag-pill">{r.creativeSpec || '—'}</span></td>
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
        </>
      )}
    </div>
  );
}
