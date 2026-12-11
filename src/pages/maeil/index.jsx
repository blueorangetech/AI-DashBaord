import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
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
import IntegratedAdView from './views/IntegratedAdView';
import BrandAdView from './views/BrandAdView';
import ChannelAdView from './views/ChannelAdView';
import MediaAdView from './views/MediaAdView';
import KeywordAdView from './views/KeywordAdView';
import ProductAdView from './views/ProductAdView';
import CreativeAdView from './views/CreativeAdView';
import IntegratedSalesView from './views/IntegratedSalesView';
import ProductSalesView from './views/ProductSalesView';
import ConsumerAnalysisView from './views/ConsumerAnalysisView';
import AiDataChatView from './views/AiDataChatView';
import CompetitorMonitorView from './views/CompetitorMonitorView';
import SearchTrendView from './views/SearchTrendView';
import UrlMonitorView from './views/UrlMonitorView';
import AnomalyMonitorView from './views/AnomalyMonitorView';
import MaeilCreativeStudioView from './views/MaeilCreativeStudioView';
import BrandSearchScheduleView from './views/BrandSearchScheduleView';
import ReportBoardView from './views/ReportBoardView';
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
  brand: [],
  brandLine: [],
  category: [],
  media: [],
  campaign: [],
  product: [],
};

export default function MaeilDashboard() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeView = FLAT_MENU_ITEMS.some(m => m.id === searchParams.get('view'))
    ? searchParams.get('view')
    : 'ad-integrated';

  const [isCollapsed, setIsCollapsed] = useState(false);
  const [openSections, setOpenSections] = useState({
    report: true,
    monitoring: true,
    'ai-studio': true,
    communication: true,
  });
  const [openGroups, setOpenGroups] = useState({
    'ad-performance': true,
    'sales-analysis': true,
  });

  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [notice, setNotice] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerPrompt, setDrawerPrompt] = useState('');
  const [conversations, setConversations] = useState(INITIAL_CHAT_HISTORY);
  const [studioMounted, setStudioMounted] = useState(activeView === 'ai-creative-studio');

  useEffect(() => {
    if (activeView === 'ai-creative-studio') {
      setStudioMounted(true);
    }
  }, [activeView]);

  useEffect(() => {
    document.body.classList.add('ml-theme-active');
    return () => {
      document.body.classList.remove('ml-theme-active');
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
    window.clearTimeout(window.__maeilNoticeTimer);
    window.__maeilNoticeTimer = window.setTimeout(() => setNotice(''), 3500);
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
    periodStart,
    periodEnd,
    periodLabel,
    compareLabel,
    compareShort,
    filterSummary,
    onNotify: showNotice,
    onAskAi: handleAskAi,
  };

  const isChatPage = activeView === 'ai-chat';
  const isMonitoringPage = activeMenuItem.sectionId === 'monitoring';
  const isAiStudioPage = activeMenuItem.sectionId === 'ai-studio';
  const isCommunicationPage = activeMenuItem.sectionId === 'communication';

  const renderView = () => {
    switch (activeView) {
      case 'ad-integrated':
        return <IntegratedAdView {...sharedViewProps} />;
      case 'ad-brand':
        return <BrandAdView {...sharedViewProps} />;
      case 'ad-channel':
        return <ChannelAdView {...sharedViewProps} />;
      case 'ad-media':
        return <MediaAdView {...sharedViewProps} />;
      case 'ad-keyword':
        return <KeywordAdView {...sharedViewProps} />;
      case 'ad-product':
        return <ProductAdView {...sharedViewProps} />;
      case 'ad-creative':
        return <CreativeAdView {...sharedViewProps} />;
      case 'sales-integrated':
        return <IntegratedSalesView {...sharedViewProps} />;
      case 'sales-product':
        return <ProductSalesView {...sharedViewProps} />;
      case 'sales-consumer':
        return <ConsumerAnalysisView {...sharedViewProps} />;
      case 'ai-chat':
        return (
          <AiDataChatView
            conversations={conversations}
            onAddConversation={handleAddConversation}
            onAppendMessage={handleAppendMessage}
            context={aiContext}
          />
        );
      case 'mon-competitor':
        return (
          <CompetitorMonitorView
            onNotify={showNotice}
            onAskAi={handleAskAi}
            onOpenAnomaly={() => selectMenu('mon-anomaly')}
          />
        );
      case 'mon-trend':
        return (
          <SearchTrendView
            onNotify={showNotice}
            onAskAi={handleAskAi}
            onOpenAnomaly={() => selectMenu('mon-anomaly')}
          />
        );
      case 'mon-url':
        return (
          <UrlMonitorView
            onNotify={showNotice}
            onAskAi={handleAskAi}
            onOpenAnomaly={() => selectMenu('mon-anomaly')}
          />
        );
      case 'mon-anomaly':
        return <AnomalyMonitorView onNotify={showNotice} onAskAi={handleAskAi} />;
      case 'ai-creative-studio':
        return null;
      case 'ai-asset-library':
        return (
          <section className="ml-playground-library-card" aria-label="매일유업 에셋 라이브러리">
            <ImageLibrary pageName="maeil" customTitle="매일유업 에셋 라이브러리" />
          </section>
        );
      case 'comm-brandsearch':
        return <BrandSearchScheduleView onNotify={showNotice} />;
      case 'comm-board':
        return <ReportBoardView onNotify={showNotice} />;
      default:
        return <IntegratedAdView {...sharedViewProps} />;
    }
  };

  return (
    <div className={`ml-app${isCollapsed ? ' ml-collapsed' : ''}${drawerOpen ? ' ml-drawer-open' : ''}`}>
      {/* 좌측 사이드바 (대메뉴 · 중메뉴 · 소메뉴 3계층) */}
      <aside className="ml-sidebar" aria-label="매일유업 대시보드 메뉴">
        <button
          type="button"
          className="ml-logo"
          onClick={() => selectMenu('ad-integrated')}
          title="매일유업 통합 리포트"
        >
          <span className="ml-logo-mark" aria-hidden="true">M</span>
          <div className="ml-logo-text">
            <strong>Maeil</strong>
            <small>매일유업 × 셀렉스</small>
          </div>
        </button>

        <nav className="ml-nav-tree" aria-label="주 메뉴">
          {MENU_TREE.map(section => {
            const secOpen = openSections[section.id];
            return (
              <div key={section.id} className={`ml-section${secOpen ? ' open' : ''}${section.upcoming ? ' upcoming' : ''}`}>
                <button
                  type="button"
                  className="ml-section-head"
                  onClick={() => toggleSection(section.id)}
                  aria-expanded={secOpen}
                  title={section.label}
                >
                  <span className="ml-section-title">
                    <span className="material-symbols-outlined ml-sec-icon" aria-hidden="true">{section.icon}</span>
                    <span className="ml-nav-label">{section.label}</span>
                  </span>
                  <span className="material-symbols-outlined ml-sec-arrow" aria-hidden="true">expand_more</span>
                </button>

                {secOpen && (
                  <div className="ml-section-body">
                    {section.groups.map(group => {
                      if (group.single || group.flat) {
                        return (
                          <div key={group.id} className="ml-nav-group flat">
                            {group.items.map(item => (
                              <button
                                key={item.id}
                                type="button"
                                className={`ml-nav-item${activeView === item.id ? ' active' : ''}${item.upcoming ? ' upcoming' : ''}`}
                                aria-current={activeView === item.id ? 'page' : undefined}
                                title={item.label}
                                onClick={() => selectMenu(item.id)}
                              >
                                <span className="material-symbols-outlined ml-item-icon" aria-hidden="true">{item.icon}</span>
                                <span className="ml-nav-label">{item.label}</span>
                                {item.upcoming && <span className="ml-upcoming-chip">예정</span>}
                              </button>
                            ))}
                          </div>
                        );
                      }

                      const grpOpen = openGroups[group.id];
                      return (
                        <div key={group.id} className={`ml-nav-group${grpOpen ? ' open' : ''}`}>
                          <button
                            type="button"
                            className="ml-group-head"
                            onClick={() => toggleGroup(group.id)}
                            aria-expanded={grpOpen}
                            title={group.label}
                          >
                            <span className="ml-nav-label">{group.label}</span>
                            <span className="material-symbols-outlined ml-grp-arrow" aria-hidden="true">expand_more</span>
                          </button>

                          {grpOpen && (
                            <div className="ml-group-items">
                              {group.items.map(item => (
                                <button
                                  key={item.id}
                                  type="button"
                                  className={`ml-nav-item sub${activeView === item.id ? ' active' : ''}`}
                                  aria-current={activeView === item.id ? 'page' : undefined}
                                  title={item.label}
                                  onClick={() => selectMenu(item.id)}
                                >
                                  <span className="material-symbols-outlined ml-item-icon" aria-hidden="true">{item.icon}</span>
                                  <span className="ml-nav-label">{item.label}</span>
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

        <div className="ml-side-foot">
          <button
            type="button"
            className="ml-collapse-btn"
            onClick={() => setIsCollapsed(v => !v)}
            title={isCollapsed ? '사이드바 펼치기' : '사이드바 접기'}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              {isCollapsed ? 'right_panel_close' : 'left_panel_close'}
            </span>
            <span className="ml-nav-label">메뉴 접기</span>
          </button>
        </div>
      </aside>

      {/* 메인 콘텐츠 */}
      <main className="ml-main">
        <header className="ml-topbar">
          <div className="ml-breadcrumb">
            <span>{activeMenuItem.sectionLabel}</span>
            {activeMenuItem.groupLabel && (
              <>
                <span className="ml-sep">/</span>
                <span>{activeMenuItem.groupLabel}</span>
              </>
            )}
            <span className="ml-sep">/</span>
            <strong>{activeMenuItem.label}</strong>
          </div>
          <div className="ml-topbar-right">
            <span className="ml-env-badge">PROPOSAL DEMO · SAMPLE DATA</span>
          </div>
        </header>

        <div className={`ml-content${isChatPage ? ' is-chat' : ''}`}>
          <div className="ml-page-header">
            <div>
              <h1>{activeMenuItem.label}</h1>
              <p>{activeMenuItem.desc}</p>
            </div>
            {!isChatPage && !isAiStudioPage && !isCommunicationPage && (
              <div className="ml-page-meta">
                <span>기준 통화: KRW (원)</span>
                <span>집계 기준: KST</span>
              </div>
            )}
          </div>

          {!isChatPage && !isMonitoringPage && !isAiStudioPage && !isCommunicationPage && (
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
            <div className="ml-playground-stage" hidden={activeView !== 'ai-creative-studio'}>
              <MaeilCreativeStudioView pageName="maeil" />
            </div>
          )}

          {renderView()}

          {!isChatPage && (
            <footer className="ml-footer">
              <span><strong>Maeil Dairies</strong> × SELEX Integrated Report</span>
              <span>제안용 데모 대시보드 · 임의 샘플 데이터 기반</span>
            </footer>
          )}
        </div>

        {notice && (
          <div role="status" className="ml-toast">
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
