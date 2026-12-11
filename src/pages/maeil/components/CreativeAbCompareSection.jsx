import { useEffect, useMemo, useState } from 'react';
import BrandCiVisual from './BrandCiVisual';
import MediaLogo from './MediaLogo';
import { SingleSelect } from './MultiSelectFilter';
import { MEDIA_LIST } from '../data/constants';
import { downloadTableExcel } from '../utils/exportExcel';
import {
  formatMoney,
  formatMoneyCompact,
  formatNumber,
  formatPercent,
  formatRoas,
} from '../utils/format';

const AB_PRESETS = [
  { label: '프로틴 검진결과 vs 골프 근력', a: 'cr01', b: 'cr02' },
  { label: '프로틴 Plus+ 영양제 vs 부모님', a: 'cr03', b: 'cr04' },
  { label: '프로핏 러닝 바닐라 vs 웨이트 모카', a: 'cr05', b: 'cr06' },
  { label: '프로핏 회의 간편한끼 vs 샐러드 탄단지', a: 'cr07', b: 'cr08' },
];

function buildAbAiReport(a, b) {
  const ctrWinner = (a.ctr || 0) >= (b.ctr || 0) ? 'A' : 'B';
  const cvrWinner = (a.cvr || 0) >= (b.cvr || 0) ? 'A' : 'B';
  const roasWinner = (a.roas || 0) >= (b.roas || 0) ? 'A' : 'B';
  const cpaWinner = (a.cpa || Infinity) <= (b.cpa || Infinity) ? 'A' : 'B';

  const winCtr = ctrWinner === 'A' ? a : b;
  const winCvr = cvrWinner === 'A' ? a : b;
  const winRoas = roasWinner === 'A' ? a : b;
  const loseRoas = roasWinner === 'A' ? b : a;
  const roasGap = Math.abs((a.roas || 0) - (b.roas || 0));

  return {
    summary: { ctrWinner, cvrWinner, roasWinner, cpaWinner },
    conclusion: `클릭 유도(CTR)는 소재 ${ctrWinner}, 구매 전환(CVR)은 소재 ${cvrWinner}, 최종 예산 효율(ROAS)은 소재 ${roasWinner}(+${roasGap.toFixed(1)}%p)가 우세합니다.`,
    visualAnalysisA: `${a.brand}(${a.brandLine}) · ${a.creativeFormat}(${a.creativeSpec}) 포맷에 '${a.imageType}' 비주얼과 '${a.usp}' USP를 조합했습니다. 태그(${(a.tags || []).join(' ')}) 중심으로 상품 핵심 혜택을 직관적으로 노출합니다.`,
    visualAnalysisB: `${b.brand}(${b.brandLine}) · ${b.creativeFormat}(${b.creativeSpec}) 포맷에 '${b.imageType}' 비주얼과 '${b.usp}' USP를 적용했습니다. 태그(${(b.tags || []).join(' ')})를 통해 타겟 공감도를 확보합니다.`,
    formatAnalysis: `초기 주목도(CTR)에서는 '${winCtr.creativeFormat} · ${winCtr.creativeSpec}' 규격의 소재 ${ctrWinner}(${formatPercent(winCtr.ctr, 2)})가 앞섰습니다. '${winCtr.imageType}' 구성이 피드 스크롤 구간에서 시선 정지율을 높이는 데 기여했습니다.`,
    uspAnalysis: `소재 A는 '${a.usp} / ${a.creativeType}' 전략, 소재 B는 '${b.usp} / ${b.creativeType}' 전략입니다. 클릭 이후 실제 구매 설득력(CVR)에서는 소재 ${cvrWinner}(${formatPercent(winCvr.cvr, 2)})의 '${winCvr.usp}' 소구가 더 높은 전환 효율을 기록했습니다.`,
    nextProposal: `ROAS 우세 소재인 소재 ${roasWinner}(${winRoas.brand} · ${winRoas.usp})에 예산을 우선 집중하되, 소재 ${roasWinner === 'A' ? 'B' : 'A'}(${loseRoas.usp} · ${loseRoas.imageType})의 강점을 결합한 하이브리드 C안('${winRoas.usp}' 핵심 수치 강조 + '${winCtr.creativeSpec}' 포맷 확장)을 후속 A/B 테스트로 투입하는 것을 권장합니다.`,
  };
}

export default function CreativeAbCompareSection({
  creatives,
  initialCreativeAId,
  periodLabel,
  compareLabel,
  filterSummary,
  onNotify,
  onAskAi,
}) {
  const [abMedia, setAbMedia] = useState('all');
  const [abBrand, setAbBrand] = useState('all');
  const [creativeAId, setCreativeAId] = useState(initialCreativeAId || creatives[0]?.id || 'cr01');
  const [creativeBId, setCreativeBId] = useState(creatives[1]?.id || 'cr02');
  const [pickerSlot, setPickerSlot] = useState(null); // 'A' | 'B' | null
  const [pickerQuery, setPickerQuery] = useState('');
  const [abAnalyzing, setAbAnalyzing] = useState(false);
  const [showFullAnalysis, setShowFullAnalysis] = useState(false);

  useEffect(() => {
    if (initialCreativeAId && initialCreativeAId !== creativeAId) {
      setCreativeAId(initialCreativeAId);
      if (initialCreativeAId === creativeBId) {
        const alt = creatives.find(c => c.id !== initialCreativeAId);
        if (alt) setCreativeBId(alt.id);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialCreativeAId]);

  const brandOptions = useMemo(() => {
    const uniqueBrands = [...new Set(creatives.map(c => c.brand))];
    return [{ id: 'all', label: '전체 브랜드' }, ...uniqueBrands.map(b => ({ id: b, label: b }))];
  }, [creatives]);

  const filteredList = useMemo(() => {
    return creatives.filter(c => {
      if (abMedia !== 'all' && c.media !== abMedia) return false;
      if (abBrand !== 'all' && c.brand !== abBrand) return false;
      return true;
    });
  }, [creatives, abMedia, abBrand]);

  const dataA = filteredList.find(c => c.id === creativeAId) || filteredList[0] || null;
  const dataB =
    filteredList.find(c => c.id === creativeBId && c.id !== dataA?.id) ||
    filteredList.find(c => c.id !== dataA?.id) ||
    null;

  const abReport = useMemo(() => {
    if (!dataA || !dataB) return null;
    return buildAbAiReport(dataA, dataB);
  }, [dataA, dataB]);

  const pickerCandidates = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    return creatives.filter(c => {
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.brand.toLowerCase().includes(q) ||
        c.brandLine.toLowerCase().includes(q) ||
        c.media.toLowerCase().includes(q) ||
        c.usp.toLowerCase().includes(q)
      );
    });
  }, [creatives, pickerQuery]);

  const applyPreset = preset => {
    setAbMedia('all');
    setAbBrand('all');
    setCreativeAId(preset.a);
    setCreativeBId(preset.b);
    onNotify?.(`추천 비교 조합 '${preset.label}'을 적용했습니다.`);
  };

  const handleSwapAB = () => {
    if (!dataA || !dataB) return;
    setCreativeAId(dataB.id);
    setCreativeBId(dataA.id);
    onNotify?.('소재 A와 소재 B를 서로 맞바꾸었습니다.');
  };

  const handleSelectSlotCreative = (slot, id) => {
    if (slot === 'A') {
      if (id === dataB?.id && dataA) {
        setCreativeBId(dataA.id);
      }
      setCreativeAId(id);
      onNotify?.('소재 A를 변경했습니다.');
    } else {
      if (id === dataA?.id && dataB) {
        setCreativeAId(dataB.id);
      }
      setCreativeBId(id);
      onNotify?.('소재 B를 변경했습니다.');
    }
    setAbMedia('all');
    setAbBrand('all');
    setPickerSlot(null);
    setPickerQuery('');
  };

  const handleRunAbAi = () => {
    if (!dataA || !dataB) return;
    setAbAnalyzing(true);
    window.setTimeout(() => {
      setAbAnalyzing(false);
      onNotify?.('AI 소재 A/B 정밀 비교 분석이 갱신되었습니다.');
    }, 320);
  };

  const metricBars =
    dataA && dataB
      ? [
          {
            label: 'ROAS (높을수록 우수)',
            aText: formatRoas(dataA.roas, 1),
            bText: formatRoas(dataB.roas, 1),
            winner: (dataA.roas || 0) >= (dataB.roas || 0) ? 'A' : 'B',
            diffText: `${Math.abs((dataA.roas || 0) - (dataB.roas || 0)).toFixed(1)}%p`,
          },
          {
            label: 'CTR (높을수록 우수)',
            aText: formatPercent(dataA.ctr, 2),
            bText: formatPercent(dataB.ctr, 2),
            winner: (dataA.ctr || 0) >= (dataB.ctr || 0) ? 'A' : 'B',
            diffText: `${(Math.abs((dataA.ctr || 0) - (dataB.ctr || 0)) * 100).toFixed(2)}%p`,
          },
          {
            label: 'CVR (높을수록 우수)',
            aText: formatPercent(dataA.cvr, 2),
            bText: formatPercent(dataB.cvr, 2),
            winner: (dataA.cvr || 0) >= (dataB.cvr || 0) ? 'A' : 'B',
            diffText: `${(Math.abs((dataA.cvr || 0) - (dataB.cvr || 0)) * 100).toFixed(2)}%p`,
          },
          {
            label: 'CPA (낮을수록 우수)',
            aText: formatMoney(dataA.cpa),
            bText: formatMoney(dataB.cpa),
            winner: (dataA.cpa || Infinity) <= (dataB.cpa || Infinity) ? 'A' : 'B',
            diffText: formatMoney(Math.abs((dataA.cpa || 0) - (dataB.cpa || 0))),
          },
        ]
      : [];

  const compareTableRows =
    dataA && dataB
      ? [
          {
            label: '광고비',
            aText: formatMoney(dataA.spend),
            bText: formatMoney(dataB.spend),
            diffText: formatMoney(Math.abs(dataA.spend - dataB.spend)),
            winner: dataA.spend <= dataB.spend ? 'A' : 'B',
            note: '낮은 집행비',
          },
          {
            label: '노출수',
            aText: formatNumber(dataA.impressions),
            bText: formatNumber(dataB.impressions),
            diffText: formatNumber(Math.abs(dataA.impressions - dataB.impressions)),
            winner: dataA.impressions >= dataB.impressions ? 'A' : 'B',
            note: '높은 노출',
          },
          {
            label: '클릭수',
            aText: formatNumber(dataA.clicks),
            bText: formatNumber(dataB.clicks),
            diffText: formatNumber(Math.abs(dataA.clicks - dataB.clicks)),
            winner: dataA.clicks >= dataB.clicks ? 'A' : 'B',
            note: '높은 클릭',
          },
          {
            label: 'CTR',
            aText: formatPercent(dataA.ctr, 2),
            bText: formatPercent(dataB.ctr, 2),
            diffText: `${(Math.abs((dataA.ctr || 0) - (dataB.ctr || 0)) * 100).toFixed(2)}%p`,
            winner: (dataA.ctr || 0) >= (dataB.ctr || 0) ? 'A' : 'B',
            note: '높을수록 우수',
          },
          {
            label: 'CPC',
            aText: formatMoney(dataA.cpc),
            bText: formatMoney(dataB.cpc),
            diffText: formatMoney(Math.abs((dataA.cpc || 0) - (dataB.cpc || 0))),
            winner: (dataA.cpc || Infinity) <= (dataB.cpc || Infinity) ? 'A' : 'B',
            note: '낮을수록 우수',
          },
          {
            label: '구매전환수',
            aText: `${formatNumber(dataA.conversions)}건`,
            bText: `${formatNumber(dataB.conversions)}건`,
            diffText: `${formatNumber(Math.abs(dataA.conversions - dataB.conversions))}건`,
            winner: dataA.conversions >= dataB.conversions ? 'A' : 'B',
            note: '높을수록 우수',
          },
          {
            label: 'CVR',
            aText: formatPercent(dataA.cvr, 2),
            bText: formatPercent(dataB.cvr, 2),
            diffText: `${(Math.abs((dataA.cvr || 0) - (dataB.cvr || 0)) * 100).toFixed(2)}%p`,
            winner: (dataA.cvr || 0) >= (dataB.cvr || 0) ? 'A' : 'B',
            note: '높을수록 우수',
          },
          {
            label: 'CPA',
            aText: formatMoney(dataA.cpa),
            bText: formatMoney(dataB.cpa),
            diffText: formatMoney(Math.abs((dataA.cpa || 0) - (dataB.cpa || 0))),
            winner: (dataA.cpa || Infinity) <= (dataB.cpa || Infinity) ? 'A' : 'B',
            note: '낮을수록 우수',
          },
          {
            label: '광고매출',
            aText: formatMoney(dataA.adRevenue),
            bText: formatMoney(dataB.adRevenue),
            diffText: formatMoney(Math.abs(dataA.adRevenue - dataB.adRevenue)),
            winner: dataA.adRevenue >= dataB.adRevenue ? 'A' : 'B',
            note: '높을수록 우수',
          },
          {
            label: 'ROAS',
            aText: formatRoas(dataA.roas, 1),
            bText: formatRoas(dataB.roas, 1),
            diffText: `${Math.abs((dataA.roas || 0) - (dataB.roas || 0)).toFixed(1)}%p`,
            winner: (dataA.roas || 0) >= (dataB.roas || 0) ? 'A' : 'B',
            note: '높을수록 우수',
          },
        ]
      : [];

  const handleExportAbTable = () => {
    if (!dataA || !dataB) return;
    downloadTableExcel({
      filename: 'maeil_creative_ab_compare',
      title: '소재 A/B 성과 비교 리포트',
      periodLabel,
      compareLabel,
      filterSummary,
      headers: ['지표', `소재 A (${dataA.title})`, `소재 B (${dataB.title})`, '차이', '우세 소재'],
      rows: compareTableRows.map(r => [r.label, r.aText, r.bText, r.diffText, `소재 ${r.winner}`]),
    });
    onNotify?.('소재 A/B 성과 비교표를 엑셀(CSV)로 다운로드했습니다.');
  };

  return (
    <div className="ml-view">
      {/* 추천 비교 조합 & 소재 변경 컨트롤 바 */}
      <section className="ml-panel ml-ab-control-panel">
        <div className="ml-ab-top-bar">
          <div className="ml-ab-presets">
            <span className="ml-ab-preset-label">추천 A/B 조합:</span>
            {AB_PRESETS.map(p => (
              <button
                key={p.label}
                type="button"
                className={`ml-preset-chip${dataA?.id === p.a && dataB?.id === p.b ? ' active' : ''}`}
                onClick={() => applyPreset(p)}
              >
                {p.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="ml-btn-ghost compact"
            onClick={handleSwapAB}
            disabled={!dataA || !dataB}
          >
            <span className="material-symbols-outlined" aria-hidden="true">swap_horiz</span>
            A ↔ B 맞바꾸기
          </button>
        </div>

        <div className="ml-ab-filter-grid">
          <div className="ml-ab-field">
            <label>매체 필터</label>
            <SingleSelect
              label="매체"
              value={abMedia}
              onChange={setAbMedia}
              options={[{ id: 'all', label: '전체 매체' }, ...MEDIA_LIST.map(m => ({ id: m, label: m }))]}
            />
          </div>
          <div className="ml-ab-field">
            <label>브랜드 필터</label>
            <SingleSelect
              label="브랜드"
              value={abBrand}
              onChange={setAbBrand}
              options={brandOptions}
            />
          </div>
          <div className="ml-ab-field">
            <label className="is-a">
              <span className="ml-ab-dot a" /> 소재 A 선택
            </label>
            <SingleSelect
              label="소재 A"
              value={dataA?.id || ''}
              onChange={val => setCreativeAId(val)}
              options={filteredList.map(c => ({ id: c.id, label: `[${c.brand}] ${c.title}` }))}
            />
          </div>
          <div className="ml-ab-field">
            <label className="is-b">
              <span className="ml-ab-dot b" /> 소재 B 선택
            </label>
            <SingleSelect
              label="소재 B"
              value={dataB?.id || ''}
              onChange={val => setCreativeBId(val)}
              options={filteredList.map(c => ({ id: c.id, label: `[${c.brand}] ${c.title}` }))}
            />
          </div>
        </div>
      </section>

      {dataA && dataB ? (
        <>
          {/* 3열 A/B 비교 스테이지: 소재 A + 소재 B + AI A/B 성과 비교 진단 */}
          <div className="ml-ab-stage">
            {[
              { slot: 'A', data: dataA, other: dataB, cls: 'is-a', badgeCls: 'a' },
              { slot: 'B', data: dataB, other: dataA, cls: 'is-b', badgeCls: 'b' },
            ].map(({ slot, data, other, cls, badgeCls }) => (
              <article key={slot} className={`ml-ab-card ${cls}`}>
                <div className="ml-ab-card-head">
                  <span className={`ml-ab-badge ${badgeCls}`}>소재 {slot}</span>
                  <button
                    type="button"
                    className="ml-ab-change-btn"
                    onClick={() => {
                      setPickerSlot(slot);
                      setPickerQuery('');
                    }}
                  >
                    <span className="material-symbols-outlined" aria-hidden="true">cached</span>
                    소재 변경
                  </button>
                </div>

                <div className="ml-ab-media-line">
                  <MediaLogo media={data.media} size={16} />
                  <span>{data.media}</span>
                  <span className="ml-ab-spec-tag">{data.creativeFormat} · {data.creativeSpec}</span>
                </div>

                <div className="ml-ab-thumb">
                  <BrandCiVisual
                    brand={data.brand}
                    brandLine={data.brandLine}
                    format={`${data.creativeFormat} · ${data.creativeSpec}`}
                    tags={data.tags}
                    image={data.imageType === '이미지없음' ? null : data.image}
                    alt={data.title}
                    compact
                    cleanPhoto
                  />
                </div>

                <h3 className="ml-ab-title" title={data.title}>{data.title}</h3>

                <div className="ml-ab-attr-chips">
                  <span className="ml-cr-attr-chip brand">
                    {data.brand} · {data.brandLine !== '미분류(미등록 브랜드)' ? data.brandLine : '미분류'}
                  </span>
                  <span className="ml-cr-attr-chip primary">USP · {data.usp}</span>
                  <span className="ml-cr-attr-chip teal">{data.creativeType}</span>
                  <span className="ml-cr-attr-chip">{data.imageType}</span>
                </div>

                <div className="ml-ab-kpi-mini">
                  <div>
                    <small>ROAS</small>
                    <strong className={(data.roas || 0) >= (other.roas || 0) ? 'is-win' : ''}>
                      {formatRoas(data.roas, 1)}
                    </strong>
                  </div>
                  <div>
                    <small>CTR</small>
                    <strong className={(data.ctr || 0) >= (other.ctr || 0) ? 'is-win' : ''}>
                      {formatPercent(data.ctr, 2)}
                    </strong>
                  </div>
                  <div>
                    <small>CVR</small>
                    <strong className={(data.cvr || 0) >= (other.cvr || 0) ? 'is-win' : ''}>
                      {formatPercent(data.cvr, 2)}
                    </strong>
                  </div>
                  <div>
                    <small>CPA</small>
                    <strong className={(data.cpa || Infinity) <= (other.cpa || Infinity) ? 'is-win' : ''}>
                      {formatMoney(data.cpa)}
                    </strong>
                  </div>
                </div>
              </article>
            ))}

            {/* AI 소재 A/B 비교 요약 패널 */}
            <section className="ml-panel ml-ab-ai-box">
              <div className="ml-panel-head">
                <div className="ml-ai-head-title">
                  <span className="ml-ai-badge">
                    <span className="material-symbols-outlined" aria-hidden="true">auto_awesome</span>
                    AI A/B VERDICT
                  </span>
                  <h2>AI A/B 소재 성과 비교 진단</h2>
                </div>
                <button
                  type="button"
                  className="ml-btn-ai-inline"
                  onClick={handleRunAbAi}
                  disabled={abAnalyzing}
                >
                  <span className="material-symbols-outlined" aria-hidden="true">refresh</span>
                  {abAnalyzing ? '분석 중...' : 'AI 재분석'}
                </button>
              </div>

              {abReport && (
                <div className="ml-ab-ai-body">
                  <p className="ml-ab-conclusion">{abReport.conclusion}</p>

                  <div className="ml-ab-metric-grid">
                    {metricBars.map(m => (
                      <div key={m.label} className="ml-ab-metric-card">
                        <div className="ml-ab-metric-top">
                          <span className="ml-ab-metric-name">{m.label}</span>
                          <span className={`ml-ab-win-pill ${m.winner === 'A' ? 'a' : 'b'}`}>
                            소재 {m.winner} 우세 · {m.diffText}
                          </span>
                        </div>
                        <div className="ml-ab-metric-vals">
                          <div className={`ml-ab-val-box${m.winner === 'A' ? ' win a' : ''}`}>
                            <small>소재 A</small>
                            <strong>{m.aText}</strong>
                          </div>
                          <span className="ml-ab-vs-sep" aria-hidden="true">vs</span>
                          <div className={`ml-ab-val-box${m.winner === 'B' ? ' win b' : ''}`}>
                            <small>소재 B</small>
                            <strong>{m.bText}</strong>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="ml-ab-next-box">
                    <strong>후속 A/B 테스트 제안</strong>
                    <p>{abReport.nextProposal}</p>
                  </div>

                  <div className="ml-ab-ai-foot">
                    <button
                      type="button"
                      className="ml-btn-ghost compact"
                      onClick={() => setShowFullAnalysis(v => !v)}
                    >
                      <span className="material-symbols-outlined" aria-hidden="true">
                        {showFullAnalysis ? 'expand_less' : 'expand_more'}
                      </span>
                      {showFullAnalysis ? '정밀 분석 접기' : '비주얼·USP·포맷 정밀 분석 보기'}
                    </button>
                    {onAskAi && (
                      <button
                        type="button"
                        className="ml-btn-ai-inline"
                        onClick={() =>
                          onAskAi(`'${dataA.title}'와 '${dataB.title}' 소재의 A/B 비교 결과와 후속 개선안을 상세히 설명해줘`)
                        }
                      >
                        <span className="material-symbols-outlined" aria-hidden="true">chat</span>
                        AI 챗으로 이어묻기
                      </button>
                    )}
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* 펼침형 AI 정밀 분석 상세 리포트 */}
          {showFullAnalysis && abReport && (
            <section className="ml-panel ml-ai-panel">
              <div className="ml-panel-head">
                <div className="ml-ai-head-title">
                  <span className="ml-ai-badge">
                    <span className="material-symbols-outlined" aria-hidden="true">psychology</span>
                    DEEP CREATIVE ANALYSIS
                  </span>
                  <h2>AI 소재 A/B 정밀 분석 상세</h2>
                </div>
              </div>
              <div className="ml-ab-deep-grid">
                <div className="ml-ab-deep-card">
                  <h4>
                    <span className="material-symbols-outlined" aria-hidden="true">visibility</span>
                    소재 비주얼 및 속성 구성
                  </h4>
                  <ul>
                    <li><strong>[소재 A]</strong> {abReport.visualAnalysisA}</li>
                    <li><strong>[소재 B]</strong> {abReport.visualAnalysisB}</li>
                  </ul>
                </div>
                <div className="ml-ab-deep-card">
                  <h4>
                    <span className="material-symbols-outlined" aria-hidden="true">aspect_ratio</span>
                    소재 포맷·규격 주목도 비교
                  </h4>
                  <p>{abReport.formatAnalysis}</p>
                </div>
                <div className="ml-ab-deep-card">
                  <h4>
                    <span className="material-symbols-outlined" aria-hidden="true">campaign</span>
                    USP 및 소재구분 전환 설득력
                  </h4>
                  <p>{abReport.uspAnalysis}</p>
                </div>
                <div className="ml-ab-deep-card accent">
                  <h4>
                    <span className="material-symbols-outlined" aria-hidden="true">lightbulb</span>
                    최적화 및 후속 C안 제안
                  </h4>
                  <p>{abReport.nextProposal}</p>
                </div>
              </div>
            </section>
          )}

          {/* 전체 지표 A vs B 비교 테이블 */}
          <section className="ml-panel">
            <div className="ml-panel-head">
              <div>
                <h2>소재 A vs B 전체 성과 지표 비교표</h2>
                <p>선택한 두 소재의 노출·클릭·전환·광고매출·효율 10대 지표 1:1 대조</p>
              </div>
              <div className="ml-panel-actions">
                <span className="ml-pill">조회기간: {periodLabel}</span>
                <button type="button" className="ml-btn-export" onClick={handleExportAbTable}>
                  <span className="material-symbols-outlined" aria-hidden="true">download</span>
                  엑셀 다운로드
                </button>
              </div>
            </div>
            <div className="ml-table-scroll">
              <table className="ml-table">
                <thead>
                  <tr>
                    <th className="ml-text-left">지표</th>
                    <th>소재 A ({dataA.brand})</th>
                    <th>소재 B ({dataB.brand})</th>
                    <th>격차</th>
                    <th>우세 소재</th>
                  </tr>
                </thead>
                <tbody>
                  {compareTableRows.map(row => (
                    <tr key={row.label}>
                      <td className="ml-text-left">
                        <strong>{row.label}</strong>
                        <small className="ml-ab-row-note"> · {row.note}</small>
                      </td>
                      <td className={row.winner === 'A' ? 'ml-ab-win-cell-a' : ''}>
                        <strong>{row.aText}</strong>
                      </td>
                      <td className={row.winner === 'B' ? 'ml-ab-win-cell-b' : ''}>
                        <strong>{row.bText}</strong>
                      </td>
                      <td>{row.diffText}</td>
                      <td>
                        <span className={`ml-ab-win-pill ${row.winner === 'A' ? 'a' : 'b'}`}>
                          소재 {row.winner}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : (
        <section className="ml-panel ml-ab-empty">
          <p>현재 매체·브랜드 필터 조건에 비교 가능한 소재가 2개 미만입니다. 필터를 완화해 주세요.</p>
          <button
            type="button"
            className="ml-btn-ghost"
            onClick={() => {
              setAbMedia('all');
              setAbBrand('all');
            }}
          >
            필터 초기화
          </button>
        </section>
      )}

      {/* 소재 변경 모달 */}
      {pickerSlot && (
        <div
          className="ml-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`소재 ${pickerSlot} 변경`}
          onClick={() => setPickerSlot(null)}
        >
          <div className="ml-ab-picker-modal" onClick={e => e.stopPropagation()}>
            <div className="ml-ab-picker-head">
              <div>
                <span className={`ml-ab-badge ${pickerSlot === 'A' ? 'a' : 'b'}`}>소재 {pickerSlot} 변경</span>
                <h3>비교할 광고 소재를 선택하세요</h3>
              </div>
              <button
                type="button"
                className="ml-back-close"
                onClick={() => setPickerSlot(null)}
                aria-label="소재 선택 닫기"
              >
                ×
              </button>
            </div>

            <div className="ml-ab-picker-search">
              <span className="material-symbols-outlined" aria-hidden="true">search</span>
              <input
                type="text"
                value={pickerQuery}
                onChange={e => setPickerQuery(e.target.value)}
                placeholder="소재명, 브랜드, 매체, USP로 검색..."
                autoFocus
              />
              <span className="ml-pill">{pickerCandidates.length}개 소재</span>
            </div>

            <div className="ml-ab-picker-grid">
              {pickerCandidates.map(item => {
                const isSelectedA = dataA?.id === item.id;
                const isSelectedB = dataB?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`ml-ab-picker-item${isSelectedA ? ' is-a' : ''}${isSelectedB ? ' is-b' : ''}`}
                    onClick={() => handleSelectSlotCreative(pickerSlot, item.id)}
                  >
                    <div className="ml-ab-picker-thumb">
                      <BrandCiVisual
                        brand={item.brand}
                        brandLine={item.brandLine}
                        format={`${item.creativeFormat} · ${item.creativeSpec}`}
                        image={item.imageType === '이미지없음' ? null : item.image}
                        alt={item.title}
                        compact
                        cleanPhoto
                      />
                    </div>
                    <div className="ml-ab-picker-info">
                      <div className="ml-ab-picker-meta">
                        <span>{item.media}</span>
                        <span>USP · {item.usp}</span>
                        {isSelectedA && <span className="ml-ab-badge a">현재 A</span>}
                        {isSelectedB && <span className="ml-ab-badge b">현재 B</span>}
                      </div>
                      <strong>{item.title}</strong>
                      <div className="ml-ab-picker-stats">
                        <span>ROAS <b>{formatRoas(item.roas, 1)}</b></span>
                        <span>CTR <b>{formatPercent(item.ctr, 2)}</b></span>
                        <span>광고비 <b>{formatMoneyCompact(item.spend)}</b></span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
