import { Fragment, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import MediaLogo from '../components/MediaLogo';
import { SingleSelect } from '../components/MultiSelectFilter';
import { PERIOD_PRESETS, COMPARE_PRESETS } from '../data/constants';
import {
  KEYWORD_RECORDS,
  KEYWORD_INSPECTION_META,
  getFixed14DayRanges,
} from '../data/keywordData';
import { downloadTableExcel } from '../utils/exportExcel';
import {
  calcDiff,
  calcGrowthRate,
  formatCompactAxis,
  formatMoney,
  formatMoneyCompact,
  formatNumber,
  formatPercent,
  formatRoas,
  formatSignedMoney,
  formatSignedPercent,
  formatSignedPp,
  safeDiv,
} from '../utils/format';

const INSPECTION_ORDER = ['expand', 'exposure', 'creative', 'price', 'bid', 'watch'];

const TABLE_SORT_OPTIONS = [
  { id: 'adRevenue', label: '광고매출 높은 순' },
  { id: 'spend', label: '광고비 높은 순' },
  { id: 'roas', label: 'ROAS 높은 순' },
  { id: 'conversions', label: '구매전환수 많은 순' },
  { id: 'clicks', label: '클릭수 많은 순' },
  { id: 'cpa', label: 'CPA 낮은 순' },
];

function computePeriodStats(raw) {
  const ctr = safeDiv(raw.clicks, raw.impressions);
  const cpc = safeDiv(raw.spend, raw.clicks);
  const cvr = safeDiv(raw.conversions, raw.clicks);
  const cpa = safeDiv(raw.spend, raw.conversions);
  const roas = raw.spend ? (raw.adRevenue / raw.spend) * 100 : null;
  return { ...raw, ctr, cpc, cvr, cpa, roas };
}

// 14일 비교 기반 6대 점검 유형 자동 판정
function diagnoseKeyword14d(item, targetRoas) {
  const r = item.recent14;
  const p = item.prior14;

  // 1) 비교 자료 부족 / 분모 0 / 저표본 / 하루 집중 -> 관찰 중
  if (
    !p.spend ||
    !p.impressions ||
    !p.clicks ||
    !p.conversions ||
    r.clicks < 1200 ||
    r.conversions < 20 ||
    item.concentratedDay
  ) {
    const reason =
      item.watchReason ||
      (!p.spend ? '비교 구간 실적 미수집 (분모 0)' : '표본 부족 또는 단발성 변동 집중');
    return {
      type: 'watch',
      changedMetric: !p.spend ? '신규 유입 (비교 없음)' : item.concentratedDay ? '단일 일자 급등' : '표본 부족',
      evidence: `${reason} · 최근 14일 매출 ${formatMoneyCompact(r.adRevenue)} / 전환 ${formatNumber(r.conversions)}건`,
      action: KEYWORD_INSPECTION_META.watch.defaultAction,
    };
  }

  const impRate = calcGrowthRate(r.impressions, p.impressions);
  const ctrPp = r.ctr != null && p.ctr != null ? (r.ctr - p.ctr) * 100 : 0;
  const cvrPp = r.cvr != null && p.cvr != null ? (r.cvr - p.cvr) * 100 : 0;
  const cpcRate = calcGrowthRate(r.cpc, p.cpc);
  const cpaRate = calcGrowthRate(r.cpa, p.cpa);
  const revDiff = r.adRevenue - p.adRevenue;
  const roasPp = r.roas != null && p.roas != null ? r.roas - p.roas : 0;
  const rankDiff = r.avgRank != null && p.avgRank != null ? r.avgRank - p.avgRank : 0;

  // 2) 확대 검토: 두 기간 모두 목표 ROAS 달성 + 단발 집중 아님 + 매출/효율 양호
  if (r.roas >= targetRoas && p.roas >= targetRoas && revDiff >= 0 && roasPp >= 0) {
    return {
      type: 'expand',
      changedMetric: '광고매출·ROAS 동반 상승',
      evidence: `매출 ${formatSignedMoney(revDiff)} · ROAS ${formatRoas(p.roas, 0)} → ${formatRoas(r.roas, 0)} (${formatSignedPp(roasPp, 1)}) · 전환 ${formatNumber(r.conversions)}건`,
      action: KEYWORD_INSPECTION_META.expand.defaultAction,
    };
  }

  // 3) 노출 점검: 노출수 15% 이상 감소
  if (impRate != null && impRate <= -15) {
    const rankDropped = rankDiff >= 0.8;
    return {
      type: 'exposure',
      changedMetric: rankDropped ? '노출수·순위 동반 하락' : '노출수 감소 (순위 유지)',
      evidence: `노출 ${formatSignedPercent(impRate, 1)} · 평균순위 ${p.avgRank.toFixed(1)}위 → ${r.avgRank.toFixed(1)}위 · 매출 ${formatSignedMoney(revDiff)}`,
      action: rankDropped
        ? '입찰가·예산 소진·노출 제한 확인 후 순위 회복 조정'
        : '순위 유지 상태의 노출 감소 — 시즌·브랜드 검색 수요 변화 확인',
    };
  }

  // 4) 소재 점검: 노출·순위 유지 상태에서 CTR 하락
  if (ctrPp <= -0.35) {
    return {
      type: 'creative',
      changedMetric: 'CTR 하락 (노출·순위 유지)',
      evidence: `CTR ${formatPercent(p.ctr, 2)} → ${formatPercent(r.ctr, 2)} (${formatSignedPp(ctrPp, 2)}) · 평균순위 ${r.avgRank.toFixed(1)}위 유지`,
      action: KEYWORD_INSPECTION_META.creative.defaultAction,
    };
  }

  // 5) 상품·가격 경쟁력 점검: CTR 유지 + CVR 하락
  if (cvrPp <= -0.6) {
    return {
      type: 'price',
      changedMetric: 'CVR 하락 (가격 경쟁력 점검 가설)',
      evidence: `CTR ${formatPercent(r.ctr, 2)} 유지 · CVR ${formatPercent(p.cvr, 2)} → ${formatPercent(r.cvr, 2)} (${formatSignedPp(cvrPp, 2)}) · 매출 ${formatSignedMoney(revDiff)}`,
      action: KEYWORD_INSPECTION_META.price.defaultAction,
    };
  }

  // 6) 입찰·경쟁 점검: CVR 유지 + CPC·CPA 상승
  if ((cpcRate != null && cpcRate >= 15) || (cpaRate != null && cpaRate >= 15)) {
    return {
      type: 'bid',
      changedMetric: 'CPC·CPA 상승 (CVR 유지)',
      evidence: `CVR ${formatPercent(r.cvr, 2)} 유지 · CPC ${formatSignedPercent(cpcRate, 1)} · CPA ${formatSignedPercent(cpaRate, 1)} · ROAS ${formatSignedPp(roasPp, 1)}`,
      action: KEYWORD_INSPECTION_META.bid.defaultAction,
    };
  }

  return {
    type: 'watch',
    changedMetric: '완만한 변동',
    evidence: `매출 ${formatSignedMoney(revDiff)} · ROAS ${formatSignedPp(roasPp, 1)}`,
    action: KEYWORD_INSPECTION_META.watch.defaultAction,
  };
}

function DeltaBadge({ value, isPp = false, inverse = false }) {
  if (value == null || Number.isNaN(value)) {
    return <span className="ml-kw-delta neutral">—</span>;
  }
  const positive = value === 0 ? null : inverse ? value < 0 : value > 0;
  const cls = positive === null ? 'neutral' : positive ? 'pos' : 'neg';
  return (
    <span className={`ml-kw-delta ${cls}`}>
      {isPp ? formatSignedPp(value, 1) : formatSignedPercent(value, 1)}
    </span>
  );
}

// 클릭 시 하단에 펼쳐지는 최근 14일 일별 추이선 패널
function KeywordDailyAccordion({ item, dates14, recentLabel }) {
  const [chartMode, setChartMode] = useState('both'); // 'both' | 'revenue' | 'roas'

  const series = useMemo(() => {
    const weights = item.dailyPattern || Array(14).fill(1);
    const wSum = weights.reduce((s, w) => s + w, 0) || 14;
    const baseRoas = item.recent14.roas || 0;
    return dates14.map((d, idx) => {
      const w = weights[idx] ?? 1;
      const rev = Math.round(item.recent14.adRevenue * (w / wSum));
      const spend = Math.round(item.recent14.spend * ((0.55 + 0.45 * w) / (0.55 * 14 + 0.45 * wSum)));
      const roas = spend ? Math.round((rev / spend) * 100) : Math.round(baseRoas);
      return { date: d, adRevenue: rev, roas, spend };
    });
  }, [item, dates14]);

  const priorDailyAvgRev = Math.round((item.prior14.adRevenue || 0) / 14);
  const priorRoas = item.prior14.roas ? Math.round(item.prior14.roas) : null;

  return (
    <div className="ml-kw-accordion">
      <div className="ml-kw-accordion-head">
        <div>
          <strong>'{item.query}' 최근 14일 일별 추이 ({recentLabel})</strong>
          <span>
            직전 14일 일평균 매출 {formatMoneyCompact(priorDailyAvgRev)}
            {priorRoas != null ? ` · 직전 14일 ROAS ${priorRoas}%` : ''}
            {item.recent14.avgRank != null ? ` · 평균 노출순위 ${item.recent14.avgRank.toFixed(1)}위` : ''}
          </span>
        </div>
        <div className="ml-segment" role="tablist" aria-label="14일 추이 지표">
          {[
            { id: 'both', label: '매출 + ROAS' },
            { id: 'revenue', label: '광고매출' },
            { id: 'roas', label: 'ROAS' },
          ].map(tab => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={chartMode === tab.id}
              className={chartMode === tab.id ? 'active' : ''}
              onClick={() => setChartMode(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="ml-kw-accordion-chart" style={{ height: 210 }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={series} margin={{ top: 10, right: 16, left: 6, bottom: 2 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e9eef6" vertical={false} />
            <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={{ stroke: '#e2e8f0' }} tickLine={false} />
            {(chartMode === 'both' || chartMode === 'revenue') && (
              <YAxis
                yAxisId="rev"
                tickFormatter={v => formatCompactAxis(v, true)}
                tick={{ fill: '#64748b', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={56}
              />
            )}
            {(chartMode === 'both' || chartMode === 'roas') && (
              <YAxis
                yAxisId="roas"
                orientation={chartMode === 'both' ? 'right' : 'left'}
                tickFormatter={v => `${v}%`}
                tick={{ fill: '#0D9488', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={48}
              />
            )}
            <Tooltip
              formatter={(value, name) => [
                name === 'ROAS' ? `${value}%` : formatMoney(value),
                name,
              ]}
              contentStyle={{ borderRadius: 10, border: '1px solid #dbe4f0', fontSize: 12 }}
            />
            {(chartMode === 'both' || chartMode === 'revenue') && priorDailyAvgRev > 0 && (
              <ReferenceLine
                yAxisId="rev"
                y={priorDailyAvgRev}
                stroke="#94A3B8"
                strokeDasharray="4 4"
                label={{ value: '직전 14일 일평균', position: 'insideTopRight', fill: '#64748b', fontSize: 10 }}
              />
            )}
            {(chartMode === 'both' || chartMode === 'revenue') && (
              <Bar yAxisId="rev" dataKey="adRevenue" name="광고매출" fill="#C7DCF4" radius={[4, 4, 0, 0]} maxBarSize={22} />
            )}
            {(chartMode === 'both' || chartMode === 'roas') && (
              <Line
                yAxisId="roas"
                type="monotone"
                dataKey="roas"
                name="ROAS"
                stroke="#0D9488"
                strokeWidth={2.4}
                dot={{ r: 3, fill: '#0D9488' }}
              />
            )}
            {chartMode === 'revenue' && (
              <Line
                yAxisId="rev"
                type="monotone"
                dataKey="adRevenue"
                name="광고매출 추이"
                stroke="#004EA2"
                strokeWidth={2.4}
                dot={{ r: 3 }}
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default function KeywordAdView({
  filters,
  hasCompare,
  periodEnd,
  periodLabel,
  compareLabel,
  compareShort,
  filterSummary,
  onNotify,
  onAskAi,
}) {
  const [targetRoas, setTargetRoas] = useState(400);
  const [minConversions, setMinConversions] = useState(30);
  const [expandedRisingId, setExpandedRisingId] = useState(null);
  const [expandedFallingId, setExpandedFallingId] = useState(null);
  const [inspectionFilter, setInspectionFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('adRevenue');
  const [showCompareRows, setShowCompareRows] = useState(false);

  const ranges14 = useMemo(() => getFixed14DayRanges(periodEnd), [periodEnd]);

  // 글로벌 필터 + 기간 스케일 반영 + 14일 고정 비교 지표 계산
  const enrichedKeywords = useMemo(() => {
    const periodPreset = PERIOD_PRESETS.find(p => p.id === filters.periodPreset) || PERIOD_PRESETS[0];
    const comparePreset = COMPARE_PRESETS.find(c => c.id === filters.comparePreset) || COMPARE_PRESETS[0];
    const scale = periodPreset.scale;
    const cmpFactor = comparePreset.factor;

    return KEYWORD_RECORDS.filter(item => {
      if (filters.business.length && !filters.business.includes(item.business)) return false;
      if (filters.channel.length && !filters.channel.includes(item.channel)) return false;
      if (filters.brand.length && !filters.brand.includes(item.brand)) return false;
      if (filters.brandLine.length && !filters.brandLine.includes(item.brandLine)) return false;
      if (filters.category.length && !filters.category.includes(item.category)) return false;
      if (filters.media.length && !filters.media.includes(item.media)) return false;
      return true;
    }).map(item => {
      const current = computePeriodStats({
        spend: Math.round(item.spend * scale),
        impressions: Math.round(item.impressions * scale),
        clicks: Math.round(item.clicks * scale),
        conversions: Math.round(item.conversions * scale),
        adRevenue: Math.round(item.adRevenue * scale),
      });

      const previous = hasCompare
        ? computePeriodStats({
          spend: Math.round(item.spend * item.prevRatio.spend * scale * cmpFactor),
          impressions: Math.round(item.impressions * item.prevRatio.impressions * scale * cmpFactor),
          clicks: Math.round(item.clicks * item.prevRatio.clicks * scale * cmpFactor),
          conversions: Math.round(item.conversions * item.prevRatio.conversions * scale * cmpFactor),
          adRevenue: Math.round(item.adRevenue * item.prevRatio.adRevenue * scale * cmpFactor),
        })
        : null;

      const diff = hasCompare
        ? {
          impressionsRate: calcGrowthRate(current.impressions, previous.impressions),
          clicksRate: calcGrowthRate(current.clicks, previous.clicks),
          ctrPp: current.ctr != null && previous.ctr != null ? (current.ctr - previous.ctr) * 100 : null,
          cpcRate: calcGrowthRate(current.cpc, previous.cpc),
          spendRate: calcGrowthRate(current.spend, previous.spend),
          conversionsRate: calcGrowthRate(current.conversions, previous.conversions),
          adRevenueDiff: calcDiff(current.adRevenue, previous.adRevenue),
          adRevenueRate: calcGrowthRate(current.adRevenue, previous.adRevenue),
          cvrPp: current.cvr != null && previous.cvr != null ? (current.cvr - previous.cvr) * 100 : null,
          cpaRate: calcGrowthRate(current.cpa, previous.cpa),
          roasPp: current.roas != null && previous.roas != null ? current.roas - previous.roas : null,
        }
        : null;

      // 최근 14일 vs 직전 14일은 일간 조회 시에도 고정
      const recent14 = computePeriodStats(item.recent14);
      const prior14 = computePeriodStats(item.prior14);
      const revDiff14 = recent14.adRevenue - prior14.adRevenue;
      const roasPp14 = recent14.roas != null && prior14.roas != null ? recent14.roas - prior14.roas : null;

      const baseEnriched = {
        ...item,
        current,
        previous,
        diff,
        recent14,
        prior14,
        revDiff14,
        roasPp14,
      };

      const diagnosis = diagnoseKeyword14d(baseEnriched, targetRoas);
      return { ...baseEnriched, diagnosis };
    });
  }, [filters, hasCompare, targetRoas]);

  // 1) 고효율 검색어 TOP 10 (목표 ROAS & 최소 구매전환수 충족 -> 광고매출 내림차순)
  const highEfficiencyTop10 = useMemo(() => {
    const matched = enrichedKeywords
      .filter(k => (k.current.roas || 0) >= targetRoas && k.current.conversions >= minConversions)
      .sort((a, b) => b.current.adRevenue - a.current.adRevenue)
      .slice(0, 10);
    const maxRev = matched[0]?.current.adRevenue || 1;
    return { items: matched, maxRev };
  }, [enrichedKeywords, targetRoas, minConversions]);

  // 2) 최근 14일 상승·하락 검색어 (광고매출 & ROAS 동반 상승 / 동반 하락, |광고매출 증감액| 내림차순)
  const { risingList, fallingList } = useMemo(() => {
    const valid = enrichedKeywords.filter(k => k.prior14.spend > 0 && k.roasPp14 != null);
    const rising = valid
      .filter(k => k.revDiff14 > 0 && k.roasPp14 > 0)
      .sort((a, b) => Math.abs(b.revDiff14) - Math.abs(a.revDiff14))
      .slice(0, 8);
    const falling = valid
      .filter(k => k.revDiff14 < 0 && k.roasPp14 < 0)
      .sort((a, b) => Math.abs(b.revDiff14) - Math.abs(a.revDiff14))
      .slice(0, 8);
    return { risingList: rising, fallingList: falling };
  }, [enrichedKeywords]);

  // 3) AI 검색어 분석 및 점검 제안
  const inspectionCounts = useMemo(() => {
    const counts = { all: enrichedKeywords.length };
    INSPECTION_ORDER.forEach(t => {
      counts[t] = enrichedKeywords.filter(k => k.diagnosis.type === t).length;
    });
    return counts;
  }, [enrichedKeywords]);

  const inspectionRows = useMemo(() => {
    const list =
      inspectionFilter === 'all'
        ? enrichedKeywords
        : enrichedKeywords.filter(k => k.diagnosis.type === inspectionFilter);
    return [...list].sort((a, b) => {
      const idxA = INSPECTION_ORDER.indexOf(a.diagnosis.type);
      const idxB = INSPECTION_ORDER.indexOf(b.diagnosis.type);
      if (idxA !== idxB) return idxA - idxB;
      return Math.abs(b.revDiff14) - Math.abs(a.revDiff14);
    });
  }, [enrichedKeywords, inspectionFilter]);

  const aiComment = useMemo(() => {
    const topUp = risingList[0];
    const topDown = fallingList[0];
    const watchCount = inspectionCounts.watch || 0;
    const expandCount = inspectionCounts.expand || 0;
    const parts = [];
    if (topUp) {
      parts.push(
        `최근 14일(${ranges14.recentLabel}) 기준 '${topUp.query}'가 광고매출 ${formatSignedMoney(topUp.revDiff14)}, ROAS ${formatSignedPp(topUp.roasPp14, 1)} 동반 상승하며 효율 성장을 견인했습니다(확대 검토 대상 총 ${expandCount}개).`
      );
    }
    if (topDown) {
      const diagMeta = KEYWORD_INSPECTION_META[topDown.diagnosis.type];
      parts.push(
        `반면 '${topDown.query}'는 광고매출 ${formatSignedMoney(topDown.revDiff14)}, ROAS ${formatSignedPp(topDown.roasPp14, 1)} 하락으로 [${diagMeta.label}] 우선 점검이 필요합니다(${topDown.diagnosis.changedMetric}).`
      );
    }
    if (watchCount > 0) {
      parts.push(
        `표본 부족·단일 일자 변동 집중·비교기 미수집(분모 0)에 해당하는 ${watchCount}개 검색어는 오판 방지를 위해 '관찰 중'으로 보류 표시했습니다.`
      );
    }
    return parts.join(' ') || '선택한 필터 조건의 14일 비교 검색어 데이터가 없습니다.';
  }, [risingList, fallingList, inspectionCounts, ranges14.recentLabel]);

  // 4) 상세 성과 테이블
  const detailRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedKeywords
      .filter(k => {
        if (!q) return true;
        return (
          k.query.toLowerCase().includes(q) ||
          (k.registeredKeyword || '').toLowerCase().includes(q) ||
          k.media.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'cpa') return (a.current.cpa || Infinity) - (b.current.cpa || Infinity);
        return (b.current[sortBy] || 0) - (a.current[sortBy] || 0);
      });
  }, [enrichedKeywords, searchQuery, sortBy]);

  const handleExport = () => {
    downloadTableExcel({
      filename: 'maeil_keyword_performance',
      title: '검색어별 상세 성과 테이블',
      periodLabel,
      compareLabel,
      filterSummary,
      headers: [
        '매체', '실제 검색어', '등록 키워드',
        '노출', '클릭', 'CTR(%)', 'CPC(원)', '광고비(원)',
        '구매전환수', '광고매출(원)', 'CVR(%)', 'CPA(원)', 'ROAS(%)',
        ...(hasCompare ? ['비교기 광고매출(원)', '광고매출 증감률(%)', 'ROAS 증감(%p)'] : []),
      ],
      rows: detailRows.map(r => [
        r.media,
        r.query,
        r.registeredKeyword || '—',
        r.current.impressions,
        r.current.clicks,
        r.current.ctr != null ? (r.current.ctr * 100).toFixed(2) : '—',
        r.current.cpc != null ? Math.round(r.current.cpc) : '—',
        r.current.spend,
        r.current.conversions,
        r.current.adRevenue,
        r.current.cvr != null ? (r.current.cvr * 100).toFixed(2) : '—',
        r.current.cpa != null ? Math.round(r.current.cpa) : '—',
        r.current.roas != null ? r.current.roas.toFixed(1) : '—',
        ...(hasCompare
          ? [
            r.previous?.adRevenue ?? '—',
            r.diff?.adRevenueRate != null ? r.diff.adRevenueRate.toFixed(1) : '—',
            r.diff?.roasPp != null ? r.diff.roasPp.toFixed(1) : '—',
          ]
          : []),
      ]),
    });
    onNotify?.('검색어별 상세 성과 테이블을 엑셀(CSV)로 다운로드했습니다.');
  };

  return (
    <div className="ml-view">
      {/* 1. 고효율 검색어 TOP 10 */}
      <section className="ml-panel">
        <div className="ml-panel-head">
          <div>
            <h2>고효율 검색어 TOP 10</h2>
            <p>
              선택 조회기간({periodLabel})에 목표 ROAS와 최소 구매전환수를 모두 충족한 실제 검색어(광고매출 내림차순)
            </p>
          </div>
          <div className="ml-panel-actions">
            <label className="ml-kw-threshold">
              <span>목표 ROAS</span>
              <input
                type="number"
                min={100}
                max={1500}
                step={50}
                value={targetRoas}
                onChange={e => setTargetRoas(Math.max(0, Number(e.target.value) || 0))}
              />
              <em>% 이상</em>
            </label>
            <label className="ml-kw-threshold">
              <span>최소 전환수</span>
              <input
                type="number"
                min={1}
                max={5000}
                step={10}
                value={minConversions}
                onChange={e => setMinConversions(Math.max(0, Number(e.target.value) || 0))}
              />
              <em>건 이상</em>
            </label>
            <span className="ml-pill">충족 {highEfficiencyTop10.items.length}개</span>
          </div>
        </div>

        <div className="ml-kw-top-list">
          {highEfficiencyTop10.items.length === 0 ? (
            <div className="ml-empty-box">
              현재 기준(ROAS {targetRoas}% 이상 · 구매전환수 {minConversions}건 이상)을 충족하는 검색어가 없습니다. 기준을 조정하거나 필터 범위를 넓혀 확인하세요.
            </div>
          ) : (
            highEfficiencyTop10.items.map((item, idx) => {
              const widthPct = Math.max(6, (item.current.adRevenue / highEfficiencyTop10.maxRev) * 100);
              return (
                <div key={item.id} className="ml-kw-top-row">
                  <div className="ml-kw-top-label">
                    <span className={`ml-rank-num${idx < 3 ? ' top' : ''}`}>{idx + 1}</span>
                    <MediaLogo media={item.media} size={16} />
                    <strong title={item.query}>{item.query}</strong>
                    {item.registeredKeyword && (
                      <small className="ml-kw-reg-chip">키워드: {item.registeredKeyword}</small>
                    )}
                  </div>
                  <div className="ml-hbar-track">
                    <div
                      className="ml-hbar-fill"
                      style={{
                        width: `${widthPct}%`,
                        background: idx < 3
                          ? 'linear-gradient(90deg, #004EA2 0%, #2574D4 100%)'
                          : 'linear-gradient(90deg, #0D9488 0%, #2DD4BF 100%)',
                      }}
                    />
                  </div>
                  <div className="ml-kw-top-metrics">
                    <strong>{formatMoneyCompact(item.current.adRevenue)}</strong>
                    <span className="ml-kw-roas-pill">ROAS {formatRoas(item.current.roas, 0)}</span>
                    <span className="ml-kw-conv-pill">{formatNumber(item.current.conversions)}건</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* 2. 최근 14일 상승·하락 검색어 (클릭 시 하단 아코디언으로 일별 추이선 펼침) */}
      <section className="ml-panel">
        <div className="ml-panel-head">
          <div>
            <h2>최근 14일 상승 · 하락 검색어</h2>
            <p>
              광고매출과 ROAS가 동반 상승/하락한 검색어를 |광고매출 증감액| 순으로 표시합니다. 검색어를 클릭하면 최근 14일 일별 추이선이 펼쳐집니다.
            </p>
          </div>
          <div className="ml-panel-actions">
            <span className="ml-pill">고정 비교: 최근 14일 ({ranges14.recentLabel}) vs 직전 14일 ({ranges14.priorLabel})</span>
          </div>
        </div>

        <div className="ml-kw-mover-grid">
          {/* 상승 검색어 */}
          <div className="ml-kw-mover-col rising">
            <div className="ml-kw-mover-head">
              <span className="ml-kw-mover-title pos">
                <span className="material-symbols-outlined" aria-hidden="true">trending_up</span>
                상승 검색어 (매출 ↑ · ROAS ↑)
              </span>
              <span className="ml-pill">{risingList.length}개</span>
            </div>
            {risingList.length === 0 ? (
              <div className="ml-empty-box">최근 14일 동반 상승 검색어가 없습니다.</div>
            ) : (
              <div className="ml-kw-mover-list">
                {risingList.map(item => {
                  const isOpen = expandedRisingId === item.id;
                  return (
                    <div key={item.id} className={`ml-kw-mover-item${isOpen ? ' open' : ''}`}>
                      <button
                        type="button"
                        className="ml-kw-mover-btn"
                        aria-expanded={isOpen}
                        onClick={() => setExpandedRisingId(isOpen ? null : item.id)}
                      >
                        <div className="ml-kw-mover-left">
                          <MediaLogo media={item.media} size={16} />
                          <div className="ml-kw-mover-name">
                            <strong>{item.query}</strong>
                            <small>{item.media} · 최근 14일 {formatMoneyCompact(item.recent14.adRevenue)}</small>
                          </div>
                        </div>
                        <div className="ml-kw-mover-right">
                          <strong className="ml-pos-text">{formatSignedMoney(item.revDiff14)}</strong>
                          <small className="ml-pos-text">ROAS {formatSignedPp(item.roasPp14, 1)}</small>
                        </div>
                        <span className="material-symbols-outlined ml-kw-chevron" aria-hidden="true">
                          expand_more
                        </span>
                      </button>
                      {isOpen && (
                        <KeywordDailyAccordion
                          item={item}
                          dates14={ranges14.dates14}
                          recentLabel={ranges14.recentLabel}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 하락 검색어 */}
          <div className="ml-kw-mover-col falling">
            <div className="ml-kw-mover-head">
              <span className="ml-kw-mover-title neg">
                <span className="material-symbols-outlined" aria-hidden="true">trending_down</span>
                하락 검색어 (매출 ↓ · ROAS ↓)
              </span>
              <span className="ml-pill">{fallingList.length}개</span>
            </div>
            {fallingList.length === 0 ? (
              <div className="ml-empty-box">최근 14일 동반 하락 검색어가 없습니다.</div>
            ) : (
              <div className="ml-kw-mover-list">
                {fallingList.map(item => {
                  const isOpen = expandedFallingId === item.id;
                  return (
                    <div key={item.id} className={`ml-kw-mover-item${isOpen ? ' open' : ''}`}>
                      <button
                        type="button"
                        className="ml-kw-mover-btn"
                        aria-expanded={isOpen}
                        onClick={() => setExpandedFallingId(isOpen ? null : item.id)}
                      >
                        <div className="ml-kw-mover-left">
                          <MediaLogo media={item.media} size={16} />
                          <div className="ml-kw-mover-name">
                            <strong>{item.query}</strong>
                            <small>{item.media} · 최근 14일 {formatMoneyCompact(item.recent14.adRevenue)}</small>
                          </div>
                        </div>
                        <div className="ml-kw-mover-right">
                          <strong className="ml-neg-text">{formatSignedMoney(item.revDiff14)}</strong>
                          <small className="ml-neg-text">ROAS {formatSignedPp(item.roasPp14, 1)}</small>
                        </div>
                        <span className="material-symbols-outlined ml-kw-chevron" aria-hidden="true">
                          expand_more
                        </span>
                      </button>
                      {isOpen && (
                        <KeywordDailyAccordion
                          item={item}
                          dates14={ranges14.dates14}
                          recentLabel={ranges14.recentLabel}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3. AI 검색어 분석 및 점검 제안 (점검 유형별 표 + AI 분석 코멘트) */}
      <section className="ml-panel ml-ai-panel">
        <div className="ml-panel-head">
          <div className="ml-ai-head-title">
            <span className="ml-ai-badge">
              <span className="material-symbols-outlined" aria-hidden="true">auto_awesome</span>
              AI KEYWORD CHECK
            </span>
            <h2>AI 검색어 분석 및 점검 제안</h2>
          </div>
          <div className="ml-panel-actions">
            <span className="ml-pill">분석 기간: 최근 14일 ({ranges14.recentLabel}) vs 직전 14일</span>
            {onAskAi && (
              <button
                type="button"
                className="ml-btn-ai-inline"
                onClick={() => onAskAi('최근 14일 하락한 검색어 중 우선 점검해야 할 항목과 원인을 정리해줘')}
              >
                <span className="material-symbols-outlined" aria-hidden="true">chat</span>
                AI 챗 이어서 묻기
              </button>
            )}
          </div>
        </div>

        <div className="ml-ai-text-body" style={{ paddingTop: 0, paddingBottom: 14 }}>
          <p>{aiComment}</p>
        </div>

        <div className="ml-kw-inspect-tabs" role="tablist" aria-label="점검 유형 필터">
          <button
            type="button"
            role="tab"
            aria-selected={inspectionFilter === 'all'}
            className={inspectionFilter === 'all' ? 'active' : ''}
            onClick={() => setInspectionFilter('all')}
          >
            전체 <strong>{inspectionCounts.all || 0}</strong>
          </button>
          {INSPECTION_ORDER.map(typeId => {
            const meta = KEYWORD_INSPECTION_META[typeId];
            return (
              <button
                key={typeId}
                type="button"
                role="tab"
                aria-selected={inspectionFilter === typeId}
                className={`${inspectionFilter === typeId ? 'active ' : ''}tone-${meta.tone}`}
                onClick={() => setInspectionFilter(typeId)}
              >
                {meta.label} <strong>{inspectionCounts[typeId] || 0}</strong>
              </button>
            );
          })}
        </div>

        <div className="ml-table-scroll">
          <table className="ml-table ml-compact-table">
            <thead>
              <tr>
                <th className="ml-col-center">점검 유형</th>
                <th className="ml-text-left">실제 검색어</th>
                <th className="ml-text-left">매체</th>
                <th className="ml-text-left">변동 지표</th>
                <th className="ml-text-left">근거 수치 (14일 비교)</th>
                <th className="ml-text-left">권장 조치</th>
              </tr>
            </thead>
            <tbody>
              {inspectionRows.map(item => {
                const meta = KEYWORD_INSPECTION_META[item.diagnosis.type];
                return (
                  <tr key={item.id}>
                    <td className="ml-col-center">
                      <span className={`ml-inspect-badge tone-${meta.tone}`}>{meta.label}</span>
                    </td>
                    <td className="ml-text-left"><strong>{item.query}</strong></td>
                    <td className="ml-text-left">
                      <div className="ml-cell-flex">
                        <MediaLogo media={item.media} size={16} />
                        <span>{item.media}</span>
                      </div>
                    </td>
                    <td className="ml-text-left">{item.diagnosis.changedMetric}</td>
                    <td className="ml-text-left ml-kw-wrap-cell">{item.diagnosis.evidence}</td>
                    <td className="ml-text-left ml-kw-wrap-cell">{item.diagnosis.action}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="ml-table-foot">
          <span>일간 조회 시에도 추세와 AI 점검 제안은 최근 14일 vs 직전 14일 기준으로 고정 판정합니다.</span>
          <span>클릭·구매 소규모, 특정 1일 변동 집중, 비교 자료 부족(분모 0)은 '관찰 중'으로 판정 보류</span>
        </div>
      </section>

      {/* 4. 검색어별 상세 성과 테이블 (13열 · 조회기간 + 비교기간 값·증감) */}
      <section className="ml-panel">
        <div className="ml-panel-head">
          <div>
            <h2>검색어별 상세 성과</h2>
            <p>선택 조회기간({periodLabel})과 비교기간({compareLabel})의 검색어별 전체 성과 및 증감</p>
          </div>
          <div className="ml-panel-actions">
            <input
              type="search"
              className="ml-inline-search"
              placeholder="검색어·등록 키워드·매체 검색"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              aria-label="검색어 테이블 검색"
            />
            <SingleSelect
              compact
              label="정렬 기준"
              value={sortBy}
              onChange={setSortBy}
              options={TABLE_SORT_OPTIONS}
            />
            {hasCompare && (
              <button
                type="button"
                className={`ml-btn-ghost${showCompareRows ? ' active' : ''}`}
                onClick={() => setShowCompareRows(v => !v)}
              >
                {showCompareRows ? '요약 보기' : '비교기 상세 행 보기'}
              </button>
            )}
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
                <th className="ml-text-left">실제 검색어</th>
                <th className="ml-text-left">등록 키워드</th>
                <th>노출</th>
                <th>클릭</th>
                <th>CTR</th>
                <th>CPC</th>
                <th>광고비</th>
                <th>구매전환수</th>
                <th>광고매출</th>
                <th>CVR</th>
                <th>CPA</th>
                <th>ROAS</th>
              </tr>
            </thead>
            <tbody>
              {detailRows.map(r => (
                <Fragment key={r.id}>
                  <tr>
                    <td className="ml-text-left">
                      <div className="ml-cell-flex">
                        <MediaLogo media={r.media} size={16} />
                        <span>{r.media}</span>
                      </div>
                    </td>
                    <td className="ml-text-left"><strong>{r.query}</strong></td>
                    <td className="ml-text-left">
                      {r.registeredKeyword ? (
                        <span className="ml-tag-pill">{r.registeredKeyword}</span>
                      ) : (
                        <span className="ml-muted-text">—</span>
                      )}
                    </td>
                    <td>
                      <div className="ml-kw-cell-stack">
                        <span>{formatNumber(r.current.impressions)}</span>
                        {hasCompare && <DeltaBadge value={r.diff?.impressionsRate} />}
                      </div>
                    </td>
                    <td>
                      <div className="ml-kw-cell-stack">
                        <span>{formatNumber(r.current.clicks)}</span>
                        {hasCompare && <DeltaBadge value={r.diff?.clicksRate} />}
                      </div>
                    </td>
                    <td>
                      <div className="ml-kw-cell-stack">
                        <span>{formatPercent(r.current.ctr, 2)}</span>
                        {hasCompare && <DeltaBadge value={r.diff?.ctrPp} isPp />}
                      </div>
                    </td>
                    <td>
                      <div className="ml-kw-cell-stack">
                        <span>{formatMoney(r.current.cpc)}</span>
                        {hasCompare && <DeltaBadge value={r.diff?.cpcRate} inverse />}
                      </div>
                    </td>
                    <td>
                      <div className="ml-kw-cell-stack">
                        <strong>{formatMoney(r.current.spend)}</strong>
                        {hasCompare && <DeltaBadge value={r.diff?.spendRate} inverse />}
                      </div>
                    </td>
                    <td className="ml-accent-cell">
                      <div className="ml-kw-cell-stack">
                        <strong>{formatNumber(r.current.conversions)}</strong>
                        {hasCompare && <DeltaBadge value={r.diff?.conversionsRate} />}
                      </div>
                    </td>
                    <td>
                      <div className="ml-kw-cell-stack">
                        <strong>{formatMoney(r.current.adRevenue)}</strong>
                        {hasCompare && <DeltaBadge value={r.diff?.adRevenueRate} />}
                      </div>
                    </td>
                    <td>
                      <div className="ml-kw-cell-stack">
                        <span>{formatPercent(r.current.cvr, 2)}</span>
                        {hasCompare && <DeltaBadge value={r.diff?.cvrPp} isPp />}
                      </div>
                    </td>
                    <td>
                      <div className="ml-kw-cell-stack">
                        <span>{formatMoney(r.current.cpa)}</span>
                        {hasCompare && <DeltaBadge value={r.diff?.cpaRate} inverse />}
                      </div>
                    </td>
                    <td className="ml-accent-cell">
                      <div className="ml-kw-cell-stack">
                        <strong>{formatRoas(r.current.roas, 1)}</strong>
                        {hasCompare && <DeltaBadge value={r.diff?.roasPp} isPp />}
                      </div>
                    </td>
                  </tr>
                  {hasCompare && showCompareRows && r.previous && (
                    <tr className="ml-kw-prev-subrow">
                      <td colSpan={3} className="ml-text-left">
                        <span className="ml-row-tag prev">{compareShort}</span>
                        <span className="ml-kw-prev-note">비교기간 실적 ({compareLabel})</span>
                      </td>
                      <td>{formatNumber(r.previous.impressions)}</td>
                      <td>{formatNumber(r.previous.clicks)}</td>
                      <td>{formatPercent(r.previous.ctr, 2)}</td>
                      <td>{formatMoney(r.previous.cpc)}</td>
                      <td>{formatMoney(r.previous.spend)}</td>
                      <td>{formatNumber(r.previous.conversions)}</td>
                      <td>{formatMoney(r.previous.adRevenue)}</td>
                      <td>{formatPercent(r.previous.cvr, 2)}</td>
                      <td>{formatMoney(r.previous.cpa)}</td>
                      <td>{formatRoas(r.previous.roas, 1)}</td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
        <div className="ml-table-foot">
          <span>총 {detailRows.length}개 실제 검색어 · 쇼핑검색 등 등록 키워드 미제공 건은 '—' 표시</span>
          <span>CTR·CVR·ROAS 증감은 %p, 그 외 지표는 증감률(%)</span>
        </div>
      </section>
    </div>
  );
}
