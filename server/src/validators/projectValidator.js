const { z } = require('zod');

const createProjectSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2, 'Project name must be at least 2 characters').max(120),
    description: z.string().trim().max(1000).optional().nullable(),
    category: z.string().trim().min(2, 'Category is required').max(80),
    aiProvider: z.enum(['GEMINI']).default('GEMINI'),
  }),
});

const updateProjectSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2, 'Project name must be at least 2 characters').max(120).optional(),
    description: z.string().trim().max(1000).optional().nullable(),
    category: z.string().trim().min(2).max(80).optional(),
    aiProvider: z.enum(['GEMINI']).optional(),
  }),
});

module.exports = { createProjectSchema, updateProjectSchema };
