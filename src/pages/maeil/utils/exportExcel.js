// 표 단위 엑셀(CSV UTF-8 BOM) 다운로드 유틸
// 조회일·비교일·출처·단위 메타데이터 포함

const escapeCell = value => {
  const str = value == null ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

export function downloadTableExcel({
  filename,
  title,
  periodLabel,
  compareLabel,
  source = '매일유업·셀렉스 통합 리포트 (제안용 샘플 데이터)',
  unit = '원 / 건 / %',
  filterSummary = '전체',
  headers,
  rows,
}) {
  const metaRows = [
    ['리포트명', title],
    ['조회기간', periodLabel],
    ['비교기간', compareLabel],
    ['적용 필터', filterSummary],
    ['출처', source],
    ['단위', unit],
    [],
  ];

  const lines = [
    ...metaRows.map(r => r.map(escapeCell).join(',')),
    headers.map(escapeCell).join(','),
    ...rows.map(r => r.map(escapeCell).join(',')),
  ];

  const bom = '\uFEFF';
  const blob = new Blob([bom + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
