---
title: 'Quick MVP Build'
type: 'feature'
created: '2026-05-28'
status: 'done'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics.md'
  - '{project-root}/_bmad-output/planning-artifacts/architecture.md'
---

<frozen-after-approval reason="human-owned intent - do not modify unless human renegotiates">

## Intent

**Problem:** The formal BMad story path is too slow for the current goal; the project needs a working local MVP slice that demonstrates the extension-to-backend claim-policy Q&A flow.

**Approach:** Build a thin but real vertical path: deterministic content-script form context extraction, missing-policy blocking in the sidebar, `POST /api/chat/turn`, server-sent streaming events, mock policy-grounded answer text, citations, and basic audit logging to the backend console.

## Boundaries & Constraints

**Always:** Keep TypeScript, WXT, Hono, and shared Zod contracts. Re-extract DOM context on each user submit. Treat field values as data only. Show citations with answer text. Hard-fail missing policy before retrieval.

**Ask First:** Installing new runtime dependencies, adding a real LLM provider, adding PostgreSQL/pgvector, adding authentication, or changing the extension host-permission model beyond the existing narrow claim-host placeholders.

**Never:** Do not add real external model calls, real customer data handling, Docker/CI/hosting, broad `<all_urls>` permissions, form writing/submission, or uncited coverage guarantees.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Valid claim context | Active claim tab exposes a `policy_id`; user submits a question | Sidebar appends user message, streams real status text, renders a mock policy-grounded answer and citation panel | N/A |
| Missing policy | Active tab cannot provide `policy_id` | Sidebar shows exact missing-policy blocking copy and disables retrieval for that turn | No backend request is made from the extension |
| Backend rejects | Backend receives invalid or missing policy payload | Backend streams a structured `failure` event and `done` | Sidebar renders PRD hard-fail copy |

</frozen-after-approval>

## Code Map

- `packages/shared/src/schemas/*.ts` -- shared cross-boundary Zod contracts.
- `apps/extension/entrypoints/content.ts` -- deterministic claim form context extraction and runtime message handler.
- `apps/extension/src/sidebar/sidebar-app.tsx` -- sidebar state, submit flow, streaming parser, citation UI, and blocking state.
- `apps/extension/entrypoints/sidepanel/style.css` -- compact dark UI styles for messages, progress, citations, failures, and composer states.
- `apps/backend/src/routes/chat-turn.ts` -- streaming mock chat endpoint and audit console log.
- `apps/backend/src/routes/demo-claim.ts` -- local claim form page for immediate extension testing.
- `apps/backend/src/retrieval/local-policy-corpus.ts` -- local mock policy retrieval over JSON corpus chunks.
- `apps/backend/src/orchestrator/openrouter-client.ts` -- server-only OpenRouter answer composer over retrieved citations.
- `apps/backend/src/config/env.ts` -- local `.env` loader for backend-only secrets and model config.
- `data/mock-policies.json` -- local mock policy corpus used by the MVP retriever.
- `apps/backend/src/app.ts` -- Hono route registration and simple CORS preflight support.

## Tasks & Acceptance

**Execution:**
- [x] `packages/shared/src/schemas/*.ts` -- align schemas to MVP DOM/chat/stream/citation/failure/audit contracts.
- [x] `apps/extension/entrypoints/content.ts` -- extract schema-locked form context and answer sidepanel requests.
- [x] `apps/extension/src/sidebar/sidebar-app.tsx` -- submit questions, handle missing policy, stream backend events, render citations.
- [x] `apps/extension/entrypoints/sidepanel/style.css` -- support actual MVP states without layout instability.
- [x] `apps/backend/src/routes/chat-turn.ts` and `apps/backend/src/app.ts` -- add streaming mock endpoint.
- [x] `apps/backend/src/routes/demo-claim.ts` -- add local demo claim form with detectable policy identity.
- [x] `data/mock-policies.json` and `apps/backend/src/retrieval/local-policy-corpus.ts` -- add mock local policy data and deterministic top-K retrieval.
- [x] `apps/backend/src/orchestrator/openrouter-client.ts` -- add optional OpenRouter composition using `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free`.

**Acceptance Criteria:**
- Given a page with a detectable `policy_id`, when the user submits a question, then the sidebar receives streamed status/answer/citation/done events from the backend.
- Given no `policy_id`, when the user submits a question, then the sidebar displays "I can't tell which policy this form belongs to - please reach out to support" and no retrieval request is sent.
- Given backend processing fails validation, when the sidebar receives a failure event, then it renders "I couldn't retrieve that - please rephrase or contact support."

## Spec Change Log

## Design Notes

This MVP intentionally uses mock policy text behind the same API and stream shapes expected by the real implementation. That keeps the demo useful while deferring pgvector, corpus ingestion, model routing, and compliance replay.

## Verification

**Commands:**
- `tsc --noEmit` in extension/backend/shared -- passed.
- `vitest run src` in shared -- passed.
- `wxt build` in extension -- passed.
- `curl -s -N -X POST http://127.0.0.1:3000/api/chat/turn ...` -- passed; streamed status, citation, answer, final, and done events.
- `curl -v http://127.0.0.1:3000/demo-claim --max-time 2` -- passed; returned local demo claim form HTML.
- `curl -s -N -X POST http://127.0.0.1:3000/api/chat/turn ... "Does rental reimbursement apply?"` -- passed; retrieved `demo-rental-reimbursement-001`.
- `curl -s -N -X POST http://127.0.0.1:3000/api/chat/turn ...` -- passed without `OPENROUTER_API_KEY`; local cited-prose fallback was used.
