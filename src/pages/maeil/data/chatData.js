import { formatMoney, formatMoneyCompact, formatNumber, formatRoas, formatSignedMoney, formatSignedPp } from '../utils/format';
import { groupByDimension } from '../utils/aggregation';

export const QUICK_QUESTIONS = [
  '이번 기간 광고매출이 가장 크게 늘어난 브랜드와 감소한 브랜드는?',
  '자사몰과 네이버 스토어의 ROAS·실매출 효율을 비교해줘',
  '예산 대비 ROAS 효율이 높은 매체와 재배분이 필요한 매체는?',
  '셀렉스 사업부의 목표 달성률과 객단가·주문수 변화를 요약해줘',
];

export const INITIAL_CHAT_HISTORY = [
  {
    id: 'hist-01',
    title: '11월 매일유업·셀렉스 광고매출 증감 TOP 원인 분석',
    date: '2026-11-30 16:40',
    scope: '2026-11-01 ~ 2026-11-30 · 전년 동기간 비교 · 전체 사업부',
    messages: [
      {
        role: 'user',
        content: '11월 광고매출 상승 1위와 하락 1위 브랜드의 핵심 원인을 정리해줘.',
      },
      {
        role: 'assistant',
        title: '11월 브랜드별 광고매출 증감 1위 요약',
        evidence: [
          '상승 1위 셀렉스: 광고매출 7억 9,580만원 (전년 동기 대비 +1억 8,210만원, +29.7%), ROAS 534% (+48.2%p), 구매전환수 17,290건으로 확대되었습니다.',
          '상승 2위 썬화이버(당솔브): 광고매출 1억 4,250만원 (+5,415만원, +61.3%), 브랜드검색 전환율 상승이 주효했습니다.',
          '하락 1위 바리스타룰스: 광고매출 4,720만원 (전년 동기 대비 -991만원, -17.4%), ROAS 281% (-36.5%p)로 효율이 둔화되었습니다.',
        ],
        operations: [
          '셀렉스 코어프로틴·프로핏 11월 네이버 쇼핑검색 상위 슬롯 입찰 강화 및 META 협력광고 3캔 번들 소재 교체 (11/04)',
          '바리스타룰스 카카오모먼트 비즈보드 소재 교체 지연(4주 이상 동일 소재 유지) 및 편의점 1+1 시즌 행사 중첩',
        ],
        hypotheses: [
          '바리스타룰스의 CTR 하락이 소재 피로도 때문인지, 겨울철 RTD 커피 비수기 수요 감소인지 최근 2주 검색량 추이 교차 확인이 필요합니다.',
          '셀렉스 프로핏의 신규 유입 비중 확대가 30일 재구매로 이어지는지 코호트 추적 점검을 권장합니다.',
        ],
        table: {
          headers: ['구분', '브랜드', '당기 광고매출', '전년 동기 대비', '당기 ROAS', 'ROAS 차이'],
          rows: [
            ['상승 1위', '셀렉스', '795,800,000원', '+182,100,000원 (+29.7%)', '534%', '+48.2%p'],
            ['상승 2위', '썬화이버', '142,500,000원', '+54,150,000원 (+61.3%)', '589%', '+81.4%p'],
            ['하락 1위', '바리스타룰스', '47,200,000원', '-9,912,000원 (-17.4%)', '281%', '-36.5%p'],
            ['하락 2위', '밀세라', '46,800,000원', '-8,892,000원 (-16.0%)', '349%', '-39.1%p'],
          ],
        },
      },
    ],
  },
  {
    id: 'hist-02',
    title: '자사몰 vs 네이버 스토어 객단가 및 교차구매 점검',
    date: '2026-11-28 11:15',
    scope: '2026-11-01 ~ 2026-11-27 · 전년 동기간 비교 · 실 매출 분석',
    messages: [
      {
        role: 'user',
        content: '자사몰과 네이버 스토어의 실매출 성장 동인이 주문수인지 객단가인지 비교해줘.',
      },
      {
        role: 'assistant',
        title: '판매채널별 실매출 성장 분해 (주문수 vs 객단가)',
        evidence: [
          '네이버 스토어 실매출은 전년 동기 대비 +19.1% 성장했으며, 주문수(+15.8%) 확대가 성장의 약 83%를 견인했습니다.',
          '자사몰(매일다이렉트·셀렉스몰) 실매출은 +18.3% 성장했고, 객단가(+3.1%)와 기존 고객 재구매 주문수(+16.8%)가 동반 상승했습니다.',
          '네이버 스토어 → 자사몰 90일 교차구매율은 7.3%(+1.2%p)로 개선된 반면, 자사몰 → 스토어는 12.8%(-0.4%p)로 안정화 추세입니다.',
        ],
        operations: [
          '자사몰 정기배송 3회차 추가 할인 및 셀렉스 4캔 대용량 번들 전용 쿠폰 발행 (11/01~)',
          '네이버 브랜드데이(11/11) 및 라이브 커머스 2회 진행으로 스토어 신규 구매자 대거 유입',
        ],
        hypotheses: [
          '자사몰 → 스토어 교차구매(12.8%)가 네이버페이 멤버십 적립 혜택에 민감하게 반응하는지 프로모션 전후 일별 이탈률 확인이 필요합니다.',
        ],
        table: {
          headers: ['판매채널', '신규 구매자', '기존 구매자', '주문수', '실매출', '객단가'],
          rows: [
            ['네이버 스토어', '28,420명 (+17.5%)', '34,680명 (+12.1%)', '81,100건', '2,988,000,000원', '36,843원'],
            ['자사몰', '11,840명 (+11.5%)', '19,260명 (+14.4%)', '44,900건', '1,858,000,000원', '41,381원'],
          ],
        },
      },
    ],
  },
  {
    id: 'hist-03',
    title: '카카오모먼트·네이버GFA 예산 재배분 검토',
    date: '2026-11-24 14:20',
    scope: '2026-11-01 ~ 2026-11-23 · 전년 동기간 비교 · 매체별 분석',
    messages: [
      {
        role: 'user',
        content: 'ROAS 하위 매체와 예산 확대 후보 매체를 숫자로 정리해줘.',
      },
      {
        role: 'assistant',
        title: '매체 믹스 효율 진단 및 예산 재배분 제안',
        evidence: [
          '네이버브랜드검색(ROAS 612%), 네이버쇼핑검색(ROAS 498%), META 협력광고(ROAS 512%)가 전체 평균 ROAS를 상회하고 있습니다.',
          '카카오모먼트(ROAS 310%, -28.4%p)와 네이버GFA(ROAS 361%, -18.2%p)는 클릭당 비용 상승과 전환율 둔화로 효율이 하락했습니다.',
        ],
        operations: [
          '카카오모먼트 비즈보드 단가 상승(11월 커머스 성수기 입찰 경쟁 심화)',
          'META 협력광고 다이나믹 카탈로그(DPA) 상품 피드 업데이트로 전환율 개선',
        ],
        hypotheses: [
          '카카오모먼트 예산을 20% 축소해 네이버쇼핑검색(셀렉스·매일우유) 및 META 협력광고로 이관 시 전체 ROAS +18~25%p 개선이 가능한지 A/B 테스트 확인이 필요합니다.',
        ],
        table: {
          headers: ['매체', '집행 광고비', '광고매출', 'ROAS', '권고 액션'],
          rows: [
            ['네이버브랜드검색', '90,500,000원', '553,700,000원', '612%', '브랜드 키워드 방어 유지'],
            ['META_협력광고', '69,600,000원', '356,600,000원', '512%', '예산 +15% 증액 검토'],
            ['네이버쇼핑검색', '130,600,000원', '649,400,000원', '497%', '주력 SKU 입찰 확대'],
            ['카카오모먼트', '31,900,000원', '99,000,000원', '310%', '소재 교체 및 예산 20% 축소 검토'],
          ],
        },
      },
    ],
  },
];

export function generateAiChatAnswer(question, { rows, total, filters, periodLabel, compareLabel, activeMenuLabel }) {
  const hasCompare = filters.comparePreset !== 'none';
  const q = question.toLowerCase();

  const byBrand = groupByDimension(rows, 'brand', hasCompare, 'adRevenue').items;
  const byMedia = groupByDimension(rows, 'media', hasCompare, 'adRevenue').items;
  const byChannel = groupByDimension(rows, 'channel', hasCompare, 'actualRevenue').items;
  const byBusiness = groupByDimension(rows, 'business', hasCompare, 'actualRevenue').items;

  const sortedByGrowth = [...byBrand].sort((a, b) => (b.diff?.adRevenue || 0) - (a.diff?.adRevenue || 0));
  const topGainer = sortedByGrowth[0];
  const topDecliner = [...byBrand].reverse().find(b => (b.diff?.adRevenue || 0) < 0);

  if (q.includes('경쟁사') || q.includes('일동후디스') || q.includes('남양') || q.includes('소구점')) {
    return {
      title: '경쟁사 모니터링 요약 (소재·소구점·외부 추정 광고비)',
      evidence: [
        '일동후디스(관측 소재 72건, +11건 · 추정 광고비 5.24억원)와 남양유업(58건, 3.92억원), 빙그레(51건, 3.18억원) 중심으로 단백질·발효유 집행이 집중되고 있습니다.',
        '소구점 비교 시 일동후디스·대상웰라이프는 기능성·성분형 비중이 높고, 빙그레·남양유업은 가격·할인 혜택형 비중이 40% 이상입니다.',
      ],
      operations: [
        '11월 말~12월 초 빙그레 더단백 네이버 브랜드데이(최대 42% 할인) 및 남양유업 테이크핏 24g 저당 신소재 투입이 관측되었습니다.',
        '연세유업 세브란스 A2 프로틴 신규 론칭 소재가 META 피드에서 신규 확인되었습니다.',
      ],
      hypotheses: [
        '경쟁사 대형 할인 프로모션 기간에 셀렉스 프로핏·코어프로틴의 네이버 쇼핑검색 클릭 점유율이 잠식되는지 주간 SOV·CPC 교차 점검이 필요합니다.',
      ],
      table: {
        headers: ['경쟁사', '관측 매체', '고유 소재', '추정 광고비(외부)', '주력 소구점'],
        rows: [
          ['일동후디스', '6개', '72건 (+11)', '5.24억원', '기능성·성분'],
          ['남양유업', '6개', '58건 (+6)', '3.92억원', '가격·혜택'],
          ['빙그레', '6개', '51건 (+11)', '3.18억원', '가격·혜택'],
          ['대상웰라이프', '5개', '42건 (+7)', '2.86억원', '기능성·성분'],
        ],
      },
    };
  }

  if (q.includes('트렌드') || q.includes('검색') || q.includes('키워드')) {
    return {
      title: '상품·검색 트렌드 및 신규 키워드 기회 요약',
      evidence: [
        '네이버 검색광고 API 절대량 기준 셀렉스 11월 검색량은 35.8만건(전월 대비 +11.2%, 전년 동기 +28.8%)으로 경쟁 브랜드 하이뮨(29.4만건)을 상회했습니다.',
        '급상승 1위는 ‘썬화이버 당솔브’(+76.4%), 연관 키워드 중 ‘식후 혈당 스파이크 식이섬유’(+78.4%, 경쟁도 낮음)가 가장 높은 성장세를 기록했습니다.',
      ],
      operations: [
        '신규 관측 키워드 ‘셀렉스 락토프리 프로틴’(4.1만건)과 ‘식후 혈당 구아검 식이섬유’(3.5만건)가 11월 신규 진입했습니다.',
      ],
      hypotheses: [
        '경쟁도가 낮은 혈당·락토프리 연관 키워드에 파워링크 확장 입찰을 선제 투입할 경우 기존 브랜드 키워드 대비 낮은 CPC로 신규 구매자를 확보할 수 있는지 테스트 검증을 권장합니다.',
      ],
      table: {
        headers: ['검색어', '브랜드', '11월 검색량', '전월 대비', '구분'],
        rows: [
          ['셀렉스 코어프로틴', '셀렉스', '128,400건', '+33.5%', '급상승'],
          ['셀렉스 프로핏', '셀렉스', '94,200건', '+45.4%', '급상승'],
          ['썬화이버 당솔브', '썬화이버', '64,200건', '+76.4%', '급상승'],
          ['셀렉스 락토프리 프로틴', '셀렉스', '41,200건', '— (신규)', '신규'],
        ],
      },
    };
  }

  if (q.includes('url') || q.includes('404') || q.includes('품절') || q.includes('이상') || q.includes('위험')) {
    return {
      title: '광고 URL · 운영 이상 감지 우선 대응 리포트',
      evidence: [
        '[1순위 · 위험] 셀렉스몰 META_협력광고 코어프로틴 4캔 URL HTTP 404 오류 및 구매전환수 -79.7%(118건→24건) 장애 확정 (영향 구간 관측 집행액 184만원).',
        '[2순위 · 위험] 바리스타룰스 카카오모먼트 ROAS -147%p(345%→198%, 14일 내 2회차 반복 발생).',
        '[3순위 · 경고] 상하목장 125ml 24입 네이버 스토어 주력 옵션 일시 품절(관측 집행액 92만원) 및 매일우유 쇼핑검색 일 예산 조기 소진(+46.1%).',
      ],
      operations: [
        '카카오모먼트 API 전환 집계 2시간 지연 건은 ‘데이터 수집 오류’로 자동 분류되어 성과 이상 오탐지 보류가 적용되었습니다.',
        '광고 자동 중지는 미적용이며 담당자 알림 및 공통 대응 이력에 조치 메모가 누적되고 있습니다.',
      ],
      hypotheses: [
        '셀렉스몰 404 랜딩 URL 교체 후 2시간 내 META CAPI Purchase 이벤트 수신 및 전환율이 정상 수준(4% 이상)으로 복구되는지 즉시 모니터링이 필요합니다.',
      ],
      table: {
        headers: ['우선순위', '대상', '이상 유형', '관측 상태', '처리 상태'],
        rows: [
          ['1순위', '셀렉스몰 · META_협력광고', 'URL 404 / 전환 장애', '전환 -79.7% · 184만원 관측', '대응중'],
          ['2순위', '바리스타룰스 · 카카오모먼트', 'CPA·ROAS 이상', 'ROAS 345%→198% (2회차)', '미처리'],
          ['3순위', '상하목장 · 네이버쇼핑검색', '주력 옵션 품절', '재고 0 · 92만원 관측', '대응중'],
          ['4순위', '어메이징 오트 · META', 'UTM 파라미터 누락', '귀속 파라미터 미포함', '미처리'],
        ],
      },
    };
  }

  if (q.includes('매체') || q.includes('예산') || q.includes('재배분')) {
    const bestMedia = [...byMedia].sort((a, b) => (b.current.roas || 0) - (a.current.roas || 0))[0];
    const worstMedia = [...byMedia].sort((a, b) => (a.current.roas || 0) - (b.current.roas || 0))[0];
    return {
      title: '현재 필터 기준 매체별 효율 및 예산 재배분 분석',
      evidence: [
        `조회 조건(${periodLabel}) 전체 광고비는 ${formatMoney(total.current.spend)}, 광고매출은 ${formatMoney(total.current.adRevenue)}, 평균 ROAS는 ${formatRoas(total.current.roas)}입니다.`,
        bestMedia ? `효율 최상위 매체는 ${bestMedia.label}(ROAS ${formatRoas(bestMedia.current.roas)}, 광고비 비중 ${bestMedia.spendShare.toFixed(1)}%)입니다.` : '매체 데이터가 부족합니다.',
        worstMedia ? `효율 점검 대상 매체는 ${worstMedia.label}(ROAS ${formatRoas(worstMedia.current.roas)}, 광고비 ${formatMoneyCompact(worstMedia.current.spend)})입니다.` : '',
      ].filter(Boolean),
      operations: [
        `${activeMenuLabel} 화면의 필터 조건과 비교기간(${compareLabel})을 그대로 인계하여 산출했습니다.`,
        '검색·쇼핑형 매체(네이버 브랜드검색·쇼핑검색)와 리타겟팅 협력광고(META_협력광고) 중심으로 전환 효율이 집중되고 있습니다.',
      ],
      hypotheses: [
        worstMedia ? `${worstMedia.label}의 저효율 캠페인 예산 15~20%를 ${bestMedia?.label || '상위 매체'}로 재배분할 경우 한계 ROAS 유지 여부를 2주간 검증할 필요가 있습니다.` : '매체별 증분 기여도(Incrementality) 테스트 확인이 필요합니다.',
      ],
      table: {
        headers: ['매체', '광고비', '광고비 비중', '광고매출', 'ROAS', '비교기 대비 ROAS'],
        rows: byMedia.slice(0, 6).map(m => [
          m.label,
          formatMoney(m.current.spend),
          `${m.spendShare.toFixed(1)}%`,
          formatMoney(m.current.adRevenue),
          formatRoas(m.current.roas),
          hasCompare ? formatSignedPp(m.diff?.roasPp) : '—',
        ]),
      },
    };
  }

  if (q.includes('채널') || q.includes('자사몰') || q.includes('스토어')) {
    return {
      title: '판매채널별(자사몰 vs 네이버 스토어) 성과 비교',
      evidence: byChannel.map(c =>
        `${c.label}: 실매출 ${formatMoney(c.current.actualRevenue)} (비중 ${c.salesShare.toFixed(1)}%), 광고매출 ${formatMoney(c.current.adRevenue)}, ROAS ${formatRoas(c.current.roas)}, 객단가 ${formatMoney(c.current.aov)}.`
      ),
      operations: [
        '네이버 스토어는 네이버 쇼핑검색·브랜드검색 기반 신규 트래픽 유입과 프로모션 전환 볼륨 비중이 높습니다.',
        '자사몰은 번들·정기배송 상품 구성으로 객단가가 스토어 대비 높게 유지되고 있습니다.',
      ],
      hypotheses: [
        '스토어 유입 신규 고객을 자사몰 정기구독으로 유도하는 동봉 쿠폰·리타겟팅 시나리오의 전환 증분 효과를 추가 검증할 필요가 있습니다.',
      ],
      table: {
        headers: ['판매채널', '광고비', '광고매출', 'ROAS', '실매출', '주문수', '객단가'],
        rows: byChannel.map(c => [
          c.label,
          formatMoney(c.current.spend),
          formatMoney(c.current.adRevenue),
          formatRoas(c.current.roas),
          formatMoney(c.current.actualRevenue),
          `${formatNumber(c.current.orders)}건`,
          formatMoney(c.current.aov),
        ]),
      },
    };
  }

  if (q.includes('셀렉스') || q.includes('목표') || q.includes('실매출') || q.includes('객단가')) {
    return {
      title: '사업구분별 실매출·주문수·객단가 및 MER 진단',
      evidence: byBusiness.map(b =>
        `${b.label}: 실매출 ${formatMoney(b.current.actualRevenue)}${hasCompare ? ` (${formatSignedMoney(b.diff?.actualRevenue)})` : ''}, 주문수 ${formatNumber(b.current.orders)}건, 객단가 ${formatMoney(b.current.aov)}, MER ${formatRoas(b.current.mer)}.`
      ),
      operations: [
        '셀렉스는 코어프로틴·프로핏·썬화이버 당솔브 주력 상품군 중심의 고객단가 번들 판매가 실매출을 견인했습니다.',
        '매일유업은 매일우유·상하목장·소화가잘되는우유 등 반복 구매형 멸균팩 라인업이 안정적인 주문수를 유지하고 있습니다.',
      ],
      hypotheses: [
        '객단가 상승이 단가 인상 효과인지 멀티팩(3캔·48입) 비중 확대인지 SKU별 판매 비중 교차 확인이 필요합니다.',
      ],
      table: {
        headers: ['사업 구분', '실매출', '매출 비중', '주문수', '판매수량', '객단가', 'MER'],
        rows: byBusiness.map(b => [
          b.label,
          formatMoney(b.current.actualRevenue),
          `${b.salesShare.toFixed(1)}%`,
          `${formatNumber(b.current.orders)}건`,
          `${formatNumber(b.current.quantity)}개`,
          formatMoney(b.current.aov),
          formatRoas(b.current.mer),
        ]),
      },
    };
  }

  // 기본: 통합 광고 성과 및 브랜드 증감 답변
  return {
    title: '조회 조건 기준 핵심 성과 및 브랜드 증감 요약',
    evidence: [
      `전체 광고비 ${formatMoney(total.current.spend)}, 매체 보고 광고매출 ${formatMoney(total.current.adRevenue)}, ROAS ${formatRoas(total.current.roas)}${hasCompare ? ` (비교기 대비 ${formatSignedPp(total.diff?.roasPp)})` : ''}입니다.`,
      topGainer ? `광고매출 상승 1위는 ${topGainer.label}으로 당기 ${formatMoney(topGainer.current.adRevenue)}${hasCompare ? ` (${formatSignedMoney(topGainer.diff?.adRevenue)})` : ''}, ROAS ${formatRoas(topGainer.current.roas)}를 기록했습니다.` : '',
      topDecliner ? `하락 1위는 ${topDecliner.label}으로 당기 ${formatMoney(topDecliner.current.adRevenue)} (${formatSignedMoney(topDecliner.diff?.adRevenue)}), ROAS ${formatRoas(topDecliner.current.roas)}입니다.` : '현재 조건에서 비교기 대비 광고매출이 감소한 브랜드는 없습니다.',
    ].filter(Boolean),
    operations: [
      `현재 인계된 컨텍스트: ${activeMenuLabel} · 조회기간 ${periodLabel} · 비교기간 ${compareLabel}`,
      '주력 브랜드(셀렉스·상하목장·매일우유·소화가잘되는우유)의 검색/협력광고 비중 확대가 전체 효율 상승을 이끌었습니다.',
    ],
    hypotheses: [
      topDecliner ? `${topDecliner.label}의 성과 하락이 소재 피로도·랜딩 페이지 가격 경쟁력·시즌 수요 중 어느 요인인지 소재별 CTR과 경쟁사 프로모션 확인이 필요합니다.` : '상위 브랜드의 예산 증액 여력(노출 점유율 한계)을 추가 점검할 필요가 있습니다.',
    ],
    table: {
      headers: ['브랜드', '광고비', '구매전환수', '광고매출', '증감액', 'ROAS'],
      rows: byBrand.slice(0, 6).map(b => [
        b.label,
        formatMoney(b.current.spend),
        `${formatNumber(b.current.conversions)}건`,
        formatMoney(b.current.adRevenue),
        hasCompare ? formatSignedMoney(b.diff?.adRevenue) : '—',
        formatRoas(b.current.roas),
      ]),
    },
  };
}
