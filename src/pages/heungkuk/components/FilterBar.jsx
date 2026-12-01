import { useEffect, useRef, useState } from 'react';
import { DATE_PRESETS } from '../utils';

function MultiSelectDropdown({ label, options, selected, onChange }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const ref = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredOptions = options.filter((opt) =>
    opt.toLowerCase().includes(search.trim().toLowerCase())
  );

  const toggleOption = (opt) => {
    if (selected.includes(opt)) {
      onChange(selected.filter((item) => item !== opt));
    } else {
      onChange([...selected, opt]);
    }
  };

  const hasValue = selected.length > 0;
  const displayValue = !hasValue
    ? '전체'
    : selected.length === 1
      ? selected[0]
      : `${selected[0]} 외 ${selected.length - 1}`;

  return (
    <div className="hk-multi-filter" ref={ref}>
      <button
        type="button"
        className={`hk-multi-trigger ${hasValue ? 'has-value' : ''}`}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className="hk-multi-key">{label}</span>
        <span className="hk-multi-val">{displayValue}</span>
        {selected.length > 1 && <span className="hk-multi-badge">{selected.length}</span>}
        <span className="material-symbols-outlined hk-chevron">expand_more</span>
      </button>

      {open && (
        <div className="hk-multi-dropdown">
          <div className="hk-multi-search">
            <span className="material-symbols-outlined">search</span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`${label} 검색`}
            />
          </div>
          <div className="hk-multi-actions">
            <button type="button" onClick={() => onChange([...options])}>
              전체 선택
            </button>
            <button type="button" onClick={() => onChange([])}>
              선택 해제
            </button>
          </div>
          <div className="hk-multi-list">
            {filteredOptions.length === 0 ? (
              <p className="hk-multi-empty">검색 결과가 없습니다</p>
            ) : (
              filteredOptions.map((opt) => {
                const checked = selected.includes(opt);
                return (
                  <label key={opt} className={`hk-multi-option ${checked ? 'checked' : ''}`}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleOption(opt)}
                    />
                    <span>{opt}</span>
                  </label>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function FilterBar({
  presetId,
  startDate,
  endDate,
  onPresetChange,
  onDateChange,
  filters,
  filterOptions,
  onFilterChange,
  keyword,
  onKeywordChange,
  onResetFilters,
  onQuery,
  loading,
  activeFilterCount,
}) {
  const [presetOpen, setPresetOpen] = useState(false);
  const presetRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (presetRef.current && !presetRef.current.contains(e.target)) {
        setPresetOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const currentPreset = DATE_PRESETS.find((p) => p.id === presetId) || DATE_PRESETS[0];

  return (
    <section className="hk-filter-bar" aria-label="조회 기간 및 공통 필터">
      <div className="hk-filter-top">
        <div className="hk-period-group">
          <div className="hk-period-item">
            <span className="hk-period-label">
              <span className="material-symbols-outlined">calendar_month</span>
              조회기간
            </span>

            <div className="hk-select-box" ref={presetRef}>
              <button
                type="button"
                className="hk-select-trigger"
                aria-expanded={presetOpen}
                onClick={() => setPresetOpen((prev) => !prev)}
              >
                <span>{currentPreset.label}</span>
                <span className="material-symbols-outlined hk-chevron">expand_more</span>
              </button>

              {presetOpen && (
                <div className="hk-select-menu">
                  {DATE_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      className={preset.id === presetId ? 'active' : ''}
                      onClick={() => {
                        onPresetChange(preset.id);
                        setPresetOpen(false);
                      }}
                    >
                      <span>{preset.label}</span>
                      {preset.id === presetId && (
                        <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
                          check
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {presetId === 'custom' ? (
              <div className="hk-date-inputs">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => onDateChange('startDate', e.target.value)}
                  aria-label="조회 시작일"
                />
                <span>~</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => onDateChange('endDate', e.target.value)}
                  aria-label="조회 종료일"
                />
              </div>
            ) : (
              <span className="hk-period-pill">
                {startDate && endDate ? `${startDate} ~ ${endDate}` : '전체 누적 데이터'}
              </span>
            )}
          </div>
        </div>

        <div className="hk-filter-right-actions">
          <div className="hk-keyword-box">
            <span className="material-symbols-outlined">search</span>
            <input
              type="text"
              value={keyword}
              onChange={(e) => onKeywordChange(e.target.value)}
              placeholder="캠페인, 키워드(Term), URL, IP 검색..."
              aria-label="키워드 검색"
            />
            {keyword && (
              <button
                type="button"
                className="hk-keyword-clear"
                onClick={() => onKeywordChange('')}
                aria-label="검색어 지우기"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            )}
          </div>

          {activeFilterCount > 0 && (
            <button type="button" className="hk-btn-reset" onClick={onResetFilters}>
              <span className="material-symbols-outlined">restart_alt</span>
              필터 초기화
              <span className="hk-filter-count">{activeFilterCount}</span>
            </button>
          )}

          <button
            type="button"
            className="hk-btn-primary"
            onClick={onQuery}
            disabled={loading}
          >
            <span className={`material-symbols-outlined ${loading ? 'hk-spin' : ''}`}>
              {loading ? 'progress_activity' : 'refresh'}
            </span>
            {loading ? '조회 중...' : '데이터 조회'}
          </button>
        </div>
      </div>

      <div className="hk-filter-row">
        <MultiSelectDropdown
          label="상품명"
          options={filterOptions.product_name}
          selected={filters.product_name}
          onChange={(vals) => onFilterChange('product_name', vals)}
        />
        <MultiSelectDropdown
          label="디바이스"
          options={filterOptions.device}
          selected={filters.device}
          onChange={(vals) => onFilterChange('device', vals)}
        />
        <MultiSelectDropdown
          label="전환유형"
          options={filterOptions.type}
          selected={filters.type}
          onChange={(vals) => onFilterChange('type', vals)}
        />
        <MultiSelectDropdown
          label="Source"
          options={filterOptions.source}
          selected={filters.source}
          onChange={(vals) => onFilterChange('source', vals)}
        />
        <MultiSelectDropdown
          label="Medium"
          options={filterOptions.medium}
          selected={filters.medium}
          onChange={(vals) => onFilterChange('medium', vals)}
        />
        <MultiSelectDropdown
          label="동의여부"
          options={filterOptions.agree}
          selected={filters.agree}
          onChange={(vals) => onFilterChange('agree', vals)}
        />
      </div>
    </section>
  );
}
