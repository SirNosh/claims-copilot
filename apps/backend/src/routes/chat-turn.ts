import { Hono } from 'hono';
import {
  auditLogEntrySchema,
  chatTurnRequestSchema,
  type StreamEvent,
  streamEventSchema,
} from '@smtg/shared';
import { generatePolicyAnswer } from '../orchestrator/openrouter-client.js';

const encoder = new TextEncoder();

export const chatTurnRoute = new Hono();

function writeEvent(controller: ReadableStreamDefaultController<Uint8Array>, event: StreamEvent): void {
  const parsed = streamEventSchema.parse(event);
  controller.enqueue(encoder.encode(`data: ${JSON.stringify(parsed)}\n\n`));
}

function audit(event: string, requestId: string, sessionId: string, metadata: Record<string, unknown>): void {
  const entry = auditLogEntrySchema.parse({
    request_id: requestId,
    session_id: sessionId,
    event,
    created_at: new Date().toISOString(),
    metadata,
  });

  console.info(JSON.stringify(entry));
}

chatTurnRoute.post('/', async (c) => {
  const requestId = crypto.randomUUID();
  const json = await c.req.json().catch(() => undefined);
  const parsed = chatTurnRequestSchema.safeParse(json);

  if (!parsed.success) {
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        writeEvent(controller, {
          type: 'failure',
          request_id: requestId,
          sequence: 0,
          payload: {
            code: 'validation_failure',
            message: "I couldn't retrieve that - please rephrase or contact support.",
            retryable: false,
          },
        });
        writeEvent(controller, { type: 'done', request_id: requestId, sequence: 1, payload: {} });
        controller.close();
      },
    });

    return c.body(stream, 400, {
      'content-type': 'text/event-stream; charset=utf-8',
      'cache-control': 'no-cache',
      connection: 'keep-alive',
    });
  }

  const turn = parsed.data;
  const activeRequestId = turn.request_id ?? requestId;
  const policyId = turn.dom_payload.policy_id;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      if (!policyId) {
        audit('chat_turn_missing_policy', activeRequestId, turn.session_id, {
          client_turn_id: turn.client_turn_id,
          form_type: turn.dom_payload.form_type,
        });
        writeEvent(controller, {
          type: 'failure',
          request_id: activeRequestId,
          sequence: 0,
          payload: {
            code: 'missing_policy',
            message: "I couldn't retrieve that - please rephrase or contact support.",
            retryable: false,
          },
        });
        writeEvent(controller, { type: 'done', request_id: activeRequestId, sequence: 1, payload: {} });
        controller.close();
        return;
      }

      audit('chat_turn_started', activeRequestId, turn.session_id, {
        client_turn_id: turn.client_turn_id,
        policy_id: policyId,
        form_type: turn.dom_payload.form_type,
        field_count: turn.dom_payload.form_fields.length,
      });

      writeEvent(controller, {
        type: 'status',
        request_id: activeRequestId,
        sequence: 0,
        payload: { message: 'Thinking with available tools...' },
      });

      let answer;
      try {
        answer = await generatePolicyAnswer({
          question: turn.message,
          policyId,
        });
      } catch (error) {
        audit('chat_turn_provider_error', activeRequestId, turn.session_id, {
          policy_id: policyId,
          error: error instanceof Error ? error.message : 'Unknown OpenRouter error',
        });
        writeEvent(controller, {
          type: 'failure',
          request_id: activeRequestId,
          sequence: 1,
          payload: {
            code: 'provider_error',
            message: "I couldn't retrieve that - please rephrase or contact support.",
            retryable: false,
          },
        });
        writeEvent(controller, {
          type: 'done',
          request_id: activeRequestId,
          sequence: 2,
          payload: {},
        });
        controller.close();
        return;
      }

      answer.citations.forEach((citation, index) => {
        writeEvent(controller, {
          type: 'citation',
          request_id: activeRequestId,
          sequence: 1 + index,
          payload: citation,
        });
      });

      writeEvent(controller, {
        type: 'answer_delta',
        request_id: activeRequestId,
        sequence: 1 + answer.citations.length,
        payload: { text: answer.text },
      });
      writeEvent(controller, {
        type: 'final',
        request_id: activeRequestId,
        sequence: 2 + answer.citations.length,
        payload: {
          message: answer.text,
          citations: answer.citations,
        },
      });
      writeEvent(controller, {
        type: 'done',
        request_id: activeRequestId,
        sequence: 3 + answer.citations.length,
        payload: {},
      });

      audit('chat_turn_completed', activeRequestId, turn.session_id, {
        tool_called: answer.tool_called,
        tool_query: answer.tool_query,
        query_terms: answer.query_terms,
        returned_chunk_ids: answer.returned_chunk_ids,
        selected_chunk_ids: answer.selected_chunk_ids,
        citation_ids: answer.citations.map((item) => item.chunk_id),
        corpus_index_version: answer.corpus_index_version,
        model: answer.model,
        used_model: answer.used_model,
        fallback_reason: answer.fallback_reason,
        answer_length: answer.text.length,
      });

      controller.close();
    },
  });

  return c.body(stream, 200, {
    'content-type': 'text/event-stream; charset=utf-8',
    'cache-control': 'no-cache',
    connection: 'keep-alive',
  });
});
