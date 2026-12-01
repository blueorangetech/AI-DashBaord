/**
 * 흥국화재 대시보드 유틸리티 (날짜 프리셋, 컬럼 정의, CSV 다운로드)
 */

export const CONVERSION_COLUMNS = [
  { key: 'conversion_date', label: '전환일자', width: 108, align: 'center', sortable: true },
  { key: 'conversion_time', label: '전환시간', width: 82, align: 'center', sortable: true },
  { key: 'product_name', label: '상품명', width: 175, align: 'left', sortable: true },
  { key: 'device', label: '디바이스', width: 88, align: 'center', sortable: true },
  { key: 'type', label: '전환유형', width: 92, align: 'center', sortable: true },
  { key: 'source', label: 'Source', width: 115, align: 'left', sortable: true },
  { key: 'medium', label: 'Medium', width: 88, align: 'center', sortable: true },
  { key: 'campaign', label: 'Campaign', width: 140, align: 'left', sortable: true },
  { key: 'contents', label: 'Contents', width: 145, align: 'left', sortable: true },
  { key: 'term', label: 'Term (키워드)', width: 155, align: 'left', sortable: true },
  { key: 'cpcode', label: 'CPCode', width: 95, align: 'left', sortable: true },
  { key: 'agree', label: '동의여부', width: 86, align: 'center', sortable: true },
  { key: 'ip', label: 'IP', width: 135, align: 'left', sortable: false },
  { key: 'url', label: '랜딩 URL', width: 230, align: 'left', sortable: false },
  { key: 'referer', label: 'Referer', width: 190, align: 'left', sortable: false },
];

export const DATE_PRESETS = [
  { id: 'last7', label: '최근 7일 (기본)' },
  { id: 'today', label: '오늘' },
  { id: 'thisMonth', label: '당월 1일~오늘' },
  { id: 'last30', label: '최근 30일' },
  { id: 'all', label: '전체 기간' },
  { id: 'custom', label: '직접 설정' },
];

export const EMPTY_VALUE_TOKEN = '(없음)';

export const formatLocalDate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const getPresetDateRange = (presetId) => {
  const today = new Date();
  const end = formatLocalDate(today);

  if (presetId === 'all') {
    return { startDate: '', endDate: '' };
  }
  if (presetId === 'today') {
    return { startDate: end, endDate: end };
  }
  if (presetId === 'thisMonth') {
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
    return { startDate: formatLocalDate(firstDay), endDate: end };
  }
  if (presetId === 'last30') {
    const start = new Date(today);
    start.setDate(start.getDate() - 29);
    return { startDate: formatLocalDate(start), endDate: end };
  }
  // default: last7
  const start = new Date(today);
  start.setDate(start.getDate() - 6);
  return { startDate: formatLocalDate(start), endDate: end };
};

export const normalizeFilterValue = (value) => {
  if (value === null || value === undefined || value === '') {
    return EMPTY_VALUE_TOKEN;
  }
  if (typeof value === 'boolean') {
    return value ? '동의' : '미동의';
  }
  return String(value);
};

export const formatTypeLabel = (type) => {
  if (type === 'calc') return '보험료 계산';
  if (type === 'consult') return '상담 신청';
  return type || '-';
};

export const formatDeviceLabel = (device) => {
  if (device === 'mobile') return 'Mobile';
  if (device === 'pc') return 'PC';
  return device || '-';
};

const escapeCsvCell = (value) => {
  if (value === null || value === undefined) return '';
  const str = typeof value === 'boolean' ? (value ? 'TRUE' : 'FALSE') : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

/**
 * 필터링된 BigQuery 데이터를 엑셀 호환 UTF-8 BOM CSV 파일로 다운로드합니다.
 */
export const downloadConversionsCsv = (rows, { startDate, endDate } = {}) => {
  const header = CONVERSION_COLUMNS.map((col) => escapeCsvCell(col.label)).join(',');
  const body = rows.map((row) =>
    CONVERSION_COLUMNS.map((col) => escapeCsvCell(row[col.key])).join(',')
  );

  const csvContent = `\uFEFF${[header, ...body].join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const periodTag = startDate && endDate
    ? `${startDate}_${endDate}`
    : `all_${formatLocalDate(new Date())}`;
  const filename = `heungkuk_conversion_raw_${periodTag}.csv`;

  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
};
