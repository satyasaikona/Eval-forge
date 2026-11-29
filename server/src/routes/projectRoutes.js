const express = require('express');
const projectController = require('../controllers/projectController');
const { authenticate } = require('../middleware/auth');
const { requireProjectOwnership } = require('../middleware/ownership');
const validate = require('../middleware/validate');
const { createProjectSchema, updateProjectSchema } = require('../validators/projectValidator');

const router = express.Router();

router.use(authenticate);

router.get('/projects', projectController.listProjects);
router.post('/projects', validate(createProjectSchema), projectController.createProject);

router.get('/projects/:projectId', requireProjectOwnership, projectController.getProject);
router.patch(
  '/projects/:projectId',
  requireProjectOwnership,
  validate(updateProjectSchema),
  projectController.updateProject
);
router.delete('/projects/:projectId', requireProjectOwnership, projectController.deleteProject);

module.exports = router;
