# Reconciliation — brainstorming-session-2026-05-27-1243.md

## Captured in PRD
- Lane 1 Pure Q&A scope (§1, §4, §8 RL-1) — from Idea #10
- Domain-locked extension (NFR-7) — from Idea #8
- Schema-locked DOM payload, deterministic, no LLM in read path (FR-1, NFR-8) — from Ideas #7, #9
- Tool-calling single-LLM orchestrator (FR-5–FR-7) — from Idea #11
- Sequential tool-call loop (FR-7) — from Idea #12
- Stateless RAG subagents with multi-query expansion (FR-10–FR-14) — from Idea #14
- Bounded-pollution citation contract `{prose, citations[]}` (FR-13) — from Idea #4
- Policy-ID pre-filter (FR-14, GD-1) — from Idea #17
- Honest progress streaming, no fake "thinking" (FR-15–FR-17) — from Idea #5
- "Never fabricate coverage" guardrail (NFR-13) — from Idea #15
- Categorical retrieve-tool mandate (NFR-14) — from Idea #19
- Hard-fail handling (NFR-5) — from Idea #13
- Comprehensive server-side logging + version stamps (FR-19–FR-22) — from Idea #20
- System-prompt + disclaimer defense as v1 risk acceptance (FR-23, R-1, R-2) — from Idea #16
- Reference-rewrite rule for ambiguous follow-ups (FR-9) — from Attack #4 residual
- Field-values-as-data injection rule (NFR-9) — from Idea #9 residual
- Decision-tree Forks A/B/C, Stages 1–4 with Gates, V2 backlog with promotion triggers (§9–§11)

## Captured in addendum
- Pollution isolation as load-bearing principle (A.1) — from Idea #3
- Orchestrator-as-conversationalist + tool-using planner (A.2) — from Ideas #1, #2, #11
- Bounded-pollution rationale, eviction policy notes (A.3) — from Idea #4
- Categorical-rules-beat-judgment framing (A.4)
- Form identity = policy identity (A.5)
- Logging-as-infrastructure / privacy-as-policy decoupling (A.6)
- Multi-query expansion subagent step-by-step (B) — from Idea #14
- Chaos attack-defense pairs 1–5 (C) — from Phase 3
- Fork A/B/C rationale (D)
- Five themes (E) and five breakthrough concepts (F)

## Gaps — present in source, missing from both

- **[Gap 1] Orchestrator-as-Router cost-gate framing (Idea #1).** The brainstorm frames the orchestrator's primary ROI as "tokens-not-spent" by gating which subagents fire. The PRD captures the tool-calling orchestrator but never names cost-economy as a design target. This drops a useful guiding metric for architecture decisions (e.g., when to add a new tool, when to broaden retrieval). Belongs in addendum §A.2 or as a non-functional cost-budget NFR. Why it matters: without this framing, future architects may add expensive parallel fan-out without recognizing they're violating the original ROI thesis.

- **[Gap 2] Orchestrator-as-two-components-in-a-trenchcoat (Idea #2).** Source explicitly notes the orchestrator could be split into stateful-conversation-LLM + stateless-cheap-router, and that this affects how to "build, scale, and fail-isolate each piece." Addendum A.2 says the split "collapses" under tool-use — but the brainstorm's framing was that even the unified version is conceptually two things. The fail-isolation implication is lost. Belongs in addendum §A.2 as a design note for future re-evaluation. Why it matters: if scaling/reliability pressure ever forces a split, the team will rediscover this from scratch.

- **[Gap 3] Subagent protocol vs. contract distinction (Idea #5 architectural consequence).** Source states: "Subagent→orchestrator is a streaming protocol (real progress events), not a single function call. Coupling is tighter than request/response." The PRD treats `retrieve_policy` as a normal tool call (FR-6) and defers structured progress events to V2 (Fork B). The brainstorm's claim that honest progress streaming *requires* subagents to emit progress events — not just the orchestrator narrating — is dropped. Belongs in FR-15/FR-16 or addendum §B. Why it matters: with free-form templated strings (Fork B), the orchestrator is *guessing* what the subagent is doing, which may itself violate the "honest progress" principle the brainstorm articulated.

- **[Gap 4] "Latency must actually be good — no speculative shortcuts to hide the wait" (Idea #5 hard requirement).** Source declares this as a *locked* requirement that falls out of honest streaming. PRD has latency NFRs (NFR-1, NFR-2) but doesn't connect them to the no-speculative-shortcuts principle. The prohibition on hiding latency via hallucinated drafts or generic spinners is encoded in FR-15, but the underlying *commitment* (you don't get to fake it, so make it fast) is softened to a numeric SLA. Why it matters: a future engineer who hits the p95 ceiling might be tempted to add a "drafting…" pre-render — which the brainstorm explicitly forbids on principle, not just on metric.

- **[Gap 5] Subagent-as-protocol streaming events implication (Idea #5).** Related to Gap 3: the brainstorm names this as an architectural consequence that affects how subagents are *built*, not just how the UI renders. PRD §10 Stage 1 (Subagent build) makes no mention of a streaming event interface. Why it matters: building stateless request/response subagents in Stage 1 and discovering in Stage 2 that the orchestrator can't honestly narrate progress without subagent events would force rework.

- **[Gap 6] Reflective context on what made the session productive (Session Reflection).** The brainstorm's reflection notes consistent MVP-first judgment, willingness to log residuals, and decisive convergent mode — useful as design-philosophy framing for whoever picks this up next. Optional, but a one-paragraph "design philosophy" preamble in the PRD overview or addendum F would carry it forward. Low importance, but currently zero capture.

- **[Gap 7] Explicit "Human Conversations Now Unblocked" list framing (Phase 4).** The PRD §12 Open Items table captures the *questions* but loses the brainstorm's framing that these are conversations specifically *unblocked* by the architectural decisions made in this session — i.e., these are the next bottlenecks. Minor: nuance of why each item matters now (not later) is softened. Why it matters: a stakeholder reading OQ-1 may not realize it gates Stage 1; the brainstorm was clearer on dependency ordering.

- **[Gap 8] Subagent cost profile / worst-case M × N math (implicit in addendum B but not in PRD).** Addendum B mentions worst-case ≈ M × N retrievals per turn. The PRD has no cost NFR. The brainstorm framed cost as a first-class concern (Idea #1). A cost-per-turn target or budget would be a legitimate NFR. Belongs in §6 NFR. Why it matters: cost overruns at pilot scale are a known kill-shot for RAG products; the brainstorm flagged this implicitly and the PRD has no guardrail.

## Distortions — present in source, weakened or changed in PRD

- **[D 1] "Pollution isolation" reframing of subagents.** Brainstorm Idea #3 is explicit: subagents are *disposable filters*, not specialists; their purpose is context-window hygiene, not parallelism or specialization. PRD §5 Feature F3 describes them as "stateless, single-purpose" — accurate but tonally neutral. The *inversion* (most agentic-RAG sells specialists; we sell disposables) is preserved in addendum A.1 but absent from the PRD itself. Loss: an architect reading only the PRD may treat subagents as conventional specialists and over-engineer them (adding domain-specific subagent types, persistent state, capability routing) without realizing this violates the load-bearing principle.

- **[D 2] Honest progress streaming softened to status text.** Brainstorm Idea #5 frames this as "a product values declaration encoded in an architecture decision" — i.e., a *values statement* about not lying to users during waits. PRD FR-15 captures the behavior (truthful status text, no hallucinated drafts) but loses the values-declaration framing. The "values" framing matters for future decisions where a PM might propose a "did you know…" filler card during retrieval; without the values frame, that proposal is just a UX call, not a principle violation.

- **[D 3] "Subpoena-survivable on day one" framing softened in PRD §8 RL-3.** PRD says "Subpoena-survivable on day one" but the brainstorm's full framing was the *decoupling thesis*: logging-as-infrastructure vs. privacy-as-policy as orthogonal layers, with explicit ordering (logs first, redaction later) being *correct* for regulated domains because "missing logs is unrecoverable; PII in logs is recoverable via redaction + access control." Addendum A.6 preserves this. PRD's one-line version reads as a slogan rather than a justified ordering decision. Loss: low — but a privacy team reading only the PRD may push back on "PII redaction deferred" without seeing the asymmetric-recoverability argument.

- **[D 4] "MVP scope cuts as the liability story" weakened.** Brainstorm explicitly names Lane 1 as not a feature decision but a *legal framing*. PRD §8 RL-1 captures this ("Lane 1 framing is the primary liability shield") but doesn't quite carry the framing that the *scope cut itself is the legal product*. The brainstorm's framing implies that any future v2 Lane-2/Lane-3 decision is fundamentally a re-write of the legal posture, not a feature addition. PRD §11 V2 P3 calls it "Business/legal decision" which preserves the spirit; addendum F #5 keeps the framing fully. Minor distortion.

- **[D 5] Categorical-retrieve mandate scope (NFR-14 vs. Idea #19).** Brainstorm Idea #19: "any answer containing a numeric value, exclusion, or inclusion MUST be preceded by a `retrieve_policy` call this turn." PRD NFR-14 preserves this exactly. However, the brainstorm's residual flag — that "reference resolution... must rewrite ambiguous references into self-contained queries, or ask clarifying questions if it can't" — is captured separately in FR-9 but not *linked* to NFR-14. The original framing treats them as one safety mechanism (categorical rule + its required precondition). Minor: a reviewer might evaluate NFR-14 in isolation and miss that without FR-9 it has a known bypass.

- **[D 6] "Bot is a research assistant" framing.** Brainstorm Idea #10 says "Bot is a research assistant." This phrase is gone from the PRD ("informational only" is used instead — accurate but more bureaucratic). "Research assistant" as a *positioning statement* affects copy, disclaimer wording, and UX tone. Loss: low-medium; downstream UX/copy work may produce sterile "this tool is informational" language rather than the warmer "research assistant" framing the brainstorm chose.

- **[D 7] Conversation memory eviction specifics.** Brainstorm Idea #4 names this as an operational decision that "determines survival past turn ~20" and notes specific live failure modes (citation accumulation → context overflow at turn N, silent staleness from cached snippet reuse). PRD FR-8 captures the requirement but marks it `[ASSUMPTION]` and defers to build. Addendum A.3 mentions oldest-first eviction. The brainstorm framed this as a *known failure mode* with concrete trigger; the PRD framing makes it look like a routine implementation detail. Loss: low if the build team reads addendum A.3; medium if they only read the PRD.
