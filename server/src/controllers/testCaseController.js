const testCaseService = require('../services/testCaseService');
const { AppError } = require('../middleware/error');

async function listTestCases(req, res, next) {
  try {
    const result = await testCaseService.listTestCases(req.project.id, req.query);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

async function getTestCase(req, res, next) {
  try {
    const testCase = await testCaseService.getTestCase(req.params.testCaseId, req.user);
    res.status(200).json({ success: true, data: { testCase } });
  } catch (err) {
    next(err);
  }
}

async function createTestCase(req, res, next) {
  try {
    const testCase = await testCaseService.createTestCase(req.project.id, req.body);
    res.status(201).json({
      success: true,
      message: 'Test case created.',
      data: { testCase },
    });
  } catch (err) {
    next(err);
  }
}

async function updateTestCase(req, res, next) {
  try {
    const testCase = await testCaseService.updateTestCase(
      req.params.testCaseId,
      req.user,
      req.body
    );
    res.status(200).json({
      success: true,
      message: 'Test case updated.',
      data: { testCase },
    });
  } catch (err) {
    next(err);
  }
}

async function deleteTestCase(req, res, next) {
  try {
    await testCaseService.deleteTestCase(req.params.testCaseId, req.user);
    res.status(200).json({ success: true, message: 'Test case deleted.' });
  } catch (err) {
    next(err);
  }
}

async function importCsv(req, res, next) {
  try {
    if (!req.file) {
      return next(new AppError('Please upload a CSV file.', 400));
    }
    const result = await testCaseService.importTestCasesFromCsv(req.project.id, req.file.buffer);
    res.status(201).json({
      success: true,
      message: `Imported ${result.importedCount} test cases.`,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listTestCases,
  getTestCase,
  createTestCase,
  updateTestCase,
  deleteTestCase,
  importCsv,
};
