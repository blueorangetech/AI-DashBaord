import { AD_RECORDS, MONTHLY_FACTORS } from '../data/mockData.js';
import { PERIOD_PRESETS, COMPARE_PRESETS } from '../data/constants.js';
import { calcDiff, calcGrowthRate, safeDiv } from './format.js';

export function filterAdRecords(filters) {
  const periodPreset = PERIOD_PRESETS.find(p => p.id === filters.periodPreset) || PERIOD_PRESETS[0];
  const comparePreset = COMPARE_PRESETS.find(c => c.id === filters.comparePreset) || COMPARE_PRESETS[0];
  const scale = periodPreset.scale;
  const cmpFactor = comparePreset.factor;

  return AD_RECORDS.filter(r => {
    if (filters.business?.length && !filters.business.includes(r.business)) return false;
    if (filters.channel?.length && !filters.channel.includes(r.channel)) return false;
    if (filters.productGroup?.length && !filters.productGroup.includes(r.productGroup)) return false;
    if (filters.productLine?.length && !filters.productLine.includes(r.productLine)) return false;
    if (filters.media?.length && !filters.media.includes(r.media)) return false;
    if (filters.campaign?.length && !filters.campaign.includes(r.campaign)) return false;
    return true;
  }).map(r => ({
    ...r,
    spend: Math.round(r.spend * scale),
    impressions: Math.round(r.impressions * scale),
    clicks: Math.round(r.clicks * scale),
    quotes: Math.round(r.quotes * scale),
    conversions: Math.round(r.conversions * scale),
    adRevenue: Math.round(r.adRevenue * scale),
    prevSpend: cmpFactor ? Math.round(r.prevSpend * scale * cmpFactor) : null,
    prevImpressions: cmpFactor ? Math.round(r.prevImpressions * scale * cmpFactor) : null,
    prevClicks: cmpFactor ? Math.round(r.prevClicks * scale * cmpFactor) : null,
    prevQuotes: cmpFactor ? Math.round(r.prevQuotes * scale * cmpFactor) : null,
    prevConversions: cmpFactor ? Math.round(r.prevConversions * scale * cmpFactor) : null,
    prevAdRevenue: cmpFactor ? Math.round(r.prevAdRevenue * scale * cmpFactor) : null,
  }));
}

export function computeMetrics(sum) {
  const ctr = safeDiv(sum.clicks, sum.impressions);
  const cpc = safeDiv(sum.spend, sum.clicks);
  const quoteRate = safeDiv(sum.quotes, sum.clicks);
  const cvr = safeDiv(sum.conversions, sum.quotes);
  const clickCvr = safeDiv(sum.conversions, sum.clicks);
  const cpa = safeDiv(sum.spend, sum.conversions);
  const cpq = safeDiv(sum.spend, sum.quotes);
  const roas = sum.spend ? (sum.adRevenue / sum.spend) * 100 : null;
  const avgPremium = safeDiv(sum.adRevenue, sum.conversions);
  return {
    ...sum,
    ctr,
    cpc,
    quoteRate,
    cvr,
    clickCvr,
    cpa,
    cpq,
    roas,
    avgPremium,
  };
}

export function aggregateRecords(rows, hasCompare = true) {
  const currSum = rows.reduce(
    (acc, r) => {
      acc.spend += r.spend;
      acc.impressions += r.impressions;
      acc.clicks += r.clicks;
      acc.quotes += r.quotes;
      acc.conversions += r.conversions;
      acc.adRevenue += r.adRevenue;
      return acc;
    },
    { spend: 0, impressions: 0, clicks: 0, quotes: 0, conversions: 0, adRevenue: 0 }
  );

  const current = computeMetrics(currSum);

  if (!hasCompare) {
    return { current, previous: null, diff: null };
  }

  const prevSum = rows.reduce(
    (acc, r) => {
      acc.spend += r.prevSpend || 0;
      acc.impressions += r.prevImpressions || 0;
      acc.clicks += r.prevClicks || 0;
      acc.quotes += r.prevQuotes || 0;
      acc.conversions += r.prevConversions || 0;
      acc.adRevenue += r.prevAdRevenue || 0;
      return acc;
    },
    { spend: 0, impressions: 0, clicks: 0, quotes: 0, conversions: 0, adRevenue: 0 }
  );

  const previous = computeMetrics(prevSum);

  const diff = {
    spend: calcDiff(current.spend, previous.spend),
    spendRate: calcGrowthRate(current.spend, previous.spend),
    impressions: calcDiff(current.impressions, previous.impressions),
    impressionsRate: calcGrowthRate(current.impressions, previous.impressions),
    clicks: calcDiff(current.clicks, previous.clicks),
    clicksRate: calcGrowthRate(current.clicks, previous.clicks),
    quotes: calcDiff(current.quotes, previous.quotes),
    quotesRate: calcGrowthRate(current.quotes, previous.quotes),
    conversions: calcDiff(current.conversions, previous.conversions),
    conversionsRate: calcGrowthRate(current.conversions, previous.conversions),
    adRevenue: calcDiff(current.adRevenue, previous.adRevenue),
    adRevenueRate: calcGrowthRate(current.adRevenue, previous.adRevenue),
    ctrPp: current.ctr != null && previous.ctr != null ? (current.ctr - previous.ctr) * 100 : null,
    cpcRate: calcGrowthRate(current.cpc, previous.cpc),
    quoteRatePp: current.quoteRate != null && previous.quoteRate != null ? (current.quoteRate - previous.quoteRate) * 100 : null,
    cvrPp: current.cvr != null && previous.cvr != null ? (current.cvr - previous.cvr) * 100 : null,
    cpaRate: calcGrowthRate(current.cpa, previous.cpa),
    roasPp: current.roas != null && previous.roas != null ? current.roas - previous.roas : null,
  };

  return { current, previous, diff };
}

export function groupByDimension(rows, dimension, hasCompare = true, sortKey = 'adRevenue') {
  const total = aggregateRecords(rows, hasCompare);
  const map = new Map();
  rows.forEach(r => {
    const key = r[dimension] || '미분류';
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(r);
  });

  const items = Array.from(map.entries()).map(([label, groupRows]) => {
    const agg = aggregateRecords(groupRows, hasCompare);
    const spendShare = total.current.spend ? (agg.current.spend / total.current.spend) * 100 : 0;
    const prevSpendShare =
      hasCompare && total.previous?.spend ? (agg.previous.spend / total.previous.spend) * 100 : null;
    const revenueShare = total.current.adRevenue ? (agg.current.adRevenue / total.current.adRevenue) * 100 : 0;

    return {
      label,
      ...agg,
      spendShare,
      prevSpendShare,
      spendSharePp: prevSpendShare != null ? spendShare - prevSpendShare : null,
      revenueShare,
    };
  });

  items.sort((a, b) => (b.current[sortKey] || 0) - (a.current[sortKey] || 0));
  return { items, total };
}

export function buildMonthlyTrend(rows) {
  const base = aggregateRecords(rows, true);
  return MONTHLY_FACTORS.map(mf => {
    const currSpend = Math.round(base.current.spend * mf.curr);
    const prevSpend = Math.round((base.previous?.spend || base.current.spend * 0.9) * mf.prev);
    const currAdRevenue = Math.round(base.current.adRevenue * mf.curr);
    const prevAdRevenue = Math.round((base.previous?.adRevenue || base.current.adRevenue * 0.88) * mf.prev);
    const currConversions = Math.round(base.current.conversions * mf.curr);
    const prevConversions = Math.round((base.previous?.conversions || base.current.conversions * 0.89) * mf.prev);
    const currQuotes = Math.round(base.current.quotes * mf.curr);
    const prevQuotes = Math.round((base.previous?.quotes || base.current.quotes * 0.9) * mf.prev);
    const currRoas = currSpend ? Number(((currAdRevenue / currSpend) * 100).toFixed(1)) : 0;
    const prevRoas = prevSpend ? Number(((prevAdRevenue / prevSpend) * 100).toFixed(1)) : 0;
    const currCpa = currConversions ? Math.round(currSpend / currConversions) : 0;
    const prevCpa = prevConversions ? Math.round(prevSpend / prevConversions) : 0;

    return {
      month: mf.month,
      currAdRevenue,
      prevAdRevenue,
      currSpend,
      prevSpend,
      currConversions,
      prevConversions,
      currQuotes,
      prevQuotes,
      currRoas,
      prevRoas,
      currCpa,
      prevCpa,
    };
  });
}

export function buildFilterSummaryText(filters) {
  const parts = [];
  if (filters.business?.length) parts.push(`사업: ${filters.business.join(', ')}`);
  if (filters.productGroup?.length) parts.push(`상품군: ${filters.productGroup.join(', ')}`);
  if (filters.productLine?.length) parts.push(`세부플랜: ${filters.productLine.join(', ')}`);
  if (filters.channel?.length) parts.push(`가입채널: ${filters.channel.join(', ')}`);
  if (filters.media?.length) parts.push(`매체: ${filters.media.join(', ')}`);
  if (filters.campaign?.length) parts.push(`캠페인 ${filters.campaign.length}건`);
  return parts.length ? parts.join(' · ') : '전체 조건';
}
