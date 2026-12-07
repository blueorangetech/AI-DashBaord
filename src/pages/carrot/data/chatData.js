import { groupByDimension } from '../utils/aggregation';
import {
  formatMoney,
  formatMoneyCompact,
  formatNumber,
  formatPercent,
  formatRoas,
  formatSignedMoney,
  formatSignedPercent,
  formatSignedPp,
} from '../utils/format';

export const QUICK_QUESTIONS = [
  '이번 기간 계약매출이 가장 크게 성장한 상품군과 하락한 매체는?',
  '퍼마일자동차보험의 매체별 CPA·ROAS 효율을 비교해줘',
  '연동된 엑셀 시트 기준으로 예산 재배분 시뮬레이션을 제안해줘',
  '카카오모먼트 효율 하락 원인과 개선 액션을 진단해줘',
];

// 엑셀 데이터 연동 기본 워크북 샘플 (시트 편집 · 업로드 · AI 질의 연동)
export const INITIAL_WORKBOOK_SHEETS = [
  {
    id: 'sheet-media-plan',
    name: '11월_매체별_예산성과',
    updatedAt: '2026-12-07 09:15',
    columns: ['매체', '계획예산(만원)', '집행광고비(만원)', '보험료산출(건)', '가입전환(건)', '계약매출(만원)', 'ROAS(%)'],
    rows: [
      ['네이버파워링크', 14000, 13110, 39600, 7120, 111860, 853.2],
      ['네이버브랜드검색', 4000, 3820, 18240, 2140, 85600, 2240.8],
      ['META', 9600, 9180, 26970, 4455, 62735, 683.4],
      ['유튜브', 5000, 4650, 9640, 860, 36120, 776.8],
      ['네이버GFA', 4400, 3980, 9900, 1135, 21810, 548.0],
      ['카카오모먼트', 4000, 3480, 7420, 615, 23370, 671.6],
      ['구글검색', 2200, 1840, 7950, 1940, 8730, 474.5],
    ],
  },
  {
    id: 'sheet-product-kpi',
    name: '상품별_전환효율표',
    updatedAt: '2026-12-07 09:15',
    columns: ['상품군', '광고비(만원)', '보험료산출(건)', '가입건수(건)', '산출→가입CVR(%)', 'CPA(원)', '계약매출(만원)'],
    rows: [
      ['퍼마일자동차보험', 21230, 60140, 7295, 12.13, 29102, 219100],
      ['시그니처 여성건강보험', 7970, 17760, 1580, 8.90, 50443, 67080],
      ['캐롯 해외여행보험', 5120, 26640, 7770, 29.17, 6589, 31080],
      ['캐롯 운전자보험', 2460, 6480, 790, 12.19, 31139, 14220],
      ['캐롯 펫보험', 1760, 5280, 485, 9.19, 36289, 11155],
      ['주택화재·풍수해보험', 1520, 3420, 345, 10.09, 44058, 7590],
    ],
  },
];

export const INITIAL_CHAT_HISTORY = [
  {
    id: 'hist-1',
    title: '퍼마일자동차보험 vs 여성건강보험 전년 동기 효율 비교',
    date: '오늘 09:20',
    scope: '2026-11-01 ~ 2026-11-30 · 전년 동기 · 전체 조건',
    messages: [
      {
        role: 'user',
        content: '퍼마일자동차보험과 시그니처 여성건강보험의 당기 효율과 전년 동기 증감을 비교해줘',
      },
      {
        role: 'assistant',
        title: '주력 2대 상품군 성과 비교 진단',
        evidence: [
          '퍼마일자동차보험: 광고비 2.12억원, 가입 7,295건, 계약매출 21.91억원(ROAS 1,032.0%, 전년 동기 대비 +84.2%p)',
          '시그니처 여성건강보험: 광고비 7,970만원, 가입 1,580건, 계약매출 6.71억원(ROAS 841.7%, 전년 동기 대비 +46.5%p)',
        ],
        operations: [
          '퍼마일은 네이버 브랜드검색·파워링크 상위 입찰 및 META 릴스 "연 1만km 이하" 소재 집중 집행',
          '여성건강보험은 유튜브 트루뷰 3.0 브랜드 필름과 네이버 TM 상담 연계 키워드 동시 확대',
        ],
        hypotheses: [
          '퍼마일 굿드라이브 안전운전 특약 유입자의 갱신 유지율이 일반형 대비 높을 가능성 → 코호트별 재가입률 확인 필요',
          '여성건강보험 3040 타겟의 모바일 웹 즉시 산출 이탈 구간 점검 시 CM 직접 가입 비중 확대 여지 존재',
        ],
        table: {
          headers: ['상품군', '광고비', '가입건수', '계약매출', 'CPA', 'ROAS'],
          rows: [
            ['퍼마일자동차보험', '2.12억원', '7,295건', '21.91억원', '29,102원', '1,032.0%'],
            ['시그니처 여성건강보험', '7,970만원', '1,580건', '6.71억원', '50,443원', '841.7%'],
          ],
        },
      },
    ],
  },
  {
    id: 'hist-2',
    title: '카카오모먼트 효율 저하 원인 및 예산 재배분 시뮬레이션',
    date: '어제 17:40',
    scope: '2026-11-01 ~ 2026-11-30 · 연동 시트: 11월_매체별_예산성과',
    messages: [
      {
        role: 'user',
        content: '카카오모먼트 효율이 떨어진 원인과 예산 재배분 방안을 알려줘',
      },
      {
        role: 'assistant',
        title: '카카오모먼트 효율 진단 및 예산 재배분 제안',
        evidence: [
          '카카오모먼트: 광고비 3,480만원(-6.5%), 가입 615건(-11.5%), 계약매출 2.34억원(-11.5%), ROAS 671.6%(-38.4%p)',
          '비즈보드 "주유권 3만원" 소재의 클릭 대비 가입 CVR이 0.85%로 META 릴스(1.13%) 대비 0.28%p 낮음',
        ],
        operations: [
          '10월 이후 동일 비즈보드 사은품형 소재가 6주 이상 교체 없이 유지되며 피로도 누적',
          '경쟁사(삼성화재·DB손보) 네이버페이/주유권 혜택 상향으로 사은품 소구 차별성 약화',
        ],
        hypotheses: [
          '카카오모먼트 예산 중 15%(약 520만원)를 META 퍼마일 릴스·해외여행 숏폼으로 이전 시 월 계약매출 +3,400만원 기대',
          '카카오 비즈보드 내 "만기 30일 전 주행거리 절감액 계산"형 신규 소재 A/B 테스트 병행 권장',
        ],
      },
    ],
  },
];

export function generateAiChatAnswer(question, context) {
  const q = question.toLowerCase();
  const rows = context?.rows || [];
  const hasCompare = context?.filters?.comparePreset !== 'none';
  const linkedSheet = context?.linkedSheet || null;

  // 1. 연동 엑셀 시트 관련 질문
  if (linkedSheet && (q.includes('엑셀') || q.includes('시트') || q.includes('재배분') || q.includes('시뮬레이션'))) {
    const totalSpend = linkedSheet.rows.reduce((s, r) => s + (Number(r[2]) || Number(r[1]) || 0), 0);
    const totalRev = linkedSheet.rows.reduce((s, r) => s + (Number(r[5]) || Number(r[6]) || 0), 0);
    const topRow = [...linkedSheet.rows].sort((a, b) => (Number(b[5]) || 0) - (Number(a[5]) || 0))[0];
    return {
      title: `연동 엑셀 시트(${linkedSheet.name}) 기반 분석 및 시뮬레이션`,
      evidence: [
        `현재 연동 시트 '${linkedSheet.name}' (${linkedSheet.rows.length}개 행) 기준 집계 합계: 광고비 ${formatNumber(totalSpend)}만원 · 계약매출 ${formatNumber(totalRev)}만원`,
        topRow
          ? `최상위 항목 '${topRow[0]}'의 집행 지표가 시트 전체 매출의 핵심 비중을 차지하고 있습니다.`
          : '시트 내 수치 데이터를 기준으로 효율 상위·하위 구간을 자동 식별했습니다.',
      ],
      operations: [
        '우측 엑셀 시트에서 계획예산 또는 집행광고비 셀을 직접 수정하면 즉시 반영되어 재시뮬레이션할 수 있습니다.',
        '저효율 매체 예산의 15%를 ROAS 상위 매체(네이버 브랜드검색·파워링크·META 릴스)로 이동하는 시나리오를 권장합니다.',
      ],
      hypotheses: [
        '예산 증액 구간에서 네이버 파워링크 CPC 상승 탄력성을 주간 단위로 모니터링할 필요 있음',
        '수정된 시트를 엑셀(CSV)로 내보내 미디어플랜 협의안으로 바로 활용 가능',
      ],
      table: {
        headers: linkedSheet.columns.slice(0, 6),
        rows: linkedSheet.rows.slice(0, 5).map(r => r.slice(0, 6).map(v => (typeof v === 'number' ? v.toLocaleString('ko-KR') : v))),
      },
    };
  }

  // 2. 매체 관련 질문
  if (q.includes('매체') || q.includes('카카오') || q.includes('meta') || q.includes('네이버') || q.includes('유튜브')) {
    const byMedia = groupByDimension(rows, 'media', hasCompare, 'adRevenue').items;
    const best = [...byMedia].sort((a, b) => (b.current.roas || 0) - (a.current.roas || 0))[0];
    const low = [...byMedia].sort((a, b) => (a.current.roas || Infinity) - (b.current.roas || Infinity))[0];

    return {
      title: '매체별 효율 및 증감 원인 진단',
      evidence: [
        best
          ? `[최고 효율] ${best.label}: 광고비 ${formatMoneyCompact(best.current.spend)}, 계약매출 ${formatMoneyCompact(best.current.adRevenue)}, ROAS ${formatRoas(best.current.roas, 1)}, CPA ${formatMoney(best.current.cpa)}`
          : '매체 데이터가 충분하지 않습니다.',
        low
          ? `[점검 대상] ${low.label}: 광고비 ${formatMoneyCompact(low.current.spend)}, 계약매출 ${formatMoneyCompact(low.current.adRevenue)}, ROAS ${formatRoas(low.current.roas, 1)}, CPA ${formatMoney(low.current.cpa)}`
          : '전체 매체가 기준 효율 범위 내에서 운영 중입니다.',
      ],
      operations: [
        '검색 매체(네이버 브랜드검색·파워링크)는 고의도 보험료 산출 트래픽 유입으로 평균 ROAS 1,000% 이상 유지',
        '디스플레이/피드 매체는 소재 피로도 및 사은품 소구 중첩 여부에 따라 CVR 편차가 크게 발생',
      ],
      hypotheses: [
        `${low?.label || '하위 매체'}의 소재 교체 및 "주행거리 절감액 계산" 직관형 랜딩 적용 시 산출 전환율 개선 여부 검증 필요`,
        `${best?.label || '상위 매체'}의 노출 점유율(IS) 여유 구간 확인 후 일 예산 증액 테스트 권장`,
      ],
      table: {
        headers: ['매체', '광고비', '가입전환', '계약매출', 'CPA', 'ROAS'],
        rows: byMedia.slice(0, 5).map(m => [
          m.label,
          formatMoneyCompact(m.current.spend),
          `${formatNumber(m.current.conversions)}건`,
          formatMoneyCompact(m.current.adRevenue),
          formatMoney(m.current.cpa),
          formatRoas(m.current.roas, 1),
        ]),
      },
    };
  }

  // 3. 기본: 상품군 / 전사 성장·하락 진단
  const byProd = groupByDimension(rows, 'productGroup', hasCompare, 'adRevenue').items;
  const topGain = [...byProd].sort((a, b) => (b.diff?.adRevenue || b.current.adRevenue) - (a.diff?.adRevenue || a.current.adRevenue))[0];
  const topDrop = [...byProd].sort((a, b) => (a.diff?.adRevenue || 0) - (b.diff?.adRevenue || 0))[0];

  return {
    title: `${context?.activeMenuLabel || '통합 성과'} 기준 AI 핵심 진단`,
    evidence: [
      topGain
        ? `[성장 1위] ${topGain.label}: 계약매출 ${formatMoneyCompact(topGain.current.adRevenue)}${hasCompare && topGain.diff ? ` (${formatSignedMoney(topGain.diff.adRevenue)}, ${formatSignedPercent(topGain.diff.adRevenueRate)})` : ''} · ROAS ${formatRoas(topGain.current.roas, 1)}`
        : '조회 조건에 해당하는 상품군 데이터가 없습니다.',
      topDrop && topDrop.label !== topGain?.label
        ? `[점검 상품] ${topDrop.label}: 계약매출 ${formatMoneyCompact(topDrop.current.adRevenue)}${hasCompare && topDrop.diff ? ` (${formatSignedMoney(topDrop.diff.adRevenue)}, ${formatSignedPp(topDrop.diff.roasPp)})` : ''} · 산출→가입 CVR ${formatPercent(topDrop.current.cvr, 2)}`
        : `전체 필터 합계 가입전환 ${formatNumber(context?.total?.current?.conversions)}건 · 평균 ROAS ${formatRoas(context?.total?.current?.roas, 1)}`,
    ],
    operations: [
      '퍼마일자동차보험 릴스·검색 캠페인과 해외여행보험 1분 가입 소재가 전사 전환 성장을 견인',
      '한화 시그니처 여성건강보험 3.0 유튜브·TM 연계 캠페인의 고객단가 전환 비중 확대',
    ],
    hypotheses: [
      '겨울 성수기(12~1월) 해외여행 수요 급증에 맞춰 출국 직전 모바일 타겟팅 예산 선제 확대 필요',
      '소재 A/B 테스트 비교 탭에서 주행거리 절감형 vs 안전운전 할인형 소재의 타겟별 승률 검증 권장',
    ],
    table: {
      headers: ['상품군', '광고비', '산출수', '가입건수', '계약매출', 'ROAS'],
      rows: byProd.slice(0, 5).map(p => [
        p.label,
        formatMoneyCompact(p.current.spend),
        `${formatNumber(p.current.quotes)}건`,
        `${formatNumber(p.current.conversions)}건`,
        formatMoneyCompact(p.current.adRevenue),
        formatRoas(p.current.roas, 1),
      ]),
    },
  };
}
