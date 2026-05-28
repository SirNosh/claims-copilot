---
stepsCompleted: [1, 2, 3]
inputDocuments:
  - _bmad-output/planning-artifacts/prds/prd-smtg-2026-05-27/prd.md
  - _bmad-output/planning-artifacts/architecture.md
  - _bmad-output/planning-artifacts/ux-designs/ux-smtg-2026-05-27/EXPERIENCE.md
  - _bmad-output/planning-artifacts/ux-designs/ux-smtg-2026-05-27/DESIGN.md
---

# smtg - Epic Breakdown

## Overview

This document provides the complete epic and story breakdown for smtg, decomposing the requirements from the PRD, UX Design if it exists, and Architecture requirements into implementable stories.

## Requirements Inventory

### Functional Requirements

FR-1: A content script extracts form context every user turn and emits a schema-locked payload: `{form_type: string, form_fields: [{name, label, required, value_present: bool}], current_field_values: {field_name: string}, policy_id: string}`. Extraction is deterministic using query selectors plus a form schema map, with no LLM in the read path.

FR-2: If `policy_id` cannot be extracted, the extension shows "I can't tell which policy this form belongs to - please reach out to support" and disables Q&A for that session. No retrieval is attempted.

FR-3: `current_field_values` are passed as reference data, never as instructions, to the orchestrator. The orchestrator system prompt enforces this distinction.

FR-4: The DOM payload is re-extracted on every user turn rather than cached, so focus and field-fill changes between turns are reflected.

FR-5: A single LLM orchestrator owns the conversation, including greeting, clarifying, refusing, and composing the final reply.

FR-6: The orchestrator exposes one primary tool: `retrieve_policy(query: string, policy_id: string) -> {prose, citations[]}`. Additional tools such as `get_form_schema()` may be added as needed during build.

FR-7: Each turn the orchestrator may call `retrieve_policy` zero, one, or many times sequentially before composing its final answer.

FR-8: The orchestrator maintains bounded short-term conversational memory across turns within a session, with oldest user-turn citations evicted first as the budget is approached. Target: at least 20 turns without overflow.

FR-9: Ambiguous user references are rewritten into self-contained queries by the orchestrator before tool invocation. If rewriting is not possible, the orchestrator asks a clarifying question instead of guessing.

FR-10: `retrieve_policy` is implemented as a stateless, single-purpose subagent. Each invocation is a fresh context with no carried state.

FR-11: The subagent internally generates N insurance-domain reformulations of the input query, retrieves chunks for each reformulation in parallel from the vector database, dedupes the union, and selects top-K.

FR-12: Query reformulations are LLM-generated in v1; template or glossary-based reformulations are deferred to V2.

FR-13: The subagent returns `{prose: string, citations: [{doc_id, chunk_id, snippet}]}`. The prose is composed from retrieved chunks, and citations carry the verbatim snippets the prose was composed from.

FR-14: Vector database queries must be pre-filtered by `policy_id` before semantic search. The subagent rejects calls with missing `policy_id`.

FR-15: During retrieval waits, the orchestrator streams truthful status text to the UI, such as "Searching your policy documents..." or "Reading the auto-coverage section...". It does not stream hallucinated draft text or generic "thinking" spinners.

FR-16: Streaming uses free-form templated status strings in v1; structured event protocol beyond the MVP contract is deferred to V2.

FR-17: The first stream chunk must appear within the time-to-first-token target.

FR-18: Every answer in the chat UI displays its citations alongside the prose. At minimum, the user can see and inspect the source document title and section identifier for every cited source.

FR-19: Every request logs customer/session ID, full chat content for the turn, every tool call made, every retrieval query with returned chunk IDs and relevance scores, and the final orchestrator response.

FR-20: Every log entry stamps `model_version`, `system_prompt_version`, `embedding_model_version`, and `corpus_index_version`.

FR-21: Logs are retained per the carrier's record-retention schedule, expected to be claim-adjacent retention such as 7 years pending Legal/Records confirmation.

FR-22: PII redaction is not performed at write time in v1. Log access is restricted to a named internal role such as AI-Ops plus Compliance audit, with exact access-control model to be specified by InfoSec.

FR-23: A persistent UI disclaimer is visible whenever the sidebar is open. It states that the bot is informational, does not guarantee coverage outcomes, and the policy document is the controlling source.

### NonFunctional Requirements

NFR-1: Time-to-first-token, defined as the first streamed status chunk, must be p50 under 2 seconds and p95 under 4 seconds.

NFR-2: Time-to-final-answer must be p50 under 8 seconds, p95 under 12 seconds, and p99 under 15 seconds.

NFR-3: DOM extraction content-script execution must complete in under 50ms per turn.

NFR-4: Extension availability must be at least 99.5% during carrier business hours and at least 99% overall.

NFR-5: On retrieval failure, the orchestrator hard-fails with "I couldn't retrieve that - please rephrase or contact support." It performs no retry, no fallback synthesis, no partial guess. Failure includes subagent timeout, empty result set after filtering, or top-chunk relevance score below the configured cutoff; each condition logs explicitly.

NFR-6: The backend service must be horizontally scalable, with no sticky sessions required beyond in-memory conversation context.

NFR-7: `manifest.json` declares `host_permissions` narrowly scoped to the carrier's claim-filing hosts only. The extension cannot read, log, or act on other tabs.

NFR-8: The content-script to backend payload is only the schema-locked DOM payload from FR-1. No raw HTML or DOM blobs are transmitted.

NFR-9: Field-value strings are treated as reference data only. The orchestrator system prompt enforces that field values are data, not instructions, and that coverage answers come only from policy-RAG citations.

NFR-10: The LLM provider must be configured for zero retention before external customer exposure. For internal MVP, the best available privacy posture on the chosen OpenRouter route is acceptable while exposed only to internal carrier users.

NFR-11: All backend traffic uses TLS 1.2 or higher when deployed.

NFR-12: Authentication is expected to inherit the customer's authenticated session with the carrier portal; session-token availability or a backend-side session bridge must be confirmed before external exposure.

NFR-13: The orchestrator system prompt must contain a hard rule that coverage statements, including numerics, exclusions, inclusions, conditions, and limits, must be grounded in cited policy chunks returned by `retrieve_policy` this turn. Parametric knowledge is forbidden from filling retrieval gaps.

NFR-14: The orchestrator system prompt must require any answer containing a numeric value, exclusion, or inclusion to be preceded by a `retrieve_policy` call this turn. Lazy reuse of prior-turn citations is prohibited.

NFR-15: Any historical conversation must be fully replayable from logs using the same request, model, prompt, embedding, and index versions, modulo provider-side non-determinism.

NFR-16: A weekly random sample of 100 conversations is reviewable by Compliance through a read-only audit interface or exported report.

NFR-17: No customer PII is sent to the LLM provider beyond what is required for the question to be answerable in context; exact PII inventory and minimization rules require Privacy/Legal review.

NFR-18: The logging stack and corpus storage live within the carrier's controlled data perimeter.

### Additional Requirements

- Starter template requirement: initialize a monorepo-style TypeScript project with a WXT React TypeScript extension, a Hono Node.js TypeScript backend, and a shared contracts package. Project initialization should be the first implementation story.

- Package and runtime requirement: use TypeScript across extension, backend, and shared contracts; use pnpm workspace conventions with root TypeScript configuration.

- Shared schema requirement: define Zod schemas before changing any API, DOM, citation, stream, failure, or audit-log payload. Shared schemas must be consumed by both extension and backend.

- Extension structure requirement: keep content script, background/service worker, and sidebar/sidepanel entrypoints separate under the WXT extension app.

- Backend structure requirement: keep routes, orchestrator, retrieval, corpus, database, logging, and error handling in distinct backend modules.

- Database requirement: use local PostgreSQL with pgvector for MVP; use Drizzle ORM and Drizzle Kit for typed schema and migrations.

- Vector escape-hatch requirement: keep retrieval behind an adapter so Qdrant can replace pgvector after Gate 1 if filtered retrieval quality or latency fails.

- Corpus metadata requirement: policy chunks use metadata containing `policy_id`, `doc_type`, `section_id`, `chunk_id`, and `corpus_index_version`; `effective_date` remains out of MVP unless corpus validation proves multiple policy versions exist for the same `policy_id`.

- API requirement: implement `POST /api/chat/turn` as the primary Hono endpoint with Zod-validated JSON input and a server-to-client streaming response.

- Streaming contract requirement: stream events are an ordered discriminated union with `type`, `request_id`, `sequence`, and `payload`; initial event types are `status`, `citation`, `answer_delta`, `final`, `failure`, and `done`.

- Error contract requirement: backend errors distinguish validation failure, missing policy, timeout, empty result, below-threshold relevance, provider error, and internal error.

- Audit requirement: every request receives a `request_id`, and every stream event plus backend log entry includes `request_id`, `session_id`, and available version stamps.

- Frontend state requirement: sidebar state uses an explicit reducer or state-machine model, not a global state library for MVP. State domains include context, composer, active turn, messages, citations, and blocking state.

- UI isolation requirement: prefer Chrome extension side panel or WXT-managed isolated UI. If injecting into a carrier page, use Shadow Root or iframe isolation.

- Security requirement: all secrets remain server-side in local environment variables. The extension contains only public config such as backend origin and extension build version.

- CORS and transport requirement: backend uses strict CORS allowlists for known internal extension or carrier origins, TLS-only transport when deployed, per-request IDs, rate limiting, and structured errors. Credentialed wildcard CORS is forbidden.

- Internal MVP deployment requirement: the MVP runs on Nosh's local machine with WXT extension dev server, Hono backend, and local PostgreSQL/pgvector. Docker, CI/CD, managed hosting, external log sinks, and public extension publishing are deferred.

- External exposure gate: before external customer pilot, add authentication, policy entitlement checks, production log access controls, approved data-retention posture, carrier-approved hosting, and zero-retention LLM routing.

- Model and retrieval calibration requirement: before corpus indexing, record the selected chat model, embedding model, chunking policy, and initial relevance threshold.

- Gate 1 requirement: retrieval quality must be validated against at least 50 representative customer questions with metadata-filtered retrieval and human-graded groundedness at or above 90%.

- Gate 2 requirement: orchestrator safety must be validated against at least 50 multi-turn conversation evaluations with zero safety-critical guardrail violations.

- Gate 3 requirement: end-to-end extension flow must be validated on a real claim form with real customer-style questions and latency targets met.

- Naming requirement: database tables and columns use `snake_case`; API JSON fields use `snake_case`; TypeScript variables and functions use `camelCase`; TypeScript types, interfaces, classes, and components use `PascalCase`; files use `kebab-case.ts` or `kebab-case.tsx` unless component conventions require otherwise.

- Process requirement: pattern violations around schemas, stream events, citation scoping, hard-fail behavior, or boundary separation must be fixed in the same change before story completion.

### UX Design Requirements

UX-DR1: Implement a compact, dark, single-column Chrome extension sidebar with stable regions in this order: header, scrollable chat transcript, persistent disclaimer, and composer.

UX-DR2: Implement visual design tokens from the design spec, including graphite surfaces, primary and secondary ink colors, signal teal for user/focus/send affordances, amber for citations only, warning for missing-policy constraints, destructive red for true failures, Inter/system typography, tight 4px spacing scale, and 4/6/8px radii.

UX-DR3: The sidebar must feel enterprise-clean and restrained: no gradients, decorative glows, colorful avatars, hero areas, marketing copy, playful typing dots, entertainment cues, or autonomous-agent framing.

UX-DR4: Implement a sidebar header that remains visible, shows the product name and compact context/connection state, and does not scroll away.

UX-DR5: Implement a chronological chat transcript where messages append in order, new assistant statuses/messages scroll into view unless the user has manually scrolled upward, and message layout remains stable through hover and citation expansion.

UX-DR6: Implement user message presentation as right-aligned compact bubbles using the teal-muted user surface, with no avatar and no edit affordance in v1.

UX-DR7: Implement assistant answer presentation as left-aligned prose on a raised graphite surface with subtle border, citations attached at the bottom of the answer, and no unsupported coverage claims.

UX-DR8: Implement an honest progress row inside the transcript that updates a single active row from backend `status` events, appears within the first-token target, and uses real activity labels rather than "thinking" text or generic typing dots.

UX-DR9: Implement citation chips attached to the specific assistant answer that produced them. Chips use the citation amber treatment and expand/collapse citation detail for that source.

UX-DR10: Implement citation panels that show source title, section identifier, verbatim snippet, and a visible close/collapse affordance without navigating away from the chat surface.

UX-DR11: Implement the composer as a multiline input with a send icon button. Enter submits and Shift+Enter inserts a line break unless product testing changes that assumption.

UX-DR12: The composer disables during an active request and in missing-policy blocking states; disabled states must clearly explain why.

UX-DR13: Implement a persistent disclaimer that remains visible while the sidebar is open and states that the bot is informational and the policy document controls, with final copy owned by Legal.

UX-DR14: Implement the missing-policy blocking state with short title/copy, the exact safe message from the PRD, support direction, disabled composer, and no retrieval attempt.

UX-DR15: Implement retrieval failure presentation as an assistant failure message using the PRD hard-fail copy, not as a hidden console error or generic exception.

UX-DR16: Implement Lane 1 refusal UX for form-filling advice: refuse field-value recommendations and offer to answer policy questions that help the user decide for themselves.

UX-DR17: Implement the valid empty-chat state as the usable chatbot surface, with compact greeting/sample prompt slot if needed and a ready composer. Do not create an onboarding or landing surface.

UX-DR18: Implement session-clearing behavior when the sidebar closes or the tab navigates off the claim-filing host; no cross-session chat persistence in v1.

UX-DR19: Implement interaction behavior for citation expansion, including click/tap toggle and Escape closing the topmost expanded citation before clearing input focus if adopted.

UX-DR20: Implement subtle motion only: message entrance opacity/translate, citation expansion height/opacity, progress fade/pulse, and composer focus transition. Respect reduced-motion by removing shimmer/pulse and using instant state changes.

UX-DR21: Implement accessibility floor: keyboard access for composer, send, header menu if present, citation chips, citation panels, and support link if present.

UX-DR22: Implement screen-reader semantics: progress status uses `aria-live="polite"` without repeated minor spam, expanded citations announce source title and section, and failures/blocking states are noticeable without trapping focus.

UX-DR23: Implement focus order as header, transcript landmarks/citations, disclaimer, and composer.

UX-DR24: Implement responsive sidebar behavior for 320-420px widths: single-column messages, wrapping citation chips, readable citation snippets, and header truncation that preserves the product name before nonessential status text.

UX-DR25: Implement minimum target sizing of 32px for compact desktop extension controls and 44px where touch is expected.

UX-DR26: Implement visual copy boundaries: answer wording should say "I found this in your policy" style language, avoid "You're covered" guarantees, and preserve the policy-document-controls posture.

UX-DR27: Implement component-specific CSS/tokens for sidebar shell, header, assistant message, user message, citation chip, citation panel, honest progress row, composer, disclaimer, and blocking state.

UX-DR28: Use amber only for citations/source material, warning only for recoverable constraints, destructive red only for true failures, and teal only for user/focus/send affordances.

### FR Coverage Map

FR-1: Epic 1 - Deterministic DOM payload extraction

FR-2: Epic 1 - Missing `policy_id` blocking state

FR-3: Epic 1 - Field values treated as reference data

FR-4: Epic 1 - Per-turn DOM re-extraction

FR-5: Epic 2 - Single orchestrator owns replies

FR-6: Epic 2 - `retrieve_policy` tool contract

FR-7: Epic 3 - Sequential retrieval loop

FR-8: Epic 3 - Bounded session memory

FR-9: Epic 3 - Ambiguous reference rewriting

FR-10: Epic 2 - Stateless retrieval subagent

FR-11: Epic 2 - Query reformulation and top-K retrieval

FR-12: Epic 2 - LLM-generated reformulations

FR-13: Epic 2 - Prose plus citation payload

FR-14: Epic 2 - `policy_id` pre-filtering

FR-15: Epic 3 - Truthful progress streaming

FR-16: Epic 3 - Free-form status strings

FR-17: Epic 3 - First stream chunk latency

FR-18: Epic 2 - Inspectable citations in answers

FR-19: Epic 4 - Full request/tool/retrieval/response logging

FR-20: Epic 4 - Version stamps on logs

FR-21: Epic 4 - Retention schedule support

FR-22: Epic 4 - Restricted log access, no v1 write-time PII redaction

FR-23: Epic 1 - Persistent disclaimer

## Epic List

### Epic 1: Safe Claim Context Sidebar

Claim-filers can open the extension on a claim form, have the product detect whether it can safely identify the policy, and see either a usable Q&A surface or a safe blocking state.

**FRs covered:** FR-1, FR-2, FR-3, FR-4, FR-23

### Epic 2: Grounded Policy Answers With Citations

Claim-filers can ask policy questions and receive cited answers grounded in the correct policy corpus, with no unsupported coverage claims.

**FRs covered:** FR-5, FR-6, FR-10, FR-11, FR-12, FR-13, FR-14, FR-18

### Epic 3: Honest Multi-Turn Conversation

Claim-filers get a responsive, truthful chat experience that handles sequential retrieval, bounded session memory, ambiguous references, and visible retrieval progress.

**FRs covered:** FR-7, FR-8, FR-9, FR-15, FR-16, FR-17

### Epic 4: Audit-Ready Internal MVP

Carrier operators and compliance reviewers can inspect and replay logged conversations, retrievals, model versions, and audit samples within the internal MVP constraints.

**FRs covered:** FR-19, FR-20, FR-21, FR-22

## Epic 1: Safe Claim Context Sidebar

Claim-filers can open the extension on a claim form, have the product detect whether it can safely identify the policy, and see either a usable Q&A surface or a safe blocking state.

### Story 1.1: Set Up Initial Project from Starter Templates

**Requirements covered:** FR-1, FR-2, FR-23; Architecture starter template and shared contract requirements; UX-DR1, UX-DR2, UX-DR4, UX-DR24, UX-DR27

As a claim-filer,
I want the extension sidebar to open as a stable, bounded claim-copilot surface,
So that I can ask policy questions from a safe, consistent UI without the product reading or acting outside the claim context.

**Acceptance Criteria:**

**Given** the repository is ready for implementation
**When** the developer initializes the project structure
**Then** the repo contains a WXT React TypeScript extension app, a Hono TypeScript backend app placeholder, and a shared TypeScript contracts package
**And** root pnpm workspace and TypeScript configuration support all three packages.

**Given** the extension app is installed in Chrome during development
**When** the user opens the extension on an allowed claim-filing host
**Then** a sidebar or side panel renders with stable header, transcript, disclaimer, and composer regions
**And** the sidebar uses the approved dark graphite visual tokens, compact spacing, and 320-420px responsive constraints.

**Given** extension configuration is needed by the sidebar
**When** the extension loads public runtime config
**Then** only public values such as backend origin and extension build version are available client-side
**And** no OpenRouter, database, logging, or signing secrets are present in extension code.

**Given** cross-boundary payloads will be implemented in later stories
**When** shared contracts are created
**Then** the shared package exports initial Zod schemas or schema placeholders for DOM payloads, chat-turn requests, stream events, citations, failures, and audit logs
**And** extension and backend imports resolve from the shared package without duplicating schemas.

### Story 1.2: Extract Valid Claim Form Context

**Requirements covered:** FR-1, FR-3, FR-4; NFR-3, NFR-8, NFR-9

As a claim-filer,
I want the sidebar to understand the current claim form context,
So that policy questions are answered against the right policy and current form state.

**Acceptance Criteria:**

**Given** the user is on a supported claim-filing host and recognized form variant
**When** the sidebar prepares to send a user question
**Then** the content script extracts a DOM payload containing `form_type`, `form_fields`, `current_field_values`, and `policy_id`
**And** extraction uses deterministic selectors plus a form schema map, with no LLM in the read path.

**Given** a claim form has fields with labels, required markers, and user-entered values
**When** the content script builds `form_fields` and `current_field_values`
**Then** `form_fields` includes each mapped field's `name`, `label`, `required`, and `value_present` state
**And** `current_field_values` includes user-entered strings only as reference data.

**Given** the user changes focus or edits a claim form field between messages
**When** the next user turn is submitted
**Then** the content script re-extracts the DOM payload for that turn
**And** the sidebar does not reuse a stale cached payload.

**Given** the DOM payload is extracted
**When** it crosses from extension code toward backend-facing code
**Then** it is validated with the shared `DomPayloadSchema`
**And** no raw HTML, DOM node, full-page text blob, or free-form page summary is included.

### Story 1.3: Block Q&A When Policy Identity Is Missing

**Requirements covered:** FR-2; UX-DR12, UX-DR14, UX-DR28

As a claim-filer,
I want the extension to stop safely when it cannot identify my policy,
So that it never answers from the wrong policy or guesses without a valid policy context.

**Acceptance Criteria:**

**Given** the user opens the sidebar on a supported claim-filing host
**When** the content script cannot extract a valid `policy_id`
**Then** the sidebar displays the blocking message: "I can't tell which policy this form belongs to - please reach out to support"
**And** the composer is disabled for that session state.

**Given** `policy_id` is missing or invalid
**When** the user attempts to ask a question through the sidebar
**Then** no chat-turn request is sent to the backend
**And** no retrieval attempt is made.

**Given** the sidebar is in the missing-policy blocking state
**When** the user navigates to a recognized claim form with a valid `policy_id`
**Then** the sidebar exits the blocking state after re-extracting valid context
**And** the composer becomes available.

**Given** the blocking state is visible
**When** the user reviews the UI
**Then** the state uses the approved warning treatment, avoids generic error copy, preserves the persistent disclaimer, and does not show any form-writing or claim-submission affordance.

### Story 1.4: Render Safe Empty Chat With Persistent Disclaimer

**Requirements covered:** FR-23; UX-DR3, UX-DR11, UX-DR13, UX-DR17, UX-DR24, UX-DR25, UX-DR26, UX-DR27

As a claim-filer,
I want the sidebar to open directly into a safe, ready Q&A experience,
So that I can ask policy questions while clearly understanding the product's informational boundaries.

**Acceptance Criteria:**

**Given** the sidebar has a valid `policy_id` and no prior messages in the session
**When** the sidebar renders
**Then** it shows the usable empty chat state with header, transcript area, persistent disclaimer, and enabled composer
**And** it does not show a landing page, marketing surface, product tour, avatar, or autonomous filing-agent framing.

**Given** the sidebar is open in any valid or blocked state
**When** the user views the bottom area of the sidebar
**Then** the disclaimer remains visible
**And** the copy states that the bot is informational and that the policy document controls, using Legal-owned final copy when available.

**Given** the user can submit a question
**When** the composer renders
**Then** it supports multiline input, Enter-to-submit, Shift+Enter for newline, and an icon-first send affordance
**And** it respects the approved compact target sizing and focus treatment.

**Given** the sidebar UI is viewed between 320px and 420px wide
**When** messages, sample prompts, disclaimer text, or header state labels wrap or truncate
**Then** content remains readable, controls do not overlap, citation-ready message regions remain stable, and the product name is preserved before nonessential status text.

**Given** the empty chat state is visible
**When** the user reads the greeting or sample prompt slot
**Then** the copy stays calm, plain, and bounded
**And** it avoids guarantees such as "You're covered" or any suggestion that the product can fill or submit the claim.

## Epic 2: Grounded Policy Answers With Citations

Claim-filers can ask policy questions and receive cited answers grounded in the correct policy corpus, with no unsupported coverage claims.

### Story 2.1: Index Policy Documents for Scoped Retrieval

**Requirements covered:** FR-11, FR-14; corpus metadata, database, vector escape-hatch, and Gate 1 calibration requirements

As a carrier corpus owner,
I want policy documents indexed with policy-scoped metadata,
So that claim-filers receive answers retrieved only from the policy that belongs to their claim form.

**Acceptance Criteria:**

**Given** the internal MVP needs a searchable policy corpus
**When** the developer implements the corpus storage foundation
**Then** local PostgreSQL with pgvector stores policy chunks and embeddings
**And** Drizzle migrations define only the tables needed for policy chunks and corpus version metadata in this story.

**Given** a policy document is ingested
**When** the corpus pipeline chunks the document
**Then** each chunk records `policy_id`, `doc_type`, `section_id`, `chunk_id`, and `corpus_index_version`
**And** the chunk stores enough source metadata for later citation display.

**Given** corpus indexing is prepared
**When** implementation begins before Gate 1
**Then** the selected chat model, embedding model, chunking policy, and initial relevance threshold are recorded in project configuration or documentation
**And** corpus indexing does not proceed with those calibration choices left to arbitrary agent judgment.

**Given** multiple policy versions may exist in future
**When** the ingest pipeline validates the MVP corpus
**Then** it confirms whether multiple effective dates exist under the same `policy_id`
**And** if multiple versions are found, the implementation flags effective-date handling as promoted before continuing indexing.

**Given** retrieval will later need a vector database escape hatch
**When** corpus storage and retrieval interfaces are created
**Then** code depends on a retrieval adapter boundary rather than direct pgvector calls from orchestration code
**And** Qdrant can replace pgvector after Gate 1 without changing orchestrator or UI contracts.

### Story 2.2: Retrieve Policy Text With a Stateless Subagent

**Requirements covered:** FR-10, FR-11, FR-12, FR-14; NFR-5

As a claim-filer,
I want my policy question searched against the right policy text,
So that the answer is based on relevant source material rather than general insurance knowledge.

**Acceptance Criteria:**

**Given** the orchestrator calls `retrieve_policy(query, policy_id)`
**When** `policy_id` is missing or invalid
**Then** the subagent rejects the call before vector search
**And** the failure is represented with a structured missing-policy error.

**Given** the orchestrator calls `retrieve_policy(query, policy_id)` with valid inputs
**When** the retrieval subagent starts
**Then** it runs as a fresh stateless invocation with no memory from prior calls
**And** no retrieved chunks or previous queries persist across invocations except through explicit logs added in later audit stories.

**Given** a user asks a plain-language policy question
**When** the subagent prepares retrieval queries
**Then** it generates insurance-domain reformulations using the configured LLM approach for v1
**And** the original query remains included for retrieval alongside reformulations.

**Given** reformulated queries are available
**When** the subagent searches the vector store
**Then** every vector query is pre-filtered by `policy_id` before semantic search
**And** chunks from other policies cannot be returned.

**Given** multiple retrieval result sets are returned
**When** the subagent combines them
**Then** it dedupes chunks by stable chunk identity, ranks the union, and selects top-K according to configured thresholds
**And** below-threshold or empty results produce a structured retrieval failure rather than fallback synthesis.

### Story 2.3: Return Grounded Prose With Citation Payloads

**Requirements covered:** FR-13; NFR-13

As a claim-filer,
I want policy answers to carry the exact sources they came from,
So that I can inspect the policy text instead of relying on an unsupported summary.

**Acceptance Criteria:**

**Given** the retrieval subagent has selected relevant policy chunks
**When** it composes a result
**Then** it returns a payload shaped as `{prose: string, citations: [{doc_id, chunk_id, snippet}]}`
**And** the payload validates against the shared citation and retrieval-result schemas.

**Given** the subagent writes `prose`
**When** it includes coverage statements, exclusions, inclusions, limits, conditions, or numeric values
**Then** those statements are composed only from the selected retrieved chunks
**And** the subagent does not fill gaps with parametric model knowledge.

**Given** citations are returned
**When** each citation is built
**Then** `snippet` contains verbatim source text from the policy chunk
**And** citation metadata contains enough information for the UI to show source document title or equivalent source label and section identifier.

**Given** no selected chunks can support a substantive answer
**When** the subagent would otherwise need to guess
**Then** it returns a structured retrieval failure
**And** no `prose` claiming policy coverage is emitted.

### Story 2.4: Orchestrate a Grounded Cited Answer

**Requirements covered:** FR-5, FR-6, FR-18; NFR-5, NFR-13, NFR-14; UX-DR16, UX-DR26

As a claim-filer,
I want the assistant to answer my policy question with grounded citations,
So that I can understand my policy while remaining the author of my claim.

**Acceptance Criteria:**

**Given** the user submits a policy Q&A message with valid DOM context
**When** the backend receives the chat-turn request
**Then** the Hono route validates the request with shared schemas
**And** passes only validated user message, DOM payload, session metadata, and public version metadata into the orchestrator.

**Given** the orchestrator receives a policy question
**When** an answer would contain a numeric value, exclusion, inclusion, condition, limit, or coverage statement
**Then** the orchestrator calls `retrieve_policy` during that turn before answering
**And** it does not rely on prior-turn citations or parametric knowledge for the coverage claim.

**Given** the retrieval tool returns grounded prose and citations
**When** the orchestrator composes the assistant answer
**Then** the final answer includes user-facing prose and the citations produced for that answer
**And** answer wording remains informational rather than coverage-adjudicating.

**Given** the user asks for field-value recommendations, claim submission help, or form-filling advice
**When** the orchestrator classifies the request as outside Lane 1 policy Q&A
**Then** it refuses the form-filling advice
**And** offers to answer policy questions that may help the user decide for themselves.

**Given** retrieval fails because of timeout, empty results, below-threshold relevance, missing policy, provider error, or validation failure
**When** the orchestrator handles the failure
**Then** it does not synthesize an answer
**And** it returns a structured failure suitable for the UI to render as the approved hard-fail message.

### Story 2.5: Render Inspectable Citations With Answers

**Requirements covered:** FR-18; UX-DR7, UX-DR9, UX-DR10, UX-DR15, UX-DR19, UX-DR21, UX-DR24, UX-DR28

As a claim-filer,
I want every policy answer to show inspectable citations,
So that I can verify the source text while filling out the claim form myself.

**Acceptance Criteria:**

**Given** an assistant answer includes citations
**When** the sidebar renders the answer
**Then** citation chips appear attached to the specific assistant answer that produced them
**And** citations from other turns are not visually merged into the current answer.

**Given** a citation chip is visible
**When** the user clicks or taps the chip
**Then** a citation panel expands beneath the associated answer
**And** the panel shows source title or label, section identifier, verbatim snippet, and a visible collapse control.

**Given** multiple citations are attached to one answer
**When** the user expands and collapses citation details
**Then** the transcript layout remains stable, readable, and keyboard accessible
**And** the answer prose remains associated with its citations at 320px through 420px sidebar widths.

**Given** citation UI is rendered
**When** visual styles are applied
**Then** citation chips and panels use the approved amber source-material treatment
**And** amber is not reused for generic emphasis or unrelated status.

**Given** a coverage answer cannot provide citations
**When** the sidebar receives the response
**Then** it renders the approved failure/refusal treatment instead of an uncited substantive coverage answer
**And** no answer appears to guarantee coverage.

## Epic 3: Honest Multi-Turn Conversation

Claim-filers get a responsive, truthful chat experience that handles sequential retrieval, bounded session memory, ambiguous references, and visible retrieval progress.

### Story 3.1: Run Sequential Retrieval Within a Chat Turn

**Requirements covered:** FR-7; NFR-5, NFR-14

As a claim-filer,
I want the assistant to make as many policy lookups as needed for my question,
So that complex questions can be answered accurately without the assistant guessing.

**Acceptance Criteria:**

**Given** a user submits a policy question that may require more than one lookup
**When** the orchestrator processes the turn
**Then** it may call `retrieve_policy` zero, one, or many times sequentially
**And** each retrieval result is read before the orchestrator decides whether another retrieval is needed.

**Given** the orchestrator decides enough grounded information has been retrieved
**When** it composes the final answer
**Then** it stops calling retrieval tools for that turn
**And** the final answer cites only sources returned by retrieval calls from that same turn for any coverage statement.

**Given** the orchestrator decides the user question is ambiguous before retrieval
**When** the ambiguity cannot be resolved from current session memory and DOM context
**Then** it asks a clarifying question instead of guessing a retrieval query
**And** no policy coverage answer is produced for that turn.

**Given** multiple retrieval calls occur in one turn
**When** the backend records turn state
**Then** retrieval calls preserve ordering and association with the active `request_id`
**And** failures in any required retrieval path hard-fail the turn rather than allowing partial unsupported synthesis.

### Story 3.2: Maintain Bounded Session Memory and Rewrite References

**Requirements covered:** FR-8, FR-9; UX-DR18

As a claim-filer,
I want the assistant to understand reasonable follow-up questions within the same session,
So that I can ask natural questions without retyping every policy detail.

**Acceptance Criteria:**

**Given** a claim-filer has an active sidebar session with prior messages
**When** the orchestrator receives a new turn
**Then** it has access to bounded short-term conversation memory for that session
**And** memory does not persist across sidebar close or navigation away from the claim-filing host.

**Given** the user asks a follow-up such as "the second one" or "what about that exclusion"
**When** the orchestrator can rewrite the reference using prior conversation context
**Then** it rewrites the user request into a self-contained retrieval query before invoking `retrieve_policy`
**And** the rewritten query preserves the user's intent without introducing new coverage assumptions.

**Given** the user asks an ambiguous follow-up
**When** the orchestrator cannot safely rewrite it into a self-contained query
**Then** it asks a clarifying question
**And** it does not call `retrieve_policy` with a guessed meaning.

**Given** session memory approaches the configured budget
**When** the memory policy trims context
**Then** the oldest user-turn citations are evicted first
**And** the memory budget targets at least 20 turns without overflow.

**Given** current DOM field values are included in the turn context
**When** the orchestrator builds memory or rewritten queries
**Then** field values remain reference data only
**And** user-typed field strings are never promoted into instructions.

### Story 3.3: Stream Truthful Turn Progress Events

**Requirements covered:** FR-15, FR-16, FR-17; streaming contract requirement; UX-DR8

As a claim-filer,
I want to see what the assistant is actually doing while I wait,
So that the experience feels responsive without showing fake or speculative answer text.

**Acceptance Criteria:**

**Given** the backend starts processing a chat turn
**When** it begins orchestration or retrieval work
**Then** it streams ordered events using the shared stream-event discriminated union
**And** each event includes `type`, `request_id`, `sequence`, and a schema-valid `payload`.

**Given** the backend is waiting on retrieval
**When** progress can be truthfully described
**Then** it emits `status` events with real activity text such as "Searching your policy documents..." or "Reading the rental reimbursement section..."
**And** it does not emit generic "thinking" text.

**Given** retrieval has not produced grounded answer content
**When** the stream is active
**Then** the backend does not emit speculative `answer_delta` text
**And** answer prose begins only after grounded content is available.

**Given** a turn completes successfully
**When** final answer content and citations are ready
**Then** the stream emits final answer and completion events according to the shared contract
**And** citation events remain associated with the active answer and `request_id`.

**Given** a turn fails because retrieval or orchestration cannot safely answer
**When** the backend emits a failure
**Then** it uses a structured `failure` event with a specific code
**And** the stream terminates without sending unsupported answer content.

### Story 3.4: Render Responsive Honest Progress in the Sidebar

**Requirements covered:** FR-15, FR-17; NFR-1, NFR-2; UX-DR5, UX-DR6, UX-DR8, UX-DR20, UX-DR22, UX-DR23

As a claim-filer,
I want the sidebar to show live, truthful progress during my question,
So that I know the assistant is working without being misled by fake typing or draft answers.

**Acceptance Criteria:**

**Given** a user submits a question from the sidebar
**When** the chat turn starts
**Then** the user's message appears immediately
**And** the composer is disabled while one active turn is in flight.

**Given** the backend emits `status` events
**When** the sidebar receives them
**Then** it renders one active honest progress row inside the transcript
**And** subsequent status events update that row rather than stacking duplicate progress rows.

**Given** the first status event is streamed
**When** the user is waiting for the answer
**Then** the first visible progress chunk appears within the configured time-to-first-token target
**And** p50, p95, and p99 turn latency measurements can be captured for later validation.

**Given** the user has manually scrolled upward in the transcript
**When** progress or answer events arrive
**Then** the sidebar does not force-scroll away from the user's position
**And** new assistant status or answer content scrolls into view only when the user has not intentionally scrolled away.

**Given** the user has reduced motion enabled
**When** progress status or message entrance states render
**Then** shimmer, pulse, and slide motion are removed
**And** state changes remain clear through instant opacity or text updates.

**Given** a progress row is visible to assistive technology
**When** status text changes
**Then** the progress region uses `aria-live="polite"`
**And** repeated minor updates do not spam screen readers.

## Epic 4: Audit-Ready Internal MVP

Carrier operators and compliance reviewers can inspect and replay logged conversations, retrievals, model versions, and audit samples within the internal MVP constraints.

### Story 4.1: Persist Complete Chat Turn Audit Logs

**Requirements covered:** FR-19, FR-21, FR-22; NFR-15, NFR-17, NFR-18

As a compliance reviewer,
I want every chat turn logged with the full request and response trail,
So that historical assistant behavior can be inspected after the fact.

**Acceptance Criteria:**

**Given** a chat turn request reaches the backend
**When** request processing begins
**Then** the backend creates an audit record containing `request_id`, `session_id`, customer or internal user identifier when available, timestamp, user message, validated DOM payload summary, and extension/build metadata
**And** the record is stored in local PostgreSQL for the internal MVP.

**Given** the orchestrator processes a turn
**When** it makes tool decisions, asks clarifying questions, refuses, succeeds, or fails
**Then** the audit trail records the final assistant response or failure outcome
**And** the logged outcome can be traced back to the originating `request_id`.

**Given** chat content and field values may contain sensitive data
**When** logs are written in v1
**Then** no write-time PII redaction is performed
**And** the implementation documents that access control is the MVP mitigation until the V2 redaction layer is promoted.

**Given** the backend emits stream events during a turn
**When** those events are persisted
**Then** each event is recorded with `request_id`, sequence order, event type, payload summary or payload where appropriate, and timestamp
**And** stream logs can reconstruct the user-visible order of the turn.

### Story 4.2: Log Tool Calls, Retrievals, and Version Stamps

**Requirements covered:** FR-19, FR-20; NFR-15

As an AI-ops reviewer,
I want tool calls, retrieval details, and model versions logged for every answer,
So that groundedness and configuration can be audited later.

**Acceptance Criteria:**

**Given** the orchestrator invokes `retrieve_policy`
**When** the tool call is made
**Then** the audit log records the tool name, input query, `policy_id`, call order, start/end timestamps, and success or failure status
**And** the tool call is associated with the active `request_id`.

**Given** the retrieval subagent queries the vector store
**When** retrieval results are returned
**Then** the audit log records each retrieval query string, returned chunk IDs, relevance scores, selected top-K chunk IDs, and any empty or below-threshold condition
**And** the log distinguishes timeout, empty result set, below-threshold relevance, validation failure, provider error, and internal error.

**Given** an answer is composed from retrieved sources
**When** the final response is logged
**Then** the log records the final answer text and citation identifiers attached to that answer
**And** citation identifiers match chunks recorded in retrieval logs for the same turn.

**Given** any log entry is written for a request
**When** model, prompt, embedding, or corpus versions are available
**Then** the entry stamps `model_version`, `system_prompt_version`, `embedding_model_version`, and `corpus_index_version`
**And** missing version values in internal MVP are explicit configuration errors or explicit placeholders, not silent omissions.

### Story 4.3: Provide Read-Only Audit Review and Replay Export

**Requirements covered:** FR-19, FR-20; NFR-15, NFR-16

As a compliance reviewer,
I want to review and export historical conversations with their retrieval evidence,
So that weekly audit samples and incident reviews are practical.

**Acceptance Criteria:**

**Given** audit logs exist for completed turns
**When** an internal reviewer requests a conversation by session or request ID
**Then** the system can retrieve the chat turn, stream event order, tool calls, retrieval records, citations, final response, and version stamps
**And** the result is read-only.

**Given** compliance needs a weekly random sample of 100 conversations
**When** the reviewer runs or requests the sample workflow
**Then** the system can produce a read-only sample export or internal review dataset
**And** each sampled item includes enough evidence to assess whether coverage claims were grounded in current-turn citations.

**Given** a historical answer needs replay analysis
**When** the reviewer exports a request bundle
**Then** the export includes the original user turn, validated DOM payload, orchestrator version stamps, tool calls, retrieval queries/results, citations, and final answer
**And** the bundle is sufficient to replay or compare behavior modulo provider-side non-determinism.

**Given** a reviewer opens audit data
**When** the data includes customer messages, field values, or retrieved policy text
**Then** the UI or export labels the data as sensitive internal audit material
**And** it does not expose mutation controls, form-fill controls, or customer-facing send actions.

### Story 4.4: Enforce Internal MVP Log Access and Retention Posture

**Requirements covered:** FR-21, FR-22; NFR-10, NFR-12, NFR-18

As an internal carrier operator,
I want audit logs protected and retained according to the MVP compliance posture,
So that the project can be reviewed responsibly before external exposure.

**Acceptance Criteria:**

**Given** audit logs, retrieval logs, and replay exports contain sensitive data
**When** log access is implemented for the internal MVP
**Then** access is restricted to named internal operator or compliance roles through the available local/internal mechanism
**And** unrestricted public access to audit data is not possible.

**Given** log records are stored
**When** retention settings or documentation are created
**Then** they reflect the carrier's record-retention schedule when confirmed
**And** until Legal/Records confirms the exact schedule, the implementation documents the claim-adjacent retention assumption and the owner of the open decision.

**Given** the internal MVP runs locally
**When** logs and corpus data are persisted
**Then** storage remains within the approved local or carrier-controlled data perimeter
**And** external log sinks, public dashboards, or unmanaged third-party storage are not introduced.

**Given** the product is not yet externally exposed
**When** readiness for customer pilot is evaluated
**Then** external exposure remains blocked until authentication, policy entitlement checks, production log access controls, approved data-retention posture, carrier-approved hosting, and zero-retention LLM routing are in place
**And** those blockers are visible in implementation documentation.

**Given** audit or replay functionality is changed
**When** schemas, payloads, or log fields are updated
**Then** shared audit-log schemas are updated first
**And** extension/backend code does not introduce drifting log shapes.
