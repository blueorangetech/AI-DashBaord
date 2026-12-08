import Cookies from 'js-cookie';
import { mediaClient } from './client';

/**
 * src/shared/api/media/manageBigQueryApi.js
 *
 * BigQuery 테이블별 데이터 수집 날짜 현황 조회 및 모니터링 대상 설정 API 서비스
 */
export class ManageBigQueryApi {
  constructor() {
    this.client = mediaClient;
  }

  _getAuthHeaders() {
    const token = Cookies.get('Authorization');
    if (!token) {
      throw new Error('로그인이 필요합니다.');
    }
    return { Authorization: token };
  }

  _authOptions() {
    return { headers: this._getAuthHeaders() };
  }

  /**
   * 지정된 BigQuery 테이블들의 최근 N일(기본 14일) 수집 날짜 현황 조회
   */
  getCollectionOverview(customer = 'atria', days = 14) {
    return this.client.get(
      '/manage/bigquery/collection/overview',
      { customer, days },
      this._authOptions()
    );
  }

  /**
   * 관리자용: 프로젝트 내 전체 데이터셋 목록 및 현재 지정된 테이블 목록 조회
   */
  getCollectionSettings(customer = 'atria') {
    return this.client.get(
      '/manage/bigquery/collection/settings',
      { customer },
      this._authOptions()
    );
  }

  /**
   * 관리자용: 특정 데이터셋 내 테이블 목록 조회
   */
  getDatasetTables(datasetId, customer = 'atria') {
    return this.client.get(
      `/manage/bigquery/collection/datasets/${encodeURIComponent(datasetId)}/tables`,
      { customer },
      this._authOptions()
    );
  }

  /**
   * 관리자용: 모니터링할 BigQuery 테이블 목록 저장
   */
  updateCollectionSettings(tables = [], customer = 'atria') {
    return this.client.put(
      '/manage/bigquery/collection/settings',
      { tables },
      { customer },
      this._authOptions()
    );
  }
}

export const manageBigQueryApi = new ManageBigQueryApi();
