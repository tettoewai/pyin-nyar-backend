# Engineering rules

Applies to every project in this workspace: `pyin-nyar/` (Expo mobile), `pyin-nyar-admin/` (Vite admin), `pyin-nyar-backend/` (NestJS API). This file is the canonical copy; mobile-specific guidance stays in `pyin-nyar/AGENTS.md`.

## R1 — Nothing exists before something consumes it

**Premature** means: a decision made before the evidence that justifies it, which is expensive to undo.

Nothing enters the schema, the module tree, the dependency list, a screen, or the seed data until a shipped path consumes it. "Consumes" means a user-facing code path, or a test that exercises that path.

An import, a DTO, a `TODO`, a mockup, a plan entry, or an empty directory does not consume anything.

The rule applies, in this project, to:

- Prisma models, fields and enum members (`Grade`, `Role`, `Language` axes that no runtime reads)
- Nest modules, services, controllers and DTOs — a `dto/` directory with no controller behind it is not progress
- admin endpoints with no admin UI
- npm dependencies — a router + query + theming stack for a one-button app
- mobile screens and the data they render — hardcoded arrays are design artifacts, not evidence
- demo/seed data — a mockup must never dictate content or schema
- documentation phases and phase timelines

## R2 — Dependency direction

`schema ← API ← UI`. The reverse — mock screen → seed row → schema model — is backwards and is how content gets invented to satisfy a layout.

If a screen needs data the schema does not have, the screen is wrong until proven otherwise.

## R3 — Grandfathering: do not remove

Existing unconsumed work stays where it is and is explicitly **grandfathered**:

- `src/conversation/`, `src/mastery/`, `src/study-plan/`, `src/upload/`, `src/usage-log/` (DTOs only, unregistered in `app.module.ts`)
- schema models with no runtime: `Conversation`, `Message`, `Upload`, `Quiz`, `Question`, `QuizAttempt`, `Answer`, `MasteryScore`, `StudyPlan`, `StudyPlanItem`, `UsageLog`
- admin controllers with no admin app behind them
- hardcoded mobile data and simulated chat

Grandfathered means: **not deleted, not extended.** When a real vertical slice needs one of these, build it properly and let the stub be replaced by the real thing. Removing a stub is a separate, deliberate decision that names what replaces it or why nothing will — never incidental cleanup inside another task.

## R4 — Mocks must announce themselves

Hardcoded arrays, simulated chat, fabricated progress and fake teachers are acceptable as design scaffolding, under two conditions:

1. They are labelled at the definition site — e.g. `// MOCK: replace when GET /v1/subjects/:id returns real lessons`.
2. They never influence schema, seed data, or content decisions.

A plausible fake is worse than an honest empty state, because it reads as finished. An empty state is a signal; a fabricated one is noise.

## R5 — Triage by cost to undo

- **Cheap to undo** — screen layout, mock data, a local helper, a name: decide now, don't agonize.
- **Expensive to undo** — schema shape, public API contract, storage choice, a dependency: wait for evidence.
- **Invariants** — authz checks, PII encryption, input validation, error handling, tests around behaviour: _not_ premature. Do these immediately; they keep options open rather than closing them.

## R6 — Documents are a backlog, not a build order

`docs/PLAN.md` and `docs/FEATURE-SPEC.md` are candidates, not commitments. A phase is started only when its slice is next in the queue, not because the document is ordered that way.

A document that claims something works, or is fixed, must be re-verified against the tree before you rely on it. Docs go stale: `docs/PLAN.md` still lists D19 as a critical boot failure, but `src/email/email.service.ts` has already replaced the injected `Logger` with a field.

## R7 — No CI is linked yet; keep the gate in `build`

No project is linked to Vercel as of 2026-12-02, so `pnpm build` / `npx tsc --noEmit` is the local deploy gate until one is. Do **not** add `.github/workflows/`, GitHub Actions, or a separate lint, typecheck or test stage.

- Once linked, Vercel runs `install` then `build`, nothing else. A check only blocks a deploy if it is inside the `build` script.
- `content:lint` cannot gate a deploy: `curriculum/` is untracked, so Vercel never sees it. Run it locally before a seed or publish.
- The native app is built by EAS, not Vercel. Run `tsc --noEmit` and `expo lint` before merging.

## Review checklist

Paste into the PR description and answer honestly:

1. What consumes this today? Name the route, screen, or test.
2. If nothing does — is it cheap to undo? If not, it should not be in this diff.
3. Does any mock or seed data here influence the schema or the content?
4. Is anything here outside the current vertical slice?
5. Did I extend a grandfathered stub instead of building the real thing?

## What this rule does not say

- It is not against tests, types, validation, error handling, logging, or CI.
- It is not against design documents or planning.
- It is not permission to delete or rewrite existing work.
- It does not demand zero design. It demands _evidence_.
