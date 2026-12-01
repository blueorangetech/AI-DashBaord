/**
 * 흥국화재 (heungkuk) BigQuery 데이터 조회 모듈
 * 기존 백엔드의 /tools/execute_sql 엔드포인트를 사용하여 heungkuk.conversion_raw 테이블을 조회합니다.
 */

import { mainClient } from '../../shared/api/client';

const PROJECT_ID = 'my-project-carrot-407906';
const DATASET_ID = 'heungkuk';
const TABLE_ID = 'conversion_raw';
const FULL_TABLE = `\`${PROJECT_ID}.${DATASET_ID}.${TABLE_ID}\``;

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const toBigQueryDate = (dateStr) => {
  if (!dateStr || !DATE_PATTERN.test(dateStr)) {
    throw new Error(`유효하지 않은 날짜 형식입니다: ${dateStr}`);
  }
  return dateStr.replace(/-/g, '/');
};

/**
 * BigQuery heungkuk.conversion_raw 데이터 조회
 * @param {object} params
 * @param {string} [params.startDate] - YYYY-MM-DD (생략 시 전체 기간)
 * @param {string} [params.endDate] - YYYY-MM-DD (생략 시 전체 기간)
 * @returns {Promise<Array<object>>}
 */
export async function fetchHeungkukConversions({ startDate, endDate } = {}) {
  const whereClauses = [];

  if (startDate && endDate) {
    const bqStart = toBigQueryDate(startDate);
    const bqEnd = toBigQueryDate(endDate);
    whereClauses.push(`conversion_date BETWEEN '${bqStart}' AND '${bqEnd}'`);
  } else if (startDate) {
    whereClauses.push(`conversion_date >= '${toBigQueryDate(startDate)}'`);
  } else if (endDate) {
    whereClauses.push(`conversion_date <= '${toBigQueryDate(endDate)}'`);
  }

  const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

  const sqlQuery = [
    'SELECT',
    '  conversion_date,',
    '  conversion_time,',
    '  product_name,',
    '  device,',
    '  type,',
    '  ip,',
    '  source,',
    '  medium,',
    '  campaign,',
    '  contents,',
    '  term,',
    '  cpcode,',
    '  agree,',
    '  url,',
    '  referer',
    `FROM ${FULL_TABLE}`,
    whereSql,
    'ORDER BY conversion_date DESC, conversion_time DESC',
  ]
    .filter(Boolean)
    .join('\n');

  const result = await mainClient.post('/tools/execute_sql', {
    sql_query: sqlQuery,
  });

  if (Array.isArray(result)) return result;
  if (Array.isArray(result?.data)) return result.data;
  if (Array.isArray(result?.rows)) return result.rows;
  return [];
}

export const HEUNGKUK_TABLE_META = {
  projectId: PROJECT_ID,
  datasetId: DATASET_ID,
  tableId: TABLE_ID,
};
