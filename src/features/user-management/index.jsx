import { useCallback, useEffect, useMemo, useState } from 'react';
import Cookies from 'js-cookie';
import './styles.css';

const ITEMS_PER_PAGE = 7;

const getCurrentUserIdFromToken = () => {
  const token = Cookies.get('Authorization');
  if (!token) return null;
  try {
    const base64Url = token.split('.')[1];
    if (!base64Url) return null;
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      window
        .atob(base64)
        .split('')
        .map((c) => `%${(`00${c.charCodeAt(0).toString(16)}`).slice(-2)}`)
        .join('')
    );
    const parsed = JSON.parse(jsonPayload);
    return parsed.user_id || parsed.userId || null;
  } catch {
    return null;
  }
};

function PaginationBar({ page, totalPages, onPageChange }) {
  if (totalPages <= 1) return null;
  return (
    <div className="um-pagination">
      <button
        type="button"
        className="um-page-btn"
        onClick={() => onPageChange(Math.max(1, page - 1))}
        disabled={page === 1}
        aria-label="이전 페이지"
      >
        <span className="material-symbols-outlined">chevron_left</span>
      </button>
      <span className="um-page-text">
        {page} / {totalPages}
      </span>
      <button
        type="button"
        className="um-page-btn"
        onClick={() => onPageChange(Math.min(totalPages, page + 1))}
        disabled={page === totalPages}
        aria-label="다음 페이지"
      >
        <span className="material-symbols-outlined">chevron_right</span>
      </button>
    </div>
  );
}

const UserManagement = ({ customerUrl, currentUserInfo, siteId = 'analytics' }) => {
  const [allUsers, setAllUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });
  const [authSearch, setAuthSearch] = useState('');
  const [unauthSearch, setUnauthSearch] = useState('');
  const [authPage, setAuthPage] = useState(1);
  const [unauthPage, setUnauthPage] = useState(1);
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmText: '확인',
    danger: false,
    onConfirm: null,
  });

  const currentUserId = useMemo(() => getCurrentUserIdFromToken(), []);
  const isMaster = currentUserInfo?.role === 'master';
  const isAdmin = currentUserInfo?.role === 'admin';

  const showToast = useCallback((message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => {
      setToast({ show: false, message: '', type: 'success' });
    }, 3000);
  }, []);

  const fetchUsers = useCallback(async () => {
    const token = Cookies.get('Authorization');
    if (!token) return;

    setIsLoading(true);
    const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

    try {
      const response = await fetch(
        `${API_BASE_URL}/auth/${customerUrl}/manage/users?site_id=${siteId}`,
        {
          method: 'GET',
          headers: { Authorization: token },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setAllUsers(data.users || []);
      } else {
        showToast('사용자 목록을 불러오지 못했습니다.', 'error');
      }
    } catch {
      showToast('사용자 목록 조회 중 오류가 발생했습니다.', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [customerUrl, siteId, showToast]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const closeConfirm = () => {
    setConfirmModal((prev) => ({ ...prev, isOpen: false, onConfirm: null }));
  };

  const executeManageUser = async (targetId, role, targetIsMaster) => {
    const token = Cookies.get('Authorization');
    if (!token) return;

    const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';
    try {
      const response = await fetch(
        `${API_BASE_URL}/auth/${customerUrl}/manage/${targetId}?site_id=${siteId}`,
        {
          method: 'PATCH',
          headers: {
            Authorization: token,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            role,
            is_master: targetIsMaster,
          }),
        }
      );

      if (response.ok) {
        showToast('권한이 성공적으로 변경되었습니다.', 'success');
        fetchUsers();
      } else {
        const errorData = await response.json().catch(() => ({}));
        showToast(errorData.detail || '권한 변경 중 오류가 발생했습니다.', 'error');
      }
    } catch {
      showToast('권한 변경 요청 중 오류가 발생했습니다.', 'error');
    }
  };

  const executeDeleteUser = async (targetId) => {
    const token = Cookies.get('Authorization');
    if (!token) return;

    const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';
    try {
      const response = await fetch(
        `${API_BASE_URL}/auth/${customerUrl}/manage/${targetId}?site_id=${siteId}`,
        {
          method: 'DELETE',
          headers: { Authorization: token },
        }
      );

      if (response.ok) {
        showToast('사용자 계정이 영구 삭제되었습니다.', 'success');
        fetchUsers();
      } else {
        const errorData = await response.json().catch(() => ({}));
        showToast(errorData.detail || '사용자 삭제 중 오류가 발생했습니다.', 'error');
      }
    } catch {
      showToast('사용자 삭제 중 오류가 발생했습니다.', 'error');
    }
  };

  const handleRoleChange = (user, nextRole) => {
    if (!nextRole) return;

    const isRevoke = nextRole === 'none';
    const targetIsMaster = nextRole === 'master';
    const rolePayload = targetIsMaster ? '' : nextRole;
    const roleLabel = isRevoke
      ? '권한 제거'
      : targetIsMaster
        ? 'Master'
        : nextRole === 'admin'
          ? 'Admin'
          : 'Viewer';

    setConfirmModal({
      isOpen: true,
      title: isRevoke ? '접근 권한 제거' : '권한 변경 확인',
      message: isRevoke
        ? `'${user.name || user.user_id}'(${user.user_id}) 사용자의 대시보드 접근 권한을 제거하시겠습니까?`
        : `'${user.name || user.user_id}'(${user.user_id}) 사용자에게 '${roleLabel}' 권한을 부여하시겠습니까?`,
      confirmText: isRevoke ? '권한 제거' : '권한 변경',
      danger: isRevoke,
      onConfirm: () => executeManageUser(user.user_id, rolePayload, targetIsMaster),
    });
  };

  const handleDeleteUser = (user) => {
    setConfirmModal({
      isOpen: true,
      title: '계정 영구 삭제',
      message: `정말로 '${user.name || user.user_id}'(${user.user_id}) 계정을 영구 삭제하시겠습니까?\n삭제된 계정은 복구할 수 없습니다.`,
      confirmText: '영구 삭제',
      danger: true,
      onConfirm: () => executeDeleteUser(user.user_id),
    });
  };

  const getCurrentRoleValue = (user) => {
    if (user.is_master) return 'master';
    const role = user.access_list?.[siteId]?.[customerUrl];
    if (role === 'admin') return 'admin';
    if (role === 'viewer') return 'viewer';
    return '';
  };

  const authorizedUsers = useMemo(
    () => allUsers.filter((u) => u.is_master || Boolean(u.access_list?.[siteId]?.[customerUrl])),
    [allUsers, siteId, customerUrl]
  );

  const unauthorizedUsers = useMemo(
    () => allUsers.filter((u) => !u.is_master && !u.access_list?.[siteId]?.[customerUrl]),
    [allUsers, siteId, customerUrl]
  );

  const filteredAuthUsers = useMemo(() => {
    const q = authSearch.trim().toLowerCase();
    if (!q) return authorizedUsers;
    return authorizedUsers.filter(
      (u) =>
        (u.name || '').toLowerCase().includes(q) ||
        (u.user_id || '').toLowerCase().includes(q)
    );
  }, [authorizedUsers, authSearch]);

  const filteredUnauthUsers = useMemo(() => {
    const q = unauthSearch.trim().toLowerCase();
    if (!q) return unauthorizedUsers;
    return unauthorizedUsers.filter(
      (u) =>
        (u.name || '').toLowerCase().includes(q) ||
        (u.user_id || '').toLowerCase().includes(q)
    );
  }, [unauthorizedUsers, unauthSearch]);

  const totalAuthPages = Math.max(1, Math.ceil(filteredAuthUsers.length / ITEMS_PER_PAGE));
  const safeAuthPage = Math.min(authPage, totalAuthPages);
  const paginatedAuthUsers = filteredAuthUsers.slice(
    (safeAuthPage - 1) * ITEMS_PER_PAGE,
    safeAuthPage * ITEMS_PER_PAGE
  );

  const totalUnauthPages = Math.max(1, Math.ceil(filteredUnauthUsers.length / ITEMS_PER_PAGE));
  const safeUnauthPage = Math.min(unauthPage, totalUnauthPages);
  const paginatedUnauthUsers = filteredUnauthUsers.slice(
    (safeUnauthPage - 1) * ITEMS_PER_PAGE,
    safeUnauthPage * ITEMS_PER_PAGE
  );

  const authRatio =
    allUsers.length > 0 ? ((authorizedUsers.length / allUsers.length) * 100).toFixed(1) : '0.0';

  return (
    <div className="um-root">
      {/* 토스트 알림 */}
      {toast.show && (
        <div className={`um-toast ${toast.type}`} role="status">
          <span className="material-symbols-outlined">
            {toast.type === 'error' ? 'error' : 'check_circle'}
          </span>
          <span>{toast.message}</span>
        </div>
      )}

      {/* 확인 모달 */}
      {confirmModal.isOpen && (
        <div className="um-modal-overlay" onClick={closeConfirm}>
          <div className="um-modal-box" onClick={(e) => e.stopPropagation()}>
            <h3>{confirmModal.title}</h3>
            <p>{confirmModal.message}</p>
            <div className="um-modal-actions">
              <button type="button" className="um-btn-ghost" onClick={closeConfirm}>
                취소
              </button>
              <button
                type="button"
                className={confirmModal.danger ? 'um-btn-danger' : 'um-btn-primary'}
                onClick={() => {
                  if (confirmModal.onConfirm) confirmModal.onConfirm();
                  closeConfirm();
                }}
              >
                {confirmModal.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="um-page-header">
        <div>
          <h1>사용자 관리</h1>
          <p>대시보드에 접근할 수 있는 사용자 계정과 권한을 부여·해제합니다.</p>
        </div>
        <button
          type="button"
          className="um-btn-ghost"
          onClick={fetchUsers}
          disabled={isLoading}
        >
          <span className={`material-symbols-outlined ${isLoading ? 'um-spin' : ''}`}>
            {isLoading ? 'progress_activity' : 'refresh'}
          </span>
          목록 새로고침
        </button>
      </div>

      {/* 요약 KPI 카드 */}
      <div className="um-kpi-grid">
        <div className="um-kpi-card">
          <div className="um-kpi-head">
            <span>전체 등록 사용자</span>
            <span className="material-symbols-outlined">group</span>
          </div>
          <div className="um-kpi-value">{allUsers.length}명</div>
          <div className="um-kpi-compare">
            <span className="um-kpi-prev">시스템 가입 계정 기준</span>
            <span className="um-delta neutral">전체</span>
          </div>
        </div>

        <div className="um-kpi-card um-kpi-highlight">
          <div className="um-kpi-head">
            <span>접근 권한 보유</span>
            <span className="material-symbols-outlined">verified_user</span>
          </div>
          <div className="um-kpi-value um-accent-text">{authorizedUsers.length}명</div>
          <div className="um-kpi-compare">
            <span className="um-kpi-prev">대시보드 접근 가능</span>
            <span className="um-delta positive">{authRatio}%</span>
          </div>
        </div>

        <div className="um-kpi-card">
          <div className="um-kpi-head">
            <span>권한 미부여</span>
            <span className="material-symbols-outlined">person_off</span>
          </div>
          <div className="um-kpi-value">{unauthorizedUsers.length}명</div>
          <div className="um-kpi-compare">
            <span className="um-kpi-prev">접근 제한 상태</span>
            <span className="um-delta neutral">대기</span>
          </div>
        </div>
      </div>

      {/* 좌/우 2단 패널 */}
      <div className="um-grid">
        {/* 권한 보유 사용자 */}
        <section className="um-panel" aria-label="접근 권한 보유 사용자">
          <div className="um-panel-head">
            <div>
              <div className="um-panel-title">
                <h2>접근 권한 보유 사용자</h2>
                <span className="um-count-chip active">{filteredAuthUsers.length}명</span>
              </div>
              <p>Viewer·Admin·Master 권한이 부여되어 대시보드에 접근할 수 있습니다.</p>
            </div>
          </div>

          <div className="um-search-bar">
            <div className="um-search-box">
              <span className="material-symbols-outlined">search</span>
              <input
                type="text"
                value={authSearch}
                onChange={(e) => {
                  setAuthSearch(e.target.value);
                  setAuthPage(1);
                }}
                placeholder="이름 또는 아이디 검색..."
              />
              {authSearch && (
                <button
                  type="button"
                  className="um-search-clear"
                  onClick={() => {
                    setAuthSearch('');
                    setAuthPage(1);
                  }}
                  aria-label="검색어 지우기"
                >
                  <span className="material-symbols-outlined">close</span>
                </button>
              )}
            </div>
          </div>

          <div className="um-list">
            {isLoading ? (
              <div className="um-empty">
                <span className="material-symbols-outlined um-spin">progress_activity</span>
                <span>사용자 목록을 불러오는 중입니다...</span>
              </div>
            ) : paginatedAuthUsers.length === 0 ? (
              <div className="um-empty">
                <span className="material-symbols-outlined">person_search</span>
                <span>권한이 있는 사용자가 없습니다.</span>
              </div>
            ) : (
              paginatedAuthUsers.map((user) => {
                const roleVal = getCurrentRoleValue(user);
                const canRevoke = isMaster || (isAdmin && roleVal === 'viewer');

                return (
                  <div key={user.user_id} className="um-row">
                    <div className="um-user">
                      <div className="um-user-info">
                        <strong>
                          {user.name || user.user_id}
                          {user.user_id === currentUserId && (
                            <span className="um-me-tag">나</span>
                          )}
                        </strong>
                        <span>{user.user_id}</span>
                      </div>
                    </div>

                    <div className="um-controls">
                      {user.is_master ? (
                        <span className="um-master-badge">MASTER</span>
                      ) : (
                        <select
                          className="um-select"
                          value={roleVal}
                          onChange={(e) => handleRoleChange(user, e.target.value)}
                          aria-label={`${user.name || user.user_id} 권한 선택`}
                        >
                          <option value="viewer" disabled={!isMaster && !isAdmin && roleVal !== 'viewer'}>
                            Viewer
                          </option>
                          <option value="admin" disabled={!isMaster && roleVal !== 'admin'}>
                            Admin
                          </option>
                          {isMaster && <option value="master">Master로 승격</option>}
                          {canRevoke && <option value="none">권한 제거</option>}
                        </select>
                      )}

                      {isMaster && user.user_id !== currentUserId && (
                        <button
                          type="button"
                          className="um-delete-btn"
                          onClick={() => handleDeleteUser(user)}
                          title="계정 영구 삭제"
                          aria-label={`${user.name || user.user_id} 계정 영구 삭제`}
                        >
                          <span className="material-symbols-outlined">delete_outline</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="um-panel-foot">
            <span>총 {filteredAuthUsers.length}명</span>
            <PaginationBar
              page={safeAuthPage}
              totalPages={totalAuthPages}
              onPageChange={setAuthPage}
            />
          </div>
        </section>

        {/* 권한 미부여 사용자 */}
        <section className="um-panel" aria-label="권한 미부여 사용자">
          <div className="um-panel-head">
            <div>
              <div className="um-panel-title">
                <h2>권한 미부여 사용자</h2>
                <span className="um-count-chip">{filteredUnauthUsers.length}명</span>
              </div>
              <p>역할을 선택하면 대시보드 접근 권한이 즉시 부여됩니다.</p>
            </div>
          </div>

          <div className="um-search-bar">
            <div className="um-search-box">
              <span className="material-symbols-outlined">search</span>
              <input
                type="text"
                value={unauthSearch}
                onChange={(e) => {
                  setUnauthSearch(e.target.value);
                  setUnauthPage(1);
                }}
                placeholder="이름 또는 아이디 검색..."
              />
              {unauthSearch && (
                <button
                  type="button"
                  className="um-search-clear"
                  onClick={() => {
                    setUnauthSearch('');
                    setUnauthPage(1);
                  }}
                  aria-label="검색어 지우기"
                >
                  <span className="material-symbols-outlined">close</span>
                </button>
              )}
            </div>
          </div>

          <div className="um-list">
            {isLoading ? (
              <div className="um-empty">
                <span className="material-symbols-outlined um-spin">progress_activity</span>
                <span>사용자 목록을 불러오는 중입니다...</span>
              </div>
            ) : paginatedUnauthUsers.length === 0 ? (
              <div className="um-empty">
                <span className="material-symbols-outlined">check_circle_outline</span>
                <span>권한 미부여 사용자가 없습니다.</span>
              </div>
            ) : (
              paginatedUnauthUsers.map((user) => (
                <div key={user.user_id} className="um-row">
                  <div className="um-user">
                    <div className="um-user-info">
                      <strong>{user.name || user.user_id}</strong>
                      <span>{user.user_id}</span>
                    </div>
                  </div>

                  <div className="um-controls">
                    <select
                      className="um-select grant"
                      value=""
                      onChange={(e) => handleRoleChange(user, e.target.value)}
                      aria-label={`${user.name || user.user_id} 권한 부여`}
                    >
                      <option value="" disabled>
                        + 권한 부여
                      </option>
                      <option value="viewer">Viewer</option>
                      {isMaster && <option value="admin">Admin</option>}
                      {isMaster && <option value="master">Master로 승격</option>}
                    </select>

                    {isMaster && user.user_id !== currentUserId && (
                      <button
                        type="button"
                        className="um-delete-btn"
                        onClick={() => handleDeleteUser(user)}
                        title="계정 영구 삭제"
                        aria-label={`${user.name || user.user_id} 계정 영구 삭제`}
                      >
                        <span className="material-symbols-outlined">delete_outline</span>
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="um-panel-foot">
            <span>총 {filteredUnauthUsers.length}명</span>
            <PaginationBar
              page={safeUnauthPage}
              totalPages={totalUnauthPages}
              onPageChange={setUnauthPage}
            />
          </div>
        </section>
      </div>
    </div>
  );
};

export default UserManagement;
