// 페이지별 모바일 미리보기(Open Graph / Twitter Card) 메타데이터
// 도메인 변경 시 .env의 VITE_SITE_URL 한 줄만 수정 후 npm run build 실행

export const DEFAULT_SITE_URL = 'https://blueorange-c4d1f.web.app';

export const PAGE_META = {
  '/': {
    title: '블루오렌지 AI 대시보드',
    description: '블루오렌지 커뮤니케이션즈 AI 마케팅 성과 분석 및 통합 리포트 플랫폼',
    image: '/og/blueorange-default.png',
  },
  '/carrot': {
    title: '한화손해보험 캐롯 통합 리포트 | 블루오렌지 대시보드',
    description: '성과 모니터링 · AI 성과 분석 · 기간 비교 진단 · 데이터 챗/엑셀 연동 · 경쟁사 모니터링 · 소재 A/B 테스트 비교',
    image: '/images/carrot/creatives/crt01-permile-car.png',
  },
  '/maeil': {
    title: '매일유업 × 셀렉스 통합 리포트 | 블루오렌지 대시보드',
    description: '매일유업·셀렉스 광고 성과 분석, 실매출 현황, 경쟁사 모니터링 및 AI 데이터 챗 통합 리포트',
    image: '/images/maeil/creatives/cr01-selex-core.jpg',
  },
  '/hanssem': {
    title: '한샘 리하우스 대시보드 | 블루오렌지 대시보드',
    description: '한샘 리하우스 매체별 성과 트렌드, 기간 비교, 소재 인사이트 및 AI 데이터 챗 대시보드',
    image: '/og/blueorange-default.png',
  },
  '/hanssem_hf': {
    title: '한샘 홈퍼니싱 대시보드 | 블루오렌지 대시보드',
    description: '한샘 홈퍼니싱 통합 성과 분석, 소재 A/B 테스트 비교 및 AI 데이터 챗 대시보드',
    image: '/og/blueorange-default.png',
  },
  '/heungkuk': {
    title: '흥국화재 통합 대시보드 | 블루오렌지 대시보드',
    description: '흥국화재 디지털 마케팅 성과 모니터링 및 매체별 효율 분석 리포트',
    image: '/og/blueorange-default.png',
  },
  '/samsungfire': {
    title: '삼성화재 대시보드 | 블루오렌지 대시보드',
    description: '삼성화재 다이렉트 마케팅 성과 분석 및 인사이트 리포트',
    image: '/brands/samsungfire/samsungfire.png',
  },
  '/imweb': {
    title: '아임웹 대시보드 | 블루오렌지 대시보드',
    description: '아임웹 마케팅 성과 모니터링 및 크리에이티브 분석 대시보드',
    image: '/og/blueorange-default.png',
  },
  '/atria': {
    title: 'Atria 대시보드 | 블루오렌지 대시보드',
    description: 'Atria 브랜드 통합 마케팅 리포트 대시보드',
    image: '/og/blueorange-default.png',
  },
  '/playground': {
    title: 'Play Ground | 블루오렌지 대시보드',
    description: '블루오렌지 AI 크리에이티브 스튜디오 및 에셋 라이브러리',
    image: '/og/blueorange-default.png',
  },
};
