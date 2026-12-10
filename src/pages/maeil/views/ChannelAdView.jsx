import { useMemo, useState } from 'react';
import KpiCompareCards from '../components/KpiCompareCards';
import ComparisonTable from '../components/ComparisonTable';
import AiInsightCard from '../components/AiInsightCard';
import MediaLogo from '../components/MediaLogo';
import { BrandBadge } from '../components/BrandCiVisual';
import { groupByDimension, computeMetrics } from '../utils/aggregation';
import { downloadTableExcel } from '../utils/exportExcel';
import {
  formatCompactAxis,
  formatMoney,
  formatNumber,
  formatPercent,
  formatRoas,
  formatSignedMoney,
  formatSignedPp,
} from '../utils/format';

export default function ChannelAdView({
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
  const [barMetric, setBarMetric] = useState('adRevenue');

  // 자사몰 / 네이버 스토어 두 그룹별 브랜드 TOP5 + 동일 가로 눈금 적용
  const { groups, maxValue, ticks } = useMemo(() => {
    const channelOrder = [
      { key: '자사몰', label: '자사몰 (매일다이렉트·셀렉스몰)', color: '#004EA2' },
      { key: '스토어', label: '네이버 스토어', color: '#0D9488' },
    ];

    const built = channelOrder.map(ch => {
      const chRows = rows.filter(r => r.channel === ch.key);
      const byBrand = groupByDimension(chRows, 'brand', hasCompare, barMetric).items.slice(0, 5);
      return {
        ...ch,
        items: byBrand.map(b => ({
          brand: b.label,
          value: b.current[barMetric] || 0,
          roas: b.current.roas,
        })),
      };
    });

    const rawMax = Math.max(
      1,
      ...built.flatMap(g => g.items.map(i => i.value))
    );
    // 깔끔한 동일 눈금 상한 계산
    const step = Math.pow(10, Math.floor(Math.log10(rawMax)));
    const niceMax = Math.ceil(rawMax / (step / 2)) * (step / 2);
    const tickValues = [0, 0.25, 0.5, 0.75, 1].map(r => Math.round(niceMax * r));

    return { groups: built, maxValue: niceMax, ticks: tickValues };
  }, [rows, hasCompare, barMetric]);

  const aiSummaryText = useMemo(() => {
    const byChannel = groupByDimension(rows, 'channel', hasCompare, 'adRevenue').items;
    const byMedia = groupByDimension(rows, 'media', hasCompare, 'adRevenue').items;
    const topMedia = [...byMedia].sort((a, b) => Math.abs(b.diff?.adRevenue || 0) - Math.abs(a.diff?.adRevenue || 0))[0];
    const topCamp = [...rows].sort((a, b) => Math.abs((b.adRevenue - (b.prevAdRevenue || 0))) - Math.abs((a.adRevenue - (a.prevAdRevenue || 0))))[0];

    const channelLines = byChannel.map(c =>
      `${c.label === '스토어' ? '네이버 스토어' : c.label}은 당기 광고매출 ${formatMoney(c.current.adRevenue)}${hasCompare ? ` (${formatSignedMoney(c.diff?.adRevenue)})` : ''}, ROAS ${formatRoas(c.current.roas, 1)}${hasCompare ? ` (${formatSignedPp(c.diff?.roasPp)})` : ''}`
    );

    return `${channelLines.join('이며, ')}를 기록했습니다. 차이가 가장 큰 매체는 ${topMedia ? `${topMedia.label}(광고매출 ${formatMoney(topMedia.current.adRevenue)}, ROAS ${formatRoas(topMedia.current.roas, 1)})` : '주요 검색매체'}이며, 핵심 견인 캠페인은 '${topCamp ? `${topCamp.campaign}` : '주력 캠페인'}'(광고매출 ${topCamp ? formatMoney(topCamp.adRevenue) : '—'})입니다.`;
  }, [rows, hasCompare]);

  const tableRows = useMemo(
    () => [...rows].map(r => ({ ...r, m: computeMetrics(r) })).sort((a, b) => b.adRevenue - a.adRevenue),
    [rows]
  );

  const handleExport = () => {
    downloadTableExcel({
      filename: 'maeil_channel_performance',
      title: '판매채널별 성과 테이블',
      periodLabel,
      compareLabel,
      filterSummary,
      headers: ['판매채널', '매체', '브랜드', '노출', '클릭', 'CTR(%)', 'CPC(원)', '광고비(원)', '구매전환수', '광고매출(원)', 'CVR(%)', 'ROAS(%)'],
      rows: tableRows.map(r => [
        r.channel === '스토어' ? '네이버 스토어' : r.channel,
        r.media,
        r.brand,
        r.impressions,
        r.clicks,
        r.m.ctr != null ? (r.m.ctr * 100).toFixed(2) : '—',
        r.m.cpc != null ? Math.round(r.m.cpc) : '—',
        r.spend,
        r.conversions,
        r.adRevenue,
        r.m.cvr != null ? (r.m.cvr * 100).toFixed(2) : '—',
        r.m.roas != null ? r.m.roas.toFixed(1) : '—',
      ]),
    });
    onNotify?.('판매채널별 성과 테이블을 엑셀(CSV)로 다운로드했습니다.');
  };

  return (
    <div className="ml-view">
      <KpiCompareCards total={total} hasCompare={hasCompare} compareShort={compareShort} />

      <section className="ml-panel">
        <div className="ml-panel-head">
          <div>
            <h2>판매채널별 성과 (브랜드 TOP 5)</h2>
            <p>자사몰과 네이버 스토어 두 그룹에 동일한 가로축 눈금을 적용하여 브랜드별 상위 5개 성과를 직접 비교합니다.</p>
          </div>
          <div className="ml-segment" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={barMetric === 'adRevenue'}
              className={barMetric === 'adRevenue' ? 'active' : ''}
              onClick={() => setBarMetric('adRevenue')}
            >
              광고매출
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={barMetric === 'spend'}
              className={barMetric === 'spend' ? 'active' : ''}
              onClick={() => setBarMetric('spend')}
            >
              광고비
            </button>
          </div>
        </div>

        <div className="ml-channel-bars">
          {groups.map(group => (
            <div key={group.key} className="ml-channel-group">
              <div className="ml-channel-group-head">
                <span className="ml-channel-dot" style={{ background: group.color }} />
                <strong>{group.label}</strong>
                <small>TOP {group.items.length}</small>
              </div>
              {group.items.length === 0 ? (
                <p className="ml-empty-inline">해당 판매채널에 선택된 데이터가 없습니다.</p>
              ) : (
                <div className="ml-hbar-list">
                  {group.items.map((item, idx) => {
                    const widthPct = Math.max(2, (item.value / maxValue) * 100);
                    return (
                      <div key={item.brand} className="ml-hbar-row">
                        <div className="ml-hbar-label">
                          <span className="ml-rank-num">{idx + 1}</span>
                          <span className="ml-hbar-brand" title={item.brand}>{item.brand}</span>
                        </div>
                        <div className="ml-hbar-track">
                          <div
                            className="ml-hbar-fill"
                            style={{ width: `${widthPct}%`, background: group.color }}
                          />
                        </div>
                        <div className="ml-hbar-val">
                          <strong>{formatMoney(item.value)}</strong>
                          <small>ROAS {formatRoas(item.roas, 0)}</small>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))}

          {/* 두 채널 공통 가로축 눈금 */}
          <div className="ml-shared-axis" aria-hidden="true">
            <div className="ml-axis-spacer" />
            <div className="ml-axis-scale">
              {ticks.map((t, i) => (
                <span key={i}>{formatCompactAxis(t, true)}</span>
              ))}
            </div>
            <div className="ml-axis-right-spacer" />
          </div>
        </div>
      </section>

      <ComparisonTable
        title="분류별 성과 비교"
        rows={rows}
        mode="ad"
        defaultDimension="channel"
        hasCompare={hasCompare}
        periodLabel={periodLabel}
        compareLabel={compareLabel}
        compareShort={compareShort}
        filterSummary={filterSummary}
        onNotify={onNotify}
      />

      <AiInsightCard
        title="AI 성과 분석 (채널별 효율 비교)"
        summaryText={aiSummaryText}
        onAskAi={() => onAskAi('자사몰과 네이버 스토어의 ROAS·실매출 효율을 비교해줘')}
      />

      <section className="ml-panel">
        <div className="ml-panel-head">
          <div>
            <h2>판매채널별 성과 테이블</h2>
            <p>판매채널 · 매체 · 브랜드 단위 상세 성과</p>
          </div>
          <div className="ml-panel-actions">
            <span className="ml-pill">총 {tableRows.length}건</span>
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
                <th className="ml-text-left">판매채널</th>
                <th className="ml-text-left">매체</th>
                <th className="ml-text-left">브랜드</th>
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
              {tableRows.map(r => (
                <tr key={r.id}>
                  <td>
                    <span className={`ml-channel-pill ${r.channel === '자사몰' ? 'own' : 'store'}`}>
                      {r.channel === '스토어' ? '네이버 스토어' : r.channel}
                    </span>
                  </td>
                  <td className="ml-text-left">
                    <div className="ml-cell-flex">
                      <MediaLogo media={r.media} size={18} />
                      <span>{r.media}</span>
                    </div>
                  </td>
                  <td className="ml-text-left">
                    <div className="ml-cell-flex">
                      <BrandBadge brand={r.brand} size={20} />
                      <strong>{r.brand}</strong>
                    </div>
                  </td>
                  <td>{formatNumber(r.impressions)}</td>
                  <td>{formatNumber(r.clicks)}</td>
                  <td>{formatPercent(r.m.ctr, 2)}</td>
                  <td>{formatMoney(r.m.cpc)}</td>
                  <td>{formatMoney(r.spend)}</td>
                  <td className="ml-accent-cell">{formatNumber(r.conversions)}</td>
                  <td><strong>{formatMoney(r.adRevenue)}</strong></td>
                  <td>{formatPercent(r.m.cvr, 2)}</td>
                  <td className="ml-accent-cell"><strong>{formatRoas(r.m.roas, 1)}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
