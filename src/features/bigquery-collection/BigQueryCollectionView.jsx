import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { manageBigQueryApi } from '../../shared/api';
import './styles.css';

const WEEKDAYS_KO = ['일', '월', '화', '수', '목', '금', '토'];

const formatShortDate = (isoDate) => {
  if (!isoDate) return { md: '-', weekday: '', isWeekend: false };
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  const dow = dt.getDay();
  return {
    md: `${String(m).padStart(2, '0')}/${String(d).padStart(2, '0')}`,
    weekday: WEEKDAYS_KO[dow] || '',
    isWeekend: dow === 0 || dow === 6,
  };
};

const formatDateTime = (isoString) => {
  if (!isoString) return '-';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleString('ko-KR', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
};

export function BigQueryCollectionView({
  customer = 'atria',
  onApiStatusChange,
  canManage = false,
  onOpenSettings,
}) {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [datasetFilter, setDatasetFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyMissing, setOnlyMissing] = useState(false);

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    onApiStatusChange?.('loading');
    try {
      const data = await manageBigQueryApi.getCollectionOverview(customer, 14);
      setOverview(data);
      onApiStatusChange?.('connected');
    } catch (err) {
      setError(err.message || 'BigQuery 수집 현황을 불러오지 못했습니다.');
      onApiStatusChange?.('error');
    } finally {
      setLoading(false);
    }
  }, [customer, onApiStatusChange]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const dates = useMemo(() => overview?.dates || [], [overview?.dates]);
  const latestDateStr = dates.length > 0 ? dates[dates.length - 1] : '';

  const datasetOptions = useMemo(() => {
    const names = new Set();
    (overview?.tables || []).forEach((t) => {
      if (t.datasetId) names.add(t.datasetId);
    });
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [overview?.tables]);

  const filteredTables = useMemo(() => {
    const tables = overview?.tables || [];
    const q = searchQuery.trim().toLowerCase();

    return tables.filter((tbl) => {
      if (datasetFilter !== 'ALL' && tbl.datasetId !== datasetFilter) return false;
      if (onlyMissing) {
        const hasMissing =
          Boolean(tbl.error) ||
          dates.some((d) => (tbl.dailyCounts?.[d] || 0) === 0);
        if (!hasMissing) return false;
      }
      if (!q) return true;
      return (
        (tbl.tableId || '').toLowerCase().includes(q) ||
        (tbl.datasetId || '').toLowerCase().includes(q)
      );
    });
  }, [overview?.tables, datasetFilter, onlyMissing, searchQuery, dates]);

  const summary = overview?.summary || {
    totalTables: 0,
    collectedYesterdayCount: 0,
    errorTableCount: 0,
    lastSyncedAt: null,
  };

  return (
    <div className="bq-col-container">
      {/* 상단 헤더 */}
      <div className="bq-col-header">
        <div className="bq-col-title-group">
          <h2>데이터 수집 현황</h2>
          <p>
            BigQuery에 적재된 테이블별 최근 14일간 일자별 데이터 수집 여부를 확인합니다.
          </p>
        </div>

        <div className="bq-col-header-actions">
          {canManage && onOpenSettings && (
            <button
              type="button"
              className="bq-col-header-btn"
              onClick={onOpenSettings}
            >
              <span className="material-symbols-outlined">tune</span>
              <span>테이블 설정</span>
            </button>
          )}
          <button
            type="button"
            className="bq-col-header-btn"
            onClick={fetchOverview}
            disabled={loading}
          >
            <span className={`material-symbols-outlined ${loading ? 'spinner' : ''}`}>refresh</span>
            <span>{loading ? '조회 중...' : '새로고침'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="bq-col-error-box">
          <strong>조회 오류:</strong> {error}
        </div>
      )}

      {/* 지정된 테이블 없음 안내 */}
      {overview && !overview.hasSelectedTables ? (
        <div className="bq-col-panel">
          <div className="bq-col-empty-state">
            <span className="material-symbols-outlined bq-col-empty-icon">table_chart</span>
            <h3>지정된 테이블이 없습니다</h3>
            <p>
              관리자가 <strong>설정 및 관리 &gt; BigQuery 테이블 설정</strong>에서 모니터링할 데이터셋과 테이블을 지정하면 최근 14일 수집 현황이 표시됩니다.
            </p>
            {canManage && onOpenSettings && (
              <button
                type="button"
                className="bq-col-btn primary"
                onClick={onOpenSettings}
              >
                테이블 지정하러 가기
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* KPI 요약 카드 (2열) */}
          <div className="bq-col-kpi-grid">
            <div className="bq-col-kpi-card">
              <div className="bq-col-kpi-title">모니터링 테이블</div>
              <div className="bq-col-kpi-value">{summary.totalTables}</div>
              <div className="bq-col-kpi-sub">
                데이터셋 {datasetOptions.length}개 · 최근 14일 기준
              </div>
            </div>
            <div className="bq-col-kpi-card">
              <div className="bq-col-kpi-title">
                전일({latestDateStr ? formatShortDate(latestDateStr).md : '-'}) 수집 완료
              </div>
              <div className="bq-col-kpi-value bq-col-text-ok">
                {summary.collectedYesterdayCount} / {summary.totalTables}
              </div>
              <div className="bq-col-kpi-sub">
                마지막 조회: {formatDateTime(summary.lastSyncedAt)}
              </div>
            </div>
          </div>

          {/* 툴바 + 14일 매트릭스 테이블 */}
          <div className="bq-col-panel">
            <div className="bq-col-toolbar">
              <div className="bq-col-legend">
                <span className="bq-col-legend-item">
                  <span className="bq-col-cell-dot ok" /> 수집 완료
                </span>
                <span className="bq-col-legend-item">
                  <span className="bq-col-cell-dot miss" /> 미수집
                </span>
                <span className="bq-col-legend-hint">
                  (각 날짜에 마우스를 올리면 적재 행 수를 확인할 수 있습니다)
                </span>
              </div>

              <div className="bq-col-filters">
                {datasetOptions.length > 1 && (
                  <select
                    className="bq-col-select"
                    value={datasetFilter}
                    onChange={(e) => setDatasetFilter(e.target.value)}
                    aria-label="데이터셋 필터"
                  >
                    <option value="ALL">전체 데이터셋</option>
                    {datasetOptions.map((ds) => (
                      <option key={ds} value={ds}>
                        {ds}
                      </option>
                    ))}
                  </select>
                )}
                <input
                  type="text"
                  className="bq-col-search"
                  placeholder="데이터셋, 테이블명 검색..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <label className="bq-col-toggle">
                  <input
                    type="checkbox"
                    checked={onlyMissing}
                    onChange={(e) => setOnlyMissing(e.target.checked)}
                  />
                  <span>누락 포함만 보기</span>
                </label>
              </div>
            </div>

            {loading && !overview ? (
              <div className="bq-col-empty">BigQuery 최근 14일 수집 내역을 조회하는 중입니다...</div>
            ) : filteredTables.length === 0 ? (
              <div className="bq-col-empty">조건에 맞는 테이블이 없습니다.</div>
            ) : (
              <div className="bq-col-table-wrap">
                <table className="bq-col-matrix-table">
                  <thead>
                    <tr>
                      <th className="bq-col-sticky-col">데이터셋 / 테이블</th>
                      {dates.map((isoDate) => {
                        const info = formatShortDate(isoDate);
                        const isLatest = isoDate === latestDateStr;
                        return (
                          <th
                            key={isoDate}
                            className={`bq-col-date-th${info.isWeekend ? ' weekend' : ''}${
                              isLatest ? ' today' : ''
                            }`}
                            title={isoDate}
                          >
                            <div className="bq-col-date-md">{info.md}</div>
                            <div className="bq-col-date-dow">{info.weekday}</div>
                          </th>
                        );
                      })}
                      <th className="bq-col-summary-th">수집일수</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTables.map((tbl) => (
                      <tr key={tbl.id}>
                        <td className="bq-col-sticky-col">
                          <div className="bq-col-table-name" title={tbl.id}>
                            {tbl.tableId}
                          </div>
                          <div className="bq-col-table-meta">
                            <span className="bq-col-ds-tag">{tbl.datasetId}</span>
                            {tbl.dateColumn && <span>컬럼: {tbl.dateColumn}</span>}
                            {tbl.latestCollectedDate && (
                              <span>최근: {formatShortDate(tbl.latestCollectedDate).md}</span>
                            )}
                          </div>
                          {tbl.error && (
                            <div className="bq-col-row-error" title={tbl.error}>
                              오류: {tbl.error}
                            </div>
                          )}
                        </td>

                        {dates.map((isoDate) => {
                          const count = tbl.dailyCounts?.[isoDate] || 0;
                          const isCollected = count > 0;
                          const isLatest = isoDate === latestDateStr;
                          const tooltip = tbl.error
                            ? `${isoDate} · 조회 불가`
                            : isCollected
                            ? `${isoDate} · ${count.toLocaleString('ko-KR')}건 수집`
                            : `${isoDate} · 데이터 없음`;

                          return (
                            <td
                              key={isoDate}
                              className={`bq-col-date-td${isLatest ? ' today' : ''}`}
                              title={tooltip}
                            >
                              {tbl.error ? (
                                <span className="bq-col-cell-badge err">!</span>
                              ) : isCollected ? (
                                <span className="bq-col-cell-badge ok" aria-label="수집 완료">
                                  ✓
                                </span>
                              ) : (
                                <span
                                  className="bq-col-cell-badge miss"
                                  aria-label="미수집"
                                >
                                  -
                                </span>
                              )}
                            </td>
                          );
                        })}

                        <td className="bq-col-summary-td">
                          <span
                            className={`bq-col-days-pill${
                              tbl.collectedDaysCount >= dates.length ? ' full' : ' partial'
                            }`}
                          >
                            {tbl.collectedDaysCount}/{dates.length}일
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
