export const MENU_TREE = [
  {
    id: 'report',
    label: '통합 성과 리포트',
    icon: 'assessment',
    groups: [
      {
        id: 'perf-group',
        label: '성과 모니터링 · 진단',
        icon: 'monitoring',
        items: [
          {
            id: 'perf-monitor',
            label: '성과 모니터링',
            icon: 'hub',
            desc: '한화손해보험 캐롯 전사 광고비·보험료 산출·가입전환·계약매출 및 AI 기반 성과 모니터링',
          },
          {
            id: 'period-compare',
            label: '기간 비교 · AI 진단',
            icon: 'compare_arrows',
            desc: '당기 vs 비교기 핵심 지표 증감 분해, 매체·상품별 기여도 및 AI 성과 원인 진단',
          },
          {
            id: 'media-monitor',
            label: '매체별 성과 분석',
            icon: 'perm_media',
            desc: '매체별 예산 소진율, 목표 KPI 달성률 및 매체 믹스 효율 최적화 분석',
          },
          {
            id: 'product-monitor',
            label: '상품별 성과 분석',
            icon: 'shield',
            desc: '퍼마일자동차·해외여행·운전자·여성건강 등 주력 보험 상품별 전환 효율 및 ROAS 분석',
          },
        ],
      },
      {
        id: 'creative-group',
        label: '소재 분석 · 테스트',
        icon: 'palette',
        items: [
          {
            id: 'ad-creative',
            label: '소재 성과 확인 및 비교',
            icon: 'view_carousel',
            desc: '집행 중인 광고 소재의 정량 성과 비교, 10개 지표 상세 확인 및 AI 소재 패턴 분석',
          },
          {
            id: 'ad-ab-test',
            label: '소재 A/B 테스트 비교',
            icon: 'science',
            desc: 'Creative A vs B 1:1 성과·AI 정밀 비교 및 우수 소재 공통점 분석',
          },
        ],
      },
      {
        id: 'ai-chat-group',
        label: 'AI 데이터 챗',
        icon: 'smart_toy',
        single: true,
        items: [
          {
            id: 'ai-chat',
            label: '데이터 챗 · 엑셀 연동',
            icon: 'smart_toy',
            desc: '현재 필터 조건 및 연동 엑셀 시트 기반 AI 데이터 질의응답·시뮬레이션 워크스페이스',
          },
        ],
      },
    ],
  },
  {
    id: 'monitoring',
    label: '시장 · 경쟁사 모니터링',
    icon: 'radar',
    groups: [
      {
        id: 'monitoring-items',
        label: '경쟁사 모니터링',
        icon: 'travel_explore',
        flat: true,
        items: [
          {
            id: 'mon-competitor',
            label: '경쟁사 모니터링',
            icon: 'travel_explore',
            desc: '다이렉트 손해보험 주요 경쟁사의 추정 광고비, 매체 믹스, 소재 소구점 및 프로모션 비교',
          },
        ],
      },
    ],
  },
  {
    id: 'playground',
    label: 'Play Ground',
    icon: 'auto_awesome',
    groups: [
      {
        id: 'playground-items',
        label: 'Play Ground',
        icon: 'auto_awesome',
        flat: true,
        items: [
          {
            id: 'pg-creative-studio',
            label: 'AI 크리에이티브 스튜디오',
            icon: 'auto_awesome',
            desc: '캐롯 브랜드 소재 합성, 다양한 각도, 리스타일, 배경제거, 이미지 확장 및 소재 베리에이션 제작',
          },
          {
            id: 'pg-library',
            label: '에셋 라이브러리',
            icon: 'photo_library',
            desc: '캐롯 전용(carrot)으로 분리 저장된 생성·업로드 광고 소재 에셋을 관리하고 다운로드합니다',
          },
        ],
      },
    ],
  },
];

export const FLAT_MENU_ITEMS = MENU_TREE.flatMap(section =>
  section.groups.flatMap(group =>
    group.items.map(item => ({
      ...item,
      sectionId: section.id,
      sectionLabel: section.label,
      groupId: group.id,
      groupLabel: group.flat || group.single ? null : group.label,
    }))
  )
);

export const BUSINESS_UNITS = ['캐롯 다이렉트', '한화손보 다이렉트'];

export const JOIN_CHANNELS = ['모바일 앱(캐롯)', '모바일 웹(CM)', 'PC 웹(CM)', 'TM 상담연계'];

export const PRODUCT_GROUPS = [
  '퍼마일자동차보험',
  '캐롯 해외여행보험',
  '캐롯 운전자보험',
  '시그니처 여성건강보험',
  '캐롯 펫보험',
  '주택화재·풍수해보험',
];

export const PRODUCT_LINES = [
  '퍼마일 기본형',
  '퍼마일 굿드라이브',
  '해외여행 스마트플랜',
  '운전자 스쿨존안심',
  '시그니처 여성3.0',
  '펫보험 슬개골케어',
  '원데이 자동차보험',
  '주택화재 다이렉트',
];

export const MEDIA_LIST = [
  '네이버파워링크',
  '네이버브랜드검색',
  '네이버GFA',
  'META',
  '카카오모먼트',
  '유튜브',
  '구글검색',
];

export const DEVICE_LIST = ['Mobile', 'PC'];

export const PERIOD_PRESETS = [
  { id: 'mtd', label: '당월 1일~전일 (기본)', start: '2026-11-01', end: '2026-11-30', scale: 1.0 },
  { id: 'yesterday', label: '전일', start: '2026-11-30', end: '2026-11-30', scale: 0.036 },
  { id: 'last7', label: '최근 7일', start: '2026-11-24', end: '2026-11-30', scale: 0.245 },
  { id: 'last30', label: '최근 30일', start: '2026-11-01', end: '2026-11-30', scale: 1.0 },
  { id: 'custom', label: '직접 설정', start: '2026-10-01', end: '2026-11-30', scale: 1.92 },
];

export const COMPARE_PRESETS = [
  { id: 'yoy', label: '전년 동기간 (기본)', short: '전년 동기', factor: 1.0 },
  { id: 'prev_days', label: '직전 동일 일수', short: '직전 기간', factor: 0.96 },
  { id: 'mom', label: '전월 동기간', short: '전월 동기', factor: 0.94 },
  { id: 'custom', label: '직접 설정', short: '비교 기간', factor: 0.98 },
  { id: 'none', label: '비교 안 함', short: '비교 안 함', factor: 0 },
];

export const DIMENSION_OPTIONS = [
  { id: 'business', label: '사업 구분' },
  { id: 'productGroup', label: '보험 상품군' },
  { id: 'productLine', label: '세부 플랜' },
  { id: 'channel', label: '가입 채널' },
  { id: 'media', label: '매체' },
];

export const PRODUCT_CI_META = {
  퍼마일자동차보험: {
    eng: 'PERMILE AUTO',
    sub: '탄 만큼만 내는 합리적 자동차보험',
    bg: '#FF5A1F',
    accent: '#FF8A5B',
    text: '#FFFFFF',
    tag: 'FLAGSHIP AUTO',
  },
  '캐롯 해외여행보험': {
    eng: 'CARROT TRAVEL',
    sub: '출국 직전 1분 가입 · 안전귀국 축하 포인트',
    bg: '#0284C7',
    accent: '#38BDF8',
    text: '#FFFFFF',
    tag: 'TRAVEL CARE',
  },
  '캐롯 운전자보험': {
    eng: 'DRIVER SAFE',
    sub: '스쿨존·중과실 변호사선임비용 집중 보장',
    bg: '#1E293B',
    accent: '#64748B',
    text: '#FFFFFF',
    tag: 'DRIVER PLUS',
  },
  '시그니처 여성건강보험': {
    eng: 'SIGNATURE WOMEN',
    sub: '한화손보 여성 특화 암·출산·난임 보장',
    bg: '#BE185D',
    accent: '#F472B6',
    text: '#FFFFFF',
    tag: 'HANWHA SIGNATURE',
  },
  '캐롯 펫보험': {
    eng: 'PET CARE',
    sub: '슬개골·피부·치과 치료비 실손 보장',
    bg: '#0D9488',
    accent: '#2DD4BF',
    text: '#FFFFFF',
    tag: 'PET HEALTH',
  },
  '주택화재·풍수해보험': {
    eng: 'HOME SHIELD',
    sub: '화재·누수·가전제품 수리비용 다이렉트',
    bg: '#4F46E5',
    accent: '#818CF8',
    text: '#FFFFFF',
    tag: 'HOME DIRECT',
  },
};

export const CHART_PALETTE = [
  '#FF5A1F',
  '#1E293B',
  '#0D9488',
  '#2563EB',
  '#D97706',
  '#BE185D',
  '#4F46E5',
  '#0284C7',
  '#15803D',
  '#94A3B8',
];
