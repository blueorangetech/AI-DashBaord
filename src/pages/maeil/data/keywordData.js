// 매일유업 × 셀렉스 검색어별 분석 제안용 샘플 데이터
// - 당기/비교기: 글로벌 조회기간·비교기간 필터 연동
// - recent14 / prior14: 조회 종료일 기준 최근 14일 vs 직전 14일 고정 비교 (추세·AI 점검용)
// - daily14Weights: 최근 14일 일별 추이선 생성용 가중치

export const KEYWORD_INSPECTION_META = {
  expand: {
    id: 'expand',
    label: '확대 검토',
    tone: 'positive',
    criteria: '두 기간 모두 목표 ROAS 달성 · 특정 하루 집중 없이 구매 꾸준함',
    defaultAction: '예산 소진·노출순위 확인 후 추가 유입 기회 검토',
  },
  exposure: {
    id: 'exposure',
    label: '노출 점검',
    tone: 'warning',
    criteria: '노출수 감소 · 평균 노출순위 하락 동반 여부 확인',
    defaultAction: '입찰가·예산 소진·노출 제한 확인. 순위 유지 시 검색 수요 확인',
  },
  creative: {
    id: 'creative',
    label: '소재 점검',
    tone: 'warning',
    criteria: '유사한 기기·지면 구성과 노출순위에서 CTR 하락',
    defaultAction: '검색 의도와 제목·이미지·혜택 문구의 일치 여부 확인',
  },
  price: {
    id: 'price',
    label: '상품·가격 경쟁력 점검',
    tone: 'danger',
    criteria: 'CTR은 유지되나 CVR 하락 (가격 경쟁력은 점검 가설로 표시)',
    defaultAction: '실구매가·배송비·쿠폰·옵션 품절·랜딩 변경 확인',
  },
  bid: {
    id: 'bid',
    label: '입찰·경쟁 점검',
    tone: 'danger',
    criteria: 'CVR은 유지되나 CPC와 CPA 상승',
    defaultAction: '입찰 변경 이력과 클릭 단가 상승 구간 확인',
  },
  watch: {
    id: 'watch',
    label: '관찰 중',
    tone: 'neutral',
    criteria: '클릭·구매 규모 부족, 특정 하루 변동 집중, 비교 자료 부족 또는 분모 0 지표',
    defaultAction: '표본 확보 및 3~5일 추세 누적 후 재판정',
  },
};

export const KEYWORD_RECORDS = [
  {
    id: 'kw01',
    business: '셀렉스', channel: '스토어', brand: '셀렉스', brandLine: '프로틴', category: '단백질 분말',
    media: '네이버쇼핑검색', query: '셀렉스 코어프로틴 3캔', registeredKeyword: null,
    spend: 18400000, impressions: 1860000, clicks: 48360, conversions: 2480, adRevenue: 118400000,
    prevRatio: { spend: 0.86, impressions: 0.88, clicks: 0.84, conversions: 0.79, adRevenue: 0.77 },
    recent14: { spend: 9200000, impressions: 940000, clicks: 24600, conversions: 1290, adRevenue: 61800000, avgRank: 1.4 },
    prior14: { spend: 7900000, impressions: 830000, clicks: 20400, conversions: 1010, adRevenue: 47200000, avgRank: 1.6 },
    dailyPattern: [0.88, 0.91, 0.94, 0.92, 0.96, 1.02, 1.04, 0.98, 1.03, 1.06, 1.08, 1.05, 1.11, 1.02],
    concentratedDay: false,
  },
  {
    id: 'kw02',
    business: '셀렉스', channel: '스토어', brand: '셀렉스', brandLine: '프로핏', category: '단백질 음료',
    media: '네이버파워링크', query: '셀렉스 프로핏 초코 18팩', registeredKeyword: '셀렉스프로핏',
    spend: 15200000, impressions: 1620000, clicks: 43740, conversions: 2140, adRevenue: 92400000,
    prevRatio: { spend: 0.84, impressions: 0.87, clicks: 0.82, conversions: 0.76, adRevenue: 0.74 },
    recent14: { spend: 7600000, impressions: 820000, clicks: 22100, conversions: 1110, adRevenue: 48600000, avgRank: 1.3 },
    prior14: { spend: 6700000, impressions: 740000, clicks: 18900, conversions: 890, adRevenue: 37800000, avgRank: 1.5 },
    dailyPattern: [0.86, 0.90, 0.95, 0.97, 0.99, 1.03, 1.01, 1.02, 1.05, 1.04, 1.07, 1.06, 1.04, 1.01],
    concentratedDay: false,
  },
  {
    id: 'kw03',
    business: '매일유업', channel: '스토어', brand: '상하', brandLine: '상하목장', category: '우유',
    media: '네이버브랜드검색', query: '상하목장 유기농 멸균우유 125ml', registeredKeyword: '상하목장우유',
    spend: 14600000, impressions: 1420000, clicks: 45440, conversions: 2680, adRevenue: 96200000,
    prevRatio: { spend: 0.91, impressions: 0.93, clicks: 0.89, conversions: 0.86, adRevenue: 0.84 },
    recent14: { spend: 7300000, impressions: 715000, clicks: 22900, conversions: 1380, adRevenue: 49800000, avgRank: 1.0 },
    prior14: { spend: 6800000, impressions: 670000, clicks: 20500, conversions: 1190, adRevenue: 41600000, avgRank: 1.0 },
    dailyPattern: [0.92, 0.95, 0.96, 0.94, 1.01, 1.04, 1.02, 0.99, 1.03, 1.05, 1.03, 1.04, 1.02, 1.00],
    concentratedDay: false,
  },
  {
    id: 'kw04',
    business: '매일유업', channel: '스토어', brand: '매일', brandLine: '매일우유', category: '우유',
    media: '네이버쇼핑검색', query: '매일우유 멸균 200ml 24팩', registeredKeyword: null,
    spend: 16800000, impressions: 2280000, clicks: 47880, conversions: 2420, adRevenue: 84600000,
    prevRatio: { spend: 0.90, impressions: 0.92, clicks: 0.89, conversions: 0.87, adRevenue: 0.85 },
    recent14: { spend: 8400000, impressions: 1160000, clicks: 24200, conversions: 1240, adRevenue: 43800000, avgRank: 1.8 },
    prior14: { spend: 7800000, impressions: 1050000, clicks: 21400, conversions: 1080, adRevenue: 37400000, avgRank: 2.0 },
    dailyPattern: [0.91, 0.94, 0.97, 0.95, 1.00, 1.05, 1.03, 0.98, 1.02, 1.04, 1.03, 1.02, 1.05, 1.01],
    concentratedDay: false,
  },
  {
    id: 'kw05',
    business: '셀렉스', channel: '스토어', brand: '썬화이버', brandLine: '당솔브', category: '식이섬유',
    media: '네이버브랜드검색', query: '썬화이버 당솔브 식이섬유', registeredKeyword: '썬화이버당솔브',
    spend: 12400000, impressions: 1180000, clicks: 34220, conversions: 1680, adRevenue: 78900000,
    prevRatio: { spend: 0.74, impressions: 0.78, clicks: 0.71, conversions: 0.66, adRevenue: 0.63 },
    recent14: { spend: 6300000, impressions: 610000, clicks: 17900, conversions: 890, adRevenue: 42100000, avgRank: 1.0 },
    prior14: { spend: 5100000, impressions: 500000, clicks: 13800, conversions: 640, adRevenue: 29800000, avgRank: 1.1 },
    dailyPattern: [0.80, 0.84, 0.88, 0.91, 0.95, 0.99, 1.02, 1.05, 1.08, 1.10, 1.12, 1.09, 1.10, 1.07],
    concentratedDay: false,
  },
  {
    id: 'kw06',
    business: '매일유업', channel: '스토어', brand: '소화가잘되는우유', brandLine: '미분류(미등록 브랜드)', category: '우유',
    media: '네이버파워링크', query: '락토프리 멸균우유 추천', registeredKeyword: '락토프리우유',
    spend: 13600000, impressions: 1740000, clicks: 41760, conversions: 2120, adRevenue: 74200000,
    prevRatio: { spend: 0.88, impressions: 0.90, clicks: 0.86, conversions: 0.84, adRevenue: 0.82 },
    recent14: { spend: 6800000, impressions: 880000, clicks: 21100, conversions: 1090, adRevenue: 38200000, avgRank: 1.7 },
    prior14: { spend: 6200000, impressions: 810000, clicks: 18800, conversions: 940, adRevenue: 32600000, avgRank: 1.9 },
    dailyPattern: [0.93, 0.95, 0.97, 0.96, 1.00, 1.02, 1.01, 1.01, 1.04, 1.03, 1.02, 1.03, 1.02, 1.01],
    concentratedDay: false,
  },
  {
    id: 'kw07',
    business: '매일유업', channel: '자사몰', brand: '앱솔루트', brandLine: '명작', category: '분유',
    media: '네이버파워링크', query: '앱솔루트 명작 2단계 3캔', registeredKeyword: '앱솔루트명작',
    spend: 11800000, impressions: 1040000, clicks: 28080, conversions: 1120, adRevenue: 69400000,
    prevRatio: { spend: 0.95, impressions: 0.97, clicks: 0.94, conversions: 0.92, adRevenue: 0.90 },
    recent14: { spend: 5900000, impressions: 520000, clicks: 14100, conversions: 575, adRevenue: 35600000, avgRank: 1.2 },
    prior14: { spend: 5600000, impressions: 495000, clicks: 13200, conversions: 525, adRevenue: 31800000, avgRank: 1.3 },
    dailyPattern: [0.95, 0.97, 0.98, 0.96, 1.00, 1.02, 1.01, 1.00, 1.02, 1.03, 1.01, 1.02, 1.02, 1.01],
    concentratedDay: false,
  },
  {
    id: 'kw08',
    business: '매일유업', channel: '스토어', brand: '페레로로쉐', brandLine: '미분류(미등록 브랜드)', category: '초콜릿',
    media: '네이버브랜드검색', query: '페레로로쉐 T24 선물세트', registeredKeyword: '페레로로쉐선물',
    spend: 10900000, impressions: 1320000, clicks: 35640, conversions: 1840, adRevenue: 64200000,
    prevRatio: { spend: 0.84, impressions: 0.87, clicks: 0.83, conversions: 0.78, adRevenue: 0.76 },
    recent14: { spend: 5500000, impressions: 670000, clicks: 18100, conversions: 960, adRevenue: 33400000, avgRank: 1.1 },
    prior14: { spend: 4800000, impressions: 590000, clicks: 15200, conversions: 770, adRevenue: 26200000, avgRank: 1.2 },
    dailyPattern: [0.85, 0.89, 0.93, 0.95, 0.98, 1.04, 1.06, 1.02, 1.04, 1.07, 1.06, 1.05, 1.04, 1.02],
    concentratedDay: false,
  },
  {
    id: 'kw09',
    business: '매일유업', channel: '자사몰', brand: '매일', brandLine: '매일두유', category: '두유',
    media: '네이버쇼핑검색', query: '매일두유 고단백 무설탕 24팩', registeredKeyword: null,
    spend: 11400000, impressions: 1680000, clicks: 35280, conversions: 1780, adRevenue: 58600000,
    prevRatio: { spend: 0.87, impressions: 0.89, clicks: 0.85, conversions: 0.81, adRevenue: 0.79 },
    recent14: { spend: 5700000, impressions: 850000, clicks: 18000, conversions: 920, adRevenue: 30400000, avgRank: 1.6 },
    prior14: { spend: 5200000, impressions: 780000, clicks: 15900, conversions: 780, adRevenue: 25400000, avgRank: 1.8 },
    dailyPattern: [0.90, 0.93, 0.96, 0.95, 0.99, 1.03, 1.04, 1.00, 1.03, 1.05, 1.04, 1.03, 1.03, 1.02],
    concentratedDay: false,
  },
  {
    id: 'kw10',
    business: '매일유업', channel: '자사몰', brand: '메디웰', brandLine: '미분류(미등록 브랜드)', category: '성인 영양식',
    media: '네이버파워링크', query: '메디웰 구수한맛 30팩', registeredKeyword: '메디웰영양식',
    spend: 9800000, impressions: 960000, clicks: 23040, conversions: 980, adRevenue: 51200000,
    prevRatio: { spend: 0.85, impressions: 0.88, clicks: 0.84, conversions: 0.80, adRevenue: 0.78 },
    recent14: { spend: 4900000, impressions: 485000, clicks: 11700, conversions: 510, adRevenue: 26600000, avgRank: 1.5 },
    prior14: { spend: 4400000, impressions: 435000, clicks: 10200, conversions: 430, adRevenue: 22100000, avgRank: 1.7 },
    dailyPattern: [0.92, 0.94, 0.96, 0.98, 1.00, 1.03, 1.01, 0.99, 1.02, 1.04, 1.03, 1.03, 1.03, 1.02],
    concentratedDay: false,
  },
  {
    id: 'kw11',
    business: '매일유업', channel: '스토어', brand: '아몬드브리즈', brandLine: '미분류(미등록 브랜드)', category: '아몬드음료',
    media: '네이버쇼핑검색', query: '아몬드브리즈 언스위트 24입', registeredKeyword: null,
    spend: 10200000, impressions: 1580000, clicks: 33180, conversions: 1620, adRevenue: 47800000,
    prevRatio: { spend: 0.93, impressions: 0.95, clicks: 0.92, conversions: 0.91, adRevenue: 0.89 },
    recent14: { spend: 5100000, impressions: 795000, clicks: 16800, conversions: 830, adRevenue: 24500000, avgRank: 1.9 },
    prior14: { spend: 4850000, impressions: 760000, clicks: 15600, conversions: 755, adRevenue: 21900000, avgRank: 2.0 },
    dailyPattern: [0.95, 0.97, 0.98, 0.99, 1.00, 1.02, 1.01, 0.99, 1.01, 1.02, 1.02, 1.02, 1.01, 1.01],
    concentratedDay: false,
  },

  // === 최근 14일 하락 케이스 (점검 유형별 시나리오) ===
  {
    // 1) 상품·가격 경쟁력 점검: CTR 유지, CVR 급락
    id: 'kw12',
    business: '매일유업', channel: '스토어', brand: '바리스타룰스', brandLine: '미분류(미등록 브랜드)', category: '커피',
    media: '네이버쇼핑검색', query: '바리스타룰스 로어슈거 10입', registeredKeyword: null,
    spend: 8900000, impressions: 1420000, clicks: 26980, conversions: 820, adRevenue: 23400000,
    prevRatio: { spend: 1.02, impressions: 1.00, clicks: 1.01, conversions: 1.34, adRevenue: 1.38 },
    recent14: { spend: 4450000, impressions: 710000, clicks: 13500, conversions: 375, adRevenue: 10800000, avgRank: 2.1 },
    prior14: { spend: 4520000, impressions: 708000, clicks: 13450, conversions: 548, adRevenue: 16400000, avgRank: 2.1 },
    dailyPattern: [1.24, 1.19, 1.16, 1.12, 1.05, 1.01, 0.98, 0.95, 0.91, 0.89, 0.88, 0.86, 0.88, 0.88],
    concentratedDay: false,
  },
  {
    // 2) 노출 점검: 노출수 급감 + 평균 노출순위 하락 동반
    id: 'kw13',
    business: '셀렉스', channel: '자사몰', brand: '밀세라', brandLine: '미분류(미등록 브랜드)', category: '콜라겐',
    media: '네이버파워링크', query: '저분자 콜라겐 세라마이드 추천', registeredKeyword: '저분자콜라겐',
    spend: 6800000, impressions: 820000, clicks: 15580, conversions: 490, adRevenue: 17900000,
    prevRatio: { spend: 1.18, impressions: 1.42, clicks: 1.38, conversions: 1.46, adRevenue: 1.52 },
    recent14: { spend: 3200000, impressions: 375000, clicks: 7120, conversions: 215, adRevenue: 7850000, avgRank: 4.8 },
    prior14: { spend: 4100000, impressions: 575000, clicks: 10880, conversions: 345, adRevenue: 12900000, avgRank: 2.3 },
    dailyPattern: [1.31, 1.28, 1.22, 1.15, 1.08, 0.99, 0.94, 0.91, 0.87, 0.86, 0.84, 0.85, 0.85, 0.85],
    concentratedDay: false,
  },
  {
    // 3) 입찰·경쟁 점검: CVR 유지, CPC·CPA 상승
    id: 'kw14',
    business: '셀렉스', channel: '스토어', brand: '셀렉스', brandLine: '프로틴', category: '단백질 분말',
    media: '네이버파워링크', query: '중장년 단백질 보충제 추천', registeredKeyword: '단백질보충제추천',
    spend: 9400000, impressions: 1120000, clicks: 19040, conversions: 790, adRevenue: 31200000,
    prevRatio: { spend: 0.82, impressions: 1.01, clicks: 1.02, conversions: 1.03, adRevenue: 1.15 },
    recent14: { spend: 5100000, impressions: 560000, clicks: 9480, conversions: 392, adRevenue: 14900000, avgRank: 2.4 },
    prior14: { spend: 3950000, impressions: 565000, clicks: 9620, conversions: 405, adRevenue: 17800000, avgRank: 2.3 },
    dailyPattern: [1.15, 1.14, 1.10, 1.08, 1.04, 1.02, 0.99, 0.97, 0.94, 0.93, 0.92, 0.91, 0.90, 0.91],
    concentratedDay: false,
  },
  {
    // 4) 소재 점검: 노출·순위 유지되나 CTR 하락
    id: 'kw15',
    business: '매일유업', channel: '스토어', brand: '매일', brandLine: '매일바이오', category: '요거트',
    media: '네이버쇼핑검색', query: '무가당 그릭요거트 대용량', registeredKeyword: null,
    spend: 7400000, impressions: 1360000, clicks: 19040, conversions: 740, adRevenue: 22100000,
    prevRatio: { spend: 1.05, impressions: 0.99, clicks: 1.31, conversions: 1.29, adRevenue: 1.32 },
    recent14: { spend: 3650000, impressions: 685000, clicks: 8900, conversions: 345, adRevenue: 10300000, avgRank: 2.2 },
    prior14: { spend: 3900000, impressions: 680000, clicks: 12180, conversions: 465, adRevenue: 14100000, avgRank: 2.1 },
    dailyPattern: [1.21, 1.18, 1.14, 1.09, 1.05, 1.01, 0.97, 0.94, 0.92, 0.91, 0.89, 0.90, 0.90, 0.89],
    concentratedDay: false,
  },
  {
    // 5) 노출 점검 (순위 유지형 → 검색 수요 감소 점검)
    id: 'kw16',
    business: '매일유업', channel: '자사몰', brand: '매일', brandLine: '매일야채', category: '주스·과채음료',
    media: '네이버파워링크', query: '매일야채 토마토 24팩', registeredKeyword: '매일야채토마토',
    spend: 4200000, impressions: 640000, clicks: 11520, conversions: 440, adRevenue: 12800000,
    prevRatio: { spend: 1.14, impressions: 1.28, clicks: 1.24, conversions: 1.27, adRevenue: 1.30 },
    recent14: { spend: 2050000, impressions: 298000, clicks: 5360, conversions: 204, adRevenue: 5900000, avgRank: 1.9 },
    prior14: { spend: 2420000, impressions: 406000, clicks: 7240, conversions: 282, adRevenue: 8450000, avgRank: 1.8 },
    dailyPattern: [1.18, 1.15, 1.11, 1.08, 1.04, 1.00, 0.98, 0.95, 0.94, 0.92, 0.92, 0.91, 0.91, 0.91],
    concentratedDay: false,
  },
  {
    // 6) 상품·가격 경쟁력 점검 (두 번째 케이스: 오트 바리스타)
    id: 'kw17',
    business: '매일유업', channel: '자사몰', brand: '어메이징 오트', brandLine: '미분류(미등록 브랜드)', category: '오트음료',
    media: '네이버쇼핑검색', query: '어메이징 오트 바리스타 950ml', registeredKeyword: null,
    spend: 6900000, impressions: 1080000, clicks: 20520, conversions: 720, adRevenue: 21800000,
    prevRatio: { spend: 1.01, impressions: 0.99, clicks: 1.00, conversions: 1.26, adRevenue: 1.29 },
    recent14: { spend: 3420000, impressions: 542000, clicks: 10280, conversions: 332, adRevenue: 10100000, avgRank: 2.0 },
    prior14: { spend: 3480000, impressions: 538000, clicks: 10190, conversions: 445, adRevenue: 13650000, avgRank: 2.0 },
    dailyPattern: [1.17, 1.15, 1.12, 1.08, 1.04, 1.01, 0.99, 0.96, 0.94, 0.92, 0.91, 0.90, 0.91, 0.90],
    concentratedDay: false,
  },

  // === 관찰 중 (판정 보류) 시나리오 3종 ===
  {
    // A) 특정 하루에 변동 집중 (단발 프로모션/라이브 급등)
    id: 'kw18',
    business: '매일유업', channel: '자사몰', brand: '상하', brandLine: '상하키친', category: '간편식',
    media: '네이버쇼핑검색', query: '상하키친 비프카레 6입', registeredKeyword: null,
    spend: 3100000, impressions: 480000, clicks: 8160, conversions: 310, adRevenue: 11400000,
    prevRatio: { spend: 0.85, impressions: 0.88, clicks: 0.82, conversions: 0.72, adRevenue: 0.70 },
    recent14: { spend: 1680000, impressions: 252000, clicks: 4320, conversions: 175, adRevenue: 6600000, avgRank: 2.5 },
    prior14: { spend: 1360000, impressions: 214000, clicks: 3420, conversions: 112, adRevenue: 4120000, avgRank: 2.6 },
    dailyPattern: [0.58, 0.61, 0.60, 0.59, 0.62, 0.64, 0.61, 0.63, 0.62, 5.15, 0.92, 0.84, 0.80, 0.79],
    concentratedDay: true,
    watchReason: '특정 1일(라이브 당일)에 최근 14일 매출의 37% 집중 발생',
  },
  {
    // B) 클릭·구매 표본 부족
    id: 'kw19',
    business: '매일유업', channel: '스토어', brand: '루어팍', brandLine: '미분류(미등록 브랜드)', category: '버터',
    media: '네이버파워링크', query: '루어팍 무염 발효버터 200g', registeredKeyword: '루어팍버터',
    spend: 980000, impressions: 142000, clicks: 1850, conversions: 24, adRevenue: 3420000,
    prevRatio: { spend: 0.92, impressions: 0.94, clicks: 0.90, conversions: 0.79, adRevenue: 0.81 },
    recent14: { spend: 460000, impressions: 68000, clicks: 890, conversions: 11, adRevenue: 1580000, avgRank: 3.1 },
    prior14: { spend: 440000, impressions: 64000, clicks: 820, conversions: 9, adRevenue: 1290000, avgRank: 3.2 },
    dailyPattern: [0.85, 0.90, 1.05, 0.95, 1.10, 1.00, 0.95, 1.05, 1.15, 0.90, 1.00, 1.05, 1.00, 1.05],
    concentratedDay: false,
    watchReason: '최근 14일 구매전환수 11건(최소 판정 표본 미만)',
  },
  {
    // C) 비교 자료 부족 / 분모 0 지표 (신규 등록 검색어)
    id: 'kw20',
    business: '셀렉스', channel: '자사몰', brand: '셀렉스', brandLine: '프로틴', category: '비타민',
    media: '네이버파워링크', query: '셀렉스 올인원 멀티비타민 60정', registeredKeyword: '셀렉스멀티비타민',
    spend: 1240000, impressions: 184000, clicks: 2760, conversions: 42, adRevenue: 4380000,
    prevRatio: { spend: 0, impressions: 0, clicks: 0, conversions: 0, adRevenue: 0 },
    recent14: { spend: 1240000, impressions: 184000, clicks: 2760, conversions: 42, adRevenue: 4380000, avgRank: 2.2 },
    prior14: { spend: 0, impressions: 0, clicks: 0, conversions: 0, adRevenue: 0, avgRank: null },
    dailyPattern: [0.65, 0.72, 0.78, 0.84, 0.90, 0.96, 1.02, 1.08, 1.12, 1.14, 1.18, 1.20, 1.21, 1.20],
    concentratedDay: false,
    watchReason: '직전 14일 비교 자료 미수집 (신규 집행 검색어 · 분모 0)',
  },
];

// 조회 종료일 기준 최근 14일 / 직전 14일 날짜 범위 계산
export function getFixed14DayRanges(periodEndStr) {
  const end = new Date(`${periodEndStr || '2026-11-30'}T00:00:00`);
  const safeEnd = Number.isNaN(end.getTime()) ? new Date('2026-11-30T00:00:00') : end;
  const fmt = d => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };
  const recentStart = new Date(safeEnd.getTime() - 13 * 86400000);
  const priorEnd = new Date(recentStart.getTime() - 86400000);
  const priorStart = new Date(priorEnd.getTime() - 13 * 86400000);

  const dates14 = Array.from({ length: 14 }, (_, idx) => {
    const d = new Date(recentStart.getTime() + idx * 86400000);
    return `${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
  });

  return {
    recentLabel: `${fmt(recentStart)} ~ ${fmt(safeEnd)}`,
    priorLabel: `${fmt(priorStart)} ~ ${fmt(priorEnd)}`,
    dates14,
  };
}
