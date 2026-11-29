const express = require('express');
const runController = require('../controllers/runController');
const { authenticate } = require('../middleware/auth');
const { requireProjectOwnership } = require('../middleware/ownership');
const { aiExecutionLimiter } = require('../middleware/rateLimit');
const validate = require('../middleware/validate');
const {
  startRunSchema,
  startComparisonSchema,
  humanReviewSchema,
} = require('../validators/runValidator');

const router = express.Router();
router.use(authenticate);

router.get('/projects/:projectId/runs', requireProjectOwnership, runController.listRuns);
router.post(
  '/projects/:projectId/runs',
  aiExecutionLimiter,
  requireProjectOwnership,
  validate(startRunSchema),
  runController.startRun
);

router.post(
  '/projects/:projectId/compare',
  aiExecutionLimiter,
  requireProjectOwnership,
  validate(startComparisonSchema),
  runController.startComparison
);
router.get('/projects/:projectId/compare', requireProjectOwnership, runController.getComparison);

router.get('/runs/:runId', runController.getRun);
router.get('/runs/:runId/results', runController.getRunResults);
router.get('/results/:resultId', runController.getResultDetails);
router.patch(
  '/results/:resultId/review',
  validate(humanReviewSchema),
  runController.submitReview
);

module.exports = router;
