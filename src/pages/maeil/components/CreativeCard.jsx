import { useState } from 'react';
import BrandCiVisual from './BrandCiVisual';
import MediaLogo from './MediaLogo';
import {
  formatMoney,
  formatNumber,
  formatPercent,
  formatRoas,
  formatSignedPercent,
  formatSignedPp,
} from '../utils/format';

// 사람인 소재리포트 3D Flip 카드 규격을 매일유업 제안 대시보드에 맞춰 확장 적용
export default function CreativeCard({ item, hasCompare, compareShort }) {
  const [isFlipped, setIsFlipped] = useState(false);

  const toggleFlip = e => {
    e.stopPropagation();
    setIsFlipped(prev => !prev);
  };

  const renderDelta = (val, isPp = false, inverse = false) => {
    if (!hasCompare || val == null) return null;
    const positive = inverse ? val <= 0 : val >= 0;
    return (
      <span className={`ml-cr-delta ${positive ? 'pos' : 'neg'}`}>
        {isPp ? formatSignedPp(val, 1) : formatSignedPercent(val, 1)}
      </span>
    );
  };

  return (
    <div className={`ml-creative-card ml-flip-container${isFlipped ? ' flipped' : ''}`}>
      <div className="ml-flip-inner">
        {/* 앞면: 브랜드 CI 썸네일 + 핵심 지표 (당기 & 증감) */}
        <div className="ml-flip-front">
          <div className="ml-cr-thumb" onClick={toggleFlip} title="클릭하여 상세 비교 지표 확인">
            <BrandCiVisual
              brand={item.brand}
              brandLine={item.brandLine}
              format={item.format}
              tags={item.tags}
            />
          </div>

          <div className="ml-cr-body">
            <div className="ml-cr-media-row">
              <MediaLogo media={item.media} size={18} />
              <span className="ml-cr-media-name">{item.media}</span>
              <span className={`ml-cr-goal ${item.goalMet ? 'met' : 'review'}`}>
                {item.goalMet ? '목표 충족' : '점검 필요'}
              </span>
            </div>

            <h3 className="ml-cr-title" title={item.title}>{item.title}</h3>

            <div className="ml-cr-metrics">
              <div className="ml-cr-metric-row">
                <span className="label">광고비</span>
                <span className="val">
                  {formatMoney(item.spend)}
                  {renderDelta(item.spendRate, false, true)}
                </span>
              </div>
              <div className="ml-cr-metric-row">
                <span className="label">노출 / 클릭</span>
                <span className="val">
                  {formatNumber(item.impressions)} / {formatNumber(item.clicks)}
                </span>
              </div>
              <div className="ml-cr-metric-row">
                <span className="label">CTR / CPC</span>
                <span className="val">
                  {formatPercent(item.ctr, 2)} · {formatMoney(item.cpc)}
                </span>
              </div>
              <div className="ml-cr-metric-row">
                <span className="label">구매전환수 (CVR)</span>
                <span className="val accent">
                  {formatNumber(item.conversions)}건 ({formatPercent(item.cvr, 2)})
                </span>
              </div>
              <div className="ml-cr-metric-row">
                <span className="label">광고매출</span>
                <span className="val accent">
                  {formatMoney(item.adRevenue)}
                  {renderDelta(item.adRevenueRate)}
                </span>
              </div>
              <div className="ml-cr-metric-row">
                <span className="label">ROAS / CPA</span>
                <span className="val accent">
                  {formatRoas(item.roas, 0)} {renderDelta(item.roasPp, true)}
                </span>
              </div>
            </div>
          </div>

          <button type="button" className="ml-cr-footer" onClick={toggleFlip}>
            당기·비교기 상세 지표 확인
          </button>
        </div>

        {/* 뒷면: 당기 vs 비교기 vs 차이 상세 비교 */}
        <div className="ml-flip-back">
          <div className="ml-back-header">
            <div>
              <h4>소재 상세 성과 비교</h4>
              <small>{item.brand} · {item.format}</small>
            </div>
            <button type="button" className="ml-back-close" onClick={toggleFlip} aria-label="앞면으로 돌아가기">
              ×
            </button>
          </div>

          <div className="ml-back-content">
            <div className="ml-back-row head">
              <span>지표</span>
              <span>당기</span>
              <span>{hasCompare ? compareShort : '비교기'}</span>
              <span>증감</span>
            </div>
            <div className="ml-back-row">
              <span>광고비</span>
              <strong>{formatMoney(item.spend)}</strong>
              <span>{hasCompare ? formatMoney(item.prevSpend) : '—'}</span>
              <span>{renderDelta(item.spendRate, false, true) || '—'}</span>
            </div>
            <div className="ml-back-row">
              <span>노출수</span>
              <strong>{formatNumber(item.impressions)}</strong>
              <span>{hasCompare ? formatNumber(item.prevImpressions) : '—'}</span>
              <span>{renderDelta(item.impressionsRate) || '—'}</span>
            </div>
            <div className="ml-back-row">
              <span>클릭수</span>
              <strong>{formatNumber(item.clicks)}</strong>
              <span>{hasCompare ? formatNumber(item.prevClicks) : '—'}</span>
              <span>{renderDelta(item.clicksRate) || '—'}</span>
            </div>
            <div className="ml-back-row">
              <span>CTR</span>
              <strong>{formatPercent(item.ctr, 2)}</strong>
              <span>{hasCompare ? formatPercent(item.prevCtr, 2) : '—'}</span>
              <span>{renderDelta(item.ctrPp, true) || '—'}</span>
            </div>
            <div className="ml-back-row">
              <span>CPC</span>
              <strong>{formatMoney(item.cpc)}</strong>
              <span>{hasCompare ? formatMoney(item.prevCpc) : '—'}</span>
              <span>{renderDelta(item.cpcRate, false, true) || '—'}</span>
            </div>
            <div className="ml-back-row">
              <span>전환수</span>
              <strong>{formatNumber(item.conversions)}건</strong>
              <span>{hasCompare ? `${formatNumber(item.prevConversions)}건` : '—'}</span>
              <span>{renderDelta(item.conversionsRate) || '—'}</span>
            </div>
            <div className="ml-back-row">
              <span>CVR</span>
              <strong>{formatPercent(item.cvr, 2)}</strong>
              <span>{hasCompare ? formatPercent(item.prevCvr, 2) : '—'}</span>
              <span>{renderDelta(item.cvrPp, true) || '—'}</span>
            </div>
            <div className="ml-back-row">
              <span>CPA</span>
              <strong>{formatMoney(item.cpa)}</strong>
              <span>{hasCompare ? formatMoney(item.prevCpa) : '—'}</span>
              <span>{renderDelta(item.cpaRate, false, true) || '—'}</span>
            </div>
            <div className="ml-back-row highlight">
              <span>광고매출</span>
              <strong>{formatMoney(item.adRevenue)}</strong>
              <span>{hasCompare ? formatMoney(item.prevAdRevenue) : '—'}</span>
              <span>{renderDelta(item.adRevenueRate) || '—'}</span>
            </div>
            <div className="ml-back-row highlight">
              <span>ROAS</span>
              <strong>{formatRoas(item.roas, 1)}</strong>
              <span>{hasCompare ? formatRoas(item.prevRoas, 1) : '—'}</span>
              <span>{renderDelta(item.roasPp, true) || '—'}</span>
            </div>
          </div>

          <button type="button" className="ml-cr-footer" onClick={toggleFlip}>
            카드로 돌아가기
          </button>
        </div>
      </div>
    </div>
  );
}
