const runService = require('../services/runService');

async function startRun(req, res, next) {
  try {
    const run = await runService.startEvaluationRun(req.project.id, req.user, req.body);
    res.status(202).json({
      success: true,
      message: 'Evaluation run started.',
      data: { run },
    });
  } catch (err) {
    next(err);
  }
}

async function listRuns(req, res, next) {
  try {
    const result = await runService.listProjectRuns(req.project.id, req.query);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

async function getRun(req, res, next) {
  try {
    const run = await runService.getRunDetails(req.params.runId, req.user);
    res.status(200).json({ success: true, data: { run } });
  } catch (err) {
    next(err);
  }
}

async function getRunResults(req, res, next) {
  try {
    const data = await runService.getRunResults(req.params.runId, req.user, req.query);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getResultDetails(req, res, next) {
  try {
    const result = await runService.getResultDetails(req.params.resultId, req.user);
    res.status(200).json({ success: true, data: { result } });
  } catch (err) {
    next(err);
  }
}

async function submitReview(req, res, next) {
  try {
    const evaluation = await runService.submitHumanReview(
      req.params.resultId,
      req.user,
      req.body
    );
    res.status(200).json({
      success: true,
      message: 'Human review saved.',
      data: { evaluation },
    });
  } catch (err) {
    next(err);
  }
}

async function startComparison(req, res, next) {
  try {
    const data = await runService.startComparisonRuns(req.project.id, req.user, req.body);
    res.status(202).json({
      success: true,
      message: 'A/B comparison runs started.',
      data,
    });
  } catch (err) {
    next(err);
  }
}

async function getComparison(req, res, next) {
  try {
    const { runAId, runBId } = req.query;
    const data = await runService.compareTwoRuns(req.project.id, runAId, runBId, req.user);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  startRun,
  listRuns,
  getRun,
  getRunResults,
  getResultDetails,
  submitReview,
  startComparison,
  getComparison,
};
