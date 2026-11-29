import apiClient from './client';

export const projectApi = {
  list: () => apiClient.get('/projects').then((r) => r.data.data.projects),
  get: (projectId) => apiClient.get(`/projects/${projectId}`).then((r) => r.data.data.project),
  create: (payload) => apiClient.post('/projects', payload).then((r) => r.data.data.project),
  update: (projectId, payload) =>
    apiClient.patch(`/projects/${projectId}`, payload).then((r) => r.data.data.project),
  remove: (projectId) => apiClient.delete(`/projects/${projectId}`).then((r) => r.data),
};
