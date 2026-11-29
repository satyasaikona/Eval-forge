const { z } = require('zod');

const evaluationJsonSchema = z.object({
  accuracyScore: z.number().min(0).max(100),
  relevanceScore: z.number().min(0).max(100),
  completenessScore: z.number().min(0).max(100),
  instructionScore: z.number().min(0).max(100),
  formatScore: z.number().min(0).max(100),
  uncertain: z.boolean().default(false),
  explanation: z.string().min(1),
  identifiedIssues: z.array(z.string()).default([]),
  missingInformation: z.array(z.string()).default([]),
  suggestions: z.array(z.string()).default([]),
});

/**
 * Uses Gemini as a structured rubric evaluator for subjective quality dimensions.
 * Validates the returned JSON with Zod and handles malformed AI outputs safely.
 */
async function evaluateWithAI({
  provider,
  evaluatorModel,
  testCase,
  systemPrompt,
  generatedResponse,
  deterministicResult,
}) {
  const evaluatorSystemPrompt = `You are an impartial, strict AI Quality Assurance Evaluator.
Evaluate the AI-generated response against the test case's expected behavior and criteria.
Do NOT assume the response is correct without verifying every requirement.
If factual accuracy cannot be verified from the reference criteria or the response is ambiguous, set "uncertain": true.

Respond ONLY with a valid JSON object matching this exact schema:
{
  "accuracyScore": number (0-100),
  "relevanceScore": number (0-100),
  "completenessScore": number (0-100),
  "instructionScore": number (0-100),
  "formatScore": number (0-100),
  "uncertain": boolean,
  "explanation": string,
  "identifiedIssues": string[],
  "missingInformation": string[],
  "suggestions": string[]
}`;

  const evaluatorUserPrompt = `
=== SYSTEM PROMPT TESTED ===
${systemPrompt}

=== TEST CASE ===
Name: ${testCase.name}
Category: ${testCase.category}
Expected Format: ${testCase.expectedFormat}
Input: ${testCase.input}
Expected Behavior / Reference Criteria: ${testCase.expectedBehavior}
Additional Criteria: ${testCase.evaluationCriteria || 'None'}

=== DETERMINISTIC CHECKS SUMMARY ===
All Deterministic Checks Passed: ${deterministicResult.passed}
Details: ${JSON.stringify(deterministicResult.checks)}

=== GENERATED AI RESPONSE ===
${generatedResponse}
`;

  try {
    const res = await provider.generateResponse({
      model: evaluatorModel,
      systemPrompt: evaluatorSystemPrompt,
      userPrompt: evaluatorUserPrompt,
      temperature: 0.1,
      maxOutputTokens: 1024,
      responseMimeType: 'application/json',
    });

    const cleaned = res.text
      .trim()
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();

    const parsedJson = JSON.parse(cleaned);
    return evaluationJsonSchema.parse(parsedJson);
  } catch (err) {
    // Graceful fallback when evaluator returns malformed JSON or fails validation
    return {
      accuracyScore: 50,
      relevanceScore: 50,
      completenessScore: 50,
      instructionScore: 50,
      formatScore: deterministicResult.passed ? 70 : 30,
      uncertain: true,
      explanation: `Automated AI evaluator returned an unparseable response (${err.message}). Marked for human review.`,
      identifiedIssues: ['Evaluator output could not be parsed as valid JSON.'],
      missingInformation: [],
      suggestions: ['Review this response manually.'],
    };
  }
}

module.exports = { evaluateWithAI };
