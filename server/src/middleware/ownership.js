const prisma = require('../config/db');
const { AppError } = require('./error');

/**
 * Verifies that the authenticated user owns the target project.
 * Attaches req.project for downstream controllers.
 */
async function requireProjectOwnership(req, _res, next) {
  try {
    const projectId = req.params.projectId;
    if (!projectId) {
      return next(new AppError('Project ID is required.', 400));
    }

    const project = await prisma.project.findUnique({
      where: { id: projectId },
    });

    if (!project) {
      return next(new AppError('Project not found.', 404));
    }

    if (project.userId !== req.user.id && req.user.role !== 'ADMIN') {
      return next(new AppError('You do not have access to this project.', 403));
    }

    req.project = project;
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = { requireProjectOwnership };
