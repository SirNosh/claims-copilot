import { z } from 'zod';

export const citationSchema = z.object({
  doc_id: z.string().min(1),
  chunk_id: z.string().min(1),
  source_title: z.string().min(1),
  section_id: z.string().min(1),
  snippet: z.string().min(1),
});

export type Citation = z.infer<typeof citationSchema>;
