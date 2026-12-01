import { useMemo, useState } from 'react';
import { SingleSelect } from '../components/MultiSelectFilter';
import MediaLogo from '../components/MediaLogo';
import AiInsightCard from '../components/AiInsightCard';
import {
  CollectionStatusStrip,
  TargetManagerModal,
  ResponseHistoryModal,
} from '../components/MonitoringCommon';
import { INITIAL_URL_ITEMS } from '../data/monitoringData';
import { downloadTableExcel } from '../utils/exportExcel';
import { formatMoney, formatNumber } from '../utils/format';

function statusBadgeClass(val) {
  if (val === '정상' || val === '판매중' || val === '처리완료') return 'ok';
  if (val === '오류' || val === '판매중단' || val === '품절' || val === '누락' || val === '불일치' || val === '미처리') return 'err';
  if (val === '확인 불가' || val === '미연동') return 'unknown';
  return 'warn';
}

export default function UrlMonitorView({ onNotify, onAskAi, onOpenAnomaly }) {
  const [urlItems, setUrlItems] = useState(INITIAL_URL_ITEMS);
  const [selectedId, setSelectedId] = useState(INITIAL_URL_ITEMS[0].id);
  const [targetModalOpen, setTargetModalOpen] = useState(false);
  const [historyTarget, setHistoryTarget] = useState(null);

  const [channelFilter, setChannelFilter] = useState('all');
  const [mediaFilter, setMediaFilter] = useState('all');
  const [urlStatusFilter, setUrlStatusFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState('all');
  const [processFilter, setProcessFilter] = useState('all');

  const filtered = useMemo(() => {
    return urlItems.filter(item => {
      if (channelFilter !== 'all' && item.channel !== channelFilter) return false;
      if (mediaFilter !== 'all' && item.media !== mediaFilter) return false;
      if (urlStatusFilter !== 'all' && item.urlStatus !== urlStatusFilter) return false;
      if (stockFilter !== 'all' && item.stockStatus !== stockFilter) return false;
      if (processFilter !== 'all' && item.processStatus !== processFilter) return false;
      return true;
    });
  }, [urlItems, channelFilter, mediaFilter, urlStatusFilter, stockFilter, processFilter]);

  const selectedItem = urlItems.find(u => u.id === selectedId) || filtered[0] || urlItems[0];

  const kpis = useMemo(() => {
    const total = urlItems.length;
    const normal = urlItems.filter(u => u.urlStatus === '정상' && u.utmStatus === '정상').length;
    const error = total - normal;
    const soldOut = urlItems.filter(u => u.stockStatus === '품절' || u.stockStatus === '판매중단').length;
    const pending = urlItems.filter(u => u.processStatus === '미처리').length;
    return { total, normal, error, soldOut, pending };
  }, [urlItems]);

  const handleSaveAction = ({ owner, status, memo }) => {
    if (!historyTarget) return;
    const now = '2026-12-01 13:35';
    setUrlItems(prev =>
      prev.map(item =>
        item.id === historyTarget.id
          ? {
            ...item,
            processStatus: status,
            history: [{ time: now, owner, status, memo }, ...item.history],
          }
          : item
      )
    );
    setHistoryTarget(prev =>
      prev ? { ...prev, processStatus: status, history: [{ time: now, owner, status, memo }, ...prev.history] } : null
    );
    onNotify?.(`URL 대응 이력을 저장했습니다. (상태: ${status})`);
  };

  const handleExport = () => {
    downloadTableExcel({
      filename: 'maeil_url_monitoring',
      title: '광고 URL 모니터링 점검 결과',
      periodLabel: '2026-12-01 기준',
      compareLabel: '실시간 주기 점검',
      headers: ['스토어', '채널', '브랜드', '매체', '캠페인', 'URL', 'HTTP', 'URL상태', 'UTM', '상품재고', 'EP상태', '관측집행액(원)', '처리상태'],
      rows: filtered.map(u => [
        u.store, u.channel, u.brand, u.media, u.campaign, u.url,
        u.httpCode, u.urlStatus, u.utmStatus, u.stockStatus, u.epStatus, u.observedSpend, u.processStatus,
      ]),
    });
    onNotify?.('광고 URL 점검 결과 표를 엑셀(CSV)로 다운로드했습니다.');
  };

  return (
    <div className="ml-view">
      <CollectionStatusStrip onOpenAnomaly={onOpenAnomaly} />

      {/* 전용 조회 필터 바 */}
      <section className="ml-filter-bar" aria-label="광고 URL 모니터링 필터">
        <div className="ml-filter-top">
          <div className="ml-period-group">
            <SingleSelect
              compact
              label="판매채널"
              value={channelFilter}
              onChange={setChannelFilter}
              options={[
                { id: 'all', label: '전체 채널' },
                { id: '자사몰', label: '자사몰' },
                { id: '스토어', label: '네이버 스토어' },
              ]}
            />
            <SingleSelect
              compact
              label="매체"
              value={mediaFilter}
              onChange={setMediaFilter}
              options={[
                { id: 'all', label: '전체 매체' },
                { id: 'META_협력광고', label: 'META_협력광고' },
                { id: 'META', label: 'META' },
                { id: '네이버쇼핑검색', label: '네이버쇼핑검색' },
                { id: '네이버브랜드검색', label: '네이버브랜드검색' },
                { id: '네이버파워링크', label: '네이버파워링크' },
              ]}
            />
            <SingleSelect
              compact
              label="URL 상태"
              value={urlStatusFilter}
              onChange={setUrlStatusFilter}
              options={[
                { id: 'all', label: '전체 URL 상태' },
                { id: '오류', label: '오류 (404 등)' },
                { id: '주의(리다이렉트)', label: '주의 (리다이렉트)' },
                { id: '정상', label: '정상' },
              ]}
            />
            <SingleSelect
              compact
              label="상품 상태"
              value={stockFilter}
              onChange={setStockFilter}
              options={[
                { id: 'all', label: '전체 상품 상태' },
                { id: '품절', label: '품절' },
                { id: '판매중단', label: '판매중단' },
                { id: '확인 불가', label: '확인 불가' },
                { id: '판매중', label: '판매중' },
              ]}
            />
            <SingleSelect
              compact
              label="처리 상태"
              value={processFilter}
              onChange={setProcessFilter}
              options={[
                { id: 'all', label: '전체 처리 상태' },
                { id: '미처리', label: '미처리' },
                { id: '대응중', label: '대응중' },
                { id: '처리완료', label: '처리완료' },
              ]}
            />
          </div>

          <div className="ml-filter-right-actions">
            <button type="button" className="ml-btn-ghost" onClick={() => setTargetModalOpen(true)}>
              <span className="material-symbols-outlined" aria-hidden="true">add_link</span>
              URL 대상 등록·관리
            </button>
            <button
              type="button"
              className="ml-btn-ai"
              onClick={() => onAskAi('현재 광고 URL 모니터링에서 우선 대응해야 할 오류·품절 URL과 영향 광고를 정리해줘')}
            >
              <span className="material-symbols-outlined" aria-hidden="true">auto_awesome</span>
              AI 데이터 챗
            </button>
          </div>
        </div>
      </section>

      {/* KPI 요약 카드 */}
      <div className="ml-kpi-grid ml-kpi-grid-4">
        <section className="ml-kpi-card ml-kpi-compact">
          <div className="ml-kpi-head">
            <span>전체 모니터링 URL</span>
            <span className="material-symbols-outlined" aria-hidden="true">link</span>
          </div>
          <strong className="ml-kpi-value">{kpis.total}건</strong>
          <div className="ml-kpi-compare">
            <span className="ml-kpi-prev">자동 연동 + 수동 등록 포함</span>
          </div>
        </section>

        <section className="ml-kpi-card ml-kpi-compact">
          <div className="ml-kpi-head">
            <span>정상 / 오류·주의 URL</span>
            <span className="material-symbols-outlined" aria-hidden="true">http</span>
          </div>
          <strong className="ml-kpi-value">
            <span className="ml-pos-text">{kpis.normal}</span> / <span className="ml-neg-text">{kpis.error}</span>
          </strong>
          <div className="ml-kpi-compare">
            <span className="ml-kpi-prev">HTTP · 리다이렉트 · UTM 기준</span>
          </div>
        </section>

        <section className="ml-kpi-card ml-kpi-compact">
          <div className="ml-kpi-head">
            <span>품절 · 판매중단 상품 <em className="ml-demo-chip proposal">추가 제안</em></span>
            <span className="material-symbols-outlined" aria-hidden="true">production_quantity_limits</span>
          </div>
          <strong className="ml-kpi-value ml-neg-text">{kpis.soldOut}건</strong>
          <div className="ml-kpi-compare">
            <span className="ml-kpi-prev">옵션 재고·EP 연동 판정 기준</span>
          </div>
        </section>

        <section className="ml-kpi-card ml-kpi-compact ml-kpi-highlight">
          <div className="ml-kpi-head">
            <span>미처리 건수</span>
            <span className="material-symbols-outlined" aria-hidden="true">pending_actions</span>
          </div>
          <strong className="ml-kpi-value ml-neg-text">{kpis.pending}건</strong>
          <div className="ml-kpi-compare">
            <span className="ml-kpi-prev">담당자 알림 발송 · 자동 중지 제외</span>
          </div>
        </section>
      </div>

      {/* URL별 점검 결과 표 */}
      <section className="ml-panel">
        <div className="ml-panel-head">
          <div>
            <h2>URL별 점검 결과</h2>
            <p>행을 클릭하면 하단에서 연결 광고 및 영향 구간 관측 집행액을 확인할 수 있습니다. (접근 제한 페이지는 ‘확인 불가’로 별도 표기)</p>
          </div>
          <div className="ml-panel-actions">
            <span className="ml-pill">조회 {filtered.length}건</span>
            <button type="button" className="ml-btn-export" onClick={handleExport}>
              <span className="material-symbols-outlined" aria-hidden="true">download</span>
              엑셀 다운로드
            </button>
          </div>
        </div>

        <div className="ml-table-scroll">
          <table className="ml-table ml-clickable-table">
            <thead>
              <tr>
                <th>스토어 · 브랜드</th>
                <th>매체</th>
                <th className="ml-text-left">점검 URL / 이슈 요약</th>
                <th style={{ textAlign: 'center' }}>접속(HTTP)</th>
                <th style={{ textAlign: 'center' }}>UTM</th>
                <th style={{ textAlign: 'center' }}>상품·재고</th>
                <th style={{ textAlign: 'center' }}>EP 상태</th>
                <th>영향 구간 관측액</th>
                <th style={{ textAlign: 'center' }}>처리 상태</th>
                <th style={{ textAlign: 'center' }}>대응</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(item => (
                <tr
                  key={item.id}
                  className={selectedItem?.id === item.id ? 'is-selected' : ''}
                  onClick={() => setSelectedId(item.id)}
                >
                  <td>
                    <div className="ml-url-store-cell">
                      <strong>{item.store}</strong>
                      <small>{item.brand} · {item.channel}</small>
                    </div>
                  </td>
                  <td>
                    <div className="ml-cell-flex">
                      <MediaLogo media={item.media} size={17} />
                      <span>{item.media}</span>
                    </div>
                  </td>
                  <td className="ml-text-left ml-url-col">
                    <div className="ml-url-str" title={item.url}>{item.url}</div>
                    <small className="ml-url-issue">{item.issueSummary}</small>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <span className={`ml-mon-badge ${statusBadgeClass(item.urlStatus)}`}>
                      {item.httpCode} · {item.urlStatus}
                    </span>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <span className={`ml-mon-badge ${statusBadgeClass(item.utmStatus)}`}>{item.utmStatus}</span>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <span className={`ml-mon-badge ${statusBadgeClass(item.stockStatus)}`}>{item.stockStatus}</span>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <span className={`ml-mon-badge ${statusBadgeClass(item.epStatus)}`}>{item.epStatus}</span>
                  </td>
                  <td>
                    <strong>{item.observedSpend > 0 ? formatMoney(item.observedSpend) : '—'}</strong>
                    <small className="ml-sub-block">{item.costGranularity}</small>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <span className={`ml-mon-badge ${statusBadgeClass(item.processStatus)}`}>{item.processStatus}</span>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <button
                      type="button"
                      className="ml-btn-table-action"
                      onClick={e => {
                        e.stopPropagation();
                        setHistoryTarget(item);
                      }}
                    >
                      이력·조치 ({item.history.length})
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 연결 광고 · 영향 범위 상세 (계층형 표) */}
      {selectedItem && (
        <section className="ml-panel">
          <div className="ml-panel-head">
            <div>
              <h2>연결 광고 · 영향 범위 상세 ({selectedItem.store} · {selectedItem.brand})</h2>
              <p>
                최초 감지 시각: <strong>{selectedItem.detectedAt}</strong> · 집계 단위: <strong>{selectedItem.costGranularity}</strong> ·
                영향 구간 집행액은 원천 관측값이며 실제 손실액 산출은 제외합니다.
              </p>
            </div>
            <button type="button" className="ml-btn-primary" onClick={() => setHistoryTarget(selectedItem)}>
              <span className="material-symbols-outlined" aria-hidden="true">edit_note</span>
              조치 상태 · 메모 기록
            </button>
          </div>

          <div className="ml-url-detail-meta">
            <div><small>원본 광고 URL</small><span>{selectedItem.url}</span></div>
            <div><small>최종 도착 URL</small><span>{selectedItem.finalUrl}</span></div>
          </div>

          <div className="ml-table-scroll">
            <table className="ml-table ml-compact-table">
              <thead>
                <tr>
                  <th className="ml-text-left">캠페인</th>
                  <th className="ml-text-left">단일 연결 광고그룹</th>
                  <th className="ml-text-left">소재명</th>
                  <th style={{ textAlign: 'center' }}>집행 상태</th>
                  <th>관측 집행액</th>
                  <th>관측 클릭수</th>
                </tr>
              </thead>
              <tbody>
                {selectedItem.linkedAds.map((ad, idx) => (
                  <tr key={idx}>
                    <td className="ml-text-left"><strong>{selectedItem.campaign}</strong></td>
                    <td className="ml-text-left">{ad.adGroup}</td>
                    <td className="ml-text-left">{ad.creative}</td>
                    <td style={{ textAlign: 'center' }}>
                      <span className="ml-mon-badge warn">{ad.status}</span>
                    </td>
                    <td><strong>{formatMoney(ad.spend)}</strong></td>
                    <td>{formatNumber(ad.clicks)}회</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <AiInsightCard
        title="AI 모니터링 분석 (우선 대응 요약)"
        evidence={[
          '최우선 대응 건은 셀렉스몰 META_협력광고 코어프로틴 4캔 URL의 HTTP 404 오류(영향 구간 관측 집행액 184만원, 2개 광고그룹 노출 지속)입니다.',
          '매일유업 네이버 스토어 상하목장 125ml 24입은 주력 옵션 품절 상태(관측 집행액 92만원)로 MD 재입고 전 입찰 조정이 진행 중입니다.',
          '어메이징 오트 META 캠페인 1건에서 필수 UTM 파라미터 누락이 감지되어 유입 성과 귀속이 누락되고 있습니다.',
        ]}
        operations={[
          '광고 자동 중지 없이 담당자에게 즉시 대시보드·이메일 알림이 발송되며, 조치 메모와 정상화 시각이 공통 이력에 누적됩니다.',
          '페레로로쉐 기획전 URL은 종료 후 일반 상품 페이지로 302 리다이렉트되고 있으며, 로그인/접근 제한으로 재고는 ‘확인 불가’로 구분 표시되었습니다.',
        ]}
        checks={[
          '셀렉스몰 404 랜딩 URL을 정상 판매 상품 상세 페이지로 즉시 교체하고, 광고 운영 이상 감지의 전환 급감 건과 함께 정상화 검증 필요',
        ]}
        onAskAi={() => onAskAi('현재 광고 URL 모니터링에서 우선 대응해야 할 오류·품절 URL과 영향 광고를 정리해줘')}
      />

      <TargetManagerModal
        open={targetModalOpen}
        onClose={() => setTargetModalOpen(false)}
        title="광고 URL 모니터링 대상 등록 · 관리"
        subtitle="매체 자동 연동 URL 외에 별도 점검이 필요한 기획전·신제품 랜딩 URL을 등록할 수 있습니다."
        columns={[
          { key: 'store', label: '스토어' },
          { key: 'brand', label: '브랜드' },
          { key: 'url', label: '점검 URL' },
        ]}
        items={urlItems.map(u => ({ ...u, active: u.processStatus !== '중지' }))}
        addFields={[
          { key: 'store', label: '스토어', placeholder: '스토어 (예: 매일다이렉트)' },
          { key: 'brand', label: '브랜드', placeholder: '브랜드 (예: 매일두유)' },
          { key: 'url', label: 'URL', placeholder: '점검할 URL (https://...)' },
        ]}
        onToggle={() => onNotify?.('URL 모니터링 활성 상태를 변경했습니다.')}
        onDelete={id => {
          setUrlItems(prev => prev.filter(u => u.id !== id));
          onNotify?.('선택한 URL을 모니터링 목록에서 삭제했습니다.');
        }}
        onAdd={form => {
          const newItem = {
            id: `url-${Date.now()}`,
            store: form.store?.trim() || '매일다이렉트',
            channel: '자사몰',
            brand: form.brand?.trim() || '매일',
            media: 'META',
            campaign: '수동 등록 URL 점검',
            url: form.url?.trim() || 'https://direct.maeil.com/',
            finalUrl: form.url?.trim() || 'https://direct.maeil.com/',
            httpCode: 200,
            urlStatus: '정상',
            utmStatus: '정상',
            stockStatus: '판매중',
            epStatus: '정상',
            processStatus: '처리완료',
            detectedAt: '2026-12-01 13:35',
            costGranularity: '수동 등록 점검',
            observedSpend: 0,
            observedClicks: 0,
            issueSummary: '신규 등록 URL 초기 점검 정상 통과',
            linkedAds: [{ adGroup: '수동 등록 점검 대상', creative: '랜딩 페이지 직접 점검', status: '정상', spend: 0, clicks: 0 }],
            history: [{ time: '2026-12-01 13:35', owner: '운영자 수동 등록', status: '처리완료', memo: '신규 URL 등록 및 초기 점검 완료' }],
          };
          setUrlItems(prev => [newItem, ...prev]);
          setSelectedId(newItem.id);
          onNotify?.('신규 점검 대상 URL을 등록했습니다.');
        }}
      />

      <ResponseHistoryModal
        open={Boolean(historyTarget)}
        onClose={() => setHistoryTarget(null)}
        title="URL 이상 대응 이력 및 조치 기록"
        targetInfo={historyTarget ? `${historyTarget.store} · ${historyTarget.brand} · ${historyTarget.url}` : ''}
        currentStatus={historyTarget?.processStatus}
        history={historyTarget?.history}
        onSaveAction={handleSaveAction}
      />
    </div>
  );
}
