import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { SingleSelect } from '../components/MultiSelectFilter';
import MediaLogo from '../components/MediaLogo';
import AiInsightCard from '../components/AiInsightCard';
import {
  CollectionStatusStrip,
  TargetManagerModal,
  ResponseHistoryModal,
} from '../components/MonitoringCommon';
import {
  INITIAL_ANOMALY_ITEMS,
  AD_OP_STATUS_ITEMS,
  CONVERSION_TRACKING_ITEMS,
  INITIAL_ANOMALY_RULES,
} from '../data/monitoringData';
import { downloadTableExcel } from '../utils/exportExcel';
import { formatMoney, formatNumber } from '../utils/format';

function severityClass(sev) {
  if (sev === '위험') return 'err';
  if (sev === '경고') return 'warn';
  return 'info';
}

function procClass(status) {
  if (status === '처리완료' || status === '정상') return 'ok';
  if (status === '미처리' || status === '장애 확정' || status === '검수 반려') return 'err';
  return 'warn';
}

export default function AnomalyMonitorView({ onNotify, onAskAi }) {
  const [anomalies, setAnomalies] = useState(INITIAL_ANOMALY_ITEMS);
  const [rules, setRules] = useState(INITIAL_ANOMALY_RULES);
  const [selectedId, setSelectedId] = useState(INITIAL_ANOMALY_ITEMS[0].id);
  const [ruleModalOpen, setRuleModalOpen] = useState(false);
  const [historyTarget, setHistoryTarget] = useState(null);

  const [typeFilter, setTypeFilter] = useState('all');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [mediaFilter, setMediaFilter] = useState('all');
  const [processFilter, setProcessFilter] = useState('all');

  const filtered = useMemo(() => {
    return anomalies.filter(a => {
      if (typeFilter !== 'all' && a.category !== typeFilter) return false;
      if (severityFilter !== 'all' && a.severity !== severityFilter) return false;
      if (mediaFilter !== 'all' && a.media !== mediaFilter) return false;
      if (processFilter !== 'all' && a.processStatus !== processFilter) return false;
      return true;
    });
  }, [anomalies, typeFilter, severityFilter, mediaFilter, processFilter]);

  const selected = anomalies.find(a => a.id === selectedId) || filtered[0] || anomalies[0];

  const kpis = useMemo(() => {
    return {
      total: anomalies.length,
      newCount: anomalies.filter(a => a.isNew).length,
      pending: anomalies.filter(a => a.processStatus === '미처리').length,
      done: anomalies.filter(a => a.processStatus === '처리완료').length,
    };
  }, [anomalies]);

  const handleSaveAction = ({ owner, status, memo }) => {
    if (!historyTarget) return;
    const now = '2026-12-01 13:38';
    setAnomalies(prev =>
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
    onNotify?.(`운영 이상 대응 이력을 저장했습니다. (상태: ${status})`);
  };

  const handleExport = () => {
    downloadTableExcel({
      filename: 'maeil_ad_anomaly_list',
      title: '광고 운영 이상 감지 목록',
      periodLabel: '2026-11-30 ~ 2026-12-01',
      compareLabel: '지표별 설정 기준 대비',
      headers: ['발생시각', '심각도', '이상유형', '브랜드', '매체', '캠페인', '지표', '기준값', '관측값', '변화', '반복횟수', '처리상태'],
      rows: filtered.map(a => [
        a.detectedAt, a.severity, a.category, a.brand, a.media, a.campaign,
        a.metric, a.baseline, a.observed, a.deltaText, `${a.repeatCount}회`, a.processStatus,
      ]),
    });
    onNotify?.('광고 운영 이상 감지 목록을 엑셀(CSV)로 다운로드했습니다.');
  };

  return (
    <div className="ml-view">
      <CollectionStatusStrip />

      {/* 전용 조회 필터 바 */}
      <section className="ml-filter-bar" aria-label="광고 운영 이상 감지 필터">
        <div className="ml-filter-top">
          <div className="ml-period-group">
            <SingleSelect
              compact
              label="이상 감지 유형"
              value={typeFilter}
              onChange={setTypeFilter}
              options={[
                { id: 'all', label: '전체 이상 유형' },
                { id: '광고비·예산 이상', label: '광고비·예산 이상' },
                { id: 'CTR·CPC 이상', label: 'CTR·CPC 이상' },
                { id: '전환·CVR 이상', label: '전환·CVR 이상' },
                { id: 'CPA·ROAS 이상', label: 'CPA·ROAS 이상' },
                { id: '데이터 수집 오류', label: '데이터 수집 오류' },
              ]}
            />
            <SingleSelect
              compact
              label="심각도"
              value={severityFilter}
              onChange={setSeverityFilter}
              options={[
                { id: 'all', label: '전체 심각도' },
                { id: '위험', label: '위험' },
                { id: '경고', label: '경고' },
                { id: '주의', label: '주의' },
              ]}
            />
            <SingleSelect
              compact
              label="매체"
              value={mediaFilter}
              onChange={setMediaFilter}
              options={[
                { id: 'all', label: '전체 매체' },
                { id: '카카오모먼트', label: '카카오모먼트' },
                { id: 'META_협력광고', label: 'META_협력광고' },
                { id: '네이버쇼핑검색', label: '네이버쇼핑검색' },
                { id: '네이버GFA', label: '네이버GFA' },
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
            <button type="button" className="ml-btn-ghost" onClick={() => setRuleModalOpen(true)}>
              <span className="material-symbols-outlined" aria-hidden="true">tune</span>
              이상 감지 기준 설정 ({rules.filter(r => r.active).length})
            </button>
            <button
              type="button"
              className="ml-btn-ai"
              onClick={() => onAskAi('현재 감지된 광고 운영 이상 중 가장 시급한 위험 건과 원인을 요약해줘')}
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
            <span>전체 이상 감지 건수</span>
            <span className="material-symbols-outlined" aria-hidden="true">notifications_active</span>
          </div>
          <strong className="ml-kpi-value">{kpis.total}건</strong>
          <div className="ml-kpi-compare">
            <span className="ml-kpi-prev">공통 수집 오류 1건 포함</span>
          </div>
        </section>

        <section className="ml-kpi-card ml-kpi-compact ml-kpi-highlight">
          <div className="ml-kpi-head">
            <span>신규 발생 건수 (오늘)</span>
            <span className="material-symbols-outlined" aria-hidden="true">bolt</span>
          </div>
          <strong className="ml-kpi-value ml-accent-text">{kpis.newCount}건</strong>
          <div className="ml-kpi-compare">
            <span className="ml-kpi-prev">담당자 알림 발송 완료</span>
          </div>
        </section>

        <section className="ml-kpi-card ml-kpi-compact">
          <div className="ml-kpi-head">
            <span>미처리 건수</span>
            <span className="material-symbols-outlined" aria-hidden="true">error_outline</span>
          </div>
          <strong className="ml-kpi-value ml-neg-text">{kpis.pending}건</strong>
          <div className="ml-kpi-compare">
            <span className="ml-kpi-prev">자동 중지 미적용 · 담당자 조치</span>
          </div>
        </section>

        <section className="ml-kpi-card ml-kpi-compact">
          <div className="ml-kpi-head">
            <span>처리 완료 건수</span>
            <span className="material-symbols-outlined" aria-hidden="true">task_alt</span>
          </div>
          <strong className="ml-kpi-value ml-pos-text">{kpis.done}건</strong>
          <div className="ml-kpi-compare">
            <span className="ml-kpi-prev">정상화 확인 및 이력 기록 완료</span>
          </div>
        </section>
      </div>

      {/* 지표 이상 감지 목록 */}
      <section className="ml-panel">
        <div className="ml-panel-head">
          <div>
            <h2>지표 이상 감지 목록</h2>
            <p>공통 수집 지연·누락은 ‘데이터 수집 오류’ 유형으로 표시하며, 해당 구간은 오탐지 방지를 위해 성과 이상 판정을 보류합니다.</p>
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
                <th style={{ textAlign: 'center' }}>심각도</th>
                <th className="ml-text-left">이상 유형</th>
                <th>브랜드 · 매체</th>
                <th className="ml-text-left">캠페인 / 요약</th>
                <th>지표</th>
                <th>기준값 → 관측값</th>
                <th>변화</th>
                <th style={{ textAlign: 'center' }}>반복</th>
                <th style={{ textAlign: 'center' }}>처리 상태</th>
                <th style={{ textAlign: 'center' }}>대응</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(item => (
                <tr
                  key={item.id}
                  className={selected?.id === item.id ? 'is-selected' : ''}
                  onClick={() => setSelectedId(item.id)}
                >
                  <td style={{ textAlign: 'center' }}>
                    <span className={`ml-mon-badge ${severityClass(item.severity)}`}>{item.severity}</span>
                  </td>
                  <td className="ml-text-left">
                    <div className="ml-cell-flex">
                      <strong>{item.category}</strong>
                      {item.isNew && <span className="ml-state-chip new">신규</span>}
                    </div>
                  </td>
                  <td>
                    <div className="ml-cell-flex">
                      <MediaLogo media={item.media} size={17} />
                      <span>{item.brand} · {item.media}</span>
                    </div>
                  </td>
                  <td className="ml-text-left ml-url-col">
                    <strong>{item.campaign}</strong>
                    <small className="ml-url-issue">{item.summary}</small>
                  </td>
                  <td>{item.metric}</td>
                  <td>{item.baseline} → <strong>{item.observed}</strong></td>
                  <td className={item.category === '데이터 수집 오류' ? '' : 'ml-neg-text'}>
                    <strong>{item.deltaText}</strong>
                  </td>
                  <td style={{ textAlign: 'center' }}>{item.repeatCount}회</td>
                  <td style={{ textAlign: 'center' }}>
                    <span className={`ml-mon-badge ${procClass(item.processStatus)}`}>{item.processStatus}</span>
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

      {/* 이상 감지 상세 분석 (꺾은선 + 하위 캠페인·광고그룹·소재 표) */}
      {selected && (
        <section className="ml-panel">
          <div className="ml-panel-head">
            <div>
              <h2>이상 감지 상세 분석 — {selected.campaign}</h2>
              <p>
                비교 기준: <strong>{selected.compareBasis}</strong> · 발생 시각: <strong>{selected.detectedAt}</strong> ·
                최근 14일 반복 발생: <strong>{selected.repeatCount}회</strong>
              </p>
            </div>
            <button type="button" className="ml-btn-primary" onClick={() => setHistoryTarget(selected)}>
              <span className="material-symbols-outlined" aria-hidden="true">edit_note</span>
              조치 상태 · 메모 기록
            </button>
          </div>

          <div className="ml-anomaly-detail-grid">
            <div className="ml-chart-wrap" style={{ height: 240 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={selected.trend} margin={{ top: 10, right: 18, left: 6, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e9eef6" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: '#64748b', fontSize: 12 }} axisLine={{ stroke: '#e2e8f0' }} tickLine={false} />
                  <YAxis tick={{ fill: '#64748b', fontSize: 11.5 }} axisLine={false} tickLine={false} width={44} />
                  <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #dbe4f0', fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line type="monotone" dataKey="baseline" name={`기준값 (${selected.metric})`} stroke="#94A3B8" strokeWidth={2} strokeDasharray="5 4" dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="observed" name={`관측값 (${selected.metric})`} stroke="#D64545" strokeWidth={2.6} dot={{ r: 4, fill: '#D64545' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="ml-table-scroll">
              <table className="ml-table ml-compact-table">
                <thead>
                  <tr>
                    <th className="ml-text-left">광고그룹</th>
                    <th className="ml-text-left">소재명</th>
                    <th>광고비</th>
                    <th>클릭</th>
                    <th>전환수</th>
                    <th>ROAS</th>
                  </tr>
                </thead>
                <tbody>
                  {selected.affectedRows.map((r, i) => (
                    <tr key={i}>
                      <td className="ml-text-left"><strong>{r.adGroup}</strong></td>
                      <td className="ml-text-left">{r.creative}</td>
                      <td>{formatMoney(r.spend)}</td>
                      <td>{formatNumber(r.clicks)}</td>
                      <td>{formatNumber(r.conversions)}</td>
                      <td className="ml-accent-cell"><strong>{r.roas}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* 광고 운영 상태 감지 & 전환 추적 이상 감지 */}
      <div className="ml-grid-2">
        <section className="ml-panel">
          <div className="ml-panel-head">
            <div>
              <h2>광고 운영 상태 감지</h2>
              <p>캠페인·광고그룹·소재의 비활성화, 검수 반려, 집행 중단 현황</p>
            </div>
            <span className="ml-pill">총 {AD_OP_STATUS_ITEMS.length}건</span>
          </div>
          <div className="ml-table-scroll">
            <table className="ml-table ml-compact-table">
              <thead>
                <tr>
                  <th>매체</th>
                  <th className="ml-text-left">구분 · 대상명</th>
                  <th style={{ textAlign: 'center' }}>상태</th>
                  <th className="ml-text-left">사유</th>
                </tr>
              </thead>
              <tbody>
                {AD_OP_STATUS_ITEMS.map(op => (
                  <tr key={op.id}>
                    <td>
                      <div className="ml-cell-flex">
                        <MediaLogo media={op.media} size={17} />
                        <span>{op.media}</span>
                      </div>
                    </td>
                    <td className="ml-text-left">
                      <strong>[{op.level}] {op.name}</strong>
                      <small className="ml-sub-block">{op.brand} · {op.detectedAt}</small>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <span className={`ml-mon-badge ${procClass(op.status)}`}>{op.status}</span>
                    </td>
                    <td className="ml-text-left ml-wrap-cell">{op.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="ml-panel">
          <div className="ml-panel-head">
            <div>
              <div className="ml-title-with-chip">
                <h2>전환 추적 이상 감지</h2>
                <span className="ml-demo-chip proposal">추가 제안</span>
              </div>
              <p>유입 대비 전환 급감은 ‘추적 이상 의심’, 독립 이벤트 로그 수집 실패 확인 시 ‘장애 확정’으로 구분합니다.</p>
            </div>
          </div>
          <div className="ml-table-scroll">
            <table className="ml-table ml-compact-table">
              <thead>
                <tr>
                  <th>브랜드 · 매체</th>
                  <th>클릭 / 전환</th>
                  <th className="ml-text-left">독립 이벤트 로그</th>
                  <th style={{ textAlign: 'center' }}>판정</th>
                </tr>
              </thead>
              <tbody>
                {CONVERSION_TRACKING_ITEMS.map(tr => (
                  <tr key={tr.id}>
                    <td>
                      <strong>{tr.brand}</strong>
                      <small className="ml-sub-block">{tr.channel} · {tr.media}</small>
                    </td>
                    <td>
                      <span className="ml-pos-text">{tr.clickDelta}</span> / <span className={tr.convDelta.startsWith('-') ? 'ml-neg-text' : 'ml-pos-text'}>{tr.convDelta}</span>
                    </td>
                    <td className="ml-text-left ml-wrap-cell">
                      <strong>{tr.eventLogStatus}</strong>
                      <small className="ml-sub-block">{tr.detail}</small>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <span className={`ml-mon-badge ${procClass(tr.judgment)}`}>{tr.judgment}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <AiInsightCard
        title="AI 이상 감지 분석 (영향 범위 및 우선 대응)"
        evidence={[
          '[위험 1] 셀렉스몰 META_협력광고 코어프로틴 구매전환수 -79.7%(118건→24건): 독립 이벤트 로그 수신 중단 및 URL 404 오류 동시 확인으로 장애 확정.',
          '[위험 2] 바리스타룰스 카카오모먼트 ROAS -147%p(345%→198%): 최근 14일 내 2회차 반복 발생으로 소재 피로도·입찰 단가 상승 동반.',
          '[수집 지연] 카카오모먼트 API 전환 데이터 2시간 지연 건은 성과 이상 판정을 자동 보류하여 오탐지를 방지했습니다.',
        ]}
        operations={[
          '매일우유 네이버 쇼핑검색은 오전 11시 기준 일 예산 78% 조기 소진(+46.1%)이 감지되었으며, 프로모션 예외 조건이 등록되어 있지 않습니다.',
          '어메이징 오트 META 릴스 및 메디웰 파워링크 확장소재 2건의 검수 반려가 동시 감지되었습니다.',
        ]}
        checks={[
          '1순위: 셀렉스몰 404 랜딩 URL 교체 및 META Pixel/CAPI Purchase 이벤트 정상 수신 검증',
          '2순위: 바리스타룰스 카카오모먼트 비즈보드 신규 소재 투입 및 매일우유 쇼핑검색 시간대별 입찰 가중치 조정 검토',
        ]}
        onAskAi={() => onAskAi('현재 감지된 광고 운영 이상 중 가장 시급한 위험 건과 원인을 요약해줘')}
      />

      <TargetManagerModal
        open={ruleModalOpen}
        onClose={() => setRuleModalOpen(false)}
        title="이상 감지 기준 설정 (오탐지 방지 포함)"
        subtitle="지표별 비교 기준, 최소 집행 규모, 주의·위험 임계치 및 지속 조건을 관리합니다."
        columns={[
          { key: 'metric', label: '감지 지표' },
          { key: 'compareBasis', label: '비교 기준' },
          { key: 'minVolume', label: '최소 규모 (오탐 방지)' },
          { key: 'warn', label: '경고 기준' },
          { key: 'danger', label: '위험 기준' },
        ]}
        items={rules}
        addFields={[
          { key: 'metric', label: '지표', placeholder: '지표명 (예: CPC)' },
          { key: 'warn', label: '경고 기준', placeholder: '경고 임계치 (예: +30%)' },
          { key: 'danger', label: '위험 기준', placeholder: '위험 임계치 (예: +50%)' },
        ]}
        onToggle={id => {
          setRules(prev => prev.map(r => (r.id === id ? { ...r, active: !r.active } : r)));
          onNotify?.('이상 감지 규칙 활성 상태를 변경했습니다.');
        }}
        onDelete={id => {
          setRules(prev => prev.filter(r => r.id !== id));
          onNotify?.('이상 감지 규칙을 삭제했습니다.');
        }}
        onAdd={form => {
          setRules(prev => [
            ...prev,
            {
              id: `ar-${Date.now()}`,
              metric: form.metric.trim(),
              scope: '전체 브랜드·매체',
              compareBasis: '최근 7일 평균',
              minVolume: '일 광고비 30만원 이상',
              warn: form.warn?.trim() || '+25%',
              danger: form.danger?.trim() || '+40%',
              duration: '2시간 지속',
              active: true,
            },
          ]);
          onNotify?.(`'${form.metric.trim()}' 이상 감지 기준을 추가했습니다.`);
        }}
      />

      <ResponseHistoryModal
        open={Boolean(historyTarget)}
        onClose={() => setHistoryTarget(null)}
        title="운영 이상 대응 이력 및 조치 기록"
        targetInfo={historyTarget ? `${historyTarget.brand} · ${historyTarget.media} · ${historyTarget.campaign}` : ''}
        currentStatus={historyTarget?.processStatus}
        history={historyTarget?.history}
        onSaveAction={handleSaveAction}
      />
    </div>
  );
}
