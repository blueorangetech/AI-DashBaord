import Cookies from 'js-cookie';
import { mediaClient } from './client';

/**
 * src/shared/api/media/manageTableauApi.js
 *
 * Tableau Cloud Prep 작업 현황 조회 및 제어(재실행/취소) API 서비스
 */
export class ManageTableauApi {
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
   * 스케줄된 Prep 작업, Flow 목록 및 최근 실행 이력 조회
   */
  getPrepOverview(customer = 'atria', limit = 50) {
    return this.client.get(
      '/manage/tableau/prep/overview',
      { customer, limit },
      this._authOptions()
    );
  }

  /**
   * 관리자용: Tableau Cloud 전체 Prep Flow 목록 및 현재 페이지 지정 작업 조회
   */
  getPrepFlowSettings(customer = 'atria') {
    return this.client.get(
      '/manage/tableau/prep/flows/settings',
      { customer },
      this._authOptions()
    );
  }

  /**
   * 관리자용: 현재 페이지에 노출할 Tableau Prep Flow 목록 저장
   */
  updatePrepFlowSettings(flowIds = [], customer = 'atria') {
    return this.client.put(
      '/manage/tableau/prep/flows/settings',
      { flowIds },
      { customer },
      this._authOptions()
    );
  }

  /**
   * 스케줄된 Prep 작업(Task) 즉시 실행 / 재시도
   */
  runPrepTask(taskId, customer = 'atria') {
    return this.client.post(
      `/manage/tableau/prep/tasks/${encodeURIComponent(taskId)}/run`,
      {},
      { customer },
      this._authOptions()
    );
  }

  /**
   * 특정 Prep Flow(또는 지정 출력 단계만) 즉시 실행
   */
  runPrepFlow(flowId, customer = 'atria', outputStepIds = null) {
    const body =
      Array.isArray(outputStepIds) && outputStepIds.length > 0
        ? { outputStepIds }
        : {};
    return this.client.post(
      `/manage/tableau/prep/flows/${encodeURIComponent(flowId)}/run`,
      body,
      { customer },
      this._authOptions()
    );
  }

  /**
   * 실행 중인 Prep Flow Run 취소
   */
  cancelPrepRun(flowRunId, customer = 'atria') {
    return this.client.post(
      `/manage/tableau/prep/runs/${encodeURIComponent(flowRunId)}/cancel`,
      {},
      { customer },
      this._authOptions()
    );
  }

  /**
   * 백그라운드 Job 상세 상태 및 오류 로그 조회
   */
  getPrepJobDetail(jobId, customer = 'atria') {
    return this.client.get(
      `/manage/tableau/prep/jobs/${encodeURIComponent(jobId)}`,
      { customer },
      this._authOptions()
    );
  }
}

export const manageTableauApi = new ManageTableauApi();
