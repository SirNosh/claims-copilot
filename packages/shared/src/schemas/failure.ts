import { z } from 'zod';

export const failureSchema = z.object({
  code: z.enum([
    'validation_failure',
    'missing_policy',
    'timeout',
    'empty_result',
    'below_threshold_relevance',
    'provider_error',
    'internal_error',
  ]),
  message: z.string().min(1),
  retryable: z.boolean().default(false),
});

export type Failure = z.infer<typeof failureSchema>;
