export const MENU_TREE = [
  {
    id: 'report',
    label: '통합 리포트',
    icon: 'assessment',
    groups: [
      {
        id: 'ad-performance',
        label: '광고 성과 분석',
        icon: 'campaign',
        items: [
          {
            id: 'ad-integrated',
            label: '통합 광고 성과',
            icon: 'hub',
            desc: '월별 광고비·매체 보고 광고매출·ROAS의 전년 동기 차이 및 증감액 상위 항목 조회',
          },
          {
            id: 'ad-brand',
            label: '브랜드별 성과',
            icon: 'workspace_premium',
            desc: '브랜드 및 브랜드라인별 광고 성과 변화와 세부 운영 효율 분석',
          },
          {
            id: 'ad-channel',
            label: '채널별 분석',
            icon: 'storefront',
            desc: '자사몰 및 스토어 대상 광고 운영 현황과 판매채널별 광고 효율 분석',
          },
          {
            id: 'ad-media',
            label: '매체별 분석',
            icon: 'perm_media',
            desc: '광고 매체별 운영 현황 및 효율 분석을 통한 매체 믹스 최적화 지원',
          },
          {
            id: 'ad-product',
            label: '상품별 분석',
            icon: 'inventory_2',
            desc: '상품 및 카테고리 단위의 광고 성과 분석을 통한 주력 상품 및 성장 가능 상품 발굴',
          },
          {
            id: 'ad-creative',
            label: '광고 소재 분석',
            icon: 'palette',
            desc: '실제 광고 소재의 정량적 성과와 정성적 특성을 결합한 소재 전략 분석',
          },
        ],
      },
      {
        id: 'sales-analysis',
        label: '실 매출 분석',
        icon: 'payments',
        items: [
          {
            id: 'sales-integrated',
            label: '통합 매출 현황',
            icon: 'monitoring',
            desc: '매일유업·셀렉스의 목표 달성률과 네이버 스토어·자사몰 실매출 비교',
          },
          {
            id: 'sales-consumer',
            label: '소비자 분석',
            icon: 'groups',
            desc: '자사몰·네이버 스토어별 신규·기존 구매자의 규모와 실매출, 재구매율 및 교차구매 현황 확인',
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
            label: 'AI 데이터 챗',
            icon: 'smart_toy',
            desc: '지난 대화 목록 조회 및 현재 조회조건 기반 AI 데이터 질의응답',
          },
        ],
      },
    ],
  },
  {
    id: 'monitoring',
    label: '모니터링',
    icon: 'radar',
    upcoming: true,
    groups: [
      {
        id: 'monitoring-items',
        label: '모니터링',
        icon: 'radar',
        flat: true,
        items: [
          {
            id: 'mon-competitor',
            label: '경쟁사 모니터링',
            icon: 'travel_explore',
            upcoming: true,
            desc: '관측된 경쟁사 소재·소구점 비교 및 광고비·매체 믹스 추이 모니터링',
          },
          {
            id: 'mon-trend',
            label: '상품·검색 트렌드',
            icon: 'trending_up',
            upcoming: true,
            desc: '자사 및 경쟁사의 브랜드·상품·카테고리별 검색 수요와 시장 트렌드 파악',
          },
          {
            id: 'mon-url',
            label: '광고 URL 모니터링',
            icon: 'link',
            upcoming: true,
            desc: '광고 랜딩페이지와 상품 판매 상태 주기 점검으로 비정상 노출 및 광고비 소진 방지',
          },
          {
            id: 'mon-anomaly',
            label: '광고 운영 이상 감지',
            icon: 'notifications_active',
            upcoming: true,
            desc: '광고비·클릭·구매전환·효율 지표를 설정 기준과 비교해 이상 징후 실시간 알림',
          },
        ],
      },
    ],
  },
  {
    id: 'communication',
    label: '커뮤니케이션',
    icon: 'forum',
    upcoming: true,
    groups: [
      {
        id: 'communication-items',
        label: '커뮤니케이션',
        icon: 'forum',
        flat: true,
        items: [
          {
            id: 'comm-board',
            label: '리포트 게시판',
            icon: 'description',
            upcoming: true,
            desc: '월간·주간 정기 리포트 및 캠페인 리뷰 문서 아카이브',
          },
          {
            id: 'comm-work',
            label: '업무 커뮤니케이션',
            icon: 'chat',
            upcoming: true,
            desc: '운영 이슈 공유, 소재 피드백 및 미디어 플랜 협의 게시판',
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

export const BUSINESS_UNITS = ['매일유업', '셀렉스'];

export const SALES_CHANNELS = ['자사몰', '스토어'];

export const CHANNEL_DISPLAY = {
  자사몰: '자사몰 (매일다이렉트·셀렉스몰)',
  스토어: '네이버 스토어',
};

export const BRANDS = [
  '매일',
  '상하',
  '소화가잘되는우유',
  '엔요',
  '아몬드브리즈',
  '어메이징 오트',
  '바리스타룰스',
  '마이카페라떼',
  '썬업',
  '피크닉',
  '앱솔루트',
  '맘마밀',
  '요미요미',
  '메디웰',
  '셀렉스',
  '썬화이버',
  '밀세라',
  '루어팍',
  '알라',
  '페레로로쉐',
  '미분류(미등록 브랜드)',
];

export const BRAND_LINES = [
  '매일우유',
  '매일바이오',
  '매일두유',
  '매일야채',
  '상하목장',
  '상하치즈',
  '상하키친',
  '프로틴',
  '프로핏',
  '명작',
  '궁',
  '센서티브',
  '안심이유식',
  '안심밥상',
  '당솔브',
  '미분류(미등록 브랜드)',
];

export const CATEGORIES = [
  '우유',
  '요거트',
  '요구르트',
  '두유',
  '아몬드음료',
  '오트음료',
  '커피',
  '주스·과채음료',
  '치즈',
  '분유',
  '이유식',
  '유아 간식',
  '성인 영양식',
  '간편식',
  '버터',
  '크림',
  '초콜릿',
  '단백질 분말',
  '단백질 음료',
  '식이섬유',
  '콜라겐',
  '유산균',
  '비타민',
  '미분류(미등록 카테고리)',
];

export const MEDIA_LIST = [
  '네이버파워링크',
  '네이버쇼핑검색',
  '네이버브랜드검색',
  '네이버GFA',
  'META_협력광고',
  'META',
  '카카오모먼트',
  '미분류(미등록 매체)',
];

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
  { id: 'channel', label: '판매채널' },
  { id: 'category', label: '카테고리' },
  { id: 'brand', label: '브랜드' },
  { id: 'brandLine', label: '브랜드라인' },
  { id: 'media', label: '매체' },
];

export const SALES_DIMENSION_OPTIONS = [
  { id: 'business', label: '사업 구분' },
  { id: 'channel', label: '판매채널' },
  { id: 'category', label: '카테고리' },
  { id: 'brand', label: '브랜드' },
  { id: 'brandLine', label: '브랜드라인' },
];

// 매일유업·셀렉스 브랜드 컬러 및 CI 메타데이터
export const BRAND_CI_META = {
  매일: { eng: 'Maeil', sub: '매일우유 · 매일바이오 · 매일두유', bg: '#004EA2', accent: '#3B82F6', text: '#FFFFFF', tag: 'CORE DAIRY' },
  상하: { eng: 'SANGHA', sub: '상하목장 · 상하치즈 · 상하키친', bg: '#1E5631', accent: '#52B788', text: '#FFFFFF', tag: 'ORGANIC FARM' },
  소화가잘되는우유: { eng: 'LACTO-FREE', sub: '유당 0% 편안한 우유', bg: '#0284C7', accent: '#38BDF8', text: '#FFFFFF', tag: 'LACTO-FREE' },
  엔요: { eng: 'ENYO', sub: '온 가족 유산균 발효유', bg: '#D97706', accent: '#FBBF24', text: '#FFFFFF', tag: 'PROBIOTIC' },
  아몬드브리즈: { eng: 'Almond Breeze', sub: '캘리포니아 아몬드 식물성 음료', bg: '#1D4ED8', accent: '#60A5FA', text: '#FFFFFF', tag: 'PLANT-BASED' },
  '어메이징 오트': { eng: 'Amazing OAT', sub: '핀란드산 귀리 100% 오트음료', bg: '#4F46E5', accent: '#818CF8', text: '#FFFFFF', tag: 'OAT DRINK' },
  바리스타룰스: { eng: 'BARISTA RULES', sub: '맞춤 로스팅 프리미엄 RTD 커피', bg: '#2C2420', accent: '#C08457', text: '#FFFFFF', tag: 'RTD COFFEE' },
  마이카페라떼: { eng: 'My Café Latte', sub: '부드러운 밀크 커피 클래식', bg: '#7C4A2D', accent: '#D4A373', text: '#FFFFFF', tag: 'CAFÉ LATTE' },
  썬업: { eng: 'SUNUP', sub: '과일·야채 주스 & 브이플랜', bg: '#EA580C', accent: '#FB923C', text: '#FFFFFF', tag: 'FRUIT & VEG' },
  피크닉: { eng: 'PICNIC', sub: '국민 사과·청포도 주스', bg: '#15803D', accent: '#4ADE80', text: '#FFFFFF', tag: 'CLASSIC JUICE' },
  앱솔루트: { eng: 'ABSOLUTE', sub: '명작 · 궁 · 센서티브 유아식', bg: '#0369A1', accent: '#7DD3FC', text: '#FFFFFF', tag: 'INFANT FORMULA' },
  맘마밀: { eng: 'Mammameal', sub: '안심이유식 · 안심밥상', bg: '#E11D48', accent: '#FB7185', text: '#FFFFFF', tag: 'BABY FOOD' },
  요미요미: { eng: 'YOMIYOMI', sub: '유기농 주스 · 유아 간식', bg: '#CA8A04', accent: '#FACC15', text: '#FFFFFF', tag: 'KIDS SNACK' },
  메디웰: { eng: 'MEDIWELL', sub: '균형영양식 · 케어 뉴트리션', bg: '#0F766E', accent: '#2DD4BF', text: '#FFFFFF', tag: 'CARE NUTRITION' },
  셀렉스: { eng: 'SELEX', sub: '프로틴 · 프로핏 헬스 뉴트리션', bg: '#0D9488', accent: '#2DD4BF', text: '#FFFFFF', tag: 'SELEX HEALTH' },
  썬화이버: { eng: 'SUNFIBER', sub: '당솔브 구아검가수분해물 식이섬유', bg: '#047857', accent: '#34D399', text: '#FFFFFF', tag: 'SELEX FIBER' },
  밀세라: { eng: 'MEALCERA', sub: '이너뷰티 콜라겐·세라마이드', bg: '#BE185D', accent: '#F472B6', text: '#FFFFFF', tag: 'INNER BEAUTY' },
  루어팍: { eng: 'LURPAK', sub: '덴마크 프리미엄 발효 버터', bg: '#1E3A8A', accent: '#93C5FD', text: '#FFFFFF', tag: 'PREMIUM BUTTER' },
  알라: { eng: 'Arla', sub: '덴마크 크림치즈 & 유제품', bg: '#166534', accent: '#86EFAC', text: '#FFFFFF', tag: 'DAIRY CREAM' },
  페레로로쉐: { eng: 'FERRERO ROCHER', sub: '프리미엄 헤이즐넛 초콜릿', bg: '#78350F', accent: '#F59E0B', text: '#FFFFFF', tag: 'CONFECTIONERY' },
  '미분류(미등록 브랜드)': { eng: 'UNASSIGNED', sub: '미등록 브랜드 캠페인', bg: '#475569', accent: '#94A3B8', text: '#FFFFFF', tag: 'UNMAPPED' },
};

export const CHART_PALETTE = [
  '#004EA2',
  '#0D9488',
  '#2563EB',
  '#E67E22',
  '#4F46E5',
  '#15803D',
  '#D9464F',
  '#0284C7',
  '#9333EA',
  '#CA8A04',
  '#94A3B8',
];
