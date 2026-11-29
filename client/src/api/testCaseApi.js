import apiClient from './client';

export const testCaseApi = {
  list: (projectId, params) =>
    apiClient.get(`/projects/${projectId}/test-cases`, { params }).then((r) => r.data.data),
  get: (testCaseId) =>
    apiClient.get(`/test-cases/${testCaseId}`).then((r) => r.data.data.testCase),
  create: (projectId, payload) =>
    apiClient
      .post(`/projects/${projectId}/test-cases`, payload)
      .then((r) => r.data.data.testCase),
  update: (testCaseId, payload) =>
    apiClient.patch(`/test-cases/${testCaseId}`, payload).then((r) => r.data.data.testCase),
  remove: (testCaseId) => apiClient.delete(`/test-cases/${testCaseId}`).then((r) => r.data),
  importCsv: (projectId, file) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiClient
      .post(`/projects/${projectId}/test-cases/import-csv`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data.data);
  },
};
