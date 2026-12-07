import { useEffect, useMemo, useState } from 'react';
import { SingleSelect } from '../components/MultiSelectFilter';
import BrandCiVisual from '../components/BrandCiVisual';
import MediaLogo from '../components/MediaLogo';
import { CREATIVE_ITEMS } from '../data/mockData';
import { DEVICE_LIST, MEDIA_LIST, PERIOD_PRESETS } from '../data/constants';
import { downloadTableExcel } from '../utils/exportExcel';
import {
  formatMoney,
  formatMoneyCompact,
  formatNumber,
  formatPercent,
  formatRoas,
  safeDiv,
} from '../utils/format';

// 한샘 소재 A/B 테스트 비교 구성안(1:1 A/B 비교 + AI 우수 소재 공통점 분석)을 참고하되,
// UI는 매일유업 제안용 규격 + 한화손해보험 캐롯 브랜드 시스템으로 완전히 재설계한 뷰

const AB_PRESETS = [
  { label: '퍼마일 릴스 vs 안전운전 카드뉴스', a: 'crt-01', b: 'crt-02' },
  { label: '퍼마일 릴스 vs 해외여행 1분가입', a: 'crt-01', b: 'crt-04' },
  { label: '여성건강 유튜브 vs 펫보험 슬개골케어', a: 'crt-05', b: 'crt-08' },
];

const COMMONALITY_SORT_OPTIONS = [
  { id: 'roas', label: 'ROAS 높은 순' },
  { id: 'ctr', label: 'CTR 높은 순' },
  { id: 'cvr', label: '산출→가입 CVR 높은 순' },
  { id: 'conversions', label: '가입전환수 많은 순' },
  { id: 'spend', label: '광고비 높은 순' },
];

function computeCreativeMetrics(item, scale = 1) {
  const spend = Math.round(item.spend * scale);
  const impressions = Math.round(item.impressions * scale);
  const clicks = Math.round(item.clicks * scale);
  const quotes = Math.round(item.quotes * scale);
  const conversions = Math.round(item.conversions * scale);
  const adRevenue = Math.round(item.adRevenue * scale);
  const ctr = safeDiv(clicks, impressions) || 0;
  const cpc = safeDiv(spend, clicks) || 0;
  const quoteRate = safeDiv(quotes, clicks) || 0;
  const cvr = safeDiv(conversions, quotes) || 0;
  const cpa = safeDiv(spend, conversions) || 0;
  const roas = spend ? (adRevenue / spend) * 100 : 0;
  const avgPremium = safeDiv(adRevenue, conversions) || 0;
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
    quoteRate,
    cvr,
    cpa,
    roas,
    avgPremium,
  };
}

function buildAbAiReport(a, b) {
  const ctrWinner = a.ctr >= b.ctr ? 'A' : 'B';
  const cvrWinner = a.cvr >= b.cvr ? 'A' : 'B';
  const roasWinner = a.roas >= b.roas ? 'A' : 'B';
  const cpaWinner = a.cpa <= b.cpa ? 'A' : 'B';

  const winRoas = roasWinner === 'A' ? a : b;
  const loseRoas = roasWinner === 'A' ? b : a;

  return {
    summary: { ctrWinner, cvrWinner, roasWinner, cpaWinner },
    conclusion: `클릭 유도(CTR)는 Creative ${ctrWinner}, 산출→가입 전환(CVR)은 Creative ${cvrWinner}, 최종 예산 효율(ROAS)은 Creative ${roasWinner}(+${Math.abs(a.roas - b.roas).toFixed(1)}%p)가 우세합니다.`,
    imageRecognitionA: a.aiVisualNote,
    imageRecognitionB: b.aiVisualNote,
    designAnalysis: `Creative A(${a.format})는 "${a.appeal}" 중심의 시각 구성을, Creative B(${b.format})는 "${b.appeal}" 중심 레이아웃을 취하고 있습니다. 모바일 피드 환경에서는 핵심 수치(할인율·절감액)를 첫 시선 영역에 명확히 대비시킨 Creative ${ctrWinner}가 CTR ${formatPercent((ctrWinner === 'A' ? a : b).ctr, 2)}로 초기 주목도에서 앞섰습니다.`,
    copyAnalysis: `Creative A는 "${a.aiCopyNote}" 전략을, Creative B는 "${b.aiCopyNote}" 전략을 적용했습니다. 보험료 산출 후 실제 가입까지 이어지는 설득력 측면에서는 Creative ${cvrWinner}의 USP 명확성이 높게 작용했습니다.`,
    optimizationProposal: `예산 효율 우세 소재인 Creative ${roasWinner}(${winRoas.productLine})에 미디어 예산을 우선 배분하되, Creative ${roasWinner === 'A' ? 'B' : 'A'}(${loseRoas.appeal})의 보조 장점을 결합한 하이브리드 C안(첫 3초 절감 수치 후킹 + 즉시 산출 혜택 배지)을 후속 A/B 테스트로 투입하는 것을 권장합니다.`,
  };
}

function buildCommonalityAiReport(selected) {
  const avgCtr = selected.reduce((s, x) => s + x.ctr, 0) / selected.length;
  const avgCvr = selected.reduce((s, x) => s + x.cvr, 0) / selected.length;
  const avgRoas = selected.reduce((s, x) => s + x.roas, 0) / selected.length;
  const topFormats = [...new Set(selected.map(s => s.format))].join(', ');
  const topAppeals = [...new Set(selected.map(s => s.appeal))].join(' · ');

  return {
    count: selected.length,
    avgCtr,
    avgCvr,
    avgRoas,
    visualCommonalities: `선택된 우수 소재 ${selected.length}종(${topFormats})은 공통적으로 브랜드 시그니처 컬러(오렌지/딥네이비) 대비를 활용해 숫자 정보(할인율·월납료·절감액)를 첫 프레임 상단 30% 영역에 집중 배치하고 있습니다.`,
    messageCommonalities: `주요 소구점은 "${topAppeals}"로 수렴합니다. 모호한 브랜드 선언보다 구체적인 조건(연 1만km 이하, 1분 가입, 월 9,900원대)과 즉각적 혜택을 함께 제시해 타겟의 자기지목(Self-Selection)을 유도합니다.`,
    performanceFactor: `평균 CTR ${formatPercent(avgCtr, 2)}, 산출→가입 CVR ${formatPercent(avgCvr, 2)}, 평균 ROAS ${formatRoas(avgRoas, 1)}를 달성한 핵심 요인은 "클릭 단계의 기대 혜택"과 "랜딩 보험료 산출 화면의 메시지 일치도"가 높기 때문입니다.`,
    recommendations: `신규 제작 소재에는 (1) 3초 내 핵심 절감 수치 타이포그래피, (2) 1분 내 간편 산출 UX 미리보기, (3) 한화손해보험×캐롯 신뢰 배지를 표준 템플릿으로 적용해 초기 테스트 승률을 높이세요.`,
  };
}

export default function CreativeAbTestView({
  filters,
  periodLabel,
  compareLabel,
  filterSummary,
  initialCreativeAId,
  onNotify,
  onAskAi,
}) {
  const [subTab, setSubTab] = useState('ab-test'); // 'ab-test' | 'commonality'

  // 공통 스케일 적용된 소재 목록
  const allCreatives = useMemo(() => {
    const preset = PERIOD_PRESETS.find(p => p.id === filters.periodPreset) || PERIOD_PRESETS[0];
    return CREATIVE_ITEMS.map(item => computeCreativeMetrics(item, preset.scale));
  }, [filters.periodPreset]);

  // --- Sub-tab 1: A/B 테스트 비교 상태 ---
  const [abMedia, setAbMedia] = useState('all');
  const [abDevice, setAbDevice] = useState('all');
  const [creativeAId, setCreativeAId] = useState(initialCreativeAId || 'crt-01');
  const [creativeBId, setCreativeBId] = useState('crt-02');
  const [abReport, setAbReport] = useState(() =>
    buildAbAiReport(computeCreativeMetrics(CREATIVE_ITEMS[0]), computeCreativeMetrics(CREATIVE_ITEMS[1]))
  );
  const [abAnalyzing, setAbAnalyzing] = useState(false);
  const [showFullAnalysis, setShowFullAnalysis] = useState(false);

  useEffect(() => {
    if (initialCreativeAId && initialCreativeAId !== creativeAId) {
      setCreativeAId(initialCreativeAId);
      if (initialCreativeAId === creativeBId) {
        const alt = CREATIVE_ITEMS.find(c => c.id !== initialCreativeAId);
        if (alt) setCreativeBId(alt.id);
      }
      setSubTab('ab-test');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialCreativeAId]);

  const abFilteredList = useMemo(
    () =>
      allCreatives.filter(c => {
        if (abMedia !== 'all' && c.media !== abMedia) return false;
        if (abDevice !== 'all' && c.device !== abDevice) return false;
        return true;
      }),
    [allCreatives, abMedia, abDevice]
  );

  const dataA = abFilteredList.find(c => c.id === creativeAId) || abFilteredList[0] || null;
  const dataB =
    abFilteredList.find(c => c.id === creativeBId && c.id !== dataA?.id) ||
    abFilteredList.find(c => c.id !== dataA?.id) ||
    null;

  const handleRunAbAi = () => {
    if (!dataA || !dataB) return;
    setAbAnalyzing(true);
    window.setTimeout(() => {
      setAbReport(buildAbAiReport(dataA, dataB));
      setAbAnalyzing(false);
      onNotify?.('AI 소재 A/B 정밀 비교 분석이 완료되었습니다.');
    }, 350);
  };

  const applyPreset = preset => {
    setAbMedia('all');
    setAbDevice('all');
    setCreativeAId(preset.a);
    setCreativeBId(preset.b);
    const a = allCreatives.find(c => c.id === preset.a);
    const b = allCreatives.find(c => c.id === preset.b);
    if (a && b) setAbReport(buildAbAiReport(a, b));
  };

  const handleExportAb = () => {
    if (!dataA || !dataB) return;
    downloadTableExcel({
      filename: 'carrot_ab_test_compare',
      title: '소재 A/B 테스트 비교 리포트',
      periodLabel,
      compareLabel,
      filterSummary,
      headers: ['소재 구분', '소재명', '매체', '노출', '클릭', 'CTR(%)', 'CPC(원)', '광고비(원)', '보험료산출', '가입전환', 'CVR(%)', 'CPA(원)', '계약매출(원)', 'ROAS(%)'],
      rows: [
        ['Creative A', dataA.title, dataA.media, dataA.impressions, dataA.clicks, (dataA.ctr * 100).toFixed(2), Math.round(dataA.cpc), dataA.spend, dataA.quotes, dataA.conversions, (dataA.cvr * 100).toFixed(2), Math.round(dataA.cpa), dataA.adRevenue, dataA.roas.toFixed(1)],
        ['Creative B', dataB.title, dataB.media, dataB.impressions, dataB.clicks, (dataB.ctr * 100).toFixed(2), Math.round(dataB.cpc), dataB.spend, dataB.quotes, dataB.conversions, (dataB.cvr * 100).toFixed(2), Math.round(dataB.cpa), dataB.adRevenue, dataB.roas.toFixed(1)],
        ['차이 (A - B)', '—', '—', dataA.impressions - dataB.impressions, dataA.clicks - dataB.clicks, ((dataA.ctr - dataB.ctr) * 100).toFixed(2), Math.round(dataA.cpc - dataB.cpc), dataA.spend - dataB.spend, dataA.quotes - dataB.quotes, dataA.conversions - dataB.conversions, ((dataA.cvr - dataB.cvr) * 100).toFixed(2), Math.round(dataA.cpa - dataB.cpa), dataA.adRevenue - dataB.adRevenue, (dataA.roas - dataB.roas).toFixed(1)],
      ],
    });
    onNotify?.('소재 A/B 테스트 비교표를 엑셀(CSV)로 다운로드했습니다.');
  };

  // --- Sub-tab 2: 우수 소재 공통점 분석 (AI) 상태 ---
  const [commMedia, setCommMedia] = useState('all');
  const [commDevice, setCommDevice] = useState('all');
  const [commMinImp, setCommMinImp] = useState('');
  const [commMinClicks, setCommMinClicks] = useState('');
  const [commMinSpend, setCommMinSpend] = useState('');
  const [commSort, setCommSort] = useState('roas');
  const [selectedIds, setSelectedIds] = useState(['crt-01', 'crt-04', 'crt-05']);
  const [commReport, setCommReport] = useState(() =>
    buildCommonalityAiReport(
      CREATIVE_ITEMS.filter(c => ['crt-01', 'crt-04', 'crt-05'].includes(c.id)).map(c => computeCreativeMetrics(c))
    )
  );
  const [commAnalyzing, setCommAnalyzing] = useState(false);

  const topPerformers = useMemo(() => {
    const filtered = allCreatives.filter(c => {
      if (commMedia !== 'all' && c.media !== commMedia) return false;
      if (commDevice !== 'all' && c.device !== commDevice) return false;
      if (commMinImp && c.impressions < Number(commMinImp)) return false;
      if (commMinClicks && c.clicks < Number(commMinClicks)) return false;
      if (commMinSpend && c.spend < Number(commMinSpend)) return false;
      return true;
    });
    return [...filtered]
      .sort((a, b) => (b[commSort] || 0) - (a[commSort] || 0))
      .slice(0, 5);
  }, [allCreatives, commMedia, commDevice, commMinImp, commMinClicks, commMinSpend, commSort]);

  const toggleSelectTop = id => {
    setSelectedIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));
  };

  const handleRunCommonality = () => {
    const targets = topPerformers.filter(c => selectedIds.includes(c.id));
    if (!targets.length) {
      onNotify?.('공통점을 분석할 우수 소재를 최소 1개 이상 선택해 주세요.');
      return;
    }
    setCommAnalyzing(true);
    window.setTimeout(() => {
      setCommReport(buildCommonalityAiReport(targets));
      setCommAnalyzing(false);
      onNotify?.(`선택한 우수 소재 ${targets.length}건의 AI 공통점 분석을 완료했습니다.`);
    }, 350);
  };

  const renderDiffTd = (aVal, bVal, { isPp = false, isMoney = false, inverse = false } = {}) => {
    const diff = aVal - bVal;
    const positive = diff === 0 ? null : inverse ? diff < 0 : diff > 0;
    const cls = positive === null ? 'neutral' : positive ? 'positive' : 'negative';
    const sign = diff > 0 ? '▲ ' : diff < 0 ? '▼ ' : '';
    const abs = Math.abs(diff);
    const label = isPp
      ? `${sign}${abs.toFixed(2)}%p`
      : isMoney
        ? `${sign}${formatMoneyCompact(abs)}`
        : `${sign}${formatNumber(abs)}`;
    return (
      <td>
        <span className={`cr-diff-val ${cls}`}>{label}</span>
      </td>
    );
  };

  const metricBars =
    dataA && dataB
      ? [
          {
            label: 'CTR (클릭률)',
            aVal: dataA.ctr * 100,
            bVal: dataB.ctr * 100,
            aText: formatPercent(dataA.ctr, 2),
            bText: formatPercent(dataB.ctr, 2),
            winner: dataA.ctr >= dataB.ctr ? 'A' : 'B',
            diffText: `${Math.abs((dataA.ctr - dataB.ctr) * 100).toFixed(2)}%p`,
          },
          {
            label: '산출→가입 CVR',
            aVal: dataA.cvr * 100,
            bVal: dataB.cvr * 100,
            aText: formatPercent(dataA.cvr, 2),
            bText: formatPercent(dataB.cvr, 2),
            winner: dataA.cvr >= dataB.cvr ? 'A' : 'B',
            diffText: `${Math.abs((dataA.cvr - dataB.cvr) * 100).toFixed(2)}%p`,
          },
          {
            label: 'ROAS',
            aVal: dataA.roas,
            bVal: dataB.roas,
            aText: formatRoas(dataA.roas, 1),
            bText: formatRoas(dataB.roas, 1),
            winner: dataA.roas >= dataB.roas ? 'A' : 'B',
            diffText: `${Math.abs(dataA.roas - dataB.roas).toFixed(1)}%p`,
          },
          {
            label: '가입 CPA (낮을수록 우수)',
            aVal: dataA.cpa,
            bVal: dataB.cpa,
            aText: formatMoney(dataA.cpa),
            bText: formatMoney(dataB.cpa),
            winner: dataA.cpa <= dataB.cpa ? 'A' : 'B',
            diffText: formatMoney(Math.abs(dataA.cpa - dataB.cpa)),
          },
        ]
      : [];

  return (
    <div className="cr-view">
      {/* 서브 탭 내비게이션 (매일유업 제안 UI 규격의 깔끔한 세그먼트 헤더) */}
      <div className="cr-ab-subtab-bar">
        <div className="cr-segment cr-segment-lg" role="tablist" aria-label="소재 테스트 분석 모드">
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'ab-test'}
            className={subTab === 'ab-test' ? 'active' : ''}
            onClick={() => setSubTab('ab-test')}
          >
            <span className="material-symbols-outlined" aria-hidden="true">compare</span>
            소재 A/B 테스트 비교
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'commonality'}
            className={subTab === 'commonality' ? 'active' : ''}
            onClick={() => setSubTab('commonality')}
          >
            <span className="material-symbols-outlined" aria-hidden="true">auto_awesome</span>
            우수 소재 공통점 분석 (AI)
          </button>
        </div>

        {subTab === 'ab-test' && (
          <div className="cr-ab-presets">
            <span className="cr-ab-preset-label">추천 비교 조합:</span>
            {AB_PRESETS.map(p => (
              <button
                key={p.label}
                type="button"
                className={`cr-preset-chip${dataA?.id === p.a && dataB?.id === p.b ? ' active' : ''}`}
                onClick={() => applyPreset(p)}
              >
                {p.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ==================== TAB 1: 소재 A/B 테스트 비교 ==================== */}
      {subTab === 'ab-test' && (
        <>
          <section className="cr-panel cr-ab-control-panel">
            <div className="cr-ab-filter-grid">
              <div className="cr-ab-field">
                <label>매체 필터</label>
                <SingleSelect
                  label="매체"
                  value={abMedia}
                  onChange={setAbMedia}
                  options={[{ id: 'all', label: '전체 매체' }, ...MEDIA_LIST.map(m => ({ id: m, label: m }))]}
                />
              </div>
              <div className="cr-ab-field">
                <label>디바이스</label>
                <SingleSelect
                  label="디바이스"
                  value={abDevice}
                  onChange={setAbDevice}
                  options={[{ id: 'all', label: '전체 디바이스' }, ...DEVICE_LIST.map(d => ({ id: d, label: d }))]}
                />
              </div>
              <div className="cr-ab-field">
                <label className="is-a">
                  <span className="cr-ab-dot a" /> Creative A 선택
                </label>
                <SingleSelect
                  label="Creative A"
                  value={dataA?.id || ''}
                  onChange={val => {
                    setCreativeAId(val);
                    const nextA = abFilteredList.find(c => c.id === val);
                    if (nextA && dataB) setAbReport(buildAbAiReport(nextA, dataB));
                  }}
                  options={abFilteredList.map(c => ({ id: c.id, label: `[${c.media}] ${c.title}` }))}
                />
              </div>
              <div className="cr-ab-field">
                <label className="is-b">
                  <span className="cr-ab-dot b" /> Creative B 선택
                </label>
                <SingleSelect
                  label="Creative B"
                  value={dataB?.id || ''}
                  onChange={val => {
                    setCreativeBId(val);
                    const nextB = abFilteredList.find(c => c.id === val);
                    if (dataA && nextB) setAbReport(buildAbAiReport(dataA, nextB));
                  }}
                  options={abFilteredList.map(c => ({ id: c.id, label: `[${c.media}] ${c.title}` }))}
                />
              </div>
            </div>
          </section>

          {dataA && dataB ? (
            <>
              {/* 상단 3열 워크스페이스: Creative A + Creative B + AI 정밀 비교 패널 */}
              <div className="cr-ab-stage">
                {/* Creative A 카드 */}
                <article className="cr-ab-card is-a">
                  <div className="cr-ab-card-head">
                    <span className="cr-ab-badge a">Creative A</span>
                    <div className="cr-cell-flex">
                      <MediaLogo media={dataA.media} size={16} />
                      <span>{dataA.media} · {dataA.device}</span>
                    </div>
                  </div>
                  <div className="cr-ab-thumb">
                    <BrandCiVisual
                      productGroup={dataA.productGroup}
                      productLine={dataA.productLine}
                      format={dataA.format}
                      tags={dataA.tags}
                      image={dataA.image}
                      alt={dataA.title}
                      variantBadge="안 A"
                      compact
                    />
                  </div>
                  <h3 className="cr-ab-title">{dataA.title}</h3>
                  <div className="cr-ab-kpi-mini">
                    <div>
                      <small>ROAS</small>
                      <strong className={dataA.roas >= dataB.roas ? 'is-win' : ''}>{formatRoas(dataA.roas, 1)}</strong>
                    </div>
                    <div>
                      <small>CTR</small>
                      <strong className={dataA.ctr >= dataB.ctr ? 'is-win' : ''}>{formatPercent(dataA.ctr, 2)}</strong>
                    </div>
                    <div>
                      <small>CVR</small>
                      <strong className={dataA.cvr >= dataB.cvr ? 'is-win' : ''}>{formatPercent(dataA.cvr, 2)}</strong>
                    </div>
                    <div>
                      <small>가입 CPA</small>
                      <strong className={dataA.cpa <= dataB.cpa ? 'is-win' : ''}>{formatMoney(dataA.cpa)}</strong>
                    </div>
                  </div>
                </article>

                {/* Creative B 카드 */}
                <article className="cr-ab-card is-b">
                  <div className="cr-ab-card-head">
                    <span className="cr-ab-badge b">Creative B</span>
                    <div className="cr-cell-flex">
                      <MediaLogo media={dataB.media} size={16} />
                      <span>{dataB.media} · {dataB.device}</span>
                    </div>
                  </div>
                  <div className="cr-ab-thumb">
                    <BrandCiVisual
                      productGroup={dataB.productGroup}
                      productLine={dataB.productLine}
                      format={dataB.format}
                      tags={dataB.tags}
                      image={dataB.image}
                      alt={dataB.title}
                      variantBadge="안 B"
                      compact
                    />
                  </div>
                  <h3 className="cr-ab-title">{dataB.title}</h3>
                  <div className="cr-ab-kpi-mini">
                    <div>
                      <small>ROAS</small>
                      <strong className={dataB.roas > dataA.roas ? 'is-win' : ''}>{formatRoas(dataB.roas, 1)}</strong>
                    </div>
                    <div>
                      <small>CTR</small>
                      <strong className={dataB.ctr > dataA.ctr ? 'is-win' : ''}>{formatPercent(dataB.ctr, 2)}</strong>
                    </div>
                    <div>
                      <small>CVR</small>
                      <strong className={dataB.cvr > dataA.cvr ? 'is-win' : ''}>{formatPercent(dataB.cvr, 2)}</strong>
                    </div>
                    <div>
                      <small>가입 CPA</small>
                      <strong className={dataB.cpa < dataA.cpa ? 'is-win' : ''}>{formatMoney(dataB.cpa)}</strong>
                    </div>
                  </div>
                </article>

                {/* AI 소재 A/B 비교 요약 패널 */}
                <section className="cr-panel cr-ab-ai-box">
                  <div className="cr-panel-head">
                    <div className="cr-ai-head-title">
                      <span className="cr-ai-badge">
                        <span className="material-symbols-outlined" aria-hidden="true">auto_awesome</span>
                        AI A/B VERDICT
                      </span>
                      <h2>AI 소재 성과 비교 진단</h2>
                    </div>
                    <button
                      type="button"
                      className="cr-btn-ai compact"
                      onClick={handleRunAbAi}
                      disabled={abAnalyzing}
                    >
                      <span className="material-symbols-outlined" aria-hidden="true">refresh</span>
                      {abAnalyzing ? '분석 중...' : 'AI 재분석'}
                    </button>
                  </div>

                  {abReport && (
                    <div className="cr-ab-ai-body">
                      <p className="cr-ab-conclusion">{abReport.conclusion}</p>

                      <div className="cr-ab-metric-grid">
                        {metricBars.map(m => (
                          <div key={m.label} className="cr-ab-metric-card">
                            <div className="cr-ab-metric-top">
                              <span className="cr-ab-metric-name">{m.label}</span>
                              <span className={`cr-ab-win-pill ${m.winner === 'A' ? 'a' : 'b'}`}>
                                Creative {m.winner} 우세 · {m.diffText}
                              </span>
                            </div>
                            <div className="cr-ab-metric-vals">
                              <div className={`cr-ab-val-box${m.winner === 'A' ? ' win a' : ''}`}>
                                <small>Creative A</small>
                                <strong>{m.aText}</strong>
                              </div>
                              <span className="cr-ab-vs-sep" aria-hidden="true">vs</span>
                              <div className={`cr-ab-val-box${m.winner === 'B' ? ' win b' : ''}`}>
                                <small>Creative B</small>
                                <strong>{m.bText}</strong>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="cr-ab-next-box">
                        <strong>다음 테스트 제안</strong>
                        <p>{abReport.optimizationProposal}</p>
                      </div>

                      <div className="cr-ab-ai-foot">
                        <button
                          type="button"
                          className="cr-btn-ghost compact"
                          onClick={() => setShowFullAnalysis(v => !v)}
                        >
                          <span className="material-symbols-outlined" aria-hidden="true">
                            {showFullAnalysis ? 'expand_less' : 'expand_more'}
                          </span>
                          {showFullAnalysis ? '정밀 분석 접기' : '디자인·카피·이미지 인식 정밀 분석 보기'}
                        </button>
                        <button
                          type="button"
                          className="cr-btn-ai-inline"
                          onClick={() => onAskAi(`'${dataA.title}'와 '${dataB.title}' 소재의 A/B 테스트 결과와 후속 개선안을 상세히 설명해줘`)}
                        >
                          AI 챗으로 이어묻기 ↗
                        </button>
                      </div>
                    </div>
                  )}
                </section>
              </div>

              {/* 펼침형 전체 AI 정밀 분석 섹션 (한샘 구성안의 디자인/카피/이미지 인식/최적화 제안) */}
              {showFullAnalysis && abReport && (
                <section className="cr-panel cr-ai-panel">
                  <div className="cr-panel-head">
                    <div className="cr-ai-head-title">
                      <span className="cr-ai-badge">
                        <span className="material-symbols-outlined" aria-hidden="true">psychology</span>
                        DEEP CREATIVE ANALYSIS
                      </span>
                      <h2>AI 소재 정밀 분석 상세 리포트</h2>
                    </div>
                  </div>
                  <div className="cr-ab-deep-grid">
                    <div className="cr-ab-deep-card">
                      <h4>
                        <span className="material-symbols-outlined" aria-hidden="true">visibility</span>
                        인식한 소재 비주얼 요소
                      </h4>
                      <ul>
                        <li><strong>[Creative A]:</strong> {abReport.imageRecognitionA}</li>
                        <li><strong>[Creative B]:</strong> {abReport.imageRecognitionB}</li>
                      </ul>
                    </div>
                    <div className="cr-ab-deep-card">
                      <h4>
                        <span className="material-symbols-outlined" aria-hidden="true">palette</span>
                        디자인 및 레이아웃 비교
                      </h4>
                      <p>{abReport.designAnalysis}</p>
                    </div>
                    <div className="cr-ab-deep-card">
                      <h4>
                        <span className="material-symbols-outlined" aria-hidden="true">edit_note</span>
                        메시지 및 카피라이팅 분석
                      </h4>
                      <p>{abReport.copyAnalysis}</p>
                    </div>
                    <div className="cr-ab-deep-card accent">
                      <h4>
                        <span className="material-symbols-outlined" aria-hidden="true">lightbulb</span>
                        최적화 및 후속 C안 제안
                      </h4>
                      <p>{abReport.optimizationProposal}</p>
                    </div>
                  </div>
                </section>
              )}

              {/* 전체 지표 3행 비교 테이블 */}
              <section className="cr-panel">
                <div className="cr-panel-head">
                  <div>
                    <h2>소재 A/B 전체 지표 상세 비교표</h2>
                    <p>Creative A와 Creative B의 전 퍼널 지표 및 차이(A - B)</p>
                  </div>
                  <button type="button" className="cr-btn-export" onClick={handleExportAb}>
                    <span className="material-symbols-outlined" aria-hidden="true">download</span>
                    엑셀 다운로드
                  </button>
                </div>
                <div className="cr-table-scroll">
                  <table className="cr-table">
                    <thead>
                      <tr>
                        <th className="cr-text-left">소재 구분</th>
                        <th>노출</th>
                        <th>클릭</th>
                        <th>CTR</th>
                        <th>CPC</th>
                        <th>광고비</th>
                        <th>보험료산출</th>
                        <th>산출률</th>
                        <th>가입전환</th>
                        <th>산출→가입 CVR</th>
                        <th>가입 CPA</th>
                        <th>계약매출</th>
                        <th>ROAS</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="cr-text-left">
                          <span className="cr-ab-badge a">A</span> <strong>{dataA.productLine}</strong>
                        </td>
                        <td>{formatNumber(dataA.impressions)}</td>
                        <td>{formatNumber(dataA.clicks)}</td>
                        <td>{formatPercent(dataA.ctr, 2)}</td>
                        <td>{formatMoney(dataA.cpc)}</td>
                        <td>{formatMoneyCompact(dataA.spend)}</td>
                        <td>{formatNumber(dataA.quotes)}</td>
                        <td>{formatPercent(dataA.quoteRate, 1)}</td>
                        <td><strong>{formatNumber(dataA.conversions)}건</strong></td>
                        <td>{formatPercent(dataA.cvr, 2)}</td>
                        <td>{formatMoney(dataA.cpa)}</td>
                        <td><strong>{formatMoneyCompact(dataA.adRevenue)}</strong></td>
                        <td className="cr-accent-cell"><strong>{formatRoas(dataA.roas, 1)}</strong></td>
                      </tr>
                      <tr>
                        <td className="cr-text-left">
                          <span className="cr-ab-badge b">B</span> <strong>{dataB.productLine}</strong>
                        </td>
                        <td>{formatNumber(dataB.impressions)}</td>
                        <td>{formatNumber(dataB.clicks)}</td>
                        <td>{formatPercent(dataB.ctr, 2)}</td>
                        <td>{formatMoney(dataB.cpc)}</td>
                        <td>{formatMoneyCompact(dataB.spend)}</td>
                        <td>{formatNumber(dataB.quotes)}</td>
                        <td>{formatPercent(dataB.quoteRate, 1)}</td>
                        <td><strong>{formatNumber(dataB.conversions)}건</strong></td>
                        <td>{formatPercent(dataB.cvr, 2)}</td>
                        <td>{formatMoney(dataB.cpa)}</td>
                        <td><strong>{formatMoneyCompact(dataB.adRevenue)}</strong></td>
                        <td className="cr-accent-cell"><strong>{formatRoas(dataB.roas, 1)}</strong></td>
                      </tr>
                      <tr className="cr-row-diff">
                        <td className="cr-text-left"><strong>차이 (A - B)</strong></td>
                        {renderDiffTd(dataA.impressions, dataB.impressions)}
                        {renderDiffTd(dataA.clicks, dataB.clicks)}
                        {renderDiffTd(dataA.ctr * 100, dataB.ctr * 100, { isPp: true })}
                        {renderDiffTd(dataA.cpc, dataB.cpc, { isMoney: true, inverse: true })}
                        {renderDiffTd(dataA.spend, dataB.spend, { isMoney: true, inverse: true })}
                        {renderDiffTd(dataA.quotes, dataB.quotes)}
                        {renderDiffTd(dataA.quoteRate * 100, dataB.quoteRate * 100, { isPp: true })}
                        {renderDiffTd(dataA.conversions, dataB.conversions)}
                        {renderDiffTd(dataA.cvr * 100, dataB.cvr * 100, { isPp: true })}
                        {renderDiffTd(dataA.cpa, dataB.cpa, { isMoney: true, inverse: true })}
                        {renderDiffTd(dataA.adRevenue, dataB.adRevenue, { isMoney: true })}
                        {renderDiffTd(dataA.roas, dataB.roas, { isPp: true })}
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          ) : (
            <section className="cr-panel cr-empty-box">
              <p>선택한 필터 조건에 비교 가능한 소재가 2개 미만입니다. 매체 또는 디바이스 필터를 넓혀 주세요.</p>
            </section>
          )}
        </>
      )}

      {/* ==================== TAB 2: 우수 소재 공통점 분석 (AI) ==================== */}
      {subTab === 'commonality' && (
        <>
          <section className="cr-panel cr-ab-control-panel">
            <div className="cr-comm-filter-grid">
              <div className="cr-ab-field">
                <label>매체</label>
                <SingleSelect
                  label="매체"
                  value={commMedia}
                  onChange={setCommMedia}
                  options={[{ id: 'all', label: '전체 매체' }, ...MEDIA_LIST.map(m => ({ id: m, label: m }))]}
                />
              </div>
              <div className="cr-ab-field">
                <label>디바이스</label>
                <SingleSelect
                  label="디바이스"
                  value={commDevice}
                  onChange={setCommDevice}
                  options={[{ id: 'all', label: '전체 디바이스' }, ...DEVICE_LIST.map(d => ({ id: d, label: d }))]}
                />
              </div>
              <div className="cr-ab-field">
                <label>최소 노출수</label>
                <input
                  type="number"
                  className="cr-num-input"
                  value={commMinImp}
                  onChange={e => setCommMinImp(e.target.value)}
                  placeholder="예: 500000"
                />
              </div>
              <div className="cr-ab-field">
                <label>최소 클릭수</label>
                <input
                  type="number"
                  className="cr-num-input"
                  value={commMinClicks}
                  onChange={e => setCommMinClicks(e.target.value)}
                  placeholder="예: 10000"
                />
              </div>
              <div className="cr-ab-field">
                <label>최소 광고비(원)</label>
                <input
                  type="number"
                  className="cr-num-input"
                  value={commMinSpend}
                  onChange={e => setCommMinSpend(e.target.value)}
                  placeholder="예: 10000000"
                />
              </div>
              <div className="cr-ab-field">
                <label>우수 기준 정렬</label>
                <SingleSelect
                  label="우수 기준"
                  value={commSort}
                  onChange={setCommSort}
                  options={COMMONALITY_SORT_OPTIONS}
                />
              </div>
            </div>
          </section>

          <section className="cr-panel">
            <div className="cr-panel-head">
              <div>
                <h2>조건 만족 상위 우수 소재 ({topPerformers.length}개 / 최대 5개)</h2>
                <p>공통점을 추출할 소재를 체크 선택한 뒤 우측 [AI 공통점 분석 실행] 버튼을 누르세요.</p>
              </div>
              <div className="cr-panel-actions">
                <button
                  type="button"
                  className="cr-btn-ghost compact"
                  onClick={() => setSelectedIds(topPerformers.map(c => c.id))}
                >
                  전체 선택
                </button>
                <button
                  type="button"
                  className="cr-btn-ghost compact"
                  onClick={() => setSelectedIds([])}
                >
                  전체 해제
                </button>
                <button
                  type="button"
                  className="cr-btn-ai"
                  onClick={handleRunCommonality}
                  disabled={commAnalyzing || !selectedIds.length}
                >
                  <span className="material-symbols-outlined" aria-hidden="true">auto_awesome</span>
                  {commAnalyzing ? '분석 중...' : `AI 공통점 분석 실행 (${selectedIds.length}개)`}
                </button>
              </div>
            </div>

            <div className="cr-top5-grid">
              {topPerformers.map((item, idx) => {
                const checked = selectedIds.includes(item.id);
                return (
                  <article
                    key={item.id}
                    className={`cr-top5-card${checked ? ' selected' : ''}`}
                    onClick={() => toggleSelectTop(item.id)}
                  >
                    <div className="cr-top5-check-row">
                      <label className="cr-top5-check" onClick={e => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSelectTop(item.id)}
                        />
                        <span>TOP {idx + 1}</span>
                      </label>
                      <span className="cr-tag-pill">{item.format}</span>
                    </div>
                    <div className="cr-top5-thumb">
                      <BrandCiVisual
                        productGroup={item.productGroup}
                        productLine={item.productLine}
                        tags={item.tags}
                        image={item.image}
                        alt={item.title}
                        compact
                      />
                    </div>
                    <div className="cr-top5-body">
                      <div className="cr-cr-media-row">
                        <MediaLogo media={item.media} size={15} />
                        <span className="cr-cr-media-name">{item.media}</span>
                      </div>
                      <strong className="cr-top5-title" title={item.title}>{item.title}</strong>
                      <div className="cr-top5-metrics">
                        <span>ROAS <b>{formatRoas(item.roas, 0)}</b></span>
                        <span>CTR <b>{formatPercent(item.ctr, 2)}</b></span>
                        <span>CVR <b>{formatPercent(item.cvr, 1)}</b></span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {commReport && (
            <section className="cr-panel cr-ai-panel">
              <div className="cr-panel-head">
                <div className="cr-ai-head-title">
                  <span className="cr-ai-badge">
                    <span className="material-symbols-outlined" aria-hidden="true">auto_awesome</span>
                    AI COMMONALITY REPORT
                  </span>
                  <h2>AI 우수 소재 공통점 분석 리포트 (선택 {commReport.count}개 소재 기준)</h2>
                </div>
                <div className="cr-comm-summary-pills">
                  <span>평균 CTR <b>{formatPercent(commReport.avgCtr, 2)}</b></span>
                  <span>평균 CVR <b>{formatPercent(commReport.avgCvr, 2)}</b></span>
                  <span>평균 ROAS <b className="cr-accent-text">{formatRoas(commReport.avgRoas, 1)}</b></span>
                </div>
              </div>

              <div className="cr-ab-deep-grid">
                <div className="cr-ab-deep-card">
                  <h4>
                    <span className="material-symbols-outlined" aria-hidden="true">palette</span>
                    시각적 구성 및 디자인 공통점
                  </h4>
                  <p>{commReport.visualCommonalities}</p>
                </div>
                <div className="cr-ab-deep-card">
                  <h4>
                    <span className="material-symbols-outlined" aria-hidden="true">edit_note</span>
                    카피라이팅 및 USP 메시지 공통점
                  </h4>
                  <p>{commReport.messageCommonalities}</p>
                </div>
                <div className="cr-ab-deep-card">
                  <h4>
                    <span className="material-symbols-outlined" aria-hidden="true">insights</span>
                    핵심 성과 요인 분석
                  </h4>
                  <p>{commReport.performanceFactor}</p>
                </div>
                <div className="cr-ab-deep-card accent">
                  <h4>
                    <span className="material-symbols-outlined" aria-hidden="true">rocket_launch</span>
                    신규 소재 최적화 제작 제안
                  </h4>
                  <p>{commReport.recommendations}</p>
                </div>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
