import { useState } from 'react';
import {
  BUSINESS_UNITS,
  SALES_CHANNELS,
  BRANDS,
  BRAND_LINES,
  CATEGORIES,
  MEDIA_LIST,
  PERIOD_PRESETS,
  COMPARE_PRESETS,
} from '../data/constants';
import { CAMPAIGNS, PRODUCTS } from '../data/mockData';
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
    filters.brand.length +
    filters.brandLine.length +
    filters.category.length +
    filters.media.length +
    filters.campaign.length +
    filters.product.length;

  const update = (key, value) => onChange({ ...filters, [key]: value });

  return (
    <section className="ml-filter-bar" aria-label="조회 기간 및 공통 필터">
      <div className="ml-filter-top">
        <div className="ml-period-group">
          <div className="ml-period-item">
            <span className="ml-period-label">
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
              <div className="ml-date-inputs">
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
              <span className="ml-period-pill">{periodLabel}</span>
            )}
          </div>

          <div className="ml-period-divider" aria-hidden="true" />

          <div className="ml-period-item">
            <span className="ml-period-label">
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
              <div className="ml-date-inputs">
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
              <span className="ml-period-pill muted">{compareLabel}</span>
            )}
          </div>
        </div>

        <div className="ml-filter-right-actions">
          <button
            type="button"
            className={`ml-btn-ghost${expanded ? ' active' : ''}`}
            onClick={() => setExpanded(v => !v)}
          >
            <span className="material-symbols-outlined" aria-hidden="true">tune</span>
            세부 필터 {expanded ? '접기' : '더보기'}
            {activeCount > 0 && <span className="ml-filter-count">{activeCount}</span>}
          </button>

          {activeCount > 0 && (
            <button type="button" className="ml-btn-reset" onClick={onReset}>
              <span className="material-symbols-outlined" aria-hidden="true">restart_alt</span>
              초기화
            </button>
          )}

          <button type="button" className="ml-btn-ai" onClick={onOpenAiDrawer}>
            <span className="material-symbols-outlined" aria-hidden="true">auto_awesome</span>
            AI 데이터 챗
          </button>
        </div>
      </div>

      <div className="ml-filter-row">
        <MultiSelectFilter label="사업구분" options={BUSINESS_UNITS} selected={filters.business} onChange={v => update('business', v)} />
        <MultiSelectFilter label="판매채널" options={SALES_CHANNELS} selected={filters.channel} onChange={v => update('channel', v)} />
        <MultiSelectFilter label="브랜드" options={BRANDS} selected={filters.brand} onChange={v => update('brand', v)} />
        <MultiSelectFilter label="브랜드라인" options={BRAND_LINES} selected={filters.brandLine} onChange={v => update('brandLine', v)} />
        <MultiSelectFilter label="매체" options={MEDIA_LIST} selected={filters.media} onChange={v => update('media', v)} />
        {expanded && (
          <>
            <MultiSelectFilter label="카테고리" options={CATEGORIES} selected={filters.category} onChange={v => update('category', v)} />
            <MultiSelectFilter label="캠페인" options={CAMPAIGNS} selected={filters.campaign} onChange={v => update('campaign', v)} />
            <MultiSelectFilter label="상품" options={PRODUCTS} selected={filters.product} onChange={v => update('product', v)} />
          </>
        )}
      </div>
    </section>
  );
}
