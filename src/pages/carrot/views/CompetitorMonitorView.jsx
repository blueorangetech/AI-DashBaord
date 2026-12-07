import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { SingleSelect } from '../components/MultiSelectFilter';
import MediaLogo from '../components/MediaLogo';
import AiInsightCard from '../components/AiInsightCard';
import {
  CollectionStatusStrip,
  CompetitorCiVisual,
  TargetManagerModal,
} from '../components/MonitoringCommon';
import {
  INITIAL_COMPETITOR_TARGETS,
  COMPETITOR_SPEND_DATA,
  COMPETITOR_MIX_TREND,
  COMPETITOR_CREATIVES,
  COMPETITOR_APPEALS,
  COMPETITOR_PROMOTIONS,
} from '../data/monitoringData';
import { downloadTableExcel } from '../utils/exportExcel';
import {
  calcGrowthRate,
  formatMoneyCompact,
  formatSignedPercent,
} from '../utils/format';

const MONTHS = ['6월', '7월', '8월', '9월', '10월', '11월'];
const MIX_CHANNELS = [
  { key: '네이버검색', color: '#03C75A' },
  { key: '네이버DA', color: '#0D9488' },
  { key: 'META', color: '#0064E1' },
  { key: '카카오', color: '#EAB308' },
  { key: '유튜브', color: '#DC2626' },
];

export default function CompetitorMonitorView({ onNotify, onAskAi }) {
  const [targets, setTargets] = useState(INITIAL_COMPETITOR_TARGETS);
  const [targetModalOpen, setTargetModalOpen] = useState(false);

  const [competitorFilter, setCompetitorFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [mediaFilter, setMediaFilter] = useState('all');
  const [periodFilter, setPeriodFilter] = useState('2026-11');
  const [compareFilter, setCompareFilter] = useState('mom');
  const [mixTab, setMixTab] = useState('compare');
  const [creativeStatus, setCreativeStatus] = useState('all');
  const [promoView, setPromoView] = useState('calendar');

  const activeCompetitors = useMemo(
    () => targets.filter(t => t.active).map(t => t.competitor),
    [targets]
  );

  const filteredSpend = useMemo(
    () =>
      COMPETITOR_SPEND_DATA.filter(row => {
        if (!row.isSelf && !activeCompetitors.includes(row.competitor)) return false;
        if (competitorFilter !== 'all' && !row.isSelf && row.competitor !== competitorFilter) return false;
        if (categoryFilter !== 'all' && !row.isSelf && !row.category.includes(categoryFilter)) return false;
        return true;
      }),
    [activeCompetitors, competitorFilter, categoryFilter]
  );

  const filteredCreatives = useMemo(
    () =>
      COMPETITOR_CREATIVES.filter(c => {
        if (!activeCompetitors.includes(c.competitor)) return false;
        if (competitorFilter !== 'all' && c.competitor !== competitorFilter) return false;
        if (categoryFilter !== 'all' && !c.category.includes(categoryFilter)) return false;
        if (mediaFilter !== 'all' && c.media !== mediaFilter) return false;
        if (creativeStatus !== 'all' && c.status !== creativeStatus) return false;
        return true;
      }),
    [activeCompetitors, competitorFilter, categoryFilter, mediaFilter, creativeStatus]
  );

  const kpis = useMemo(() => {
    const onlyComp = filteredSpend.filter(r => !r.isSelf);
    const totalCreatives = onlyComp.reduce((s, r) => s + r.uniqueCreatives, 0);
    const prevCreatives = onlyComp.reduce((s, r) => s + r.prevUniqueCreatives, 0);
    const totalEstSpend = onlyComp.reduce((s, r) => s + r.estSpend, 0);
    const prevEstSpend = onlyComp.reduce((s, r) => s + r.prevEstSpend, 0);
    const maxMedia = Math.max(0, ...onlyComp.map(r => r.observedMedia));
    return {
      compCount: onlyComp.length,
      maxMedia,
      totalCreatives,
      creativesDiff: totalCreatives - prevCreatives,
      totalEstSpend,
      spendGrowth: calcGrowthRate(totalEstSpend, prevEstSpend),
      newCreatives: filteredCreatives.filter(c => c.status === '신규').length,
    };
  }, [filteredSpend, filteredCreatives]);

  const spendBarData = useMemo(
    () =>
      filteredSpend.map(r => ({
        name: r.isSelf ? '한화·캐롯(추정)' : r.competitor.replace(' 다이렉트', ''),
        당기: Math.round(r.estSpend / 10000),
        비교기: Math.round(r.prevEstSpend / 10000),
      })),
    [filteredSpend]
  );

  const spendTrendData = useMemo(
    () =>
      MONTHS.map((m, idx) => {
        const entry = { month: m };
        filteredSpend.slice(0, 5).forEach(r => {
          const label = r.isSelf ? '한화·캐롯(추정)' : r.competitor.replace(' 다이렉트', '');
          entry[label] = r.monthly[idx];
        });
        return entry;
      }),
    [filteredSpend]
  );

  const trendKeys = useMemo(
    () => filteredSpend.slice(0, 5).map(r => (r.isSelf ? '한화·캐롯(추정)' : r.competitor.replace(' 다이렉트', ''))),
    [filteredSpend]
  );
  const trendColors = ['#FF5A1F', '#005BAC', '#00843D', '#E65300', '#B45309'];

  const handleExportSpend = () => {
    downloadTableExcel({
      filename: 'carrot_competitor_estimated_spend',
      title: '다이렉트 손해보험 경쟁사별 추정 광고비 및 매체 믹스',
      periodLabel: periodFilter,
      compareLabel: compareFilter === 'mom' ? '전월 동기' : '전년 동기',
      source: '외부 추정 원천 샘플 (자사·경쟁사 동일 기준)',
      headers: ['구분', '관측 매체 수', '고유 소재 수', '당기 추정 광고비(원)', '비교기 추정 광고비(원)', '증감률(%)', '네이버검색(%)', 'META(%)'],
      rows: filteredSpend.map(r => [
        r.competitor,
        r.observedMedia,
        r.uniqueCreatives,
        r.estSpend,
        r.prevEstSpend,
        formatSignedPercent(calcGrowthRate(r.estSpend, r.prevEstSpend)),
        r.mix.네이버검색,
        r.mix.META,
      ]),
    });
    onNotify?.('경쟁사별 추정 광고비 표를 엑셀(CSV)로 다운로드했습니다.');
  };

  return (
    <div className="cr-view">
      <CollectionStatusStrip />

      <section className="cr-filter-bar" aria-label="경쟁사 모니터링 필터">
        <div className="cr-filter-top">
          <div className="cr-period-group">
            <SingleSelect
              compact
              label="경쟁사 선택"
              value={competitorFilter}
              onChange={setCompetitorFilter}
              options={[
                { id: 'all', label: '전체 경쟁사' },
                ...activeCompetitors.map(c => ({ id: c, label: c })),
              ]}
            />
            <SingleSelect
              compact
              label="보험 카테고리"
              value={categoryFilter}
              onChange={setCategoryFilter}
              options={[
                { id: 'all', label: '전체 카테고리' },
                { id: '자동차', label: '자동차보험' },
                { id: '운전자', label: '운전자보험' },
                { id: '해외여행', label: '해외여행보험' },
                { id: '펫보험', label: '펫보험' },
              ]}
            />
            <SingleSelect
              compact
              label="매체 선택"
              value={mediaFilter}
              onChange={setMediaFilter}
              options={[
                { id: 'all', label: '전체 매체' },
                { id: 'META', label: 'META' },
                { id: '네이버브랜드검색', label: '네이버브랜드검색' },
                { id: '네이버GFA', label: '네이버GFA' },
                { id: '카카오모먼트', label: '카카오모먼트' },
                { id: '유튜브', label: '유튜브' },
              ]}
            />
            <SingleSelect
              compact
              label="조회기간"
              value={periodFilter}
              onChange={setPeriodFilter}
              options={[
                { id: '2026-11', label: '2026년 11월 (월 단위)' },
                { id: '2026-10', label: '2026년 10월 (월 단위)' },
              ]}
            />
            <SingleSelect
              compact
              label="비교기간"
              value={compareFilter}
              onChange={setCompareFilter}
              options={[
                { id: 'mom', label: '전월 동기간' },
                { id: 'yoy', label: '전년 동기간' },
              ]}
            />
          </div>

          <div className="cr-filter-right-actions">
            <button type="button" className="cr-btn-ghost" onClick={() => setTargetModalOpen(true)}>
              <span className="material-symbols-outlined" aria-hidden="true">settings</span>
              경쟁사 등록·관리 ({activeCompetitors.length}개사)
            </button>
            <button
              type="button"
              className="cr-btn-ai"
              onClick={() => onAskAi('삼성화재·DB손보·현대해상 등 주요 경쟁사의 최근 소재 소구점과 매체 믹스 변화를 요약해줘')}
            >
              <span className="material-symbols-outlined" aria-hidden="true">auto_awesome</span>
              AI 데이터 챗
            </button>
          </div>
        </div>
      </section>

      <div className="cr-kpi-grid cr-kpi-grid-4">
        <section className="cr-kpi-card cr-kpi-compact">
          <div className="cr-kpi-head">
            <span>모니터링 경쟁사 / 관측 매체</span>
            <span className="material-symbols-outlined" aria-hidden="true">travel_explore</span>
          </div>
          <strong className="cr-kpi-value">{kpis.compCount}개사 · {kpis.maxMedia}매체</strong>
          <div className="cr-kpi-compare">
            <span className="cr-kpi-prev">다이렉트 손해보험 주요 경쟁사</span>
          </div>
        </section>

        <section className="cr-kpi-card cr-kpi-compact">
          <div className="cr-kpi-head">
            <span>관측 고유 소재 수</span>
            <span className="material-symbols-outlined" aria-hidden="true">palette</span>
          </div>
          <strong className="cr-kpi-value">{kpis.totalCreatives}건</strong>
          <div className="cr-kpi-compare">
            <span className="cr-kpi-prev">신규 관측 {kpis.newCreatives}건</span>
            <span className="cr-delta positive">↗ +{kpis.creativesDiff}건</span>
          </div>
        </section>

        <section className="cr-kpi-card cr-kpi-compact cr-kpi-highlight">
          <div className="cr-kpi-head">
            <span>경쟁사 추정 광고비 합계 <em className="cr-demo-chip">외부 추정치</em></span>
            <span className="material-symbols-outlined" aria-hidden="true">payments</span>
          </div>
          <strong className="cr-kpi-value">{formatMoneyCompact(kpis.totalEstSpend)}</strong>
          <div className="cr-kpi-compare">
            <span className="cr-kpi-prev">동일 외부 원천 기준</span>
            <span className="cr-delta positive">{formatSignedPercent(kpis.spendGrowth)}</span>
          </div>
        </section>

        <section className="cr-kpi-card cr-kpi-compact">
          <div className="cr-kpi-head">
            <span>진행·예정 프로모션 <em className="cr-demo-chip proposal">모니터링</em></span>
            <span className="material-symbols-outlined" aria-hidden="true">event_note</span>
          </div>
          <strong className="cr-kpi-value">{COMPETITOR_PROMOTIONS.length}건</strong>
          <div className="cr-kpi-compare">
            <span className="cr-kpi-prev">12월 주요 페이·할인 특약 행사</span>
          </div>
        </section>
      </div>

      <div className="cr-grid-2">
        <section className="cr-panel">
          <div className="cr-panel-head">
            <div>
              <div className="cr-title-with-chip">
                <h2>경쟁사별 추정 광고비 비교</h2>
                <span className="cr-demo-chip">외부 추정치</span>
              </div>
              <p>자사 비교값도 동일 외부 원천 추정치를 사용해 동일 매체 범위에서 비교합니다. (단위: 만원)</p>
            </div>
            <button type="button" className="cr-btn-export" onClick={handleExportSpend}>
              <span className="material-symbols-outlined" aria-hidden="true">download</span>
              엑셀
            </button>
          </div>
          <div className="cr-chart-wrap" style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={spendBarData} margin={{ top: 10, right: 16, left: 6, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e9eef6" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#475569', fontSize: 11.5 }} axisLine={{ stroke: '#e2e8f0' }} tickLine={false} />
                <YAxis tickFormatter={v => `${(v / 10000).toFixed(1)}억`} tick={{ fill: '#64748b', fontSize: 11.5 }} axisLine={false} tickLine={false} width={52} />
                <Tooltip formatter={v => `${Number(v).toLocaleString('ko-KR')}만원`} contentStyle={{ borderRadius: 10, border: '1px solid #e2e8f0', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="당기" name="당기 추정치" fill="#FF5A1F" radius={[4, 4, 0, 0]} maxBarSize={24} />
                <Bar dataKey="비교기" name="비교기 추정치" fill="#CBD5E1" radius={[4, 4, 0, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="cr-panel">
          <div className="cr-panel-head">
            <div>
              <div className="cr-title-with-chip">
                <h2>경쟁사별 추정 광고비 추이 (월 단위)</h2>
                <span className="cr-demo-chip">외부 추정치</span>
              </div>
              <p>외부 원천 월 단위 집계 기준 6개월 추이 (단위: 백만원)</p>
            </div>
          </div>
          <div className="cr-chart-wrap" style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={spendTrendData} margin={{ top: 10, right: 16, left: 6, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e9eef6" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 12 }} axisLine={{ stroke: '#e2e8f0' }} tickLine={false} />
                <YAxis tickFormatter={v => `${v}M`} tick={{ fill: '#64748b', fontSize: 11.5 }} axisLine={false} tickLine={false} width={48} />
                <Tooltip formatter={v => `${v}백만원`} contentStyle={{ borderRadius: 10, border: '1px solid #e2e8f0', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                {trendKeys.map((k, idx) => (
                  <Line
                    key={k}
                    type="monotone"
                    dataKey={k}
                    stroke={trendColors[idx % trendColors.length]}
                    strokeWidth={k.includes('한화') ? 3 : 2}
                    dot={{ r: 3 }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <section className="cr-panel">
        <div className="cr-panel-head">
          <div>
            <div className="cr-title-with-chip">
              <h2>경쟁사별 매체 믹스 (100% 비중)</h2>
              <span className="cr-demo-chip">외부 추정치</span>
            </div>
            <p>관측 매체별 추정 광고비 비중 비교 및 월별 믹스 변화</p>
          </div>
          <div className="cr-panel-actions">
            <div className="cr-inline-legend">
              {MIX_CHANNELS.map(ch => (
                <span key={ch.key}><i className="cr-dot" style={{ background: ch.color }} /> {ch.key}</span>
              ))}
            </div>
            <div className="cr-segment" role="tablist">
              <button type="button" role="tab" aria-selected={mixTab === 'compare'} className={mixTab === 'compare' ? 'active' : ''} onClick={() => setMixTab('compare')}>
                경쟁사 비교
              </button>
              <button type="button" role="tab" aria-selected={mixTab === 'trend'} className={mixTab === 'trend' ? 'active' : ''} onClick={() => setMixTab('trend')}>
                월별 믹스 추이
              </button>
            </div>
          </div>
        </div>

        {mixTab === 'compare' ? (
          <div className="cr-mix-stack-list">
            {filteredSpend.map(row => (
              <div key={row.competitor} className={`cr-mix-row${row.isSelf ? ' is-self' : ''}`}>
                <strong className="cr-mix-name">{row.isSelf ? '한화·캐롯 (추정)' : row.competitor}</strong>
                <div className="cr-stacked-bar">
                  {MIX_CHANNELS.map(ch => (
                    <div
                      key={ch.key}
                      className="cr-seg"
                      style={{ width: `${row.mix[ch.key]}%`, background: ch.color }}
                      title={`${ch.key}: ${row.mix[ch.key]}%`}
                    >
                      {row.mix[ch.key] >= 12 ? `${row.mix[ch.key]}%` : ''}
                    </div>
                  ))}
                </div>
                <span className="cr-mix-total">{formatMoneyCompact(row.estSpend)}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="cr-chart-wrap" style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={COMPETITOR_MIX_TREND} margin={{ top: 10, right: 20, left: 6, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e9eef6" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 12 }} axisLine={{ stroke: '#e2e8f0' }} tickLine={false} />
                <YAxis domain={[0, 100]} tickFormatter={v => `${v}%`} tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} width={44} />
                <Tooltip formatter={v => `${v}%`} contentStyle={{ borderRadius: 10, border: '1px solid #e2e8f0', fontSize: 12 }} />
                {MIX_CHANNELS.map(ch => (
                  <Bar key={ch.key} dataKey={ch.key} stackId="mix" fill={ch.color} maxBarSize={44} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      <section className="cr-panel">
        <div className="cr-panel-head">
          <div>
            <h2>경쟁사 관측 광고 소재</h2>
            <p>최근 관측된 주요 경쟁사 소재의 집행 매체·소구점·랜딩페이지를 비교합니다.</p>
          </div>
          <div className="cr-panel-actions">
            <div className="cr-segment" role="tablist">
              {['all', '신규', '변경', '유지'].map(st => (
                <button
                  key={st}
                  type="button"
                  role="tab"
                  aria-selected={creativeStatus === st}
                  className={creativeStatus === st ? 'active' : ''}
                  onClick={() => setCreativeStatus(st)}
                >
                  {st === 'all' ? '전체' : st}
                </button>
              ))}
            </div>
            <span className="cr-pill">관측 {filteredCreatives.length}건</span>
          </div>
        </div>

        <div className="cr-comp-creative-grid">
          {filteredCreatives.map(item => (
            <article key={item.id} className="cr-comp-creative-card">
              <div className="cr-comp-creative-thumb">
                <CompetitorCiVisual
                  competitor={item.competitor}
                  brand={item.brand}
                  badge={item.status}
                  tags={item.tags}
                  image={item.image}
                  alt={item.title}
                />
              </div>
              <div className="cr-comp-creative-body">
                <div className="cr-cr-media-row">
                  <MediaLogo media={item.media} size={17} />
                  <span className="cr-cr-media-name">{item.media}</span>
                  <span className={`cr-state-chip ${item.status === '신규' ? 'new' : item.status === '변경' ? 'changed' : 'keep'}`}>
                    {item.status}
                  </span>
                </div>
                <strong className="cr-comp-creative-title">{item.title}</strong>
                <div className="cr-comp-creative-meta">
                  <span>소구점: <b>{item.appeal}</b></span>
                  <span>확인 기간: {item.period}</span>
                </div>
                <div className="cr-comp-creative-landing" title={item.landing}>
                  <span className="material-symbols-outlined" aria-hidden="true">link</span>
                  <span>{item.landing}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <div className="cr-grid-2">
        <section className="cr-panel">
          <div className="cr-panel-head">
            <div>
              <h2>경쟁사 소재 소구점 비교</h2>
              <p>주행거리 할인, 안전운전 특약, 가입 혜택·페이, 간편가입·보장별 관측 소재 수</p>
            </div>
          </div>
          <div className="cr-chart-wrap" style={{ height: 270 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={COMPETITOR_APPEALS} margin={{ top: 10, right: 16, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e9eef6" vertical={false} />
                <XAxis dataKey="appeal" tick={{ fill: '#475569', fontSize: 12 }} axisLine={{ stroke: '#e2e8f0' }} tickLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} width={36} />
                <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #e2e8f0', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11.5 }} />
                <Bar dataKey="한화·캐롯" fill="#FF5A1F" radius={[3, 3, 0, 0]} />
                <Bar dataKey="삼성화재" fill="#005BAC" radius={[3, 3, 0, 0]} />
                <Bar dataKey="DB손보" fill="#00843D" radius={[3, 3, 0, 0]} />
                <Bar dataKey="현대해상" fill="#E65300" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="cr-panel">
          <div className="cr-panel-head">
            <div>
              <h2>경쟁사 프로모션 (12월 일정)</h2>
              <p>경쟁사별 주요 할인·페이 이벤트 타임라인</p>
            </div>
            <div className="cr-segment" role="tablist">
              <button type="button" role="tab" aria-selected={promoView === 'calendar'} className={promoView === 'calendar' ? 'active' : ''} onClick={() => setPromoView('calendar')}>
                캘린더
              </button>
              <button type="button" role="tab" aria-selected={promoView === 'table'} className={promoView === 'table' ? 'active' : ''} onClick={() => setPromoView('table')}>
                표
              </button>
            </div>
          </div>

          {promoView === 'calendar' ? (
            <div className="cr-promo-calendar">
              <div className="cr-promo-axis">
                <span>경쟁사 · 행사</span>
                <div className="cr-promo-days">
                  <span>12/1</span>
                  <span>12/8</span>
                  <span>12/15</span>
                  <span>12/22</span>
                  <span>12/31</span>
                </div>
              </div>
              {COMPETITOR_PROMOTIONS.map(p => {
                const left = ((p.startDay - 1) / 31) * 100;
                const width = Math.max(12, ((p.endDay - p.startDay + 1) / 31) * 100);
                return (
                  <div key={p.id} className="cr-promo-row">
                    <div className="cr-promo-info">
                      <strong>{p.competitor.replace(' 다이렉트', '')}</strong>
                      <small>{p.title}</small>
                    </div>
                    <div className="cr-promo-track">
                      <div className="cr-promo-bar" style={{ left: `${left}%`, width: `${width}%` }} title={`${p.title} (${p.period})`}>
                        <span>{p.discount}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="cr-table-scroll">
              <table className="cr-table cr-compact-table">
                <thead>
                  <tr>
                    <th className="cr-text-left">경쟁사</th>
                    <th className="cr-text-left">행사명</th>
                    <th className="cr-text-left">할인·혜택</th>
                    <th>진행 기간</th>
                  </tr>
                </thead>
                <tbody>
                  {COMPETITOR_PROMOTIONS.map(p => (
                    <tr key={p.id}>
                      <td className="cr-text-left"><strong>{p.competitor}</strong></td>
                      <td className="cr-text-left">{p.title}</td>
                      <td className="cr-text-left">{p.discount} · {p.benefit}</td>
                      <td>{p.period}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <AiInsightCard
        title="AI 경쟁사 모니터링 분석"
        evidence={[
          '관측 고유 소재 수는 삼성화재 다이렉트(88건, +9건), DB손해보험(72건, +7건), 현대해상(61건, +3건) 순으로 확대되었습니다.',
          '경쟁사 전체 매체 믹스에서 META(26%)와 유튜브(15%) 비중이 최근 6개월간 지속 상승하며 숏폼 기반 자동차·펫보험 유입 경쟁이 심화되고 있습니다.',
          '소구점 분포상 삼성화재·DB손보는 "안전운전 특약 + 네이버페이" 결합형 비중이 높은 반면, 한화·캐롯은 "탄 만큼만 내는 주행거리" 차별화 포지션을 유지 중입니다.',
        ]}
        operations={[
          '삼성화재 착한드라이브(최대 17.1% 할인) 및 DB손보 TMAP 중복 할인 신규 소재가 11월 중순 집중 투입되었습니다.',
          'KB손해보험 금쪽같은 펫보험이 META 피드 내 첫 달 50% 환급 소재를 신규 확장했습니다.',
        ]}
        checks={[
          '12월 자동차보험 만기 집중 구간에서 캐롯 퍼마일 "연 1만km 이하 절감액 계산기" 소재의 검색·META 점유율 방어 필요',
          '겨울 성수기 해외여행보험(현대해상 동반 10% 할인 대응)으로 캐롯 "안전귀국 10% 포인트 환급" USP 강조 캠페인 강화 권장',
        ]}
        onAskAi={() => onAskAi('삼성화재·DB손보·현대해상 대비 한화손보 캐롯의 차별화 소재 전략을 제안해줘')}
      />

      <TargetManagerModal
        open={targetModalOpen}
        onClose={() => setTargetModalOpen(false)}
        title="모니터링 대상 경쟁사 등록 · 관리"
        subtitle="다이렉트 손해보험 경쟁사의 활성 상태를 변경하거나 신규 모니터링 대상을 추가할 수 있습니다."
        items={targets}
        onToggle={id => {
          setTargets(prev => prev.map(t => (t.id === id ? { ...t, active: !t.active } : t)));
          onNotify?.('경쟁사 모니터링 활성 상태를 변경했습니다.');
        }}
        onDelete={id => {
          setTargets(prev => prev.filter(t => t.id !== id));
          onNotify?.('선택한 경쟁사를 모니터링 목록에서 삭제했습니다.');
        }}
        onAdd={form => {
          setTargets(prev => [
            ...prev,
            {
              id: `ct-${Date.now()}`,
              competitor: form.competitor.trim(),
              brands: (form.brands || '대표 다이렉트').split(',').map(s => s.trim()).filter(Boolean),
              category: form.category?.trim() || '자동차·운전자',
              active: true,
            },
          ]);
          onNotify?.(`'${form.competitor.trim()}'을(를) 모니터링 대상에 등록했습니다.`);
        }}
      />
    </div>
  );
}
