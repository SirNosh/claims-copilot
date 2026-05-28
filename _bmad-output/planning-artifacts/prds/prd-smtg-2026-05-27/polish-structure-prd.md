# Structural Polish Review — prd.md

Target: `/Users/nosh/smtg/_bmad-output/planning-artifacts/prds/prd-smtg-2026-05-27/prd.md`
Calibration: MVP build-spec PRD, post-autofix. Substantive structural issues only.

| Location | Issue | Suggested fix |
|---|---|---|
| §5 FR-3 (line 87) | Broken cross-reference: "The orchestrator system prompt enforces this distinction (see FR-19)." FR-19 is the logging requirement. The field-values-as-data rule is NFR-9 (confirmed by §10 Stage 2 build-list which correctly cites "NFR-9 field-values-as-data"). | Change `(see FR-19)` to `(see NFR-9)`. |
| §6 "AI Safety (load-bearing — see also §7)" (lines 150–153) vs. §7 "AI Safety & Guardrails" (lines 165–184) | Topic is split across two top-level sections. §6 hosts the two load-bearing rules (NFR-13, NFR-14); §7 then opens by naming those same NFRs as "the two load-bearing safety properties." A reader hitting §7 must page back to §6 to read the rules being analyzed. The `see also §7` hint acknowledges the split without resolving it. | Either (a) move NFR-13 and NFR-14 into §7 as `SG-1` / `SG-2` and replace the §6 subsection with a one-line pointer ("AI-safety NFRs live in §7"), or (b) inline a brief verbatim quote of NFR-13/NFR-14 atop §7 so the section is self-contained. Option (a) is cleaner for an MVP build-spec since §7 already owns the topic. |
| §10 Stage 2 (line 220) | The build-list parenthetical cites four rules across §5/§6 by raw IDs (`NFR-13 + NFR-14 + FR-9 + NFR-9`) without naming the section they live in. Combined with the §6/§7 split above, the system-prompt requirements are scattered across three sections with no single index. | After fixing the §6/§7 split, this resolves naturally (all four rules become reachable from §7). If §6/§7 split is kept, add a one-line "System-prompt rule inventory" callout in §7 that lists FR-9, NFR-9, NFR-13, NFR-14 with one-line summaries — so Stage 2 has a single index to point at. |
| §14 Assumptions (lines 284–304) vs. inline `[ASSUMPTION]` tags throughout | Consolidation duplicates ~17 inline tags. For an MVP build-spec this is deliberate and called out ("All `[ASSUMPTION]` tags from this document, in one place for review") — flagging as PRESERVE, not a defect. No action. | None — leave as-is. |

## Summary

- Substantive structural issues: **3** (1 broken cross-ref, 1 topic split across two sections, 1 scattered rule inventory that's a downstream consequence of the split).
- The Glossary (§13) and Assumptions (§14) are well-placed at the tail; the Stage gates (§10) cleanly anchor §11 V2 promotion triggers; no other broken cross-refs after renumbering.
