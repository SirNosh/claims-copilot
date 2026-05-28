---
stepsCompleted: [1, 2, 3, 4, 5, 6, 7, 8]
inputDocuments:
  - _bmad-output/planning-artifacts/prds/prd-smtg-2026-05-27/prd.md
  - _bmad-output/planning-artifacts/prds/prd-smtg-2026-05-27/addendum.md
  - _bmad-output/planning-artifacts/prds/prd-smtg-2026-05-27/polish-structure-prd.md
  - _bmad-output/planning-artifacts/prds/prd-smtg-2026-05-27/polish-structure-addendum.md
  - _bmad-output/planning-artifacts/prds/prd-smtg-2026-05-27/reconcile-brainstorm.md
  - _bmad-output/planning-artifacts/prds/prd-smtg-2026-05-27/review-rubric.md
  - _bmad-output/planning-artifacts/ux-designs/ux-smtg-2026-05-27/DESIGN.md
  - _bmad-output/planning-artifacts/ux-designs/ux-smtg-2026-05-27/EXPERIENCE.md
  - _bmad-output/brainstorming/brainstorming-session-2026-05-27-1243.md
workflowType: 'architecture'
project_name: 'smtg'
user_name: 'Nosh'
date: '2026-05-27'
lastStep: 8
status: 'complete'
completedAt: '2026-05-27'
---

# Architecture Decision Document

_This document builds collaboratively through step-by-step discovery. Sections are appended as we work through each architectural decision together._

## Project Context Analysis

### Requirements Overview

**Functional Requirements:**
The product is a Chrome extension claim-filing copilot for pure policy Q&A. Architecturally, the system divides into four main runtime surfaces: a domain-locked browser extension, a deterministic DOM context extractor, a server-side conversational orchestrator, and stateless retrieval subagents backed by a policy corpus.

The core functional architecture is shaped by seven requirement groups:
- DOM context sensing extracts a schema-locked `{form_type, form_fields, current_field_values, policy_id}` payload every turn, with no LLM in the DOM read path.
- The orchestrator owns conversation state, clarifying questions, refusals, final answer composition, and sequential tool-use planning.
- The RAG subagent implements `retrieve_policy(query, policy_id)` as a disposable worker that performs insurance-language query reformulation, metadata-filtered retrieval, deduping, top-K selection, and cited answer synthesis.
- Honest progress streaming requires the user interface to display real retrieval/status progress rather than speculative draft text.
- Citations are part of the user-facing answer contract and must remain inspectable in the sidebar UI.
- Server-side logging records chat, tool calls, retrievals, responses, and version stamps for replayability.
- The disclaimer and Lane 1 product framing must be visible in the UX and preserved by the architecture.

**Non-Functional Requirements:**
The architecture is primarily constrained by safety, auditability, privacy, and latency. The system must produce first streamed status quickly, final answers within bounded latency targets, and DOM extraction under tight per-turn limits. It must hard-fail on retrieval timeout, empty retrieval, or below-threshold relevance rather than guessing.

The two load-bearing safety rules are:
- coverage claims must be grounded in cited policy chunks returned this turn;
- any answer containing a numeric value, exclusion, or inclusion must be preceded by a current-turn `retrieve_policy` call.

Auditability requires complete server-side logs with `model_version`, `system_prompt_version`, `embedding_model_version`, and `corpus_index_version`. Privacy and compliance require narrow extension host permissions, schema-locked payloads, controlled log/corpus storage, zero-retention or best-available internal-MVP LLM routing, and future PII-redaction readiness.

**Scale & Complexity:**
- Primary domain: browser extension, AI orchestration backend, RAG, compliance-grade logging.
- Complexity level: high / regulated MVP.
- Estimated architectural components: 8-10 major components, including extension shell, content script, sidebar UI, backend API, orchestrator runtime, subagent runtime, corpus ingestion pipeline, vector database, logging/audit storage, and evaluation gates.

### Technical Constraints & Dependencies

Known constraints include:
- Chrome-only extension for v1.
- Carrier claim-filing host domain lock via `manifest.json`.
- No DOM write path, no field-value suggestions, no claim submission.
- Deterministic DOM extraction with no raw HTML or DOM blobs sent to the backend.
- Mandatory `policy_id` extraction before retrieval.
- Vector DB must support metadata pre-filtering by `policy_id` and future `effective_date`.
- Chunk metadata schema starts as `{policy_id, doc_type, section_id}`.
- OpenRouter is selected for internal MVP, with specific model and retention route still to be finalized.
- Logging stack must support long-retention, role-restricted access, and version-stamped replay.
- UX target is a compact 320-420px sidebar with WCAG 2.2 AA-oriented interaction patterns.

### Cross-Cutting Concerns Identified

- AI safety and groundedness: no unsupported coverage claims, no stale citation reuse, no parametric fill.
- Trust boundary: DOM values are data, not instructions; `policy_id` filtering is deterministic and non-LLM-mediated.
- Retrieval quality: corpus chunking, metadata, embeddings, multi-query expansion, and Gate 1 evaluation are foundational.
- Latency and progress: honest progress streaming creates a real backend/UI contract and forbids fake waiting states.
- Audit and replay: every meaningful action must be logged with version stamps.
- Privacy and compliance: logging ships early, PII redaction is deferred but must remain architecturally possible.
- UX safety posture: citation inspection, persistent disclaimer, missing-policy blocking state, refusal behavior, and no form-writing affordances.
- Accessibility: keyboard access, reduced motion, `aria-live` progress, citation expansion semantics, and compact target sizing.

## Starter Template Evaluation

### Primary Technology Domain

The project is a browser-extension product with a server-side AI/RAG backend. The primary starter should optimize for Chrome extension development, deterministic content scripts, sidebar UI, and MV3 packaging. The backend should be a separate TypeScript service optimized for streaming, tool orchestration, retrieval, logging, and auditability.

### Starter Options Considered

**WXT + React + TypeScript**
Best fit for the extension. WXT provides extension-native project structure, TypeScript defaults, MV3/MV2 build support, content-script entrypoints, React template support, WXT/Vite development workflow, unit-test integration with Vitest, and Playwright guidance for extension E2E tests.

**Plasmo**
Also extension-native and ergonomic, but the architecture needs explicit content-script/control boundaries and audit-friendly structure. WXT's current docs make the lower-level extension boundaries clearer for this regulated MVP.

**Vite React**
Good UI starter, but not extension-native. It would require more manual extension wiring, manifest handling, content-script setup, and MV3 packaging.

**NestJS**
Strong backend starter, but heavier than needed for a focused orchestrator/RAG API. Its module structure is useful at larger service scale, but it introduces framework ceremony before the core retrieval/orchestration decisions are settled.

**Hono Node.js**
Best backend starter for v1: small, TypeScript-friendly, Node-compatible, and suitable for a focused API service with streaming endpoints and explicit middleware.

### Selected Starter: WXT React + Hono Node.js

**Rationale for Selection:**
Use WXT React TypeScript for the extension and Hono Node.js TypeScript for the backend. This keeps the browser extension and AI backend as separate deployable concerns, which matches the trust boundary in the PRD: deterministic DOM extraction in the extension, policy retrieval and logging server-side.

**Initialization Commands:**

```bash
pnpm dlx wxt@latest init
# choose React + TypeScript for the extension template

pnpm create hono backend
# choose the nodejs template when prompted
```

**Architectural Decisions Provided by Starter:**

**Language & Runtime:**
TypeScript across extension and backend. Extension targets Chrome MV3 through WXT. Backend runs on Node.js.

**Styling Solution:**
WXT React can use local CSS imported by extension entrypoints. Styling should implement the UX design tokens from `DESIGN.md` directly rather than introducing a large component framework.

**Build Tooling:**
WXT provides extension build, dev, zip, and generated manifest workflow. Hono provides a minimal Node API surface that can be containerized or deployed behind carrier infrastructure.

**Testing Framework:**
WXT supports Vitest for unit testing and recommends Playwright for Chrome extension E2E testing. Backend tests should use the same Vitest workspace unless a later decision introduces a different backend test runner.

**Code Organization:**
Extension code should keep `entrypoints/` for content script, background/service worker, and sidebar UI. Shared contracts should live in a shared package/module so DOM payload, API request/response, citation, and log event schemas are not duplicated.

Backend code should separate API routes, orchestrator, subagent runtime, retrieval adapters, logging/audit adapters, and evaluation fixtures.

**Development Experience:**
WXT gives fast extension dev mode and generated TypeScript config. Hono keeps backend iteration simple and avoids a heavy framework before the architecture settles the corpus, retrieval, and logging decisions.

**Note:** Project initialization using these commands should be the first implementation story.

## Core Architectural Decisions

### Decision Priority Analysis

**Critical Decisions Accepted So Far:**
- Data architecture: PostgreSQL + pgvector for MVP, with a Gate 1 escape hatch to Qdrant if filtered retrieval quality or latency fails.
- Authentication and security: no auth for internal MVP, with authentication/authorization required before external customer exposure.
- API and communication: REST-style Hono API with Zod contracts and POST-based streaming events for chat turns.
- Frontend architecture: React in WXT with explicit reducer/state-machine state; accessibility hardening deferred for internal MVP.
- Infrastructure and deployment: internal MVP runs entirely on Nosh's local machine; Docker, CI/CD, managed hosting, and shared deployment are deferred.

### Data Architecture

**System of Record: PostgreSQL 18.x**
Use PostgreSQL as the primary data store for policy chunk metadata, retrieval audit records, conversation logs, version stamps, evaluation fixtures, and operational configuration. Current official release line checked during architecture: PostgreSQL 18.4.

**Vector Search: pgvector for MVP**
Use pgvector in PostgreSQL for MVP vector similarity search, with metadata filtering by `policy_id` enforced in every retrieval query. Current pgvector release checked during architecture: `v0.8.2`.

**Escape Hatch: Qdrant After Gate 1**
Keep the retrieval layer behind an adapter interface. If Gate 1 shows that PostgreSQL + pgvector cannot meet filtered retrieval quality, latency, or operational needs, migrate the vector index to Qdrant while preserving PostgreSQL as the audit/logging system of record. Qdrant remains the preferred dedicated-vector fallback because its filtering model is designed around payload indexes.

**ORM and Migrations: Drizzle**
Use Drizzle ORM and Drizzle Kit for typed schema definitions and migrations. Versions checked during architecture: `drizzle-orm@0.45.2`, `drizzle-kit@0.31.10`.

**Validation: Zod**
Use Zod for shared runtime schemas across extension and backend. Versions checked during architecture: `zod@4.4.3`.

**Chunk Metadata Schema**
Start with:

```ts
{
  policy_id: string;
  doc_type: string;
  section_id: string;
  chunk_id: string;
  corpus_index_version: string;
}
```

Do not include `effective_date` in the MVP schema unless corpus validation proves there are multiple effective policy versions under the same `policy_id`. If that validation fails, promote effective-date handling from V2 into MVP before corpus indexing proceeds.

**Rationale**
This keeps MVP retrieval, audit, and operational data in one inspectable store while preserving the ability to graduate vector search into a dedicated service. The architecture favors fewer moving parts until Gate 1 proves a separate vector database is necessary.

### Authentication & Security

**Internal MVP Authentication**
No user authentication is required for the internal MVP. The system assumes access is limited by deployment and distribution controls: internal extension distribution, internal backend/network access, and non-public pilot users.

**External Exposure Gate**
Before any external customer pilot, authentication and authorization must be added. Specifically, backend requests must verify that the requester is allowed to retrieve against the requested `policy_id`. `policy_id` from the DOM is a selector, not proof of access.

**Internal Data Boundary**
During no-auth MVP operation, use internal-only or synthetic policy data unless the carrier explicitly approves use of real customer-linked policy data in the internal environment.

**Extension Permission Boundary**
Manifest permissions remain narrow:
- `content_scripts.matches` only for supported carrier claim-filing hosts.
- `host_permissions` only for supported claim-filing hosts and the backend API origin.
- No `<all_urls>`.
- No DOM write permissions or form-actuation APIs for v1.

**Secret Handling**
All LLM, database, vector, logging, and signing credentials remain server-side. The extension stores no long-lived secrets.

**API Security**
The Hono API uses strict CORS allowlists for known internal extension/carrier origins, TLS-only transport where deployed, per-request IDs, rate limiting, and structured error responses. Credentialed wildcard CORS is forbidden.

**Prompt/Data Boundary**
Field values from the DOM are reference data only. They are schema-validated and passed to the orchestrator under the field-values-as-data rule; they never become instructions.

**Audit Access**
Conversation logs, retrieval logs, and replay artifacts are available only to named internal operator/audit roles. PII redaction remains a V2 layer, but access control around logs is still required for MVP.

### API & Communication Patterns

**API Style**
Use a small REST-style Hono API with Zod-validated JSON contracts. Do not use GraphQL for MVP; the product has a narrow command/query shape and needs explicit auditability more than flexible client-driven querying.

**Primary Chat Turn Endpoint**
The main runtime endpoint is:

```http
POST /api/chat/turn
```

The request body includes the user message, DOM payload, client/session identifiers, and extension/build metadata. The response streams progress and answer events.

**Streaming Protocol**
Use a server-to-client streaming response for each chat turn. The stream carries explicit event objects so the UI can distinguish truthful progress from answer content.

Initial event types:
- `status` - truthful progress text, such as searching policy documents or reading a source section.
- `citation` - citation metadata/snippet attached to the current answer.
- `answer_delta` - optional incremental prose, only after retrieval has produced grounded content.
- `final` - complete answer payload with citations.
- `failure` - hard-fail retrieval or orchestration failure.
- `done` - stream completion marker.

Native browser SSE is acceptable where it fits, but the MVP may use `fetch()` with a readable response stream because the chat turn is naturally a POST with a JSON body. The event format should remain SSE-like or NDJSON and schema-documented either way.

**Validation**
Use Zod schemas for all request, response, event, DOM payload, citation, and log-event contracts. Shared schemas live in a shared package/module used by both extension and backend.

**API Documentation**
Generate OpenAPI documentation for normal JSON endpoints. Document streaming events as a separate versioned contract because OpenAPI support for streaming event semantics is limited.

**Error Handling**
All errors use structured codes. Retrieval failures follow the PRD hard-fail rule: no retry, no fallback synthesis, no partial guess. Failure events must distinguish timeout, empty result set, below-threshold relevance, policy identity missing, validation failure, and internal error.

**Tracing and Audit**
Every request receives a `request_id`. Every stream event and backend log entry includes `request_id`, `session_id`, `model_version`, `system_prompt_version`, `embedding_model_version`, and `corpus_index_version` when applicable.

### Frontend Architecture

**Framework**
Use React within WXT for the extension UI.

**State Management**
Use an explicit reducer/state-machine style model for the sidebar. Avoid a global state library for MVP unless the UI grows beyond a single sidebar surface.

Core state domains:
- `context` - current DOM payload, policy detection status, supported host status.
- `composer` - draft input, disabled state, submission state.
- `turn` - active request ID, stream status, abort controller.
- `messages` - chronological user/assistant/failure messages.
- `citations` - citations scoped to the assistant answer that produced them.
- `blocking` - missing policy, unsupported host, or fatal configuration state.

**DOM Context Extraction**
The content script owns deterministic DOM extraction. It re-extracts and validates `DomPayload` on every user turn. The UI never sends raw HTML, DOM blobs, or free-form page summaries to the backend.

**UI Isolation**
Prefer the Chrome extension side panel or WXT-managed isolated UI. If injecting into the carrier page, use Shadow Root or iframe isolation so carrier CSS cannot corrupt the sidebar and sidebar CSS cannot affect the claim form.

**Streaming Rendering**
The sidebar renders stream events according to event type:
- `status` updates one honest progress row.
- `answer_delta` appends only grounded answer text after retrieval has produced content.
- `citation` stores source metadata/snippet under the active assistant answer.
- `final` resolves the progress row into the assistant answer.
- `failure` resolves into the hard-fail message.

No generic typing dots or speculative draft text.

**Citation UX**
Citation chips remain attached to the answer that produced them. Expanded citation panels show source title, section ID, and snippet. Prior citations may support conversational display, but coverage answers still require current-turn retrieval.

**Deferred Accessibility Hardening**
Keyboard coverage, `aria-live` tuning, reduced-motion behavior, and full WCAG-oriented polish are deferred until the product moves beyond internal MVP. The MVP should still avoid obvious unusable states, but accessibility is not a build-blocking architecture requirement.

### Infrastructure & Deployment

**Internal MVP Runtime**
The internal MVP runs on Nosh's local machine. The WXT extension, Hono backend, and PostgreSQL/pgvector database are all local developer-run services.

**Local Development**
Run the extension and backend through pnpm scripts. Run PostgreSQL locally using the simplest available local install for the machine. Docker is not required for the internal MVP.

**Database**
Use local PostgreSQL with pgvector enabled. Local data can be reset/rebuilt during development. Shared managed PostgreSQL is deferred until the MVP needs another user or another machine.

**Extension Distribution**
Use unpacked extension loading during development and internal MVP use. Do not publish publicly.

**Secrets and Configuration**
All secrets live server-side in local environment variables. The extension contains only public configuration such as backend origin and extension build version.

**Observability**
Use structured console logs plus persisted PostgreSQL audit tables for chat turns, stream events, tool calls, retrieval queries/results, final answers, failures, and version stamps. External log sinks are deferred.

**CI/CD**
No CI/CD is required for the internal MVP. Before work expands beyond the local machine, add reproducible scripts for typecheck, tests, extension build, backend build, and migrations.

**Deferred Deployment Hardening**
Docker, managed Postgres, hosted backend deployment, internal Chrome distribution, CI/CD, and external log sinks are deferred until the MVP needs to run beyond Nosh's machine.

**External Exposure Gate**
External customer exposure is blocked until authentication, policy entitlement checks, production log access controls, approved data-retention posture, and carrier-approved hosting are in place.

### Decision Impact Analysis

**Implementation Sequence**
1. Initialize WXT React TypeScript extension and Hono Node.js TypeScript backend.
2. Define shared Zod schemas for DOM payloads, chat-turn requests, stream events, citations, failures, and audit log events.
3. Set up local PostgreSQL with pgvector and Drizzle migrations.
4. Build corpus ingestion and policy chunk schema before orchestrator/UI integration.
5. Implement retrieval adapter with PostgreSQL + pgvector first and preserve Qdrant escape hatch.
6. Implement Hono chat turn endpoint with streaming events and structured hard-fail behavior.
7. Implement WXT content script DOM extraction and sidebar state reducer.
8. Connect extension to local backend and validate Gate 1/Gate 2 before UI polish.

**Cross-Component Dependencies**
- DOM extraction, API contracts, retrieval calls, and audit logs all depend on the same shared Zod schema package.
- Retrieval quality depends on chunk metadata, pgvector indexing, and mandatory `policy_id` filtering.
- Frontend progress rendering depends on backend stream event types.
- No-auth MVP depends on local-only operation and internal/synthetic data boundaries.
- External exposure depends on future authentication, policy entitlement checks, hosted infrastructure, and hardened log access controls.

## Implementation Patterns & Consistency Rules

### Pattern Categories Defined

**Critical Conflict Points Identified:**
The main agent-conflict risks are schema drift, event-name drift, citation scoping mistakes, inconsistent hard-fail handling, and mixing extension/browser concerns with backend/orchestrator concerns.

### Naming Patterns

**Database Naming Conventions**
- Tables: `snake_case` plural, e.g. `policy_chunks`, `chat_turns`, `retrieval_logs`.
- Columns: `snake_case`, e.g. `policy_id`, `request_id`, `corpus_index_version`.
- Primary keys: `id`.
- Foreign-key-like references: `{entity}_id`, e.g. `session_id`, `chunk_id`.
- Indexes: `idx_{table}_{columns}`, e.g. `idx_policy_chunks_policy_id`.

**API Naming Conventions**
- Endpoints use `/api/{resource}` and kebab-free lowercase paths.
- Chat turn endpoint stays `POST /api/chat/turn`.
- JSON fields use `snake_case` to match database/log naming and audit exports.
- HTTP headers use standard capitalization only when needed, e.g. `X-Request-Id`.

**Code Naming Conventions**
- TypeScript variables/functions: `camelCase`.
- TypeScript types/interfaces/classes/components: `PascalCase`.
- Files: `kebab-case.ts` / `kebab-case.tsx`, except React components may use `PascalCase.tsx` if WXT/template defaults produce that convention.
- Schema names: `{Domain}Schema`, e.g. `DomPayloadSchema`, `StreamEventSchema`.

### Structure Patterns

**Project Organization**
Use a monorepo-style structure with separate extension, backend, and shared contracts.

- Extension owns DOM extraction and sidebar UI.
- Backend owns API, orchestration, retrieval, logging, and database access.
- Shared package owns Zod schemas and TypeScript types only.

**Tests**
For MVP, tests may be co-located as `*.test.ts` / `*.test.tsx`. End-to-end tests can live under an `e2e/` folder when added.

**Configuration**
- Local environment variables stay in backend-local env files.
- Extension receives only public config such as backend origin.
- No backend secrets are copied into extension config.

### Format Patterns

**API Response Formats**
Non-streaming success responses use:

```ts
{
  data: unknown;
  request_id: string;
}
```

Non-streaming errors use:

```ts
{
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
  request_id: string;
}
```

**Streaming Event Format**
All stream events use a discriminated union:

```ts
{
  type: "status" | "citation" | "answer_delta" | "final" | "failure" | "done";
  request_id: string;
  sequence: number;
  payload: unknown;
}
```

**Data Exchange Formats**
- JSON fields use `snake_case`.
- Timestamps use ISO 8601 strings.
- IDs are strings.
- Missing optional values are omitted unless `null` has domain meaning.

### Communication Patterns

**Stream Event Rules**
- `status` updates the single active progress row.
- `answer_delta` may only contain grounded answer content.
- `citation` is scoped to the active assistant answer.
- `final` resolves the answer.
- `failure` terminates the turn with a hard-fail state.
- `done` closes the stream.

**State Management Patterns**
Sidebar state updates go through reducer actions. Actions use `SCREAMING_SNAKE_CASE`, e.g. `TURN_STARTED`, `STREAM_STATUS_RECEIVED`, `TURN_FAILED`.

### Process Patterns

**Error Handling Patterns**
- Backend distinguishes validation, missing policy, timeout, empty result, below-threshold relevance, provider error, and internal error.
- Retrieval failures never synthesize fallback answers.
- UI displays failure events as assistant failure messages, not exceptions or hidden console-only errors.

**Loading State Patterns**
- There is one active turn at a time for MVP.
- Composer disables during an active turn.
- Progress row is driven by `status` events only.
- No generic typing dots.

### Enforcement Guidelines

**All AI Agents MUST:**
- Add or update shared Zod schemas before changing API, DOM, citation, stream, or log payloads.
- Keep raw DOM/HTML out of backend requests.
- Keep citations scoped to the answer that produced them.
- Use current-turn retrieval for any coverage answer.
- Preserve the no-auth local MVP assumption while keeping external-exposure gates visible.
- Avoid adding Docker, CI/CD, hosted deployment, full accessibility hardening, or auth unless explicitly requested.

**Pattern Enforcement**
Pattern violations should be fixed in the same change before story completion. If a pattern needs to change, update this architecture document first so later agents inherit the new convention.

### Pattern Examples

**Good Examples**
- `policy_chunks.policy_id`
- `DomPayloadSchema`
- `STREAM_STATUS_RECEIVED`
- `POST /api/chat/turn`
- `{ type: "failure", request_id, sequence, payload: { code: "below_threshold" } }`

**Anti-Patterns**
- Sending raw HTML to the backend.
- Reusing prior-turn citations for a new coverage answer.
- Adding wildcard extension permissions.
- Putting OpenRouter or database credentials in extension code.
- Creating separate schemas in extension and backend that drift over time.

## Project Structure & Boundaries

### Complete Project Directory Structure

```text
smtg/
├── README.md
├── package.json
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── .gitignore
├── _bmad-output/
│   └── planning-artifacts/
│       └── architecture.md
├── apps/
│   ├── extension/
│   │   ├── package.json
│   │   ├── wxt.config.ts
│   │   ├── tsconfig.json
│   │   ├── .env.example
│   │   ├── public/
│   │   ├── entrypoints/
│   │   │   ├── content.ts
│   │   │   ├── background.ts
│   │   │   └── sidepanel/
│   │   │       ├── index.html
│   │   │       ├── main.tsx
│   │   │       └── style.css
│   │   └── src/
│   │       ├── dom/
│   │       │   ├── extract-dom-payload.ts
│   │       │   └── form-schema-map.ts
│   │       ├── sidebar/
│   │       │   ├── sidebar-app.tsx
│   │       │   ├── sidebar-reducer.ts
│   │       │   ├── stream-client.ts
│   │       │   ├── components/
│   │       │   │   ├── chat-transcript.tsx
│   │       │   │   ├── composer.tsx
│   │       │   │   ├── progress-row.tsx
│   │       │   │   ├── citation-chip.tsx
│   │       │   │   ├── citation-panel.tsx
│   │       │   │   └── blocking-state.tsx
│   │       │   └── styles/
│   │       │       └── design-tokens.css
│   │       └── config/
│   │           └── public-config.ts
│   └── backend/
│       ├── package.json
│       ├── tsconfig.json
│       ├── .env.example
│       ├── drizzle.config.ts
│       ├── migrations/
│       └── src/
│           ├── index.ts
│           ├── app.ts
│           ├── config/
│           │   └── env.ts
│           ├── routes/
│           │   ├── chat-turn.ts
│           │   └── health.ts
│           ├── orchestrator/
│           │   ├── run-chat-turn.ts
│           │   ├── prompt-rules.ts
│           │   ├── tool-loop.ts
│           │   └── memory-policy.ts
│           ├── retrieval/
│           │   ├── retrieve-policy.ts
│           │   ├── retrieval-adapter.ts
│           │   ├── pgvector-adapter.ts
│           │   ├── query-expansion.ts
│           │   └── relevance-thresholds.ts
│           ├── corpus/
│           │   ├── ingest-policy-doc.ts
│           │   ├── chunk-policy-doc.ts
│           │   └── corpus-version.ts
│           ├── db/
│           │   ├── client.ts
│           │   └── schema.ts
│           ├── logging/
│           │   ├── audit-log.ts
│           │   ├── request-log.ts
│           │   └── version-stamps.ts
│           └── errors/
│               ├── error-codes.ts
│               └── hard-fail.ts
├── packages/
│   └── shared/
│       ├── package.json
│       ├── tsconfig.json
│       └── src/
│           ├── schemas/
│           │   ├── dom-payload.ts
│           │   ├── chat-turn.ts
│           │   ├── stream-event.ts
│           │   ├── citation.ts
│           │   ├── failure.ts
│           │   └── audit-log.ts
│           └── index.ts
└── tests/
    ├── fixtures/
    │   ├── policy-docs/
    │   └── dom/
    └── e2e/
```

### Architectural Boundaries

**API Boundaries**
- Extension calls backend only through `POST /api/chat/turn` and health/config endpoints.
- Backend routes validate all inputs with shared Zod schemas before orchestration.
- Backend never accepts raw DOM or HTML.

**Component Boundaries**
- Content script extracts DOM payload only.
- Sidebar renders state, sends turns, and consumes stream events.
- Backend owns orchestration, retrieval, logging, database access, and LLM provider calls.

**Service Boundaries**
- `orchestrator/` can call retrieval through `retrieve_policy`.
- `retrieval/` owns query expansion, pgvector access, and relevance thresholds.
- `logging/` owns audit persistence and version stamps.
- `db/` owns Drizzle schema and database client.

**Data Boundaries**
- Shared schemas define every cross-boundary payload.
- PostgreSQL stores chunks, logs, version stamps, and evaluation fixtures.
- Extension stores no long-lived sensitive data.

### Requirements to Structure Mapping

**DOM Context Sensing**
- `apps/extension/src/dom/`
- `packages/shared/src/schemas/dom-payload.ts`

**Conversational Orchestrator**
- `apps/backend/src/orchestrator/`
- `apps/backend/src/routes/chat-turn.ts`

**RAG Subagent / Retrieval**
- `apps/backend/src/retrieval/`
- `apps/backend/src/corpus/`
- `apps/backend/src/db/schema.ts`

**Honest Progress Streaming**
- `packages/shared/src/schemas/stream-event.ts`
- `apps/backend/src/routes/chat-turn.ts`
- `apps/extension/src/sidebar/stream-client.ts`
- `apps/extension/src/sidebar/components/progress-row.tsx`

**Citations**
- `packages/shared/src/schemas/citation.ts`
- `apps/extension/src/sidebar/components/citation-chip.tsx`
- `apps/extension/src/sidebar/components/citation-panel.tsx`

**Logging & Audit**
- `apps/backend/src/logging/`
- `packages/shared/src/schemas/audit-log.ts`

**Disclaimer / Lane 1 Boundary**
- `apps/extension/src/sidebar/components/blocking-state.tsx`
- `apps/backend/src/orchestrator/prompt-rules.ts`

### Integration Points

**Internal Communication**
Extension sends one validated chat-turn request to backend and reads a streaming response. Backend emits ordered stream events with `request_id` and `sequence`.

**External Integrations**
- OpenRouter-compatible LLM provider from backend only.
- Local PostgreSQL + pgvector from backend only.
- Carrier claim page DOM from extension content script only.

**Data Flow**
1. Content script extracts and validates DOM payload.
2. User submits message in sidebar.
3. Sidebar sends message + DOM payload to backend.
4. Backend validates request and starts audit log.
5. Orchestrator rewrites/clarifies/refuses or calls retrieval.
6. Retrieval expands query, filters by `policy_id`, retrieves chunks, returns prose/citations.
7. Backend streams status, citations, answer/failure, and done events.
8. Sidebar renders events and keeps citations scoped to the answer.
9. Backend persists full audit trail and version stamps.

### File Organization Patterns

**Configuration Files**
- Root config for workspace TypeScript and package management.
- Extension public config in `apps/extension/src/config/`.
- Backend local env parsing in `apps/backend/src/config/env.ts`.

**Source Organization**
Source is organized by runtime boundary first: extension, backend, shared. Within backend, source is organized by architectural responsibility.

**Test Organization**
Co-located unit tests are allowed. Shared fixtures live under `tests/fixtures/`. E2E tests live under `tests/e2e/` when added.

**Asset Organization**
Extension static assets live under `apps/extension/public/`. Policy document fixtures live under `tests/fixtures/policy-docs/`.

### Development Workflow Integration

**Development Server Structure**
Run WXT extension dev server and Hono backend locally with pnpm scripts. PostgreSQL runs locally.

**Build Process Structure**
Build extension and backend separately. Shared package must build/typecheck before either app.

**Deployment Structure**
Internal MVP has no hosted deployment. Local scripts are the deployment surface until the MVP needs another machine or user.

## Architecture Validation Results

### Coherence Validation ✅

**Decision Compatibility:**
The architecture is coherent for a local internal MVP. WXT React, Hono, TypeScript, Zod, Drizzle, PostgreSQL, and pgvector work together cleanly. The extension/backend/shared package split supports the chosen trust boundary: extension as DOM sensor and UI, backend as orchestration/retrieval/logging runtime, shared schemas as the contract layer.

**Pattern Consistency:**
Naming, stream events, schema ownership, error handling, and reducer-driven sidebar state all support the architectural decisions. The strongest consistency rule is that shared Zod schemas must change before any cross-boundary payload changes.

**Structure Alignment:**
The project structure maps cleanly to requirements: DOM extraction in extension, orchestration/retrieval/logging in backend, contracts in shared package, and policy fixtures under tests.

### Requirements Coverage Validation ✅

**Feature Coverage:**
All major feature groups are architecturally supported:
- DOM context sensing: extension DOM module + shared DOM schema.
- Conversational orchestrator: backend orchestrator module + chat turn route.
- RAG subagent: backend retrieval/corpus/db modules.
- Honest progress streaming: shared stream-event schema + backend stream route + sidebar stream client.
- Citations: shared citation schema + sidebar citation components.
- Logging: backend logging module + audit schemas.
- Disclaimer/Lane 1 boundary: sidebar copy/components + orchestrator prompt rules.

**Functional Requirements Coverage:**
The architecture supports all PRD functional areas, with retrieval details requiring final calibration during the first implementation stories.

**Non-Functional Requirements Coverage:**
Safety, auditability, local development, no-auth internal MVP scope, extension permission boundaries, no raw DOM, server-side secrets, and hard-fail behavior are addressed. Accessibility and external auth are explicitly deferred for internal MVP.

### Implementation Readiness Validation ⚠️

**Decision Completeness:**
Most decisions are complete. The remaining implementation-impacting decisions are model selection, embedding model selection, chunking policy, and initial relevance threshold.

**Structure Completeness:**
The directory structure is complete enough for implementation agents to scaffold the repo consistently.

**Pattern Completeness:**
Patterns are comprehensive for naming, structure, payloads, stream events, hard-fail behavior, and agent consistency.

### Gap Analysis Results

**Important Gaps:**
- OpenRouter chat model not selected.
- Embedding model not selected.
- Chunking policy not specified.
- Initial relevance threshold not specified.

**Minor Gaps:**
- Accessibility appears in early analysis but is later deferred for internal MVP.
- Starter versions should be recorded after scaffolding if `latest` is used.

### Validation Issues Addressed

The architecture remains valid if the four retrieval/model gaps are handled as the first implementation calibration decisions before corpus indexing and Gate 1. These should not be left for arbitrary agent choice.

### Architecture Completeness Checklist

**Requirements Analysis**
- [x] Project context thoroughly analyzed
- [x] Scale and complexity assessed
- [x] Technical constraints identified
- [x] Cross-cutting concerns mapped

**Architectural Decisions**
- [ ] Critical decisions documented with versions
- [x] Technology stack fully specified
- [x] Integration patterns defined
- [x] Performance considerations addressed

**Implementation Patterns**
- [x] Naming conventions established
- [x] Structure patterns defined
- [x] Communication patterns specified
- [x] Process patterns documented

**Project Structure**
- [x] Complete directory structure defined
- [x] Component boundaries established
- [x] Integration points mapped
- [x] Requirements to structure mapping complete

### Architecture Readiness Assessment

**Overall Status:** READY WITH MINOR GAPS

**Confidence Level:** Medium-high

**Key Strengths:**
- Clear trust boundary between extension, backend, and shared schemas.
- Strong audit/logging posture for an internal MVP.
- Consistent stream-event contract for honest progress.
- Explicit no-auth local MVP scope with external-exposure gates preserved.
- Good implementation-agent guardrails around schema drift and citation scoping.

**Areas for Future Enhancement:**
- Select and record chat model, embedding model, chunking policy, and relevance threshold.
- Add auth and policy entitlement checks before external exposure.
- Add accessibility hardening when the product moves beyond internal MVP.
- Add Docker/CI/managed deployment only when the MVP leaves Nosh's local machine.

### Implementation Handoff

**AI Agent Guidelines:**
- Follow all architectural decisions exactly as documented.
- Use shared Zod schemas for every cross-boundary payload.
- Respect extension/backend/shared boundaries.
- Do not add auth, Docker, CI/CD, hosted deployment, or full accessibility hardening unless explicitly requested.
- Do not proceed with corpus indexing until model, embedding, chunking, and threshold choices are recorded.

**First Implementation Priority:**
Initialize the WXT React TypeScript extension, Hono Node.js TypeScript backend, and shared schema package. Before building retrieval, record the chat model, embedding model, chunking policy, and initial relevance threshold.
