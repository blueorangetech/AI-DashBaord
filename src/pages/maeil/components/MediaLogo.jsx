export default function MediaLogo({ media, size = 20 }) {
  const m = (media || '').toLowerCase();

  if (m.includes('네이버') || m.includes('naver')) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" className="ml-media-icon" aria-hidden="true">
        <rect width="24" height="24" rx="5" fill="#03C75A" />
        <path d="M13.8 6.5H18V17.5H13.8L10.2 11.8V17.5H6V6.5H10.2L13.8 12.2V6.5Z" fill="#FFFFFF" />
      </svg>
    );
  }

  if (m.includes('meta') || m.includes('메타')) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" className="ml-media-icon" aria-hidden="true">
        <rect width="24" height="24" rx="5" fill="#0081FB" />
        <path
          fill="#FFFFFF"
          d="M16.6 8.2c-1.3 0-2.3.8-2.9 1.8-.7-1.1-1.7-1.8-2.9-1.8-2.2 0-3.8 2-3.8 4.5 0 2.4 1.5 4.3 3.6 4.3 1.3 0 2.4-.7 3.1-1.8.7 1.1 1.8 1.8 3.1 1.8 2.1 0 3.6-1.9 3.6-4.3 0-2.5-1.6-4.5-3.8-4.5zm-5.7 6.7c-1.2 0-2.1-1.1-2.1-2.6 0-1.5.9-2.6 2.1-2.6 1.1 0 1.9.9 2.3 2.3-.4 1.6-1.2 2.9-2.3 2.9zm5.7 0c-1.1 0-1.9-1.3-2.3-2.9.4-1.4 1.2-2.3 2.3-2.3 1.2 0 2.1 1.1 2.1 2.6 0 1.5-.9 2.6-2.1 2.6z"
        />
      </svg>
    );
  }

  if (m.includes('카카오') || m.includes('kakao')) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" className="ml-media-icon" aria-hidden="true">
        <rect width="24" height="24" rx="5" fill="#FEE500" />
        <path
          fill="#3C1E1E"
          d="M12 6C8.1 6 5 8.4 5 11.4c0 1.9 1.3 3.6 3.2 4.5l-.8 2.9c-.1.2.2.4.4.3l3.4-2.2c.3 0 .5.1.8.1 3.9 0 7-2.4 7-5.6S15.9 6 12 6z"
        />
      </svg>
    );
  }

  return (
    <span
      className="ml-media-icon ml-media-fallback"
      style={{ width: size, height: size, fontSize: Math.max(10, size - 9) }}
      aria-hidden="true"
    >
      {(media || '미').slice(0, 1)}
    </span>
  );
}
