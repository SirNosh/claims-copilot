# PRD Quality Review — Claim-Filing Copilot (Browser Extension)

## Overall verdict

This is a build-ready MVP PRD with an unusually sharp thesis (Lane 1 as both scope and liability story) and load-bearing safety properties stated as categorical, log-observable rules. What holds up: scope honesty, AI-safety substance, downstream usability, and a clean build sequence with real gates. What is at risk: a few "[ASSUMPTION]" tags sit on top of items that will block downstream phases if left unresolved (auth/session model, audit interface), and two FRs lean on adjectives ("low-confidence", "graceful") where engineers will want bounds. Nothing is broken; everything is shippable with the listed Open Items honored.

## Decision-readiness — strong

The PRD names real decisions and the trade-offs given up. Lane 1 is stated as a deliberate scope cut "that doubles as the liability shield" (§1) — a decision with explicit cost (no field-fill value) and benefit (legal defensibility). Foundation Decisions §9 enumerate five reversible-but-expensive choices (D-1 through D-5) and route them to architecture rather than burying them. Open Items §12 are genuinely open: OQ-1 (multi-version corpus), OQ-2 (Lane progression), and OQ-5 (auth model) each have named owners and resolution-by-stage gating.

Counter-metrics (CM1–CM4) are particularly strong — CM1 ("0 tolerated" commissioner complaints, immediate rollback trigger) shows the author was willing to write the trade-off into a hard stop, not a "we'll balance." The Accepted Residuals table (§7) with explicit promotion triggers is decision-ready rather than aspirational.

### Findings
- **low** Hard-fail decision lacks explicit trade-off framing (§6 NFR-5) — NFR-5 ("No retry, no fallback synthesis, no partial guess") is the right call but it is stated as a property, not as a decision against an alternative. Reader has to infer from V2 P1 backlog ("Failure cascade upgrade") that retry/partial-with-flag was considered and deferred. *Fix:* one sentence naming the alternative rejected ("considered retry-with-reformulation; rejected for v1 to keep failure semantics observable").

## Substance over theater — strong

Almost no theater. Personas are minimal (one primary, one secondary, three named stakeholders with veto power) and each drives concrete content — Carrier Operations owns G1/G2/G3; Legal owns RL-1/disclaimer; InfoSec owns NFR-7 through NFR-12. No persona-padding to look thorough.

Vision is operational not aspirational: §1 describes what the extension does in two paragraphs and stops. No "transform how customers interact with insurance" filler. NFRs carry product-specific thresholds rather than copied boilerplate — NFR-1/NFR-2 give p50/p95/p99 targets; NFR-13/NFR-14 are stated as log-observable categorical rules rather than "system must be safe."

The single mild theater risk: RL-2 ("Disclaimer is necessary but not sufficient") is a true statement but reads like a placeholder for legal reassurance. It earns its place by naming UDAAP/state-commissioner authority explicitly, so it stays on the right side of the line.

### Findings
*(none — dimension is clean)*

## Strategic coherence — strong

The PRD has a thesis and bets on it: **"the corpus is structurally invisible to the conversation layer"** (Addendum A.1) implemented as pollution-isolation via stateless subagents, categorical retrieve rules, and policy-ID pre-filter. This thesis drives FR-10 (stateless subagents), FR-13 (bounded `{prose, citations[]}` contract), FR-14 (policy-ID pre-filter), NFR-13/14 (categorical rules), and the Gate-1/Gate-2 sequence. The features do not read as a backlog — they are the same architectural commitment expressed at different layers.

Scope kind is coherent: "problem-solving MVP" with a clean Lane-1 cut. Build sequence (Decision 0 → Corpus → Subagent → Orchestrator → Extension → Beta → Pilot → Rollout) follows the thesis: validate retrieval substrate first, then conversational layer, then UI — pollution-isolation depends on the bottom layer being correct.

Success Metrics validate the thesis without overclaiming: groundedness pass rate (validates never-fabricate), false-deflection rate (validates that "I don't know" answers are not silently wrong), CM1 = 0 (validates the regulatory bet).

### Findings
*(none)*

## Done-ness clarity — adequate

Most FRs have testable consequences. FR-1 specifies the exact payload schema; FR-14 is binary ("rejects calls with missing `policy_id`"); FR-20 names the four required version stamps; NFR-1/NFR-2/NFR-3 give numeric latency bounds; Gate criteria in §10 are specific (≥ 50 evals, ≥ 90% groundedness, zero violations).

A handful of FRs/NFRs lean on adjectives where engineers will need bounds at implementation:

### Findings
- **medium** "Low-confidence" undefined in NFR-5 (§6) — NFR-5 triggers hard-fail on "timeout, empty result, low-confidence" but "low-confidence" has no threshold. The whole hard-fail strategy depends on a numeric boundary that is never set. This will block Stage 2 implementation. *Fix:* add a relevance-score threshold per chunk or top-K minimum-score floor, or explicitly mark TBD in build with an owner.
- **medium** FR-8 memory-budget eviction policy unbounded (§5) — "exact eviction policy and turn budget to be set during build" + "target ≥ 20 turns" is an aspiration without a bound. ≥ 20 turns is the success criterion but eviction policy ("oldest user-turn citations evicted first") is named without saying when eviction triggers. *Fix:* name the trigger (token-count threshold, citation-count threshold) even if value is TBD.
- **low** FR-15 "truthful" status text is criterion-as-adjective (§5) — examples are given ("Searching your policy documents...") but truthfulness is not testable. *Fix:* either accept this as a prompt-engineering judgment call (state so) or list the small set of approved status templates.
- **low** NFR-16 audit interface form deferred (§6) — "interface form (admin web UI vs. exported report) to be specified" but the weekly-100-conversation audit is a load-bearing operational property (referenced in §10 Stage 4 gate). Audit cannot run if the interface does not exist. *Fix:* tracked in OQ-6 — acceptable, but flag that pilot launch depends on it.

## Scope honesty — strong

Out-of-Scope §4 is doing real work: enumerates eight specific deferrals (Lane 2/3, multi-version, PII redaction, post-hoc groundedness, jailbreak classifier, non-Chrome, mobile, non-English, voice, cross-session persistence). Each maps to a V2 backlog entry (§11) with a promotion trigger. The V2 backlog itself is honest about category — P3 "Lane 2/3" is marked "Business/legal decision — not engineering."

Assumptions Index §13 consolidates all 16 inline `[ASSUMPTION]` tags with reasonable round-trip fidelity. Open Items §12 has named owners and resolution-by-stage timing for each.

The Accepted Residuals table (§7) and Chaos Analysis (Addendum C) are the strongest scope-honesty moves: rather than claim defenses against every attack, the PRD lists R-1 through R-4 with mitigation + explicit promotion trigger. This is the right shape for MVP rigor.

### Findings
- **low** `[NON-GOAL for MVP]` callout convention not used (§4) — V2 deferrals are in a bulleted list under "Out of Scope" but downstream tooling that greps for `[NON-GOAL]` tags will miss them. Stylistic; functionally the omissions are explicit. *Fix:* none required for MVP; flag if downstream skills key off the tag.

## Downstream usability — adequate

For a PRD that explicitly feeds architecture and story creation, IDs are clean: FR-1 through FR-23 contiguous, NFR-1 through NFR-18 contiguous, GD-1 through GD-5, R-1 through R-4, D-1 through D-5, OQ-1 through OQ-7, CM1 through CM4, RL-1 through RL-4. Cross-references resolve (FR-19 referenced by FR-3, NFR-13/14 referenced by §10 Stage 2, etc.).

No glossary section, but domain nouns ("policy_id", "retrieve_policy", "policy chunk", "orchestrator", "subagent", "policy-ID pre-filter") appear consistently across FRs, NFRs, Addendum sections, and Chaos Analysis. The Addendum's Theme map (E) functions as an implicit topical index.

### Findings
- **medium** No Glossary; "policy chunk" vs. "policy-document chunk" vs. "chunk" used interchangeably (multiple §§) — downstream story creation will benefit from an explicit term sheet, especially for `policy_id` (form attribute? metadata key? both?), `retrieve_policy` (tool name vs. capability), and `citation` (UI element vs. `{doc_id, chunk_id, snippet}` record). *Fix:* add a §0 or appendix Glossary with the ~10 load-bearing terms.
- **low** "See V2 backlog" cross-references are loose (NFR-5, FR-22) — uses prose pointers rather than item IDs. Reader has to scan §11 to find the match. *Fix:* link by V2 priority + item name ("see V2 P1: PII redaction").

## Shape fit — strong

The PRD shape matches the product: consumer-facing browser extension with meaningful UX (sidebar chat) → user-journey-style thinking lives in F4 (honest progress streaming) and F5 (citations in answer), but the PRD does not force separate UJ artifacts because the customer flow is single-protagonist single-channel. Capability-spec shape would have been wrong (this is consumer-facing); full UJ density would have been overhead (one protagonist, one surface).

Regulatory/liability content (§8) is appropriately load-bearing rather than appended — RL-1 is structural to the product framing, not a compliance afterthought.

Chain-top status: PRD explicitly feeds architecture (Addendum A is architectural rationale already), UX phase (FR-18 disclaimer copy, citation rendering), and story creation (§10 staged gates). Downstream usability matters here, which is why the Glossary absence above is worth flagging.

### Findings
*(none)*

## Mechanical notes

- **ID continuity.** Clean. FRs 1–23 contiguous; NFRs 1–18 contiguous; no duplicates or gaps detected.
- **Cross-references.** All resolve. FR-19 → §6, NFR-13/14 → §10 Stage 2, FR-14 → GD-1, R-1 → V2 P0, etc.
- **Assumptions Index roundtrip.** 16 inline `[ASSUMPTION]` tags; §13 lists 17 items (the §13 list compresses some inline tags and adds clarifying phrasing — minor drift, not a defect). All inline tags are represented; index does not introduce assumptions absent from the body.
- **UJ protagonist naming.** No formal UJs in this PRD (shape decision is defensible — see Shape fit). Primary user "Claim-Filer" carries protagonist context inline at §3.
- **Glossary drift.** "Policy chunk" / "chunk" / "policy-document chunk" interchangeable. "Subagent" vs. "RAG subagent" vs. "retrieval subagent" used interchangeably. Mild — readable, but a downstream story-creation skill keying on exact terms could miscount.
- **Required sections.** All present for product type (Overview, Goals/SMs, Users, Scope, FRs, NFRs, AI Safety, Regulatory, Build Sequence, V2, Open Items, Assumptions). Addendum carries architecture-phase content cleanly separated.
