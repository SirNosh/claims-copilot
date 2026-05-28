import { z } from 'zod';
import { citationSchema } from './citation.js';
import { failureSchema } from './failure.js';

const eventBaseSchema = z.object({
  request_id: z.string().min(1),
  sequence: z.number().int().nonnegative(),
});

export const streamEventSchema = z.discriminatedUnion('type', [
  eventBaseSchema.extend({
    type: z.literal('status'),
    payload: z.object({
      message: z.string().min(1),
    }),
  }),
  eventBaseSchema.extend({
    type: z.literal('answer_delta'),
    payload: z.object({
      text: z.string(),
    }),
  }),
  eventBaseSchema.extend({
    type: z.literal('citation'),
    payload: citationSchema,
  }),
  eventBaseSchema.extend({
    type: z.literal('final'),
    payload: z.object({
      message: z.string(),
      citations: z.array(citationSchema),
    }),
  }),
  eventBaseSchema.extend({
    type: z.literal('failure'),
    payload: failureSchema,
  }),
  eventBaseSchema.extend({
    type: z.literal('done'),
    payload: z.object({}).default({}),
  }),
]);

export type StreamEvent = z.infer<typeof streamEventSchema>;
