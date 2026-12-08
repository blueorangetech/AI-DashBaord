import React, { useState } from 'react';
import './AtriaSidebar.css';

export function AtriaSidebar({
  activeMenu,
  onMenuChange,
  menuStructure = [],
  collapsed = false,
  onToggleCollapse,
}) {
  const [openSections, setOpenSections] = useState(() => {
    const initial = {};
    menuStructure.forEach((sec) => {
      initial[sec.id] = true;
    });
    return initial;
  });

  const toggleSection = (sectionId) => {
    if (collapsed) {
      onToggleCollapse?.();
      setOpenSections((prev) => ({ ...prev, [sectionId]: true }));
      return;
    }
    setOpenSections((prev) => ({ ...prev, [sectionId]: !prev[sectionId] }));
  };

  return (
    <aside
      className={`atria-sidebar${collapsed ? ' is-collapsed' : ''}`}
      aria-label="Atria 대시보드 메뉴"
    >
      <button
        type="button"
        className="atria-side-logo"
        onClick={() => onMenuChange('budget-naver')}
        title="Atria · LG생활건강"
      >
        <span className="atria-side-logo-mark" aria-hidden="true">
          A
        </span>
        <div className="atria-side-logo-text">
          <strong>Atria</strong>
          <small>LG생활건강</small>
        </div>
      </button>

      <nav className="atria-side-nav" aria-label="주 메뉴">
        {menuStructure.map((section) => {
          const isOpen = openSections[section.id] !== false;
          return (
            <div
              key={section.id}
              className={`atria-side-section${isOpen ? ' open' : ''}`}
            >
              <button
                type="button"
                className="atria-side-section-head"
                onClick={() => toggleSection(section.id)}
                aria-expanded={isOpen}
                title={section.label}
              >
                <span className="atria-side-section-title">
                  <span
                    className="material-symbols-outlined atria-side-sec-icon"
                    aria-hidden="true"
                  >
                    {section.icon}
                  </span>
                  <span className="atria-side-label">{section.label}</span>
                </span>
                <span
                  className="material-symbols-outlined atria-side-arrow"
                  aria-hidden="true"
                >
                  expand_more
                </span>
              </button>

              {isOpen && (
                <div className="atria-side-items">
                  {(section.subItems || []).map((item) => {
                    const isActive = activeMenu === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={`atria-side-item sub${isActive ? ' active' : ''}`}
                        aria-current={isActive ? 'page' : undefined}
                        title={item.label}
                        onClick={() => onMenuChange(item.id)}
                      >
                        <span
                          className="material-symbols-outlined atria-side-item-icon"
                          aria-hidden="true"
                        >
                          {item.icon || 'radio_button_unchecked'}
                        </span>
                        <span className="atria-side-label">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      <div className="atria-side-foot">
        <button
          type="button"
          className="atria-side-collapse-btn"
          onClick={onToggleCollapse}
          title={collapsed ? '사이드바 펼치기' : '사이드바 접기'}
        >
          <span className="material-symbols-outlined" aria-hidden="true">
            {collapsed ? 'right_panel_close' : 'left_panel_close'}
          </span>
          <span className="atria-side-label">메뉴 접기</span>
        </button>
      </div>
    </aside>
  );
}
