import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  ComposedChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { SingleSelect } from '../components/MultiSelectFilter';
import AiInsightCard from '../components/AiInsightCard';
import { CollectionStatusStrip, TargetManagerModal } from '../components/MonitoringCommon';
import {
  INITIAL_TREND_TARGETS,
  SEARCH_TREND_SERIES,
  KEYWORD_RANKING_DATA,
  RELATED_KEYWORDS_DATA,
} from '../data/monitoringData';
import { downloadTableExcel } from '../utils/exportExcel';
import {
  calcGrowthRate,
  formatCompactAxis,
  formatMoney,
  formatNumber,
  formatSignedPercent,
} from '../utils/format';

const TREND_BRANDS = [
  { id: '셀렉스', color: '#004EA2' },
  { id: '매일우유', color: '#0D9488' },
  { id: '상하목장', color: '#15803D' },
  { id: '소화가잘되는우유', color: '#2563EB' },
  { id: '하이뮨', color: '#E11D48' },
  { id: '테이크핏', color: '#D97706' },
];

export default function SearchTrendView({ onNotify, onAskAi, onOpenAnomaly }) {
  const [targets, setTargets] = useState(INITIAL_TREND_TARGETS);
  const [targetModalOpen, setTargetModalOpen] = useState(false);

  const [source, setSource] = useState('네이버 검색광고 API');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [viewMode, setViewMode] = useState('monthly'); // 'monthly' | 'yoy'
  const [selectedBrands, setSelectedBrands] = useState(['셀렉스', '매일우유', '하이뮨', '테이크핏']);
  const [rankFilter, setRankFilter] = useState('all'); // 'all' | 'surge' | 'new'
  const [comboAdMetric, setComboAdMetric] = useState('adRevenue'); // 'adRevenue' | 'adSpend' | 'adClicks'

  const seriesMeta = SEARCH_TREND_SERIES[source];
  const monthlySeries = seriesMeta.monthly;
  const latestMonth = monthlySeries[monthlySeries.length - 1];
  const prevMonth = monthlySeries[monthlySeries.length - 2];

  const toggleBrand = id => {
    setSelectedBrands(prev => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter(v => v !== id) : prev;
      }
      return [...prev, id];
    });
  };

  // SOV (절대량 확보 출처에서만 활성)
  const sovData = useMemo(() => {
    if (!seriesMeta.isAbsolute) return [];
    const total = TREND_BRANDS.reduce((s, b) => s + (latestMonth[b.id] || 0), 0);
    return TREND_BRANDS.map(b => ({
      name: b.id,
      value: latestMonth[b.id] || 0,
      share: total ? ((latestMonth[b.id] || 0) / total) * 100 : 0,
      color: b.color,
    })).sort((a, b) => b.value - a.value);
  }, [seriesMeta.isAbsolute, latestMonth]);

  // 검색어 순위·급상승 필터
  const filteredKeywords = useMemo(() => {
    return KEYWORD_RANKING_DATA.filter(k => {
      if (categoryFilter !== 'all' && !k.category.includes(categoryFilter)) return false;
      if (query.trim() && !`${k.keyword} ${k.brand} ${k.category}`.toLowerCase().includes(query.trim().toLowerCase())) {
        return false;
      }
      if (rankFilter === 'new') return k.isNew;
      if (rankFilter === 'surge') {
        if (k.isNew) return false;
        const rate = calcGrowthRate(k.volume, k.prevVolume);
        return rate != null && rate >= 25;
      }
      return true;
    }).map(k => ({
      ...k,
      growth: k.isNew ? null : calcGrowthRate(k.volume, k.prevVolume),
    }));
  }, [categoryFilter, query, rankFilter]);

  const filteredRelated = useMemo(() => {
    return RELATED_KEYWORDS_DATA.filter(r => {
      if (categoryFilter !== 'all' && !r.category.includes(categoryFilter)) return false;
      if (query.trim() && !`${r.seed} ${r.related} ${r.category}`.toLowerCase().includes(query.trim().toLowerCase())) {
        return false;
      }
      return true;
    });
  }, [categoryFilter, query]);

  const selfTotalSearch = (latestMonth.셀렉스 || 0) + (latestMonth.매일우유 || 0) + (latestMonth.상하목장 || 0) + (latestMonth.소화가잘되는우유 || 0);
  const prevSelfTotal = (prevMonth.셀렉스 || 0) + (prevMonth.매일우유 || 0) + (prevMonth.상하목장 || 0) + (prevMonth.소화가잘되는우유 || 0);
  const selfSov = seriesMeta.isAbsolute
    ? (selfTotalSearch / TREND_BRANDS.reduce((s, b) => s + (latestMonth[b.id] || 0), 0)) * 100
    : null;

  const surgeCount = KEYWORD_RANKING_DATA.filter(k => !k.isNew && calcGrowthRate(k.volume, k.prevVolume) >= 25).length;
  const newCount = KEYWORD_RANKING_DATA.filter(k => k.isNew).length;

  const comboMetricLabel =
    comboAdMetric === 'adRevenue' ? '광고매출(원)' : comboAdMetric === 'adSpend' ? '광고비(원)' : '클릭수(회)';

  const handleExportKeywords = () => {
    downloadTableExcel({
      filename: 'maeil_search_keyword_ranking',
      title: '검색어 순위 및 급상승 목록',
      periodLabel: '2026-11-01 ~ 2026-11-30',
      compareLabel: '전월 동기간',
      source,
      unit: seriesMeta.unit,
      headers: ['순위', '검색어', '브랜드', '카테고리', '당기 검색량', '비교기 검색량', '증감률', '구분'],
      rows: filteredKeywords.map(k => [
        k.rank,
        k.keyword,
        k.brand,
        k.category,
        k.volume,
        k.isNew ? '미관측' : k.prevVolume,
        k.isNew ? '신규(제외)' : formatSignedPercent(k.growth),
        k.isNew ? '신규' : '기존',
      ]),
    });
    onNotify?.('검색어 순위·급상승 표를 엑셀(CSV)로 다운로드했습니다.');
  };

  return (
    <div className="ml-view">
      <CollectionStatusStrip onOpenAnomaly={onOpenAnomaly} />

      {/* 전용 조회 필터 바 */}
      <section className="ml-filter-bar" aria-label="상품·검색 트렌드 필터">
        <div className="ml-filter-top">
          <div className="ml-period-group">
            <SingleSelect
              compact
              label="데이터 출처"
              value={source}
              onChange={setSource}
              options={[
                { id: '네이버 검색광고 API', label: '네이버 검색광고 API (절대량)' },
                { id: '네이버 데이터랩', label: '네이버 데이터랩 (상대지수)' },
                { id: 'Google Trends', label: 'Google Trends (상대지수)' },
              ]}
            />
            <SingleSelect
              compact
              label="카테고리"
              value={categoryFilter}
              onChange={setCategoryFilter}
              options={[
                { id: 'all', label: '전체 카테고리' },
                { id: '단백질', label: '단백질 분말·음료' },
                { id: '우유', label: '우유' },
                { id: '두유', label: '두유' },
                { id: '식이섬유', label: '식이섬유' },
                { id: '오트음료', label: '오트음료' },
              ]}
            />
            <div className="ml-search-input-wrap">
              <span className="material-symbols-outlined" aria-hidden="true">search</span>
              <input
                type="search"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="브랜드·상품·검색어 필터"
                aria-label="검색어 필터"
              />
            </div>
          </div>

          <div className="ml-filter-right-actions">
            <button type="button" className="ml-btn-ghost" onClick={() => setTargetModalOpen(true)}>
              <span className="material-symbols-outlined" aria-hidden="true">settings</span>
              모니터링 대상 관리 ({targets.filter(t => t.active).length})
            </button>
            <button
              type="button"
              className="ml-btn-ai"
              onClick={() => onAskAi('최근 검색 수요가 급상승한 매일유업·셀렉스 카테고리와 신규 키워드 운영 기회를 정리해줘')}
            >
              <span className="material-symbols-outlined" aria-hidden="true">auto_awesome</span>
              AI 데이터 챗
            </button>
          </div>
        </div>
        <div className="ml-source-banner">
          <span className={`ml-source-type ${seriesMeta.isAbsolute ? 'abs' : 'rel'}`}>
            {seriesMeta.isAbsolute ? '절대 검색량 (건)' : '상대지수 (0~100)'}
          </span>
          <span>{seriesMeta.note}</span>
        </div>
      </section>

      {/* KPI 요약 카드 */}
      <div className="ml-kpi-grid ml-kpi-grid-4">
        <section className="ml-kpi-card ml-kpi-compact ml-kpi-highlight">
          <div className="ml-kpi-head">
            <span>{seriesMeta.isAbsolute ? '자사 등록 브랜드 절대 검색량' : '대표 브랜드 상대지수 (셀렉스)'}</span>
            <span className="material-symbols-outlined" aria-hidden="true">trending_up</span>
          </div>
          <strong className="ml-kpi-value">
            {seriesMeta.isAbsolute ? `${formatNumber(selfTotalSearch)}건` : `${latestMonth.셀렉스} / 100`}
          </strong>
          <div className="ml-kpi-compare">
            <span className="ml-kpi-prev">전월 대비</span>
            <span className="ml-delta positive">
              {formatSignedPercent(calcGrowthRate(seriesMeta.isAbsolute ? selfTotalSearch : latestMonth.셀렉스, seriesMeta.isAbsolute ? prevSelfTotal : prevMonth.셀렉스))}
            </span>
          </div>
        </section>

        <section className="ml-kpi-card ml-kpi-compact">
          <div className="ml-kpi-head">
            <span>급상승 검색어 (+25%↑)</span>
            <span className="material-symbols-outlined" aria-hidden="true">local_fire_department</span>
          </div>
          <strong className="ml-kpi-value">{surgeCount}건</strong>
          <div className="ml-kpi-compare">
            <span className="ml-kpi-prev">최소 검색량 3만건 이상 기준</span>
          </div>
        </section>

        <section className="ml-kpi-card ml-kpi-compact">
          <div className="ml-kpi-head">
            <span>신규 관측 검색어</span>
            <span className="material-symbols-outlined" aria-hidden="true">new_releases</span>
          </div>
          <strong className="ml-kpi-value">{newCount}건</strong>
          <div className="ml-kpi-compare">
            <span className="ml-kpi-prev">전기 미관측 · 증가율 산출 제외</span>
          </div>
        </section>

        <section className="ml-kpi-card ml-kpi-compact">
          <div className="ml-kpi-head">
            <span>등록 브랜드 내 자사 SOV</span>
            <span className="material-symbols-outlined" aria-hidden="true">pie_chart</span>
          </div>
          <strong className="ml-kpi-value">
            {selfSov != null ? `${selfSov.toFixed(1)}%` : '비활성'}
          </strong>
          <div className="ml-kpi-compare">
            <span className="ml-kpi-prev">
              {selfSov != null ? '동일 출처 절대 검색량 기준' : '상대지수 출처는 SOV 산출 제외'}
            </span>
          </div>
        </section>
      </div>

      {/* 대상별 검색 트렌드 & 브랜드 검색 비중(SOV) */}
      <div className="ml-grid-2">
        <section className="ml-panel">
          <div className="ml-panel-head">
            <div>
              <h2>분석 대상별 검색 트렌드</h2>
              <p>대상 브랜드 선택 후 월별 추이 또는 전년 동기간 시즌성을 비교합니다. (단위: {seriesMeta.unit})</p>
            </div>
            <div className="ml-segment" role="tablist">
              <button type="button" role="tab" aria-selected={viewMode === 'monthly'} className={viewMode === 'monthly' ? 'active' : ''} onClick={() => setViewMode('monthly')}>
                월별 비교
              </button>
              <button type="button" role="tab" aria-selected={viewMode === 'yoy'} className={viewMode === 'yoy' ? 'active' : ''} onClick={() => setViewMode('yoy')}>
                전년 동기간
              </button>
            </div>
          </div>

          {viewMode === 'monthly' && (
            <div className="ml-brand-chips">
              {TREND_BRANDS.map(b => {
                const active = selectedBrands.includes(b.id);
                return (
                  <button
                    key={b.id}
                    type="button"
                    className={`ml-chip-toggle${active ? ' active' : ''}`}
                    style={active ? { borderColor: b.color, color: b.color, background: `${b.color}12` } : undefined}
                    onClick={() => toggleBrand(b.id)}
                  >
                    <i style={{ background: b.color }} />
                    {b.id}
                  </button>
                );
              })}
            </div>
          )}

          <div className="ml-chart-wrap" style={{ height: 270 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlySeries} margin={{ top: 10, right: 18, left: 6, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e9eef6" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 12 }} axisLine={{ stroke: '#e2e8f0' }} tickLine={false} />
                <YAxis
                  tickFormatter={v => (seriesMeta.isAbsolute ? formatCompactAxis(v, false) : v)}
                  tick={{ fill: '#64748b', fontSize: 11.5 }}
                  axisLine={false}
                  tickLine={false}
                  width={52}
                />
                <Tooltip
                  formatter={v => (seriesMeta.isAbsolute ? `${formatNumber(v)}건` : `${v} (상대지수)`)}
                  contentStyle={{ borderRadius: 10, border: '1px solid #dbe4f0', fontSize: 12 }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                {viewMode === 'monthly' ? (
                  TREND_BRANDS.filter(b => selectedBrands.includes(b.id)).map(b => (
                    <Line key={b.id} type="monotone" dataKey={b.id} stroke={b.color} strokeWidth={2.4} dot={{ r: 3 }} />
                  ))
                ) : (
                  <>
                    <Line type="monotone" dataKey="셀렉스" name="셀렉스 (2026)" stroke="#004EA2" strokeWidth={2.6} dot={{ r: 3.5 }} />
                    <Line type="monotone" dataKey="prev셀렉스" name="셀렉스 (2025)" stroke="#93C5FD" strokeWidth={2} strokeDasharray="5 4" dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="매일우유" name="매일우유 (2026)" stroke="#0D9488" strokeWidth={2.4} dot={{ r: 3.5 }} />
                    <Line type="monotone" dataKey="prev매일우유" name="매일우유 (2025)" stroke="#99F6E4" strokeWidth={2} strokeDasharray="5 4" dot={{ r: 3 }} />
                  </>
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* 등록 브랜드 내 검색 비중 (SOV) */}
        <section className="ml-panel">
          <div className="ml-panel-head">
            <div>
              <h2>등록 브랜드 내 검색 비중 (SOV)</h2>
              <p>같은 출처·기간의 브랜드 절대 검색량 ÷ 등록 브랜드 검색량 합 × 100</p>
            </div>
            <span className="ml-pill">{source}</span>
          </div>

          {!seriesMeta.isAbsolute ? (
            <div className="ml-disabled-notice">
              <span className="material-symbols-outlined" aria-hidden="true">info</span>
              <strong>상대지수 출처 선택 시 SOV 산출 비활성</strong>
              <p>
                `{source}`는 상대지수(0~100)를 제공하므로 절대 검색량 기준 비중(SOV)을 계산하지 않습니다.
                상단 데이터 출처에서 <strong>네이버 검색광고 API (절대량)</strong>를 선택하면 브랜드 SOV를 확인할 수 있습니다.
              </p>
            </div>
          ) : (
            <>
              <div className="ml-donut-top">
                <div className="ml-donut-chart">
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie data={sovData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={52} outerRadius={84} paddingAngle={1.5}>
                        {sovData.map(entry => <Cell key={entry.name} fill={entry.color} />)}
                      </Pie>
                      <Tooltip formatter={v => `${formatNumber(v)}건`} contentStyle={{ borderRadius: 10, border: '1px solid #dbe4f0', fontSize: 12 }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <ul className="ml-donut-legend">
                  {sovData.map(item => (
                    <li key={item.name}>
                      <span className="ml-legend-dot" style={{ background: item.color }} />
                      <span className="ml-legend-name">{item.name}</span>
                      <strong className="ml-legend-pct">{item.share.toFixed(1)}%</strong>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="ml-table-scroll">
                <table className="ml-table ml-compact-table">
                  <thead>
                    <tr>
                      <th>브랜드</th>
                      <th>월간 검색량</th>
                      <th>검색 비중 (SOV)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sovData.map(item => (
                      <tr key={item.name}>
                        <td><strong>{item.name}</strong></td>
                        <td>{formatNumber(item.value)}건</td>
                        <td className="ml-accent-cell"><strong>{item.share.toFixed(1)}%</strong></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      </div>

      {/* 검색어 순위·급상승 & 연관 검색어 */}
      <div className="ml-grid-2">
        <section className="ml-panel">
          <div className="ml-panel-head">
            <div>
              <h2>검색어 순위 · 급상승</h2>
              <p>전기 미관측 검색어는 ‘신규’로 구분하며 증가율 산출에서 제외합니다.</p>
            </div>
            <div className="ml-panel-actions">
              <div className="ml-segment" role="tablist">
                {[
                  { id: 'all', label: '전체' },
                  { id: 'surge', label: '급상승' },
                  { id: 'new', label: '신규' },
                ].map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={rankFilter === tab.id}
                    className={rankFilter === tab.id ? 'active' : ''}
                    onClick={() => setRankFilter(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <button type="button" className="ml-btn-export" onClick={handleExportKeywords}>
                <span className="material-symbols-outlined" aria-hidden="true">download</span>
                엑셀
              </button>
            </div>
          </div>

          <div className="ml-table-scroll">
            <table className="ml-table ml-compact-table">
              <thead>
                <tr>
                  <th>순위</th>
                  <th className="ml-text-left">검색어</th>
                  <th>브랜드</th>
                  <th>검색량</th>
                  <th>증감률</th>
                  <th>순위 변화</th>
                </tr>
              </thead>
              <tbody>
                {filteredKeywords.map(k => (
                  <tr key={k.keyword}>
                    <td><strong>{k.rank}</strong></td>
                    <td className="ml-text-left">
                      <div className="ml-cell-flex">
                        <strong>{k.keyword}</strong>
                        {k.isNew && <span className="ml-state-chip new">신규</span>}
                      </div>
                    </td>
                    <td>{k.brand}</td>
                    <td>{formatNumber(k.volume)}</td>
                    <td>
                      {k.isNew ? (
                        <span className="ml-diff-val neutral">— (신규)</span>
                      ) : (
                        <span className={`ml-diff-val ${(k.growth || 0) >= 0 ? 'positive' : 'negative'}`}>
                          {formatSignedPercent(k.growth)}
                        </span>
                      )}
                    </td>
                    <td>
                      {k.isNew ? 'NEW' : k.rankDelta > 0 ? `▲ ${k.rankDelta}` : k.rankDelta < 0 ? `▼ ${Math.abs(k.rankDelta)}` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="ml-panel">
          <div className="ml-panel-head">
            <div>
              <h2>연관 검색어</h2>
              <p>브랜드·상품·카테고리별 확장 검색 수요 및 경쟁 강도</p>
            </div>
            <span className="ml-pill">총 {filteredRelated.length}건</span>
          </div>
          <div className="ml-table-scroll">
            <table className="ml-table ml-compact-table">
              <thead>
                <tr>
                  <th className="ml-text-left">기준 브랜드·상품</th>
                  <th className="ml-text-left">연관 검색어</th>
                  <th>월 검색량</th>
                  <th>전월 대비</th>
                  <th>경쟁도</th>
                </tr>
              </thead>
              <tbody>
                {filteredRelated.map(r => (
                  <tr key={r.related}>
                    <td className="ml-text-left">{r.seed}</td>
                    <td className="ml-text-left"><strong>{r.related}</strong></td>
                    <td>{formatNumber(r.volume)}</td>
                    <td className="ml-pos-text">+{r.growth.toFixed(1)}%</td>
                    <td>
                      <span className={`ml-tag-pill`}>{r.competition}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* 검색 수요 · 광고 성과 비교 (복합그래프 + 표) */}
      <section className="ml-panel">
        <div className="ml-panel-head">
          <div>
            <h2>검색 수요 · 광고 성과 비교</h2>
            <p>좌축: 셀렉스 검색 수요 ({source}, {seriesMeta.unit}) · 우축: {comboMetricLabel}</p>
          </div>
          <div className="ml-segment" role="tablist">
            {[
              { id: 'adRevenue', label: '광고매출' },
              { id: 'adSpend', label: '광고비' },
              { id: 'adClicks', label: '클릭수' },
            ].map(m => (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={comboAdMetric === m.id}
                className={comboAdMetric === m.id ? 'active' : ''}
                onClick={() => setComboAdMetric(m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
        <div className="ml-chart-wrap" style={{ height: 290 }}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={monthlySeries} margin={{ top: 12, right: 20, left: 10, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e9eef6" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 12 }} axisLine={{ stroke: '#e2e8f0' }} tickLine={false} />
              <YAxis
                yAxisId="left"
                tickFormatter={v => (seriesMeta.isAbsolute ? formatCompactAxis(v, false) : v)}
                tick={{ fill: '#004EA2', fontSize: 11.5 }}
                axisLine={false}
                tickLine={false}
                width={58}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                tickFormatter={v => formatCompactAxis(v, comboAdMetric !== 'adClicks')}
                tick={{ fill: '#0D9488', fontSize: 11.5 }}
                axisLine={false}
                tickLine={false}
                width={62}
              />
              <Tooltip
                formatter={(v, name) => [
                  name.includes('검색')
                    ? (seriesMeta.isAbsolute ? `${formatNumber(v)}건` : `${v} 지수`)
                    : comboAdMetric === 'adClicks' ? `${formatNumber(v)}회` : formatMoney(v),
                  name,
                ]}
                contentStyle={{ borderRadius: 10, border: '1px solid #dbe4f0', fontSize: 12 }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar yAxisId="right" dataKey={comboAdMetric} name={comboMetricLabel} fill="#0D948833" stroke="#0D9488" radius={[4, 4, 0, 0]} maxBarSize={36} />
              <Line yAxisId="left" type="monotone" dataKey="셀렉스" name={`검색 수요 (${seriesMeta.unit})`} stroke="#004EA2" strokeWidth={2.8} dot={{ r: 4 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </section>

      <AiInsightCard
        title="AI 트렌드 분석"
        evidence={[
          '셀렉스 검색 수요가 11월 35.8만건(전월 대비 +11.2%, 전년 동기 대비 +28.8%)으로 경쟁 브랜드(하이뮨 29.4만건) 대비 우위를 확대했습니다.',
          '식이섬유 카테고리 ‘썬화이버 당솔브’(+76.4%) 및 연관 키워드 ‘식후 혈당 스파이크 식이섬유’(+78.4%, 경쟁도 낮음)가 가장 빠른 성장세를 기록했습니다.',
        ]}
        operations={[
          '신규 관측 검색어 ‘셀렉스 락토프리 프로틴’(4.1만건)과 ‘식후 혈당 구아검 식이섬유’(3.5만건)가 11월 들어 신규 진입했습니다.',
          '검색 수요 상승 구간(8월·11월)에 광고비·광고매출이 동행 상승하는 높은 양의 상관성이 확인됩니다.',
        ]}
        checks={[
          '경쟁도가 낮은 급상승 연관 키워드(‘식후 혈당 스파이크 식이섬유’, ‘락토프리 단백질 분말’)의 네이버 파워링크 확장 입찰 즉시 검토 권장',
        ]}
        onAskAi={() => onAskAi('최근 검색 수요가 급상승한 매일유업·셀렉스 카테고리와 신규 키워드 운영 기회를 정리해줘')}
      />

      <TargetManagerModal
        open={targetModalOpen}
        onClose={() => setTargetModalOpen(false)}
        title="검색 트렌드 모니터링 대상 등록 · 관리"
        subtitle="브랜드·상품·카테고리별 비교 검색어 집합을 등록·수정·삭제할 수 있습니다."
        columns={[
          { key: 'type', label: '구분' },
          { key: 'name', label: '대상명' },
          { key: 'category', label: '카테고리' },
          { key: 'keywords', label: '등록 검색어' },
        ]}
        items={targets}
        addFields={[
          { key: 'name', label: '대상명', placeholder: '브랜드/상품명 (예: 바리스타룰스)' },
          { key: 'category', label: '카테고리', placeholder: '카테고리 (예: 커피)' },
          { key: 'keywords', label: '검색어', placeholder: '대표 검색어 (쉼표 구분)' },
        ]}
        onToggle={id => {
          setTargets(prev => prev.map(t => (t.id === id ? { ...t, active: !t.active } : t)));
          onNotify?.('트렌드 모니터링 대상 활성 상태를 변경했습니다.');
        }}
        onDelete={id => {
          setTargets(prev => prev.filter(t => t.id !== id));
          onNotify?.('모니터링 대상을 삭제했습니다.');
        }}
        onAdd={form => {
          setTargets(prev => [
            ...prev,
            {
              id: `tt-${Date.now()}`,
              type: '브랜드',
              name: form.name.trim(),
              category: form.category?.trim() || '기타',
              keywords: form.keywords?.trim() || form.name.trim(),
              active: true,
            },
          ]);
          onNotify?.(`'${form.name.trim()}'을(를) 검색 트렌드 대상에 등록했습니다.`);
        }}
      />
    </div>
  );
}
