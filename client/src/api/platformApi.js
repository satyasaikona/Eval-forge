import apiClient from './client';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

export const platformApi = {
  getAnalytics: (params) =>
    apiClient.get('/analytics/overview', { params }).then((r) => r.data.data),
  getCsvReportUrl: (runId) => `${API_BASE}/reports/runs/${runId}/csv`,
  getPdfReportUrl: (runId) => `${API_BASE}/reports/runs/${runId}/pdf`,
  downloadReport: async (runId, format) => {
    const res = await apiClient.get(`/reports/runs/${runId}/${format}`, {
      responseType: 'blob',
    });
    const ext = format === 'pdf' ? 'pdf' : 'csv';
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `evalforge-report-${runId.slice(0, 8)}.${ext}`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
  getSettings: () => apiClient.get('/settings').then((r) => r.data.data.settings),
  updateSettings: (payload) =>
    apiClient.put('/settings', payload).then((r) => r.data.data.settings),
  listNotifications: () =>
    apiClient.get('/notifications').then((r) => r.data.data.notifications),
  markNotificationRead: (id) => apiClient.patch(`/notifications/${id}/read`),
  markAllNotificationsRead: () => apiClient.patch('/notifications/read-all'),
  adminGetStats: () => apiClient.get('/admin/stats').then((r) => r.data.data),
  adminListUsers: () => apiClient.get('/admin/users').then((r) => r.data.data.users),
  adminUpdateUser: (userId, payload) =>
    apiClient.patch(`/admin/users/${userId}`, payload).then((r) => r.data.data.user),
};
