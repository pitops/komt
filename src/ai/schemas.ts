import { z } from 'zod';

export const commitTypeSchema = z.enum(['feat', 'fix', 'docs', 'style', 'refactor', 'test', 'chore']);

export const commitMessageSchema = z.object({
  type: commitTypeSchema,
  scope: z.union([z.string().min(1), z.null()]),
  title: z.string().min(1).max(50),
  body: z.string().optional(),
});

export const commitGroupSchema = commitMessageSchema.extend({
  files: z.array(z.string().min(1)),
});

export const simpleAnalysisSchema = commitMessageSchema;

export const composeAnalysisSchema = z.object({
  commits: z.array(commitGroupSchema),
});
