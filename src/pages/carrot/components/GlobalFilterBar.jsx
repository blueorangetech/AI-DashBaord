import { useState } from 'react';
import {
  BUSINESS_UNITS,
  JOIN_CHANNELS,
  PRODUCT_GROUPS,
  PRODUCT_LINES,
  MEDIA_LIST,
  PERIOD_PRESETS,
  COMPARE_PRESETS,
} from '../data/constants';
import { CAMPAIGNS } from '../data/mockData';
import MultiSelectFilter, { SingleSelect } from './MultiSelectFilter';

export default function GlobalFilterBar({
  filters,
  onChange,
  onReset,
  periodLabel,
  compareLabel,
  onOpenAiDrawer,
}) {
  const [expanded, setExpanded] = useState(false);

  const activeCount =
    filters.business.length +
    filters.channel.length +
    filters.productGroup.length +
    filters.productLine.length +
    filters.media.length +
    filters.campaign.length;

  const update = (key, value) => onChange({ ...filters, [key]: value });

  return (
    <section className="cr-filter-bar" aria-label="조회 기간 및 공통 필터">
      <div className="cr-filter-top">
        <div className="cr-period-group">
          <div className="cr-period-item">
            <span className="cr-period-label">
              <span className="material-symbols-outlined" aria-hidden="true">calendar_month</span>
              조회기간
            </span>
            <SingleSelect
              compact
              label="조회기간 프리셋"
              value={filters.periodPreset}
              onChange={val => {
                const preset = PERIOD_PRESETS.find(p => p.id === val);
                onChange({
                  ...filters,
                  periodPreset: val,
                  customStart: preset?.start || filters.customStart,
                  customEnd: preset?.end || filters.customEnd,
                });
              }}
              options={PERIOD_PRESETS}
            />
            {filters.periodPreset === 'custom' ? (
              <div className="cr-date-inputs">
                <input
                  type="date"
                  value={filters.customStart}
                  onChange={e => update('customStart', e.target.value)}
                  aria-label="조회 시작일"
                />
                <span>~</span>
                <input
                  type="date"
                  value={filters.customEnd}
                  onChange={e => update('customEnd', e.target.value)}
                  aria-label="조회 종료일"
                />
              </div>
            ) : (
              <span className="cr-period-pill">{periodLabel}</span>
            )}
          </div>

          <div className="cr-period-divider" aria-hidden="true" />

          <div className="cr-period-item">
            <span className="cr-period-label">
              <span className="material-symbols-outlined" aria-hidden="true">compare_arrows</span>
              비교기간
            </span>
            <SingleSelect
              compact
              label="비교기간 프리셋"
              value={filters.comparePreset}
              onChange={val => update('comparePreset', val)}
              options={COMPARE_PRESETS}
            />
            {filters.comparePreset === 'custom' ? (
              <div className="cr-date-inputs">
                <input
                  type="date"
                  value={filters.customCompareStart}
                  onChange={e => update('customCompareStart', e.target.value)}
                  aria-label="비교 시작일"
                />
                <span>~</span>
                <input
                  type="date"
                  value={filters.customCompareEnd}
                  onChange={e => update('customCompareEnd', e.target.value)}
                  aria-label="비교 종료일"
                />
              </div>
            ) : (
              <span className="cr-period-pill muted">{compareLabel}</span>
            )}
          </div>
        </div>

        <div className="cr-filter-right-actions">
          <button
            type="button"
            className={`cr-btn-ghost${expanded ? ' active' : ''}`}
            onClick={() => setExpanded(v => !v)}
          >
            <span className="material-symbols-outlined" aria-hidden="true">tune</span>
            세부 필터 {expanded ? '접기' : '더보기'}
            {activeCount > 0 && <span className="cr-filter-count">{activeCount}</span>}
          </button>

          {activeCount > 0 && (
            <button type="button" className="cr-btn-reset" onClick={onReset}>
              <span className="material-symbols-outlined" aria-hidden="true">restart_alt</span>
              초기화
            </button>
          )}

          <button type="button" className="cr-btn-ai" onClick={onOpenAiDrawer}>
            <span className="material-symbols-outlined" aria-hidden="true">auto_awesome</span>
            AI 데이터 챗
          </button>
        </div>
      </div>

      <div className="cr-filter-row">
        <MultiSelectFilter label="사업구분" options={BUSINESS_UNITS} selected={filters.business} onChange={v => update('business', v)} />
        <MultiSelectFilter label="보험상품군" options={PRODUCT_GROUPS} selected={filters.productGroup} onChange={v => update('productGroup', v)} />
        <MultiSelectFilter label="가입채널" options={JOIN_CHANNELS} selected={filters.channel} onChange={v => update('channel', v)} />
        <MultiSelectFilter label="매체" options={MEDIA_LIST} selected={filters.media} onChange={v => update('media', v)} />
        {expanded && (
          <>
            <MultiSelectFilter label="세부플랜" options={PRODUCT_LINES} selected={filters.productLine} onChange={v => update('productLine', v)} />
            <MultiSelectFilter label="캠페인" options={CAMPAIGNS} selected={filters.campaign} onChange={v => update('campaign', v)} />
          </>
        )}
      </div>
    </section>
  );
}
