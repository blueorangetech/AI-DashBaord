import { useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_REPORT_ROW_CATEGORIES,
  INITIAL_DAILY_REPORTS,
} from '../data/communicationData';

const STORAGE_KEY = 'maeil_daily_report_board_v1';

const ROW_STATUS_OPTIONS = ['완료', '진행중', '확인필요', '특이없음'];

function getTodayYmd() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function formatFileSize(bytes) {
  if (!bytes) return '—';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function createEmptyReportDraft() {
  const today = getTodayYmd();
  return {
    reportDate: today,
    title: `[${today.replace(/-/g, '.')}] 매일유업 · 셀렉스 데일리 운영 리포트`,
    businessScope: '전체 (매일유업 · 셀렉스)',
    author: '블루오렌지 운영팀 김민지 AE',
    summary: '',
    attachments: [],
    rows: DEFAULT_REPORT_ROW_CATEGORIES.map((category, idx) => ({
      id: `draft-row-${idx}-${Date.now()}`,
      category,
      target: '',
      detail: '',
      status: '완료',
    })),
  };
}

export default function ReportBoardView({ onNotify }) {
  const [reports, setReports] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return INITIAL_DAILY_REPORTS;
  });

  useEffect(() => {
    try {
      // blob URL은 새로고침 후 만료되므로 메타만 안전하게 영속화
      const serializable = reports.map(rep => ({
        ...rep,
        attachments: (rep.attachments || []).map(att => ({
          id: att.id,
          name: att.name,
          size: att.size,
          type: att.type,
        })),
      }));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable));
    } catch {
      // Ignore storage errors
    }
  }, [reports]);

  const [selectedId, setSelectedId] = useState(() => reports[0]?.id || null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'action_needed'
  const [writeOpen, setWriteOpen] = useState(false);
  const [draft, setDraft] = useState(createEmptyReportDraft);

  // 답글 작성 상태 (광고주 / 대행사 전환 시연 지원)
  const [replyRole, setReplyRole] = useState('client'); // 'client' | 'agency'
  const [replyAuthor, setReplyAuthor] = useState('매일유업 디지털마케팅팀 박서연 과장');
  const [replyText, setReplyText] = useState('');

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...reports]
      .filter(rep => {
        if (statusFilter === 'action_needed') {
          const hasCheck = (rep.rows || []).some(r => r.status === '확인필요' || r.status === '진행중');
          if (!hasCheck) return false;
        }
        if (!q) return true;
        return (
          rep.title.toLowerCase().includes(q) ||
          rep.reportDate.includes(q) ||
          (rep.summary || '').toLowerCase().includes(q) ||
          (rep.rows || []).some(
            r => r.category.toLowerCase().includes(q) || r.detail.toLowerCase().includes(q)
          )
        );
      })
      .sort((a, b) => b.reportDate.localeCompare(a.reportDate));
  }, [reports, searchQuery, statusFilter]);

  const selectedReport = useMemo(
    () => reports.find(r => r.id === selectedId) || filteredReports[0] || null,
    [reports, selectedId, filteredReports]
  );

  const handleRoleSwitch = nextRole => {
    setReplyRole(nextRole);
    setReplyAuthor(
      nextRole === 'client'
        ? '매일유업 디지털마케팅팀 박서연 과장'
        : '블루오렌지 운영팀 김민지 AE'
    );
  };

  const handleAddReply = e => {
    e.preventDefault();
    if (!selectedReport || !replyText.trim()) return;
    const now = new Date();
    const timestamp = `${getTodayYmd()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const newReply = {
      id: `rpl-${Date.now()}`,
      role: replyRole,
      author: replyAuthor.trim() || (replyRole === 'client' ? '광고주 담당자' : '대행사 운영팀'),
      createdAt: timestamp,
      content: replyText.trim(),
    };
    setReports(prev =>
      prev.map(rep =>
        rep.id === selectedReport.id
          ? { ...rep, replies: [...(rep.replies || []), newReply] }
          : rep
      )
    );
    setReplyText('');
    onNotify?.('리포트 게시글에 답글을 등록했습니다.');
  };

  const handleDownloadAttachment = (report, att) => {
    if (att.url) {
      const a = document.createElement('a');
      a.href = att.url;
      a.download = att.name;
      a.click();
      return;
    }
    // 샘플 첨부파일은 해당 일자 규격화 표 요약 CSV로 다운로드 시연
    const lines = [
      `매일유업 · 셀렉스 데일리 운영 리포트 (${report.reportDate})`,
      `제목,${report.title}`,
      `작성자,${report.author}`,
      '',
      '보고 항목,대상 브랜드·매체,발생 사항 및 조치 내용,상태',
      ...(report.rows || []).map(r =>
        [r.category, r.target, r.detail, r.status]
          .map(v => `"${String(v || '').replace(/"/g, '""')}"`)
          .join(',')
      ),
    ];
    const blob = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = att.name.replace(/\.[^.]+$/, '') + '.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onNotify?.(`'${att.name}' 리포트 파일(요약본)을 다운로드했습니다.`);
  };

  // 신규 데일리 리포트 작성 모달 핸들러
  const openWriteModal = () => {
    setDraft(createEmptyReportDraft());
    setWriteOpen(true);
  };

  const handleDraftFiles = e => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const mapped = files.map(file => ({
      id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: file.name,
      size: formatFileSize(file.size),
      type: file.name.split('.').pop()?.toLowerCase() || 'file',
      url: URL.createObjectURL(file),
    }));
    setDraft(prev => ({ ...prev, attachments: [...prev.attachments, ...mapped] }));
    e.target.value = '';
  };

  const removeDraftFile = attId => {
    setDraft(prev => ({
      ...prev,
      attachments: prev.attachments.filter(a => a.id !== attId),
    }));
  };

  const updateDraftRow = (idx, field, val) => {
    setDraft(prev => ({
      ...prev,
      rows: prev.rows.map((r, i) => (i === idx ? { ...r, [field]: val } : r)),
    }));
  };

  const addDraftRow = () => {
    setDraft(prev => ({
      ...prev,
      rows: [
        ...prev.rows,
        { id: `draft-row-${Date.now()}`, category: '', target: '', detail: '', status: '완료' },
      ],
    }));
  };

  const removeDraftRow = idx => {
    setDraft(prev => ({
      ...prev,
      rows: prev.rows.filter((_, i) => i !== idx),
    }));
  };

  const handlePublishReport = e => {
    e.preventDefault();
    if (!draft.title.trim()) {
      onNotify?.('리포트 제목을 입력해 주세요.');
      return;
    }
    const validRows = draft.rows.filter(r => r.category.trim() || r.detail.trim());
    if (!validRows.length) {
      onNotify?.('규격화 표에 최소 1개 이상의 보고 항목을 입력해 주세요.');
      return;
    }
    const now = new Date();
    const createdAt = `${getTodayYmd()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const created = {
      id: `rep-${Date.now()}`,
      reportDate: draft.reportDate,
      title: draft.title.trim(),
      businessScope: draft.businessScope,
      author: draft.author.trim() || '블루오렌지 운영팀',
      createdAt,
      summary: draft.summary.trim() || `${draft.reportDate} 데일리 운영 보고 사항입니다.`,
      attachments: draft.attachments,
      rows: validRows.map(r => ({
        ...r,
        category: r.category.trim() || '기타 보고',
        target: r.target.trim() || '전체',
        detail: r.detail.trim() || '특이사항 없음',
      })),
      replies: [],
    };
    setReports(prev => [created, ...prev]);
    setSelectedId(created.id);
    setWriteOpen(false);
    onNotify?.(`'${created.title}' 데일리 리포트를 등록했습니다.`);
  };

  const handleResetDemo = () => {
    setReports(INITIAL_DAILY_REPORTS);
    setSelectedId(INITIAL_DAILY_REPORTS[0]?.id || null);
    localStorage.removeItem(STORAGE_KEY);
    onNotify?.('리포트 게시판 샘플 데이터를 초기화했습니다.');
  };

  return (
    <div className="ml-view">
      {/* 게시판 목록 패널 */}
      <section className="ml-panel">
        <div className="ml-panel-head">
          <div>
            <h2>데일리 리포트 게시판</h2>
            <p>매일 업로드되는 일일 운영 리포트 파일과 규격화된 보고 항목별 발생 사항을 확인하고 답글로 소통합니다.</p>
          </div>
          <div className="ml-panel-actions">
            <div className="ml-segment" role="tablist" aria-label="게시글 필터">
              <button
                type="button"
                role="tab"
                aria-selected={statusFilter === 'all'}
                className={statusFilter === 'all' ? 'active' : ''}
                onClick={() => setStatusFilter('all')}
              >
                전체 ({reports.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={statusFilter === 'action_needed'}
                className={statusFilter === 'action_needed' ? 'active' : ''}
                onClick={() => setStatusFilter('action_needed')}
              >
                확인·진행 건 포함
              </button>
            </div>
            <input
              type="search"
              className="ml-inline-search"
              placeholder="일자·제목·보고 내용 검색"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              aria-label="리포트 게시판 검색"
            />
            <button type="button" className="ml-btn-primary ml-btn-sm" onClick={openWriteModal}>
              <span className="material-symbols-outlined" aria-hidden="true">upload_file</span>
              데일리 리포트 등록
            </button>
          </div>
        </div>

        <div className="ml-table-scroll">
          <table className="ml-table ml-clickable-table">
            <thead>
              <tr>
                <th className="ml-col-center" style={{ width: 64 }}>번호</th>
                <th className="ml-col-center" style={{ width: 112 }}>보고일자</th>
                <th className="ml-text-left">제목</th>
                <th className="ml-text-left">대상 범위</th>
                <th className="ml-col-center">첨부파일</th>
                <th className="ml-col-center">보고 항목</th>
                <th className="ml-text-left">작성자</th>
                <th className="ml-col-center">답글</th>
              </tr>
            </thead>
            <tbody>
              {filteredReports.map((rep, idx) => {
                const isSelected = selectedReport?.id === rep.id;
                const pendingCount = (rep.rows || []).filter(r => r.status === '확인필요').length;
                return (
                  <tr
                    key={rep.id}
                    className={isSelected ? 'ml-row-selected' : ''}
                    onClick={() => setSelectedId(rep.id)}
                  >
                    <td className="ml-col-center">{filteredReports.length - idx}</td>
                    <td className="ml-col-center"><strong>{rep.reportDate}</strong></td>
                    <td className="ml-text-left">
                      <div className="ml-board-title-cell">
                        <strong>{rep.title}</strong>
                        {pendingCount > 0 && (
                          <span className="ml-board-action-chip">확인필요 {pendingCount}</span>
                        )}
                      </div>
                    </td>
                    <td className="ml-text-left">{rep.businessScope}</td>
                    <td className="ml-col-center">
                      {(rep.attachments || []).length > 0 ? (
                        <span className="ml-tag-pill">
                          <span className="material-symbols-outlined ml-inline-icon" aria-hidden="true">attach_file</span>
                          {rep.attachments.length}
                        </span>
                      ) : (
                        <span className="ml-muted-text">—</span>
                      )}
                    </td>
                    <td className="ml-col-center">{(rep.rows || []).length}건</td>
                    <td className="ml-text-left">{rep.author}</td>
                    <td className="ml-col-center">
                      <span className={`ml-board-reply-count${(rep.replies || []).length > 0 ? ' has-reply' : ''}`}>
                        {(rep.replies || []).length}
                      </span>
                    </td>
                  </tr>
                );
              })}
              {filteredReports.length === 0 && (
                <tr>
                  <td colSpan={8} className="ml-col-center" style={{ padding: '32px 16px', color: '#64748B' }}>
                    검색 조건에 맞는 데일리 리포트가 없습니다.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="ml-table-foot">
          <span>게시글을 클릭하면 하단에서 첨부파일·규격화 일일 보고 표·답글 스레드를 확인할 수 있습니다.</span>
          <button type="button" className="ml-btn-link" onClick={handleResetDemo}>
            샘플 게시글 초기화
          </button>
        </div>
      </section>

      {/* 선택된 리포트 상세 보기 (첨부파일 + 규격화된 일일 보고 표 + 답글) */}
      {selectedReport && (
        <section className="ml-panel ml-board-detail">
          <div className="ml-board-detail-head">
            <div>
              <div className="ml-board-detail-badges">
                <span className="ml-ai-badge">DAILY REPORT</span>
                <span className="ml-pill">보고일자: {selectedReport.reportDate}</span>
                <span className="ml-pill">{selectedReport.businessScope}</span>
              </div>
              <h2>{selectedReport.title}</h2>
              <p className="ml-board-detail-meta">
                작성자: <strong>{selectedReport.author}</strong> · 등록일시: {selectedReport.createdAt}
              </p>
            </div>
          </div>

          {selectedReport.summary && (
            <div className="ml-board-summary-box">
              <strong>운영자 일일 코멘트</strong>
              <p>{selectedReport.summary}</p>
            </div>
          )}

          {/* 첨부파일 영역 */}
          <div className="ml-board-section">
            <h3>
              <span className="material-symbols-outlined" aria-hidden="true">folder_open</span>
              첨부 리포트 파일 ({(selectedReport.attachments || []).length})
            </h3>
            {(selectedReport.attachments || []).length > 0 ? (
              <div className="ml-board-files">
                {selectedReport.attachments.map(att => (
                  <button
                    key={att.id}
                    type="button"
                    className="ml-board-file-chip"
                    onClick={() => handleDownloadAttachment(selectedReport, att)}
                  >
                    <span className="material-symbols-outlined" aria-hidden="true">description</span>
                    <div>
                      <strong>{att.name}</strong>
                      <small>{att.size}</small>
                    </div>
                    <span className="material-symbols-outlined ml-file-dl" aria-hidden="true">download</span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="ml-muted-text">첨부된 리포트 파일이 없습니다.</p>
            )}
          </div>

          {/* 규격화된 일일 보고 표 */}
          <div className="ml-board-section">
            <h3>
              <span className="material-symbols-outlined" aria-hidden="true">table_chart</span>
              규격화 일일 보고 항목 및 발생 사항 ({selectedReport.reportDate})
            </h3>
            <div className="ml-table-scroll ml-board-std-table-wrap">
              <table className="ml-table ml-board-std-table">
                <thead>
                  <tr>
                    <th className="ml-text-left" style={{ width: '21%' }}>보고 항목</th>
                    <th className="ml-text-left" style={{ width: '19%' }}>대상 브랜드 · 매체</th>
                    <th className="ml-text-left">해당 일자 발생 사항 및 조치 내용</th>
                    <th className="ml-col-center" style={{ width: 96 }}>상태</th>
                  </tr>
                </thead>
                <tbody>
                  {(selectedReport.rows || []).map(row => (
                    <tr key={row.id}>
                      <td className="ml-text-left ml-board-cat-cell"><strong>{row.category}</strong></td>
                      <td className="ml-text-left">{row.target}</td>
                      <td className="ml-text-left ml-board-detail-cell">{row.detail}</td>
                      <td className="ml-col-center">
                        <span className={`ml-board-status-pill st-${row.status}`}>{row.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 답글(댓글) 영역 */}
          <div className="ml-board-section ml-board-replies">
            <h3>
              <span className="material-symbols-outlined" aria-hidden="true">forum</span>
              답글 ({(selectedReport.replies || []).length})
            </h3>

            {(selectedReport.replies || []).length === 0 ? (
              <div className="ml-board-empty-reply">
                아직 등록된 답글이 없습니다. 아래에서 광고주 또는 대행사 입장으로 답글을 남겨보세요.
              </div>
            ) : (
              <ul className="ml-reply-list">
                {selectedReport.replies.map(rpl => (
                  <li key={rpl.id} className={`ml-reply-item role-${rpl.role}`}>
                    <div className="ml-reply-head">
                      <span className={`ml-reply-role-badge ${rpl.role}`}>
                        {rpl.role === 'client' ? '광고주' : '대행사'}
                      </span>
                      <strong>{rpl.author}</strong>
                      <small>{rpl.createdAt}</small>
                    </div>
                    <p>{rpl.content}</p>
                  </li>
                ))}
              </ul>
            )}

            <form className="ml-reply-form" onSubmit={handleAddReply}>
              <div className="ml-reply-form-top">
                <div className="ml-segment" role="tablist" aria-label="답글 작성자 구분">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={replyRole === 'client'}
                    className={replyRole === 'client' ? 'active' : ''}
                    onClick={() => handleRoleSwitch('client')}
                  >
                    광고주 (매일유업·셀렉스)
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={replyRole === 'agency'}
                    className={replyRole === 'agency' ? 'active' : ''}
                    onClick={() => handleRoleSwitch('agency')}
                  >
                    대행사 (블루오렌지)
                  </button>
                </div>
                <input
                  type="text"
                  className="ml-reply-author-input"
                  value={replyAuthor}
                  onChange={e => setReplyAuthor(e.target.value)}
                  placeholder="작성자명"
                  aria-label="답글 작성자명"
                />
              </div>

              <div className="ml-reply-input-row">
                <textarea
                  rows={2}
                  value={replyText}
                  onChange={e => setReplyText(e.target.value)}
                  placeholder="보고 항목에 대한 확인 회신, 요청 사항 또는 피드백 답글을 입력하세요."
                />
                <button type="submit" className="ml-btn-primary" disabled={!replyText.trim()}>
                  답글 등록
                </button>
              </div>
            </form>
          </div>
        </section>
      )}

      {/* 데일리 리포트 등록 모달 (파일 업로드 + 규격화 표 행 입력) */}
      {writeOpen && (
        <div className="ml-modal-backdrop" onClick={() => setWriteOpen(false)}>
          <div
            className="ml-board-modal"
            role="dialog"
            aria-modal="true"
            aria-label="데일리 리포트 등록"
            onClick={e => e.stopPropagation()}
          >
            <header className="ml-side-drawer-head">
              <div>
                <span className="ml-ai-badge">NEW DAILY REPORT</span>
                <h3>데일리 운영 리포트 업로드</h3>
              </div>
              <button type="button" className="ml-btn-icon" onClick={() => setWriteOpen(false)} aria-label="닫기">
                ×
              </button>
            </header>

            <form className="ml-board-modal-body" onSubmit={handlePublishReport}>
              <div className="ml-form-grid-3">
                <label className="ml-field">
                  <span>보고일자</span>
                  <input
                    type="date"
                    value={draft.reportDate}
                    onChange={e => {
                      const nextDate = e.target.value;
                      setDraft(prev => ({
                        ...prev,
                        reportDate: nextDate,
                        title: `[${nextDate.replace(/-/g, '.')}] 매일유업 · 셀렉스 데일리 운영 리포트`,
                      }));
                    }}
                    required
                  />
                </label>
                <label className="ml-field">
                  <span>대상 범위</span>
                  <select
                    value={draft.businessScope}
                    onChange={e => setDraft(prev => ({ ...prev, businessScope: e.target.value }))}
                  >
                    <option value="전체 (매일유업 · 셀렉스)">전체 (매일유업 · 셀렉스)</option>
                    <option value="매일유업 사업부">매일유업 사업부</option>
                    <option value="셀렉스 사업부">셀렉스 사업부</option>
                  </select>
                </label>
                <label className="ml-field">
                  <span>작성자</span>
                  <input
                    type="text"
                    value={draft.author}
                    onChange={e => setDraft(prev => ({ ...prev, author: e.target.value }))}
                  />
                </label>
              </div>

              <label className="ml-field">
                <span>리포트 제목</span>
                <input
                  type="text"
                  value={draft.title}
                  onChange={e => setDraft(prev => ({ ...prev, title: e.target.value }))}
                  required
                />
              </label>

              <label className="ml-field">
                <span>운영자 일일 코멘트 (요약)</span>
                <textarea
                  rows={2}
                  value={draft.summary}
                  onChange={e => setDraft(prev => ({ ...prev, summary: e.target.value }))}
                  placeholder="전일 핵심 성과 요약과 광고주 확인이 필요한 사항을 간략히 적어주세요."
                />
              </label>

              <div className="ml-field">
                <span>리포트 파일 첨부 (엑셀 · PDF · PPTX 등)</span>
                <div className="ml-upload-dropbar">
                  <label className="ml-btn-ghost ml-upload-trigger">
                    <span className="material-symbols-outlined" aria-hidden="true">attach_file</span>
                    파일 선택
                    <input type="file" multiple hidden onChange={handleDraftFiles} />
                  </label>
                  <div className="ml-upload-file-list">
                    {draft.attachments.length === 0 ? (
                      <small>선택된 파일 없음</small>
                    ) : (
                      draft.attachments.map(att => (
                        <span key={att.id} className="ml-tag-pill">
                          {att.name} ({att.size})
                          <button type="button" onClick={() => removeDraftFile(att.id)} aria-label="파일 제거">×</button>
                        </span>
                      ))
                    )}
                  </div>
                </div>
              </div>

              <div className="ml-drawer-group">
                <div className="ml-drawer-group-head">
                  <h4>규격화 일일 보고 표 작성</h4>
                  <button type="button" className="ml-btn-ghost" onClick={addDraftRow}>
                    + 보고 항목 추가
                  </button>
                </div>

                <div className="ml-board-draft-rows">
                  {draft.rows.map((row, idx) => (
                    <div key={row.id} className="ml-board-draft-row">
                      <input
                        type="text"
                        placeholder="보고 항목"
                        value={row.category}
                        onChange={e => updateDraftRow(idx, 'category', e.target.value)}
                      />
                      <input
                        type="text"
                        placeholder="대상 브랜드·매체"
                        value={row.target}
                        onChange={e => updateDraftRow(idx, 'target', e.target.value)}
                      />
                      <input
                        type="text"
                        placeholder="해당 일자 발생 사항 및 조치 내용"
                        value={row.detail}
                        onChange={e => updateDraftRow(idx, 'detail', e.target.value)}
                      />
                      <select
                        value={row.status}
                        onChange={e => updateDraftRow(idx, 'status', e.target.value)}
                      >
                        {ROW_STATUS_OPTIONS.map(st => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="ml-btn-icon"
                        onClick={() => removeDraftRow(idx)}
                        aria-label="행 삭제"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="ml-drawer-footer">
                <div />
                <div className="ml-drawer-footer-right">
                  <button type="button" className="ml-btn-ghost" onClick={() => setWriteOpen(false)}>
                    취소
                  </button>
                  <button type="submit" className="ml-btn-primary">
                    리포트 업로드
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
