const prisma = require('../config/db');
const analyticsService = require('../services/analyticsService');
const reportService = require('../services/reportService');
const settingsService = require('../services/settingsService');

async function getAnalytics(req, res, next) {
  try {
    const data = await analyticsService.getDashboardAnalytics(req.user.id, req.query);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function downloadCsvReport(req, res, next) {
  try {
    const { csv, filename } = await reportService.generateRunCsv(req.params.runId, req.user);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.status(200).send(csv);
  } catch (err) {
    next(err);
  }
}

async function downloadPdfReport(req, res, next) {
  try {
    await reportService.streamRunPdf(req.params.runId, req.user, res);
  } catch (err) {
    next(err);
  }
}

async function getSettings(req, res, next) {
  try {
    const settings = await settingsService.getUserSettings(req.user.id);
    res.status(200).json({ success: true, data: { settings } });
  } catch (err) {
    next(err);
  }
}

async function updateSettings(req, res, next) {
  try {
    const settings = await settingsService.updateUserSettings(req.user.id, req.body);
    res.status(200).json({
      success: true,
      message: 'Settings saved successfully.',
      data: { settings },
    });
  } catch (err) {
    next(err);
  }
}

async function listNotifications(req, res, next) {
  try {
    const notifications = await prisma.notification.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      take: 25,
    });
    res.status(200).json({ success: true, data: { notifications } });
  } catch (err) {
    next(err);
  }
}

async function markNotificationRead(req, res, next) {
  try {
    await prisma.notification.updateMany({
      where: { id: req.params.id, userId: req.user.id },
      data: { isRead: true },
    });
    res.status(200).json({ success: true });
  } catch (err) {
    next(err);
  }
}

async function markAllNotificationsRead(req, res, next) {
  try {
    await prisma.notification.updateMany({
      where: { userId: req.user.id, isRead: false },
      data: { isRead: true },
    });
    res.status(200).json({ success: true });
  } catch (err) {
    next(err);
  }
}

async function adminListUsers(_req, res, next) {
  try {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
        _count: { select: { projects: true, testRuns: true } },
      },
    });
    res.status(200).json({ success: true, data: { users } });
  } catch (err) {
    next(err);
  }
}

async function adminUpdateUser(req, res, next) {
  try {
    if (req.params.userId === req.user.id && req.body.isActive === false) {
      return res.status(400).json({
        success: false,
        message: 'You cannot deactivate your own admin account.',
      });
    }
    const { isActive, role } = req.body;
    const user = await prisma.user.update({
      where: { id: req.params.userId },
      data: {
        ...(typeof isActive === 'boolean' ? { isActive } : {}),
        ...(role ? { role } : {}),
      },
      select: { id: true, name: true, email: true, role: true, isActive: true },
    });
    res.status(200).json({ success: true, data: { user } });
  } catch (err) {
    next(err);
  }
}

async function adminGetStats(_req, res, next) {
  try {
    const [totalUsers, totalProjects, totalRuns, totalTestResults, tokenAgg] =
      await Promise.all([
        prisma.user.count(),
        prisma.project.count(),
        prisma.testRun.count(),
        prisma.testResult.count(),
        prisma.testResult.aggregate({ _sum: { totalTokens: true } }),
      ]);

    res.status(200).json({
      success: true,
      data: {
        totalUsers,
        totalProjects,
        totalRuns,
        totalTestResults,
        totalTokensUsed: tokenAgg._sum.totalTokens || 0,
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getAnalytics,
  downloadCsvReport,
  downloadPdfReport,
  getSettings,
  updateSettings,
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  adminListUsers,
  adminUpdateUser,
  adminGetStats,
};
