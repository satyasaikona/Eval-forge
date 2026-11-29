const { z } = require('zod');

const updateSettingsSchema = z.object({
  body: z.object({
    apiKey: z.string().trim().optional(),
    clearApiKey: z.boolean().optional(),
    defaultModel: z.string().trim().min(1).optional(),
    defaultEvaluator: z.string().trim().min(1).optional(),
    passThreshold: z.number().min(1).max(100).optional(),
    evaluationWeights: z
      .object({
        accuracy: z.number().min(0).max(1),
        relevance: z.number().min(0).max(1),
        completeness: z.number().min(0).max(1),
        instruction: z.number().min(0).max(1),
        format: z.number().min(0).max(1),
      })
      .optional(),
  }),
});

const adminUpdateUserSchema = z.object({
  body: z.object({
    isActive: z.boolean().optional(),
    role: z.enum(['DEVELOPER', 'ADMIN']).optional(),
  }),
});

module.exports = { updateSettingsSchema, adminUpdateUserSchema };
