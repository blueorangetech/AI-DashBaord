import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import CreativeStudioView from '../../features/creative-studio';
import ImageLibrary from '../../features/image-library';
import {
  MENU_TREE,
  FLAT_MENU_ITEMS,
  PERIOD_PRESETS,
  COMPARE_PRESETS,
} from './data/constants';
import { INITIAL_CHAT_HISTORY } from './data/chatData';
import {
  filterAdRecords,
  aggregateRecords,
  buildFilterSummaryText,
} from './utils/aggregation';
import { getCompareDateRange } from './utils/format';
import GlobalFilterBar from './components/GlobalFilterBar';
import AiChatDrawer from './components/AiChatDrawer';
import PerformanceMonitorView from './views/PerformanceMonitorView';
import PeriodCompareView from './views/PeriodCompareView';
import MediaMonitorView from './views/MediaMonitorView';
import ProductMonitorView from './views/ProductMonitorView';
import CreativeAdView from './views/CreativeAdView';
import CreativeAbTestView from './views/CreativeAbTestView';
import AiDataChatView from './views/AiDataChatView';
import CompetitorMonitorView from './views/CompetitorMonitorView';
import './styles.css';

const DEFAULT_FILTERS = {
  periodPreset: 'mtd',
  customStart: '2026-11-01',
  customEnd: '2026-11-30',
  comparePreset: 'yoy',
  customCompareStart: '2025-11-01',
  customCompareEnd: '2025-11-30',
  business: [],
  channel: [],
  productGroup: [],
  productLine: [],
  media: [],
  campaign: [],
};

export default function CarrotDashboard() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeView = FLAT_MENU_ITEMS.some(m => m.id === searchParams.get('view'))
    ? searchParams.get('view')
    : 'perf-monitor';

  const [isCollapsed, setIsCollapsed] = useState(false);
  const [openSections, setOpenSections] = useState({
    report: true,
    monitoring: true,
    playground: true,
  });
  const [openGroups, setOpenGroups] = useState({
    'perf-group': true,
    'creative-group': true,
  });

  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [notice, setNotice] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerPrompt, setDrawerPrompt] = useState('');
  const [conversations, setConversations] = useState(INITIAL_CHAT_HISTORY);
  const [abTargetCreativeId, setAbTargetCreativeId] = useState(null);
  const [studioMounted, setStudioMounted] = useState(activeView === 'pg-creative-studio');

  useEffect(() => {
    if (activeView === 'pg-creative-studio') {
      setStudioMounted(true);
    }
  }, [activeView]);

  useEffect(() => {
    document.body.classList.add('cr-theme-active');
    return () => {
      document.body.classList.remove('cr-theme-active');
    };
  }, []);

  const activeMenuItem = useMemo(
    () => FLAT_MENU_ITEMS.find(m => m.id === activeView) || FLAT_MENU_ITEMS[0],
    [activeView]
  );

  const selectMenu = id => {
    const next = new URLSearchParams(searchParams);
    next.set('view', id);
    setSearchParams(next);
  };

  const toggleSection = id => setOpenSections(prev => ({ ...prev, [id]: !prev[id] }));
  const toggleGroup = id => setOpenGroups(prev => ({ ...prev, [id]: !prev[id] }));

  const periodPresetObj = PERIOD_PRESETS.find(p => p.id === filters.periodPreset) || PERIOD_PRESETS[0];
  const comparePresetObj = COMPARE_PRESETS.find(c => c.id === filters.comparePreset) || COMPARE_PRESETS[0];
  const hasCompare = filters.comparePreset !== 'none';

  const periodStart = filters.periodPreset === 'custom' ? filters.customStart : periodPresetObj.start;
  const periodEnd = filters.periodPreset === 'custom' ? filters.customEnd : periodPresetObj.end;
  const periodLabel = `${periodStart} ~ ${periodEnd}`;

  const compareRange = getCompareDateRange(periodStart, periodEnd, filters.comparePreset, {
    start: filters.customCompareStart,
    end: filters.customCompareEnd,
  });
  const compareLabel = compareRange.label;
  const compareShort = comparePresetObj.short;

  const filteredRows = useMemo(() => filterAdRecords(filters), [filters]);
  const total = useMemo(() => aggregateRecords(filteredRows, hasCompare), [filteredRows, hasCompare]);
  const filterSummary = useMemo(() => buildFilterSummaryText(filters), [filters]);

  const showNotice = msg => {
    setNotice(msg);
    window.clearTimeout(window.__carrotNoticeTimer);
    window.__carrotNoticeTimer = window.setTimeout(() => setNotice(''), 3500);
  };

  const handleAskAi = prompt => {
    setDrawerPrompt(prompt);
    setDrawerOpen(true);
  };

  const handleSaveFromDrawer = conv => {
    setConversations(prev => [
      { id: `drawer-${Date.now()}`, date: '방금 전', ...conv },
      ...prev,
    ]);
  };

  const handleAddConversation = conv => {
    setConversations(prev => [conv, ...prev]);
  };

  const handleAppendMessage = (convId, newMsgs) => {
    setConversations(prev =>
      prev.map(c => (c.id === convId ? { ...c, date: '방금 전', messages: [...c.messages, ...newMsgs] } : c))
    );
  };

  const handleSendCreativeToAb = creativeId => {
    setAbTargetCreativeId(creativeId);
    selectMenu('ad-ab-test');
    showNotice('선택한 소재를 A/B 테스트 비교(Creative A)에 적용했습니다.');
  };

  const aiContext = {
    rows: filteredRows,
    total,
    filters,
    periodLabel,
    compareLabel,
    filterSummary,
    activeMenuLabel: activeMenuItem.label,
  };

  const sharedViewProps = {
    rows: filteredRows,
    total,
    filters,
    hasCompare,
    periodLabel,
    compareLabel,
    compareShort,
    filterSummary,
    onNotify: showNotice,
    onAskAi: handleAskAi,
  };

  const isChatPage = activeView === 'ai-chat';
  const isMonitoringPage = activeMenuItem.sectionId === 'monitoring';
  const isPlaygroundPage = activeMenuItem.sectionId === 'playground';

  const renderView = () => {
    switch (activeView) {
      case 'perf-monitor':
        return <PerformanceMonitorView {...sharedViewProps} />;
      case 'period-compare':
        return <PeriodCompareView {...sharedViewProps} />;
      case 'media-monitor':
        return <MediaMonitorView {...sharedViewProps} />;
      case 'product-monitor':
        return <ProductMonitorView {...sharedViewProps} />;
      case 'ad-creative':
        return <CreativeAdView {...sharedViewProps} onSendToAb={handleSendCreativeToAb} />;
      case 'ad-ab-test':
        return (
          <CreativeAbTestView
            {...sharedViewProps}
            initialCreativeAId={abTargetCreativeId}
          />
        );
      case 'ai-chat':
        return (
          <AiDataChatView
            conversations={conversations}
            onAddConversation={handleAddConversation}
            onAppendMessage={handleAppendMessage}
            context={aiContext}
            onNotify={showNotice}
          />
        );
      case 'mon-competitor':
        return <CompetitorMonitorView onNotify={showNotice} onAskAi={handleAskAi} />;
      case 'pg-creative-studio':
        return null;
      case 'pg-library':
        return (
          <section className="cr-playground-library-card" aria-label="캐롯 에셋 라이브러리">
            <ImageLibrary pageName="carrot" customTitle="캐롯 에셋 라이브러리" />
          </section>
        );
      default:
        return <PerformanceMonitorView {...sharedViewProps} />;
    }
  };

  return (
    <div className={`cr-app${isCollapsed ? ' cr-collapsed' : ''}${drawerOpen ? ' cr-drawer-open' : ''}`}>
      {/* 좌측 사이드바 (매일유업 제안용 3계층 규격) */}
      <aside className="cr-sidebar" aria-label="한화손해보험 캐롯 대시보드 메뉴">
        <button
          type="button"
          className="cr-logo"
          onClick={() => selectMenu('perf-monitor')}
          title="한화손해보험 캐롯 통합 리포트"
        >
          <span className="cr-logo-mark" aria-hidden="true">C</span>
          <div className="cr-logo-text">
            <strong>Carrot</strong>
            <small>한화손해보험 × 캐롯</small>
          </div>
        </button>

        <nav className="cr-nav-tree" aria-label="주 메뉴">
          {MENU_TREE.map(section => {
            const secOpen = openSections[section.id];
            return (
              <div key={section.id} className={`cr-section${secOpen ? ' open' : ''}`}>
                <button
                  type="button"
                  className="cr-section-head"
                  onClick={() => toggleSection(section.id)}
                  aria-expanded={secOpen}
                  title={section.label}
                >
                  <span className="cr-section-title">
                    <span className="material-symbols-outlined cr-sec-icon" aria-hidden="true">{section.icon}</span>
                    <span className="cr-nav-label">{section.label}</span>
                  </span>
                  <span className="material-symbols-outlined cr-sec-arrow" aria-hidden="true">expand_more</span>
                </button>

                {secOpen && (
                  <div className="cr-section-body">
                    {section.groups.map(group => {
                      if (group.single || group.flat) {
                        return (
                          <div key={group.id} className="cr-nav-group flat">
                            {group.items.map(item => (
                              <button
                                key={item.id}
                                type="button"
                                className={`cr-nav-item${activeView === item.id ? ' active' : ''}`}
                                aria-current={activeView === item.id ? 'page' : undefined}
                                title={item.label}
                                onClick={() => selectMenu(item.id)}
                              >
                                <span className="material-symbols-outlined cr-item-icon" aria-hidden="true">{item.icon}</span>
                                <span className="cr-nav-label">{item.label}</span>
                              </button>
                            ))}
                          </div>
                        );
                      }

                      const grpOpen = openGroups[group.id];
                      return (
                        <div key={group.id} className={`cr-nav-group${grpOpen ? ' open' : ''}`}>
                          <button
                            type="button"
                            className="cr-group-head"
                            onClick={() => toggleGroup(group.id)}
                            aria-expanded={grpOpen}
                            title={group.label}
                          >
                            <span className="cr-nav-label">{group.label}</span>
                            <span className="material-symbols-outlined cr-grp-arrow" aria-hidden="true">expand_more</span>
                          </button>

                          {grpOpen && (
                            <div className="cr-group-items">
                              {group.items.map(item => (
                                <button
                                  key={item.id}
                                  type="button"
                                  className={`cr-nav-item sub${activeView === item.id ? ' active' : ''}`}
                                  aria-current={activeView === item.id ? 'page' : undefined}
                                  title={item.label}
                                  onClick={() => selectMenu(item.id)}
                                >
                                  <span className="material-symbols-outlined cr-item-icon" aria-hidden="true">{item.icon}</span>
                                  <span className="cr-nav-label">{item.label}</span>
                                </button>
                              ))}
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

        <div className="cr-side-foot">
          <button
            type="button"
            className="cr-collapse-btn"
            onClick={() => setIsCollapsed(v => !v)}
            title={isCollapsed ? '사이드바 펼치기' : '사이드바 접기'}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              {isCollapsed ? 'right_panel_close' : 'left_panel_close'}
            </span>
            <span className="cr-nav-label">메뉴 접기</span>
          </button>
        </div>
      </aside>

      {/* 메인 콘텐츠 */}
      <main className="cr-main">
        <header className="cr-topbar">
          <div className="cr-breadcrumb">
            <span>{activeMenuItem.sectionLabel}</span>
            {activeMenuItem.groupLabel && (
              <>
                <span className="cr-sep">/</span>
                <span>{activeMenuItem.groupLabel}</span>
              </>
            )}
            <span className="cr-sep">/</span>
            <strong>{activeMenuItem.label}</strong>
          </div>
          <div className="cr-topbar-right">
            <span className="cr-env-badge">HANWHA × CARROT PROPOSAL DEMO</span>
          </div>
        </header>

        <div className={`cr-content${isChatPage ? ' is-chat' : ''}`}>
          <div className="cr-page-header">
            <div>
              <h1>{activeMenuItem.label}</h1>
              <p>{activeMenuItem.desc}</p>
            </div>
            {!isChatPage && !isPlaygroundPage && (
              <div className="cr-page-meta">
                <span>기준 통화: KRW (원)</span>
                <span>집계 기준: KST</span>
              </div>
            )}
          </div>

          {!isChatPage && !isMonitoringPage && !isPlaygroundPage && (
            <GlobalFilterBar
              filters={filters}
              onChange={setFilters}
              onReset={() => setFilters(DEFAULT_FILTERS)}
              periodLabel={periodLabel}
              compareLabel={compareLabel}
              onOpenAiDrawer={() => {
                setDrawerPrompt('');
                setDrawerOpen(true);
              }}
            />
          )}

          {studioMounted && (
            <div className="cr-playground-stage" hidden={activeView !== 'pg-creative-studio'}>
              <CreativeStudioView
                embedded={true}
                pageName="carrot"
                onGoToLibrary={() => selectMenu('pg-library')}
              />
            </div>
          )}

          {renderView()}

          {!isChatPage && (
            <footer className="cr-footer">
              <span><strong>Hanwha General Insurance</strong> × Carrot Integrated Report</span>
              <span>제안용 데모 대시보드 · 임의 샘플 데이터 기반</span>
            </footer>
          )}
        </div>

        {notice && (
          <div role="status" className="cr-toast">
            <span className="material-symbols-outlined" aria-hidden="true">check_circle</span>
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice('')} aria-label="알림 닫기">×</button>
          </div>
        )}
      </main>

      <AiChatDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        context={aiContext}
        initialPrompt={drawerPrompt}
        onSaveConversation={handleSaveFromDrawer}
      />
    </div>
  );
}
