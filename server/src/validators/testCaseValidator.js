const { z } = require('zod');

const CATEGORIES = [
  'ACCURACY',
  'RELEVANCE',
  'COMPLETENESS',
  'SECURITY',
  'INSTRUCTION_FOLLOWING',
  'FORMATTING',
  'EDGE_CASES',
];

const FORMATS = ['TEXT', 'JSON', 'MARKDOWN', 'CODE', 'LIST'];

const deterministicRulesSchema = z
  .object({
    mustContain: z.array(z.string()).optional(),
    mustNotContain: z.array(z.string()).optional(),
    maxLength: z.number().int().positive().optional().nullable(),
  })
  .optional()
  .nullable();

const createTestCaseSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2, 'Test case name is required').max(150),
    input: z.string().trim().min(1, 'Input question/prompt is required'),
    expectedBehavior: z.string().trim().min(1, 'Expected behavior is required'),
    evaluationCriteria: z.string().trim().optional().nullable(),
    expectedFormat: z.enum(FORMATS).default('TEXT'),
    category: z.enum(CATEGORIES).default('ACCURACY'),
    deterministicRules: deterministicRulesSchema,
  }),
});

const updateTestCaseSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(150).optional(),
    input: z.string().trim().min(1).optional(),
    expectedBehavior: z.string().trim().min(1).optional(),
    evaluationCriteria: z.string().trim().optional().nullable(),
    expectedFormat: z.enum(FORMATS).optional(),
    category: z.enum(CATEGORIES).optional(),
    deterministicRules: deterministicRulesSchema,
  }),
});

module.exports = {
  createTestCaseSchema,
  updateTestCaseSchema,
  CATEGORIES,
  FORMATS,
};
