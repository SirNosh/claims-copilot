import { z } from 'zod';

export const claimFieldSchema = z.object({
  name: z.string().min(1),
  label: z.string().min(1),
  required: z.boolean(),
  value_present: z.boolean(),
});

export const domPayloadSchema = z.object({
  form_type: z.string().min(1),
  form_fields: z.array(claimFieldSchema),
  current_field_values: z.record(z.string(), z.string()),
  policy_id: z.string().min(1).optional(),
});

export type ClaimField = z.infer<typeof claimFieldSchema>;
export type DomPayload = z.infer<typeof domPayloadSchema>;
