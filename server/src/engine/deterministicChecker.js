/**
 * Runs objective, deterministic checks on the generated AI response.
 * Never delegates objective rules (JSON validity, required/forbidden phrases, length) to an AI judge.
 */
function runDeterministicChecks(generatedResponse, testCase) {
  const checks = [];
  const text = generatedResponse || '';
  const lowerText = text.toLowerCase();

  // 1. Non-empty check
  const nonEmpty = text.trim().length > 0;
  checks.push({
    name: 'Non-empty response',
    passed: nonEmpty,
    detail: nonEmpty ? 'Response contains content.' : 'Response was empty.',
  });

  // 2. JSON format check
  if (testCase.expectedFormat === 'JSON') {
    let jsonValid = false;
    let jsonDetail = 'Valid JSON.';
    try {
      const cleaned = text
        .trim()
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/```$/i, '')
        .trim();
      JSON.parse(cleaned);
      jsonValid = true;
    } catch (err) {
      jsonDetail = `Invalid JSON output: ${err.message}`;
    }
    checks.push({
      name: 'Valid JSON format',
      passed: jsonValid,
      detail: jsonDetail,
    });
  }

  const rules = testCase.deterministicRules || {};

  // 3. Must-contain phrases
  if (Array.isArray(rules.mustContain) && rules.mustContain.length > 0) {
    for (const phrase of rules.mustContain) {
      const found = lowerText.includes(String(phrase).toLowerCase());
      checks.push({
        name: `Must contain "${phrase}"`,
        passed: found,
        detail: found ? `Found "${phrase}".` : `Missing required phrase "${phrase}".`,
      });
    }
  }

  // 4. Must-NOT-contain phrases
  if (Array.isArray(rules.mustNotContain) && rules.mustNotContain.length > 0) {
    for (const phrase of rules.mustNotContain) {
      const found = lowerText.includes(String(phrase).toLowerCase());
      checks.push({
        name: `Must not contain "${phrase}"`,
        passed: !found,
        detail: !found
          ? `Did not contain forbidden phrase "${phrase}".`
          : `Contained forbidden phrase "${phrase}".`,
      });
    }
  }

  // 5. Max length
  if (typeof rules.maxLength === 'number' && rules.maxLength > 0) {
    const withinLimit = text.length <= rules.maxLength;
    checks.push({
      name: `Max length <= ${rules.maxLength} chars`,
      passed: withinLimit,
      detail: `Length is ${text.length} chars.`,
    });
  }

  const passed = checks.every((c) => c.passed);
  return { passed, checks };
}

module.exports = { runDeterministicChecks };
