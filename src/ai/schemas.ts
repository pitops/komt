import { z } from 'zod';

export const commitTypeSchema = z.enum(['feat', 'fix', 'docs', 'style', 'refactor', 'test', 'chore']);

export const commitMessageSchema = z.object({
  type: commitTypeSchema,
  scope: z.string().nullable(),
  title: z.string().max(50),
  body: z.string().optional(),
});

export const commitGroupSchema = commitMessageSchema.extend({
  files: z.array(z.string()),
});

export const simpleAnalysisSchema = commitMessageSchema;

export const composeAnalysisSchema = z.array(commitGroupSchema);
