const { z } = require('zod');

const startRunSchema = z.object({
  body: z.object({
    promptVersionId: z.string().uuid('Invalid prompt version ID'),
    testCaseIds: z.array(z.string().uuid()).min(1, 'Select at least one test case'),
    modelIdentifier: z.string().trim().min(1).default('gemini-2.5-flash'),
    evaluatorModel: z.string().trim().min(1).default('gemini-2.5-flash'),
  }),
});

const startComparisonSchema = z.object({
  body: z.object({
    versionAId: z.string().uuid('Invalid Version A ID'),
    versionBId: z.string().uuid('Invalid Version B ID'),
    testCaseIds: z.array(z.string().uuid()).min(1, 'Select at least one test case'),
    modelIdentifier: z.string().trim().min(1).default('gemini-2.5-flash'),
    evaluatorModel: z.string().trim().min(1).default('gemini-2.5-flash'),
  }),
});

const humanReviewSchema = z.object({
  body: z.object({
    humanOverrideStatus: z.enum(['PASS', 'FAIL', 'NEEDS_REVIEW']),
    humanReviewNotes: z.string().trim().max(2000).optional().nullable(),
  }),
});

module.exports = { startRunSchema, startComparisonSchema, humanReviewSchema };
