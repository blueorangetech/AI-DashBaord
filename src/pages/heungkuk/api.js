/**
 * 흥국화재 (heungkuk) BigQuery 데이터 조회 모듈
 * 공용 구조화 쿼리 엔드포인트(/search/bigquery/query)를 통해 권한 검증 후 heungkuk.conversion_raw 테이블을 조회합니다.
 */

import Cookies from 'js-cookie';
import { mainClient } from '../../shared/api/client';

const DATASET_ID = 'heungkuk';
const TABLE_ID = 'conversion_raw';
const SELECT_COLUMNS = [
  'conversion_date',
  'conversion_time',
  'product_name',
  'device',
  'type',
  'ip',
  'source',
  'medium',
  'campaign',
  'contents',
  'term',
  'cpcode',
  'agree',
  'url',
  'referer',
];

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
  const token = Cookies.get('Authorization');
  if (!token) {
    throw new Error('로그인이 필요합니다.');
  }

  const where = [];
  if (startDate && endDate) {
    where.push({
      column: 'conversion_date',
      op: 'BETWEEN',
      value: [toBigQueryDate(startDate), toBigQueryDate(endDate)],
    });
  } else if (startDate) {
    where.push({
      column: 'conversion_date',
      op: '>=',
      value: toBigQueryDate(startDate),
    });
  } else if (endDate) {
    where.push({
      column: 'conversion_date',
      op: '<=',
      value: toBigQueryDate(endDate),
    });
  }

  const payload = {
    dataset_id: DATASET_ID,
    table_id: TABLE_ID,
    select: SELECT_COLUMNS,
    where,
    group_by: [],
    order_by: [
      { column: 'conversion_date', direction: 'DESC' },
      { column: 'conversion_time', direction: 'DESC' },
    ],
    limit: 50000,
  };

  const result = await mainClient.post('/search/bigquery/query', payload, undefined, {
    headers: {
      Authorization: token,
    },
  });

  if (Array.isArray(result)) return result;
  if (Array.isArray(result?.data)) return result.data;
  if (Array.isArray(result?.rows)) return result.rows;
  return [];
}

export const HEUNGKUK_TABLE_META = {
  datasetId: DATASET_ID,
  tableId: TABLE_ID,
};
