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

export default function CompetitorMonitorView({ onNotify, onAskAi, onOpenAnomaly }) {
  const [targets, setTargets] = useState(INITIAL_COMPETITOR_TARGETS);
  const [targetModalOpen, setTargetModalOpen] = useState(false);

  const [competitorFilter, setCompetitorFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [mediaFilter, setMediaFilter] = useState('all');
  const [periodFilter, setPeriodFilter] = useState('2026-11');
  const [compareFilter, setCompareFilter] = useState('mom');
  const [mixTab, setMixTab] = useState('compare'); // 'compare' | 'trend'
  const [creativeStatus, setCreativeStatus] = useState('all'); // 'all' | '신규' | '변경' | '유지'
  const [promoView, setPromoView] = useState('calendar'); // 'calendar' | 'table'

  const activeCompetitors = useMemo(
    () => targets.filter(t => t.active).map(t => t.competitor),
    [targets]
  );

  const filteredSpend = useMemo(() => {
    return COMPETITOR_SPEND_DATA.filter(row => {
      if (!row.isSelf && !activeCompetitors.includes(row.competitor)) return false;
      if (competitorFilter !== 'all' && !row.isSelf && row.competitor !== competitorFilter) return false;
      if (categoryFilter !== 'all' && !row.isSelf && !row.category.includes(categoryFilter)) return false;
      return true;
    });
  }, [activeCompetitors, competitorFilter, categoryFilter]);

  const filteredCreatives = useMemo(() => {
    return COMPETITOR_CREATIVES.filter(c => {
      if (!activeCompetitors.includes(c.competitor)) return false;
      if (competitorFilter !== 'all' && c.competitor !== competitorFilter) return false;
      if (categoryFilter !== 'all' && !c.category.includes(categoryFilter)) return false;
      if (mediaFilter !== 'all' && c.media !== mediaFilter) return false;
      if (creativeStatus !== 'all' && c.status !== creativeStatus) return false;
      return true;
    });
  }, [activeCompetitors, competitorFilter, categoryFilter, mediaFilter, creativeStatus]);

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
        name: r.isSelf ? '자사(추정)' : r.competitor,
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
          const label = r.isSelf ? '자사(추정)' : r.competitor;
          entry[label] = r.monthly[idx];
        });
        return entry;
      }),
    [filteredSpend]
  );

  const trendKeys = useMemo(
    () => filteredSpend.slice(0, 5).map(r => (r.isSelf ? '자사(추정)' : r.competitor)),
    [filteredSpend]
  );
  const trendColors = ['#004EA2', '#C8102E', '#006B3F', '#E11D48', '#D97706'];

  const handleExportSpend = () => {
    downloadTableExcel({
      filename: 'maeil_competitor_estimated_spend',
      title: '경쟁사별 추정 광고비 및 매체 믹스 (외부 추정치)',
      periodLabel: periodFilter,
      compareLabel: compareFilter === 'mom' ? '전월 동기' : '전년 동기',
      source: '외부 추정 원천 샘플 (자사·경쟁사 동일 추정 기준)',
      unit: '원 / 건 / %',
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
    <div className="ml-view">
      <CollectionStatusStrip onOpenAnomaly={onOpenAnomaly} />

      {/* 전용 조회 필터 바 */}
      <section className="ml-filter-bar" aria-label="경쟁사 모니터링 필터">
        <div className="ml-filter-top">
          <div className="ml-period-group">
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
              label="카테고리 선택"
              value={categoryFilter}
              onChange={setCategoryFilter}
              options={[
                { id: 'all', label: '전체 카테고리' },
                { id: '우유', label: '우유·발효유' },
                { id: '단백질', label: '단백질 분말·음료' },
                { id: '두유', label: '두유' },
                { id: '성인영양식', label: '성인 영양식' },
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
                { id: '네이버쇼핑검색', label: '네이버쇼핑검색' },
                { id: '네이버브랜드검색', label: '네이버브랜드검색' },
                { id: '네이버GFA', label: '네이버GFA' },
                { id: '카카오모먼트', label: '카카오모먼트' },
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

          <div className="ml-filter-right-actions">
            <button type="button" className="ml-btn-ghost" onClick={() => setTargetModalOpen(true)}>
              <span className="material-symbols-outlined" aria-hidden="true">settings</span>
              경쟁사 등록·관리 ({activeCompetitors.length}개사)
            </button>
            <button
              type="button"
              className="ml-btn-ai"
              onClick={() => onAskAi('일동후디스·남양유업·빙그레 등 주요 경쟁사의 최근 소재 소구점과 추정 광고비 변화를 요약해줘')}
            >
              <span className="material-symbols-outlined" aria-hidden="true">auto_awesome</span>
              AI 데이터 챗
            </button>
          </div>
        </div>
      </section>

      {/* KPI 요약 카드 */}
      <div className="ml-kpi-grid ml-kpi-grid-4">
        <section className="ml-kpi-card ml-kpi-compact">
          <div className="ml-kpi-head">
            <span>모니터링 경쟁사 / 관측 매체</span>
            <span className="material-symbols-outlined" aria-hidden="true">travel_explore</span>
          </div>
          <strong className="ml-kpi-value">{kpis.compCount}개사 · {kpis.maxMedia}매체</strong>
          <div className="ml-kpi-compare">
            <span className="ml-kpi-prev">GEO솔루션 기준 주력 경쟁사</span>
          </div>
        </section>

        <section className="ml-kpi-card ml-kpi-compact">
          <div className="ml-kpi-head">
            <span>관측 고유 소재 수</span>
            <span className="material-symbols-outlined" aria-hidden="true">palette</span>
          </div>
          <strong className="ml-kpi-value">{kpis.totalCreatives}건</strong>
          <div className="ml-kpi-compare">
            <span className="ml-kpi-prev">신규 관측 {kpis.newCreatives}건</span>
            <span className="ml-delta positive">↗ +{kpis.creativesDiff}건</span>
          </div>
        </section>

        <section className="ml-kpi-card ml-kpi-compact ml-kpi-highlight">
          <div className="ml-kpi-head">
            <span>경쟁사 추정 광고비 합계 <em className="ml-demo-chip">외부 추정치</em></span>
            <span className="material-symbols-outlined" aria-hidden="true">payments</span>
          </div>
          <strong className="ml-kpi-value">{formatMoneyCompact(kpis.totalEstSpend)}</strong>
          <div className="ml-kpi-compare">
            <span className="ml-kpi-prev">동일 외부 원천 기준</span>
            <span className="ml-delta positive">{formatSignedPercent(kpis.spendGrowth)}</span>
          </div>
        </section>

        <section className="ml-kpi-card ml-kpi-compact">
          <div className="ml-kpi-head">
            <span>진행·예정 프로모션 <em className="ml-demo-chip proposal">추가 제안</em></span>
            <span className="material-symbols-outlined" aria-hidden="true">event_note</span>
          </div>
          <strong className="ml-kpi-value">{COMPETITOR_PROMOTIONS.length}건</strong>
          <div className="ml-kpi-compare">
            <span className="ml-kpi-prev">12월 주요 할인·브랜드데이</span>
          </div>
        </section>
      </div>

      {/* 경쟁사별 광고비 & 광고비 추이 (외부 추정치) */}
      <div className="ml-grid-2">
        <section className="ml-panel">
          <div className="ml-panel-head">
            <div>
              <div className="ml-title-with-chip">
                <h2>경쟁사별 추정 광고비 비교</h2>
                <span className="ml-demo-chip">외부 추정치</span>
              </div>
              <p>자사 비교값도 동일 외부 원천의 추정치를 사용하여 동일 매체 범위에서 비교합니다. (단위: 만원)</p>
            </div>
            <button type="button" className="ml-btn-export" onClick={handleExportSpend}>
              <span className="material-symbols-outlined" aria-hidden="true">download</span>
              엑셀
            </button>
          </div>
          <div className="ml-chart-wrap" style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={spendBarData} margin={{ top: 10, right: 16, left: 6, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e9eef6" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#475569', fontSize: 11.5 }} axisLine={{ stroke: '#e2e8f0' }} tickLine={false} />
                <YAxis tickFormatter={v => `${(v / 10000).toFixed(1)}억`} tick={{ fill: '#64748b', fontSize: 11.5 }} axisLine={false} tickLine={false} width={52} />
                <Tooltip formatter={v => `${Number(v).toLocaleString('ko-KR')}만원`} contentStyle={{ borderRadius: 10, border: '1px solid #dbe4f0', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="당기" name="당기 추정치" fill="#004EA2" radius={[4, 4, 0, 0]} maxBarSize={24} />
                <Bar dataKey="비교기" name="비교기 추정치" fill="#CBD5E1" radius={[4, 4, 0, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="ml-panel">
          <div className="ml-panel-head">
            <div>
              <div className="ml-title-with-chip">
                <h2>경쟁사별 추정 광고비 추이 (월 단위)</h2>
                <span className="ml-demo-chip">외부 추정치</span>
              </div>
              <p>외부 원천이 제공하는 월 단위 집계 기준으로만 표시합니다. (일·주 임의 분할 제외 · 단위: 백만원)</p>
            </div>
          </div>
          <div className="ml-chart-wrap" style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={spendTrendData} margin={{ top: 10, right: 16, left: 6, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e9eef6" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 12 }} axisLine={{ stroke: '#e2e8f0' }} tickLine={false} />
                <YAxis tickFormatter={v => `${v}M`} tick={{ fill: '#64748b', fontSize: 11.5 }} axisLine={false} tickLine={false} width={48} />
                <Tooltip formatter={v => `${v}백만원`} contentStyle={{ borderRadius: 10, border: '1px solid #dbe4f0', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                {trendKeys.map((k, idx) => (
                  <Line
                    key={k}
                    type="monotone"
                    dataKey={k}
                    stroke={trendColors[idx % trendColors.length]}
                    strokeWidth={k.includes('자사') ? 3 : 2}
                    dot={{ r: 3 }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* 경쟁사별 매체 믹스 (비교 / 추이 탭 + 100% 누적 막대 + 표) */}
      <section className="ml-panel">
        <div className="ml-panel-head">
          <div>
            <div className="ml-title-with-chip">
              <h2>경쟁사별 매체 믹스 (100% 비중)</h2>
              <span className="ml-demo-chip">외부 추정치</span>
            </div>
            <p>동일 원천·기간 내 관측 매체별 추정 광고비 ÷ 관측 매체 추정 광고비 합 × 100</p>
          </div>
          <div className="ml-panel-actions">
            <div className="ml-inline-legend">
              {MIX_CHANNELS.map(ch => (
                <span key={ch.key}><i className="ml-dot" style={{ background: ch.color }} /> {ch.key}</span>
              ))}
            </div>
            <div className="ml-segment" role="tablist">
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
          <div className="ml-mix-stack-list">
            {filteredSpend.map(row => (
              <div key={row.competitor} className={`ml-mix-row${row.isSelf ? ' is-self' : ''}`}>
                <strong className="ml-mix-name">{row.isSelf ? '자사 (추정)' : row.competitor}</strong>
                <div className="ml-stacked-bar">
                  {MIX_CHANNELS.map(ch => (
                    <div
                      key={ch.key}
                      className="ml-seg"
                      style={{ width: `${row.mix[ch.key]}%`, background: ch.color }}
                      title={`${ch.key}: ${row.mix[ch.key]}%`}
                    >
                      {row.mix[ch.key] >= 12 ? `${row.mix[ch.key]}%` : ''}
                    </div>
                  ))}
                </div>
                <span className="ml-mix-total">{formatMoneyCompact(row.estSpend)}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="ml-chart-wrap" style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={COMPETITOR_MIX_TREND} margin={{ top: 10, right: 20, left: 6, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e9eef6" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 12 }} axisLine={{ stroke: '#e2e8f0' }} tickLine={false} />
                <YAxis domain={[0, 100]} tickFormatter={v => `${v}%`} tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} width={44} />
                <Tooltip formatter={v => `${v}%`} contentStyle={{ borderRadius: 10, border: '1px solid #dbe4f0', fontSize: 12 }} />
                {MIX_CHANNELS.map(ch => (
                  <Bar key={ch.key} dataKey={ch.key} stackId="mix" fill={ch.color} maxBarSize={44} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* 경쟁사 광고 소재 (소재 이미지 + 상태 필터 + 표) */}
      <section className="ml-panel">
        <div className="ml-panel-head">
          <div>
            <h2>경쟁사 광고 소재</h2>
            <p>최근 관측된 경쟁사 소재의 집행 매체·확인 기간·랜딩페이지를 조회합니다.</p>
          </div>
          <div className="ml-panel-actions">
            <div className="ml-segment" role="tablist">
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
            <span className="ml-pill">관측 {filteredCreatives.length}건</span>
          </div>
        </div>

        <div className="ml-comp-creative-grid">
          {filteredCreatives.map(item => (
            <article key={item.id} className="ml-comp-creative-card">
              <div className="ml-comp-creative-thumb">
                <CompetitorCiVisual
                  competitor={item.competitor}
                  brand={item.brand}
                  badge={item.status}
                  tags={item.tags}
                  image={item.image}
                  alt={item.title}
                />
              </div>
              <div className="ml-comp-creative-body">
                <div className="ml-cr-media-row">
                  <MediaLogo media={item.media} size={17} />
                  <span className="ml-cr-media-name">{item.media}</span>
                  <span className={`ml-state-chip ${item.status === '신규' ? 'new' : item.status === '변경' ? 'changed' : 'keep'}`}>
                    {item.status}
                  </span>
                </div>
                <strong className="ml-comp-creative-title">{item.title}</strong>
                <div className="ml-comp-creative-meta">
                  <span>소구점: <b>{item.appeal}</b></span>
                  <span>확인 기간: {item.period}</span>
                </div>
                <div className="ml-comp-creative-landing" title={item.landing}>
                  <span className="material-symbols-outlined" aria-hidden="true">link</span>
                  <span>{item.landing}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 경쟁사 소재 소구점 & 경쟁사 프로모션 */}
      <div className="ml-grid-2">
        <section className="ml-panel">
          <div className="ml-panel-head">
            <div>
              <h2>경쟁사 소재 소구점 비교</h2>
              <p>가격·혜택, 기능성·성분, 제품 특장점, 시즌·증정별 관측 소재 수</p>
            </div>
          </div>
          <div className="ml-chart-wrap" style={{ height: 270 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={COMPETITOR_APPEALS} margin={{ top: 10, right: 16, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e9eef6" vertical={false} />
                <XAxis dataKey="appeal" tick={{ fill: '#475569', fontSize: 12 }} axisLine={{ stroke: '#e2e8f0' }} tickLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} width={36} />
                <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #dbe4f0', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11.5 }} />
                <Bar dataKey="매일유업" fill="#004EA2" radius={[3, 3, 0, 0]} />
                <Bar dataKey="일동후디스" fill="#1D4ED8" radius={[3, 3, 0, 0]} />
                <Bar dataKey="남양유업" fill="#C8102E" radius={[3, 3, 0, 0]} />
                <Bar dataKey="빙그레" fill="#E11D48" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="ml-panel">
          <div className="ml-panel-head">
            <div>
              <div className="ml-title-with-chip">
                <h2>경쟁사 프로모션 (12월 일정)</h2>
                <span className="ml-demo-chip proposal">추가 제안</span>
              </div>
              <p>경쟁사별 행사·할인율·혜택 및 진행 기간 타임라인</p>
            </div>
            <div className="ml-segment" role="tablist">
              <button type="button" role="tab" aria-selected={promoView === 'calendar'} className={promoView === 'calendar' ? 'active' : ''} onClick={() => setPromoView('calendar')}>
                캘린더
              </button>
              <button type="button" role="tab" aria-selected={promoView === 'table'} className={promoView === 'table' ? 'active' : ''} onClick={() => setPromoView('table')}>
                표
              </button>
            </div>
          </div>

          {promoView === 'calendar' ? (
            <div className="ml-promo-calendar">
              <div className="ml-promo-axis">
                <span>경쟁사 · 행사</span>
                <div className="ml-promo-days">
                  <span>12/1</span>
                  <span>12/8</span>
                  <span>12/15</span>
                  <span>12/22</span>
                  <span>12/31</span>
                </div>
              </div>
              {COMPETITOR_PROMOTIONS.map(p => {
                const left = ((p.startDay - 1) / 31) * 100;
                const width = Math.max(8, ((p.endDay - p.startDay + 1) / 31) * 100);
                return (
                  <div key={p.id} className="ml-promo-row">
                    <div className="ml-promo-info">
                      <strong>{p.competitor}</strong>
                      <small>{p.title}</small>
                    </div>
                    <div className="ml-promo-track">
                      <div
                        className="ml-promo-bar"
                        style={{ left: `${left}%`, width: `${width}%` }}
                        title={`${p.title} (${p.period}) · ${p.discount}`}
                      >
                        <span>{p.discount}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="ml-table-scroll">
              <table className="ml-table ml-compact-table">
                <thead>
                  <tr>
                    <th>경쟁사</th>
                    <th className="ml-text-left">행사명</th>
                    <th className="ml-text-left">할인·혜택</th>
                    <th>진행 기간</th>
                  </tr>
                </thead>
                <tbody>
                  {COMPETITOR_PROMOTIONS.map(p => (
                    <tr key={p.id}>
                      <td><strong>{p.competitor}</strong></td>
                      <td className="ml-text-left">{p.title}</td>
                      <td className="ml-text-left">{p.discount} · {p.benefit}</td>
                      <td>{p.period}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* AI 경쟁사 분석 */}
      <AiInsightCard
        title="AI 경쟁사 분석"
        evidence={[
          '관측 고유 소재 수는 일동후디스(72건, +11건), 남양유업(58건, +6건), 빙그레(51건, +11건) 순으로 확대되었습니다.',
          '소구점 분포상 일동후디스·대상웰라이프는 기능성·성분 비중(43% 이상)이 높고, 빙그레·남양유업은 가격·혜택형(40% 내외) 비중이 높습니다.',
          '[외부 추정치 기준] 일동후디스 추정 광고비는 5.24억원(+9.6%)으로 단백질 카테고리 경쟁 강도가 가장 높습니다.',
        ]}
        operations={[
          '빙그레 더단백 네이버 브랜드데이(최대 42% 할인) 및 남양유업 테이크핏 24g 저당 신소재가 11월 말 집중 투입되었습니다.',
          '연세유업 세브란스 A2 프로틴 신규 론칭 소재가 META 피드에서 신규 관측되었습니다.',
        ]}
        checks={[
          '셀렉스 프로핏의 12월 프로모션 구간에서 더단백·테이크핏과 할인율·증정 조건이 중첩되는지 사전 대응 검토 필요',
          '소화가잘되는우유 vs 남양유업 락토프리 1+1 라이브 특가 구간의 쇼핑검색 입찰 방어 점검 권장',
        ]}
        onAskAi={() => onAskAi('일동후디스·남양유업·빙그레 등 주요 경쟁사의 최근 소재 소구점과 추정 광고비 변화를 요약해줘')}
      />

      <TargetManagerModal
        open={targetModalOpen}
        onClose={() => setTargetModalOpen(false)}
        title="모니터링 대상 경쟁사 등록 · 관리"
        subtitle="등록된 경쟁사와 브랜드의 활성 상태를 변경하거나 신규 대상을 추가할 수 있습니다."
        columns={[
          { key: 'competitor', label: '경쟁사' },
          { key: 'brands', label: '모니터링 브랜드' },
          { key: 'category', label: '카테고리' },
        ]}
        items={targets}
        addFields={[
          { key: 'competitor', label: '경쟁사명', placeholder: '경쟁사명 (예: 동원F&B)' },
          { key: 'brands', label: '브랜드', placeholder: '브랜드명 (쉼표 구분)' },
          { key: 'category', label: '카테고리', placeholder: '카테고리 (예: 유제품)' },
        ]}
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
              brands: (form.brands || '대표 브랜드').split(',').map(s => s.trim()).filter(Boolean),
              category: form.category?.trim() || '유제품',
              active: true,
            },
          ]);
          onNotify?.(`'${form.competitor.trim()}'을(를) 모니터링 대상에 등록했습니다.`);
        }}
      />
    </div>
  );
}
