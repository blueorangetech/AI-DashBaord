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

export function TableauPrepView({
  customer = 'atria',
  onApiStatusChange,
  canManage = false,
  onOpenFlowSettings,
}) {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null); // { type: 'success' | 'error', text: string }

  const [activeTab, setActiveTab] = useState('flows'); // 'flows' | 'runs'
  const [searchQuery, setSearchQuery] = useState('');
  const [projectFilter, setProjectFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [autoRefresh, setAutoRefresh] = useState(true);

  const [actionLoadingMap, setActionLoadingMap] = useState({});
  const [expandedFlowIds, setExpandedFlowIds] = useState({});
  const [jobModal, setJobModal] = useState({ open: false, loading: false, data: null, error: '' });

  const fetchOverview = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) {
        setLoading(true);
        onApiStatusChange?.('loading');
      }
      setError('');
      try {
        const data = await manageTableauApi.getPrepOverview(customer, 50);
        setOverview(data);
        onApiStatusChange?.(data?.configured ? 'connected' : 'mock');
      } catch (err) {
        setError(err.message || 'Tableau Prep 작업 현황을 불러오지 못했습니다.');
        onApiStatusChange?.('error');
      } finally {
        if (!silent) {
          setLoading(false);
        }
      }
    },
    [customer, onApiStatusChange]
  );

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  // 실행 중인 작업이 있거나 자동 새로고침이 켜져 있을 때 15초마다 백그라운드 갱신
  useEffect(() => {
    if (!autoRefresh || !overview?.configured) return undefined;
    const intervalMs = overview?.summary?.runningCount > 0 ? 10000 : 30000;
    const timer = setInterval(() => {
      fetchOverview({ silent: true });
    }, intervalMs);
    return () => clearInterval(timer);
  }, [autoRefresh, overview?.configured, overview?.summary?.runningCount, fetchOverview]);

  const showNotice = useCallback((type, text) => {
    setNotice({ type, text });
  }, []);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  const setKeyLoading = (key, isBusy) => {
    setActionLoadingMap((prev) => ({ ...prev, [key]: isBusy }));
  };

  const handleRunFlow = async (flowId, flowName) => {
    const key = `flow:${flowId}`;
    setKeyLoading(key, true);
    try {
      const res = await manageTableauApi.runPrepFlow(flowId, customer);
      showNotice(
        'success',
        `'${flowName}' Flow를 즉시 실행했습니다.${res?.jobId ? ` (Job ID: ${res.jobId})` : ''}`
      );
      await fetchOverview({ silent: true });
    } catch (err) {
      showNotice('error', err.message || 'Flow 실행 요청에 실패했습니다.');
    } finally {
      setKeyLoading(key, false);
    }
  };

  const handleRunOutputStep = async (flow, step) => {
    const key = `step:${flow.id}:${step.id}`;
    setKeyLoading(key, true);
    try {
      const res = await manageTableauApi.runPrepFlow(flow.id, customer, [step.id]);
      showNotice(
        'success',
        `'${flow.name} > ${step.name}' 출력을 단독 실행했습니다.${res?.jobId ? ` (Job ID: ${res.jobId})` : ''}`
      );
      await fetchOverview({ silent: true });
    } catch (err) {
      showNotice('error', err.message || '출력 단독 실행 요청에 실패했습니다.');
    } finally {
      setKeyLoading(key, false);
    }
  };

  const toggleFlowExpand = (flowId) => {
    setExpandedFlowIds((prev) => ({ ...prev, [flowId]: !prev[flowId] }));
  };

  const handleCancelRun = async (run) => {
    if (!window.confirm(`'${run.flowName}' 실행 중인 작업을 취소하시겠습니까?`)) {
      return;
    }
    const key = `cancel:${run.id}`;
    setKeyLoading(key, true);
    try {
      await manageTableauApi.cancelPrepRun(run.id, customer);
      showNotice('success', `'${run.flowName}' 실행 취소를 요청했습니다.`);
      await fetchOverview({ silent: true });
    } catch (err) {
      showNotice('error', err.message || '작업 취소에 실패했습니다.');
    } finally {
      setKeyLoading(key, false);
    }
  };

  const handleOpenJobDetail = async (jobId) => {
    if (!jobId) return;
    setJobModal({ open: true, loading: true, data: null, error: '' });
    try {
      const detail = await manageTableauApi.getPrepJobDetail(jobId, customer);
      setJobModal({ open: true, loading: false, data: detail, error: '' });
    } catch (err) {
      setJobModal({
        open: true,
        loading: false,
        data: null,
        error: err.message || '작업 상세 로그를 불러오지 못했습니다.',
      });
    }
  };

  const projectOptions = useMemo(() => {
    const names = new Set();
    (overview?.tasks || []).forEach((item) => {
      if (item.projectName) names.add(item.projectName);
    });
    (overview?.flows || []).forEach((item) => {
      if (item.projectName) names.add(item.projectName);
    });
    (overview?.runs || []).forEach((item) => {
      if (item.projectName) names.add(item.projectName);
    });
    return Array.from(names).sort((a, b) => a.localeCompare(b, 'ko'));
  }, [overview?.tasks, overview?.flows, overview?.runs]);

  const filteredFlows = useMemo(() => {
    const flows = overview?.flows || [];
    const q = searchQuery.trim().toLowerCase();
    return flows.filter((flow) => {
      if (projectFilter !== 'ALL' && (flow.projectName || '') !== projectFilter) return false;
      const latestStatus = flow.latestRun?.status || 'Unknown';
      if (statusFilter === 'RUNNING' && !flow.isRunning) return false;
      if (statusFilter === 'FAILED' && latestStatus !== 'Failed') return false;
      if (statusFilter === 'SUCCESS' && latestStatus !== 'Success') return false;
      if (!q) return true;
      return (
        (flow.name || '').toLowerCase().includes(q) ||
        (flow.projectName || '').toLowerCase().includes(q)
      );
    });
  }, [overview?.flows, projectFilter, searchQuery, statusFilter]);

  const filteredRuns = useMemo(() => {
    const runs = overview?.runs || [];
    const q = searchQuery.trim().toLowerCase();
    return runs.filter((run) => {
      if (projectFilter !== 'ALL' && (run.projectName || '') !== projectFilter) return false;
      if (statusFilter === 'RUNNING' && !run.isRunning) return false;
      if (statusFilter === 'FAILED' && run.status !== 'Failed') return false;
      if (statusFilter === 'SUCCESS' && run.status !== 'Success') return false;
      if (!q) return true;
      return (
        (run.flowName || '').toLowerCase().includes(q) ||
        (run.projectName || '').toLowerCase().includes(q) ||
        (run.id || '').toLowerCase().includes(q)
      );
    });
  }, [overview?.runs, projectFilter, searchQuery, statusFilter]);

  const summary = useMemo(() => {
    const base = overview?.summary || {
      totalTasks: 0,
      totalFlows: 0,
      scheduledFlowCount: 0,
      runningCount: 0,
      successCount: 0,
      failedCount: 0,
      lastSyncedAt: null,
    };
    if (projectFilter === 'ALL') return base;
    const flowsInProject = (overview?.flows || []).filter((f) => (f.projectName || '') === projectFilter);
    const runsInProject = (overview?.runs || []).filter((r) => (r.projectName || '') === projectFilter);
    return {
      totalTasks: flowsInProject.reduce((acc, f) => acc + (f.scheduleCount || 0), 0),
      totalFlows: flowsInProject.length,
      scheduledFlowCount: flowsInProject.filter((f) => (f.scheduleCount || 0) > 0).length,
      runningCount: runsInProject.filter((r) => r.isRunning).length,
      successCount: runsInProject.filter((r) => r.status === 'Success').length,
      failedCount: runsInProject.filter((r) => r.status === 'Failed').length,
      lastSyncedAt: base.lastSyncedAt,
    };
  }, [overview, projectFilter]);

  return (
    <div className="atria-prep-container">
      {/* 상단 헤더 */}
      <div className="atria-header-section">
        <div className="atria-title-group">
          <h2>Tableau Prep</h2>
          <p>
            Tableau Cloud Prep Flow 실행 현황을 모니터링하고, 실패 작업을 즉시 재시도하거나 중단할 수 있습니다.
          </p>
        </div>

        <div className="atria-prep-header-actions">
          <label className="atria-prep-autorefresh-toggle">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
            />
            <span>자동 갱신</span>
          </label>
          <button
            type="button"
            className="refresh-btn"
            onClick={() => fetchOverview()}
            disabled={loading}
          >
            <span className={`material-symbols-outlined ${loading ? 'spinner' : ''}`}>refresh</span>
            <span>{loading ? '동기화 중...' : '새로고침'}</span>
          </button>
        </div>
      </div>

      {/* 알림 배너 */}
      {notice && (
        <div className={`atria-prep-notice ${notice.type}`}>
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="알림 닫기">
            ×
          </button>
        </div>
      )}

      {/* 에러 배너 */}
      {error && (
        <div className="atria-prep-error-box">
          <strong>연동 오류:</strong> {error}
        </div>
      )}

      {/* 환경변수 미설정 안내 */}
      {overview && !overview.configured && (
        <div className="atria-prep-setup-card">
          <h3>Tableau Cloud 연동 설정이 필요합니다</h3>
          <p>
            백엔드(<code>media_data_collector/.env</code>)에 아래 Tableau Cloud PAT 접속 정보를 설정한 뒤 서버를 재시작하면 스케줄된 Prep 작업 목록이 자동으로 표시됩니다.
          </p>
          <ul className="atria-prep-env-list">
            {(overview.missingEnvVars || []).map((envKey) => (
              <li key={envKey}>
                <code>{envKey}</code>
              </li>
            ))}
          </ul>
          <pre className="atria-prep-env-sample">
{`TABLEAU_SERVER_URL=https://본인_사이트_도메인.online.tableau.com
TABLEAU_SITE_CONTENT_URL=your-site-name
TABLEAU_PAT_NAME=your-pat-name
TABLEAU_PAT_SECRET=your-pat-secret`}
          </pre>
        </div>
      )}

      {/* 지정된 작업 없음 안내 */}
      {overview && overview.configured && !overview.hasSelectedFlows ? (
        <div className="atria-prep-panel">
          <div className="atria-prep-no-projects">
            <span className="material-symbols-outlined atria-prep-no-projects-icon">folder_off</span>
            <h3>지정된 작업이 없습니다</h3>
            <p>
              관리자가 <strong>설정 및 관리 &gt; Tableau Prep 설정</strong>에서 이 페이지에 표시할 작업을 지정하면 현황이 표시됩니다.
            </p>
            {canManage && onOpenFlowSettings && (
              <button
                type="button"
                className="atria-prep-btn primary"
                onClick={onOpenFlowSettings}
              >
                작업 지정하러 가기
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* KPI 카드 */}
          <div className="atria-kpi-grid atria-prep-kpi-grid">
            <div className="atria-kpi-card">
              <div className="kpi-title">전체 Prep Flow</div>
              <div className="kpi-value">{summary.totalFlows}</div>
              <div className="atria-prep-kpi-sub">스케줄 등록 {summary.scheduledFlowCount ?? 0}개</div>
            </div>
            <div className="atria-kpi-card">
              <div className="kpi-title">현재 실행 중</div>
              <div className="kpi-value atria-prep-text-running">{summary.runningCount}</div>
              <div className="atria-prep-kpi-sub">
                마지막 동기화: {formatDateTime(summary.lastSyncedAt)}
              </div>
            </div>
          </div>

          {/* 탭 + 검색/필터 툴바 */}
          <div className="atria-prep-panel">
            <div className="atria-prep-toolbar">
              <div className="atria-prep-tabs">
                <button
                  type="button"
                  className={`atria-prep-tab ${activeTab === 'flows' ? 'active' : ''}`}
                  onClick={() => setActiveTab('flows')}
                >
                  Prep Flow 목록 ({filteredFlows.length})
                </button>
                <button
                  type="button"
                  className={`atria-prep-tab ${activeTab === 'runs' ? 'active' : ''}`}
                  onClick={() => setActiveTab('runs')}
                >
                  최근 실행 이력 ({filteredRuns.length})
                </button>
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
                  placeholder="Flow명, 프로젝트 검색..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <div className="atria-prep-filter-pills">
                  {[
                    { id: 'ALL', label: '전체' },
                    { id: 'RUNNING', label: '실행 중' },
                    { id: 'FAILED', label: '실패' },
                    { id: 'SUCCESS', label: '성공' },
                  ].map((pill) => (
                    <button
                      key={pill.id}
                      type="button"
                      className={`atria-prep-pill ${statusFilter === pill.id ? 'active' : ''}`}
                      onClick={() => setStatusFilter(pill.id)}
                    >
                      {pill.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 테이블 영역 */}
            {loading && !overview ? (
              <div className="atria-prep-empty">Tableau Cloud 작업 목록을 불러오는 중입니다...</div>
            ) : activeTab === 'flows' ? (
              filteredFlows.length === 0 ? (
                <div className="atria-prep-empty">
                  표시할 Prep Flow가 없습니다.
                </div>
              ) : (
                <div className="atria-prep-table-wrap">
                  <table className="atria-prep-table">
                    <thead>
                      <tr>
                        <th>Flow / 프로젝트</th>
                        <th>스케줄 / 다음 실행</th>
                        <th>최근 상태</th>
                        <th>최근 실행 시각 / 소요</th>
                        <th className="align-right">작업 제어</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredFlows.map((flow) => {
                        const latestRun = flow.latestRun;
                        const flowBusy = Boolean(actionLoadingMap[`flow:${flow.id}`]);
                        const cancelBusy = latestRun ? Boolean(actionLoadingMap[`cancel:${latestRun.id}`]) : false;
                        const outputSteps = flow.outputSteps || [];
                        const hasOutputs = outputSteps.length > 0;
                        const isExpanded = Boolean(expandedFlowIds[flow.id]);

                        return (
                          <React.Fragment key={flow.id}>
                            <tr>
                              <td>
                                <div className="atria-prep-flow-cell">
                                  {hasOutputs && (
                                    <button
                                      type="button"
                                      className={`atria-prep-expand-btn ${isExpanded ? 'expanded' : ''}`}
                                      onClick={() => toggleFlowExpand(flow.id)}
                                      aria-label={isExpanded ? '출력 목록 접기' : '출력 목록 펼치기'}
                                      title="출력 단계 보기"
                                    >
                                      <span className="material-symbols-outlined">
                                        {isExpanded ? 'expand_more' : 'chevron_right'}
                                      </span>
                                    </button>
                                  )}
                                  <span className="atria-prep-flow-name">{flow.name}</span>
                                  {hasOutputs && (
                                    <button
                                      type="button"
                                      className="atria-prep-outputs-badge"
                                      onClick={() => toggleFlowExpand(flow.id)}
                                    >
                                      출력 {outputSteps.length}개
                                    </button>
                                  )}
                                  {flow.webpageUrl && (
                                    <a
                                      href={flow.webpageUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="atria-prep-ext-link"
                                      title="Tableau Cloud에서 열기"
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
                                {latestRun ? renderStatusBadge(latestRun.status) : <span className="atria-prep-subtext">이력 없음</span>}
                              </td>
                              <td>
                                <div>{formatDateTime(latestRun?.startedAt)}</div>
                                <div className="atria-prep-subtext">
                                  소요: {formatDuration(latestRun?.durationSeconds)}
                                </div>
                              </td>
                              <td className="align-right">
                                <div className="atria-prep-action-group">
                                  {latestRun?.backgroundJobId && latestRun?.status === 'Failed' && (
                                    <button
                                      type="button"
                                      className="atria-prep-btn secondary"
                                      onClick={() => handleOpenJobDetail(latestRun.backgroundJobId)}
                                    >
                                      오류 로그
                                    </button>
                                  )}
                                  {flow.isRunning && latestRun ? (
                                    <button
                                      type="button"
                                      className="atria-prep-btn danger"
                                      disabled={cancelBusy}
                                      onClick={() => handleCancelRun(latestRun)}
                                    >
                                      {cancelBusy ? '취소 중...' : '실행 취소'}
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      className="atria-prep-btn primary"
                                      disabled={flowBusy}
                                      onClick={() => handleRunFlow(flow.id, flow.name)}
                                    >
                                      {flowBusy ? '요청 중...' : '전체 실행'}
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>

                            {hasOutputs && isExpanded && (
                              <tr className="atria-prep-outputs-row">
                                <td colSpan={5}>
                                  <div className="atria-prep-outputs-box">
                                    <div className="atria-prep-outputs-header">
                                      <span>출력 단계 ({outputSteps.length}개)</span>
                                      <span className="atria-prep-outputs-hint">
                                        특정 출력만 선택하여 단독 실행할 수 있습니다.
                                      </span>
                                    </div>
                                    <div className="atria-prep-outputs-list">
                                      {outputSteps.map((step) => {
                                        const stepBusy = Boolean(
                                          actionLoadingMap[`step:${flow.id}:${step.id}`]
                                        );
                                        return (
                                          <div key={step.id} className="atria-prep-output-item">
                                            <div className="atria-prep-output-main">
                                              <span className="material-symbols-outlined atria-prep-output-icon">
                                                subdirectory_arrow_right
                                              </span>
                                              <span className="atria-prep-output-name">{step.name}</span>
                                              {step.consecutiveFailedCount > 0 && (
                                                <span className="atria-prep-fail-streak">
                                                  연속 실패 {step.consecutiveFailedCount}회
                                                </span>
                                              )}
                                            </div>
                                            <div className="atria-prep-output-meta">
                                              {step.scheduleCount > 0 ? (
                                                <span className="atria-prep-output-schedule">
                                                  다음 실행: {formatDateTime(step.nextRunAt)}
                                                  {step.scheduleFrequency ? ` (${step.scheduleFrequency})` : ''}
                                                </span>
                                              ) : (
                                                <span className="atria-prep-subtext">스케줄 미등록</span>
                                              )}
                                              <button
                                                type="button"
                                                className="atria-prep-btn secondary"
                                                disabled={stepBusy || flow.isRunning}
                                                onClick={() => handleRunOutputStep(flow, step)}
                                              >
                                                {stepBusy ? '요청 중...' : '단독 실행'}
                                              </button>
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )
            ) : filteredRuns.length === 0 ? (
              <div className="atria-prep-empty">표시할 실행 이력이 없습니다.</div>
            ) : (
              <div className="atria-prep-table-wrap">
                <table className="atria-prep-table">
                  <thead>
                    <tr>
                      <th>Flow / 프로젝트</th>
                      <th>상태</th>
                      <th>실행 유형</th>
                      <th>시작 시각</th>
                      <th>종료 시각 / 소요</th>
                      <th className="align-right">작업 제어</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRuns.map((run) => {
                      const flowBusy = Boolean(actionLoadingMap[`flow:${run.flowId}`]);
                      const cancelBusy = Boolean(actionLoadingMap[`cancel:${run.id}`]);

                      return (
                        <tr key={run.id}>
                          <td>
                            <div className="atria-prep-flow-name">{run.flowName}</div>
                            <div className="atria-prep-subtext">{run.projectName || '기본 프로젝트'}</div>
                          </td>
                          <td>{renderStatusBadge(run.status)}</td>
                          <td>{run.runType || '-'}</td>
                          <td>{formatDateTime(run.startedAt)}</td>
                          <td>
                            <div>{formatDateTime(run.completedAt)}</div>
                            <div className="atria-prep-subtext">
                              소요: {formatDuration(run.durationSeconds)}
                            </div>
                          </td>
                          <td className="align-right">
                            <div className="atria-prep-action-group">
                              {run.backgroundJobId && (
                                <button
                                  type="button"
                                  className="atria-prep-btn secondary"
                                  onClick={() => handleOpenJobDetail(run.backgroundJobId)}
                                >
                                  상세
                                </button>
                              )}
                              {run.isRunning ? (
                                <button
                                  type="button"
                                  className="atria-prep-btn danger"
                                  disabled={cancelBusy}
                                  onClick={() => handleCancelRun(run)}
                                >
                                  {cancelBusy ? '취소 중...' : '취소'}
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className="atria-prep-btn primary"
                                  disabled={flowBusy || !run.flowId}
                                  onClick={() => handleRunFlow(run.flowId, run.flowName)}
                                >
                                  {flowBusy ? '요청 중...' : '재시도'}
                                </button>
                              )}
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
        </>
      )}

      {/* Job 상세 로그 모달 */}
      {jobModal.open && (
        <div
          className="atria-prep-modal-backdrop"
          onClick={() => setJobModal({ open: false, loading: false, data: null, error: '' })}
        >
          <div className="atria-prep-modal" onClick={(e) => e.stopPropagation()}>
            <div className="atria-prep-modal-header">
              <h3>Tableau Job 상세 정보</h3>
              <button
                type="button"
                onClick={() => setJobModal({ open: false, loading: false, data: null, error: '' })}
              >
                ×
              </button>
            </div>
            <div className="atria-prep-modal-body">
              {jobModal.loading ? (
                <div className="atria-prep-empty">상세 정보를 불러오는 중...</div>
              ) : jobModal.error ? (
                <div className="atria-prep-error-box">{jobModal.error}</div>
              ) : jobModal.data ? (
                <div className="atria-prep-job-detail">
                  <div className="atria-prep-job-meta">
                    <div>
                      <strong>Job ID:</strong> <code>{jobModal.data.id}</code>
                    </div>
                    <div>
                      <strong>상태:</strong> {renderStatusBadge(jobModal.data.status)}
                    </div>
                    <div>
                      <strong>시작:</strong> {formatDateTime(jobModal.data.startedAt)}
                    </div>
                    <div>
                      <strong>종료:</strong> {formatDateTime(jobModal.data.endedAt)}
                    </div>
                  </div>
                  <div className="atria-prep-job-notes">
                    <strong>상태 노트 / 오류 메시지</strong>
                    {jobModal.data.notes && jobModal.data.notes.length > 0 ? (
                      <ul>
                        {jobModal.data.notes.map((note, idx) => (
                          <li key={`${note.type}-${idx}`}>
                            <span className="atria-prep-note-type">{note.type}</span>
                            <span>{note.text || note.value}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="atria-prep-subtext">기록된 상세 노트가 없습니다.</p>
                    )}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
