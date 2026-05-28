import { describe, expect, it } from 'vitest';
import {
  auditLogEntrySchema,
  chatTurnRequestSchema,
  citationSchema,
  domPayloadSchema,
  failureSchema,
  streamEventSchema,
} from '../index.js';

describe('shared schema exports', () => {
  it('exports strict starter schemas for cross-boundary payloads', () => {
    expect(domPayloadSchema.safeParse({
      form_type: 'auto_claim',
      policy_id: 'POL-100',
      form_fields: [{ name: 'policy_number', label: 'Policy number', required: true, value_present: true }],
      current_field_values: { policy_number: 'POL-100' },
    }).success).toBe(true);

    expect(chatTurnRequestSchema.safeParse({
      session_id: 'session-1',
      client_turn_id: 'turn-1',
      message: 'What coverage applies?',
      dom_payload: {
        form_type: 'auto_claim',
        policy_id: 'POL-100',
        form_fields: [],
        current_field_values: {},
      },
    }).success).toBe(true);

    expect(streamEventSchema.safeParse({
      type: 'done',
      request_id: 'req-1',
      sequence: 1,
      payload: {},
    }).success).toBe(true);
    expect(citationSchema.safeParse({
      doc_id: 'policy',
      chunk_id: 'chunk-1',
      source_title: 'Policy',
      section_id: 'Coverage',
      snippet: 'Coverage text.',
    }).success).toBe(true);
    expect(failureSchema.safeParse({ code: 'missing_policy', message: 'Policy is required.' }).success).toBe(true);
    expect(auditLogEntrySchema.safeParse({
      request_id: 'req-1',
      session_id: 'session-1',
      event: 'health_checked',
      created_at: '2026-05-28T17:30:00.000Z',
    }).success).toBe(true);
  });
});
