import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../shared/auth/AuthContext';
import { LoginRequiredCard, AccessDeniedCard } from '../../shared/auth';
import UserManagement from '../../features/user-management';
import { fetchHeungkukConversions } from './api';
import {
  CONVERSION_COLUMNS,
  downloadConversionsCsv,
  formatDeviceLabel,
  formatTypeLabel,
  getPresetDateRange,
  normalizeFilterValue,
} from './utils';
import Sidebar from './components/Sidebar';
import FilterBar from './components/FilterBar';
import './styles.css';

const INITIAL_FILTERS = {
  product_name: [],
  device: [],
  type: [],
  source: [],
  medium: [],
  agree: [],
};

const PAGE_SIZE_OPTIONS = [25, 50, 100, 200];

const formatNumber = (value) => Number(value || 0).toLocaleString('ko-KR');

export default function Heungkuk() {
  const {
    isLoggedIn,
    hasPermission,
    userName,
    currentUserInfo,
    checkAuth,
    logout,
    openLoginModal,
  } = useAuth();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeMenu, setActiveMenu] = useState('conversion_raw');

  const canManageUsers =
    currentUserInfo?.role === 'master' || currentUserInfo?.role === 'admin';

  useEffect(() => {
    checkAuth('heungkuk', true);
  }, [checkAuth]);

  const initialRange = useMemo(() => getPresetDateRange('last7'), []);
  const [presetId, setPresetId] = useState('last7');
  const [startDate, setStartDate] = useState(initialRange.startDate);
  const [endDate, setEndDate] = useState(initialRange.endDate);

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState('');

  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [keyword, setKeyword] = useState('');
  const [sortConfig, setSortConfig] = useState({ key: 'conversion_date', direction: 'desc' });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);

  const loadData = useCallback(async (queryStart, queryEnd) => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchHeungkukConversions({
        startDate: queryStart || undefined,
        endDate: queryEnd || undefined,
      });
      setRows(data);
      setPage(1);
      const now = new Date();
      const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
      setLastUpdated(timeStr);
    } catch (err) {
      setError(err?.message || '전환 데이터를 불러오지 못했습니다.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isLoggedIn || !hasPermission) return;
    loadData(startDate, endDate);
  }, [isLoggedIn, hasPermission, loadData, startDate, endDate]);

  const handlePresetChange = (nextPreset) => {
    setPresetId(nextPreset);
    if (nextPreset === 'custom') {
      if (!startDate || !endDate) {
        const fallback = getPresetDateRange('last7');
        setStartDate(fallback.startDate);
        setEndDate(fallback.endDate);
      }
      return;
    }
    const nextRange = getPresetDateRange(nextPreset);
    setStartDate(nextRange.startDate);
    setEndDate(nextRange.endDate);
  };

  const handleDateChange = (field, value) => {
    if (field === 'startDate') {
      setStartDate(value);
    } else {
      setEndDate(value);
    }
  };

  const handleFilterChange = (key, values) => {
    setFilters((prev) => ({ ...prev, [key]: values }));
    setPage(1);
  };

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS);
    setKeyword('');
    setPage(1);
  };

  const filterOptions = useMemo(() => {
    const collect = (key) => {
      const set = new Set(rows.map((row) => normalizeFilterValue(row[key])));
      return Array.from(set).sort((a, b) => a.localeCompare(b, 'ko'));
    };
    return {
      product_name: collect('product_name'),
      device: collect('device'),
      type: collect('type'),
      source: collect('source'),
      medium: collect('medium'),
      agree: collect('agree'),
    };
  }, [rows]);

  const activeFilterCount = useMemo(() => {
    const multiCount = Object.values(filters).reduce((acc, arr) => acc + (arr.length > 0 ? 1 : 0), 0);
    return multiCount + (keyword.trim() ? 1 : 0);
  }, [filters, keyword]);

  const filteredRows = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return rows.filter((row) => {
      for (const [key, selected] of Object.entries(filters)) {
        if (selected.length > 0 && !selected.includes(normalizeFilterValue(row[key]))) {
          return false;
        }
      }
      if (q) {
        const haystack = [
          row.product_name,
          row.source,
          row.medium,
          row.campaign,
          row.contents,
          row.term,
          row.cpcode,
          row.ip,
          row.url,
          row.referer,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [rows, filters, keyword]);

  const sortedRows = useMemo(() => {
    if (!sortConfig.key) return filteredRows;
    const { key, direction } = sortConfig;
    const factor = direction === 'asc' ? 1 : -1;
    return [...filteredRows].sort((a, b) => {
      if (key === 'conversion_date') {
        const aDt = `${a.conversion_date || ''} ${a.conversion_time || ''}`;
        const bDt = `${b.conversion_date || ''} ${b.conversion_time || ''}`;
        return aDt.localeCompare(bDt) * factor;
      }
      const aVal = a[key] ?? '';
      const bVal = b[key] ?? '';
      return String(aVal).localeCompare(String(bVal), 'ko') * factor;
    });
  }, [filteredRows, sortConfig]);

  const totalPages = Math.max(1, Math.ceil(sortedRows.length / pageSize));
  const safePage = Math.min(page, totalPages);

  const pagedRows = useMemo(() => {
    const startIdx = (safePage - 1) * pageSize;
    return sortedRows.slice(startIdx, startIdx + pageSize);
  }, [sortedRows, safePage, pageSize]);

  const summary = useMemo(() => {
    const total = filteredRows.length;
    const calcCount = filteredRows.filter((r) => r.type === 'calc').length;
    const consultCount = filteredRows.filter((r) => r.type === 'consult').length;
    const mobileCount = filteredRows.filter((r) => r.device === 'mobile').length;
    const pcCount = filteredRows.filter((r) => r.device === 'pc').length;
    const agreeCount = filteredRows.filter((r) => r.agree === true).length;

    const ratio = (part) => (total > 0 ? ((part / total) * 100).toFixed(1) : '0.0');

    return {
      total,
      rawTotal: rows.length,
      calcCount,
      calcRatio: ratio(calcCount),
      consultCount,
      consultRatio: ratio(consultCount),
      mobileCount,
      pcCount,
      mobileRatio: ratio(mobileCount),
      agreeCount,
      agreeRatio: ratio(agreeCount),
    };
  }, [filteredRows, rows.length]);

  const handleSort = (key) => {
    setSortConfig((prev) => {
      if (prev.key === key) {
        return { key, direction: prev.direction === 'desc' ? 'asc' : 'desc' };
      }
      return { key, direction: 'desc' };
    });
  };

  const handleDownloadCsv = () => {
    if (sortedRows.length === 0) return;
    downloadConversionsCsv(sortedRows, { startDate, endDate });
  };

  const renderCell = (row, col) => {
    const value = row[col.key];

    if (col.key === 'device') {
      const deviceClass = value === 'mobile' ? 'mobile' : value === 'pc' ? 'pc' : 'etc';
      return <span className={`hk-pill hk-pill-device-${deviceClass}`}>{formatDeviceLabel(value)}</span>;
    }

    if (col.key === 'type') {
      const typeClass = value === 'calc' ? 'calc' : value === 'consult' ? 'consult' : 'etc';
      return <span className={`hk-pill hk-pill-type-${typeClass}`}>{formatTypeLabel(value)}</span>;
    }

    if (col.key === 'agree') {
      const isAgreed = value === true;
      return (
        <span className={`hk-pill ${isAgreed ? 'hk-pill-agree' : 'hk-pill-disagree'}`}>
          {isAgreed ? '동의' : '미동의'}
        </span>
      );
    }

    if (col.key === 'url' || col.key === 'referer') {
      if (!value) return <span className="hk-muted">-</span>;
      return (
        <a
          href={value}
          target="_blank"
          rel="noreferrer"
          className="hk-link-cell"
          title={value}
        >
          {value}
        </a>
      );
    }

    if (col.key === 'product_name') {
      return <strong className="hk-product-name" title={value || ''}>{value || '-'}</strong>;
    }

    if (value === null || value === undefined || value === '') {
      return <span className="hk-muted">-</span>;
    }

    return (
      <span className="hk-cell-ellipsis" title={String(value)}>
        {String(value)}
      </span>
    );
  };

  const pageNumbers = useMemo(() => {
    const maxButtons = 5;
    let start = Math.max(1, safePage - Math.floor(maxButtons / 2));
    const end = Math.min(totalPages, start + maxButtons - 1);
    start = Math.max(1, end - maxButtons + 1);
    const nums = [];
    for (let i = start; i <= end; i += 1) {
      nums.push(i);
    }
    return nums;
  }, [safePage, totalPages]);

  const isUserManagementView = activeMenu === 'user_management' && canManageUsers;

  return (
    <div className={`hk-app ${sidebarCollapsed ? 'is-collapsed' : ''}`}>
      <Sidebar
        activeMenu={activeMenu}
        onSelectMenu={setActiveMenu}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        canManageUsers={isLoggedIn && hasPermission && canManageUsers}
      />

      <main className="hk-main">
        <header className="hk-topbar">
          <div className="hk-breadcrumb">
            {isUserManagementView ? (
              <>
                <span>설정</span>
                <span className="hk-sep">/</span>
                <strong>사용자 관리</strong>
              </>
            ) : (
              <>
                <span>데이터 리포트</span>
                <span className="hk-sep">/</span>
                <span>전환 데이터 관리</span>
                <span className="hk-sep">/</span>
                <strong>전환 데이터 조회</strong>
              </>
            )}
          </div>

          <div className="hk-topbar-auth">
            {isLoggedIn ? (
              <>
                <span className="hk-user-chip">
                  <span className="material-symbols-outlined">account_circle</span>
                  <span>{userName || '사용자'}</span>
                </span>
                <button type="button" className="hk-auth-btn" onClick={logout}>
                  로그아웃
                </button>
              </>
            ) : (
              <button type="button" className="hk-btn-primary" onClick={openLoginModal}>
                <span className="material-symbols-outlined">login</span>
                로그인
              </button>
            )}
          </div>
        </header>

        <div className="hk-content">
          {!isLoggedIn ? (
            <div className="hk-auth-gate">
              <LoginRequiredCard serviceName="흥국화재" />
            </div>
          ) : !hasPermission ? (
            <div className="hk-auth-gate">
              <AccessDeniedCard serviceName="흥국화재" />
            </div>
          ) : isUserManagementView ? (
            <UserManagement customerUrl="heungkuk" currentUserInfo={currentUserInfo} />
          ) : (
            <>
              <div className="hk-page-header">
                <div>
                  <h1>전환 데이터 조회</h1>
                  <p>
                    흥국화재 전환 데이터를 기간·속성별로 조회하고 CSV(엑셀) 파일로 내려받습니다.
                  </p>
                </div>
                <div className="hk-page-meta">
                  <span>기준 시간대: KST</span>
                  {lastUpdated && <span>최근 조회: {lastUpdated}</span>}
                </div>
              </div>

              <FilterBar
            presetId={presetId}
            startDate={startDate}
            endDate={endDate}
            onPresetChange={handlePresetChange}
            onDateChange={handleDateChange}
            filters={filters}
            filterOptions={filterOptions}
            onFilterChange={handleFilterChange}
            keyword={keyword}
            onKeywordChange={(val) => {
              setKeyword(val);
              setPage(1);
            }}
            onResetFilters={handleResetFilters}
            onQuery={() => loadData(startDate, endDate)}
            loading={loading}
            activeFilterCount={activeFilterCount}
          />

          <div className="hk-view">
            {/* 요약 KPI 카드 */}
            <div className="hk-kpi-grid hk-kpi-grid-4">
              <div className="hk-kpi-card hk-kpi-highlight">
                <div className="hk-kpi-head">
                  <span>조회 전환 건수</span>
                  <span className="material-symbols-outlined">database</span>
                </div>
                <div className="hk-kpi-value hk-accent-text">{formatNumber(summary.total)}건</div>
                <div className="hk-kpi-compare">
                  <span className="hk-kpi-prev">기간 전체 {formatNumber(summary.rawTotal)}건</span>
                  <span className="hk-delta neutral">
                    {activeFilterCount > 0 ? `필터 ${activeFilterCount}개 적용` : '전체 표시'}
                  </span>
                </div>
              </div>

              <div className="hk-kpi-card">
                <div className="hk-kpi-head">
                  <span>보험료 계산 (calc)</span>
                  <span className="material-symbols-outlined">calculate</span>
                </div>
                <div className="hk-kpi-value">{formatNumber(summary.calcCount)}건</div>
                <div className="hk-kpi-compare">
                  <span className="hk-kpi-prev">전체 전환 중 비중</span>
                  <span className="hk-delta positive">{summary.calcRatio}%</span>
                </div>
              </div>

              <div className="hk-kpi-card">
                <div className="hk-kpi-head">
                  <span>상담 신청 (consult)</span>
                  <span className="material-symbols-outlined">support_agent</span>
                </div>
                <div className="hk-kpi-value">{formatNumber(summary.consultCount)}건</div>
                <div className="hk-kpi-compare">
                  <span className="hk-kpi-prev">전체 전환 중 비중</span>
                  <span className="hk-delta neutral">{summary.consultRatio}%</span>
                </div>
              </div>

              <div className="hk-kpi-card">
                <div className="hk-kpi-head">
                  <span>모바일 전환 비중</span>
                  <span className="material-symbols-outlined">smartphone</span>
                </div>
                <div className="hk-kpi-value">{summary.mobileRatio}%</div>
                <div className="hk-kpi-compare">
                  <span className="hk-kpi-prev">
                    Mobile {formatNumber(summary.mobileCount)} · PC {formatNumber(summary.pcCount)}
                  </span>
                  <span className="hk-delta neutral">동의 {summary.agreeRatio}%</span>
                </div>
              </div>
            </div>

            {/* 오류 배너 */}
            {error && (
              <div className="hk-error-banner" role="alert">
                <span className="material-symbols-outlined">error_outline</span>
                <div className="hk-error-text">
                  <strong>데이터 조회 중 오류가 발생했습니다.</strong>
                  <span>{error}</span>
                </div>
                <button
                  type="button"
                  className="hk-btn-ghost"
                  onClick={() => loadData(startDate, endDate)}
                >
                  다시 시도
                </button>
              </div>
            )}

            {/* 데이터 테이블 패널 */}
            <section className="hk-panel" aria-label="전환 원본 데이터 목록">
              <div className="hk-panel-head">
                <div>
                  <h2>전환 원본 데이터 목록</h2>
                  <p>
                    필터 조건에 맞는 {formatNumber(sortedRows.length)}건 중{' '}
                    {sortedRows.length > 0
                      ? `${formatNumber((safePage - 1) * pageSize + 1)} ~ ${formatNumber(Math.min(safePage * pageSize, sortedRows.length))}건`
                      : '0건'}{' '}
                    표시
                  </p>
                </div>

                <div className="hk-panel-actions">
                  <label className="hk-pagesize-select">
                    <span>표시 행수</span>
                    <select
                      value={pageSize}
                      onChange={(e) => {
                        setPageSize(Number(e.target.value));
                        setPage(1);
                      }}
                    >
                      {PAGE_SIZE_OPTIONS.map((size) => (
                        <option key={size} value={size}>
                          {size}행
                        </option>
                      ))}
                    </select>
                  </label>

                  <button
                    type="button"
                    className="hk-btn-export"
                    onClick={handleDownloadCsv}
                    disabled={loading || sortedRows.length === 0}
                  >
                    <span className="material-symbols-outlined">download</span>
                    엑셀(CSV) 다운로드 ({formatNumber(sortedRows.length)}건)
                  </button>
                </div>
              </div>

              <div className="hk-table-wrap">
                <table className="hk-table">
                  <thead>
                    <tr>
                      <th className="hk-col-num">#</th>
                      {CONVERSION_COLUMNS.map((col) => {
                        const isSorted = sortConfig.key === col.key;
                        return (
                          <th
                            key={col.key}
                            style={{ minWidth: col.width }}
                            className={`hk-align-${col.align} ${col.sortable ? 'hk-sortable' : ''}`}
                            onClick={() => col.sortable && handleSort(col.key)}
                          >
                            <span className="hk-th-inner">
                              <span>{col.label}</span>
                              {col.sortable && (
                                <span className={`material-symbols-outlined hk-sort-icon ${isSorted ? 'active' : ''}`}>
                                  {isSorted
                                    ? sortConfig.direction === 'asc'
                                      ? 'arrow_upward'
                                      : 'arrow_downward'
                                    : 'unfold_more'}
                                </span>
                              )}
                            </span>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>

                  <tbody>
                    {loading ? (
                      <tr>
                        <td colSpan={CONVERSION_COLUMNS.length + 1} className="hk-empty-cell">
                          <div className="hk-loading-box">
                            <span className="material-symbols-outlined hk-spin">progress_activity</span>
                            <span>전환 데이터를 불러오는 중입니다...</span>
                          </div>
                        </td>
                      </tr>
                    ) : pagedRows.length === 0 ? (
                      <tr>
                        <td colSpan={CONVERSION_COLUMNS.length + 1} className="hk-empty-cell">
                          <div className="hk-empty-box">
                            <span className="material-symbols-outlined">inbox</span>
                            <strong>조회된 데이터가 없습니다.</strong>
                            <span>조회 기간이나 필터 조건을 변경해 보세요.</span>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      pagedRows.map((row, idx) => {
                        const rowNumber = (safePage - 1) * pageSize + idx + 1;
                        return (
                          <tr key={`${row.conversion_date}-${row.conversion_time}-${row.ip}-${rowNumber}`}>
                            <td className="hk-col-num">{rowNumber}</td>
                            {CONVERSION_COLUMNS.map((col) => (
                              <td
                                key={col.key}
                                style={{ maxWidth: col.width + 60 }}
                                className={`hk-align-${col.align}`}
                              >
                                {renderCell(row, col)}
                              </td>
                            ))}
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <div className="hk-table-foot">
                <div className="hk-foot-info">
                  총 <strong>{formatNumber(sortedRows.length)}</strong>건 · CSV 다운로드는 현재 필터/정렬이 적용된 전체 행을 내보냅니다.
                </div>

                {totalPages > 1 && (
                  <div className="hk-pagination" role="navigation" aria-label="테이블 페이지 이동">
                    <button
                      type="button"
                      className="hk-page-btn"
                      onClick={() => setPage(1)}
                      disabled={safePage === 1}
                      aria-label="첫 페이지"
                    >
                      <span className="material-symbols-outlined">first_page</span>
                    </button>
                    <button
                      type="button"
                      className="hk-page-btn"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={safePage === 1}
                      aria-label="이전 페이지"
                    >
                      <span className="material-symbols-outlined">chevron_left</span>
                    </button>

                    {pageNumbers.map((num) => (
                      <button
                        key={num}
                        type="button"
                        className={`hk-page-btn ${num === safePage ? 'active' : ''}`}
                        onClick={() => setPage(num)}
                      >
                        {num}
                      </button>
                    ))}

                    <button
                      type="button"
                      className="hk-page-btn"
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      disabled={safePage === totalPages}
                      aria-label="다음 페이지"
                    >
                      <span className="material-symbols-outlined">chevron_right</span>
                    </button>
                    <button
                      type="button"
                      className="hk-page-btn"
                      onClick={() => setPage(totalPages)}
                      disabled={safePage === totalPages}
                      aria-label="마지막 페이지"
                    >
                      <span className="material-symbols-outlined">last_page</span>
                    </button>
                  </div>
                )}
              </div>
            </section>
          </div>
            </>
          )}
        </div>

        <footer className="hk-footer">
          <div>
            <strong>흥국화재</strong> 마케팅 데이터 대시보드
          </div>
          <div>전환 데이터 조회 리포트</div>
        </footer>
      </main>
    </div>
  );
}
