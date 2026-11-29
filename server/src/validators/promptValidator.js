const { z } = require('zod');

const modelConfigSchema = z
  .object({
    temperature: z.number().min(0).max(2).default(0.7),
    maxOutputTokens: z.number().int().min(64).max(8192).default(1024),
  })
  .optional();

const createPromptSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2, 'Prompt name is required').max(120),
    description: z.string().trim().max(500).optional().nullable(),
    systemPrompt: z.string().trim().min(1, 'System prompt is required'),
    userTemplate: z.string().trim().optional().nullable(),
    commitMessage: z.string().trim().max(250).optional().nullable(),
    modelConfig: modelConfigSchema,
  }),
});

const createVersionSchema = z.object({
  body: z.object({
    systemPrompt: z.string().trim().min(1, 'System prompt is required'),
    userTemplate: z.string().trim().optional().nullable(),
    commitMessage: z.string().trim().max(250).optional().nullable(),
    modelConfig: modelConfigSchema,
  }),
});

module.exports = { createPromptSchema, createVersionSchema };
