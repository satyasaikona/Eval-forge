const projectService = require('../services/projectService');

async function listProjects(req, res, next) {
  try {
    const projects = await projectService.listUserProjects(req.user.id);
    res.status(200).json({ success: true, data: { projects } });
  } catch (err) {
    next(err);
  }
}

async function getProject(req, res, next) {
  try {
    const project = await projectService.getProjectDetails(req.project.id);
    res.status(200).json({ success: true, data: { project } });
  } catch (err) {
    next(err);
  }
}

async function createProject(req, res, next) {
  try {
    const project = await projectService.createProject(req.user.id, req.body);
    res.status(201).json({
      success: true,
      message: 'Project created successfully.',
      data: { project },
    });
  } catch (err) {
    next(err);
  }
}

async function updateProject(req, res, next) {
  try {
    const project = await projectService.updateProject(req.project.id, req.body);
    res.status(200).json({
      success: true,
      message: 'Project updated successfully.',
      data: { project },
    });
  } catch (err) {
    next(err);
  }
}

async function deleteProject(req, res, next) {
  try {
    await projectService.deleteProject(req.project.id);
    res.status(200).json({
      success: true,
      message: 'Project deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listProjects,
  getProject,
  createProject,
  updateProject,
  deleteProject,
};
