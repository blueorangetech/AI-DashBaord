import { useEffect, useMemo, useState } from 'react';
import { SingleSelect } from '../components/MultiSelectFilter';
import { BrandBadge } from '../components/BrandCiVisual';
import { BRANDS, BRAND_LINES } from '../data/constants';
import { INITIAL_BRANDSEARCH_CONTRACTS } from '../data/communicationData';

const STORAGE_KEY = 'maeil_brandsearch_schedules_v2';

function formatBrandLineLabel(contract) {
  if (!contract?.brandLine) return contract?.brand || '';
  if (contract.brand && !contract.brandLine.startsWith(contract.brand)) {
    return `${contract.brand} · ${contract.brandLine}`;
  }
  return contract.brandLine;
}

// 로컬 KST 기준 오늘 날짜(YYYY-MM-DD)
function getTodayYmd() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseYmd(str) {
  if (!str) return null;
  const [y, m, d] = str.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

function diffDays(aStr, bStr) {
  const a = parseYmd(aStr);
  const b = parseYmd(bStr);
  if (!a || !b) return 0;
  return Math.round((a - b) / 86400000);
}

function formatShortDate(str) {
  if (!str) return '—';
  const parts = str.split('-');
  return parts.length === 3 ? `${parts[1]}.${parts[2]}` : str;
}

const WEEKDAYS_KO = ['일', '월', '화', '수', '목', '금', '토'];

export default function BrandSearchScheduleView({ onNotify }) {
  const todayYmd = useMemo(() => getTodayYmd(), []);
  const todayDate = useMemo(() => parseYmd(todayYmd), [todayYmd]);

  const [viewYear, setViewYear] = useState(() => todayDate?.getFullYear() || 2026);
  const [viewMonth, setViewMonth] = useState(() => (todayDate ? todayDate.getMonth() + 1 : 12));
  const [contracts, setContracts] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return INITIAL_BRANDSEARCH_CONTRACTS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(contracts));
    } catch {
      // Ignore storage errors
    }
  }, [contracts]);

  const [brandFilter, setBrandFilter] = useState('all');
  const [brandLineFilter, setBrandLineFilter] = useState('all');
  const [deviceFilter, setDeviceFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // 마커 클릭 시 퀵 확인 팝오버 + 막대/상세 클릭 시 우측 수정 패널
  const [activeMarker, setActiveMarker] = useState(null); // { contractId, creative }
  const [editingContract, setEditingContract] = useState(null); // draft object
  const [isNewMode, setIsNewMode] = useState(false);

  const daysInMonth = useMemo(() => new Date(viewYear, viewMonth, 0).getDate(), [viewYear, viewMonth]);
  const monthStartStr = `${viewYear}-${String(viewMonth).padStart(2, '0')}-01`;
  const monthEndStr = `${viewYear}-${String(viewMonth).padStart(2, '0')}-${String(daysInMonth).padStart(2, '0')}`;

  const monthDays = useMemo(() => {
    return Array.from({ length: daysInMonth }, (_, idx) => {
      const day = idx + 1;
      const dateObj = new Date(viewYear, viewMonth - 1, day);
      const ymd = `${viewYear}-${String(viewMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dow = dateObj.getDay();
      return {
        day,
        ymd,
        weekday: WEEKDAYS_KO[dow],
        isWeekend: dow === 0 || dow === 6,
        isToday: ymd === todayYmd,
      };
    });
  }, [viewYear, viewMonth, daysInMonth, todayYmd]);

  const todayDayIndex = useMemo(
    () => monthDays.findIndex(d => d.isToday),
    [monthDays]
  );

  // 필터 옵션
  const brandOptions = useMemo(() => {
    const unique = [...new Set(contracts.map(c => c.brand))];
    return [{ id: 'all', label: '전체 브랜드' }, ...unique.map(b => ({ id: b, label: b }))];
  }, [contracts]);

  const brandLineOptions = useMemo(() => {
    const base = brandFilter === 'all' ? contracts : contracts.filter(c => c.brand === brandFilter);
    const unique = [...new Set(base.map(c => c.brandLine).filter(Boolean))];
    return [{ id: 'all', label: '전체 브랜드라인' }, ...unique.map(line => ({ id: line, label: line }))];
  }, [contracts, brandFilter]);

  const filteredContracts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return contracts.filter(c => {
      if (brandFilter !== 'all' && c.brand !== brandFilter) return false;
      if (brandLineFilter !== 'all' && c.brandLine !== brandLineFilter) return false;
      if (deviceFilter !== 'all' && c.device !== deviceFilter) return false;
      if (
        q &&
        !(c.brandLine || '').toLowerCase().includes(q) &&
        !(c.brand || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [contracts, brandFilter, brandLineFilter, deviceFilter, searchQuery]);

  // 월간 요약 지표 (재계약 임박 · 이달 소재 교체 예정 · 집행 공백)
  const monthSummary = useMemo(() => {
    let activeCount = 0;
    let expiringSoon = 0;
    let gapCount = 0;
    let swapCount = 0;

    for (const c of filteredContracts) {
      const overlaps = c.startDate <= monthEndStr && c.endDate >= monthStartStr;
      if (overlaps) activeCount += 1;
      const remain = diffDays(c.endDate, todayYmd);
      if (remain >= 0 && remain <= 7) expiringSoon += 1;
      if (overlaps && c.endDate < monthEndStr) gapCount += 1;
      for (const cr of c.creatives || []) {
        if (cr.applyDate >= monthStartStr && cr.applyDate <= monthEndStr) swapCount += 1;
      }
    }
    return { activeCount, expiringSoon, gapCount, swapCount };
  }, [filteredContracts, monthStartStr, monthEndStr, todayYmd]);

  const shiftMonth = delta => {
    let nextMonth = viewMonth + delta;
    let nextYear = viewYear;
    if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    } else if (nextMonth < 1) {
      nextMonth = 12;
      nextYear -= 1;
    }
    setViewYear(nextYear);
    setViewMonth(nextMonth);
    setActiveMarker(null);
  };

  const goTodayMonth = () => {
    if (!todayDate) return;
    setViewYear(todayDate.getFullYear());
    setViewMonth(todayDate.getMonth() + 1);
    setActiveMarker(null);
  };

  const openEditDrawer = contract => {
    setIsNewMode(false);
    setActiveMarker(null);
    setEditingContract({
      ...contract,
      creatives: (contract.creatives || []).map(cr => ({ ...cr })),
    });
  };

  const openCreateDrawer = () => {
    setIsNewMode(true);
    setActiveMarker(null);
    setEditingContract({
      id: `bs-${Date.now()}`,
      brand: '매일',
      brandLine: '매일우유',
      device: 'PC',
      slotType: '라이트형 (PC)',
      startDate: monthStartStr,
      endDate: monthEndStr,
      status: 'active',
      memo: '',
      creatives: [
        { id: `cr-${Date.now()}`, name: '', applyDate: monthStartStr, note: '1차 적용 소재' },
      ],
    });
  };

  const handleSaveContract = e => {
    e.preventDefault();
    if (!editingContract) return;
    if (!(editingContract.brandLine || '').trim()) {
      onNotify?.('브랜드라인을 입력해 주세요.');
      return;
    }
    if (editingContract.startDate > editingContract.endDate) {
      onNotify?.('계약 종료일은 시작일보다 빠를 수 없습니다.');
      return;
    }
    const cleaned = {
      ...editingContract,
      brandLine: editingContract.brandLine.trim(),
      creatives: (editingContract.creatives || [])
        .filter(cr => cr.name.trim() && cr.applyDate)
        .sort((a, b) => a.applyDate.localeCompare(b.applyDate)),
    };
    const displayName = formatBrandLineLabel(cleaned);
    if (isNewMode) {
      setContracts(prev => [cleaned, ...prev]);
      onNotify?.(`'${displayName} (${cleaned.device})' 브랜드검색 일정을 등록했습니다.`);
    } else {
      setContracts(prev => prev.map(c => (c.id === cleaned.id ? cleaned : c)));
      onNotify?.(`'${displayName} (${cleaned.device})' 일정과 소재 교체 내역을 저장했습니다.`);
    }
    setEditingContract(null);
  };

  const handleDeleteContract = id => {
    setContracts(prev => prev.filter(c => c.id !== id));
    setEditingContract(null);
    onNotify?.('선택한 브랜드검색 일정을 삭제했습니다.');
  };

  const handleResetDemo = () => {
    setContracts(INITIAL_BRANDSEARCH_CONTRACTS);
    localStorage.removeItem(STORAGE_KEY);
    onNotify?.('브랜드검색 일정 샘플 데이터를 초기화했습니다.');
  };

  const updateDraftCreative = (idx, field, val) => {
    setEditingContract(prev => ({
      ...prev,
      creatives: prev.creatives.map((cr, i) => (i === idx ? { ...cr, [field]: val } : cr)),
    }));
  };

  const addDraftCreative = () => {
    setEditingContract(prev => ({
      ...prev,
      creatives: [
        ...prev.creatives,
        { id: `cr-${Date.now()}`, name: '', applyDate: prev.startDate || monthStartStr, note: '' },
      ],
    }));
  };

  const removeDraftCreative = idx => {
    setEditingContract(prev => ({
      ...prev,
      creatives: prev.creatives.filter((_, i) => i !== idx),
    }));
  };

  // 현재 적용 소재 & 다음 교체 예정 소재 도출
  const getCreativeStatus = contract => {
    const sorted = [...(contract.creatives || [])].sort((a, b) => a.applyDate.localeCompare(b.applyDate));
    let current = null;
    let next = null;
    for (const cr of sorted) {
      if (cr.applyDate <= todayYmd) current = cr;
      else if (!next) next = cr;
    }
    return { current: current || sorted[0] || null, next };
  };

  return (
    <div className="ml-view">
      {/* 상단 요약 스트립 */}
      <div className="ml-kpi-grid ml-kpi-grid-4">
        <section className="ml-kpi-card ml-kpi-compact">
          <div className="ml-kpi-head">
            <span>이달 집행 구좌</span>
            <span className="material-symbols-outlined" aria-hidden="true">calendar_month</span>
          </div>
          <strong className="ml-kpi-value">{monthSummary.activeCount}개</strong>
          <div className="ml-kpi-compare">
            <span className="ml-kpi-prev">{viewYear}년 {viewMonth}월 조회 기준</span>
          </div>
        </section>

        <section className="ml-kpi-card ml-kpi-compact">
          <div className="ml-kpi-head">
            <span>재계약 임박 (D-7 이내)</span>
            <span className="material-symbols-outlined" aria-hidden="true">event_upcoming</span>
          </div>
          <strong className="ml-kpi-value" style={{ color: monthSummary.expiringSoon > 0 ? '#D97706' : undefined }}>
            {monthSummary.expiringSoon}건
          </strong>
          <div className="ml-kpi-compare">
            <span className="ml-kpi-prev">오늘({formatShortDate(todayYmd)}) 기준 7일 내 만료</span>
          </div>
        </section>

        <section className="ml-kpi-card ml-kpi-compact">
          <div className="ml-kpi-head">
            <span>월말 이전 종료 (공백 주의)</span>
            <span className="material-symbols-outlined" aria-hidden="true">warning</span>
          </div>
          <strong className="ml-kpi-value">{monthSummary.gapCount}건</strong>
          <div className="ml-kpi-compare">
            <span className="ml-kpi-prev">해당 월 말일 전 계약 만료 구좌</span>
          </div>
        </section>

        <section className="ml-kpi-card ml-kpi-compact ml-kpi-highlight">
          <div className="ml-kpi-head">
            <span>이달 소재 적용 · 교체</span>
            <span className="material-symbols-outlined" aria-hidden="true">swap_horiz</span>
          </div>
          <strong className="ml-kpi-value">{monthSummary.swapCount}건</strong>
          <div className="ml-kpi-compare">
            <span className="ml-kpi-prev">마커 클릭 시 소재명·적용일 확인</span>
          </div>
        </section>
      </div>

      {/* 조회 조건 바 (월 이동, 브랜드·상품·기기 필터, 상품명 검색) */}
      <section className="ml-panel ml-bs-toolbar-panel">
        <div className="ml-bs-toolbar">
          <div className="ml-bs-month-nav">
            <button type="button" className="ml-btn-icon" onClick={() => shiftMonth(-1)} aria-label="이전 달">
              <span className="material-symbols-outlined" aria-hidden="true">chevron_left</span>
            </button>
            <strong className="ml-bs-month-label">{viewYear}년 {viewMonth}월</strong>
            <button type="button" className="ml-btn-icon" onClick={() => shiftMonth(1)} aria-label="다음 달">
              <span className="material-symbols-outlined" aria-hidden="true">chevron_right</span>
            </button>
            <button type="button" className="ml-btn-ghost" onClick={goTodayMonth}>
              오늘 ({formatShortDate(todayYmd)})
            </button>
          </div>

          <div className="ml-bs-filters">
            <SingleSelect
              compact
              label="브랜드 필터"
              value={brandFilter}
              onChange={val => {
                setBrandFilter(val);
                setBrandLineFilter('all');
              }}
              options={brandOptions}
            />
            <SingleSelect
              compact
              label="브랜드라인 필터"
              value={brandLineFilter}
              onChange={setBrandLineFilter}
              options={brandLineOptions}
            />
            <div className="ml-segment" role="tablist" aria-label="기기 필터">
              {[
                { id: 'all', label: '전체 기기' },
                { id: 'PC', label: 'PC' },
                { id: '모바일', label: '모바일' },
              ].map(d => (
                <button
                  key={d.id}
                  type="button"
                  role="tab"
                  aria-selected={deviceFilter === d.id}
                  className={deviceFilter === d.id ? 'active' : ''}
                  onClick={() => setDeviceFilter(d.id)}
                >
                  {d.label}
                </button>
              ))}
            </div>
            <input
              type="search"
              className="ml-inline-search"
              placeholder="브랜드·브랜드라인 검색"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              aria-label="브랜드검색 브랜드라인 검색"
            />
            <button type="button" className="ml-btn-primary ml-btn-sm" onClick={openCreateDrawer}>
              <span className="material-symbols-outlined" aria-hidden="true">add</span>
              일정 등록
            </button>
          </div>
        </div>
      </section>

      {/* 선택된 소재 교체 마커 요약 배너 */}
      {activeMarker && (
        <section className="ml-bs-marker-banner" role="status">
          <div className="ml-bs-marker-info">
            <span className="ml-bs-marker-tag">소재 교체 일정</span>
            <strong>{formatBrandLineLabel(activeMarker.contract)} ({activeMarker.contract.device})</strong>
            <span className="ml-bs-marker-sep">|</span>
            <span>적용일: <strong>{activeMarker.creative.applyDate}</strong></span>
            <span className="ml-bs-marker-sep">|</span>
            <span>소재명: <strong>{activeMarker.creative.name}</strong></span>
            {activeMarker.creative.note && <small>({activeMarker.creative.note})</small>}
          </div>
          <div className="ml-bs-marker-actions">
            <button type="button" className="ml-btn-ghost" onClick={() => openEditDrawer(activeMarker.contract)}>
              상세 · 수정 열기
            </button>
            <button type="button" className="ml-btn-icon" onClick={() => setActiveMarker(null)} aria-label="닫기">
              ×
            </button>
          </div>
        </section>
      )}

      {/* 월간 타임라인 (Gantt) */}
      <section className="ml-panel">
        <div className="ml-panel-head">
          <div>
            <h2>네이버 브랜드검색 월간 집행 타임라인</h2>
            <p>계약 기간 막대를 클릭하면 우측 상세 패널에서 계약 기간과 소재 교체 일정을 수정할 수 있습니다. 다이아몬드 마커를 클릭하면 교체 소재명을 즉시 확인합니다.</p>
          </div>
          <div className="ml-bs-legend">
            <span><i className="ml-bs-leg-bar pc" /> PC 계약</span>
            <span><i className="ml-bs-leg-bar mo" /> 모바일 계약</span>
            <span><i className="ml-bs-leg-bar expiring" /> 만료 임박 (D-7)</span>
            <span><i className="ml-bs-leg-diamond" /> 소재 교체일</span>
            <span><i className="ml-bs-leg-today" /> 오늘 기준선</span>
          </div>
        </div>

        <div className="ml-bs-timeline-scroll">
          <div className="ml-bs-timeline" style={{ '--ml-days': daysInMonth }}>
            {/* 헤더 행: 좌측 브랜드라인/기기 + 우측 1일~말일 */}
            <div className="ml-bs-grid-head">
              <div className="ml-bs-col-sticky">브랜드라인 · 기기 (PC / 모바일)</div>
              <div className="ml-bs-days-head">
                {monthDays.map(d => (
                  <div
                    key={d.ymd}
                    className={`ml-bs-day-cell${d.isWeekend ? ' weekend' : ''}${d.isToday ? ' today' : ''}`}
                  >
                    <strong>{d.day}</strong>
                    <span>{d.weekday}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* 본문 행 */}
            {filteredContracts.length === 0 ? (
              <div className="ml-empty-box">조건에 맞는 브랜드검색 일정이 없습니다.</div>
            ) : (
              filteredContracts.map(contract => {
                const overlaps = contract.startDate <= monthEndStr && contract.endDate >= monthStartStr;
                const clampedStart = contract.startDate < monthStartStr ? monthStartStr : contract.startDate;
                const clampedEnd = contract.endDate > monthEndStr ? monthEndStr : contract.endDate;
                const startDay = parseYmd(clampedStart)?.getDate() || 1;
                const endDay = parseYmd(clampedEnd)?.getDate() || daysInMonth;
                const leftPct = ((startDay - 1) / daysInMonth) * 100;
                const widthPct = ((endDay - startDay + 1) / daysInMonth) * 100;
                const remainDays = diffDays(contract.endDate, todayYmd);
                const isExpiringSoon = remainDays >= 0 && remainDays <= 7;
                const hasTrailingGap = overlaps && contract.endDate < monthEndStr;
                const gapLeftPct = (endDay / daysInMonth) * 100;
                const gapWidthPct = ((daysInMonth - endDay) / daysInMonth) * 100;
                const { current, next } = getCreativeStatus(contract);

                return (
                  <div key={contract.id} className="ml-bs-row">
                    <button
                      type="button"
                      className="ml-bs-row-label ml-bs-col-sticky"
                      onClick={() => openEditDrawer(contract)}
                      title="클릭하여 계약·소재 일정 상세 수정"
                    >
                      <BrandBadge brand={contract.brand} size={24} />
                      <div className="ml-bs-row-meta">
                        <div className="ml-bs-row-title">
                          <strong>{formatBrandLineLabel(contract)}</strong>
                          <span className={`ml-bs-device-chip ${contract.device === 'PC' ? 'pc' : 'mo'}`}>
                            {contract.device}
                          </span>
                        </div>
                        <small>
                          {formatShortDate(contract.startDate)} ~ {formatShortDate(contract.endDate)}
                          {isExpiringSoon && <em className="ml-bs-exp-tag">D-{remainDays}</em>}
                        </small>
                      </div>
                    </button>

                    <div className="ml-bs-track">
                      {/* 배경 일별 격자 */}
                      <div className="ml-bs-day-bg">
                        {monthDays.map(d => (
                          <span
                            key={d.ymd}
                            className={`${d.isWeekend ? 'weekend' : ''}${d.isToday ? ' today' : ''}`}
                          />
                        ))}
                      </div>

                      {/* 오늘 날짜 수직 기준선 */}
                      {todayDayIndex >= 0 && (
                        <div
                          className="ml-bs-today-line"
                          style={{ left: `${((todayDayIndex + 0.5) / daysInMonth) * 100}%` }}
                          aria-hidden="true"
                        />
                      )}

                      {/* 집행 공백 표시 (계약 종료 후 월말 잔여 구간) */}
                      {hasTrailingGap && gapWidthPct > 0 && (
                        <div
                          className="ml-bs-gap-zone"
                          style={{ left: `${gapLeftPct}%`, width: `${gapWidthPct}%` }}
                          title={`${formatShortDate(contract.endDate)} 이후 재계약 공백 확인 필요`}
                        >
                          <span>공백 확인</span>
                        </div>
                      )}

                      {/* 계약 기간 막대 */}
                      {overlaps ? (
                        <div
                          role="button"
                          tabIndex={0}
                          className={`ml-bs-bar ${contract.device === 'PC' ? 'pc' : 'mo'}${isExpiringSoon ? ' expiring' : ''}`}
                          style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                          onClick={() => openEditDrawer(contract)}
                          onKeyDown={e => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              openEditDrawer(contract);
                            }
                          }}
                          title={`${formatBrandLineLabel(contract)} (${contract.device}) · 계약 ${contract.startDate} ~ ${contract.endDate}`}
                        >
                          <span className="ml-bs-bar-text">
                            {current ? current.name : contract.slotType}
                            {next ? ` → 다음교체 ${formatShortDate(next.applyDate)}` : ''}
                          </span>
                          <span className="ml-bs-bar-end">~{formatShortDate(contract.endDate)}</span>
                        </div>
                      ) : (
                        <div className="ml-bs-out-of-month">
                          이달 집행 없음 ({formatShortDate(contract.startDate)} ~ {formatShortDate(contract.endDate)})
                        </div>
                      )}

                      {/* 소재 교체 일정 마커 */}
                      {(contract.creatives || [])
                        .filter(cr => cr.applyDate >= monthStartStr && cr.applyDate <= monthEndStr)
                        .map(cr => {
                          const dayNum = parseYmd(cr.applyDate)?.getDate() || 1;
                          const markerLeftPct = ((dayNum - 0.5) / daysInMonth) * 100;
                          const isSelected = activeMarker?.creative?.id === cr.id;
                          const isApplied = cr.applyDate <= todayYmd;
                          return (
                            <button
                              key={cr.id}
                              type="button"
                              className={`ml-bs-marker${isSelected ? ' active' : ''}${isApplied ? ' applied' : ' planned'}`}
                              style={{ left: `${markerLeftPct}%` }}
                              onClick={e => {
                                e.stopPropagation();
                                setActiveMarker({ contract, creative: cr });
                              }}
                              title={`[소재 교체 ${cr.applyDate}] ${cr.name}`}
                              aria-label={`${formatBrandLineLabel(contract)} ${cr.applyDate} 소재 교체: ${cr.name}`}
                            >
                              <span className="ml-bs-diamond" />
                            </button>
                          );
                        })}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="ml-table-foot">
          <span>표시 구좌: {filteredContracts.length}건 · 계약 막대 클릭 시 계약 기간 및 소재 교체 일정을 바로 수정할 수 있습니다.</span>
          <button type="button" className="ml-btn-link" onClick={handleResetDemo}>
            샘플 일정 초기화
          </button>
        </div>
      </section>

      {/* 우측 상세 · 수정 슬라이드 패널 */}
      {editingContract && (
        <div className="ml-modal-backdrop" onClick={() => setEditingContract(null)}>
          <aside
            className="ml-side-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="브랜드검색 일정 상세 및 수정"
            onClick={e => e.stopPropagation()}
          >
            <header className="ml-side-drawer-head">
              <div>
                <span className="ml-ai-badge">{isNewMode ? 'NEW SCHEDULE' : 'SCHEDULE DETAIL'}</span>
                <h3>{isNewMode ? '새 브랜드검색 일정 등록' : '계약 기간 · 소재 교체 일정 수정'}</h3>
              </div>
              <button type="button" className="ml-btn-icon" onClick={() => setEditingContract(null)} aria-label="닫기">
                ×
              </button>
            </header>

            <form className="ml-side-drawer-body" onSubmit={handleSaveContract}>
              <section className="ml-drawer-group">
                <h4>1. 브랜드 · 브랜드라인 · 기기 · 계약 기간</h4>
                <div className="ml-form-grid-2">
                  <label className="ml-field">
                    <span>브랜드</span>
                    <input
                      type="text"
                      list="ml-bs-brand-list"
                      value={editingContract.brand}
                      onChange={e => setEditingContract(prev => ({ ...prev, brand: e.target.value }))}
                      required
                    />
                    <datalist id="ml-bs-brand-list">
                      {BRANDS.map(b => (
                        <option key={b} value={b} />
                      ))}
                    </datalist>
                  </label>
                  <label className="ml-field">
                    <span>기기</span>
                    <select
                      value={editingContract.device}
                      onChange={e => setEditingContract(prev => ({ ...prev, device: e.target.value }))}
                    >
                      <option value="PC">PC</option>
                      <option value="모바일">모바일</option>
                    </select>
                  </label>
                </div>

                <label className="ml-field">
                  <span>브랜드라인</span>
                  <input
                    type="text"
                    list="ml-bs-brandline-list"
                    value={editingContract.brandLine || ''}
                    onChange={e => setEditingContract(prev => ({ ...prev, brandLine: e.target.value }))}
                    placeholder="예: 프로틴, 프로핏, 상하목장, 매일두유"
                    required
                  />
                  <datalist id="ml-bs-brandline-list">
                    {BRAND_LINES.map(line => (
                      <option key={line} value={line} />
                    ))}
                  </datalist>
                </label>

                <label className="ml-field">
                  <span>구좌 상품 유형</span>
                  <input
                    type="text"
                    value={editingContract.slotType || ''}
                    onChange={e => setEditingContract(prev => ({ ...prev, slotType: e.target.value }))}
                    placeholder="예: 라이트형 (PC) / 프리미엄 썸네일형 (MO)"
                  />
                </label>

                <div className="ml-form-grid-2">
                  <label className="ml-field">
                    <span>계약 시작일</span>
                    <input
                      type="date"
                      value={editingContract.startDate}
                      onChange={e => setEditingContract(prev => ({ ...prev, startDate: e.target.value }))}
                      required
                    />
                  </label>
                  <label className="ml-field">
                    <span>계약 종료일</span>
                    <input
                      type="date"
                      value={editingContract.endDate}
                      onChange={e => setEditingContract(prev => ({ ...prev, endDate: e.target.value }))}
                      required
                    />
                  </label>
                </div>

                <label className="ml-field">
                  <span>운영 메모 (재계약 · 공백 관리)</span>
                  <textarea
                    rows={2}
                    value={editingContract.memo || ''}
                    onChange={e => setEditingContract(prev => ({ ...prev, memo: e.target.value }))}
                    placeholder="재계약 예정일, 유의사항 등을 기재하세요."
                  />
                </label>
              </section>

              <section className="ml-drawer-group">
                <div className="ml-drawer-group-head">
                  <h4>2. 소재 교체 일정 (적용일 구분 입력)</h4>
                  <button type="button" className="ml-btn-ghost" onClick={addDraftCreative}>
                    + 소재 교체 추가
                  </button>
                </div>

                <div className="ml-bs-creative-edit-list">
                  {editingContract.creatives.map((cr, idx) => (
                    <div key={cr.id} className="ml-bs-creative-edit-card">
                      <div className="ml-bs-creative-edit-top">
                        <strong>#{idx + 1} 소재 적용</strong>
                        {editingContract.creatives.length > 1 && (
                          <button
                            type="button"
                            className="ml-btn-link danger"
                            onClick={() => removeDraftCreative(idx)}
                          >
                            삭제
                          </button>
                        )}
                      </div>
                      <label className="ml-field">
                        <span>소재명</span>
                        <input
                          type="text"
                          value={cr.name}
                          onChange={e => updateDraftCreative(idx, 'name', e.target.value)}
                          placeholder="예: [연말] 효도 선물 3캔+쇼핑백 증정"
                          required
                        />
                      </label>
                      <div className="ml-form-grid-2">
                        <label className="ml-field">
                          <span>소재 적용일</span>
                          <input
                            type="date"
                            value={cr.applyDate}
                            onChange={e => updateDraftCreative(idx, 'applyDate', e.target.value)}
                            required
                          />
                        </label>
                        <label className="ml-field">
                          <span>비고</span>
                          <input
                            type="text"
                            value={cr.note || ''}
                            onChange={e => updateDraftCreative(idx, 'note', e.target.value)}
                            placeholder="예: 행사 소재 교체"
                          />
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <div className="ml-drawer-footer">
                {!isNewMode && (
                  <button
                    type="button"
                    className="ml-btn-danger-ghost"
                    onClick={() => handleDeleteContract(editingContract.id)}
                  >
                    일정 삭제
                  </button>
                )}
                <div className="ml-drawer-footer-right">
                  <button type="button" className="ml-btn-ghost" onClick={() => setEditingContract(null)}>
                    취소
                  </button>
                  <button type="submit" className="ml-btn-primary">
                    저장하기
                  </button>
                </div>
              </div>
            </form>
          </aside>
        </div>
      )}
    </div>
  );
}
