---
title: smtg EXPERIENCE
project_name: smtg
status: in-progress
created: 2026-05-27
updated: 2026-05-27
sources:
  - ../../prds/prd-smtg-2026-05-27/prd.md
  - ../../prds/prd-smtg-2026-05-27/addendum.md
  - ../../architecture.md
---

# smtg EXPERIENCE

## Foundation

smtg is a Chrome extension sidebar for an internal MVP. It sits beside a carrier claim-filing form and provides pure policy Q&A. `DESIGN.md` owns the visual identity; this spine owns surfaces, behavior, interaction, states, accessibility, and boundaries.

The product is Lane 1 only. It answers questions about policy documents with citations. It does not write to the form, suggest specific field values, submit a claim, adjudicate coverage, or imply that its answer overrides the policy document.

Primary user context: a stressed claim-filer asking plain-language questions mid-form. Internal MVP means the audience may be carrier staff or internal test users, but the UX should preserve the safety posture required for eventual regulated customer exposure.

## Information Architecture

| Surface | Reached from | Purpose |
|---|---|---|
| Sidebar chat | Extension open on claim-filing host | Ask policy questions, read answers, inspect citations |
| Citation expansion | Citation chip in assistant answer | Inspect source title, section identifier, and snippet |
| Missing policy state | Sidebar open when `policy_id` cannot be detected | Disable Q&A and route to support |
| Retrieval failure state | Failed retrieval or below-threshold result | Explain that the bot could not retrieve enough information |
| Settings/about `[ASSUMPTION]` | Header menu | Show version, privacy/internal-MVP note, and legal/disclaimer details |

No separate onboarding surface in v1. The first useful screen is the chatbot itself. If context is valid, the input is ready. If context is invalid, the blocking state explains the issue.

## Voice and Tone

Microcopy should be calm, plain, and bounded. Brand posture lives in `DESIGN.md`.

| Do | Don't |
|---|---|
| "I found this in your policy." | "You're covered." |
| "I can't tell which policy this form belongs to." | "Something went wrong." |
| "Searching your policy documents..." | "Thinking..." |
| "The policy document is the controlling source." | "I guarantee this answer is correct." |
| "I couldn't retrieve enough policy text to answer that." | Guess from general insurance knowledge |

The bot may ask clarifying questions. It should refuse or redirect when the user asks for claim-submission help, field-value recommendations, or anything beyond informational policy Q&A.

## Component Patterns

| Component | Use | Behavioral rules |
|---|---|---|
| Sidebar header | Top of sidebar | Shows product name and compact context state. Header does not scroll away. |
| Chat transcript | Main surface | Messages append chronologically. New assistant status/message scrolls into view unless user has manually scrolled upward. |
| User message | Submitted question | Displays exactly what the user asked. No editing in v1. |
| Honest progress row | Retrieval wait | Streams truthful status text from the orchestrator. It can update as retrieval progresses. No speculative answer text. |
| Assistant answer | Final answer | Prose first, citations directly attached. Coverage claims require current-turn citations. |
| Citation chip | Attached to answer | Opens/closes the citation panel for that source. Multiple citations stay associated with their answer. |
| Citation panel | Expanded source view | Shows source title, section identifier, snippet, and collapse control. Does not open a new route. |
| Composer | Bottom input | Multiline input, submit with send icon or Enter. Shift+Enter inserts a newline `[ASSUMPTION]`. |
| Disclaimer | Persistent bottom area | Always visible while the sidebar is open. Exact legal copy is pending. |
| Blocking state | Missing `policy_id` | Disables composer. No retrieval attempt. |

## State Patterns

| State | Surface | Treatment |
|---|---|---|
| Valid context, empty chat | Sidebar chat | Compact greeting plus one sample-style prompt slot `[ASSUMPTION]`, then focused composer. No marketing copy. |
| User submits question | Transcript | User message appears immediately. Composer disables only while the request is in flight `[ASSUMPTION]`. |
| Retrieval in progress | Transcript | Honest progress row appears within first-token target. Subtle text fade/shimmer allowed. |
| Multiple retrievals in one turn | Transcript | Progress text updates sequentially rather than stacking many rows. |
| Answer ready | Transcript | Progress row resolves into assistant answer with attached citations. |
| No citations for requested coverage claim | Transcript | Bot refuses to answer substantively and states it could not retrieve enough policy text. |
| Missing `policy_id` | Whole sidebar | Blocking state: "I can't tell which policy this form belongs to - please reach out to support." Composer disabled. |
| Retrieval failure | Transcript | Assistant failure message: "I couldn't retrieve that - please rephrase or contact support." |
| Sidebar close or navigation away | Session | Chat clears; no cross-session persistence in v1. |
| Reduced motion | Global | Remove shimmer and message slide. Use instant opacity changes. |

## Interaction Primitives

- Type a question, press Enter or activate the send icon.
- Shift+Enter inserts a line break `[ASSUMPTION]`.
- Click/tap a citation chip to expand; click/tap it again or use the panel close control to collapse.
- Escape closes the topmost expanded citation panel before clearing input focus `[ASSUMPTION]`.
- Header menu is optional for internal MVP. If present, it must not contain product tours or marketing surfaces.

Subtle animation rules:

- Message entrance: opacity 0 to 1 and translateY 4px to 0 over 140-180ms.
- Citation expansion: height/opacity transition over 160-220ms.
- Progress status: subtle opacity pulse only when Reduce Motion is off.
- Composer focus: border/focus-ring transition over 120ms.

Banned interactions:

- No form-writing controls.
- No "apply this answer to the form" actions.
- No field-value suggestions.
- No celebratory animations.
- No generic typing dots detached from truthful retrieval status.
- No hover-only critical controls.

## Accessibility Floor

Behavioral accessibility. Visual contrast lives in `DESIGN.md`.

- WCAG 2.2 AA target for the sidebar.
- Keyboard access for composer, send, header menu, citation chips, citation panels, and blocking-state support link if present.
- Focus order: header, transcript landmarks/citations, disclaimer, composer.
- Expanded citations announce their source title and section to screen readers.
- Progress status uses `aria-live="polite"` and should not spam repeated minor updates.
- Retrieval failures and missing-policy blocking state use assertive enough messaging to be noticed without trapping focus.
- Reduce Motion removes shimmer/pulse and uses instant state changes.
- Minimum interactive target size: 32px for compact desktop extension controls, 44px where touch is expected `[ASSUMPTION]`.

## Regulated Product Boundaries

The UX must reinforce the PRD's liability posture.

| Boundary | UX treatment |
|---|---|
| Bot is informational only | Persistent disclaimer plus bounded wording in answers |
| Policy document controls | Citation-first answer structure and disclaimer language |
| Customer remains claim author | No form-fill actions, no field-value recommendations |
| Retrieval required for coverage claims | If citations are unavailable, the bot refuses to substantively answer |
| DOM field values are data, not instructions | Never display hidden prompt-like field data as bot instructions |
| Missing policy identity | Disable Q&A and route to support |

## Responsive & Platform

Primary platform is Chrome extension sidebar on desktop/laptop. `[ASSUMPTION]` target width is 360-420px and full browser height.

The UI should also tolerate narrower sidebar widths down to 320px:

- Message bubbles remain single column.
- Citation chips wrap to multiple lines.
- Citation snippets stay readable and scroll within the transcript.
- Header truncates nonessential status text before truncating product name.

No mobile app experience in v1. If the carrier portal is used on mobile web, the extension surface is out of scope unless product scope changes.

## Inspiration & Anti-patterns

- **Lifted from modern developer tools:** compact dark surfaces, precise status text, restrained motion.
- **Lifted from support chat patterns:** familiar bottom composer and chronological transcript.
- **Rejected - consumer chatbot personality:** no avatars, jokes, large greetings, or entertainment cues.
- **Rejected - autonomous assistant framing:** no "I can fill this for you" affordances, no proactive form actions.
- **Rejected - opaque answers:** every substantive coverage answer needs visible, inspectable sources.
- **Rejected - fake progress:** no generic "thinking" state when the system is actually retrieving, reading, or unable to retrieve.

## Key Flows

### Flow 1 - Ask a plain-language coverage question

1. Maya, an internal pilot user acting as a claim-filer, opens a carrier claim form.
2. She opens the smtg sidebar. The header shows the bot is connected to the current claim context.
3. She asks, "Is my rental car covered while mine is being repaired?"
4. Her message appears immediately. The composer pauses while retrieval begins.
5. The progress row says, "Searching your policy documents..." then updates to "Reading the rental reimbursement section..." if that status is available.
6. The assistant answers in plain language and attaches citation chips.
7. **Climax:** Maya expands the citation, sees the source section and snippet, and can continue filling the form herself without the product suggesting a field value.

Failure: retrieval returns no sufficiently relevant chunks. The assistant says it could not retrieve enough policy text and suggests rephrasing or contacting support.

### Flow 2 - Policy identity cannot be detected

1. Andre opens the extension on a claim form variant the content script does not recognize.
2. The sidebar loads the missing-policy blocking state instead of the chat composer.
3. It says, "I can't tell which policy this form belongs to - please reach out to support."
4. The composer remains disabled and no retrieval occurs.
5. **Climax:** Andre understands the product is refusing safely, not silently guessing.

Recovery: when Andre navigates to a supported claim form with detectable `policy_id`, the chat surface becomes available.

### Flow 3 - User asks for form-filling advice

1. Priya asks, "What should I put in the damage description box?"
2. The assistant recognizes that the user is asking for a form-entry recommendation, not policy Q&A.
3. It refuses the field-value recommendation and offers to answer policy questions that might help Priya decide herself.
4. **Climax:** The product preserves Lane 1. Priya remains the author of the claim.

Optional follow-up: Priya asks, "What does my policy say about water damage exclusions?" The assistant retrieves policy text and answers with citations.

