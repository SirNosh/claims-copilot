---
title: smtg DESIGN
project_name: smtg
status: in-progress
created: 2026-05-27
updated: 2026-05-27
sources:
  - ../../prds/prd-smtg-2026-05-27/prd.md
  - ../../prds/prd-smtg-2026-05-27/addendum.md
  - ../../architecture.md
colors:
  surface-base: '#090A0C'
  surface-raised: '#111317'
  surface-elevated: '#171A1F'
  surface-field: '#0D0F12'
  ink-primary: '#F3F5F7'
  ink-secondary: '#A7ADB5'
  ink-muted: '#717984'
  border-subtle: '#242932'
  border-strong: '#3A414D'
  accent-primary: '#78D9C4'
  accent-primary-muted: '#15362F'
  citation: '#D9B878'
  citation-muted: '#312A18'
  warning: '#E5A36B'
  warning-muted: '#332214'
  destructive: '#F06B6B'
typography:
  title:
    fontFamily: Inter, system-ui, sans-serif
    fontSize: 15px
    fontWeight: '600'
    lineHeight: '1.35'
    letterSpacing: 0
  body:
    fontFamily: Inter, system-ui, sans-serif
    fontSize: 14px
    fontWeight: '400'
    lineHeight: '1.55'
    letterSpacing: 0
  label:
    fontFamily: Inter, system-ui, sans-serif
    fontSize: 12px
    fontWeight: '500'
    lineHeight: '1.4'
    letterSpacing: 0
  caption:
    fontFamily: Inter, system-ui, sans-serif
    fontSize: 11px
    fontWeight: '400'
    lineHeight: '1.4'
    letterSpacing: 0
rounded:
  sm: 4px
  md: 6px
  lg: 8px
spacing:
  '1': 4px
  '2': 8px
  '3': 12px
  '4': 16px
  '5': 20px
  '6': 24px
components:
  message-user:
    background: '{colors.accent-primary-muted}'
    foreground: '{colors.ink-primary}'
    radius: '{rounded.lg}'
  message-assistant:
    background: '{colors.surface-raised}'
    foreground: '{colors.ink-primary}'
    border: '1px solid {colors.border-subtle}'
    radius: '{rounded.lg}'
  citation-chip:
    background: '{colors.citation-muted}'
    foreground: '{colors.citation}'
    radius: '{rounded.sm}'
  input:
    background: '{colors.surface-field}'
    foreground: '{colors.ink-primary}'
    border: '1px solid {colors.border-strong}'
    radius: '{rounded.lg}'
---

# smtg DESIGN

## Brand & Style

smtg is a neutral, enterprise-clean claim-filing copilot. The visual posture is quiet and precise: a small dark sidebar that helps a stressed person ask policy questions without feeling like the software is taking over the claim. It should feel modern and sleek, but not playful, branded, or sales-like.

The product's authority comes from restraint. The UI should look like a trustworthy tool embedded into an existing carrier portal: compact, legible, and calm. It must never resemble an autonomous filing agent, a coverage decision engine, or a chatbot trying to entertain the user.

The internal MVP can be slightly more utilitarian than a public launch, but it should still carry the regulated-domain tone: careful language, inspectable citations, and visible boundaries.

## Colors

The default theme is dark. The palette is graphite rather than blue-slate, with two restrained functional accents.

- **Graphite base (`#090A0C`)** is the sidebar canvas. It should recede beside the carrier form and reduce visual competition.
- **Raised graphite (`#111317`, `#171A1F`)** separates assistant messages, citation panels, and blocking states without relying on heavy shadows.
- **Soft white (`#F3F5F7`)** is primary text. Secondary and muted text use cool neutral grays, not low-contrast smoke.
- **Signal teal (`#78D9C4`)** marks the user's message surface, focus ring, and primary send affordance. It is functional, not decorative.
- **Citation amber (`#D9B878`)** marks source chips and citation expansion. Amber means "source material" and should not be reused for general highlights.
- **Warm warning (`#E5A36B`)** is reserved for recoverable constraints such as missing `policy_id`.
- **Destructive red (`#F06B6B`)** is reserved for true failures.

Avoid gradients, decorative glows, colorful avatars, full-surface accent fills, and status palettes with many hues. The sidebar should read as dark, calm, and precise.

## Typography

Use Inter or the nearest carrier-approved system sans. Type is compact because the surface is a browser extension sidebar, but it must remain readable under stress.

- `title` is for the sidebar header and blocking-state headings only.
- `body` is for chat messages and citation snippets.
- `label` is for source titles, field-context labels, and compact controls.
- `caption` is for timestamps, disclaimer support text, and status metadata.

No display typography. No all-caps labels. No negative letter spacing. Long source titles truncate after one line only when the full title remains available in the expanded citation panel.

## Layout & Spacing

The sidebar is a single-column tool surface. Default target width is `[ASSUMPTION]` 360-420px, with all content arranged vertically:

1. Header with product name and connection/context state.
2. Scrollable chat transcript.
3. Persistent disclaimer.
4. Composer/input.

Spacing follows a tight 4px scale. Use 12-16px outer padding, 8-12px gaps between related chat elements, and 16-20px between major regions. Message bubbles must not resize the layout on hover or citation expansion; expanded citations open beneath the relevant answer.

## Elevation & Depth

Depth is tonal. Use borders and surface shifts instead of shadows. The sidebar should feel embedded in the browser extension frame, not like floating marketing UI.

Assistant messages use a subtle border on `surface-raised`. User messages use `accent-primary-muted`. Citation expansions use `surface-elevated` with an amber left border or compact chip header.

## Shapes

Corners are tight and tool-like:

- `rounded.sm` (4px) for chips, tags, and small icon buttons.
- `rounded.md` (6px) for compact panels.
- `rounded.lg` (8px) for message bubbles, input, and blocking-state containers.

Avoid pill-shaped controls except browser/OS-native toggles. Avoid circular avatars; this product does not need character identity.

## Components

- **Sidebar shell** - Full-height dark canvas. Header and composer remain stable while the chat transcript scrolls.
- **Header** - Product label, compact status, and optional menu icon. No hero treatment.
- **Assistant message** - Left-aligned prose on `surface-raised`, max line length governed by sidebar width. Citations appear as chips at the bottom of the message.
- **User message** - Right-aligned, compact, teal-muted surface. No avatar.
- **Citation chip** - Amber text on amber-muted surface. Shows source title or section short label. Click/tap expands the citation panel below the associated assistant message.
- **Citation panel** - Shows source title, section identifier, and verbatim snippet. Uses body text and a visible close/collapse affordance.
- **Honest progress row** - Small inline status row inside the transcript. Uses subtle shimmer or fade on the status text only. It must name the real activity, such as "Searching your policy documents..."
- **Composer** - Single multiline input with send icon button. Disabled state clearly explains why, especially when `policy_id` cannot be detected.
- **Disclaimer** - Persistent compact text above the composer or pinned at the bottom of the transcript. It states the bot is informational and the policy document controls. Exact copy remains Legal-owned.
- **Blocking state** - Used when policy identity is missing. Short title, one sentence, support direction, no chat input.

## Do's and Don'ts

| Do | Don't |
|---|---|
| Keep the sidebar dark, compact, and text-first | Add decorative hero areas, gradients, or brand illustrations |
| Use amber only for citations and source material | Use citation color for generic emphasis |
| Animate message/status changes subtly | Use playful typing dots that imply fake thinking |
| Keep disclaimer visible but visually quiet | Hide the disclaimer behind settings or a modal |
| Make every citation inspectable | Show citation labels with no snippet path |
| Keep buttons icon-first when meaning is familiar | Use large rounded text buttons in the composer |

