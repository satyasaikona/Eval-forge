/**
 * Combines deterministic check gates and weighted AI rubric scores into a final status.
 */
function aggregateEvaluation({ aiScores, deterministicResult, weights, passThreshold = 70 }) {
  const w = {
    accuracy: weights?.accuracy ?? 0.3,
    relevance: weights?.relevance ?? 0.2,
    completeness: weights?.completeness ?? 0.2,
    instruction: weights?.instruction ?? 0.15,
    format: weights?.format ?? 0.15,
  };

  const weightSum = w.accuracy + w.relevance + w.completeness + w.instruction + w.format || 1;

  const weightedSum =
    aiScores.accuracyScore * w.accuracy +
    aiScores.relevanceScore * w.relevance +
    aiScores.completenessScore * w.completeness +
    aiScores.instructionScore * w.instruction +
    aiScores.formatScore * w.format;

  const overallScore = Number((weightedSum / weightSum).toFixed(2));

  // Deterministic checks act as a hard gate: if objective checks fail, the test fails.
  let status = 'PASS';
  if (!deterministicResult.passed) {
    status = 'FAIL';
  } else if (aiScores.uncertain || Math.abs(overallScore - passThreshold) <= 5) {
    status = 'NEEDS_REVIEW';
  } else if (overallScore < passThreshold) {
    status = 'FAIL';
  }

  return {
    overallScore,
    status,
  };
}

module.exports = { aggregateEvaluation };
