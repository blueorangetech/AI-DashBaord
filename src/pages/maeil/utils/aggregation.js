import { AD_RECORDS, MONTHLY_WEIGHTS } from '../data/mockData';
import { PERIOD_PRESETS, COMPARE_PRESETS, INFLOW_CHANNELS } from '../data/constants';
import { safeDiv, calcDiff, calcGrowthRate } from './format';

export function filterAdRecords(filters) {
  const periodPreset = PERIOD_PRESETS.find(p => p.id === filters.periodPreset) || PERIOD_PRESETS[0];
  const comparePreset = COMPARE_PRESETS.find(c => c.id === filters.comparePreset) || COMPARE_PRESETS[0];
  const scale = periodPreset.scale;
  const cmpFactor = comparePreset.factor;
  const hasCompare = comparePreset.id !== 'none';

  return AD_RECORDS.filter(row => {
    if (filters.business.length && !filters.business.includes(row.business)) return false;
    if (filters.channel.length && !filters.channel.includes(row.channel)) return false;
    if (filters.brand.length && !filters.brand.includes(row.brand)) return false;
    if (filters.brandLine.length && !filters.brandLine.includes(row.brandLine)) return false;
    if (filters.category.length && !filters.category.includes(row.category)) return false;
    if (filters.media.length && !filters.media.includes(row.media)) return false;
    if (filters.campaign.length && !filters.campaign.includes(row.campaign)) return false;
    if (filters.product.length && !filters.product.includes(row.product)) return false;
    return true;
  }).map(row => ({
    ...row,
    spend: Math.round(row.spend * scale),
    impressions: Math.round(row.impressions * scale),
    clicks: Math.round(row.clicks * scale),
    conversions: Math.round(row.conversions * scale),
    adRevenue: Math.round(row.adRevenue * scale),
    actualRevenue: Math.round(row.actualRevenue * scale),
    orders: Math.round(row.orders * scale),
    quantity: Math.round(row.quantity * scale),
    prevSpend: hasCompare ? Math.round(row.prevSpend * scale * cmpFactor) : null,
    prevImpressions: hasCompare ? Math.round(row.prevImpressions * scale * cmpFactor) : null,
    prevClicks: hasCompare ? Math.round(row.prevClicks * scale * cmpFactor) : null,
    prevConversions: hasCompare ? Math.round(row.prevConversions * scale * cmpFactor) : null,
    prevAdRevenue: hasCompare ? Math.round(row.prevAdRevenue * scale * cmpFactor) : null,
    prevActualRevenue: hasCompare ? Math.round(row.prevActualRevenue * scale * cmpFactor) : null,
    prevOrders: hasCompare ? Math.round(row.prevOrders * scale * cmpFactor) : null,
    prevQuantity: hasCompare ? Math.round(row.prevQuantity * scale * cmpFactor) : null,
  }));
}

export function computeMetrics(raw) {
  const ctr = safeDiv(raw.clicks, raw.impressions);
  const cpc = safeDiv(raw.spend, raw.clicks);
  const cvr = safeDiv(raw.conversions, raw.clicks);
  const cpa = safeDiv(raw.spend, raw.conversions);
  const roas = raw.spend ? (raw.adRevenue / raw.spend) * 100 : null;
  const aov = safeDiv(raw.actualRevenue, raw.orders);
  const mer = raw.spend ? (raw.actualRevenue / raw.spend) * 100 : null;
  return { ...raw, ctr, cpc, cvr, cpa, roas, aov, mer };
}

export function aggregateRecords(rows, hasCompare = true) {
  const currRaw = {
    spend: 0,
    impressions: 0,
    clicks: 0,
    conversions: 0,
    adRevenue: 0,
    actualRevenue: 0,
    orders: 0,
    quantity: 0,
  };
  const prevRaw = {
    spend: 0,
    impressions: 0,
    clicks: 0,
    conversions: 0,
    adRevenue: 0,
    actualRevenue: 0,
    orders: 0,
    quantity: 0,
  };

  for (const r of rows) {
    currRaw.spend += r.spend;
    currRaw.impressions += r.impressions;
    currRaw.clicks += r.clicks;
    currRaw.conversions += r.conversions;
    currRaw.adRevenue += r.adRevenue;
    currRaw.actualRevenue += r.actualRevenue;
    currRaw.orders += r.orders;
    currRaw.quantity += r.quantity;
    if (hasCompare && r.prevSpend != null) {
      prevRaw.spend += r.prevSpend;
      prevRaw.impressions += r.prevImpressions;
      prevRaw.clicks += r.prevClicks;
      prevRaw.conversions += r.prevConversions;
      prevRaw.adRevenue += r.prevAdRevenue;
      prevRaw.actualRevenue += r.prevActualRevenue;
      prevRaw.orders += r.prevOrders;
      prevRaw.quantity += r.prevQuantity;
    }
  }

  const current = computeMetrics(currRaw);
  const previous = hasCompare ? computeMetrics(prevRaw) : null;

  const diff = hasCompare
    ? {
      spend: calcDiff(current.spend, previous.spend),
      spendRate: calcGrowthRate(current.spend, previous.spend),
      impressions: calcDiff(current.impressions, previous.impressions),
      impressionsRate: calcGrowthRate(current.impressions, previous.impressions),
      clicks: calcDiff(current.clicks, previous.clicks),
      clicksRate: calcGrowthRate(current.clicks, previous.clicks),
      ctrPp: current.ctr != null && previous.ctr != null ? (current.ctr - previous.ctr) * 100 : null,
      cpc: calcDiff(current.cpc, previous.cpc),
      cpcRate: calcGrowthRate(current.cpc, previous.cpc),
      conversions: calcDiff(current.conversions, previous.conversions),
      conversionsRate: calcGrowthRate(current.conversions, previous.conversions),
      adRevenue: calcDiff(current.adRevenue, previous.adRevenue),
      adRevenueRate: calcGrowthRate(current.adRevenue, previous.adRevenue),
      cvrPp: current.cvr != null && previous.cvr != null ? (current.cvr - previous.cvr) * 100 : null,
      cpa: calcDiff(current.cpa, previous.cpa),
      cpaRate: calcGrowthRate(current.cpa, previous.cpa),
      roasPp: current.roas != null && previous.roas != null ? current.roas - previous.roas : null,
      actualRevenue: calcDiff(current.actualRevenue, previous.actualRevenue),
      actualRevenueRate: calcGrowthRate(current.actualRevenue, previous.actualRevenue),
      orders: calcDiff(current.orders, previous.orders),
      ordersRate: calcGrowthRate(current.orders, previous.orders),
      quantity: calcDiff(current.quantity, previous.quantity),
      quantityRate: calcGrowthRate(current.quantity, previous.quantity),
      aov: calcDiff(current.aov, previous.aov),
      aovRate: calcGrowthRate(current.aov, previous.aov),
      merPp: current.mer != null && previous.mer != null ? current.mer - previous.mer : null,
    }
    : null;

  return { current, previous, diff };
}

// 판매채널별 7대 유입경로 실매출·주문·판매수량 분배 가중치 (합계 = 1.0)
const INFLOW_SHARE_BY_CHANNEL = {
  스토어: {
    '네이버 서비스': { curr: 0.31, prev: 0.30 },
    '네이버 검색': { curr: 0.22, prev: 0.23 },
    '네이버 광고': { curr: 0.19, prev: 0.17 },
    '네이버 광고 외 마케팅채널': { curr: 0.10, prev: 0.10 },
    직유입: { curr: 0.08, prev: 0.09 },
    '네이버 외부': { curr: 0.06, prev: 0.07 },
    '사용자 정의': { curr: 0.04, prev: 0.04 },
  },
  자사몰: {
    '네이버 서비스': { curr: 0.07, prev: 0.08 },
    '네이버 검색': { curr: 0.15, prev: 0.16 },
    '네이버 광고': { curr: 0.17, prev: 0.16 },
    '네이버 광고 외 마케팅채널': { curr: 0.29, prev: 0.26 },
    직유입: { curr: 0.19, prev: 0.21 },
    '네이버 외부': { curr: 0.06, prev: 0.06 },
    '사용자 정의': { curr: 0.07, prev: 0.07 },
  },
};

const NAVER_AD_MEDIA = new Set([
  '네이버파워링크',
  '네이버쇼핑검색',
  '네이버브랜드검색',
  '네이버GFA',
]);

function groupByInflowChannel(rows, hasCompare = true, sortMetric = 'actualRevenue') {
  const total = aggregateRecords(rows, hasCompare);
  const buckets = new Map(
    INFLOW_CHANNELS.map(ch => [
      ch.label,
      {
        curr: { spend: 0, impressions: 0, clicks: 0, conversions: 0, adRevenue: 0, actualRevenue: 0, orders: 0, quantity: 0 },
        prev: { spend: 0, impressions: 0, clicks: 0, conversions: 0, adRevenue: 0, actualRevenue: 0, orders: 0, quantity: 0 },
      },
    ])
  );

  for (const row of rows) {
    const shares = INFLOW_SHARE_BY_CHANNEL[row.channel] || INFLOW_SHARE_BY_CHANNEL.스토어;
    const adChannel = NAVER_AD_MEDIA.has(row.media) ? '네이버 광고' : '네이버 광고 외 마케팅채널';

    const adBucket = buckets.get(adChannel);
    if (adBucket) {
      adBucket.curr.spend += row.spend;
      adBucket.curr.impressions += row.impressions;
      adBucket.curr.clicks += row.clicks;
      adBucket.curr.conversions += row.conversions;
      adBucket.curr.adRevenue += row.adRevenue;
      if (hasCompare && row.prevSpend != null) {
        adBucket.prev.spend += row.prevSpend;
        adBucket.prev.impressions += row.prevImpressions;
        adBucket.prev.clicks += row.prevClicks;
        adBucket.prev.conversions += row.prevConversions;
        adBucket.prev.adRevenue += row.prevAdRevenue;
      }
    }

    for (const ch of INFLOW_CHANNELS) {
      const w = shares[ch.label] || { curr: 0, prev: 0 };
      const b = buckets.get(ch.label);
      b.curr.actualRevenue += Math.round(row.actualRevenue * w.curr);
      b.curr.orders += Math.round(row.orders * w.curr);
      b.curr.quantity += Math.round(row.quantity * w.curr);
      if (hasCompare && row.prevActualRevenue != null) {
        b.prev.actualRevenue += Math.round(row.prevActualRevenue * w.prev);
        b.prev.orders += Math.round(row.prevOrders * w.prev);
        b.prev.quantity += Math.round(row.prevQuantity * w.prev);
      }
    }
  }

  // 반올림 오차 보정 (최대 유입경로에 합계 정합성 맞춤)
  const keys = ['actualRevenue', 'orders', 'quantity'];
  const bucketList = [...buckets.values()];
  if (bucketList.length > 0 && rows.length > 0) {
    const anchor = bucketList.reduce((max, b) => (b.curr.actualRevenue > max.curr.actualRevenue ? b : max), bucketList[0]);
    for (const k of keys) {
      const currSum = bucketList.reduce((s, b) => s + b.curr[k], 0);
      anchor.curr[k] += total.current[k] - currSum;
      if (hasCompare && total.previous) {
        const prevSum = bucketList.reduce((s, b) => s + b.prev[k], 0);
        anchor.prev[k] += total.previous[k] - prevSum;
      }
    }
  }

  const items = INFLOW_CHANNELS.map(ch => {
    const b = buckets.get(ch.label);
    const current = computeMetrics(b.curr);
    const previous = hasCompare ? computeMetrics(b.prev) : null;
    const diff = hasCompare
      ? {
        spend: calcDiff(current.spend, previous.spend),
        spendRate: calcGrowthRate(current.spend, previous.spend),
        actualRevenue: calcDiff(current.actualRevenue, previous.actualRevenue),
        actualRevenueRate: calcGrowthRate(current.actualRevenue, previous.actualRevenue),
        orders: calcDiff(current.orders, previous.orders),
        ordersRate: calcGrowthRate(current.orders, previous.orders),
        quantity: calcDiff(current.quantity, previous.quantity),
        quantityRate: calcGrowthRate(current.quantity, previous.quantity),
        aov: calcDiff(current.aov, previous.aov),
        aovRate: calcGrowthRate(current.aov, previous.aov),
        merPp: current.mer != null && previous.mer != null ? current.mer - previous.mer : null,
      }
      : null;

    const salesShare = total.current.actualRevenue ? (current.actualRevenue / total.current.actualRevenue) * 100 : 0;
    const prevSalesShare =
      hasCompare && total.previous?.actualRevenue
        ? (previous.actualRevenue / total.previous.actualRevenue) * 100
        : null;

    return {
      key: ch.label,
      label: ch.label,
      color: ch.color,
      isAd: ch.isAd,
      current,
      previous,
      diff,
      salesShare,
      prevSalesShare,
      salesSharePp: prevSalesShare != null ? salesShare - prevSalesShare : null,
      spendShare: total.current.spend ? (current.spend / total.current.spend) * 100 : 0,
      prevSpendShare: hasCompare && total.previous?.spend ? (previous.spend / total.previous.spend) * 100 : null,
      spendSharePp: null,
    };
  });

  items.sort((a, b) => (b.current[sortMetric] || 0) - (a.current[sortMetric] || 0));
  return { items, total };
}

export function groupByDimension(rows, dimensionKey, hasCompare = true, sortMetric = 'adRevenue') {
  if (dimensionKey === 'inflow') {
    return groupByInflowChannel(rows, hasCompare, sortMetric);
  }
  const map = new Map();
  for (const row of rows) {
    const key = row[dimensionKey] || '미분류';
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(row);
  }
  const total = aggregateRecords(rows, hasCompare);
  const items = [...map.entries()].map(([key, groupRows]) => {
    const agg = aggregateRecords(groupRows, hasCompare);
    const salesShare = total.current.actualRevenue ? (agg.current.actualRevenue / total.current.actualRevenue) * 100 : 0;
    const prevSalesShare =
      hasCompare && total.previous?.actualRevenue
        ? (agg.previous.actualRevenue / total.previous.actualRevenue) * 100
        : null;
    const spendShare = total.current.spend ? (agg.current.spend / total.current.spend) * 100 : 0;
    const prevSpendShare =
      hasCompare && total.previous?.spend ? (agg.previous.spend / total.previous.spend) * 100 : null;
    return {
      key,
      label: key,
      ...agg,
      salesShare,
      prevSalesShare,
      salesSharePp: prevSalesShare != null ? salesShare - prevSalesShare : null,
      spendShare,
      prevSpendShare,
      spendSharePp: prevSpendShare != null ? spendShare - prevSpendShare : null,
    };
  });

  items.sort((a, b) => (b.current[sortMetric] || 0) - (a.current[sortMetric] || 0));
  return { items, total };
}

export function buildMonthlyTrend(rows) {
  const base = aggregateRecords(rows, true);
  return MONTHLY_WEIGHTS.map(m => {
    const currSpend = Math.round(base.current.spend * m.curr);
    const prevSpend = Math.round((base.previous?.spend || base.current.spend * 0.88) * m.prev);
    const currAdRev = Math.round(base.current.adRevenue * m.curr * (m.isCurrentMonth ? 1 : 0.98 + (m.curr - 0.9) * 0.08));
    const prevAdRev = Math.round((base.previous?.adRevenue || base.current.adRevenue * 0.85) * m.prev);
    const currImp = Math.round(base.current.impressions * m.curr);
    const prevImp = Math.round((base.previous?.impressions || base.current.impressions * 0.9) * m.prev);
    const currClk = Math.round(base.current.clicks * m.curr);
    const prevClk = Math.round((base.previous?.clicks || base.current.clicks * 0.88) * m.prev);
    const currActRev = Math.round(base.current.actualRevenue * m.curr);
    const prevActRev = Math.round((base.previous?.actualRevenue || base.current.actualRevenue * 0.86) * m.prev);
    const currOrders = Math.round(base.current.orders * m.curr);
    const prevOrders = Math.round((base.previous?.orders || base.current.orders * 0.87) * m.prev);
    const currQty = Math.round(base.current.quantity * m.curr);
    const prevQty = Math.round((base.previous?.quantity || base.current.quantity * 0.87) * m.prev);

    return {
      month: m.isCurrentMonth ? `${m.month}(진행)` : m.month,
      isCurrentMonth: !!m.isCurrentMonth,
      currSpend,
      prevSpend,
      currAdRevenue: currAdRev,
      prevAdRevenue: prevAdRev,
      currImpressions: currImp,
      prevImpressions: prevImp,
      currClicks: currClk,
      prevClicks: prevClk,
      currRoas: currSpend ? Math.round((currAdRev / currSpend) * 100) : 0,
      prevRoas: prevSpend ? Math.round((prevAdRev / prevSpend) * 100) : 0,
      currActualRevenue: currActRev,
      prevActualRevenue: prevActRev,
      currOrders,
      prevOrders,
      currQuantity: currQty,
      prevQuantity: prevQty,
      currMer: currSpend ? Math.round((currActRev / currSpend) * 100) : 0,
      prevMer: prevSpend ? Math.round((prevActRev / prevSpend) * 100) : 0,
    };
  });
}

// 조회기간 한정 일별 유입경로 성과 추이 (실 매출 분석 > 통합 매출 현황)
export function buildInflowDailyTrend(rows, periodStart, periodEnd, metricKey = 'actualRevenue') {
  const { items } = groupByInflowChannel(rows, false, 'actualRevenue');
  const start = new Date(`${periodStart || '2026-11-01'}T00:00:00`);
  const end = new Date(`${periodEnd || '2026-11-30'}T00:00:00`);
  const validRange = !Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && end >= start;
  const totalDays = validRange ? Math.min(62, Math.max(1, Math.round((end - start) / 86400000) + 1)) : 14;

  // 요일 + 월초/중순 프로모션 파형 가중치
  const dayWeights = [];
  for (let i = 0; i < totalDays; i++) {
    const d = new Date(start.getTime() + i * 86400000);
    const dow = d.getDay();
    const dom = d.getDate();
    const dowFactor = dow === 0 || dow === 6 ? 1.12 : dow === 1 ? 1.18 : dow === 3 ? 1.04 : 0.92;
    const promoBoost = dom === 1 || dom === 11 || dom === 15 || dom === 25 ? 1.24 : 1.0;
    const wave = 0.94 + 0.12 * Math.sin((i + 1) * 0.72);
    dayWeights.push(dowFactor * promoBoost * wave);
  }
  const weightSum = dayWeights.reduce((s, w) => s + w, 0) || 1;

  const channelTotals = new Map(items.map(it => [it.key, it.current[metricKey] || 0]));

  return dayWeights.map((w, idx) => {
    const d = new Date(start.getTime() + idx * 86400000);
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const point = {
      date: `${mm}.${dd}`,
      fullDate: `${d.getFullYear()}-${mm}-${dd}`,
      total: 0,
    };

    INFLOW_CHANNELS.forEach((ch, chIdx) => {
      const baseTotal = channelTotals.get(ch.label) || 0;
      const microJitter = 0.92 + 0.16 * Math.abs(Math.sin((idx + 2) * (chIdx + 1.3) * 0.65));
      const val = Math.round((baseTotal * (w / weightSum)) * (totalDays === 1 ? 1 : microJitter));
      point[ch.label] = val;
      point.total += val;
    });

    return point;
  });
}

// 실 매출 분석 > 상품별 분석: 월별 방문분석 매출 성과 추이 (2026 vs 2025)
export function buildMonthlyVisitSalesTrend(rows) {
  const baseTrend = buildMonthlyTrend(rows);
  return baseTrend.map((m, idx) => {
    // 상품 상세 방문자수(유기·광고 합산 방문수) 모델링: 클릭 + 오가닉 방문 배수 적용
    const organicFactorCurr = 2.65 + 0.14 * Math.sin((idx + 1) * 0.7);
    const organicFactorPrev = 2.52 + 0.12 * Math.sin((idx + 1) * 0.7);
    const currVisits = Math.max(m.currOrders * 4, Math.round(m.currClicks * organicFactorCurr));
    const prevVisits = Math.max(m.prevOrders * 4, Math.round(m.prevClicks * organicFactorPrev));
    const currVisitCvr = currVisits ? Number(((m.currOrders / currVisits) * 100).toFixed(2)) : 0;
    const prevVisitCvr = prevVisits ? Number(((m.prevOrders / prevVisits) * 100).toFixed(2)) : 0;

    return {
      ...m,
      currVisits,
      prevVisits,
      currVisitCvr,
      prevVisitCvr,
    };
  });
}

function hashSeed(text) {
  let h = 0;
  for (let i = 0; i < text.length; i += 1) {
    h = (h * 31 + text.charCodeAt(i)) % 1000003;
  }
  return h;
}

// 실 매출 분석 > 상품별 분석: 브랜드 / 브랜드라인별 7대 유입경로 누적 데이터
export function buildInflowByDimension(
  rows,
  dimensionKey = 'brand',
  metricKey = 'actualRevenue',
  maxItems = 12
) {
  const grouped = new Map();
  for (const row of rows) {
    const rawKey = row[dimensionKey] || '미분류(미등록 브랜드)';
    const label = rawKey === '미분류(미등록 브랜드)' ? '미분류' : rawKey;
    if (!grouped.has(label)) {
      grouped.set(label, { label, rawKey, rows: [], total: 0 });
    }
    const entry = grouped.get(label);
    entry.rows.push(row);
    entry.total += row[metricKey] || 0;
  }

  const sorted = [...grouped.values()]
    .filter(item => item.total > 0)
    .sort((a, b) => b.total - a.total)
    .slice(0, maxItems);

  return sorted.map(item => {
    const seed = hashSeed(`${dimensionKey}:${item.label}`);
    const channelTotals = new Map(INFLOW_CHANNELS.map(ch => [ch.label, 0]));

    for (const row of item.rows) {
      const baseShares = INFLOW_SHARE_BY_CHANNEL[row.channel] || INFLOW_SHARE_BY_CHANNEL.스토어;
      const weighted = INFLOW_CHANNELS.map((ch, chIdx) => {
        const baseW = baseShares[ch.label]?.curr || 0;
        const delta = 0.84 + ((seed + chIdx * 37) % 33) / 100; // 0.84 ~ 1.16 브랜드별 고유 유입 믹스 편차
        return { label: ch.label, weight: baseW * delta };
      });
      const weightSum = weighted.reduce((s, w) => s + w.weight, 0) || 1;
      const rowVal = row[metricKey] || 0;

      weighted.forEach(w => {
        const prev = channelTotals.get(w.label) || 0;
        channelTotals.set(w.label, prev + Math.round((rowVal * w.weight) / weightSum));
      });
    }

    // 반올림 오차를 최대 유입경로에 보정해 항목 합계 정합성 유지
    let sumAllocated = 0;
    let maxChannel = INFLOW_CHANNELS[0].label;
    let maxVal = -1;
    INFLOW_CHANNELS.forEach(ch => {
      const v = channelTotals.get(ch.label) || 0;
      sumAllocated += v;
      if (v > maxVal) {
        maxVal = v;
        maxChannel = ch.label;
      }
    });
    channelTotals.set(maxChannel, Math.max(0, (channelTotals.get(maxChannel) || 0) + (item.total - sumAllocated)));

    const point = {
      label: item.label,
      rawKey: item.rawKey,
      total: item.total,
      topChannel: maxChannel,
      topChannelShare: item.total ? ((channelTotals.get(maxChannel) || 0) / item.total) * 100 : 0,
    };

    INFLOW_CHANNELS.forEach(ch => {
      point[ch.label] = channelTotals.get(ch.label) || 0;
    });

    return point;
  });
}

export function buildFilterSummaryText(filters) {
  const parts = [];
  if (filters.business.length) parts.push(`사업구분: ${filters.business.join(', ')}`);
  if (filters.channel.length) parts.push(`판매채널: ${filters.channel.join(', ')}`);
  if (filters.brand.length) parts.push(`브랜드: ${filters.brand.slice(0, 3).join(', ')}${filters.brand.length > 3 ? ` 외 ${filters.brand.length - 3}건` : ''}`);
  if (filters.brandLine.length) parts.push(`브랜드라인: ${filters.brandLine.slice(0, 2).join(', ')}${filters.brandLine.length > 2 ? ` 외 ${filters.brandLine.length - 2}건` : ''}`);
  if (filters.category.length) parts.push(`카테고리: ${filters.category.slice(0, 2).join(', ')}${filters.category.length > 2 ? ` 외 ${filters.category.length - 2}건` : ''}`);
  if (filters.media.length) parts.push(`매체: ${filters.media.slice(0, 2).join(', ')}${filters.media.length > 2 ? ` 외 ${filters.media.length - 2}건` : ''}`);
  if (filters.campaign.length) parts.push(`캠페인: ${filters.campaign.length}건`);
  if (filters.product.length) parts.push(`상품: ${filters.product.length}건`);
  return parts.length ? parts.join(' | ') : '전체 조건';
}
