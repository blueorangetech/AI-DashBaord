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

export default function CreativeCard({ item, hasCompare, compareShort, onSendToAb }) {
  const [isFlipped, setIsFlipped] = useState(false);

  const toggleFlip = e => {
    e.stopPropagation();
    setIsFlipped(prev => !prev);
  };

  const renderDelta = (val, isPp = false, inverse = false) => {
    if (!hasCompare || val == null) return null;
    const positive = inverse ? val <= 0 : val >= 0;
    return (
      <span className={`cr-cr-delta ${positive ? 'pos' : 'neg'}`}>
        {isPp ? formatSignedPp(val, 1) : formatSignedPercent(val, 1)}
      </span>
    );
  };

  return (
    <div className={`cr-creative-card cr-flip-container${isFlipped ? ' flipped' : ''}`}>
      <div className="cr-flip-inner">
        <div className="cr-flip-front">
          <div className="cr-cr-thumb" onClick={toggleFlip} title="클릭하여 상세 비교 지표 확인">
            <BrandCiVisual
              productGroup={item.productGroup}
              productLine={item.productLine}
              format={item.format}
              tags={item.tags}
              image={item.image}
              alt={item.title}
              compact
            />
          </div>

          <div className="cr-cr-body">
            <div className="cr-cr-media-row">
              <MediaLogo media={item.media} size={18} />
              <span className="cr-cr-media-name">{item.media} · {item.device}</span>
              <span className={`cr-cr-goal ${item.goalMet ? 'met' : 'review'}`}>
                {item.goalMet ? '목표 충족' : '점검 필요'}
              </span>
            </div>

            <h3 className="cr-cr-title" title={item.title}>{item.title}</h3>

            <div className="cr-cr-hero-grid">
              <div className="cr-cr-hero-box">
                <span className="cr-cr-hero-label">계약매출</span>
                <strong className="cr-cr-hero-val">{formatMoneyCompact(item.adRevenue)}</strong>
                <div className="cr-cr-hero-sub">
                  {renderDelta(item.adRevenueRate) || <span className="cr-cr-delta muted">비교 없음</span>}
                </div>
              </div>
              <div className="cr-cr-hero-box accent">
                <span className="cr-cr-hero-label">ROAS</span>
                <strong className="cr-cr-hero-val">{formatRoas(item.roas, 0)}</strong>
                <div className="cr-cr-hero-sub">
                  {renderDelta(item.roasPp, true) || <span className="cr-cr-delta muted">비교 없음</span>}
                </div>
              </div>
            </div>

            <div className="cr-cr-metrics">
              <div className="cr-cr-metric-row">
                <span className="label">광고비</span>
                <span className="val">
                  {formatMoneyCompact(item.spend)}
                  {renderDelta(item.spendRate, false, true)}
                </span>
              </div>
              <div className="cr-cr-metric-row">
                <span className="label">가입전환 · 산출</span>
                <span className="val accent">
                  {formatNumber(item.conversions)}건
                  <small className="cr-cr-sub-unit">CVR {formatPercent(item.cvr, 1)}</small>
                </span>
              </div>
              <div className="cr-cr-metric-row">
                <span className="label">CTR · CPC</span>
                <span className="val">
                  {formatPercent(item.ctr, 2)} · {formatMoney(item.cpc)}
                </span>
              </div>
              <div className="cr-cr-metric-row">
                <span className="label">가입 CPA</span>
                <span className="val">
                  {formatMoney(item.cpa)}
                  {renderDelta(item.cpaRate, false, true)}
                </span>
              </div>
            </div>
          </div>

          <div className="cr-cr-footer-bar">
            <button type="button" className="cr-cr-footer" onClick={toggleFlip}>
              상세 10개 지표 보기
            </button>
            {onSendToAb && (
              <button
                type="button"
                className="cr-cr-footer ab"
                onClick={e => {
                  e.stopPropagation();
                  onSendToAb(item.id);
                }}
                title="이 소재를 A/B 테스트 비교로 보내기"
              >
                A/B 비교 ↗
              </button>
            )}
          </div>
        </div>

        <div className="cr-flip-back">
          <div className="cr-back-header">
            <div>
              <h4>소재 상세 성과 비교</h4>
              <small>{item.productGroup} · {item.media}</small>
            </div>
            <button type="button" className="cr-back-close" onClick={toggleFlip} aria-label="앞면으로 돌아가기">
              ×
            </button>
          </div>

          <div className="cr-back-content">
            <div className="cr-back-row head">
              <span>지표</span>
              <span>당기</span>
              <span>{hasCompare ? compareShort : '비교기'}</span>
              <span>증감</span>
            </div>
            <div className="cr-back-row">
              <span>광고비</span>
              <strong>{formatMoneyCompact(item.spend)}</strong>
              <span>{hasCompare ? formatMoneyCompact(item.prevSpend) : '—'}</span>
              <span>{renderDelta(item.spendRate, false, true) || '—'}</span>
            </div>
            <div className="cr-back-row">
              <span>노출수</span>
              <strong>{formatNumber(item.impressions)}</strong>
              <span>{hasCompare ? formatNumber(item.prevImpressions) : '—'}</span>
              <span>{renderDelta(item.impressionsRate) || '—'}</span>
            </div>
            <div className="cr-back-row">
              <span>클릭수</span>
              <strong>{formatNumber(item.clicks)}</strong>
              <span>{hasCompare ? formatNumber(item.prevClicks) : '—'}</span>
              <span>{renderDelta(item.clicksRate) || '—'}</span>
            </div>
            <div className="cr-back-row">
              <span>CTR</span>
              <strong>{formatPercent(item.ctr, 2)}</strong>
              <span>{hasCompare ? formatPercent(item.prevCtr, 2) : '—'}</span>
              <span>{renderDelta(item.ctrPp, true) || '—'}</span>
            </div>
            <div className="cr-back-row">
              <span>보험료 산출</span>
              <strong>{formatNumber(item.quotes)}건</strong>
              <span>{hasCompare ? `${formatNumber(item.prevQuotes)}건` : '—'}</span>
              <span>{renderDelta(item.quotesRate) || '—'}</span>
            </div>
            <div className="cr-back-row">
              <span>가입전환수</span>
              <strong>{formatNumber(item.conversions)}건</strong>
              <span>{hasCompare ? `${formatNumber(item.prevConversions)}건` : '—'}</span>
              <span>{renderDelta(item.conversionsRate) || '—'}</span>
            </div>
            <div className="cr-back-row">
              <span>산출→가입 CVR</span>
              <strong>{formatPercent(item.cvr, 2)}</strong>
              <span>{hasCompare ? formatPercent(item.prevCvr, 2) : '—'}</span>
              <span>{renderDelta(item.cvrPp, true) || '—'}</span>
            </div>
            <div className="cr-back-row">
              <span>가입 CPA</span>
              <strong>{formatMoney(item.cpa)}</strong>
              <span>{hasCompare ? formatMoney(item.prevCpa) : '—'}</span>
              <span>{renderDelta(item.cpaRate, false, true) || '—'}</span>
            </div>
            <div className="cr-back-row highlight">
              <span>계약매출</span>
              <strong>{formatMoneyCompact(item.adRevenue)}</strong>
              <span>{hasCompare ? formatMoneyCompact(item.prevAdRevenue) : '—'}</span>
              <span>{renderDelta(item.adRevenueRate) || '—'}</span>
            </div>
            <div className="cr-back-row highlight">
              <span>ROAS</span>
              <strong>{formatRoas(item.roas, 1)}</strong>
              <span>{hasCompare ? formatRoas(item.prevRoas, 1) : '—'}</span>
              <span>{renderDelta(item.roasPp, true) || '—'}</span>
            </div>
          </div>

          <button type="button" className="cr-cr-footer" onClick={toggleFlip}>
            카드로 돌아가기
          </button>
        </div>
      </div>
    </div>
  );
}
