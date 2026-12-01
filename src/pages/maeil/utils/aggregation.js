import { AD_RECORDS, MONTHLY_WEIGHTS } from '../data/mockData';
import { PERIOD_PRESETS, COMPARE_PRESETS } from '../data/constants';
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

export function groupByDimension(rows, dimensionKey, hasCompare = true, sortMetric = 'adRevenue') {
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
