import { z } from 'zod';
import { domPayloadSchema } from './dom-payload.js';

export const chatTurnRequestSchema = z.object({
  request_id: z.string().min(1).optional(),
  session_id: z.string().min(1),
  client_turn_id: z.string().min(1),
  message: z.string().min(1),
  dom_payload: domPayloadSchema,
});

export type ChatTurnRequest = z.infer<typeof chatTurnRequestSchema>;
