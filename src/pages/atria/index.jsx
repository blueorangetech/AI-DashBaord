import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AppLauncher } from '../../shared/layout';
import { LoginRequiredCard, AccessDeniedCard } from '../../shared/auth';
import { AtriaSidebar, NaverBudgetView } from './components';
import { TableauPrepView, TableauFlowSettingsView } from '../../features/tableau-prep';
import {
  BigQueryCollectionView,
  BigQueryCollectionSettingsView,
} from '../../features/bigquery-collection';
import UserManagement from '../../features/user-management';
import { useAuth } from '../../shared/auth/AuthContext';
import './styles.css';

function Atria() {
  const {
    isLoggedIn,
    hasPermission,
    userName,
    currentUserInfo,
    checkAuth,
    logout,
    openLoginModal,
  } = useAuth();

  const [searchParams, setSearchParams] = useSearchParams();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [apiStatus, setApiStatus] = useState('loading'); // 'connected', 'error', 'loading', 'mock'

  useEffect(() => {
    checkAuth('atria', true);
  }, [checkAuth]);

  const isAdmin = currentUserInfo?.role === 'master' || currentUserInfo?.role === 'admin';

  const enabledMenuIds = useMemo(
    () => [
      'budget-naver',
      'bq-collection',
      'tableau-prep',
      ...(isAdmin ? ['etc-account', 'etc-bq-tables', 'etc-tableau-flows'] : []),
    ],
    [isAdmin]
  );

  const requestedView = searchParams.get('view');
  const activeMenu = enabledMenuIds.includes(requestedView) ? requestedView : 'budget-naver';

  const handleMenuChange = useCallback(
    (menuId) => {
      const next = new URLSearchParams(searchParams);
      next.set('view', menuId);
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  const menuStructure = useMemo(
    () => [
      {
        id: 'budget',
        label: '예산 및 운영 관리',
        icon: 'payments',
        subItems: [
          { id: 'budget-naver', label: '네이버 검색광고', icon: 'campaign' },
          { id: 'bq-collection', label: '데이터 수집 현황', icon: 'database' },
          { id: 'tableau-prep', label: 'Tableau Prep', icon: 'account_tree' },
        ],
      },
      ...(isAdmin
        ? [
            {
              id: 'etc',
              label: '설정 및 관리',
              icon: 'settings',
              subItems: [
                { id: 'etc-account', label: '계정 관리', icon: 'manage_accounts' },
                { id: 'etc-bq-tables', label: 'BigQuery 테이블 설정', icon: 'table_chart' },
                { id: 'etc-tableau-flows', label: 'Tableau Prep 설정', icon: 'tune' },
              ],
            },
          ]
        : []),
    ],
    [isAdmin]
  );

  const activeBreadcrumb = useMemo(() => {
    for (const sec of menuStructure) {
      const matched = (sec.subItems || []).find((item) => item.id === activeMenu);
      if (matched) {
        return { sectionLabel: sec.label, itemLabel: matched.label };
      }
    }
    return { sectionLabel: '예산 및 운영 관리', itemLabel: '네이버 검색광고' };
  }, [menuStructure, activeMenu]);

  const renderApiStatusBadge = () => {
    switch (apiStatus) {
      case 'connected':
        return (
          <span className="api-status-badge connected" title="API 실시간 정상 연동 중">
            <span className="status-dot" />
            <span className="badge-text">API 실시간 연동</span>
          </span>
        );
      case 'error':
        return (
          <span className="api-status-badge error" title="API 통신 오류">
            <span className="status-dot" />
            <span className="badge-text">API 연동 오류</span>
          </span>
        );
      case 'loading':
        return (
          <span className="api-status-badge loading" title="연결 상태 확인 중">
            <span className="status-dot" />
            <span className="badge-text">연결 확인 중...</span>
          </span>
        );
      default:
        return (
          <span className="api-status-badge mock" title="연동 설정 필요 또는 Mock 모드">
            <span className="status-dot" />
            <span className="badge-text">설정 대기</span>
          </span>
        );
    }
  };

  const showSidebar = isLoggedIn && hasPermission;

  return (
    <div
      className={`atria-app${sidebarCollapsed ? ' atria-collapsed' : ''}${
        showSidebar ? ' has-sidebar' : ''
      }`}
    >
      {showSidebar && (
        <AtriaSidebar
          activeMenu={activeMenu}
          onMenuChange={handleMenuChange}
          menuStructure={menuStructure}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        />
      )}

      <div className="atria-main">
        <header className="atria-topbar">
          <div className="atria-topbar-left">
            {showSidebar ? (
              <div className="atria-breadcrumb">
                <span>{activeBreadcrumb.sectionLabel}</span>
                <span className="atria-breadcrumb-sep">/</span>
                <strong>{activeBreadcrumb.itemLabel}</strong>
              </div>
            ) : (
              <div className="atria-breadcrumb">
                <strong>Atria</strong>
                <span className="atria-breadcrumb-sep">·</span>
                <span>LG생활건강</span>
              </div>
            )}
          </div>

          <div className="atria-topbar-right">
            {showSidebar && renderApiStatusBadge()}
            {isLoggedIn ? (
              <div className="atria-topbar-user">
                <span className="atria-topbar-username">{userName}</span>
                {currentUserInfo?.role && (
                  <span className="atria-topbar-role">{currentUserInfo.role}</span>
                )}
                <button
                  type="button"
                  className="atria-topbar-auth-btn"
                  onClick={logout}
                >
                  로그아웃
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="atria-topbar-auth-btn primary"
                onClick={openLoginModal}
              >
                로그인
              </button>
            )}
            <AppLauncher />
          </div>
        </header>

        {!isLoggedIn ? (
          <LoginRequiredCard onLoginClick={openLoginModal} />
        ) : !hasPermission ? (
          <AccessDeniedCard />
        ) : (
          <main className="atria-viewport">
            {activeMenu === 'budget-naver' && (
              <NaverBudgetView
                customer="atria"
                onApiStatusChange={setApiStatus}
              />
            )}

            {activeMenu === 'bq-collection' && (
              <BigQueryCollectionView
                customer="atria"
                onApiStatusChange={setApiStatus}
                canManage={isAdmin}
                onOpenSettings={() => handleMenuChange('etc-bq-tables')}
              />
            )}

            {activeMenu === 'tableau-prep' && (
              <TableauPrepView
                customer="atria"
                onApiStatusChange={setApiStatus}
                canManage={isAdmin}
                onOpenFlowSettings={() => handleMenuChange('etc-tableau-flows')}
              />
            )}

            {activeMenu === 'etc-bq-tables' && (
              isLoggedIn && isAdmin ? (
                <BigQueryCollectionSettingsView
                  customer="atria"
                  onNavigateToOverview={() => handleMenuChange('bq-collection')}
                />
              ) : (
                <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0', color: '#64748b' }}>
                  <h3>접근 권한이 없습니다. 관리자 계정으로 로그인하세요.</h3>
                </div>
              )
            )}

            {activeMenu === 'etc-tableau-flows' && (
              isLoggedIn && isAdmin ? (
                <TableauFlowSettingsView
                  customer="atria"
                  onNavigateToPrep={() => handleMenuChange('tableau-prep')}
                />
              ) : (
                <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0', color: '#64748b' }}>
                  <h3>접근 권한이 없습니다. 관리자 계정으로 로그인하세요.</h3>
                </div>
              )
            )}

            {activeMenu === 'etc-account' && (
              isLoggedIn && isAdmin ? (
                <div style={{ padding: '24px 0', background: '#ffffff', borderRadius: '16px', border: '1px solid #edf2f7' }}>
                  <UserManagement customerUrl="atria" currentUserInfo={currentUserInfo} />
                </div>
              ) : (
                <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0', color: '#64748b' }}>
                  <h3>접근 권한이 없습니다. 관리자 계정으로 로그인하세요.</h3>
                </div>
              )
            )}
          </main>
        )}
      </div>
    </div>
  );
}

export default Atria;
