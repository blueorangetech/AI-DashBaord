import { useState } from 'react';
import { COMPETITOR_CI_META, INITIAL_COLLECTION_STATUS } from '../data/monitoringData';

// 공통 수집 상태 바 (통합리포트·모니터링 공유)
export function CollectionStatusStrip({ onOpenAnomaly }) {
  const delayed = INITIAL_COLLECTION_STATUS.filter(s => s.state !== '정상');
  return (
    <section className="ml-sync-strip" aria-label="데이터 수집 상태">
      <div className="ml-sync-left">
        <span className={`ml-sync-dot ${delayed.length ? 'warn' : 'ok'}`} />
        <strong>데이터 수집 상태</strong>
        <span className="ml-sync-summary">
          {delayed.length
            ? `${INITIAL_COLLECTION_STATUS.length}개 출처 중 ${delayed.length}건 지연 (${delayed.map(d => d.source).join(', ')})`
            : `전체 ${INITIAL_COLLECTION_STATUS.length}개 출처 정상 수집 중`}
        </span>
      </div>
      <div className="ml-sync-pills">
        {INITIAL_COLLECTION_STATUS.map(item => (
          <span
            key={item.id}
            className={`ml-sync-pill ${item.state === '정상' ? 'ok' : 'warn'}`}
            title={`${item.source} · 마지막 동기화 ${item.lastSync} · ${item.detail}`}
          >
            {item.source.split(' ')[0]} · {item.state}
          </span>
        ))}
        {delayed.length > 0 && onOpenAnomaly && (
          <button type="button" className="ml-sync-link" onClick={onOpenAnomaly}>
            운영 이상 확인 ↗
          </button>
        )}
      </div>
    </section>
  );
}

// 경쟁사 공식 광고 소재 이미지 렌더링 (이미지 미지정·로드 실패 시 브랜드 CI 폴백)
export function CompetitorCiVisual({ competitor, brand, badge, tags = [], image, alt }) {
  const [imgFailed, setImgFailed] = useState(false);
  const meta = COMPETITOR_CI_META[competitor] || COMPETITOR_CI_META['매일유업'];
  const showPhoto = Boolean(image) && !imgFailed;

  if (showPhoto) {
    return (
      <div className="ml-ci-visual compact has-photo">
        <img
          src={image}
          alt={alt || `${competitor} ${brand} 광고 소재`}
          className="ml-ci-photo-img"
          loading="lazy"
          onError={() => setImgFailed(true)}
        />
        <div className="ml-ci-photo-scrim" aria-hidden="true" />
        <div className="ml-ci-top">
          <span className="ml-ci-tag" style={{ background: `${meta.bg}d9` }}>{competitor}</span>
          {badge && <span className="ml-ci-format">{badge}</span>}
        </div>
        <div className="ml-ci-bottom">
          <div className="ml-ci-tags">
            {tags.slice(0, 3).map(t => <span key={t}>{t}</span>)}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="ml-ci-visual compact"
      style={{
        background: `linear-gradient(135deg, ${meta.bg} 0%, ${meta.bg}ee 60%, ${meta.accent} 140%)`,
        color: meta.text,
      }}
      role="img"
      aria-label={`${competitor} ${brand} 소재 CI`}
    >
      <div className="ml-ci-pattern" aria-hidden="true" />
      <div className="ml-ci-top">
        <span className="ml-ci-tag">{meta.tag}</span>
        {badge && <span className="ml-ci-format">{badge}</span>}
      </div>
      <div className="ml-ci-center">
        <div className="ml-ci-emblem" style={{ borderColor: `${meta.accent}99` }}>
          <span>{meta.eng}</span>
        </div>
        <strong className="ml-ci-ko">{brand}</strong>
      </div>
      <div className="ml-ci-bottom">
        <div className="ml-ci-tags">
          {tags.slice(0, 3).map(t => <span key={t}>{t}</span>)}
        </div>
      </div>
    </div>
  );
}

// 모니터링 대상 등록·수정·삭제 및 활성/비활성 관리 모달
export function TargetManagerModal({ open, onClose, title, subtitle, columns, items, onToggle, onDelete, onAdd, addFields }) {
  const [form, setForm] = useState({});

  if (!open) return null;

  const handleSubmit = e => {
    e.preventDefault();
    const firstKey = addFields[0]?.key;
    if (!form[firstKey]?.trim()) return;
    onAdd(form);
    setForm({});
  };

  return (
    <div className="ml-modal-backdrop" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <div className="ml-modal" onClick={e => e.stopPropagation()}>
        <div className="ml-modal-head">
          <div>
            <h3>{title}</h3>
            <p>{subtitle}</p>
          </div>
          <button type="button" className="ml-drawer-close" onClick={onClose} aria-label="닫기">×</button>
        </div>

        <form className="ml-modal-add-form" onSubmit={handleSubmit}>
          {addFields.map(field => (
            <input
              key={field.key}
              type="text"
              value={form[field.key] || ''}
              onChange={e => setForm(prev => ({ ...prev, [field.key]: e.target.value }))}
              placeholder={field.placeholder}
              aria-label={field.label}
            />
          ))}
          <button type="submit" className="ml-btn-primary">
            <span className="material-symbols-outlined" aria-hidden="true">add</span>
            등록
          </button>
        </form>

        <div className="ml-modal-body">
          <div className="ml-table-scroll">
            <table className="ml-table ml-compact-table">
              <thead>
                <tr>
                  {columns.map(c => <th key={c.key} className="ml-text-left">{c.label}</th>)}
                  <th style={{ textAlign: 'center' }}>활성 상태</th>
                  <th style={{ textAlign: 'center' }}>관리</th>
                </tr>
              </thead>
              <tbody>
                {items.map(item => (
                  <tr key={item.id}>
                    {columns.map(c => (
                      <td key={c.key} className="ml-text-left">
                        {Array.isArray(item[c.key]) ? item[c.key].join(', ') : item[c.key]}
                      </td>
                    ))}
                    <td style={{ textAlign: 'center' }}>
                      <button
                        type="button"
                        className={`ml-toggle-pill ${item.active ? 'on' : 'off'}`}
                        onClick={() => onToggle(item.id)}
                      >
                        {item.active ? '활성' : '중지'}
                      </button>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <button type="button" className="ml-btn-text-del" onClick={() => onDelete(item.id)}>
                        삭제
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

// 공통 대응 이력 및 조치 기록 모달
export function ResponseHistoryModal({ open, onClose, title, targetInfo, currentStatus, history = [], onSaveAction }) {
  const [owner, setOwner] = useState('김지훈 AE');
  const [status, setStatus] = useState(currentStatus || '대응중');
  const [memo, setMemo] = useState('');

  if (!open) return null;

  const handleSave = e => {
    e.preventDefault();
    if (!memo.trim()) return;
    onSaveAction({ owner, status, memo: memo.trim() });
    setMemo('');
  };

  return (
    <div className="ml-modal-backdrop" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <div className="ml-modal" onClick={e => e.stopPropagation()}>
        <div className="ml-modal-head">
          <div>
            <h3>{title}</h3>
            <p>{targetInfo}</p>
          </div>
          <button type="button" className="ml-drawer-close" onClick={onClose} aria-label="닫기">×</button>
        </div>

        <form className="ml-action-form" onSubmit={handleSave}>
          <div className="ml-action-form-row">
            <label>
              <span>담당자</span>
              <input type="text" value={owner} onChange={e => setOwner(e.target.value)} />
            </label>
            <label>
              <span>처리 상태</span>
              <select value={status} onChange={e => setStatus(e.target.value)}>
                <option value="미처리">미처리</option>
                <option value="대응중">대응중</option>
                <option value="처리완료">처리완료 (정상화)</option>
              </select>
            </label>
          </div>
          <label className="ml-action-memo">
            <span>조치 메모</span>
            <textarea
              rows={2}
              value={memo}
              onChange={e => setMemo(e.target.value)}
              placeholder="조치 내역, 원인 확인 결과 또는 정상화 시각 메모를 입력하세요..."
            />
          </label>
          <div className="ml-action-form-foot">
            <span className="ml-action-hint">저장 시 담당자 알림 및 해당 메뉴 대응 이력에 즉시 반영됩니다. (광고 자동 중지 미실행)</span>
            <button type="submit" className="ml-btn-primary" disabled={!memo.trim()}>조치 기록 저장</button>
          </div>
        </form>

        <div className="ml-modal-body">
          <h4 className="ml-history-heading">대응 이력 ({history.length}건)</h4>
          <ul className="ml-history-timeline">
            {history.map((h, i) => (
              <li key={i}>
                <div className="ml-history-top">
                  <span className={`ml-status-badge ${h.status === '처리완료' ? 'done' : h.status === '대응중' ? 'ing' : 'todo'}`}>
                    {h.status}
                  </span>
                  <strong>{h.owner}</strong>
                  <small>{h.time}</small>
                </div>
                <p>{h.memo}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
