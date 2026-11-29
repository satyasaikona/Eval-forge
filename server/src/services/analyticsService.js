const prisma = require('../config/db');

async function getDashboardAnalytics(userId, { projectId, from, to }) {
  const dateFilter =
    from || to
      ? {
          createdAt: {
            ...(from ? { gte: new Date(from) } : {}),
            ...(to ? { lte: new Date(to) } : {}),
          },
        }
      : {};

  const projectWhere = {
    userId,
    ...(projectId && projectId !== 'ALL' ? { id: projectId } : {}),
  };

  const runWhere = {
    project: projectWhere,
    ...dateFilter,
  };

  const [
    totalProjects,
    totalPrompts,
    totalTestCases,
    runs,
    evaluations,
    recentRuns,
  ] = await Promise.all([
    prisma.project.count({ where: { userId } }),
    prisma.prompt.count({ where: { project: projectWhere } }),
    prisma.testCase.count({ where: { project: projectWhere } }),
    prisma.testRun.findMany({
      where: runWhere,
      orderBy: { createdAt: 'asc' },
      include: {
        promptVersion: {
          select: {
            versionNumber: true,
            prompt: { select: { name: true } },
          },
        },
        testResults: {
          select: { executionTimeMs: true, totalTokens: true },
        },
      },
    }),
    prisma.evaluation.findMany({
      where: {
        testResult: {
          testRun: runWhere,
        },
      },
      select: {
        status: true,
        overallScore: true,
        accuracyScore: true,
        relevanceScore: true,
        completenessScore: true,
        instructionScore: true,
        formatScore: true,
      },
    }),
    prisma.testRun.findMany({
      where: { project: { userId } },
      take: 6,
      orderBy: { createdAt: 'desc' },
      include: {
        project: { select: { id: true, name: true } },
        promptVersion: {
          select: {
            versionNumber: true,
            prompt: { select: { name: true } },
          },
        },
      },
    }),
  ]);

  const totalRuns = runs.length;
  const totalEvaluated = evaluations.length;
  const passedCount = evaluations.filter((e) => e.status === 'PASS').length;
  const failedCount = evaluations.filter((e) => e.status === 'FAIL').length;
  const needsReviewCount = evaluations.filter((e) => e.status === 'NEEDS_REVIEW').length;

  const overallPassRate =
    totalEvaluated > 0 ? Number(((passedCount / totalEvaluated) * 100).toFixed(1)) : 0;

  const averageScore =
    totalEvaluated > 0
      ? Number(
          (
            evaluations.reduce((acc, e) => acc + e.overallScore, 0) / totalEvaluated
          ).toFixed(1)
        )
      : 0;

  // Time-series trend per run
  const runTrends = runs.map((r) => {
    const passRate =
      r.totalTests > 0 ? Number(((r.passedTests / r.totalTests) * 100).toFixed(1)) : 0;
    const latencies = r.testResults.map((tr) => tr.executionTimeMs).filter((v) => v != null);
    const avgLatencyMs =
      latencies.length > 0
        ? Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length)
        : 0;
    return {
      id: r.id,
      date: new Date(r.createdAt).toLocaleDateString(),
      label: `${r.promptVersion.prompt.name} v${r.promptVersion.versionNumber}`,
      passRate,
      averageScore: r.averageScore ?? 0,
      avgLatencyMs,
    };
  });

  const failureDistribution = [
    { name: 'Passed', value: passedCount, color: '#10b981' },
    { name: 'Failed', value: failedCount, color: '#ef4444' },
    { name: 'Needs Review', value: needsReviewCount, color: '#f59e0b' },
  ];

  return {
    kpis: {
      totalProjects,
      totalPrompts,
      totalTestCases,
      totalRuns,
      overallPassRate,
      failedCount,
      averageScore,
    },
    runTrends,
    failureDistribution,
    recentRuns,
  };
}

module.exports = { getDashboardAnalytics };
