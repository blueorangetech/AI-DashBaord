import { useState } from 'react';
import { COMPETITOR_CI_META, MONITORING_COLLECTION_META } from '../data/monitoringData';

export function CollectionStatusStrip() {
  return (
    <div className="cr-status-strip">
      <div className="cr-status-left">
        <span className="cr-live-dot" aria-hidden="true" />
        <strong>데이터 수집 정상</strong>
        <span className="cr-status-sep">·</span>
        <span>최근 수집: {MONITORING_COLLECTION_META.lastCollectedAt}</span>
        <span className="cr-status-sep">·</span>
        <span>{MONITORING_COLLECTION_META.cadence}</span>
      </div>
      <div className="cr-status-right">
        <span>{MONITORING_COLLECTION_META.sources}</span>
      </div>
    </div>
  );
}

export function CompetitorCiVisual({ competitor, brand, badge, tags = [], image, alt }) {
  const [imgFailed, setImgFailed] = useState(false);
  const meta = COMPETITOR_CI_META[competitor] || {
    bg: '#334155',
    accent: '#64748B',
    tag: 'COMPETITOR',
  };

  if (image && !imgFailed) {
    return (
      <div className="cr-ci-visual has-photo compact">
        <img
          src={image}
          alt={alt || `${competitor} ${brand} 광고 소재`}
          className="cr-ci-photo-img"
          loading="lazy"
          onError={() => setImgFailed(true)}
        />
        <div className="cr-ci-photo-scrim" aria-hidden="true" />
        <div className="cr-ci-top">
          <span className="cr-ci-tag" style={{ background: `${meta.bg}e0` }}>{competitor}</span>
          {badge && <span className="cr-ci-format">{badge}</span>}
        </div>
        {tags.length > 0 && (
          <div className="cr-ci-tags">
            {tags.slice(0, 3).map(t => (
              <span key={t}>{t}</span>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className="cr-ci-visual compact"
      style={{
        background: `linear-gradient(135deg, ${meta.bg} 0%, ${meta.accent} 100%)`,
        color: '#FFFFFF',
      }}
    >
      <div className="cr-ci-top">
        <span className="cr-ci-tag">{meta.tag}</span>
        {badge && <span className="cr-ci-format">{badge}</span>}
      </div>
      <div className="cr-ci-center">
        <span className="cr-ci-eng">{competitor}</span>
        <strong>{brand}</strong>
      </div>
      {tags.length > 0 && (
        <div className="cr-ci-tags">
          {tags.slice(0, 3).map(t => (
            <span key={t}>{t}</span>
          ))}
        </div>
      )}
    </div>
  );
}

export function TargetManagerModal({
  open,
  onClose,
  title,
  subtitle,
  items,
  onToggle,
  onDelete,
  onAdd,
}) {
  const [form, setForm] = useState({ competitor: '', brands: '', category: '' });

  if (!open) return null;

  const handleSubmit = e => {
    e.preventDefault();
    if (!form.competitor.trim()) return;
    onAdd(form);
    setForm({ competitor: '', brands: '', category: '' });
  };

  return (
    <div className="cr-modal-backdrop" onClick={onClose}>
      <div className="cr-modal" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={title}>
        <div className="cr-modal-head">
          <div>
            <h3>{title}</h3>
            <p>{subtitle}</p>
          </div>
          <button type="button" className="cr-drawer-close" onClick={onClose} aria-label="닫기">×</button>
        </div>

        <form className="cr-modal-form" onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="경쟁사명 (예: 메리츠화재 다이렉트)"
            value={form.competitor}
            onChange={e => setForm(prev => ({ ...prev, competitor: e.target.value }))}
          />
          <input
            type="text"
            placeholder="주요 브랜드 (쉼표 구분)"
            value={form.brands}
            onChange={e => setForm(prev => ({ ...prev, brands: e.target.value }))}
          />
          <input
            type="text"
            placeholder="카테고리 (예: 자동차·펫보험)"
            value={form.category}
            onChange={e => setForm(prev => ({ ...prev, category: e.target.value }))}
          />
          <button type="submit" className="cr-btn-primary">추가</button>
        </form>

        <div className="cr-table-scroll">
          <table className="cr-table cr-compact-table">
            <thead>
              <tr>
                <th className="cr-text-left">경쟁사</th>
                <th className="cr-text-left">모니터링 브랜드</th>
                <th className="cr-text-left">카테고리</th>
                <th>상태</th>
                <th>관리</th>
              </tr>
            </thead>
            <tbody>
              {items.map(item => (
                <tr key={item.id}>
                  <td className="cr-text-left"><strong>{item.competitor}</strong></td>
                  <td className="cr-text-left">{Array.isArray(item.brands) ? item.brands.join(', ') : item.brands}</td>
                  <td className="cr-text-left">{item.category}</td>
                  <td>
                    <button
                      type="button"
                      className={`cr-state-toggle${item.active ? ' active' : ''}`}
                      onClick={() => onToggle(item.id)}
                    >
                      {item.active ? '활성' : '중지'}
                    </button>
                  </td>
                  <td>
                    <button type="button" className="cr-btn-text-danger" onClick={() => onDelete(item.id)}>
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
  );
}
