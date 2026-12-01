import { useState } from 'react';

const BASE_MENU_SECTIONS = [
  {
    id: 'data',
    title: '데이터 리포트',
    icon: 'database',
    upcoming: false,
    groups: [
      {
        id: 'conversion_manage',
        title: '전환 데이터 관리',
        items: [
          {
            id: 'conversion_raw',
            label: '전환 데이터 조회',
            icon: 'table_chart',
            upcoming: false,
          },
        ],
      },
    ],
  },
  {
    id: 'analytics',
    title: '성과 분석',
    icon: 'monitoring',
    upcoming: true,
    groups: [
      {
        id: 'performance',
        title: null,
        items: [
          { id: 'overview', label: '통합 성과 요약', icon: 'dashboard', upcoming: true },
          { id: 'product', label: '상품별 전환 분석', icon: 'inventory_2', upcoming: true },
          { id: 'media', label: '매체·캠페인 분석', icon: 'campaign', upcoming: true },
        ],
      },
    ],
  },
];

const SETTINGS_SECTION = {
  id: 'settings',
  title: '설정',
  icon: 'settings',
  upcoming: false,
  groups: [
    {
      id: 'account',
      title: null,
      items: [
        {
          id: 'user_management',
          label: '사용자 관리',
          icon: 'manage_accounts',
          upcoming: false,
        },
      ],
    },
  ],
};

export default function Sidebar({
  activeMenu,
  onSelectMenu,
  collapsed,
  onToggleCollapse,
  canManageUsers = false,
}) {
  const [openSections, setOpenSections] = useState({
    data: true,
    analytics: true,
    settings: true,
  });
  const [openGroups, setOpenGroups] = useState({ conversion_manage: true });

  const sections = canManageUsers
    ? [...BASE_MENU_SECTIONS, SETTINGS_SECTION]
    : BASE_MENU_SECTIONS;

  const toggleSection = (id) => {
    setOpenSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleGroup = (id) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <aside className={`hk-sidebar ${collapsed ? 'collapsed' : ''}`} aria-label="흥국화재 대시보드 메뉴">
      <button
        type="button"
        className="hk-logo"
        onClick={() => onSelectMenu('conversion_raw')}
        title="흥국화재 마케팅 데이터 대시보드"
      >
        <span className="hk-logo-mark" aria-hidden="true">
          <img src="/brands/heungkuk/symbol.svg" alt="" className="hk-logo-ci" />
        </span>
        <div className="hk-logo-text">
          <strong>흥국화재</strong>
          <small>마케팅 데이터 대시보드</small>
        </div>
      </button>

      <nav className="hk-nav-tree" aria-label="주 메뉴">
        {sections.map((section) => {
          const isSectionOpen = !!openSections[section.id];
          return (
            <div
              key={section.id}
              className={`hk-section ${isSectionOpen ? 'open' : ''} ${section.upcoming ? 'upcoming' : ''}`}
            >
              <button
                type="button"
                className="hk-section-head"
                aria-expanded={isSectionOpen}
                onClick={() => toggleSection(section.id)}
                title={section.title}
              >
                <span className="hk-section-title">
                  <span className="material-symbols-outlined hk-sec-icon">{section.icon}</span>
                  <span className="hk-nav-label">{section.title}</span>
                </span>
                <span className="material-symbols-outlined hk-sec-arrow">expand_more</span>
              </button>

              {(isSectionOpen || collapsed) && (
                <div className="hk-section-body">
                  {section.groups.map((group) => {
                    const isGroupOpen = group.title ? !!openGroups[group.id] : true;
                    return (
                      <div
                        key={group.id}
                        className={`hk-nav-group ${isGroupOpen ? 'open' : ''} ${group.title ? '' : 'flat'}`}
                      >
                        {group.title && (
                          <button
                            type="button"
                            className="hk-group-head"
                            aria-expanded={isGroupOpen}
                            onClick={() => toggleGroup(group.id)}
                          >
                            <span>{group.title}</span>
                            <span className="material-symbols-outlined hk-grp-arrow">expand_more</span>
                          </button>
                        )}

                        {(isGroupOpen || collapsed) && (
                          <div className="hk-group-items">
                            {group.items.map((item) => {
                              const isActive = activeMenu === item.id;
                              return (
                                <button
                                  key={item.id}
                                  type="button"
                                  className={`hk-nav-item ${group.title ? 'sub' : ''} ${isActive ? 'active' : ''} ${item.upcoming ? 'upcoming' : ''}`}
                                  onClick={() => {
                                    if (!item.upcoming) onSelectMenu(item.id);
                                  }}
                                  disabled={item.upcoming}
                                  title={item.label}
                                >
                                  <span className="material-symbols-outlined hk-item-icon">{item.icon}</span>
                                  <span className="hk-nav-label">{item.label}</span>
                                  {item.upcoming && <span className="hk-upcoming-chip">예정</span>}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      <div className="hk-side-foot">
        <button
          type="button"
          className="hk-collapse-btn"
          onClick={onToggleCollapse}
          title={collapsed ? '사이드바 펼치기' : '사이드바 접기'}
          aria-label={collapsed ? '사이드바 펼치기' : '사이드바 접기'}
        >
          <span className="material-symbols-outlined" aria-hidden="true">
            {collapsed ? 'left_panel_open' : 'left_panel_close'}
          </span>
          <span className="hk-nav-label">메뉴 접기</span>
        </button>
      </div>
    </aside>
  );
}
