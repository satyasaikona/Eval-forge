const prisma = require('../config/db');
const GeminiProvider = require('../providers/GeminiProvider');
const { runDeterministicChecks } = require('../engine/deterministicChecker');
const { evaluateWithAI } = require('../engine/aiEvaluator');
const { aggregateEvaluation } = require('../engine/scoreAggregator');
const { resolveGeminiApiKey } = require('./settingsService');

function renderUserPrompt(template, input) {
  if (!template) return input;
  if (template.includes('{{input}}')) {
    return template.replace(/\{\{input\}\}/g, input);
  }
  return `${template}\n\n${input}`;
}

/**
 * Executes and evaluates a single (testRunId, testCaseId) item idempotently.
 * Safe against BullMQ retries because TestResult has @@unique([testRunId, testCaseId]).
 */
async function executeTestCaseJob({ testRunId, testCaseId }) {
  const testRun = await prisma.testRun.findUnique({
    where: { id: testRunId },
    include: {
      promptVersion: true,
      project: true,
    },
  });

  if (!testRun) return;

  const testCase = await prisma.testCase.findUnique({
    where: { id: testCaseId },
  });

  if (!testCase) return;

  // Idempotency guard: if already completed, skip duplicate execution
  const existingResult = await prisma.testResult.findUnique({
    where: { testRunId_testCaseId: { testRunId, testCaseId } },
    include: { evaluation: true },
  });

  if (existingResult?.executionStatus === 'COMPLETED' && existingResult.evaluation) {
    return existingResult;
  }

  // Mark run as RUNNING if still PENDING
  if (testRun.status === 'PENDING') {
    await prisma.testRun.update({
      where: { id: testRunId },
      data: { status: 'RUNNING', startedAt: new Date() },
    });
  }

  // Mark individual test result as RUNNING
  const resultRecord = await prisma.testResult.upsert({
    where: { testRunId_testCaseId: { testRunId, testCaseId } },
    update: {
      executionStatus: 'RUNNING',
      attemptCount: { increment: 1 },
      errorMessage: null,
    },
    create: {
      testRunId,
      testCaseId,
      modelIdentifier: testRun.modelIdentifier,
      executionStatus: 'RUNNING',
      attemptCount: 1,
    },
  });

  try {
    const apiKey = await resolveGeminiApiKey(testRun.triggeredById);
    const provider = new GeminiProvider(apiKey);

    const modelConfig = testRun.promptVersion.modelConfig || {};
    const userPrompt = renderUserPrompt(testRun.promptVersion.userTemplate, testCase.input);

    // 1. Generate AI response
    const generation = await provider.generateResponse({
      model: testRun.modelIdentifier,
      systemPrompt: testRun.promptVersion.systemPrompt,
      userPrompt,
      temperature: modelConfig.temperature ?? 0.7,
      maxOutputTokens: modelConfig.maxOutputTokens ?? 1024,
    });

    // 2. Run objective deterministic checks
    const deterministicResult = runDeterministicChecks(generation.text, testCase);

    // 3. Run structured AI rubric evaluation
    const aiScores = await evaluateWithAI({
      provider,
      evaluatorModel: testRun.evaluatorModel,
      testCase,
      systemPrompt: testRun.promptVersion.systemPrompt,
      generatedResponse: generation.text,
      deterministicResult,
    });

    // 4. Aggregate final score & status
    const userConfig = await prisma.aPIConfiguration.findUnique({
      where: { userId_provider: { userId: testRun.triggeredById, provider: 'GEMINI' } },
    });

    const { overallScore, status } = aggregateEvaluation({
      aiScores,
      deterministicResult,
      weights: testRun.evaluatorWeights,
      passThreshold: userConfig?.passThreshold ?? 70,
    });

    // 5. Persist TestResult + Evaluation atomically
    await prisma.$transaction(async (tx) => {
      await tx.testResult.update({
        where: { id: resultRecord.id },
        data: {
          generatedResponse: generation.text,
          executionStatus: 'COMPLETED',
          executionTimeMs: generation.executionTimeMs,
          promptTokens: generation.promptTokens,
          completionTokens: generation.completionTokens,
          totalTokens: generation.totalTokens,
          errorMessage: null,
        },
      });

      await tx.evaluation.upsert({
        where: { testResultId: resultRecord.id },
        update: {
          accuracyScore: aiScores.accuracyScore,
          relevanceScore: aiScores.relevanceScore,
          completenessScore: aiScores.completenessScore,
          instructionScore: aiScores.instructionScore,
          formatScore: aiScores.formatScore,
          overallScore,
          status,
          deterministicPassed: deterministicResult.passed,
          deterministicDetails: deterministicResult.checks,
          explanation: aiScores.explanation,
          identifiedIssues: aiScores.identifiedIssues,
          missingInformation: aiScores.missingInformation,
          suggestions: aiScores.suggestions,
        },
        create: {
          testResultId: resultRecord.id,
          accuracyScore: aiScores.accuracyScore,
          relevanceScore: aiScores.relevanceScore,
          completenessScore: aiScores.completenessScore,
          instructionScore: aiScores.instructionScore,
          formatScore: aiScores.formatScore,
          overallScore,
          status,
          deterministicPassed: deterministicResult.passed,
          deterministicDetails: deterministicResult.checks,
          explanation: aiScores.explanation,
          identifiedIssues: aiScores.identifiedIssues,
          missingInformation: aiScores.missingInformation,
          suggestions: aiScores.suggestions,
        },
      });
    });
  } catch (err) {
    await prisma.testResult.update({
      where: { id: resultRecord.id },
      data: {
        executionStatus: 'FAILED',
        errorMessage: err.message,
      },
    });

    if (err.retryable) {
      throw err; // Let BullMQ retry with backoff
    }
  } finally {
    await finalizeRunIfComplete(testRunId);
  }
}

async function finalizeRunIfComplete(testRunId) {
  const results = await prisma.testResult.findMany({
    where: { testRunId },
    include: { evaluation: true },
  });

  const run = await prisma.testRun.findUnique({
    where: { id: testRunId },
    include: { project: true },
  });

  if (!run) return;

  const finishedCount = results.filter(
    (r) => r.executionStatus === 'COMPLETED' || r.executionStatus === 'FAILED'
  ).length;

  const passedTests = results.filter((r) => r.evaluation?.status === 'PASS').length;
  const failedTests = results.filter(
    (r) => r.executionStatus === 'FAILED' || r.evaluation?.status === 'FAIL'
  ).length;
  const needsReviewTests = results.filter((r) => r.evaluation?.status === 'NEEDS_REVIEW').length;

  const scored = results.filter((r) => r.evaluation?.overallScore != null);
  const averageScore =
    scored.length > 0
      ? Number(
          (
            scored.reduce((acc, r) => acc + r.evaluation.overallScore, 0) / scored.length
          ).toFixed(2)
        )
      : null;

  const isDone = finishedCount >= run.totalTests;
  let nextStatus = run.status;

  if (isDone) {
    const executionFailures = results.filter((r) => r.executionStatus === 'FAILED').length;
    if (executionFailures === run.totalTests) {
      nextStatus = 'FAILED';
    } else if (executionFailures > 0) {
      nextStatus = 'PARTIAL_FAILURE';
    } else {
      nextStatus = 'COMPLETED';
    }
  }

  await prisma.testRun.update({
    where: { id: testRunId },
    data: {
      completedTests: finishedCount,
      passedTests,
      failedTests,
      needsReviewTests,
      averageScore,
      status: nextStatus,
      ...(isDone ? { completedAt: new Date() } : {}),
    },
  });

  if (isDone && run.status !== nextStatus) {
    await prisma.notification.create({
      data: {
        userId: run.triggeredById,
        type: nextStatus === 'FAILED' ? 'RUN_FAILED' : 'RUN_COMPLETED',
        title:
          nextStatus === 'FAILED'
            ? `Evaluation Run Failed (${run.project.name})`
            : `Evaluation Run Completed (${run.project.name})`,
        message: `${passedTests}/${run.totalTests} passed${
          averageScore != null ? ` • Avg Score: ${averageScore}%` : ''
        }`,
        linkUrl: `/runs/${run.id}/results`,
      },
    });
  }
}

module.exports = { executeTestCaseJob, finalizeRunIfComplete };
