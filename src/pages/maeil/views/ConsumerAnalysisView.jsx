import { Fragment, useMemo } from 'react';
import {
  CONSUMER_SEGMENT_DATA,
  COHORT_REPURCHASE_DATA,
  CROSS_CHANNEL_DATA,
} from '../data/mockData';
import { PERIOD_PRESETS, COMPARE_PRESETS } from '../data/constants';
import { downloadTableExcel } from '../utils/exportExcel';
import {
  calcGrowthRate,
  formatMoney,
  formatNumber,
  formatSignedPercent,
  formatSignedPp,
  safeDiv,
} from '../utils/format';

function DeltaInline({ value, isPp = false }) {
  if (value == null || Number.isNaN(value)) return <span className="ml-diff-val neutral">—</span>;
  const cls = value === 0 ? 'neutral' : value > 0 ? 'positive' : 'negative';
  return (
    <span className={`ml-diff-val ${cls}`}>
      {isPp ? formatSignedPp(value, 1) : formatSignedPercent(value, 1)}
    </span>
  );
}

function getCohortHeatColor(val) {
  if (val == null) return 'transparent';
  if (val >= 40) return 'rgba(0, 78, 162, 0.22)';
  if (val >= 32) return 'rgba(0, 78, 162, 0.14)';
  if (val >= 23) return 'rgba(0, 78, 162, 0.09)';
  return 'rgba(0, 78, 162, 0.05)';
}

export default function ConsumerAnalysisView({
  filters,
  hasCompare,
  periodLabel,
  compareLabel,
  compareShort,
  filterSummary,
  onNotify,
}) {
  const periodPreset = PERIOD_PRESETS.find(p => p.id === filters.periodPreset) || PERIOD_PRESETS[0];
  const comparePreset = COMPARE_PRESETS.find(c => c.id === filters.comparePreset) || COMPARE_PRESETS[0];
  const scale = periodPreset.scale;
  const cmpFactor = comparePreset.factor;

  const channelSegments = useMemo(() => {
    return CONSUMER_SEGMENT_DATA.filter(
      ch => !filters.channel.length || filters.channel.includes(ch.channel)
    ).map(ch => {
      const segs = ch.segments.map(s => {
        const buyers = Math.round(s.buyers * scale);
        const orders = Math.round(s.orders * scale);
        const revenue = Math.round(s.revenue * scale);
        const aov = safeDiv(revenue, orders);

        const prevBuyers = hasCompare ? Math.round(s.prevBuyers * scale * cmpFactor) : null;
        const prevOrders = hasCompare ? Math.round(s.prevOrders * scale * cmpFactor) : null;
        const prevRevenue = hasCompare ? Math.round(s.prevRevenue * scale * cmpFactor) : null;
        const prevAov = hasCompare ? safeDiv(prevRevenue, prevOrders) : null;

        return {
          ...s,
          buyers,
          orders,
          revenue,
          aov,
          prevBuyers,
          prevOrders,
          prevRevenue,
          prevAov,
          buyersRate: calcGrowthRate(buyers, prevBuyers),
          ordersRate: calcGrowthRate(orders, prevOrders),
          revenueRate: calcGrowthRate(revenue, prevRevenue),
          aovRate: calcGrowthRate(aov, prevAov),
        };
      });

      const currTotalBuyers = segs.reduce((acc, x) => acc + x.buyers, 0);
      const prevTotalBuyers = hasCompare ? segs.reduce((acc, x) => acc + (x.prevBuyers || 0), 0) : 0;

      const newSeg = segs[0];
      const retSeg = segs[1];

      return {
        ...ch,
        segments: segs,
        currTotalBuyers,
        prevTotalBuyers,
        currNewPct: currTotalBuyers ? (newSeg.buyers / currTotalBuyers) * 100 : 0,
        currRetPct: currTotalBuyers ? (retSeg.buyers / currTotalBuyers) * 100 : 0,
        prevNewPct: prevTotalBuyers ? ((newSeg.prevBuyers || 0) / prevTotalBuyers) * 100 : 0,
        prevRetPct: prevTotalBuyers ? ((retSeg.prevBuyers || 0) / prevTotalBuyers) * 100 : 0,
      };
    });
  }, [filters.channel, scale, cmpFactor, hasCompare]);

  const handleExportConsumer = () => {
    const exportRows = [];
    channelSegments.forEach(ch => {
      ch.segments.forEach(s => {
        if (hasCompare) {
          exportRows.push([ch.channelLabel, s.type, compareShort, s.prevBuyers, s.prevOrders, s.prevRevenue, Math.round(s.prevAov || 0)]);
        }
        exportRows.push([ch.channelLabel, s.type, '당기', s.buyers, s.orders, s.revenue, Math.round(s.aov || 0)]);
        if (hasCompare) {
          exportRows.push([
            ch.channelLabel,
            s.type,
            '증감',
            formatSignedPercent(s.buyersRate),
            formatSignedPercent(s.ordersRate),
            formatSignedPercent(s.revenueRate),
            formatSignedPercent(s.aovRate),
          ]);
        }
      });
    });

    downloadTableExcel({
      filename: 'maeil_consumer_new_returning',
      title: '신규·기존 구매 성과 비교표',
      periodLabel,
      compareLabel,
      filterSummary,
      headers: ['판매채널', '고객구분', '기간구분', '구매자 수(명)', '주문수(건)', '실매출(원)', '객단가(원)'],
      rows: exportRows,
    });
    onNotify?.('신규·기존 구매 성과 비교표를 엑셀(CSV)로 다운로드했습니다.');
  };

  const handleExportCohort = () => {
    downloadTableExcel({
      filename: 'maeil_consumer_cohort_repurchase',
      title: '첫 구매 후 재구매율 (코호트)',
      periodLabel,
      compareLabel,
      filterSummary,
      headers: ['첫 구매월', '첫 구매자 수(명)', '30일 이내 재구매율(%)', '60일 이내 재구매율(%)', '90일 이내 재구매율(%)'],
      rows: COHORT_REPURCHASE_DATA.map(c => [
        c.month,
        c.firstBuyers,
        c.d30 != null ? `${c.d30.toFixed(1)}%` : '집계 중',
        c.d60 != null ? `${c.d60.toFixed(1)}%` : '집계 중',
        c.d90 != null ? `${c.d90.toFixed(1)}%` : '집계 중',
      ]),
    });
    onNotify?.('첫 구매 후 재구매율 표를 엑셀(CSV)로 다운로드했습니다.');
  };

  const rowSpan = hasCompare ? 3 : 1;

  return (
    <div className="ml-view">
      {/* 1. 신규·기존 구매자 구성 (100% 누적 가로 막대) */}
      <section className="ml-panel">
        <div className="ml-panel-head">
          <div>
            <h2>신규 · 기존 구매자 구성</h2>
            <p>판매채널별 비교기·당기 100% 누적 가로 막대 (막대 안: 비중 %, 우측: 구매자 수 명)</p>
          </div>
          <div className="ml-inline-legend">
            <span><i className="ml-dot primary" /> 신규 구매자</span>
            <span><i className="ml-dot teal" /> 기존 구매자</span>
          </div>
        </div>

        <div className="ml-stacked-channels">
          {channelSegments.map(ch => (
            <div key={ch.channel} className="ml-stacked-channel-card">
              <h3>{ch.channelLabel}</h3>

              {hasCompare && (
                <div className="ml-stacked-row">
                  <span className="ml-row-tag prev">{compareShort}</span>
                  <div className="ml-stacked-bar" role="img" aria-label={`${ch.channelLabel} ${compareShort} 신규 ${ch.prevNewPct.toFixed(1)}%, 기존 ${ch.prevRetPct.toFixed(1)}%`}>
                    <div className="ml-seg new prev" style={{ width: `${ch.prevNewPct}%` }}>
                      <span>신규 {ch.prevNewPct.toFixed(1)}%</span>
                    </div>
                    <div className="ml-seg ret prev" style={{ width: `${ch.prevRetPct}%` }}>
                      <span>기존 {ch.prevRetPct.toFixed(1)}%</span>
                    </div>
                  </div>
                  <div className="ml-stacked-counts">
                    <span>신규 {formatNumber(ch.segments[0].prevBuyers)}명</span>
                    <span>기존 {formatNumber(ch.segments[1].prevBuyers)}명</span>
                    <strong>총 {formatNumber(ch.prevTotalBuyers)}명</strong>
                  </div>
                </div>
              )}

              <div className="ml-stacked-row">
                <span className="ml-row-tag curr">당기</span>
                <div className="ml-stacked-bar" role="img" aria-label={`${ch.channelLabel} 당기 신규 ${ch.currNewPct.toFixed(1)}%, 기존 ${ch.currRetPct.toFixed(1)}%`}>
                  <div className="ml-seg new" style={{ width: `${ch.currNewPct}%` }}>
                    <span>신규 {ch.currNewPct.toFixed(1)}%</span>
                  </div>
                  <div className="ml-seg ret" style={{ width: `${ch.currRetPct}%` }}>
                    <span>기존 {ch.currRetPct.toFixed(1)}%</span>
                  </div>
                </div>
                <div className="ml-stacked-counts">
                  <span>신규 <strong>{formatNumber(ch.segments[0].buyers)}명</strong></span>
                  <span>기존 <strong>{formatNumber(ch.segments[1].buyers)}명</strong></span>
                  <strong className="ml-accent-text">총 {formatNumber(ch.currTotalBuyers)}명</strong>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 2. 신규·기존 구매 성과 비교표 (판매채널 → 신규·기존, 3행 비교) */}
      <section className="ml-panel">
        <div className="ml-panel-head">
          <div>
            <h2>신규 · 기존 구매 성과 비교</h2>
            <p>판매채널별 신규·기존 구매자의 구매자 수·주문수·실매출·객단가 비교 (실매출 증가 고객군 진단)</p>
          </div>
          <button type="button" className="ml-btn-export" onClick={handleExportConsumer}>
            <span className="material-symbols-outlined" aria-hidden="true">download</span>
            엑셀 다운로드
          </button>
        </div>

        <div className="ml-table-scroll">
          <table className="ml-table ml-compare-table">
            <thead>
              <tr>
                <th className="ml-col-center">판매채널</th>
                <th className="ml-col-center">고객군</th>
                <th className="ml-col-period">구분</th>
                <th>구매자 수</th>
                <th>주문수</th>
                <th>실매출</th>
                <th>객단가</th>
              </tr>
            </thead>
            {channelSegments.map(ch => (
              <tbody key={ch.channel} className="ml-tbody-group">
                {ch.segments.map((seg, segIdx) => (
                  <Fragment key={`${ch.channel}-${seg.type}`}>
                    {hasCompare && (
                      <tr className="ml-row-prev">
                        {segIdx === 0 && (
                          <td rowSpan={rowSpan * ch.segments.length} className="ml-dim-cell">
                            <strong>{ch.channelLabel}</strong>
                          </td>
                        )}
                        <td rowSpan={rowSpan} className="ml-subdim-cell">{seg.type}</td>
                        <td className="ml-period-cell"><span className="ml-row-tag prev">{compareShort}</span></td>
                        <td>{formatNumber(seg.prevBuyers)}명</td>
                        <td>{formatNumber(seg.prevOrders)}건</td>
                        <td>{formatMoney(seg.prevRevenue)}</td>
                        <td>{formatMoney(seg.prevAov)}</td>
                      </tr>
                    )}
                    <tr className="ml-row-curr">
                      {!hasCompare && segIdx === 0 && (
                        <td rowSpan={ch.segments.length} className="ml-dim-cell">
                          <strong>{ch.channelLabel}</strong>
                        </td>
                      )}
                      {!hasCompare && <td className="ml-subdim-cell">{seg.type}</td>}
                      <td className="ml-period-cell"><span className="ml-row-tag curr">당기</span></td>
                      <td><strong>{formatNumber(seg.buyers)}명</strong></td>
                      <td>{formatNumber(seg.orders)}건</td>
                      <td className="ml-accent-cell"><strong>{formatMoney(seg.revenue)}</strong></td>
                      <td>{formatMoney(seg.aov)}</td>
                    </tr>
                    {hasCompare && (
                      <tr className="ml-row-diff">
                        <td className="ml-period-cell"><span className="ml-row-tag diff">증감</span></td>
                        <td><DeltaInline value={seg.buyersRate} /></td>
                        <td><DeltaInline value={seg.ordersRate} /></td>
                        <td><DeltaInline value={seg.revenueRate} /></td>
                        <td><DeltaInline value={seg.aovRate} /></td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            ))}
          </table>
        </div>
      </section>

      <div className="ml-grid-2">
        {/* 3. 첫 구매 후 재구매율 코호트 표 */}
        <section className="ml-panel">
          <div className="ml-panel-head">
            <div>
              <h2>첫 구매 후 재구매율 (코호트)</h2>
              <p>첫 구매월 기준 30일·60일·90일 이내 두 번째 구매 고객 비율 (미경과 구간은 집계 중 표시)</p>
            </div>
            <button type="button" className="ml-btn-export" onClick={handleExportCohort}>
              <span className="material-symbols-outlined" aria-hidden="true">download</span>
              엑셀
            </button>
          </div>
          <div className="ml-table-scroll">
            <table className="ml-table ml-cohort-table">
              <thead>
                <tr>
                  <th>첫 구매월</th>
                  <th>첫 구매자 수</th>
                  <th>30일 재구매율</th>
                  <th>60일 재구매율</th>
                  <th>90일 재구매율</th>
                </tr>
              </thead>
              <tbody>
                {COHORT_REPURCHASE_DATA.map(row => (
                  <tr key={row.month}>
                    <td><strong>{row.month}</strong></td>
                    <td>{formatNumber(row.firstBuyers)}명</td>
                    {[row.d30, row.d60, row.d90].map((val, idx) => (
                      <td
                        key={idx}
                        className={val == null ? 'ml-cohort-pending' : 'ml-cohort-cell'}
                        style={{ background: getCohortHeatColor(val) }}
                      >
                        {val == null ? <span className="ml-pending-pill">집계 중</span> : <strong>{val.toFixed(1)}%</strong>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 4. 판매채널 간 교차구매 현황 */}
        <section className="ml-panel">
          <div className="ml-panel-head">
            <div>
              <h2>판매채널 간 교차구매 현황 (90일 이내)</h2>
              <p>기준월 출발 채널 구매자 중 다음 구매가 90일 이내 상대 채널에서 발생한 양방향 비교</p>
            </div>
            <span className="ml-pill">전년 동기 대비 %p</span>
          </div>

          <div className="ml-table-scroll">
            <table className="ml-table ml-compact-table">
              <thead>
                <tr>
                  <th>이동 방향</th>
                  <th>출발 채널 구매자 수</th>
                  <th>상대 채널 다음 구매자 수</th>
                  <th>교차구매율</th>
                  <th>{hasCompare ? `${compareShort} 대비` : '비교'}</th>
                </tr>
              </thead>
              <tbody>
                {CROSS_CHANNEL_DATA.map(row => {
                  const rateDiffPp = hasCompare ? row.rate - row.prevRate : null;
                  return (
                    <tr key={row.id}>
                      <td>
                        <div className="ml-cross-dir">
                          <strong>{row.direction}</strong>
                          <small>{row.note}</small>
                        </div>
                      </td>
                      <td>{formatNumber(row.originBuyers)}명</td>
                      <td className="ml-accent-cell"><strong>{formatNumber(row.crossBuyers)}명</strong></td>
                      <td><strong>{row.rate.toFixed(1)}%</strong></td>
                      <td><DeltaInline value={rateDiffPp} isPp /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="ml-insight-banner">
            <span className="material-symbols-outlined" aria-hidden="true">swap_horiz</span>
            <div>
              <strong>채널 시너지 인사이트</strong>
              <p>
                네이버 스토어 첫 구매 후 자사몰 정기배송으로 전환되는 비중이 전년 대비 <strong>+1.2%p</strong> 상승했습니다.
                자사몰 → 스토어 분산(12.8%)은 멤버십 프로모션 구간에 집중되므로 자사몰 전용 재구매 쿠폰 리마인드를 권장합니다.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
