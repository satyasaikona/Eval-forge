const express = require('express');
const multer = require('multer');
const testCaseController = require('../controllers/testCaseController');
const { authenticate } = require('../middleware/auth');
const { requireProjectOwnership } = require('../middleware/ownership');
const validate = require('../middleware/validate');
const { createTestCaseSchema, updateTestCaseSchema } = require('../validators/testCaseValidator');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
});

const router = express.Router();
router.use(authenticate);

router.get('/projects/:projectId/test-cases', requireProjectOwnership, testCaseController.listTestCases);
router.post(
  '/projects/:projectId/test-cases',
  requireProjectOwnership,
  validate(createTestCaseSchema),
  testCaseController.createTestCase
);
router.post(
  '/projects/:projectId/test-cases/import-csv',
  requireProjectOwnership,
  upload.single('file'),
  testCaseController.importCsv
);

router.get('/test-cases/:testCaseId', testCaseController.getTestCase);
router.patch(
  '/test-cases/:testCaseId',
  validate(updateTestCaseSchema),
  testCaseController.updateTestCase
);
router.delete('/test-cases/:testCaseId', testCaseController.deleteTestCase);

module.exports = router;
