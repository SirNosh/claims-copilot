# SMTG Claim Copilot

Local MVP for a Chrome extension side panel that answers scoped claim-policy questions from mock policy data.

The workspace has three pieces:

- `apps/extension`: WXT + React Chrome side panel.
- `apps/backend`: Hono API server, OpenRouter orchestration, local policy retrieval.
- `packages/shared`: shared Zod schemas and TypeScript contracts.

## Current MVP

The extension reads the active claim form context, detects a `policy_id`, and sends each chat turn to the backend. The backend gives the LLM one tool:

```txt
retrieve_policy(query, policy_id)
```

The model decides when to call the tool. The system prompt requires the tool for anything related to policy, claims, claim forms, reimbursement, payment, coverage, limits, exclusions, deductibles, rental, towing, repairs, filing, or what should happen on the claim. Pure greetings and pure model/system questions can be answered directly.

The server still enforces the real `policy_id` from the detected form context. The model cannot override it.

## Setup

Install dependencies from the repository root:

```sh
pnpm install
```

If `pnpm` is not available:

```sh
corepack enable
corepack prepare pnpm@10.28.0 --activate
```

Create backend env:

```sh
cp apps/backend/.env.example apps/backend/.env
```

Set `OPENROUTER_API_KEY` in `apps/backend/.env`. The default model is:

```txt
nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free
```

## Run Locally

Start the backend:

```sh
pnpm --filter @smtg/backend dev
```

Backend routes:

- `http://localhost:3000/health`
- `http://localhost:3000/demo-claim`
- `POST http://localhost:3000/api/chat/turn`

Build the extension:

```sh
pnpm --filter @smtg/extension build
```

Load this folder in Chrome at `chrome://extensions` using **Load unpacked**:

```txt
apps/extension/.output/chrome-mv3
```

Then open:

```txt
http://localhost:3000/demo-claim
```

Open the SMTG Claim Copilot side panel and ask a policy question.

## How Retrieval Works

Mock policy data lives in:

```txt
data/mock-policies.json
```

The local retriever:

1. Filters to the active `policy_id`.
2. Tokenizes and lightly expands the model-provided search query.
3. Scores local policy chunks by section, keywords, and text.
4. Returns cited snippets to the LLM.
5. Streams citations and the final answer back to the extension.

The LLM composes the final answer, but citations come only from the local retrieval result.

## Safety Rails

The system prompt tells the model:

- Use `retrieve_policy` for all policy/claim/reimbursement-related questions.
- Answer only from returned snippets after tool use.
- Do not guarantee coverage.
- Do not adjudicate the claim.
- Do not tell the user they should, may, or can file a claim.
- Do not recommend claim form field values.
- Do not invent citations or source text.
- Remind the user that cited policy text should be reviewed before filing or acting.

The backend also keeps small server-side backstops for unsafe answer shapes, such as starting policy answers with hard `yes`/`no` coverage decisions.

## Useful Checks

```sh
pnpm typecheck
pnpm build
pnpm test
pnpm lint
```
