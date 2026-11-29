import apiClient from './client';

export const runApi = {
  listByProject: (projectId, params) =>
    apiClient.get(`/projects/${projectId}/runs`, { params }).then((r) => r.data.data),
  start: (projectId, payload) =>
    apiClient.post(`/projects/${projectId}/runs`, payload).then((r) => r.data.data.run),
  get: (runId) => apiClient.get(`/runs/${runId}`).then((r) => r.data.data.run),
  getResults: (runId, params) =>
    apiClient.get(`/runs/${runId}/results`, { params }).then((r) => r.data.data),
  getResultDetails: (resultId) =>
    apiClient.get(`/results/${resultId}`).then((r) => r.data.data.result),
  submitReview: (resultId, payload) =>
    apiClient.patch(`/results/${resultId}/review`, payload).then((r) => r.data.data.evaluation),
  startComparison: (projectId, payload) =>
    apiClient.post(`/projects/${projectId}/compare`, payload).then((r) => r.data.data),
  getComparison: (projectId, runAId, runBId) =>
    apiClient
      .get(`/projects/${projectId}/compare`, { params: { runAId, runBId } })
      .then((r) => r.data.data),
};
