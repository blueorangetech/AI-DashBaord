import { useEffect, useState } from 'react';
import { PRODUCT_CI_META } from '../data/constants';

export function ProductBadge({ productGroup }) {
  const meta = PRODUCT_CI_META[productGroup] || { bg: '#475569', text: '#fff' };
  return (
    <span
      className="cr-product-badge"
      style={{ background: meta.bg, color: meta.text }}
    >
      {productGroup}
    </span>
  );
}

// 실제 광고 소재 이미지 렌더링 (이미지 미지정·로드 실패 시 브랜드 CI 폴백)
export default function BrandCiVisual({
  productGroup,
  productLine,
  format,
  tags = [],
  image,
  alt,
  compact = false,
  variantBadge = '',
}) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [image]);

  const meta = PRODUCT_CI_META[productGroup] || {
    eng: 'HANWHA CARROT',
    sub: '한화손해보험 × 캐롯 다이렉트',
    bg: '#FF5A1F',
    accent: '#FF8A5B',
    text: '#FFFFFF',
    tag: 'DIRECT',
  };

  const showPhoto = Boolean(image) && !imgFailed;

  if (showPhoto) {
    return (
      <div className={`cr-ci-visual has-photo${compact ? ' compact' : ''}`}>
        <img
          src={image}
          alt={alt || `${productLine || productGroup} 광고 소재`}
          className="cr-ci-photo-img"
          loading="lazy"
          onError={() => setImgFailed(true)}
        />
        <div className="cr-ci-photo-scrim" aria-hidden="true" />
        <div className="cr-ci-top">
          <span className="cr-ci-tag" style={{ background: `${meta.bg}e0` }}>
            {productLine || productGroup}
          </span>
          <div className="cr-ci-top-right">
            {variantBadge && <span className="cr-ci-variant">{variantBadge}</span>}
            {format && <span className="cr-ci-format">{format}</span>}
          </div>
        </div>
        {tags.length > 0 && (
          <div className="cr-ci-tags">
            {tags.slice(0, compact ? 2 : 3).map(t => (
              <span key={t}>{t}</span>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={`cr-ci-visual${compact ? ' compact' : ''}`}
      style={{
        background: `linear-gradient(135deg, ${meta.bg} 0%, ${meta.accent} 100%)`,
        color: meta.text,
      }}
    >
      <div className="cr-ci-top">
        <span className="cr-ci-tag">{meta.tag}</span>
        <div className="cr-ci-top-right">
          {variantBadge && <span className="cr-ci-variant">{variantBadge}</span>}
          {format && <span className="cr-ci-format">{format}</span>}
        </div>
      </div>

      <div className="cr-ci-center">
        <span className="cr-ci-eng">{meta.eng}</span>
        <strong>{productLine || productGroup}</strong>
        <small>{meta.sub}</small>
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
