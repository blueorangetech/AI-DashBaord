// 공통 수치 포맷 및 증감 산식 유틸
// 증감액 = 당기 - 비교기
// 증감률 = (당기 - 비교기) / 비교기 * 100
// 비율 차이 = %p (당기% - 비교기%)
// 비교기 0 또는 미수집은 증감률 '—'

export const safeDiv = (num, den) => (den && den !== 0 ? num / den : null);

export const formatNumber = value => {
  if (value == null || Number.isNaN(value)) return '—';
  return Math.round(value).toLocaleString('ko-KR');
};

export const formatMoney = value => {
  if (value == null || Number.isNaN(value)) return '—';
  const sign = value < 0 ? '-' : '';
  return `${sign}${Math.round(Math.abs(value)).toLocaleString('ko-KR')}원`;
};

export const formatMoneyCompact = value => {
  if (value == null || Number.isNaN(value)) return '—';
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 100000000) {
    return `${sign}${(abs / 100000000).toLocaleString('ko-KR', { maximumFractionDigits: 2 })}억원`;
  }
  if (abs >= 10000) {
    return `${sign}${Math.round(abs / 10000).toLocaleString('ko-KR')}만원`;
  }
  return `${sign}${Math.round(abs).toLocaleString('ko-KR')}원`;
};

export const formatCompactAxis = (value, isMoney = true) => {
  if (value == null || Number.isNaN(value)) return '';
  const abs = Math.abs(value);
  if (abs >= 100000000) return `${(value / 100000000).toFixed(1)}억`;
  if (abs >= 10000) return `${Math.round(value / 10000).toLocaleString('ko-KR')}만`;
  return isMoney ? Math.round(value).toLocaleString('ko-KR') : Math.round(value).toLocaleString('ko-KR');
};

export const formatPercent = (ratioValue, digits = 1) => {
  if (ratioValue == null || Number.isNaN(ratioValue)) return '—';
  return `${(ratioValue * 100).toFixed(digits)}%`;
};

export const formatRoas = (roasPercent, digits = 0) => {
  if (roasPercent == null || Number.isNaN(roasPercent)) return '—';
  return `${roasPercent.toLocaleString('ko-KR', { minimumFractionDigits: digits, maximumFractionDigits: digits })}%`;
};

export const calcDiff = (current, previous) => {
  if (current == null || previous == null) return null;
  return current - previous;
};

export const calcGrowthRate = (current, previous) => {
  if (current == null || previous == null || previous === 0) return null;
  return ((current - previous) / previous) * 100;
};

export const formatSignedMoney = value => {
  if (value == null || Number.isNaN(value)) return '—';
  const sign = value > 0 ? '+' : value < 0 ? '-' : '';
  return `${sign}${Math.round(Math.abs(value)).toLocaleString('ko-KR')}원`;
};

export const formatSignedNumber = value => {
  if (value == null || Number.isNaN(value)) return '—';
  const sign = value > 0 ? '+' : value < 0 ? '-' : '';
  return `${sign}${Math.round(Math.abs(value)).toLocaleString('ko-KR')}`;
};

export const formatSignedPercent = (percentVal, digits = 1) => {
  if (percentVal == null || Number.isNaN(percentVal)) return '—';
  const sign = percentVal > 0 ? '+' : '';
  return `${sign}${percentVal.toFixed(digits)}%`;
};

export const formatSignedPp = (ppVal, digits = 1) => {
  if (ppVal == null || Number.isNaN(ppVal)) return '—';
  const sign = ppVal > 0 ? '+' : '';
  return `${sign}${ppVal.toFixed(digits)}%p`;
};

export const getCompareDateRange = (start, end, compareId, customCompare) => {
  if (compareId === 'none') return { start: null, end: null, label: '비교 안 함' };
  if (compareId === 'custom' && customCompare?.start && customCompare?.end) {
    return {
      start: customCompare.start,
      end: customCompare.end,
      label: `${customCompare.start} ~ ${customCompare.end}`,
    };
  }
  const s = new Date(`${start}T00:00:00`);
  const e = new Date(`${end}T00:00:00`);
  const fmt = d => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };
  if (compareId === 'yoy') {
    const cs = new Date(s.getFullYear() - 1, s.getMonth(), s.getDate());
    const ce = new Date(e.getFullYear() - 1, e.getMonth(), Math.min(e.getDate(), new Date(e.getFullYear() - 1, e.getMonth() + 1, 0).getDate()));
    return { start: fmt(cs), end: fmt(ce), label: `${fmt(cs)} ~ ${fmt(ce)}` };
  }
  if (compareId === 'mom') {
    const prevMonthLastStart = new Date(s.getFullYear(), s.getMonth(), 0).getDate();
    const prevMonthLastEnd = new Date(e.getFullYear(), e.getMonth(), 0).getDate();
    const cs = new Date(s.getFullYear(), s.getMonth() - 1, Math.min(s.getDate(), prevMonthLastStart));
    const ce = new Date(e.getFullYear(), e.getMonth() - 1, Math.min(e.getDate(), prevMonthLastEnd));
    return { start: fmt(cs), end: fmt(ce), label: `${fmt(cs)} ~ ${fmt(ce)}` };
  }
  // prev_days: 직전 동일 일수
  const diffDays = Math.max(1, Math.round((e - s) / 86400000) + 1);
  const ce = new Date(s.getTime() - 86400000);
  const cs = new Date(ce.getTime() - (diffDays - 1) * 86400000);
  return { start: fmt(cs), end: fmt(ce), label: `${fmt(cs)} ~ ${fmt(ce)}` };
};
