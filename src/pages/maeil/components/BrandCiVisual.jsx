import { useState } from 'react';
import { BRAND_CI_META } from '../data/constants';

export function BrandBadge({ brand, size = 24 }) {
  const meta = BRAND_CI_META[brand] || BRAND_CI_META['매일'];
  const short = brand === '미분류(미등록 브랜드)' ? '미' : brand.slice(0, 2);
  return (
    <span
      className="ml-brand-badge"
      style={{
        width: size,
        height: size,
        background: meta.bg,
        color: meta.text,
        fontSize: size <= 24 ? 10 : 12,
      }}
      aria-hidden="true"
    >
      {short}
    </span>
  );
}

// 공식 광고 소재 이미지 렌더링 (이미지 미지정·로드 실패 시 브랜드 CI 폴백)
export default function BrandCiVisual({
  brand,
  brandLine,
  format,
  tags = [],
  image,
  alt,
  compact = false,
  cleanPhoto = false,
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const meta = BRAND_CI_META[brand] || BRAND_CI_META['매일'];
  const lineLabel = brandLine && brandLine !== '미분류(미등록 브랜드)' ? brandLine : brand;
  const showPhoto = Boolean(image) && !imgFailed;

  if (showPhoto) {
    return (
      <div className={`ml-ci-visual has-photo${compact ? ' compact' : ''}${cleanPhoto ? ' clean' : ''}`}>
        <img
          src={image}
          alt={alt || `${lineLabel} 광고 소재`}
          className="ml-ci-photo-img"
          loading="lazy"
          onError={() => setImgFailed(true)}
        />
        {!cleanPhoto && (
          <>
            <div className="ml-ci-photo-scrim" aria-hidden="true" />
            <div className="ml-ci-top">
              <span className="ml-ci-tag" style={{ background: `${meta.bg}d9` }}>{lineLabel}</span>
              {format && <span className="ml-ci-format">{format}</span>}
            </div>
            {tags.length > 0 && (
              <div className="ml-ci-bottom">
                <div className="ml-ci-tags">
                  {tags.slice(0, compact ? 2 : 3).map(t => (
                    <span key={t}>{t}</span>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    );
  }

  return (
    <div
      className={`ml-ci-visual${compact ? ' compact' : ''}`}
      style={{
        background: `linear-gradient(135deg, ${meta.bg} 0%, ${meta.bg}ee 58%, ${meta.accent} 140%)`,
        color: meta.text,
      }}
      role="img"
      aria-label={`${brand} 브랜드 CI 소재`}
    >
      <div className="ml-ci-pattern" aria-hidden="true" />
      <div className="ml-ci-top">
        <span className="ml-ci-tag">{meta.tag}</span>
        {format && <span className="ml-ci-format">{format}</span>}
      </div>

      <div className="ml-ci-center">
        <div className="ml-ci-emblem" style={{ borderColor: `${meta.accent}99` }}>
          <span>{meta.eng}</span>
        </div>
        <strong className="ml-ci-ko">{lineLabel}</strong>
        {!compact && <small className="ml-ci-sub">{meta.sub}</small>}
      </div>

      <div className="ml-ci-bottom">
        {tags.length > 0 ? (
          <div className="ml-ci-tags">
            {tags.slice(0, compact ? 2 : 3).map(t => (
              <span key={t}>{t}</span>
            ))}
          </div>
        ) : (
          <span className="ml-ci-placeholder-note">BRAND CI PREVIEW</span>
        )}
      </div>
    </div>
  );
}
