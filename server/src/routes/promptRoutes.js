const express = require('express');
const promptController = require('../controllers/promptController');
const { authenticate } = require('../middleware/auth');
const { requireProjectOwnership } = require('../middleware/ownership');
const validate = require('../middleware/validate');
const { createPromptSchema, createVersionSchema } = require('../validators/promptValidator');

const router = express.Router();

router.use(authenticate);

router.get('/projects/:projectId/prompts', requireProjectOwnership, promptController.listPrompts);
router.post(
  '/projects/:projectId/prompts',
  requireProjectOwnership,
  validate(createPromptSchema),
  promptController.createPrompt
);

router.get('/prompts/:promptId/versions', promptController.getPromptVersions);
router.post(
  '/prompts/:promptId/versions',
  validate(createVersionSchema),
  promptController.createVersion
);
router.post('/prompts/:promptId/versions/:versionId/restore', promptController.restoreVersion);
router.get('/prompts/:promptId/diff', promptController.diffVersions);

module.exports = router;
