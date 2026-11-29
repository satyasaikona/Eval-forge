import apiClient from './client';

export const promptApi = {
  listByProject: (projectId) =>
    apiClient.get(`/projects/${projectId}/prompts`).then((r) => r.data.data.prompts),
  createPrompt: (projectId, payload) =>
    apiClient.post(`/projects/${projectId}/prompts`, payload).then((r) => r.data.data),
  getVersions: (promptId) =>
    apiClient.get(`/prompts/${promptId}/versions`).then((r) => r.data.data.prompt),
  createVersion: (promptId, payload) =>
    apiClient.post(`/prompts/${promptId}/versions`, payload).then((r) => r.data.data.version),
  restoreVersion: (promptId, versionId) =>
    apiClient
      .post(`/prompts/${promptId}/versions/${versionId}/restore`)
      .then((r) => r.data.data.version),
  diffVersions: (promptId, v1, v2) =>
    apiClient.get(`/prompts/${promptId}/diff`, { params: { v1, v2 } }).then((r) => r.data.data),
};
