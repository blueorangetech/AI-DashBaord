// 매일유업·셀렉스 대시보드_모니터링 제안용 샘플 데이터
// 경쟁사 목록 및 제품군은 첨부 엑셀의 GEO솔루션 시트(8개 경쟁사)를 그대로 반영

export const COMPETITOR_CI_META = {
  매일유업: { eng: 'Maeil', bg: '#004EA2', accent: '#3B82F6', text: '#FFFFFF', tag: '자사 · 매일유업' },
  셀렉스: { eng: 'SELEX', bg: '#0D9488', accent: '#2DD4BF', text: '#FFFFFF', tag: '자사 · 셀렉스' },
  남양유업: { eng: 'NAMYANG', bg: '#C8102E', accent: '#F87171', text: '#FFFFFF', tag: '경쟁사' },
  서울우유: { eng: 'SEOUL MILK', bg: '#006B3F', accent: '#34D399', text: '#FFFFFF', tag: '경쟁사' },
  연세유업: { eng: 'YONSEI DAIRY', bg: '#003876', accent: '#60A5FA', text: '#FFFFFF', tag: '경쟁사' },
  빙그레: { eng: 'Binggrae', bg: '#E11D48', accent: '#FB7185', text: '#FFFFFF', tag: '경쟁사' },
  일동후디스: { eng: 'ILDONG FOODIS', bg: '#1D4ED8', accent: '#93C5FD', text: '#FFFFFF', tag: '경쟁사' },
  정식품: { eng: 'VEGEMIL', bg: '#15803D', accent: '#4ADE80', text: '#FFFFFF', tag: '경쟁사' },
  대상웰라이프: { eng: 'DAESANG WELLIFE', bg: '#D97706', accent: '#FBBF24', text: '#FFFFFF', tag: '경쟁사' },
  종근당건강: { eng: 'CKD HEALTHCARE', bg: '#4338CA', accent: '#818CF8', text: '#FFFFFF', tag: '경쟁사' },
};

// 공통 수집 상태 (통합리포트·모니터링 공유)
export const INITIAL_COLLECTION_STATUS = [
  { id: 'cs-1', source: '네이버 검색광고 · 쇼핑검색 API', state: '정상', lastSync: '2026-12-01 13:10', latency: '정상 (10분 전)', detail: '광고 성과·URL·키워드 정상 수집' },
  { id: 'cs-2', source: 'Meta 광고 라이브러리 · 협력광고', state: '정상', lastSync: '2026-12-01 13:05', latency: '정상 (15분 전)', detail: '소재·집행 상태 정상 수집' },
  { id: 'cs-3', source: '카카오모먼트 API', state: '지연', lastSync: '2026-12-01 11:20', latency: '2시간 지연', detail: '비즈보드 시간대별 전환 집계 반영 지연 중 (성과 이상 판정 보류)' },
  { id: 'cs-4', source: '자사몰·스마트스토어 EP/상품 피드', state: '정상', lastSync: '2026-12-01 13:00', latency: '정상 (20분 전)', detail: '상품 판매상태·가격·재고 피드 정상 동기화' },
  { id: 'cs-5', source: '외부 경쟁사 추정 원천 (제안 샘플)', state: '정상', lastSync: '2026-12-01 09:00', latency: '월/주간 스냅샷', detail: '외부 추정치 계약 연동 기준 (추정값 표기)' },
];

// ==================== 1.1 경쟁사 모니터링 ====================
export const INITIAL_COMPETITOR_TARGETS = [
  { id: 'ct-1', competitor: '남양유업', brands: ['맛있는우유 GT', '테이크핏', '불가리스', '프렌치카페'], category: '우유·단백질음료', active: true },
  { id: 'ct-2', competitor: '서울우유', brands: ['서울우유', '비요뜨', '아침에주스', '클릭유 프로틴'], category: '우유·발효유', active: true },
  { id: 'ct-3', competitor: '일동후디스', brands: ['하이뮨 프로틴 밸런스', '하이뮨 액티브', '트루맘'], category: '단백질·분유', active: true },
  { id: 'ct-4', competitor: '빙그레', brands: ['더단백', '요플레', '아카페라', '따옴'], category: '단백질음료·발효유', active: true },
  { id: 'ct-5', competitor: '대상웰라이프', brands: ['뉴케어', '마이밀 뉴프로틴'], category: '성인영양식·단백질', active: true },
  { id: 'ct-6', competitor: '정식품', brands: ['베지밀', '그린비아 프로틴밀'], category: '두유·성인영양식', active: true },
  { id: 'ct-7', competitor: '연세유업', brands: ['연세우유', '세브란스 A2 프로틴', '연세두유'], category: '우유·두유', active: true },
  { id: 'ct-8', competitor: '종근당건강', brands: ['코어틴 단백질', '프로틴 이온워터'], category: '단백질 분말·음료', active: false },
];

export const COMPETITOR_SPEND_DATA = [
  {
    competitor: '매일유업·셀렉스 (자사 추정)', isSelf: true, category: '전체',
    estSpend: 468000000, prevEstSpend: 412000000, observedMedia: 7, uniqueCreatives: 64, prevUniqueCreatives: 56,
    mix: { 네이버검색: 44, 네이버DA: 12, META: 28, 카카오: 9, 유튜브: 7 },
    monthly: [380, 365, 405, 420, 448, 468],
  },
  {
    competitor: '일동후디스', isSelf: false, category: '단백질·분유',
    estSpend: 524000000, prevEstSpend: 478000000, observedMedia: 6, uniqueCreatives: 72, prevUniqueCreatives: 61,
    mix: { 네이버검색: 38, 네이버DA: 15, META: 24, 카카오: 11, 유튜브: 12 },
    monthly: [440, 455, 472, 490, 508, 524],
  },
  {
    competitor: '남양유업', isSelf: false, category: '우유·단백질음료',
    estSpend: 392000000, prevEstSpend: 368000000, observedMedia: 6, uniqueCreatives: 58, prevUniqueCreatives: 52,
    mix: { 네이버검색: 33, 네이버DA: 18, META: 29, 카카오: 12, 유튜브: 8 },
    monthly: [340, 352, 360, 378, 385, 392],
  },
  {
    competitor: '서울우유', isSelf: false, category: '우유·발효유',
    estSpend: 356000000, prevEstSpend: 349000000, observedMedia: 5, uniqueCreatives: 46, prevUniqueCreatives: 44,
    mix: { 네이버검색: 31, 네이버DA: 22, META: 21, 카카오: 14, 유튜브: 12 },
    monthly: [330, 338, 342, 345, 351, 356],
  },
  {
    competitor: '빙그레', isSelf: false, category: '단백질음료·발효유',
    estSpend: 318000000, prevEstSpend: 284000000, observedMedia: 6, uniqueCreatives: 51, prevUniqueCreatives: 40,
    mix: { 네이버검색: 28, 네이버DA: 14, META: 34, 카카오: 10, 유튜브: 14 },
    monthly: [265, 278, 290, 298, 309, 318],
  },
  {
    competitor: '대상웰라이프', isSelf: false, category: '성인영양식·단백질',
    estSpend: 286000000, prevEstSpend: 252000000, observedMedia: 5, uniqueCreatives: 42, prevUniqueCreatives: 35,
    mix: { 네이버검색: 46, 네이버DA: 16, META: 18, 카카오: 13, 유튜브: 7 },
    monthly: [235, 244, 256, 265, 274, 286],
  },
  {
    competitor: '정식품', isSelf: false, category: '두유·성인영양식',
    estSpend: 194000000, prevEstSpend: 188000000, observedMedia: 4, uniqueCreatives: 29, prevUniqueCreatives: 27,
    mix: { 네이버검색: 42, 네이버DA: 20, META: 19, 카카오: 12, 유튜브: 7 },
    monthly: [182, 185, 188, 190, 192, 194],
  },
];

export const COMPETITOR_MIX_TREND = [
  { month: '6월', 네이버검색: 37, 네이버DA: 17, META: 24, 카카오: 12, 유튜브: 10 },
  { month: '7월', 네이버검색: 36, 네이버DA: 17, META: 25, 카카오: 12, 유튜브: 10 },
  { month: '8월', 네이버검색: 35, 네이버DA: 16, META: 27, 카카오: 11, 유튜브: 11 },
  { month: '9월', 네이버검색: 36, 네이버DA: 16, META: 27, 카카오: 11, 유튜브: 10 },
  { month: '10월', 네이버검색: 37, 네이버DA: 15, META: 27, 카카오: 11, 유튜브: 10 },
  { month: '11월', 네이버검색: 38, 네이버DA: 15, META: 26, 카카오: 11, 유튜브: 10 },
];

export const COMPETITOR_CREATIVES = [
  {
    id: 'cc-01', competitor: '일동후디스', brand: '하이뮨 프로틴 밸런스', category: '단백질 분말',
    media: 'META', status: '신규', appeal: '기능성',
    image: '/images/maeil/creatives/cc01-hymune.jpg',
    title: '산양유 단백질 60:40 균형 설계 · 6캔 구매 시 전용 텀블러 증정',
    period: '2026-11-22 ~ 진행 중', landing: 'https://foodismall.com/product/hymune-balance',
    tags: ['#산양유단백', '#증정혜택', '#시니어건강'],
  },
  {
    id: 'cc-02', competitor: '남양유업', brand: '테이크핏 맥스', category: '단백질 음료',
    media: 'META', status: '신규', appeal: '제품 특장점',
    image: '/images/maeil/creatives/cc02-takefit.jpg',
    title: '단백질 24g 저당 1g · 운동 직후 초코·바나나 24팩 특가',
    period: '2026-11-25 ~ 진행 중', landing: 'https://brand.naver.com/namyangi/takefit',
    tags: ['#고단백24g', '#저당설계', '#운동루틴'],
  },
  {
    id: 'cc-03', competitor: '빙그레', brand: '더단백 드링크', category: '단백질 음료',
    media: '네이버GFA', status: '변경', appeal: '가격·혜택',
    image: '/images/maeil/creatives/cc03-theprotein.jpg',
    title: '네이버 브랜드데이 단독 42% 할인 + 첫구매 3,000원 추가 쿠폰',
    period: '2026-11-18 ~ 2026-11-30', landing: 'https://brand.naver.com/binggrae/theprotein',
    tags: ['#42%할인', '#첫구매쿠폰', '#브랜드데이'],
  },
  {
    id: 'cc-04', competitor: '대상웰라이프', brand: '뉴케어 구수한맛', category: '성인 영양식',
    media: '네이버브랜드검색', status: '유지', appeal: '기능성',
    image: '/images/maeil/creatives/cc04-nucare.jpg',
    title: '병원 판매 1위 균형영양식 · 부모님 효도 30팩 정기배송 15% 할인',
    period: '2026-11-01 ~ 진행 중', landing: 'https://www.wellife.co.kr/nucare',
    tags: ['#균형영양', '#정기배송', '#부모님선물'],
  },
  {
    id: 'cc-05', competitor: '서울우유', brand: '비요뜨 · 서울우유', category: '요거트',
    media: '카카오모먼트', status: '변경', appeal: '가격·혜택',
    image: '/images/maeil/creatives/cc05-viyott.jpg',
    title: '비요뜨 초코링·크런치볼 12입 골라담기 무료배송 타임딜',
    period: '2026-11-20 ~ 2026-12-03', landing: 'https://smartstore.naver.com/seoulmilk',
    tags: ['#골라담기', '#타임딜', '#무료배송'],
  },
  {
    id: 'cc-06', competitor: '정식품', brand: '베지밀 고단백 두유', category: '두유',
    media: '네이버쇼핑검색', status: '신규', appeal: '제품 특장점',
    image: '/images/maeil/creatives/cc06-vegemil.jpg',
    title: '식물성 단백질 12g · 국산 검은콩 무첨가 두유 24팩',
    period: '2026-11-24 ~ 진행 중', landing: 'https://brand.naver.com/vegemil',
    tags: ['#식물성12g', '#검은콩', '#무첨가'],
  },
  {
    id: 'cc-07', competitor: '연세유업', brand: '세브란스 A2 프로틴', category: '단백질 음료',
    media: 'META', status: '신규', appeal: '기능성',
    image: '/images/maeil/creatives/cc07-yonsei-a2.jpg',
    title: '소화가 편안한 A2 원유 + 단백질 20g 프리미엄 신제품 론칭',
    period: '2026-11-27 ~ 진행 중', landing: 'https://yonseidairy.com/a2protein',
    tags: ['#A2단백질', '#소화편안', '#신제품론칭'],
  },
  {
    id: 'cc-08', competitor: '남양유업', brand: '소화 잘되는 배 안아픈 우유', category: '우유',
    media: '네이버쇼핑검색', status: '유지', appeal: '가격·혜택',
    image: '/images/maeil/creatives/cc08-namyang-milk.jpg',
    title: '유당 0% 락토프리 멸균우유 190ml 24입 1+1 라이브 특가',
    period: '2026-11-10 ~ 진행 중', landing: 'https://brand.naver.com/namyangi/lactofree',
    tags: ['#유당0%', '#라이브특가', '#대용량'],
  },
];

export const COMPETITOR_APPEALS = [
  { appeal: '가격·혜택', 매일유업: 22, 일동후디스: 20, 남양유업: 24, 빙그레: 21, 서울우유: 18, 대상웰라이프: 14 },
  { appeal: '기능성·성분', 매일유업: 26, 일동후디스: 31, 남양유업: 16, 빙그레: 15, 서울우유: 11, 대상웰라이프: 19 },
  { appeal: '제품 특장점', 매일유업: 11, 일동후디스: 14, 남양유업: 12, 빙그레: 11, 서울우유: 12, 대상웰라이프: 6 },
  { appeal: '시즌·증정', 매일유업: 5, 일동후디스: 7, 남양유업: 6, 빙그레: 4, 서울우유: 5, 대상웰라이프: 3 },
];

export const COMPETITOR_PROMOTIONS = [
  { id: 'pr-1', competitor: '일동후디스', title: '하이뮨 겨울 건강 페스타', discount: '최대 38% + 텀블러', channel: '공식몰·네이버', startDay: 1, endDay: 12, period: '2026-12-01 ~ 12-12', benefit: '6캔 세트 추가 10% 쿠폰' },
  { id: 'pr-2', competitor: '빙그레', title: '더단백 네이버 브랜드데이', discount: '최대 42%', channel: '네이버 스토어', startDay: 4, endDay: 10, period: '2026-12-04 ~ 12-10', benefit: '라이브 구매인증 사은품' },
  { id: 'pr-3', competitor: '남양유업', title: '테이크핏 연말 1+1 기획전', discount: '2박스 35% 할인', channel: '네이버·쿠팡', startDay: 8, endDay: 19, period: '2026-12-08 ~ 12-19', benefit: '무료배송 + N포인트 5%' },
  { id: 'pr-4', competitor: '대상웰라이프', title: '뉴케어 효도 선물대전', discount: '정기배송 15% + 체험팩', channel: '자사몰', startDay: 10, endDay: 24, period: '2026-12-10 ~ 12-24', benefit: '신규 가입 5,000원 적립' },
  { id: 'pr-5', competitor: '서울우유', title: 'A2+ · 비요뜨 윈터 타임딜', discount: '최대 28%', channel: '네이버 스토어', startDay: 15, endDay: 22, period: '2026-12-15 ~ 12-22', benefit: '2만원 이상 무료배송' },
  { id: 'pr-6', competitor: '정식품', title: '베지밀 고단백 겨울 할인전', discount: '24입 25% 할인', channel: '공식몰·스토어', startDay: 18, endDay: 28, period: '2026-12-18 ~ 12-28', benefit: '리뷰 작성 시 1,000P' },
];

// ==================== 1.2 상품·검색 트렌드 ====================
export const INITIAL_TREND_TARGETS = [
  { id: 'tt-1', type: '브랜드', name: '셀렉스', category: '단백질 분말·음료', keywords: '셀렉스, 셀렉스 코어프로틴, 셀렉스 프로핏', active: true },
  { id: 'tt-2', type: '브랜드', name: '상하목장', category: '우유·치즈', keywords: '상하목장 유기농우유, 상하치즈 아기치즈', active: true },
  { id: 'tt-3', type: '브랜드', name: '소화가잘되는우유', category: '우유', keywords: '소화가잘되는우유, 락토프리 우유, 배안아픈우유', active: true },
  { id: 'tt-4', type: '상품', name: '썬화이버 당솔브', category: '식이섬유', keywords: '썬화이버, 당솔브, 구아검 식이섬유', active: true },
  { id: 'tt-5', type: '경쟁사', name: '하이뮨 (일동후디스)', category: '단백질 분말', keywords: '하이뮨, 하이뮨 프로틴 밸런스, 하이뮨 액티브', active: true },
  { id: 'tt-6', type: '경쟁사', name: '테이크핏 (남양유업)', category: '단백질 음료', keywords: '테이크핏, 테이크핏 맥스, 저당 단백질음료', active: true },
];

export const SEARCH_TREND_SERIES = {
  '네이버 검색광고 API': {
    unit: '건',
    isAbsolute: true,
    note: '네이버 검색광고 API 월간 절대 검색량 (PC+MO 합산)',
    monthly: [
      { month: '6월', 셀렉스: 284000, 매일우유: 196000, 상하목장: 162000, 소화가잘되는우유: 138000, 하이뮨: 268000, 테이크핏: 154000, prev셀렉스: 242000, prev매일우유: 184000, adSpend: 410000000, adClicks: 980000, adRevenue: 1960000000 },
      { month: '7월', 셀렉스: 312000, 매일우유: 204000, 상하목장: 171000, 소화가잘되는우유: 146000, 하이뮨: 279000, 테이크핏: 172000, prev셀렉스: 258000, prev매일우유: 190000, adSpend: 432000000, adClicks: 1050000, adRevenue: 2110000000 },
      { month: '8월', 셀렉스: 328000, 매일우유: 212000, 상하목장: 179000, 소화가잘되는우유: 152000, 하이뮨: 285000, 테이크핏: 181000, prev셀렉스: 266000, prev매일우유: 194000, adSpend: 448000000, adClicks: 1110000, adRevenue: 2210000000 },
      { month: '9월', 셀렉스: 306000, 매일우유: 208000, 상하목장: 185000, 소화가잘되는우유: 149000, 하이뮨: 274000, 테이크핏: 166000, prev셀렉스: 255000, prev매일우유: 191000, adSpend: 425000000, adClicks: 1030000, adRevenue: 2060000000 },
      { month: '10월', 셀렉스: 322000, 매일우유: 215000, 상하목장: 191000, 소화가잘되는우유: 158000, 하이뮨: 281000, 테이크핏: 171000, prev셀렉스: 262000, prev매일우유: 198000, adSpend: 441000000, adClicks: 1080000, adRevenue: 2150000000 },
      { month: '11월', 셀렉스: 358000, 매일우유: 228000, 상하목장: 204000, 소화가잘되는우유: 174000, 하이뮨: 294000, 테이크핏: 184000, prev셀렉스: 278000, prev매일우유: 205000, adSpend: 468000000, adClicks: 1170000, adRevenue: 2345000000 },
    ],
  },
  '네이버 데이터랩': {
    unit: '지수(0~100)',
    isAbsolute: false,
    note: '네이버 데이터랩 동일 요청·기간 공통 척도 상대지수 (최댓값=100, 타 출처 합산 불가)',
    monthly: [
      { month: '6월', 셀렉스: 79, 매일우유: 55, 상하목장: 45, 소화가잘되는우유: 39, 하이뮨: 75, 테이크핏: 43, prev셀렉스: 68, prev매일우유: 51, adSpend: 410000000, adClicks: 980000, adRevenue: 1960000000 },
      { month: '7월', 셀렉스: 87, 매일우유: 57, 상하목장: 48, 소화가잘되는우유: 41, 하이뮨: 78, 테이크핏: 48, prev셀렉스: 72, prev매일우유: 53, adSpend: 432000000, adClicks: 1050000, adRevenue: 2110000000 },
      { month: '8월', 셀렉스: 92, 매일우유: 59, 상하목장: 50, 소화가잘되는우유: 42, 하이뮨: 80, 테이크핏: 51, prev셀렉스: 74, prev매일우유: 54, adSpend: 448000000, adClicks: 1110000, adRevenue: 2210000000 },
      { month: '9월', 셀렉스: 85, 매일우유: 58, 상하목장: 52, 소화가잘되는우유: 42, 하이뮨: 77, 테이크핏: 46, prev셀렉스: 71, prev매일우유: 53, adSpend: 425000000, adClicks: 1030000, adRevenue: 2060000000 },
      { month: '10월', 셀렉스: 90, 매일우유: 60, 상하목장: 53, 소화가잘되는우유: 44, 하이뮨: 79, 테이크핏: 48, prev셀렉스: 73, prev매일우유: 55, adSpend: 441000000, adClicks: 1080000, adRevenue: 2150000000 },
      { month: '11월', 셀렉스: 100, 매일우유: 64, 상하목장: 57, 소화가잘되는우유: 49, 하이뮨: 82, 테이크핏: 51, prev셀렉스: 78, prev매일우유: 57, adSpend: 468000000, adClicks: 1170000, adRevenue: 2345000000 },
    ],
  },
  'Google Trends': {
    unit: '지수(0~100)',
    isAbsolute: false,
    note: 'Google Trends 대한민국 동일 요청·기간 공통 척도 상대지수 (최댓값=100)',
    monthly: [
      { month: '6월', 셀렉스: 74, 매일우유: 52, 상하목장: 41, 소화가잘되는우유: 34, 하이뮨: 71, 테이크핏: 40, prev셀렉스: 64, prev매일우유: 48, adSpend: 410000000, adClicks: 980000, adRevenue: 1960000000 },
      { month: '7월', 셀렉스: 83, 매일우유: 55, 상하목장: 44, 소화가잘되는우유: 37, 하이뮨: 76, 테이크핏: 45, prev셀렉스: 69, prev매일우유: 50, adSpend: 432000000, adClicks: 1050000, adRevenue: 2110000000 },
      { month: '8월', 셀렉스: 89, 매일우유: 58, 상하목장: 47, 소화가잘되는우유: 39, 하이뮨: 79, 테이크핏: 49, prev셀렉스: 71, prev매일우유: 52, adSpend: 448000000, adClicks: 1110000, adRevenue: 2210000000 },
      { month: '9월', 셀렉스: 82, 매일우유: 56, 상하목장: 49, 소화가잘되는우유: 38, 하이뮨: 74, 테이크핏: 44, prev셀렉스: 68, prev매일우유: 51, adSpend: 425000000, adClicks: 1030000, adRevenue: 2060000000 },
      { month: '10월', 셀렉스: 91, 매일우유: 61, 상하목장: 52, 소화가잘되는우유: 43, 하이뮨: 78, 테이크핏: 47, prev셀렉스: 72, prev매일우유: 54, adSpend: 441000000, adClicks: 1080000, adRevenue: 2150000000 },
      { month: '11월', 셀렉스: 100, 매일우유: 66, 상하목장: 56, 소화가잘되는우유: 48, 하이뮨: 81, 테이크핏: 52, prev셀렉스: 76, prev매일우유: 56, adSpend: 468000000, adClicks: 1170000, adRevenue: 2345000000 },
    ],
  },
};

export const KEYWORD_RANKING_DATA = [
  { rank: 1, keyword: '셀렉스 코어프로틴', brand: '셀렉스', category: '단백질 분말', volume: 128400, prevVolume: 96200, rankDelta: 1, isNew: false },
  { rank: 2, keyword: '상하목장 유기농 우유', brand: '상하목장', category: '우유', volume: 112600, prevVolume: 98400, rankDelta: -1, isNew: false },
  { rank: 3, keyword: '셀렉스 프로핏', brand: '셀렉스', category: '단백질 음료', volume: 94200, prevVolume: 64800, rankDelta: 2, isNew: false },
  { rank: 4, keyword: '소화가잘되는우유 멸균', brand: '소화가잘되는우유', category: '우유', volume: 86500, prevVolume: 71200, rankDelta: 0, isNew: false },
  { rank: 5, keyword: '매일두유 고단백', brand: '매일', category: '두유', volume: 78400, prevVolume: 59800, rankDelta: 2, isNew: false },
  { rank: 6, keyword: '썬화이버 당솔브', brand: '썬화이버', category: '식이섬유', volume: 64200, prevVolume: 36400, rankDelta: 5, isNew: false },
  { rank: 7, keyword: '아몬드브리즈 언스위트', brand: '아몬드브리즈', category: '아몬드음료', volume: 61800, prevVolume: 56200, rankDelta: -1, isNew: false },
  { rank: 8, keyword: '어메이징 오트 바리스타', brand: '어메이징 오트', category: '오트음료', volume: 54900, prevVolume: 41200, rankDelta: 1, isNew: false },
  { rank: 9, keyword: '셀렉스 락토프리 프로틴', brand: '셀렉스', category: '단백질 분말', volume: 41200, prevVolume: null, rankDelta: null, isNew: true },
  { rank: 10, keyword: '식후 혈당 구아검 식이섬유', brand: '썬화이버', category: '식이섬유', volume: 34800, prevVolume: null, rankDelta: null, isNew: true },
];

export const RELATED_KEYWORDS_DATA = [
  { seed: '셀렉스 코어프로틴', related: '시니어 단백질 추천', category: '단백질 분말', volume: 42800, growth: 34.2, competition: '높음' },
  { seed: '셀렉스 코어프로틴', related: '락토프리 단백질 분말', category: '단백질 분말', volume: 28600, growth: 51.8, competition: '중간' },
  { seed: '셀렉스 프로핏', related: '운동 후 저당 프로틴 음료', category: '단백질 음료', volume: 38400, growth: 44.5, competition: '높음' },
  { seed: '썬화이버 당솔브', related: '식후 혈당 스파이크 식이섬유', category: '식이섬유', volume: 49200, growth: 78.4, competition: '낮음' },
  { seed: '상하목장 유기농 우유', related: '돌아기 멸균우유 추천', category: '우유', volume: 51400, growth: 18.6, competition: '높음' },
  { seed: '매일두유 고단백', related: '무설탕 고단백 두유 비교', category: '두유', volume: 33200, growth: 29.4, competition: '중간' },
  { seed: '어메이징 오트', related: '홈카페 오트라떼 귀리우유', category: '오트음료', volume: 26800, growth: 38.9, competition: '중간' },
];

// ==================== 1.3 광고 URL 모니터링 ====================
export const INITIAL_URL_ITEMS = [
  {
    id: 'url-01',
    store: '셀렉스몰', channel: '자사몰', brand: '셀렉스', media: 'META_협력광고',
    campaign: '셀렉스_코어프로틴_자사몰정기구독',
    url: 'https://selexmall.com/products/core-protein-pro-4can?utm_source=meta&utm_medium=cpas',
    finalUrl: 'https://selexmall.com/products/core-protein-pro-4can?utm_source=meta&utm_medium=cpas',
    httpCode: 404, urlStatus: '오류', utmStatus: '정상',
    stockStatus: '판매중단', epStatus: '불일치', processStatus: '미처리',
    detectedAt: '2026-12-01 09:15', costGranularity: '시간 단위 관측',
    observedSpend: 1840000, observedClicks: 2420,
    issueSummary: 'HTTP 404 (프로모션 종료 페이지 삭제됨) · 연결 광고 2건 노출 지속',
    linkedAds: [
      { adGroup: '코어프로틴_4캔_리타겟팅', creative: '[셀렉스] 락토프리 4캔 정기배송 카드', status: '노출중', spend: 1260000, clicks: 1640 },
      { adGroup: '코어프로틴_유사타겟_3554', creative: '[셀렉스] 근손실 예방 1일 1잔 릴스', status: '노출중', spend: 580000, clicks: 780 },
    ],
    history: [
      { time: '2026-12-01 09:15', owner: '시스템 자동감지', status: '미처리', memo: 'HTTP 404 감지 및 담당자 이메일·대시보드 알림 발송' },
    ],
  },
  {
    id: 'url-02',
    store: '매일유업 네이버 스토어', channel: '스토어', brand: '상하', media: '네이버쇼핑검색',
    campaign: '상하목장_유기농_쇼핑검색',
    url: 'https://brand.naver.com/maeil/products/88241092?nt_source=naver&nt_medium=shopping',
    finalUrl: 'https://brand.naver.com/maeil/products/88241092?nt_source=naver&nt_medium=shopping',
    httpCode: 200, urlStatus: '정상', utmStatus: '정상',
    stockStatus: '품절', epStatus: '품절(일치)', processStatus: '대응중',
    detectedAt: '2026-12-01 10:40', costGranularity: '시간 단위 관측',
    observedSpend: 920000, observedClicks: 1890,
    issueSummary: '주력 옵션(125ml×24입) 일시 품절 상태 · 쇼핑검색 클릭 지속 유입',
    linkedAds: [
      { adGroup: '상하목장_유기농_125ml', creative: '상하목장 유기농 멸균우유 125ml 24팩', status: '노출중', spend: 920000, clicks: 1890 },
    ],
    history: [
      { time: '2026-12-01 10:40', owner: '시스템 자동감지', status: '미처리', memo: '옵션 ID SH-ORG-125 재고 0 감지' },
      { time: '2026-12-01 11:05', owner: '김지훈 AE', status: '대응중', memo: '스토어 MD 재입고 일정(14시) 확인 중, 임시 입찰가 50% 하향 요청' },
    ],
  },
  {
    id: 'url-03',
    store: '매일다이렉트', channel: '자사몰', brand: '어메이징 오트', media: 'META',
    campaign: '어메이징오트_바리스타_SNS캠페인',
    url: 'https://direct.maeil.com/event/oat-barista',
    finalUrl: 'https://direct.maeil.com/event/oat-barista',
    httpCode: 200, urlStatus: '정상', utmStatus: '누락',
    stockStatus: '판매중', epStatus: '정상', processStatus: '미처리',
    detectedAt: '2026-12-01 08:30', costGranularity: '일 집계(감지일 전체)',
    observedSpend: 640000, observedClicks: 1120,
    issueSummary: '필수 UTM 파라미터(utm_source, utm_campaign) 누락으로 유입 귀속 불가',
    linkedAds: [
      { adGroup: '어메이징오트_홈카페_릴스', creative: '[어메이징 오트] 카페 라떼 홈레시피', status: '노출중', spend: 640000, clicks: 1120 },
    ],
    history: [
      { time: '2026-12-01 08:30', owner: '시스템 자동감지', status: '미처리', memo: 'UTM 규칙 위반 감지 (META 필수 파라미터 미포함)' },
    ],
  },
  {
    id: 'url-04',
    store: '매일유업 네이버 스토어', channel: '스토어', brand: '페레로로쉐', media: '네이버브랜드검색',
    campaign: '페레로로쉐_수능기프트_시즌캠페인',
    url: 'https://brand.naver.com/maeil/shoppingstory/detail?id=500129',
    finalUrl: 'https://brand.naver.com/maeil/products/9948120?nt_source=naver_bs',
    httpCode: 200, urlStatus: '주의(리다이렉트)', utmStatus: '정상',
    stockStatus: '확인 불가', epStatus: '미연동', processStatus: '미처리',
    detectedAt: '2026-11-30 17:20', costGranularity: '일 집계(감지일 전체)',
    observedSpend: 1150000, observedClicks: 2860,
    issueSummary: '기획전 종료 후 일반 상품 페이지로 302 리다이렉트 · 접근 제한으로 재고 미확인',
    linkedAds: [
      { adGroup: '페레로로쉐_브랜드검색_모바일', creative: '수능·연말 골든 기프트 배너', status: '노출중', spend: 1150000, clicks: 2860 },
    ],
    history: [
      { time: '2026-11-30 17:20', owner: '시스템 자동감지', status: '미처리', memo: '최종 도착 URL 변경 감지 + 크롤링 제한으로 재고 확인 불가 표기' },
    ],
  },
  {
    id: 'url-05',
    store: '셀렉스 네이버 스토어', channel: '스토어', brand: '썬화이버', media: '네이버파워링크',
    campaign: '썬화이버_당솔브_혈당케어SA',
    url: 'https://brand.naver.com/selex/products/7712041?utm_source=naver&utm_medium=sa',
    finalUrl: 'https://brand.naver.com/selex/products/7712041?utm_source=naver&utm_medium=sa',
    httpCode: 200, urlStatus: '정상', utmStatus: '정상',
    stockStatus: '판매중', epStatus: '정상', processStatus: '처리완료',
    detectedAt: '2026-11-29 14:10', costGranularity: '시간 단위 관측',
    observedSpend: 0, observedClicks: 0,
    issueSummary: '이전 EP 가격 불일치(32,900원 vs 29,900원) 수정 완료 및 정상화 확인',
    linkedAds: [
      { adGroup: '썬화이버_당솔브_핵심키워드', creative: '식후 혈당·장건강 동시 케어 당솔브', status: '노출중', spend: 780000, clicks: 1540 },
    ],
    history: [
      { time: '2026-11-29 14:10', owner: '시스템 자동감지', status: '미처리', memo: 'EP 할인가 미반영 감지' },
      { time: '2026-11-29 15:25', owner: '박서연 마케터', status: '처리완료', memo: 'EP 피드 수동 갱신 후 가격 일치 확인 (정상화 완료)' },
    ],
  },
  {
    id: 'url-06',
    store: '매일유업 네이버 스토어', channel: '스토어', brand: '매일', media: '네이버쇼핑검색',
    campaign: '매일우유_멸균팩_상시쇼핑',
    url: 'https://brand.naver.com/maeil/products/5120042?nt_source=naver&nt_medium=shopping',
    finalUrl: 'https://brand.naver.com/maeil/products/5120042?nt_source=naver&nt_medium=shopping',
    httpCode: 200, urlStatus: '정상', utmStatus: '정상',
    stockStatus: '판매중', epStatus: '정상', processStatus: '처리완료',
    detectedAt: '2026-12-01 13:00', costGranularity: '정상 점검',
    observedSpend: 0, observedClicks: 0,
    issueSummary: '접속·최종 URL·UTM·재고·EP 모든 항목 정상',
    linkedAds: [
      { adGroup: '매일우유_200ml_24입', creative: '매일우유 오리지널 멸균 200ml 24팩', status: '노출중', spend: 1180000, clicks: 2610 },
    ],
    history: [
      { time: '2026-12-01 13:00', owner: '시스템 정기점검', status: '처리완료', memo: '정기 점검 정상 통과' },
    ],
  },
];

// ==================== 1.4 광고 운영 이상 감지 ====================
export const INITIAL_ANOMALY_ITEMS = [
  {
    id: 'an-01',
    store: '매일유업 네이버 스토어', channel: '스토어', brand: '바리스타룰스', media: '카카오모먼트',
    campaign: '바리스타룰스_로어슈거_시즌프로모션',
    category: 'CPA·ROAS 이상', severity: '위험', processStatus: '미처리', isNew: true, repeatCount: 2,
    detectedAt: '2026-12-01 10:20', metric: 'ROAS', baseline: '345%', observed: '198%', deltaText: '-147%p (-42.6%)',
    compareBasis: '최근 7일 평균 대비',
    summary: '클릭당 비용(+34%) 상승과 전환율(-28%) 동시 하락으로 ROAS 위험 기준(250%) 하회',
    trend: [
      { label: 'D-4', baseline: 348, observed: 352 },
      { label: 'D-3', baseline: 346, observed: 339 },
      { label: 'D-2', baseline: 345, observed: 312 },
      { label: 'D-1', baseline: 345, observed: 244 },
      { label: '감지일', baseline: 345, observed: 198 },
    ],
    affectedRows: [
      { campaign: '바리스타룰스_로어슈거_시즌프로모션', adGroup: '비즈보드_2539_직장인', creative: '로어슈거 10입 특가 배너', spend: 1420000, clicks: 2980, conversions: 64, roas: '198%' },
      { campaign: '바리스타룰스_로어슈거_시즌프로모션', adGroup: '비즈보드_리타겟팅', creative: '디카페인 라떼 10입', spend: 480000, clicks: 1120, conversions: 38, roas: '312%' },
    ],
    history: [
      { time: '2026-12-01 10:20', owner: '시스템 자동감지', status: '미처리', memo: '위험 단계 이상 감지 · 담당자 대시보드/이메일 알림 발송 (최근 14일 내 2회차 반복)' },
    ],
  },
  {
    id: 'an-02',
    store: '셀렉스몰', channel: '자사몰', brand: '셀렉스', media: 'META_협력광고',
    campaign: '셀렉스_코어프로틴_자사몰정기구독',
    category: '전환·CVR 이상', severity: '위험', processStatus: '대응중', isNew: true, repeatCount: 1,
    detectedAt: '2026-12-01 09:30', metric: '구매전환수', baseline: '118건/일', observed: '24건/일', deltaText: '-79.7%',
    compareBasis: '전주 동일 요일 대비',
    summary: '유입 클릭은 정상(+4.2%)이나 구매전환수 급감 · URL 404 오류와 연동된 전환 손실 확인',
    trend: [
      { label: 'D-4', baseline: 115, observed: 121 },
      { label: 'D-3', baseline: 116, observed: 118 },
      { label: 'D-2', baseline: 118, observed: 124 },
      { label: 'D-1', baseline: 118, observed: 112 },
      { label: '감지일', baseline: 118, observed: 24 },
    ],
    affectedRows: [
      { campaign: '셀렉스_코어프로틴_자사몰정기구독', adGroup: '코어프로틴_4캔_리타겟팅', creative: '[셀렉스] 락토프리 4캔 정기배송', spend: 1260000, clicks: 1640, conversions: 6, roas: '62%' },
      { campaign: '셀렉스_코어프로틴_자사몰정기구독', adGroup: '코어프로틴_유사타겟_3554', creative: '[셀렉스] 근손실 예방 1일 1잔', spend: 580000, clicks: 780, conversions: 18, roas: '295%' },
    ],
    history: [
      { time: '2026-12-01 09:30', owner: '시스템 자동감지', status: '미처리', memo: '전환수 -79.7% 급감 감지' },
      { time: '2026-12-01 09:50', owner: '이수진 퍼포먼스팀', status: '대응중', memo: 'URL 모니터링 404 건과 동일 원인 확인, 신규 랜딩 URL로 교체 작업 중' },
    ],
  },
  {
    id: 'an-03',
    store: '매일유업 네이버 스토어', channel: '스토어', brand: '매일', media: '네이버쇼핑검색',
    campaign: '매일우유_멸균팩_상시쇼핑',
    category: '광고비·예산 이상', severity: '경고', processStatus: '미처리', isNew: true, repeatCount: 1,
    detectedAt: '2026-12-01 11:10', metric: '일 광고비 소진', baseline: '1,150,000원', observed: '1,680,000원', deltaText: '+46.1%',
    compareBasis: '직전 동일 기간 대비',
    summary: '오전 11시 기준 일일 예산의 78% 조기 소진 (경쟁 입찰 단가 상승으로 CPC +26%)',
    trend: [
      { label: 'D-4', baseline: 112, observed: 114 },
      { label: 'D-3', baseline: 114, observed: 119 },
      { label: 'D-2', baseline: 115, observed: 121 },
      { label: 'D-1', baseline: 115, observed: 132 },
      { label: '감지일', baseline: 115, observed: 168 },
    ],
    affectedRows: [
      { campaign: '매일우유_멸균팩_상시쇼핑', adGroup: '매일우유_200ml_24입', creative: '매일우유 오리지널 24팩', spend: 1120000, clicks: 2420, conversions: 142, roas: '418%' },
      { campaign: '매일우유_멸균팩_상시쇼핑', adGroup: '매일우유_48입_대용량', creative: '매일우유 오리지널 48팩', spend: 560000, clicks: 1140, conversions: 64, roas: '465%' },
    ],
    history: [
      { time: '2026-12-01 11:10', owner: '시스템 자동감지', status: '미처리', memo: '예산 조기 소진 경고 발송 (프로모션 예외 미등록 구간)' },
    ],
  },
  {
    id: 'an-04',
    store: '전사 공통', channel: '스토어', brand: '전체', media: '카카오모먼트',
    campaign: '카카오모먼트 전체 캠페인',
    category: '데이터 수집 오류', severity: '주의', processStatus: '대응중', isNew: false, repeatCount: 1,
    detectedAt: '2026-12-01 11:25', metric: '수집 지연', baseline: '30분 이내', observed: '2시간 지연', deltaText: '성과 이상 판정 보류',
    compareBasis: '공통 수집 상태 연동',
    summary: '카카오모먼트 API 전환 데이터 수집 2시간 지연 · 해당 구간 성과 이상 판정 자동 보류 처리',
    trend: [
      { label: '08시', baseline: 15, observed: 18 },
      { label: '09시', baseline: 15, observed: 22 },
      { label: '10시', baseline: 15, observed: 55 },
      { label: '11시', baseline: 15, observed: 115 },
      { label: '현재', baseline: 15, observed: 120 },
    ],
    affectedRows: [
      { campaign: '카카오모먼트 연동 전체', adGroup: 'API 수집 파이프라인', creative: '전환 집계 지연 구간', spend: 0, clicks: 0, conversions: 0, roas: '판정 보류' },
    ],
    history: [
      { time: '2026-12-01 11:25', owner: '공통 수집 모니터', status: '대응중', memo: '카카오모먼트 API 응답 지연 감지 → 운영 이상 목록 전달 및 오탐지 방지 보류 적용' },
    ],
  },
  {
    id: 'an-05',
    store: '매일다이렉트', channel: '자사몰', brand: '밀세라', media: '네이버GFA',
    campaign: '밀세라_저분자콜라겐_피부보습',
    category: 'CTR·CPC 이상', severity: '주의', processStatus: '처리완료', isNew: false, repeatCount: 1,
    detectedAt: '2026-11-30 16:00', metric: 'CTR', baseline: '1.42%', observed: '0.96%', deltaText: '-0.46%p (-32.4%)',
    compareBasis: '최근 7일 평균 대비',
    summary: '동일 네이티브 소재 3주 연속 노출로 클릭률 하락 · 신규 겨울 보습 소재 교체 후 회복 확인',
    trend: [
      { label: 'D-4', baseline: 1.42, observed: 1.40 },
      { label: 'D-3', baseline: 1.42, observed: 1.28 },
      { label: 'D-2', baseline: 1.42, observed: 1.12 },
      { label: 'D-1', baseline: 1.42, observed: 0.96 },
      { label: '정상화', baseline: 1.42, observed: 1.38 },
    ],
    affectedRows: [
      { campaign: '밀세라_저분자콜라겐_피부보습', adGroup: 'GFA_3049_뷰티관심사', creative: '저분자 콜라겐 2주 체험', spend: 460000, clicks: 1320, conversions: 42, roas: '356%' },
    ],
    history: [
      { time: '2026-11-30 16:00', owner: '시스템 자동감지', status: '미처리', memo: 'CTR -32.4% 하락 주의 알림' },
      { time: '2026-11-30 18:10', owner: '김지훈 AE', status: '처리완료', memo: '신규 소재 2종 교체 투입 후 CTR 1.38% 회복 (정상화 확인)' },
    ],
  },
];

export const AD_OP_STATUS_ITEMS = [
  { id: 'op-1', media: 'META', brand: '어메이징 오트', level: '소재', name: '[어메이징 오트] 비건 홈카페 릴스 v3', status: '검수 반려', reason: '영상 내 텍스트 비율 정책 검토 필요', detectedAt: '2026-12-01 09:40' },
  { id: 'op-2', media: '네이버GFA', brand: '매일바이오', level: '광고그룹', name: '매일바이오_그릭요거트_2030여성', status: '집행 중단', reason: '월간 그룹 예산 상한 도달로 자동 일시정지', detectedAt: '2026-12-01 08:15' },
  { id: 'op-3', media: '카카오모먼트', brand: '엔요', level: '캠페인', name: '엔요_100ml_가족간식_리마인드', status: '비활성화', reason: '11월 캠페인 종료일 도래 (재개 여부 확인 필요)', detectedAt: '2026-12-01 00:05' },
  { id: 'op-4', media: '네이버파워링크', brand: '메디웰', level: '소재', name: '메디웰 당뇨식 효능 표현 확장소재', status: '검수 반려', reason: '건강기능식품·특수의료용도식품 심의 문구 보완 필요', detectedAt: '2026-11-30 15:30' },
];

export const CONVERSION_TRACKING_ITEMS = [
  {
    id: 'tr-1', channel: '자사몰', brand: '셀렉스', media: 'META_협력광고',
    clickDelta: '+4.2%', convDelta: '-79.7%', eventLogStatus: 'Purchase 이벤트 수신 0건 (09:00~)',
    judgment: '장애 확정', detail: '독립 이벤트 로그(Pixel/CAPI) 구매 이벤트 수신 중단 + 404 랜딩 오류 확인',
  },
  {
    id: 'tr-2', channel: '스토어', brand: '바리스타룰스', media: '카카오모먼트',
    clickDelta: '+11.4%', convDelta: '-38.2%', eventLogStatus: '전환 로그 정상 수신 (집계 지연)',
    judgment: '추적 이상 의심', detail: '유입 대비 전환 급감 감지 · 카카오모먼트 API 지연 해소 후 재판정 필요',
  },
  {
    id: 'tr-3', channel: '자사몰', brand: '매일두유', media: '네이버파워링크',
    clickDelta: '+6.8%', convDelta: '-2.1%', eventLogStatus: '정상 수신 (GA4·네이버 전환 일치)',
    judgment: '정상', detail: '클릭·장바구니·구매 이벤트 모두 정상 범위 내 수집',
  },
];

export const INITIAL_ANOMALY_RULES = [
  { id: 'ar-1', metric: 'ROAS', scope: '전체 브랜드·매체', compareBasis: '최근 7일 평균', minVolume: '일 광고비 30만원 이상', warn: '-20%p', danger: '-35%p', duration: '2시간 지속', active: true },
  { id: 'ar-2', metric: '일 광고비 소진', scope: '전체 캠페인', compareBasis: '직전 동일 기간', minVolume: '일 예산 50만원 이상', warn: '+30%', danger: '+50%', duration: '즉시', active: true },
  { id: 'ar-3', metric: '구매전환수', scope: '자사몰·스토어 주력', compareBasis: '전주 동일 요일', minVolume: '전환 20건 이상', warn: '-30%', danger: '-50%', duration: '3시간 지속', active: true },
  { id: 'ar-4', metric: 'CTR', scope: 'DA · SNS 소재', compareBasis: '최근 7일 평균', minVolume: '노출 10만 이상', warn: '-25%', danger: '-40%', duration: '1일 지속', active: true },
];
