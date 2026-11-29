const crypto = require('crypto');
const prisma = require('../config/db');
const { AppError } = require('../middleware/error');
const { getUserSettings, resolveGeminiApiKey } = require('./settingsService');
const { enqueueEvaluationBatch } = require('../queues/evaluationQueue');

async function verifyRunAccess(runId, user) {
  const run = await prisma.testRun.findUnique({
    where: { id: runId },
    include: {
      project: true,
      promptVersion: {
        include: { prompt: { select: { id: true, name: true } } },
      },
    },
  });

  if (!run) throw new AppError('Evaluation run not found.', 404);
  if (run.project.userId !== user.id && user.role !== 'ADMIN') {
    throw new AppError('You do not have access to this evaluation run.', 403);
  }
  return run;
}

async function startEvaluationRun(projectId, user, payload, comparisonGroupId = null) {
  const apiKey = await resolveGeminiApiKey(user.id);
  if (!apiKey) {
    throw new AppError(
      'No Gemini API key configured. Please add your Gemini API key in Settings before running evaluations.',
      400
    );
  }

  const promptVersion = await prisma.promptVersion.findUnique({
    where: { id: payload.promptVersionId },
    include: { prompt: true },
  });

  if (!promptVersion || promptVersion.prompt.projectId !== projectId) {
    throw new AppError('Prompt version does not belong to this project.', 400);
  }

  const validTestCases = await prisma.testCase.findMany({
    where: {
      projectId,
      id: { in: payload.testCaseIds },
    },
    select: { id: true },
  });

  if (validTestCases.length === 0) {
    throw new AppError('No valid test cases found for this project.', 400);
  }

  const validIds = validTestCases.map((tc) => tc.id);
  const settings = await getUserSettings(user.id);

  const testRun = await prisma.$transaction(async (tx) => {
    const createdRun = await tx.testRun.create({
      data: {
        projectId,
        promptVersionId: promptVersion.id,
        triggeredById: user.id,
        comparisonGroupId,
        modelIdentifier: payload.modelIdentifier || settings.defaultModel,
        evaluatorModel: payload.evaluatorModel || settings.defaultEvaluator,
        evaluatorWeights: settings.evaluationWeights,
        status: 'PENDING',
        totalTests: validIds.length,
      },
    });

    await tx.testResult.createMany({
      data: validIds.map((testCaseId) => ({
        testRunId: createdRun.id,
        testCaseId,
        modelIdentifier: createdRun.modelIdentifier,
        executionStatus: 'PENDING',
      })),
    });

    return createdRun;
  });

  await enqueueEvaluationBatch(testRun.id, validIds);
  return testRun;
}

async function listProjectRuns(projectId, { page = 1, limit = 20 }) {
  const skip = (Number(page) - 1) * Number(limit);
  const [items, total] = await Promise.all([
    prisma.testRun.findMany({
      where: { projectId },
      orderBy: { createdAt: 'desc' },
      skip,
      take: Number(limit),
      include: {
        promptVersion: {
          select: {
            id: true,
            versionNumber: true,
            prompt: { select: { id: true, name: true } },
          },
        },
      },
    }),
    prisma.testRun.count({ where: { projectId } }),
  ]);
  return { items, total, page: Number(page), limit: Number(limit) };
}

async function getRunDetails(runId, user) {
  return verifyRunAccess(runId, user);
}

async function getRunResults(runId, user, { status, page = 1, limit = 50 }) {
  await verifyRunAccess(runId, user);

  const where = {
    testRunId: runId,
    ...(status && status !== 'ALL'
      ? status === 'EXECUTION_FAILED'
        ? { executionStatus: 'FAILED' }
        : { evaluation: { status } }
      : {}),
  };

  const skip = (Number(page) - 1) * Number(limit);
  const [items, total] = await Promise.all([
    prisma.testResult.findMany({
      where,
      skip,
      take: Number(limit),
      orderBy: { createdAt: 'asc' },
      include: {
        testCase: {
          select: {
            id: true,
            name: true,
            category: true,
            expectedFormat: true,
            input: true,
          },
        },
        evaluation: true,
      },
    }),
    prisma.testResult.count({ where }),
  ]);

  return { items, total, page: Number(page), limit: Number(limit) };
}

async function getResultDetails(resultId, user) {
  const result = await prisma.testResult.findUnique({
    where: { id: resultId },
    include: {
      testCase: true,
      evaluation: true,
      testRun: {
        include: {
          project: { select: { id: true, name: true, userId: true } },
          promptVersion: {
            include: { prompt: { select: { id: true, name: true } } },
          },
        },
      },
    },
  });

  if (!result) throw new AppError('Test result not found.', 404);
  if (result.testRun.project.userId !== user.id && user.role !== 'ADMIN') {
    throw new AppError('You do not have access to this test result.', 403);
  }
  return result;
}

async function submitHumanReview(resultId, user, { humanOverrideStatus, humanReviewNotes }) {
  const result = await getResultDetails(resultId, user);
  if (!result.evaluation) {
    throw new AppError('Evaluation record does not exist for this result.', 400);
  }

  const updatedEval = await prisma.evaluation.update({
    where: { id: result.evaluation.id },
    data: {
      isHumanReviewed: true,
      humanOverrideStatus,
      humanReviewNotes: humanReviewNotes || null,
      status: humanOverrideStatus,
      reviewedAt: new Date(),
    },
  });

  // Recalculate run summary counts after human override
  const allEvals = await prisma.testResult.findMany({
    where: { testRunId: result.testRunId },
    include: { evaluation: true },
  });

  const passedTests = allEvals.filter((r) => r.evaluation?.status === 'PASS').length;
  const failedTests = allEvals.filter(
    (r) => r.executionStatus === 'FAILED' || r.evaluation?.status === 'FAIL'
  ).length;
  const needsReviewTests = allEvals.filter((r) => r.evaluation?.status === 'NEEDS_REVIEW').length;

  await prisma.testRun.update({
    where: { id: result.testRunId },
    data: { passedTests, failedTests, needsReviewTests },
  });

  return updatedEval;
}

async function startComparisonRuns(projectId, user, payload) {
  if (payload.versionAId === payload.versionBId) {
    throw new AppError('Please select two different prompt versions to compare.', 400);
  }

  const comparisonGroupId = crypto.randomUUID();
  const [runA, runB] = await Promise.all([
    startEvaluationRun(
      projectId,
      user,
      {
        promptVersionId: payload.versionAId,
        testCaseIds: payload.testCaseIds,
        modelIdentifier: payload.modelIdentifier,
        evaluatorModel: payload.evaluatorModel,
      },
      comparisonGroupId
    ),
    startEvaluationRun(
      projectId,
      user,
      {
        promptVersionId: payload.versionBId,
        testCaseIds: payload.testCaseIds,
        modelIdentifier: payload.modelIdentifier,
        evaluatorModel: payload.evaluatorModel,
      },
      comparisonGroupId
    ),
  ]);

  return { comparisonGroupId, runA, runB };
}

async function compareTwoRuns(projectId, runAId, runBId, user) {
  const [runA, runB] = await Promise.all([
    verifyRunAccess(runAId, user),
    verifyRunAccess(runBId, user),
  ]);

  if (runA.projectId !== projectId || runB.projectId !== projectId) {
    throw new AppError('Both runs must belong to the same project.', 400);
  }

  const [resultsA, resultsB] = await Promise.all([
    prisma.testResult.findMany({
      where: { testRunId: runAId },
      include: { testCase: true, evaluation: true },
    }),
    prisma.testResult.findMany({
      where: { testRunId: runBId },
      include: { testCase: true, evaluation: true },
    }),
  ]);

  const mapB = new Map(resultsB.map((r) => [r.testCaseId, r]));

  const comparisons = [];
  let improvedCount = 0;
  let regressedCount = 0;
  let unchangedCount = 0;
  let needsReviewCount = 0;

  for (const resA of resultsA) {
    const resB = mapB.get(resA.testCaseId);
    if (!resB) continue;

    const statusA = resA.evaluation?.status || 'FAIL';
    const statusB = resB.evaluation?.status || 'FAIL';
    const scoreA = resA.evaluation?.overallScore ?? 0;
    const scoreB = resB.evaluation?.overallScore ?? 0;
    const scoreDelta = Number((scoreB - scoreA).toFixed(2));

    let outcome = 'UNCHANGED';
    if (statusA === 'NEEDS_REVIEW' || statusB === 'NEEDS_REVIEW') {
      outcome = 'NEEDS_REVIEW';
      needsReviewCount++;
    } else if (
      (statusA !== 'PASS' && statusB === 'PASS') ||
      scoreDelta >= 5
    ) {
      outcome = 'IMPROVED';
      improvedCount++;
    } else if (
      (statusA === 'PASS' && statusB !== 'PASS') ||
      scoreDelta <= -5
    ) {
      outcome = 'REGRESSED';
      regressedCount++;
    } else {
      unchangedCount++;
    }

    comparisons.push({
      testCase: resA.testCase,
      outcome,
      scoreDelta,
      resultA: resA,
      resultB: resB,
    });
  }

  const summarize = (run, results) => {
    const passRate = run.totalTests > 0 ? Number(((run.passedTests / run.totalTests) * 100).toFixed(1)) : 0;
    const latencies = results.map((r) => r.executionTimeMs).filter((v) => v != null);
    const avgLatencyMs =
      latencies.length > 0
        ? Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length)
        : null;
    const totalTokens = results.reduce((sum, r) => sum + (r.totalTokens || 0), 0);
    return {
      runId: run.id,
      promptName: run.promptVersion.prompt.name,
      versionNumber: run.promptVersion.versionNumber,
      status: run.status,
      totalTests: run.totalTests,
      passedTests: run.passedTests,
      passRate,
      averageScore: run.averageScore ?? 0,
      avgLatencyMs,
      totalTokens,
    };
  };

  return {
    summaryA: summarize(runA, resultsA),
    summaryB: summarize(runB, resultsB),
    counts: {
      improved: improvedCount,
      regressed: regressedCount,
      unchanged: unchangedCount,
      needsReview: needsReviewCount,
    },
    comparisons,
  };
}

module.exports = {
  startEvaluationRun,
  listProjectRuns,
  getRunDetails,
  getRunResults,
  getResultDetails,
  submitHumanReview,
  startComparisonRuns,
  compareTwoRuns,
};
