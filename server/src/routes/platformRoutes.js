const express = require('express');
const platformController = require('../controllers/platformController');
const { authenticate } = require('../middleware/auth');
const { requireRole } = require('../middleware/role');
const validate = require('../middleware/validate');
const { updateSettingsSchema, adminUpdateUserSchema } = require('../validators/platformValidator');

const router = express.Router();
router.use(authenticate);

// Analytics
router.get('/analytics/overview', platformController.getAnalytics);

// Reports
router.get('/reports/runs/:runId/csv', platformController.downloadCsvReport);
router.get('/reports/runs/:runId/pdf', platformController.downloadPdfReport);

// Settings
router.get('/settings', platformController.getSettings);
router.put('/settings', validate(updateSettingsSchema), platformController.updateSettings);

// Notifications
router.get('/notifications', platformController.listNotifications);
router.patch('/notifications/:id/read', platformController.markNotificationRead);
router.patch('/notifications/read-all', platformController.markAllNotificationsRead);

// Admin
router.get('/admin/users', requireRole('ADMIN'), platformController.adminListUsers);
router.patch(
  '/admin/users/:userId',
  requireRole('ADMIN'),
  validate(adminUpdateUserSchema),
  platformController.adminUpdateUser
);
router.get('/admin/stats', requireRole('ADMIN'), platformController.adminGetStats);

module.exports = router;
