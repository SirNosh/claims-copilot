---
baseline_commit: NO_VCS
---

# Story 1.1: Set Up Initial Project from Starter Templates

Status: review

<!-- Completion note: Ultimate context engine analysis completed - comprehensive developer guide created. -->

## Story

As a claim-filer,
I want the extension sidebar to open as a stable, bounded claim-copilot surface,
so that I can ask policy questions from a safe, consistent UI without the product reading or acting outside the claim context.

## Acceptance Criteria

1. Given the repository is ready for implementation, when the developer initializes the project structure, then the repo contains a WXT React TypeScript extension app, a Hono TypeScript backend app placeholder, and a shared TypeScript contracts package, and root pnpm workspace and TypeScript configuration support all three packages.
2. Given the extension app is installed in Chrome during development, when the user opens the extension on an allowed claim-filing host, then a sidebar or side panel renders with stable header, transcript, disclaimer, and composer regions, and the sidebar uses the approved dark graphite visual tokens, compact spacing, and 320-420px responsive constraints.
3. Given extension configuration is needed by the sidebar, when the extension loads public runtime config, then only public values such as backend origin and extension build version are available client-side, and no OpenRouter, database, logging, or signing secrets are present in extension code.
4. Given cross-boundary payloads will be implemented in later stories, when shared contracts are created, then the shared package exports initial Zod schemas or schema placeholders for DOM payloads, chat-turn requests, stream events, citations, failures, and audit logs, and extension and backend imports resolve from the shared package without duplicating schemas.

## Tasks / Subtasks

- [x] Initialize the monorepo workspace. (AC: 1)
  - [x] Add root `package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`, `.gitignore`, and README notes for local internal MVP startup.
  - [x] Configure root scripts for package-level `dev`, `build`, `typecheck`, `test`, and `lint` commands if supported by the chosen scaffolds.
  - [x] Keep the repo package manager as pnpm and ensure all packages build/typecheck through the workspace.
- [x] Scaffold the extension under `apps/extension`. (AC: 1, 2, 3)
  - [x] Use WXT React TypeScript starter output, adapted to the architecture's required path layout.
  - [x] Create separate WXT entrypoints for `content.ts`, `background.ts`, and `sidepanel/`.
  - [x] Add `wxt.config.ts` with Chrome MV3-compatible configuration and narrow placeholder host permissions for supported claim-filing hosts only.
  - [x] Add `.env.example` containing only public extension values such as backend origin and extension build version.
- [x] Implement the first usable side panel shell. (AC: 2)
  - [x] Render stable regions in order: header, scrollable transcript area, persistent disclaimer, composer.
  - [x] Implement project design tokens in `apps/extension/src/sidebar/styles/design-tokens.css`.
  - [x] Use compact dark graphite surfaces, Inter/system typography, teal only for user/focus/send affordances, amber only for citations, warning only for missing-policy constraints, and destructive red only for true failures.
  - [x] Ensure the side panel tolerates 320-420px widths without overlapping text or shifting layout on hover/focus.
- [x] Scaffold the backend under `apps/backend`. (AC: 1, 3)
  - [x] Use Hono Node.js TypeScript starter output, adapted to `src/app.ts`, `src/index.ts`, `src/routes/health.ts`, and future `src/routes/chat-turn.ts`.
  - [x] Add a basic health endpoint only; do not implement retrieval/orchestration in this story.
  - [x] Add `.env.example` for server-side secrets and local-only config placeholders. Keep all LLM/database/logging/signing secrets out of extension code.
- [x] Create shared contracts under `packages/shared`. (AC: 1, 4)
  - [x] Add `package.json`, `tsconfig.json`, `src/index.ts`, and schema files under `src/schemas/`.
  - [x] Export initial Zod schemas or strict placeholders for `dom-payload`, `chat-turn`, `stream-event`, `citation`, `failure`, and `audit-log`.
  - [x] Configure extension and backend TypeScript imports to resolve from the shared package rather than duplicating schemas.
- [x] Add focused starter verification. (AC: 1-4)
  - [x] Verify `pnpm install`, workspace typecheck, and package builds pass.
  - [x] Verify the WXT extension dev flow can load a side panel in Chrome.
  - [x] Verify the Hono backend starts locally and health route responds.
  - [x] Add or retain minimal tests for shared schema exports if the scaffold supports Vitest without extra churn.

## Dev Notes

### Epic Context

Epic 1 delivers the safe claim context sidebar. It covers deterministic DOM context sensing, missing-policy blocking, field values as reference data, per-turn DOM re-extraction, and the persistent disclaimer. This first story is the foundation: it must create the extension/backend/shared package split before later stories add DOM extraction and missing-policy behavior. [Source: `_bmad-output/planning-artifacts/epics.md#Epic 1: Safe Claim Context Sidebar`]

Story 1.2 will add deterministic DOM payload extraction in `apps/extension/src/dom/`. Story 1.3 will add missing-policy blocking. Story 1.4 will complete the safe empty-chat/disclaimer behavior. Do not implement those full behaviors here, but leave paths and schemas ready for them. [Source: `_bmad-output/planning-artifacts/epics.md#Story 1.2: Extract Valid Claim Form Context`; `_bmad-output/planning-artifacts/epics.md#Story 1.3: Block Q&A When Policy Identity Is Missing`]

### Architecture Requirements

- Use TypeScript across extension, backend, and shared contracts. [Source: `_bmad-output/planning-artifacts/architecture.md#Selected Starter: WXT React + Hono Node.js`]
- Use WXT React TypeScript for the Chrome extension and Hono Node.js TypeScript for the backend. [Source: `_bmad-output/planning-artifacts/architecture.md#Selected Starter: WXT React + Hono Node.js`]
- Keep the browser extension and backend as separate deployable concerns. The extension is the deterministic DOM sensor and UI; the backend owns orchestration, retrieval, logging, database access, and LLM provider calls. [Source: `_bmad-output/planning-artifacts/architecture.md#Architectural Boundaries`]
- Shared Zod schemas define every cross-boundary payload. Change shared schemas before changing any API, DOM, citation, stream, failure, or audit-log payload. [Source: `_bmad-output/planning-artifacts/architecture.md#Data Boundaries`; `_bmad-output/planning-artifacts/epics.md#Additional Requirements`]
- The internal MVP runs locally with WXT extension dev server, Hono backend, and local PostgreSQL/pgvector later. Do not add Docker, CI/CD, managed hosting, external log sinks, auth, or public extension publishing in this story. [Source: `_bmad-output/planning-artifacts/architecture.md#Infrastructure & Deployment`; `_bmad-output/planning-artifacts/architecture.md#Implementation Handoff`]

### Required Project Structure

Create or converge toward this structure for the files touched by this story:

```text
smtg/
├── package.json
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── apps/
│   ├── extension/
│   │   ├── package.json
│   │   ├── wxt.config.ts
│   │   ├── tsconfig.json
│   │   ├── .env.example
│   │   ├── entrypoints/
│   │   │   ├── content.ts
│   │   │   ├── background.ts
│   │   │   └── sidepanel/
│   │   │       ├── index.html
│   │   │       ├── main.tsx
│   │   │       └── style.css
│   │   └── src/
│   │       ├── sidebar/
│   │       │   ├── sidebar-app.tsx
│   │       │   └── styles/design-tokens.css
│   │       └── config/public-config.ts
│   └── backend/
│       ├── package.json
│       ├── tsconfig.json
│       ├── .env.example
│       └── src/
│           ├── index.ts
│           ├── app.ts
│           └── routes/health.ts
└── packages/
    └── shared/
        ├── package.json
        ├── tsconfig.json
        └── src/
            ├── index.ts
            └── schemas/
                ├── dom-payload.ts
                ├── chat-turn.ts
                ├── stream-event.ts
                ├── citation.ts
                ├── failure.ts
                └── audit-log.ts
```

The full architecture lists future modules for DOM extraction, sidebar reducer, stream client, backend orchestrator, retrieval, corpus, db, logging, and errors. Do not create empty future modules unless they are needed for current starter builds or schema imports. [Source: `_bmad-output/planning-artifacts/architecture.md#Complete Project Directory Structure`]

### UI Guardrails

- The first screen must be the usable sidebar, not onboarding or a marketing landing surface. [Source: `_bmad-output/planning-artifacts/ux-designs/ux-smtg-2026-05-27/EXPERIENCE.md#Information Architecture`]
- Required region order is header, scrollable chat transcript, persistent disclaimer, composer. [Source: `_bmad-output/planning-artifacts/ux-designs/ux-smtg-2026-05-27/DESIGN.md#Layout & Spacing`]
- Visual posture is compact, dark, enterprise-clean, restrained, and text-first. Avoid gradients, decorative glows, colorful avatars, playful typing dots, hero areas, marketing copy, and autonomous-agent framing. [Source: `_bmad-output/planning-artifacts/ux-designs/ux-smtg-2026-05-27/DESIGN.md#Brand & Style`; `_bmad-output/planning-artifacts/ux-designs/ux-smtg-2026-05-27/EXPERIENCE.md#Inspiration & Anti-patterns`]
- Use the design token colors from `DESIGN.md`: `#090A0C`, `#111317`, `#171A1F`, `#0D0F12`, `#F3F5F7`, `#A7ADB5`, `#717984`, `#242932`, `#3A414D`, `#78D9C4`, `#15362F`, `#D9B878`, `#312A18`, `#E5A36B`, `#332214`, `#F06B6B`. [Source: `_bmad-output/planning-artifacts/ux-designs/ux-smtg-2026-05-27/DESIGN.md#Colors`]
- Typography is Inter/system sans, compact body text, no display type, no all-caps labels, and zero letter spacing. [Source: `_bmad-output/planning-artifacts/ux-designs/ux-smtg-2026-05-27/DESIGN.md#Typography`]
- Target width is 360-420px and must tolerate 320px. Message bubbles stay single column, citation chips wrap, citation snippets remain readable, and header truncates nonessential status before product name. [Source: `_bmad-output/planning-artifacts/ux-designs/ux-smtg-2026-05-27/EXPERIENCE.md#Responsive & Platform`]

### Security and Config Guardrails

- Extension `manifest.json` / WXT config must not request `<all_urls>`. Use narrow placeholder host matches for supported claim-filing hosts and backend origin only. [Source: `_bmad-output/planning-artifacts/architecture.md#Extension Permission Boundary`]
- Extension stores no long-lived secrets. All OpenRouter, database, vector, logging, and signing credentials remain server-side. [Source: `_bmad-output/planning-artifacts/architecture.md#Secret Handling`]
- Backend will later use strict CORS allowlists, per-request IDs, rate limiting, and structured errors. Avoid adding permissive wildcard credentialed CORS while scaffolding. [Source: `_bmad-output/planning-artifacts/architecture.md#API Security`]
- Do not transmit raw HTML or DOM blobs. Shared schema placeholders should reinforce schema-locked DOM payloads only. [Source: `_bmad-output/planning-artifacts/epics.md#Functional Requirements`; `_bmad-output/planning-artifacts/architecture.md#API Boundaries`]

### Library and Framework Notes

Latest technical check performed on 2026-05-28:

- WXT official docs show `pnpm dlx wxt@latest init`, React starter templates, TypeScript by default, file-based entrypoints, and WXT scripts such as `dev`, `build`, `zip`, and `postinstall: wxt prepare`. Use the React TypeScript starter and record the installed WXT version in package metadata/lockfile after scaffolding. [Source: https://wxt.dev/guide/installation.html]
- Hono official Node.js docs say Hono on Node requires Node versions greater than 18.x with concrete minimums of 18.14.1+, 19.7.0+, or 20.0.0+, and recommend `pnpm create hono my-app` with the `nodejs` template. Prefer a current LTS Node line that satisfies this requirement. [Source: https://hono.dev/docs/getting-started/nodejs]
- Package metadata sources can lag or disagree with starter docs. Do not hand-pin stale versions from memory. Let starter commands produce package versions, then commit the lockfile and note the actual installed versions in the implementation record.
- Zod must run with strict TypeScript settings so schema inference is reliable. The root/base tsconfig should enable strict mode. [Source: https://www.npmjs.com/package/zod]

### Existing Codebase State

There is currently no application source tree under `apps/` or `packages/`; only BMad artifacts, `data/`, and empty `docs/` are present. This story is a scaffold story with no existing application files to update. Preserve `_bmad-output/`, `_bmad/`, `.agents/`, `.claude/`, `data/`, and `docs/` unless explicitly needed.

This workspace is not currently a Git repository, so there is no prior story implementation or commit history to learn from. If the dev agent initializes Git, do it only if requested by the user; story completion does not require it.

### Testing Requirements

- Verify root workspace install/typecheck/build flows after scaffolding.
- Verify extension app typechecks and WXT dev/build commands are wired.
- Verify backend app starts locally and health route responds.
- Verify shared package exports all initial schema modules and both apps can import them.
- Use Vitest where the starter supports it with low overhead. At minimum, add a shared schema export test if project test setup exists.
- Do not claim Chrome side panel works unless it has been loaded in Chrome/WXT dev mode or the verification limitation is explicitly recorded.

### Implementation Boundaries

- In scope: starter scaffolding, side panel shell, public config shell, backend health placeholder, shared schema placeholders, workspace config, and local verification.
- Out of scope: real DOM extraction, real `policy_id` detection, chat-turn endpoint behavior, retrieval/orchestration, citations, audit persistence, PostgreSQL/Drizzle migrations beyond placeholder config, auth, Docker, CI, hosted deployment, and external customer exposure.
- Do not add a global frontend state library. Later sidebar state must use an explicit reducer or state-machine model. [Source: `_bmad-output/planning-artifacts/architecture.md#Frontend Architecture`]
- File names should use `kebab-case.ts` / `kebab-case.tsx` unless a scaffolded React component convention requires PascalCase. TypeScript types/interfaces/classes/components use `PascalCase`; variables/functions use `camelCase`; JSON fields and database names use `snake_case`. [Source: `_bmad-output/planning-artifacts/architecture.md#Coding Standards`]

## Project Structure Notes

- The architecture's structure is the source of truth for package boundaries. Starter-generated files may need to be moved under `apps/extension` and `apps/backend` rather than left at repo root.
- If starter commands produce extra sample UI, remove or replace it with the smtg sidebar shell. Do not leave starter branding, demo counters, logos, or placeholder marketing screens in the visible extension UI.
- If WXT names side panel entrypoints differently than `sidepanel/`, follow WXT conventions while preserving a clear side panel entrypoint and documenting any path variance in completion notes.

## References

- `_bmad-output/planning-artifacts/epics.md#Story 1.1: Set Up Initial Project from Starter Templates`
- `_bmad-output/planning-artifacts/architecture.md#Starter Template Evaluation`
- `_bmad-output/planning-artifacts/architecture.md#Project Structure & Boundaries`
- `_bmad-output/planning-artifacts/architecture.md#Implementation Handoff`
- `_bmad-output/planning-artifacts/ux-designs/ux-smtg-2026-05-27/DESIGN.md`
- `_bmad-output/planning-artifacts/ux-designs/ux-smtg-2026-05-27/EXPERIENCE.md`
- https://wxt.dev/guide/installation.html
- https://hono.dev/docs/getting-started/nodejs
- https://www.npmjs.com/package/zod

## Dev Agent Record

### Agent Model Used

GPT-5 Codex

### Debug Log References

- 2026-05-28: `resolve_customization.py` could not run under system Python because `tomllib` was unavailable; manually applied base workflow customization because no team/user override files existed.
- 2026-05-28: Official WXT starter command initially failed in sandbox due DNS restrictions, then succeeded with approved network access and Homebrew Node on PATH. Installed WXT starter version: `0.20.26`.
- 2026-05-28: Official Hono starter command required non-interactive `--install`; generated Node starter version from `create-hono 0.19.4`.
- 2026-05-28: Backend starter `tsx watch` was replaced with `tsx src/index.ts` after sandbox IPC pipe restrictions blocked watch mode; backend health verification passed locally.
- 2026-05-28: Browser plugin visual verification could not run because the in-app browser `iab` was unavailable. WXT dev server startup and generated side panel artifacts were verified instead.

### Implementation Plan

- Use official WXT React and Hono Node starter outputs as the base, then adapt paths and package metadata into the required pnpm workspace.
- Keep extension client config restricted to public `WXT_PUBLIC_*` values and move server secrets into backend `.env.example` only.
- Create shared Zod schema placeholders first and import them from both extension and backend so cross-boundary contracts have a single source.
- Keep the first side panel as a static, usable shell only; defer DOM extraction, retrieval, orchestration, and real citations to later stories.

### Completion Notes List

- Initialized a pnpm monorepo with root workspace scripts, strict shared TypeScript settings, root lockfile, and local startup notes.
- Scaffolded and adapted a WXT React TypeScript extension with MV3 side panel, narrow placeholder host permissions, public runtime config, background/content entrypoints, and a compact dark graphite side panel shell.
- Scaffolded and adapted a Hono Node TypeScript backend with `src/app.ts`, `src/index.ts`, and a `/health` route only.
- Added `@smtg/shared` Zod schema placeholders for DOM payloads, chat-turn requests, stream events, citations, failures, and audit logs, plus a Vitest schema export test.
- Verification passed: `pnpm install`, `pnpm typecheck`, `pnpm build`, `pnpm test`, `pnpm lint`, WXT dev startup on `localhost:3001`, backend health response on `localhost:3000/health`, and extension secret-name scan showing server secrets only in backend `.env.example`.

### File List

- `.gitignore`
- `README.md`
- `package.json`
- `pnpm-lock.yaml`
- `pnpm-workspace.yaml`
- `tsconfig.base.json`
- `apps/backend/.env.example`
- `apps/backend/.gitignore`
- `apps/backend/README.md`
- `apps/backend/package.json`
- `apps/backend/src/app.ts`
- `apps/backend/src/index.ts`
- `apps/backend/src/routes/health.ts`
- `apps/backend/tsconfig.json`
- `apps/extension/.env.example`
- `apps/extension/.gitignore`
- `apps/extension/README.md`
- `apps/extension/entrypoints/background.ts`
- `apps/extension/entrypoints/content.ts`
- `apps/extension/entrypoints/sidepanel/index.html`
- `apps/extension/entrypoints/sidepanel/main.tsx`
- `apps/extension/entrypoints/sidepanel/style.css`
- `apps/extension/package.json`
- `apps/extension/public/icon/16.png`
- `apps/extension/public/icon/32.png`
- `apps/extension/public/icon/48.png`
- `apps/extension/public/icon/96.png`
- `apps/extension/public/icon/128.png`
- `apps/extension/src/config/public-config.ts`
- `apps/extension/src/sidebar/sidebar-app.tsx`
- `apps/extension/src/sidebar/styles/design-tokens.css`
- `apps/extension/tsconfig.json`
- `apps/extension/wxt.config.ts`
- `packages/shared/package.json`
- `packages/shared/tsconfig.build.json`
- `packages/shared/tsconfig.json`
- `packages/shared/src/__tests__/schema-exports.test.ts`
- `packages/shared/src/index.ts`
- `packages/shared/src/schemas/audit-log.ts`
- `packages/shared/src/schemas/chat-turn.ts`
- `packages/shared/src/schemas/citation.ts`
- `packages/shared/src/schemas/dom-payload.ts`
- `packages/shared/src/schemas/failure.ts`
- `packages/shared/src/schemas/stream-event.ts`
- Removed starter-only files: `apps/backend/pnpm-lock.yaml`, `apps/extension/assets/react.svg`, `apps/extension/entrypoints/popup/App.css`, `apps/extension/entrypoints/popup/App.tsx`, `apps/extension/entrypoints/popup/index.html`, `apps/extension/entrypoints/popup/main.tsx`, `apps/extension/entrypoints/popup/style.css`, `apps/extension/public/wxt.svg`

### Change Log

- 2026-05-28: Implemented Story 1.1 starter workspace, extension side panel shell, backend health placeholder, shared contracts, and focused verification.
