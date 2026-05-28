import { z } from 'zod';

export const auditLogEntrySchema = z.object({
  request_id: z.string().min(1),
  session_id: z.string().min(1),
  event: z.string().min(1),
  created_at: z.string().datetime(),
  model_version: z.string().min(1).default('mock-mvp'),
  system_prompt_version: z.string().min(1).default('mock-mvp'),
  embedding_model_version: z.string().min(1).default('mock-mvp'),
  corpus_index_version: z.string().min(1).default('mock-mvp'),
  metadata: z.record(z.string(), z.unknown()).default({}),
});

export type AuditLogEntry = z.infer<typeof auditLogEntrySchema>;
