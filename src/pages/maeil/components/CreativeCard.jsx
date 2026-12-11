import { useState } from 'react';
import BrandCiVisual from './BrandCiVisual';
import MediaLogo from './MediaLogo';
import {
  formatMoney,
  formatMoneyCompact,
  formatNumber,
  formatPercent,
  formatRoas,
  formatSignedPercent,
  formatSignedPp,
} from '../utils/format';

// 사람인 소재리포트 3D Flip 카드 규격 (1열 4개 배치 + 핵심 지표 가독성 강화)
export default function CreativeCard({ item, hasCompare, compareShort, onSelectForAb }) {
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

  const brandLineDisplay =
    item.brandLine && item.brandLine !== '미분류(미등록 브랜드)' ? item.brandLine : '미분류';

  return (
    <div className={`ml-creative-card ml-flip-container${isFlipped ? ' flipped' : ''}`}>
      <div className="ml-flip-inner">
        {/* 앞면: 공식 광고 소재 썸네일 + 7대 분류 속성 + 핵심 요약 지표 */}
        <div className="ml-flip-front">
          <div className="ml-cr-thumb" onClick={toggleFlip} title="클릭하여 상세 비교 지표 확인">
            <BrandCiVisual
              brand={item.brand}
              brandLine={item.brandLine}
              format={`${item.creativeFormat || item.format} · ${item.creativeSpec || '1:1'}`}
              tags={item.tags}
              image={item.imageType === '이미지없음' ? null : item.image}
              alt={item.title}
              compact
              cleanPhoto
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

            {/* 7대 표준 소재 속성 (소재포맷 / 소재규격 / 브랜드 / 브랜드라인 / USP / 소재구분 / 이미지구분) */}
            <div className="ml-cr-attr-grid" aria-label="소재 분류 속성">
              <span className="ml-cr-attr-chip brand" title="브랜드 / 브랜드라인">
                {item.brand} · {brandLineDisplay}
              </span>
              <span className="ml-cr-attr-chip primary" title="USP">USP · {item.usp}</span>
              <span className="ml-cr-attr-chip teal" title="소재구분">{item.creativeType}</span>
              <span className="ml-cr-attr-chip" title="이미지구분">{item.imageType}</span>
              <span className="ml-cr-attr-chip" title="소재포맷 · 규격">
                {item.creativeFormat || item.format} ({item.creativeSpec})
              </span>
            </div>

            {/* 핵심 2대 지표 하이라이트 박스 */}
            <div className="ml-cr-hero-grid">
              <div className="ml-cr-hero-box">
                <span className="ml-cr-hero-label">광고매출</span>
                <strong className="ml-cr-hero-val">{formatMoneyCompact(item.adRevenue)}</strong>
                <div className="ml-cr-hero-sub">
                  {renderDelta(item.adRevenueRate) || <span className="ml-cr-delta muted">비교 없음</span>}
                </div>
              </div>
              <div className="ml-cr-hero-box accent">
                <span className="ml-cr-hero-label">ROAS</span>
                <strong className="ml-cr-hero-val">{formatRoas(item.roas, 0)}</strong>
                <div className="ml-cr-hero-sub">
                  {renderDelta(item.roasPp, true) || <span className="ml-cr-delta muted">비교 없음</span>}
                </div>
              </div>
            </div>

            {/* 보조 핵심 4개 지표 (1행 1지표, 여백 확보) */}
            <div className="ml-cr-metrics">
              <div className="ml-cr-metric-row">
                <span className="label">광고비</span>
                <span className="val">
                  {formatMoneyCompact(item.spend)}
                  {renderDelta(item.spendRate, false, true)}
                </span>
              </div>
              <div className="ml-cr-metric-row">
                <span className="label">구매전환수</span>
                <span className="val accent">
                  {formatNumber(item.conversions)}건
                  <small className="ml-cr-sub-unit">CVR {formatPercent(item.cvr, 2)}</small>
                </span>
              </div>
              <div className="ml-cr-metric-row">
                <span className="label">CTR · CPC</span>
                <span className="val">
                  {formatPercent(item.ctr, 2)} · {formatMoney(item.cpc)}
                </span>
              </div>
              <div className="ml-cr-metric-row">
                <span className="label">CPA</span>
                <span className="val">
                  {formatMoney(item.cpa)}
                  {renderDelta(item.cpaRate, false, true)}
                </span>
              </div>
            </div>
          </div>

          <div className="ml-cr-footer-group">
            <button type="button" className="ml-cr-footer" onClick={toggleFlip}>
              당기·비교기 전체 지표 (10개)
            </button>
            {onSelectForAb && (
              <button
                type="button"
                className="ml-cr-footer ab"
                onClick={e => {
                  e.stopPropagation();
                  onSelectForAb(item);
                }}
              >
                A/B 비교
              </button>
            )}
          </div>
        </div>

        {/* 뒷면: 당기 vs 비교기 vs 증감 10개 전체 지표 */}
        <div className="ml-flip-back">
          <div className="ml-back-header">
            <div>
              <h4>소재 상세 성과 비교</h4>
              <small>{item.brand} · {item.media}</small>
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
              <strong>{formatMoneyCompact(item.spend)}</strong>
              <span>{hasCompare ? formatMoneyCompact(item.prevSpend) : '—'}</span>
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
              <strong>{formatMoneyCompact(item.adRevenue)}</strong>
              <span>{hasCompare ? formatMoneyCompact(item.prevAdRevenue) : '—'}</span>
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
