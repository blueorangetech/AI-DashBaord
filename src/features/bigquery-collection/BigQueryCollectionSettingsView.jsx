import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { manageBigQueryApi } from '../../shared/api';
import './styles.css';

const formatDateTime = (isoString) => {
  if (!isoString) return '-';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleString('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
};

export function BigQueryCollectionSettingsView({
  customer = 'atria',
  onNavigateToOverview,
}) {
  const [loadingInit, setLoadingInit] = useState(true);
  const [loadingTables, setLoadingTables] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null);

  const [projectId, setProjectId] = useState('');
  const [datasets, setDatasets] = useState([]);
  const [activeDataset, setActiveDataset] = useState('');
  const [datasetTablesMap, setDatasetTablesMap] = useState({});

  const [selectedTables, setSelectedTables] = useState([]); // [{ id, datasetId, tableId, dateColumn }]
  const [initialSelected, setInitialSelected] = useState([]);
  const [meta, setMeta] = useState({ updatedAt: null, updatedBy: '' });

  const [searchQuery, setSearchQuery] = useState('');
  const [onlySelected, setOnlySelected] = useState(false);

  const fetchDatasetTables = useCallback(
    async (datasetId, { force = false } = {}) => {
      if (!datasetId) return;
      if (!force && datasetTablesMap[datasetId]) return;
      setLoadingTables(true);
      setError('');
      try {
        const res = await manageBigQueryApi.getDatasetTables(datasetId, customer);
        setDatasetTablesMap((prev) => ({
          ...prev,
          [datasetId]: res?.tables || [],
        }));
      } catch (err) {
        setError(err.message || `'${datasetId}' 테이블 목록을 불러오지 못했습니다.`);
      } finally {
        setLoadingTables(false);
      }
    },
    [customer, datasetTablesMap]
  );

  const fetchSettings = useCallback(async () => {
    setLoadingInit(true);
    setError('');
    try {
      const data = await manageBigQueryApi.getCollectionSettings(customer);
      setProjectId(data?.projectId || '');
      const dsList = data?.datasets || [];
      setDatasets(dsList);
      const saved = data?.selectedTables || [];
      setSelectedTables(saved);
      setInitialSelected(saved);
      setMeta({
        updatedAt: data?.updatedAt || null,
        updatedBy: data?.updatedBy || '',
      });

      // 기본 데이터셋 선택: 기존 선택된 테이블의 데이터셋 또는 customer와 매칭되는 데이터셋 우선
      const defaultDs =
        saved[0]?.datasetId ||
        dsList.find((d) => d.toLowerCase() === customer.toLowerCase()) ||
        dsList[0] ||
        '';
      setActiveDataset(defaultDs);
    } catch (err) {
      setError(err.message || 'BigQuery 설정을 불러오지 못했습니다.');
    } finally {
      setLoadingInit(false);
    }
  }, [customer]);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  useEffect(() => {
    if (activeDataset) {
      fetchDatasetTables(activeDataset);
    }
  }, [activeDataset, fetchDatasetTables]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  const selectedIdSet = useMemo(
    () => new Set(selectedTables.map((t) => `${t.datasetId}.${t.tableId}`)),
    [selectedTables]
  );

  const currentTables = useMemo(
    () => (activeDataset ? datasetTablesMap[activeDataset] || [] : []),
    [activeDataset, datasetTablesMap]
  );

  const filteredTables = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return currentTables.filter((tbl) => {
      const key = `${tbl.datasetId}.${tbl.tableId}`;
      if (onlySelected && !selectedIdSet.has(key)) return false;
      if (!q) return true;
      return (tbl.tableId || '').toLowerCase().includes(q);
    });
  }, [currentTables, onlySelected, selectedIdSet, searchQuery]);

  const isDirty = useMemo(() => {
    if (selectedTables.length !== initialSelected.length) return true;
    const initialSet = new Set(initialSelected.map((t) => `${t.datasetId}.${t.tableId}`));
    return selectedTables.some((t) => !initialSet.has(`${t.datasetId}.${t.tableId}`));
  }, [selectedTables, initialSelected]);

  const allFilteredSelected = useMemo(() => {
    if (filteredTables.length === 0) return false;
    return filteredTables.every((t) => selectedIdSet.has(`${t.datasetId}.${t.tableId}`));
  }, [filteredTables, selectedIdSet]);

  const toggleTable = (tbl) => {
    const key = `${tbl.datasetId}.${tbl.tableId}`;
    setSelectedTables((prev) => {
      const exists = prev.some((item) => `${item.datasetId}.${item.tableId}` === key);
      if (exists) {
        return prev.filter((item) => `${item.datasetId}.${item.tableId}` !== key);
      }
      return [
        ...prev,
        {
          id: key,
          datasetId: tbl.datasetId,
          tableId: tbl.tableId,
          dateColumn: null,
        },
      ];
    });
  };

  const removeSelectedTable = (datasetId, tableId) => {
    const key = `${datasetId}.${tableId}`;
    setSelectedTables((prev) =>
      prev.filter((item) => `${item.datasetId}.${item.tableId}` !== key)
    );
  };

  const handleToggleAllFiltered = () => {
    if (allFilteredSelected) {
      const removeKeys = new Set(filteredTables.map((t) => `${t.datasetId}.${t.tableId}`));
      setSelectedTables((prev) =>
        prev.filter((item) => !removeKeys.has(`${item.datasetId}.${item.tableId}`))
      );
    } else {
      setSelectedTables((prev) => {
        const existing = new Set(prev.map((item) => `${item.datasetId}.${item.tableId}`));
        const additions = filteredTables
          .filter((t) => !existing.has(`${t.datasetId}.${t.tableId}`))
          .map((t) => ({
            id: `${t.datasetId}.${t.tableId}`,
            datasetId: t.datasetId,
            tableId: t.tableId,
            dateColumn: null,
          }));
        return [...prev, ...additions];
      });
    }
  };

  const handleClearAll = () => {
    setSelectedTables([]);
  };

  const handleSave = async () => {
    setSaving(true);
    setNotice(null);
    setError('');
    try {
      const payload = selectedTables.map((t) => ({
        datasetId: t.datasetId,
        tableId: t.tableId,
        dateColumn: t.dateColumn || null,
      }));
      const res = await manageBigQueryApi.updateCollectionSettings(payload, customer);
      const saved = res?.selectedTables || [];
      setSelectedTables(saved);
      setInitialSelected(saved);
      setMeta({
        updatedAt: res?.updatedAt || null,
        updatedBy: res?.updatedBy || '',
      });
      setNotice({
        type: 'success',
        text:
          saved.length > 0
            ? `${saved.length}개 테이블이 저장되었습니다. 데이터 수집 현황 탭에 즉시 반영됩니다.`
            : '지정된 테이블을 모두 해제했습니다.',
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err.message || 'BigQuery 테이블 설정 저장에 실패했습니다.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bq-col-container">
      <div className="bq-col-header">
        <div className="bq-col-title-group">
          <h2>BigQuery 테이블 설정</h2>
          <p>
            데이터 수집 현황 탭에서 최근 14일 수집 내역을 확인할 BigQuery 테이블을 선택합니다.
            {projectId && <span className="bq-col-project-chip">{projectId}</span>}
          </p>
        </div>

        <div className="bq-col-header-actions">
          {onNavigateToOverview && (
            <button
              type="button"
              className="bq-col-header-btn"
              onClick={onNavigateToOverview}
            >
              <span className="material-symbols-outlined">arrow_back</span>
              <span>수집 현황 보기</span>
            </button>
          )}
          <button
            type="button"
            className="bq-col-header-btn"
            onClick={() => {
              fetchSettings();
              if (activeDataset) fetchDatasetTables(activeDataset, { force: true });
            }}
            disabled={loadingInit || loadingTables}
          >
            <span
              className={`material-symbols-outlined ${
                loadingInit || loadingTables ? 'spinner' : ''
              }`}
            >
              refresh
            </span>
            <span>새로고침</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className={`bq-col-notice ${notice.type}`}>
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="알림 닫기">
            ×
          </button>
        </div>
      )}

      {error && (
        <div className="bq-col-error-box">
          <strong>오류:</strong> {error}
        </div>
      )}

      {/* 현재 선택된 테이블 요약 칩 영역 */}
      <div className="bq-col-panel">
        <div className="bq-col-selected-bar">
          <div className="bq-col-selected-head">
            <strong>선택된 테이블 ({selectedTables.length}개)</strong>
            {meta.updatedAt && (
              <span className="bq-col-subtext">
                마지막 저장: {formatDateTime(meta.updatedAt)}
                {meta.updatedBy ? ` (${meta.updatedBy})` : ''}
              </span>
            )}
          </div>
          {selectedTables.length > 0 ? (
            <div className="bq-col-chip-list">
              {selectedTables.map((item) => (
                <span key={`${item.datasetId}.${item.tableId}`} className="bq-col-chip">
                  <span className="bq-col-chip-ds">{item.datasetId}.</span>
                  <span>{item.tableId}</span>
                  <button
                    type="button"
                    onClick={() => removeSelectedTable(item.datasetId, item.tableId)}
                    aria-label={`${item.tableId} 제거`}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          ) : (
            <div className="bq-col-subtext">
              아래에서 데이터셋을 고르고 모니터링할 테이블을 체크한 뒤 저장해 주세요.
            </div>
          )}
        </div>
      </div>

      {/* 데이터셋 선택 + 테이블 체크리스트 */}
      <div className="bq-col-panel">
        <div className="bq-col-toolbar">
          <div className="bq-col-filters">
            <select
              className="bq-col-select"
              value={activeDataset}
              onChange={(e) => setActiveDataset(e.target.value)}
              disabled={loadingInit || datasets.length === 0}
              aria-label="데이터셋 선택"
            >
              {datasets.length === 0 ? (
                <option value="">데이터셋 없음</option>
              ) : (
                datasets.map((ds) => (
                  <option key={ds} value={ds}>
                    데이터셋: {ds}
                  </option>
                ))
              )}
            </select>
            <input
              type="text"
              className="bq-col-search"
              placeholder="테이블명 검색..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <label className="bq-col-toggle">
              <input
                type="checkbox"
                checked={onlySelected}
                onChange={(e) => setOnlySelected(e.target.checked)}
              />
              <span>선택만 보기</span>
            </label>
          </div>

          <div className="bq-col-filters">
            <button
              type="button"
              className="bq-col-btn secondary"
              onClick={handleClearAll}
              disabled={saving || selectedTables.length === 0}
            >
              전체 해제
            </button>
            <button
              type="button"
              className="bq-col-btn primary"
              onClick={handleSave}
              disabled={saving || loadingInit || !isDirty}
            >
              {saving ? '저장 중...' : '설정 저장'}
            </button>
          </div>
        </div>

        {loadingInit || loadingTables ? (
          <div className="bq-col-empty">테이블 목록을 불러오는 중입니다...</div>
        ) : filteredTables.length === 0 ? (
          <div className="bq-col-empty">
            {currentTables.length === 0
              ? '선택한 데이터셋에 테이블이 없습니다.'
              : '검색 조건과 일치하는 테이블이 없습니다.'}
          </div>
        ) : (
          <div className="bq-col-table-wrap">
            <table className="bq-col-settings-table">
              <thead>
                <tr>
                  <th className="bq-col-check-col">
                    <input
                      type="checkbox"
                      checked={allFilteredSelected}
                      onChange={handleToggleAllFiltered}
                      aria-label="검색 결과 전체 선택"
                    />
                  </th>
                  <th>데이터셋</th>
                  <th>테이블명</th>
                  <th>유형</th>
                  <th>생성일</th>
                </tr>
              </thead>
              <tbody>
                {filteredTables.map((tbl) => {
                  const key = `${tbl.datasetId}.${tbl.tableId}`;
                  const checked = selectedIdSet.has(key);
                  return (
                    <tr
                      key={key}
                      className={`bq-col-selectable-row${checked ? ' selected' : ''}`}
                      onClick={() => toggleTable(tbl)}
                    >
                      <td
                        className="bq-col-check-col"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleTable(tbl)}
                          aria-label={`${tbl.tableId} 선택`}
                        />
                      </td>
                      <td>
                        <span className="bq-col-ds-tag">{tbl.datasetId}</span>
                      </td>
                      <td>
                        <span className="bq-col-table-name">{tbl.tableId}</span>
                      </td>
                      <td>
                        <span className="bq-col-type-badge">{tbl.tableType}</span>
                      </td>
                      <td className="bq-col-subtext">{formatDateTime(tbl.created)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
