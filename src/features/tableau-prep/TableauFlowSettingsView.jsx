import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { manageTableauApi } from '../../shared/api';
import './styles.css';

const STATUS_META = {
  Pending: { label: '대기 중', className: 'pending' },
  InProgress: { label: '실행 중', className: 'running' },
  Success: { label: '성공', className: 'success' },
  Failed: { label: '실패', className: 'failed' },
  Cancelled: { label: '취소됨', className: 'cancelled' },
  Unknown: { label: '상태 미확인', className: 'unknown' },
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
    second: '2-digit',
    hour12: false,
  });
};

const formatDuration = (seconds) => {
  if (seconds === null || seconds === undefined) return '-';
  if (seconds < 60) return `${seconds}초`;
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins < 60) return `${mins}분 ${secs}초`;
  const hours = Math.floor(mins / 60);
  return `${hours}시간 ${mins % 60}분`;
};

const renderStatusBadge = (status) => {
  const meta = STATUS_META[status] || STATUS_META.Unknown;
  return (
    <span className={`atria-prep-status-badge ${meta.className}`}>
      <span className="atria-prep-status-dot" />
      {meta.label}
    </span>
  );
};

export function TableauFlowSettingsView({ customer = 'atria', onNavigateToPrep }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null);

  const [configured, setConfigured] = useState(true);
  const [missingEnvVars, setMissingEnvVars] = useState([]);
  const [availableFlows, setAvailableFlows] = useState([]);
  const [selectedFlowIds, setSelectedFlowIds] = useState([]);
  const [initialSelected, setInitialSelected] = useState([]);
  const [meta, setMeta] = useState({ updatedAt: null, updatedBy: '' });

  const [searchQuery, setSearchQuery] = useState('');
  const [projectFilter, setProjectFilter] = useState('ALL');
  const [onlySelected, setOnlySelected] = useState(false);

  const fetchSettings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await manageTableauApi.getPrepFlowSettings(customer);
      setConfigured(Boolean(data?.configured));
      setMissingEnvVars(data?.missingEnvVars || []);
      setAvailableFlows(data?.availableFlows || []);
      const saved = data?.selectedFlowIds || [];
      setSelectedFlowIds(saved);
      setInitialSelected(saved);
      setMeta({
        updatedAt: data?.updatedAt || null,
        updatedBy: data?.updatedBy || '',
      });
    } catch (err) {
      setError(err.message || 'Prep 작업 설정을 불러오지 못했습니다.');
    } finally {
      setLoading(false);
    }
  }, [customer]);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  const projectOptions = useMemo(() => {
    const names = new Set();
    availableFlows.forEach((flow) => {
      if (flow.projectName) names.add(flow.projectName);
    });
    return Array.from(names).sort((a, b) => a.localeCompare(b, 'ko'));
  }, [availableFlows]);

  const filteredFlows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const selectedSet = new Set(selectedFlowIds);
    return availableFlows.filter((flow) => {
      if (projectFilter !== 'ALL' && (flow.projectName || '') !== projectFilter) return false;
      if (onlySelected && !selectedSet.has(flow.id)) return false;
      if (!q) return true;
      return (
        (flow.name || '').toLowerCase().includes(q) ||
        (flow.projectName || '').toLowerCase().includes(q)
      );
    });
  }, [availableFlows, projectFilter, onlySelected, selectedFlowIds, searchQuery]);

  const isDirty = useMemo(() => {
    if (selectedFlowIds.length !== initialSelected.length) return true;
    const setA = new Set(selectedFlowIds);
    return initialSelected.some((id) => !setA.has(id));
  }, [selectedFlowIds, initialSelected]);

  const allFilteredSelected = useMemo(() => {
    if (filteredFlows.length === 0) return false;
    const selectedSet = new Set(selectedFlowIds);
    return filteredFlows.every((flow) => selectedSet.has(flow.id));
  }, [filteredFlows, selectedFlowIds]);

  const toggleFlow = (flowId) => {
    setSelectedFlowIds((prev) =>
      prev.includes(flowId) ? prev.filter((id) => id !== flowId) : [...prev, flowId]
    );
  };

  const handleToggleAllFiltered = () => {
    if (allFilteredSelected) {
      const filteredIds = new Set(filteredFlows.map((f) => f.id));
      setSelectedFlowIds((prev) => prev.filter((id) => !filteredIds.has(id)));
    } else {
      const merged = new Set(selectedFlowIds);
      filteredFlows.forEach((flow) => merged.add(flow.id));
      setSelectedFlowIds(Array.from(merged));
    }
  };

  const handleClearAll = () => {
    setSelectedFlowIds([]);
  };

  const handleSave = async () => {
    setSaving(true);
    setNotice(null);
    setError('');
    try {
      const res = await manageTableauApi.updatePrepFlowSettings(selectedFlowIds, customer);
      const saved = res?.selectedFlowIds || [];
      setSelectedFlowIds(saved);
      setInitialSelected(saved);
      setMeta({
        updatedAt: res?.updatedAt || null,
        updatedBy: res?.updatedBy || '',
      });
      setNotice({
        type: 'success',
        text:
          saved.length > 0
            ? `${saved.length}개 Prep 작업이 저장되었습니다. Tableau Prep 탭에 즉시 반영됩니다.`
            : '지정된 작업을 모두 해제했습니다.',
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err.message || '작업 설정 저장에 실패했습니다.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="atria-prep-container">
      <div className="atria-header-section">
        <div className="atria-title-group">
          <h2>Tableau Prep 설정</h2>
          <p>
            이 페이지의 Tableau Prep 탭에 표시할 작업을 선택하여 저장합니다.
          </p>
        </div>
        <div className="atria-prep-header-actions">
          {onNavigateToPrep && (
            <button
              type="button"
              className="refresh-btn"
              onClick={onNavigateToPrep}
            >
              <span className="material-symbols-outlined">arrow_back</span>
              <span>Tableau Prep 보기</span>
            </button>
          )}
          <button
            type="button"
            className="refresh-btn"
            onClick={fetchSettings}
            disabled={loading}
          >
            <span className={`material-symbols-outlined ${loading ? 'spinner' : ''}`}>refresh</span>
            <span>{loading ? '불러오는 중...' : '새로고침'}</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className={`atria-prep-notice ${notice.type}`}>
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="알림 닫기">
            ×
          </button>
        </div>
      )}

      {error && (
        <div className="atria-prep-error-box">
          <strong>오류:</strong> {error}
        </div>
      )}

      {!configured && (
        <div className="atria-prep-setup-card">
          <h3>Tableau Cloud 연동 설정이 필요합니다</h3>
          <p>
            백엔드 환경변수(<code>{missingEnvVars.join(', ')}</code>)를 먼저 설정해 주세요.
          </p>
        </div>
      )}

      <div className="atria-prep-panel">
        <div className="atria-prep-toolbar">
          <div className="atria-prep-settings-summary">
            <strong>
              선택된 작업 {selectedFlowIds.length}개 / 전체 {availableFlows.length}개
            </strong>
            {meta.updatedAt && (
              <span className="atria-prep-subtext">
                마지막 저장: {formatDateTime(meta.updatedAt)}
                {meta.updatedBy ? ` (${meta.updatedBy})` : ''}
              </span>
            )}
          </div>

          <div className="atria-prep-filters">
            {projectOptions.length > 1 && (
              <select
                className="atria-prep-project-select"
                value={projectFilter}
                onChange={(e) => setProjectFilter(e.target.value)}
                aria-label="프로젝트 필터"
              >
                <option value="ALL">전체 프로젝트</option>
                {projectOptions.map((projectName) => (
                  <option key={projectName} value={projectName}>
                    {projectName}
                  </option>
                ))}
              </select>
            )}
            <input
              type="text"
              className="atria-prep-search-input"
              placeholder="Flow명, 프로젝트명 검색..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <label className="atria-prep-autorefresh-toggle">
              <input
                type="checkbox"
                checked={onlySelected}
                onChange={(e) => setOnlySelected(e.target.checked)}
              />
              <span>선택만 보기</span>
            </label>
            <button
              type="button"
              className="atria-prep-btn secondary"
              onClick={handleClearAll}
              disabled={loading || selectedFlowIds.length === 0}
            >
              선택 해제
            </button>
            <button
              type="button"
              className="atria-prep-btn primary"
              onClick={handleSave}
              disabled={saving || loading || !isDirty}
            >
              {saving ? '저장 중...' : '설정 저장'}
            </button>
          </div>
        </div>

        {loading ? (
          <div className="atria-prep-empty">Tableau Cloud 작업 목록을 불러오는 중입니다...</div>
        ) : filteredFlows.length === 0 ? (
          <div className="atria-prep-empty">
            {availableFlows.length === 0
              ? 'Tableau Cloud에서 조회된 Prep 작업이 없습니다.'
              : '검색 조건과 일치하는 작업이 없습니다.'}
          </div>
        ) : (
          <div className="atria-prep-table-wrap">
            <table className="atria-prep-table">
              <thead>
                <tr>
                  <th className="atria-prep-check-col">
                    <input
                      type="checkbox"
                      checked={allFilteredSelected}
                      onChange={handleToggleAllFiltered}
                      aria-label="검색 결과 전체 선택"
                    />
                  </th>
                  <th>Flow / 프로젝트</th>
                  <th>스케줄 / 다음 실행</th>
                  <th>최근 상태</th>
                  <th>최근 실행 시각 / 소요</th>
                </tr>
              </thead>
              <tbody>
                {filteredFlows.map((flow) => {
                  const checked = selectedFlowIds.includes(flow.id);
                  const latestRun = flow.latestRun;
                  return (
                    <tr
                      key={flow.id}
                      className={`atria-prep-selectable-row ${checked ? 'selected' : ''}`}
                      onClick={() => toggleFlow(flow.id)}
                    >
                      <td
                        className="atria-prep-check-col"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleFlow(flow.id)}
                          aria-label={`${flow.name} 선택`}
                        />
                      </td>
                      <td>
                        <div className="atria-prep-flow-cell">
                          <span className="atria-prep-flow-name">{flow.name}</span>
                          {flow.webpageUrl && (
                            <a
                              href={flow.webpageUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="atria-prep-ext-link"
                              title="Tableau Cloud에서 열기"
                              onClick={(e) => e.stopPropagation()}
                            >
                              열기 ↗
                            </a>
                          )}
                        </div>
                        <div className="atria-prep-subtext">
                          <span>{flow.projectName || '기본 프로젝트'}</span>
                          {flow.consecutiveFailedCount > 0 && (
                            <span className="atria-prep-fail-streak">
                              연속 실패 {flow.consecutiveFailedCount}회
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        {flow.scheduleCount > 0 ? (
                          <>
                            <div>다음 실행: {formatDateTime(flow.nextRunAt)}</div>
                            {flow.scheduleCount > 1 && (
                              <div className="atria-prep-subtext">
                                스케줄 {flow.scheduleCount}개 등록
                              </div>
                            )}
                          </>
                        ) : (
                          <span className="atria-prep-subtext">스케줄 미등록 (수동)</span>
                        )}
                      </td>
                      <td>
                        {latestRun ? (
                          renderStatusBadge(latestRun.status)
                        ) : (
                          <span className="atria-prep-subtext">이력 없음</span>
                        )}
                      </td>
                      <td>
                        <div>{formatDateTime(latestRun?.startedAt)}</div>
                        <div className="atria-prep-subtext">
                          소요: {formatDuration(latestRun?.durationSeconds)}
                        </div>
                      </td>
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
