# Pyin Nyar — Implementation Plan

**Status:** v2.1 · **Created:** 2026-10-30 · **Revised:** 2026-12-01 (testing policy; boot fixes) · **Owner:** TBD
**Scope:** three codebases — `pyin-nyar/` (Expo mobile), `pyin-nyar-backend/` (NestJS API), `pyin-nyar-admin/` (Vite SPA) — from the current commit state to a store launch and a stable post-launch operating mode.

**Product source of truth:** [`FEATURE-SPEC.md`](./FEATURE-SPEC.md). It owns the feature list, the MVP must/should/later split, the user journeys and the success metrics. This plan assigns those features to phases, records what exists in the code, and tracks status. [Appendix E](#appendix-e--feature-traceability-spec--plan) is the mapping table, including every place the two documents disagree.

### How to use this document

- Phases are sequential on the critical path; workstreams inside a phase run in parallel.
- Every task names an owner (`BE`, `MOB`, `ADM`, `CONTENT`, `OPS`) and an acceptance criterion. A task is done when its criterion is demonstrably true in staging — not when the code merges.
- `Est.` is **solo full-time developer-days**, gross. Tasks overlap inside a phase (the mobile slice is built alongside its API, content work runs next to engineering), so per-task estimates sum above the phase duration. The phase figure is the critical path; the sums are the workload.
- Anything marked **⚠ Decision** blocks the phase that depends on it. Each has a recommendation so work is never waiting on an answer.
- Tasks marked **MVP** are the subset that ships first ([§3.3](#33-mvp-definition-minimum-shippable-loop)). Unmarked tasks are v1 or later.
- Scope is closed by default: adding an item means removing one of equal size ([Appendix C](#appendix-c--working-agreements)).

### Relationship to v1.3

This revision replaces v1.3 (1,983 lines, removed from the working tree on 2026-11-16). It re-verifies the repository state, folds in everything that landed since (curriculum importer, demo seed, `/v1` prefix, health alias, multer registration), and renumbers tasks per phase because the Phase 0 set is largely closed. Every product decision from v1.3 is carried forward unchanged. The old file is recoverable with `git show HEAD:docs/PLAN.md`.

---

## Table of contents

1. [Executive summary](#1-executive-summary)
2. [Current state (verified)](#2-current-state-verified)
3. [Definition of production](#3-definition-of-production)
4. [Target architecture](#4-target-architecture)
5. [Data model changes](#5-data-model-changes)
6. [Target API surface](#6-target-api-surface)
7. [AI layer design](#7-ai-layer-design)
8. [Phase 0 — Remaining foundations](#8-phase-0--remaining-foundations)
9. [Phase 1 — Curriculum & onboarding](#9-phase-1--curriculum--onboarding)
10. [Phase 2 — Tutor & Teach Me](#10-phase-2--tutor--teach-me)
11. [Phase 3 — Upload, OCR, homework](#11-phase-3--upload-ocr-homework)
12. [Phase 4 — Quizzes, attempts, grading](#12-phase-4--quizzes-attempts-grading)
13. [Phase 5 — Mastery, weakness, study plans](#13-phase-5--mastery-weakness-study-plans)
14. [Phase 6 — Mobile integration](#14-phase-6--mobile-integration)
15. [Phase 7 — Gamification](#15-phase-7--gamification)
16. [Phase 8 — Admin application](#16-phase-8--admin-application)
17. [Phase 9 — Hardening & compliance](#17-phase-9--hardening--compliance)
18. [Phase 10 — Staging, beta, launch](#18-phase-10--staging-beta-launch)
19. [Security & compliance](#19-security--compliance)
20. [Post-v1 roadmap](#20-post-v1-roadmap)
21. [Quality assurance (no automated tests)](#21-quality-assurance-no-automated-tests)
22. [Observability](#22-observability)
23. [Infrastructure & environments](#23-infrastructure--environments)
24. [Delivery & release engineering](#24-delivery--release-engineering)
25. [Timeline & milestones](#25-timeline--milestones)
26. [Launch checklist](#26-launch-checklist)
27. [Risks & mitigations](#27-risks--mitigations)
28. [Open decisions](#28-open-decisions)

---

## 1. Executive summary

The data model was built for this product; the learning loop was not built at all. Today the repository is a **production-shaped identity + KYC + curriculum-shell API**, a **polished mobile demo** whose data is hardcoded, and an admin app that is still the Vite template.

The loop the product depends on — `content → tutor → practice → assessment → weakness → recommendation → repeat` — has no runtime behind it: no model provider, no conversation service, no upload/OCR, no grading, no mastery computation.

**The plan in one paragraph:** close the small set of remaining correctness and boot blockers, then build four vertical slices in order — **tutor + Teach Me → photo homework → quiz/attempt/grading → mastery** — each shipped end to end (API, mobile screen, manual staging check) against real ingested Grade 12 content before the next starts. Admin, hardening and release engineering are built alongside, not bolted on at the end. Voice, a dedicated English tutor, parents and classrooms are explicitly out of v1.

**What changed since v1.3:** the curriculum importer and a full demo dataset now exist (`prisma/seed/`), the API is served under `/v1` with an unprefixed `/health` alias, JSON bodies are capped at 1 MB, security headers are applied, and multer is registered for a future upload route. The OTP dev-log line is gated (D11) and a production boot with `OTP_DEV_LOG=true` aborts. The email boot regression (D19), the email fallback (D10) and the production env check (D20) are fixed, so the API boots again. CORS and trust proxy, both `.env.example` files and the throttler overrides landed on 2026-12-02. As of 2026-12-01 the project carries **no automated test suite** — all spec files and the Vitest harness were removed and the no-tests rule was written into [Appendix C](#appendix-c--working-agreements). What is left of Phase 0 is small: the deploy gate (no project is linked to Vercel yet, so `pnpm build` is the gate for now; no GitHub Actions, [Appendix C](#appendix-c--working-agreements)) and the mobile `FormData`/SSE transport. The curriculum source changed direction on 2026-12-02: the five GMS bundles in `curriculum/` are **development fixtures** that exist only to exercise the import pipeline, and they are never published. The shipping curriculum is selected later under a licence that permits redistribution ([§2.5](#25-curriculum-corpus), [§9](#9-phase-1--curriculum--onboarding) task 1.0).

**Timeline (solo, full-time, 5 days/week from 2026-11-16):** MVP in ~14 engineering weeks, public listing ~4 weeks later → **~2027-03-19**. Full v1 adds gamification, study plans, admin UI and Physics/Chemistry bodies → ~20 weeks → **~2027-04**. Both land at or after the March matric window; [§25](#25-timeline--milestones) gives a 12-week exam sprint if that window is a hard requirement.

**MVP (default shipping track):** ~67 developer-days — **Myanmar, English, Mathematics**; tutor with streaming, Teach Me, photo homework, quizzes (MCQ / TRUE_FALSE / FILL_BLANK), mastery tree; **no admin app, no gamification, no study plans, no PDF**. Defined in [§3.3](#33-mvp-definition-minimum-shippable-loop).

**Three things most likely to sink the launch** ([§27](#27-risks--mitigations)):

1. **Curriculum source.** The five Grade 12 bundles carry a Ministry copyright notice, so they are kept as **development fixtures** and never published. The shipping corpus is still unchosen: until it lands, content QA and publishing are blocked while pipeline engineering is not. Choosing it is bounded by licence, Grade 12 exam alignment and Burmese coverage (task 1.0).
2. **Burmese and math fidelity.** Handwritten Burmese/English OCR, Burmese tutor quality, and rendering ~1,100 LaTeX blocks are all unproven. Each needs an eval set from week 3 — not a launch-week discovery.
3. **AI unit economics.** Token cost per active student must be measured in Phase 2 and capped by quota before any public launch. Target: ≤ $0.015 per active student-day.

---

## 2. Current state (verified)

Re-verified by reading the repository on 2026-12-02 — not carried over from an earlier snapshot. **All three project trees are clean and the backend boots:** the pending transport, OTP, email and `.env.example` work landed in `1c74122` (backend) and `a016197` (mobile). D8, D9, D14, D15 and D18 are now fixed; D16 remains, deferred to Phase 2/3. The automated test suite was removed on 2026-12-01 by policy — see [Appendix C](#appendix-c--working-agreements). `pyin-nyar-admin` is now under version control with an initial commit, and the mobile placeholder data is labelled `// MOCK:` (R4).

### 2.1 Repository reality

| Project                        | Stack                                                                                                              | Git       | State                                                                                                                                                                                                                                                                                                                           |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------ | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pyin-nyar/`                   | Expo SDK 58, RN 0.88, React 19.3, Expo Router, Gluestack UI, UniWind, React Query, SecureStore, Google Sign-In     | `main`    | Auth/session wired to the API. 8 route files; the content screens render hardcoded arrays, all labelled `// MOCK:`. Dependency bump committed in `a016197`; `tsc --noEmit` and `expo lint` clean (Gluestack warnings only); clean tree.                                                                                         |
| `pyin-nyar-backend/`           | NestJS 12 (ESM), Prisma 7 + PostgreSQL, JWT access/refresh sessions, OTP, Resend, Swagger, pino, throttler, multer | `main`    | Auth, KYC, subject/chapter/lesson, profile, quiz-admin are real. **No automated tests** — the suite was removed on 2026-12-01 by policy. Committed in `1c74122`: multer registration, 1 MB body limit, OTP dev-log gate + production guard, `EmailService` boot fallback, `.env.example` rewrite, CORS/trust proxy. Clean tree. |
| `pyin-nyar-admin/`             | Vite 8, React 19, Tailwind v4, shadcn/Base UI, React Router 8, React Query                                         | `main`    | Placeholder — `App.tsx` renders one button. Initial commit `c6a0917`; **no remote**.                                                                                                                                                                                                                                            |
| `curriculum/` (workspace root) | GMS bundles: markdown + `_meta.json` (TOC, page stats) + page images                                               | untracked | **Development fixture — never published.** Grade 12 only. Myanmar/English/Maths complete; Physics TOC-only; Chemistry pp. 20–40. Read by the seed script via `../curriculum`.                                                                                                                                                   |

There is no root workspace, no shared API types, no Dockerfile, no deployment configuration in any of the three projects, and no CI: no project is linked to Vercel yet (2026-12-02).

### 2.2 What actually works

| Area                                                                                           | Evidence                                             | Assessment                                                                                                                                                                                                                                                   |
| ---------------------------------------------------------------------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| OTP signup, password login, Google login, refresh rotation, logout, logout-all, password reset | `src/auth/*`, `Session`, `OtpChallenge`              | Production-shaped. D1/D2 closed. OTP cooldown 60 s, 5/hour, 5 attempts, 6 digits, peppered hash.                                                                                                                                                             |
| Student KYC submit/read/update + admin review                                                  | `src/student-kyc`, `src/kyc`                         | AES-256-GCM PII columns + HMAC blind index on the document number; admin queue with approve/reject and note.                                                                                                                                                 |
| Subject → Chapter → Lesson admin CRUD + public reads                                           | `src/subject` (6 controllers)                        | Works, soft-delete aware, `order` + `move`/`reorder`, identity `@@unique([grade, code])`.                                                                                                                                                                    |
| Curriculum import + demo seed                                                                  | `prisma/seed/curriculum`, `prisma/seed/demo`         | Idempotent upsert from the GMS **fixture** markdown; `--dry-run` reports coverage; demo dataset fills every screen. Proves the pipeline, not the content.                                                                                                    |
| `content:lint`                                                                                 | `prisma/seed/curriculum/lint.ts`                     | Local pre-publish check: fails on empty image refs, unbalanced `$$`, duplicate headings and bodyless lessons. Against the fixtures: 152 findings (11 / 0 / 64 / 77); exits 1 by design.                                                                      |
| Profile read                                                                                   | `src/profile`                                        | Safe projection, lazy `Profile` row with a P2002 race fallback. No write path.                                                                                                                                                                               |
| Quiz admin list/create                                                                         | `src/quiz`                                           | Partial: no question CRUD, no attempts, no grading.                                                                                                                                                                                                          |
| Health, Swagger, pino logging, throttling, validation envelope                                 | `src/app.controller.ts`, `src/main.ts`, `src/common` | Works on the committed tree. `/` and `/health` are served unprefixed (D18 fixed 2026-12-02) and everything else lives under `/v1`; Swagger at `/api`. Verified live on 2026-12-02: `GET /` and `GET /health` → 200 with the health payload, `GET /v1` → 404. |
| Mobile auth/session                                                                            | `src/lib/api.ts`, `src/hooks/auth.ts`                | Single-flight refresh on 401, session cleared on refresh failure, retries suppressed for 401.                                                                                                                                                                |

### 2.3 What does not exist

| Capability                                                | Status      | Evidence                                                                                                                             |
| --------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Conversation/message runtime                              | **Missing** | `src/conversation/dto` only — no service, controller or registered module                                                            |
| LLM provider, prompts, streaming, token accounting, quota | **Missing** | No AI SDK dependency in `package.json`; the Swagger tag "AI Tutor" is the only trace                                                 |
| File storage, upload endpoint, OCR, job queue             | **Missing** | `Upload` model + `src/upload/dto` only; multer registered globally (10 MB, 1 file) with no route using it; no S3/R2 client, no Redis |
| Quiz generation, questions API, attempts, grading         | **Missing** | Models + DTOs only; `Question.answer` is a bare string, so fill-blank needs `answerSpec`                                             |
| Mastery computation, weakness list                        | **Missing** | `MasteryScore` model + DTOs only                                                                                                     |
| Study plans                                               | **Missing** | Models + DTOs only                                                                                                                   |
| Usage logs / quota                                        | **Missing** | `UsageLog` model + an empty `src/usage-log` directory (no files)                                                                     |
| Feedback and content reporting                            | **Missing** | No model, no route                                                                                                                   |
| Teach Me session state                                    | **Missing** | Not modelled; `Conversation` has no `mode`                                                                                           |
| Onboarding gate                                           | **Missing** | No `onboardedAt`; every user is created `STUDENT`, `language = BILINGUAL`                                                            |
| Account deletion                                          | **Missing** | No `deletedAt` on `User`; no erase job                                                                                               |
| UI string catalogue                                       | **Missing** | Burmese strings are literals inside each screen                                                                                      |
| Gamification persistence                                  | **Missing** | `Profile.dailyGoalXp`/`streakDays` are never written                                                                                 |
| Admin application                                         | **Missing** | Template `App.tsx`; admin **APIs** for KYC, subject, chapter, lesson, quiz do exist                                                  |
| CI, container, deployment config                          | **Missing** | No `.github/` (by rule, R7) and no `Dockerfile`; no project is linked to Vercel yet                                                  |

### 2.4 Defect register

| #   | Severity      | Defect                                                                                                                                                                                                                                                                                                               | Location                             | Status                                                                                                                                                                                                                                                                                                                                                        |
| --- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | Critical      | Class-level `@Public()` made the global `AuthGuard` skip `/auth/me` and `/auth/logout-all`; `user.sub` threw → 500.                                                                                                                                                                                                  | `auth.controller.ts`                 | **Fixed** — method-level `@Public()` only                                                                                                                                                                                                                                                                                                                     |
| D2  | Critical      | `AuthGuard` rethrew every failure as 403, so the mobile client (which refreshes on 401) never recovered an expired session.                                                                                                                                                                                          | `auth.guard.ts`, mobile `lib/api.ts` | **Fixed** — 401 for auth failures, 403 only from `RolesGuard`                                                                                                                                                                                                                                                                                                 |
| D3  | High          | `GET /profile` returned the raw user row including `passwordHash`.                                                                                                                                                                                                                                                   | `profile.service.ts`                 | **Fixed** — projection omits the hash at query level                                                                                                                                                                                                                                                                                                          |
| D4  | High          | KYC preferred subjects resolved by `code` on create and `id` on update.                                                                                                                                                                                                                                              | `student-kyc.service.ts`             | **Fixed** — both paths resolve `id`; DTO field `preferredSubjectIds`                                                                                                                                                                                                                                                                                          |
| D5  | High          | `MasteryScore` uniqueness keyed on a nullable `lessonId` did not dedupe subject/chapter rows.                                                                                                                                                                                                                        | `schema.prisma`                      | **Fixed** — `scopeType`/`scopeId` + migration `20261115154252`                                                                                                                                                                                                                                                                                                |
| D6  | Medium        | Nullable `code`/`grade` let duplicate subjects through.                                                                                                                                                                                                                                                              | `schema.prisma`                      | **Fixed** — NOT NULL + `@@unique([grade, code])`, migration `20261115160000`                                                                                                                                                                                                                                                                                  |
| D7  | Medium        | No `Profile` row at signup or Google login.                                                                                                                                                                                                                                                                          | `auth.service.ts`                    | **Fixed** — nested create + lazy upsert                                                                                                                                                                                                                                                                                                                       |
| D8  | Medium        | No CORS, no versioned prefix, no security headers, no body limit, no trust proxy.                                                                                                                                                                                                                                    | `main.ts`                            | **Fixed (2026-12-02)** — `/v1` prefix, 1 MB JSON limit, security headers, a `CORS_ORIGIN` allowlist (reflects origin outside production) and `TRUST_PROXY` are committed. Compression is deliberately deferred until a shipped route needs it (R1).                                                                                                           |
| D9  | Medium        | Env examples incomplete: backend omits `GOOGLE_*_CLIENT_ID`, `JWT_RESET_SECRET`, `JWT_RESET_TTL`, `KYC_ENCRYPTION_KEY`, `KYC_INDEX_KEY`; mobile `.env.example` omits `EXPO_PUBLIC_API_URL`.                                                                                                                          | env examples                         | **Fixed (2026-12-02)** — backend example now uses `NODE_ENV=development`, port 5432, an empty `GOOGLE_WEB_CLIENT_ID`, and adds `LOG_LEVEL`, `CORS_ORIGIN`, `TRUST_PROXY`; mobile example adds `EXPO_PUBLIC_API_URL` and the `EXPO_PUBLIC_GOOGLE_*` names the code reads. A Zod schema (`src/common/env.validation.ts`) now validates the environment at boot. |
| D10 | Medium        | `EmailService` calls `getOrThrow` in the constructor, so the API cannot boot without `RESEND_API_KEY`.                                                                                                                                                                                                               | `email/email.service.ts`             | **Fixed (committed 2026-12-02)** — `getResend()` and the null-cast were removed; the constructor reads the key with `get`, uses a console transport outside production, and throws in production when the key is absent.                                                                                                                                      |
| D11 | **High**      | `OtpService` logs the plaintext code unconditionally — the `[DEV]` prefix is cosmetic, so codes leak into production logs.                                                                                                                                                                                           | `otp.service.ts:140`                 | **Fixed (committed 2026-12-02)** — logs only when `NODE_ENV === "development"` and `OTP_DEV_LOG === "true"` (read with `get`, so a dev process without the flag does not throw); `ConfigModule.forRoot` aborts boot when `NODE_ENV === "production"` and `OTP_DEV_LOG === "true"`.                                                                            |
| D12 | Low           | Stale e2e test asserting `"Hello World!"`.                                                                                                                                                                                                                                                                           | `test/app.e2e-spec.ts`               | **Obsolete** — the test suite (including this spec) was removed by policy on 2026-12-01; no test file remains.                                                                                                                                                                                                                                                |
| D13 | Low           | `RolesGuard` not applied anywhere; `@Roles()` unused.                                                                                                                                                                                                                                                                | `role.guard.ts`                      | **Fixed** — throws 403, registered globally, applied to every `/admin/*` controller                                                                                                                                                                                                                                                                           |
| D14 | Medium        | Global throttler (3/s, 20/10 s, 100/min) has no effective per-route overrides; browsing chapters or starting an SSE stream will hit 429 under normal use.                                                                                                                                                            | `app.module.ts`                      | **Fixed (2026-12-02)** — the overrides were retargeted to the registered `long` name: `auth/otp/request` and chapter move are 5/min. The three public curriculum controllers carry `READ_THROTTLE` (20/s, 120/10 s, 600/min): 60 paced reads returned 60×200 and a 30-request burst returned 20×200 + 10×429. The SSE route does not exist yet.               |
| D15 | Medium        | `Conversation.language` defaults to `EN` while `User.language` defaults to `BILINGUAL`; new conversations would ignore the learner's choice.                                                                                                                                                                         | `schema.prisma`                      | **Fixed (2026-12-02)** — the default is now `BILINGUAL` (`20261202000000_conversation_language_default`); existing rows keep their stored choice.                                                                                                                                                                                                             |
| D16 | Medium        | Mobile `api()` hard-codes `Content-Type: application/json` and always parses `res.json()`, so it cannot send `FormData` (uploads) or consume SSE.                                                                                                                                                                    | mobile `lib/api.ts`                  | **Open**                                                                                                                                                                                                                                                                                                                                                      |
| D17 | Low           | `FEATURE-SPEC.md` links to `./PLAN.md`, which had been deleted from the working tree, leaving every cross-reference dangling.                                                                                                                                                                                        | `docs/`                              | **Fixed by this revision**                                                                                                                                                                                                                                                                                                                                    |
| D18 | Low           | The global prefix excludes only `health`, so `@Get(["", "health"])` registers `/health` and `/v1` — `GET /` 404s although the README and this plan say it returns health.                                                                                                                                            | `main.ts`, `app.controller.ts`       | **Fixed (2026-12-02)** — `/` is excluded from the prefix as well, so the empty controller path serves `GET /`; verified live (`/` and `/health` 200, `/v1` 404).                                                                                                                                                                                              |
| D19 | **Critical**  | `EmailService` injects `Logger` as a constructor parameter (with a default value). Nest cannot resolve it, so `EmailModule` fails to instantiate and **the API cannot boot**.                                                                                                                                        | `email/email.service.ts`             | **Fixed (committed 2026-12-02)** — the injected `Logger` was replaced with a class-scoped `new Logger(EmailService.name)`; `EmailModule` constructs again and the app boots.                                                                                                                                                                                  |
| D20 | High (latent) | The dev-email fallback tests `NODE_ENV === "product"` (never matches `production`), so once D10/D19 are resolved a production process without `RESEND_API_KEY` logs the whole message body — OTP codes and password-reset links included — instead of failing. The thrown message is also misspelled ("porduction"). | `email/email.service.ts`             | **Fixed (committed 2026-12-02)** — the comparison is now `NODE_ENV === "production"`, the misspelling is gone, and the null-cast fallback was removed.                                                                                                                                                                                                        |

### 2.5 Curriculum corpus

Five Grade 12 bundles produced by a GMS extraction pipeline (Surya OCR, plus PDF text for English), each with a markdown transcript, `_meta.json` (table of contents with `page_id` polygons, per-page block stats) and page images. **They are development fixtures, not launch content:** they exercise the importer end to end and are replaced before Phase 1 publishing (task 1.0).

| Subject     | Pages          | Markdown | Words  | Assets | Math               | Completeness                             |
| ----------- | -------------- | -------- | ------ | ------ | ------------------ | ---------------------------------------- |
| Myanmar     | 155            | 726 KB   | ~18.6k | 16     | 0                  | Full body                                |
| English     | 151            | 311 KB   | ~48.5k | 101    | 0                  | Full — 12 units, 4 reviews, 4 poems      |
| Mathematics | 220            | 289 KB   | ~51.9k | 194    | ~1,034 `$$` blocks | Full — 11 chapters                       |
| Physics     | 6 of 249       | 10 KB    | ~950   | 1      | 0                  | **TOC only** — 13 chapters, no bodies    |
| Chemistry   | 21 (pp. 20–40) | 52 KB    | ~7.7k  | 16     | ~71 `$$` blocks    | **Partial** — starts §1.5, ends mid-§2.3 |

Findings that shape the work:

1. **Physics is not content.** Its markdown is front matter plus the contents table; the body is absent. Use the TOC as the outline and author or re-extract bodies.
2. **Chemistry is incomplete**, and its exercise groups (`Q 1 to Q 4`) are promoted to headings.
3. **Eleven empty image references** (9 Chemistry, 1 Maths, 1 English) — the importer must reject or placeholder them, never emit dead links.
4. **No page markers in markdown** — page ranges must be reconstructed from `meta.table_of_contents[].page_id` and heading order, then stored for citations.
5. **Heading noise is heavy** — English repeats `# UNIT n`; Maths turns `#### Example` and `#### Solution` into headings. Naive splitting yields hundreds of fake lessons.
6. **Math fidelity is load-bearing** — ~1,100 display equations must survive import _and_ render on device, or the most valuable subject is unusable.
7. **These bundles are development fixtures, not launch content** (`D-CURRICULUM`). Page 0 of the Myanmar bundle states that copyright belongs to the Basic Education Curriculum and Textbook Committee, and the Maths cover repeats it; a `grep` for "copyright" finds nothing because the notice is in Burmese. The bundles are therefore used to exercise the importer and are **never published**. Only the shipping corpus, selected later, needs a redistribution licence, Grade 12 exam alignment and Burmese coverage — see [§9](#9-phase-1--curriculum--onboarding) task 1.0.

The importer already reads this corpus and upserts `Subject → Chapter → Lesson`, but it does **not** model provenance (source document, licence, page range), assets, or publish state — see [§5.3](#53-new-models). Its per-subject strategies in `prisma/seed/curriculum/extract.ts` are keyed on `subject.code`, so a replacement corpus needs new strategies; the shared `markdown.ts` helpers, the catalog and the upsert path survive. Keep GMS-specific parsing inside `prisma/seed/curriculum/` and behind its `ExtractedChapter[]` boundary: the `_meta.json`, page-image and heading conventions must not reach the schema or the API, because the shipping corpus may not have them.

### 2.6 Progress log

**2026-11-15 — Phase 0 correctness.** D1–D7, D12, D13 closed with four new spec files and two migrations (both identity bugs: mastery scope, subject identity). `RolesGuard` registered globally and applied to admin controllers. `@/` path aliases adopted; stale generated-client backup removed.

**2026-11-16 — serving and seeding.**

| Change              | Detail                                                                                                                                                                                                                         | Verification                                               |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------- |
| API prefix          | All routes served under `/v1`; `GET /health` is excluded from the prefix, so it stays at the root; Swagger stays at `/api`.                                                                                                    | `main.ts`; mobile `EXPO_PUBLIC_API_URL` must include `/v1` |
| Health              | One handler answers `/health` and the empty method path, which resolves to `/v1` rather than `/` (D18), with `status, service, version, uptime, database, timestamp`; the DB is checked per request with a non-fatal fallback. | `test/app.e2e-spec.ts`                                     |
| Transport limits    | 1 MB JSON body limit; security headers applied; multer registered (10 MB, single file) ahead of the upload module.                                                                                                             | `main.ts`, `app.module.ts`                                 |
| Curriculum importer | `prisma/seed/curriculum/` parses the GMS bundles and upserts `Subject → Chapter → Lesson`; bodies are written only when extraction produced one; `pnpm db:seed:curriculum --dry-run` prints a coverage report.                 | `pnpm db:seed` twice → stable counts                       |
| Demo seed           | `prisma/seed/demo/` adds users, KYC states, quizzes + question banks, attempts/answers, mastery rows, study plans, uploads with extracted text and usage logs. Skipped when `NODE_ENV=production` unless `SEED_DEMO=true`.     | `prisma/seed/demo.spec.ts`                                 |
| Removed route       | `GET /curriculum` (full tree) deleted — nothing consumed it; the client walks subject → chapter → lesson per screen.                                                                                                           | `git log`                                                  |
| README              | Rewritten to match: scripts, seed behaviour, demo accounts, route table, project structure.                                                                                                                                    | `README.md`                                                |

**2026-11-23 — transport, OTP and config (uncommitted).**

| Change          | Detail                                                                                                                                                                     | Verification              |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| OTP dev logging | `sendOtpEmail` logs the code only when `NODE_ENV === "development"` and `OTP_DEV_LOG === "true"`; every other case goes through Resend. D11's leak is closed.              | `src/auth/otp.service.ts` |
| Transport       | `main.ts` is typed `NestExpressApplication` and caps JSON bodies at 1 MB; `app.module.ts` registers multer (10 MB, one file) ahead of the upload module. Both uncommitted. | `git status`              |
| Env example     | `.env.example` rewritten to list `JWT_RESET_*`, `GOOGLE_*`, `KYC_*` and `OTP_DEV_LOG`; it also introduced the typos recorded in D9.                                        | `.env.example`            |
| Email service   | The constructor now uses `getOrThrow` for `RESEND_API_KEY`; this makes a missing key a boot failure rather than a send failure (D10).                                      | `email/email.service.ts`  |

**2026-11-28 — re-verification.**

| Finding              | Detail                                                                                                                                                                                                     | Verification                           |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| Corpus re-measured   | Page/word/asset counts and `$$` pairs in [§2.5](#25-curriculum-corpus) still hold; the 10 empty `![]()` refs are 9 Chemistry + 1 Maths, not missing files; Physics is 6 of 249 pages over 13 TOC chapters. | `wc`, `_meta.json`, reference scan     |
| Email lazy init      | `EmailService` gained a `getResend()` fallback, but the constructor still calls `getOrThrow` — D10 is only partly closed and D20 (wrong `NODE_ENV` comparison) was introduced.                             | `src/email/email.service.ts`           |
| DI regression        | The injected `Logger` parameter is not resolvable, so `EmailModule` cannot construct; the working tree does not boot (D19).                                                                                | `pnpm vitest run src/email` → 2/2 fail |
| Mobile debug logging | The uncommitted `login.tsx` adds two `console.log` calls around the OTP request; strip them before committing.                                                                                             | `git diff src/app/login.tsx`           |

**2026-12-01 — boot restored; automated tests removed by policy.**

| Change                   | Detail                                                                                                                                                                                                           | Verification                                                 |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Email boot (D19/D10/D20) | `EmailService` no longer injects `Logger`; the constructor reads `RESEND_API_KEY` with `get`, uses a console transport outside production, and throws in production when the key is absent.                      | `src/email/email.service.ts`; boots with an empty key in dev |
| OTP boot guard (D11)     | `sendOtpEmail` reads `OTP_DEV_LOG` with `get` (no throw when unset); `ConfigModule.forRoot` aborts boot when production and `OTP_DEV_LOG=true`.                                                                  | `src/auth/otp.service.ts`, `src/app.module.ts`               |
| Mobile cleanup           | Removed the debug `console.log` calls from `login.tsx`.                                                                                                                                                          | `src/app/login.tsx`                                          |
| Test suite removed       | Deleted 9 `*.spec.ts` files, the `test/` e2e spec, both Vitest configs, the Vitest/Supertest dev dependencies and the `test:*` scripts; dropped `vitest/globals` from `tsconfig`. Policy recorded in Appendix C. | `git status`                                                 |

**2026-12-02 — Phase 0 complete.**

| Change            | Detail                                                                                                                                                                                     | Verification                                 |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------- |
| Commits landed    | Backend `1c74122` (boot restore, transport, OTP gate, email fallback, test-suite removal, `.env.example`); mobile `a016197` (env example, login cleanup). Both pushed to `origin/main`.    | `git --no-pager log --oneline`               |
| D14 throttling    | The two `@Throttle({ default: … })` overrides were invisible to the guard, which only reads registered names. Retargeted to `long` (`auth/otp/request`, chapter move) — 5/min.             | `grep @Throttle src`                         |
| D8 transport      | `main.ts` adds a `CORS_ORIGIN` allowlist (reflects origin in dev, closed in production when unset) and `TRUST_PROXY`; compression deferred (no shipped consumer, R1).                      | `src/main.ts`                                |
| D9 configuration  | Both examples fixed; `src/common/env.validation.ts` (Zod 4.6.7) checks required keys, formats and the production guards in one pass. Boot with three empty keys printed a three-line list. | `node dist/main.js` with empty vars          |
| D18 index route   | `/` is excluded from the global prefix alongside `health`: `/` and `/health` → 200 with the health payload, `/v1` → 404.                                                                   | live `curl`                                  |
| Read throttling   | `READ_THROTTLE` (20/s, 120/10 s, 600/min) on the three public curriculum controllers: 60 paced reads → 60×200; a 30-request burst → 20×200 + 10×429, so abuse is still capped.             | live `curl` run                              |
| Health re-checked | Backend `tsc --noEmit`, `nest build` and `oxlint` pass (4 pre-existing warnings); mobile `tsc --noEmit` and lint pass; admin `pnpm build` passes.                                          | `pnpm exec tsc --noEmit`, `npx tsc --noEmit` |

**2026-12-02 — curriculum source decision.** `D-CURRICULUM` changed from "negotiate permission for the five GMS bundles" to "select an alternative shipping corpus later". The GMS bundles are reclassified as **development fixtures**: they exercise the importer, they are never published, and no schema, API or screen shape may be justified by their quirks. This unblocks the pipeline — only publishing waits on the decision — but the shipping corpus still needs written licence evidence, Grade 12 exam alignment, Burmese coverage and a clean structured source. That verification is Phase 1 task 1.0, time-boxed to five days and run in parallel.

**2026-12-02 — `content:lint` and doc reconciliation.**

| Change          | Detail                                                                                                                                                                                                                                    | Verification                        |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| `content:lint`  | New `prisma/seed/curriculum/lint.ts` + `pnpm content:lint` script. Checks empty image refs, unbalanced `$$`, duplicate headings at the same level, and lessons with no body; `--report` lists findings, `--subject=CODE` narrows the run. | `pnpm content:lint --report`        |
| Baseline        | Against the GMS fixtures: 11 empty image refs, 0 unbalanced `$$`, 64 duplicate headings, 77 bodyless lessons (152 findings; exit 1). Appendix D now records the measured numbers.                                                         | `pnpm content:lint --report`        |
| Corpus reality  | Myanmar is not complete: the importer recovers 30 lessons and only 15 with a body (the plan previously implied full body). Physics 60/60 and English 2 bodyless; Maths 43/43.                                                             | `pnpm db:seed:curriculum --dry-run` |
| Docs reconciled | `PLAN.md` §2.1 (admin git status, mobile route count/`// MOCK:`), Appendix B/C/D and §8 now match the tree; no project is linked to Vercel, so `pnpm build` is the local gate.                                                            | this revision                       |

**Next up:** Phase 1 tasks 1.6 and 1.7 (publish state + curriculum reads) so the mobile lesson reader can consume real content; task 1.2 is done. Task 1.0 (shipping corpus) runs in parallel and still gates publishing. D16 stays deferred to Phase 2/3.

---

## 3. Definition of production

### 3.1 Release gates

All must be true to call a build "production".

| Gate                 | Threshold                                                                                                                           | Verified by                        |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| Core loop E2E        | Onboarding → lesson → tutor → quiz → mastery update, all on real content                                                            | Scripted staging run + device test |
| Auth correctness     | 401 on missing/expired token, single-flight refresh, logout everywhere                                                              | Scripted staging run + device test |
| No PII leak          | No `passwordHash`, `docNumber`, `guardianPhone` in any client payload                                                               | Manual payload review + admin QA   |
| Content completeness | Every launch subject publishes a chapter/lesson tree with no empty lessons; maths lessons render equations; zero broken asset links | Content QA + link checker          |
| AI eval              | Manual spot-check of a fixed 120-item question set passes; zero safety failures                                                     | Manual review log                  |
| Performance          | p95 non-AI API < 300 ms; time-to-first-token < 2.5 s p50 / 5 s p95; SSE drop rate < 2%                                              | k6 + dashboards                    |
| Reliability          | Crash-free sessions ≥ 99.5%; API 5xx < 1%; 30-day uptime ≥ 99.5%                                                                    | Sentry + uptime monitor            |
| Cost                 | Blended AI cost ≤ $0.015 per active student-day at beta usage                                                                       | Usage dashboard                    |
| Security             | No high/critical from dependency or secret scanning; ASVS L1 checklist for v1                                                       | Security review                    |
| Legal                | Privacy policy, terms, AI disclosure, deletion path, content licence signed off                                                     | Counsel review                     |
| Store                | Both stores approved with correct age rating and privacy labels                                                                     | App Store Connect / Play Console   |
| Operability          | Runbooks, dashboards, alerts, rehearsed rollback                                                                                    | Ops review                         |

### 3.2 Explicit non-goals for v1

Voice tutor, dedicated English speaking mode, parent dashboard, teacher/classroom tools, PDF course generation, mind maps, offline lesson packs, payments/subscriptions, a web app, UI languages beyond Burmese/English, push notifications beyond streak reminders (v1.1), Grades 10–11, Biology, and verbatim redistribution of textbook text without written permission.

### 3.3 MVP definition (minimum shippable loop)

§3.1 and §3.2 describe **v1**: the full loop for five subjects plus admin and hardening. **MVP is the default shipping track** — the smallest release that proves the loop with real content, on a store-installable build, at a cost that survives measurement. Anything not marked in scope here is v1.1 or later. Where this section and §3.1 disagree, this section wins for MVP.

**MVP in one sentence:** a Grade 12 student installs the app, onboards, opens a lesson in one of three subjects, gets a streamed, lesson-grounded explanation, works through a Teach Me session, photographs an exercise and gets a hint-first walkthrough, takes a generated quiz, sees mastery move, and can delete their account.

| Area            | MVP                                                                                           | Deferred                                                            |
| --------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Content         | Three subjects from the **shipping corpus**; GMS fixtures never ship                          | Physics/Chemistry bodies, Grades 10–11, Biology                     |
| Curriculum      | Import CLI + idempotent seed; published-only reads; markdown, image and LaTeX rendering       | Admin curriculum authoring UI                                       |
| Tutor           | Chat with SSE streaming, lesson scope, quotas, feedback/report, "explain more simply"         | Translate, dedicated English mode, voice                            |
| Guided learning | Teach Me state machine (Socratic + step-by-step)                                              | Revision style                                                      |
| Homework        | Photo → OCR → hint ladder; **pasted text** accepted                                           | PDF ingestion                                                       |
| Quizzes         | MCQ, TRUE_FALSE, FILL_BLANK; server grading; explanations; attempt history                    | SHORT_ANSWER rubric grading, matching, step-by-step, daily practice |
| Progress        | Mastery tree, weakness list, lesson-completion events                                         | Study plans, streaks, XP, badges                                    |
| Admin           | **None** — content via CLI, KYC optional per `D-KYC`                                          | Full admin app                                                      |
| Mobile          | Real data on every screen, loading/empty/error/offline states, internal builds                | Full a11y/perf budget, deep links beyond lesson and tutor           |
| Hardening       | Privacy policy, terms, AI disclosure, account deletion, rate limits, managed secrets, backups | Pen test, ASVS review, staged rollout, load test                    |
| Metrics         | Funnel, attempts, accuracy, mastery movement                                                  | Assessment-to-assessment improvement                                |

**How to read the estimates:** each column is gross work, not critical path — the mobile slice is built alongside its API and content work runs in parallel, so the task estimates inside a phase sum above the phase duration in this table. Multiply by ~1.5 for part-time; divide by ~1.8 for two developers plus content help.

**Scope by phase** — the MVP subset and what each phase gives up:

| Phase                       | Full v1   | MVP                    | Cut                                                                                  |
| --------------------------- | --------- | ---------------------- | ------------------------------------------------------------------------------------ |
| 0 — Remaining foundations   | 5 d       | **3 d**                | Only D14, D9/D10, D8 remainder, deploy gate (D11's gate landed; boot assertion open) |
| 1 — Curriculum + onboarding | 10 d      | **8 d**                | Physics/Chemistry authoring                                                          |
| 2 — Tutor + Teach Me        | 15 d      | **13 d**               | `translate`                                                                          |
| 3 — Upload + OCR + homework | 10 d      | **8 d**                | PDF, multi-page batches                                                              |
| 4 — Quizzes + grading       | 12 d      | **9 d**                | Short-answer grading, daily practice                                                 |
| 5 — Mastery                 | 9 d       | **4 d**                | Study plans; tree + weaknesses only                                                  |
| 6 — Mobile integration      | 10 d      | **8 d**                | Full a11y/perf budget                                                                |
| 7 — Gamification            | 6 d       | **0**                  | Whole phase                                                                          |
| 8 — Admin app               | 12 d      | **0**                  | Whole phase                                                                          |
| 9 — Hardening               | 12 d      | **6 d**                | Pen test, ASVS review, load test                                                     |
| 10 — Staging/launch         | 12 d      | **8 d**                | Staged rollout, launch comms                                                         |
| **Total**                   | ~20 weeks | **≈67 developer-days** | ~14 weeks solo; ~9–10 weeks with two developers plus a content editor                |

Store review and the beta soak are calendar time that scope cannot compress: expect ~4 weeks after the last engineering day.

**MVP exit criteria**

1. One scripted device run end to end: onboarding → lesson → tutor → Teach Me → photo homework → quiz → mastery movement, on real ingested content.
2. Closed beta of 20–50 Grade 12 students on TestFlight + Play internal for two weeks, crash-free sessions ≥ 99.5%.
3. Blended AI cost ≤ $0.015 per active student-day; quotas enforced and remaining usage visible before the limit is hit.
4. Licence recorded for the three shipped subjects; no `REFERENCE_ONLY` passage served verbatim (verified by a scripted request check on the student payload).
5. Privacy policy, terms, AI disclosure, and a working account deletion path (rows **and** objects gone).
6. Build green (typecheck and lint wired into the `build` script; Vercel once linked); one rollback rehearsed.

**MVP decisions that close the spec gaps** ([Appendix E.6](#e6-mvp-cut-decisions)): pasted text satisfies the spec's "PDF/text" must-have; flashcards and saved notes are v1.1/v1.2; a Burmese/English string catalogue covers onboarding and navigation only; question types are MCQ/TRUE_FALSE/FILL_BLANK (`FEATURE-SPEC.md` §4.5 is annotated to match); learning metrics start with funnel, attempts, accuracy and mastery movement.

**MVP's dominant risk:** content, not code. The pipeline, screens and onboarding can be built now against the fixture, so engineering no longer waits on `D-CURRICULUM`; what waits is _publishing_. The residual risk is that the shipping corpus arrives too late, cannot be licensed for redistribution, or cannot be aligned to the Grade 12 exam — in which case the content track becomes 10–15 authoring days on the critical path. Do not let the fixture harden into the product: nothing imported from it is published, and no schema or API shape is justified by its quirks.

---

## 4. Target architecture

```
┌──────────────────────────────┐        ┌─────────────────────────────┐
│  Mobile (Expo SDK 58)        │        │  Admin (Vite SPA)           │
│  Expo Router · React Query   │        │  React Router · React Query │
│  SecureStore · SSE client    │        │  shadcn/Base UI             │
└──────────────┬───────────────┘        └──────────────┬──────────────┘
               │ HTTPS /v1 (JSON + SSE)                │ HTTPS /v1/admin
               ▼                                       ▼
        ┌──────────────────────────────────────────────────────┐
        │  NestJS API (stateless, horizontal)                  │
        │  AuthGuard → RolesGuard → Throttler → Validation     │
        │  auth profile content curriculum conversation        │
        │  upload quiz mastery study-plan progress admin       │
        └───┬───────────┬──────────────┬──────────────┬────────┘
            │           │              │              │
      ┌─────▼─────┐ ┌───▼────┐  ┌──────▼──────┐ ┌─────▼─────┐
      │ PostgreSQL│ │ Redis  │  │ Object store│ │ LLM APIs  │
      │ Prisma    │ │ quota  │  │ R2 (media)  │ │ provider  │
      │           │ │ queue  │  │             │ │ adapters  │
      └───────────┘ └────────┘  └─────────────┘ └───────────┘
```

Principles:

- **One deployment, stateless API.** Scale horizontally behind a load balancer; never hold session state in memory.
- **Redis is the only new infrastructure dependency in MVP** — quota counters and the OCR job queue. If Redis is delayed, quotas fall back to `UsageLog` aggregates (slower, still correct).
- **Deterministic code owns truth; the LLM owns language.** Grading, mastery, quotas and plan validation are code. The model explains, generates and rephrases.
- **Per-screen fetches, no full-tree endpoint.** `subjects → chapters → lesson` keeps payloads small on 3G and lets each screen cache independently.
- **The AI layer is a module, not a service call.** Providers sit behind one interface so a model swap is a config change.

---

## 5. Data model changes

Every migration follows **expand → migrate → contract**; never drop a column in the release that stops writing it.

### 5.1 New enums

```prisma
enum TutorMode    { CHAT TEACH_ME HOMEWORK }        // ENGLISH reserved, not exposed
enum MessageStatus{ COMPLETE PARTIAL FAILED }
enum UploadStatus { PENDING UPLOADED PROCESSING READY FAILED }
enum QuizSource   { LESSON UPLOAD WEAKNESS DAILY_PRACTICE ADMIN }
enum ContentFormat{ MARKDOWN MARKDOWN_LATEX }
enum AssetKind    { IMAGE DIAGRAM FIGURE TABLE }
enum ImportStatus { DRAFT PARSED NEEDS_REVIEW PUBLISHED FAILED }
enum SourceLicense{ OWNED LICENSED PERMISSION_GRANTED REFERENCE_ONLY }
enum ReportStatus { OPEN TRIAGED RESOLVED DISMISSED }
```

`MasteryScope`, `QuestionType`, `Difficulty`, `AttemptStatus`, `UploadType` and `StudyPlanStatus` already exist. `AchievementCode` is deferred with Phase 7.

### 5.2 Model changes

| Model           | Change                                                                                                                                                                                                                           | Why                                                                                                                                                        |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `User`          | `onboardedAt DateTime?`, `timezone String @default("Asia/Yangon")`, `deletedAt DateTime?`                                                                                                                                        | Onboarding gate; streak day boundaries; account deletion                                                                                                   |
| `Profile`       | `learnerLevel Difficulty @default(EASY)`, `weeklyGoalMinutes Int @default(0)`                                                                                                                                                    | Adaptive difficulty seed; goals                                                                                                                            |
| `Conversation`  | `mode TutorMode @default(CHAT)`, `uploadId String?`, `lastMessageAt DateTime?`, `summary String?`                                                                                                                                | Teach Me and homework are conversation modes, not new tables; `summary` bounds context growth. D15: default `language` from the user at creation, not `EN` |
| `Message`       | `status MessageStatus @default(COMPLETE)`, `promptVersion String?`, `latencyMs Int?`, `feedback String?`, `clientId String?`, `@@unique([conversationId, clientId])`                                                             | Idempotent retries, eval traceability, quality signal                                                                                                      |
| `Upload`        | `status UploadStatus @default(PENDING)`, `storageKey String`, `ocrProvider String?`, `ocrError String?`, `pageCount Int?`, `deletedAt DateTime?`                                                                                 | Real upload lifecycle instead of a bare `url`                                                                                                              |
| `Quiz`          | `source QuizSource @default(LESSON)`, `promptVersion String?`, `generationMeta Json?`                                                                                                                                            | Provenance and reproducibility                                                                                                                             |
| `Question`      | `answerSpec Json?`, `rubric String?`, `@@index([quizId, type])`                                                                                                                                                                  | Fill-blank needs an accepted-answer list; short answer needs a rubric                                                                                      |
| `MasteryScore`  | `lastCorrectAt DateTime?`                                                                                                                                                                                                        | Recency weighting and weakness ranking                                                                                                                     |
| `StudyPlan`     | `generatedFrom Json?`, `targetExam String?`                                                                                                                                                                                      | Reproducible plans                                                                                                                                         |
| `StudyPlanItem` | `reason String?`, `estimatedMinutes Int?`                                                                                                                                                                                        | Say _why_ an item is in the plan                                                                                                                           |
| `UsageLog`      | `costUsd Decimal? @db.Decimal(10,6)`, `provider String?`, `@@index([userId, action, createdAt])`                                                                                                                                 | Quota queries and cost dashboards                                                                                                                          |
| `Subject`       | `curriculumVersion String?`, `sourceDocumentId String?`                                                                                                                                                                          | Link content to its provenance                                                                                                                             |
| `Chapter`       | `pageStart Int?`, `pageEnd Int?`, `sourceRef String?`                                                                                                                                                                            | Page citations                                                                                                                                             |
| `Lesson`        | `sourceDocumentId String?`, `contentFormat ContentFormat @default(MARKDOWN)`, `pageStart/pageEnd Int?`, `objectives String[]`, `estimatedMinutes Int?`, `checksum String?`, `publishedAt DateTime?`, `contentEditedAt DateTime?` | Import provenance, math rendering, citation ranges, publish control, drift detection                                                                       |
| `Session`       | `lastUsedAt DateTime?`, `revokedReason String?`                                                                                                                                                                                  | Refresh reuse detection, support                                                                                                                           |

### 5.3 New models

| Model                             | Key fields                                                                                                          | Purpose                                                     |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `SourceDocument`                  | `subjectId, grade, title, edition, language, publisher, license SourceLicense, checksum, pageCount, importStatus`   | One row per ingested bundle; the licence gate lives here    |
| `LessonAsset`                     | `lessonId, kind AssetKind, storageKey, alt, page, width, height, checksum`                                          | Figure provenance and CDN delivery (~330 files)             |
| `TeachSession`                    | `userId, conversationId, lessonId, style, step, attempts, hintsUsed, completedAt`                                   | Teach Me state machine; one active session per conversation |
| `ContentReport`                   | `userId, messageId?, questionId?, reason, note, status ReportStatus, reviewedById?, reviewedAt`                     | Answer reporting (spec §10)                                 |
| `LessonCompletion`                | `userId, lessonId, completedAt`, `@@unique([userId, lessonId])`                                                     | Learning history and the mastery feed                       |
| `DailyActivity`                   | `userId, date @db.Date, minutes, xp, lessonsCompleted, questionsAnswered, correctCount`, `@@unique([userId, date])` | Progress charts without scanning `UsageLog`                 |
| `ContentChunk`                    | `lessonId, order, heading, body, pageStart, pageEnd`, reserved `embedding vector(1536)?`                            | Chunking now; pgvector retrieval is a v1.1 upgrade          |
| `Achievement` / `UserAchievement` | `code, title, description` / `userId, code, unlockedAt`                                                             | Phase 7 only — do not create until then                     |

**Not modelled, deliberately:** a `Tutor` or `Teacher` table. The app's "teacher chat" screens are hardcoded personas; the product's tutor is an AI, and real teacher/classroom support is v1.4+.

### 5.4 Migration plan

| #   | Migration                      | Contents                                                                                                                                           |
| --- | ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| m1  | `tutor_modes_and_message_meta` | New enums; `Conversation.mode/uploadId/summary/lastMessageAt`; `Message.status/promptVersion/latencyMs/feedback/clientId` + unique                 |
| m2  | `content_provenance`           | `SourceDocument`, `LessonAsset`, provenance columns on `Subject`/`Chapter`/`Lesson`                                                                |
| m3  | `upload_lifecycle`             | `Upload.status/storageKey/ocr*/pageCount/deletedAt`                                                                                                |
| m4  | `quiz_provenance`              | `Quiz.source/promptVersion/generationMeta`; `Question.answerSpec/rubric`                                                                           |
| m5  | `learner_progress`             | `LessonCompletion`, `DailyActivity`, `MasteryScore.lastCorrectAt`, `User.onboardedAt/timezone/deletedAt`, `Profile.learnerLevel/weeklyGoalMinutes` |
| m6  | `teach_and_reports`            | `TeachSession`, `ContentReport`, `ReportStatus`                                                                                                    |
| m7  | `usage_cost`                   | `UsageLog.costUsd/provider` + index                                                                                                                |

Backfill rules: `deletedAt`/`onboardedAt` stay null (demo users are treated as onboarded by the demo seed), `contentFormat` defaults to `MARKDOWN`, seeded uploads become `READY`, seeded system quizzes become `source = ADMIN`. All migrations are additive, so each is reversible by dropping the new columns.

---

## 6. Target API surface

All routes are under `/v1` except `/` and `/health`, which stay outside the prefix and both return the health payload. Every response uses the existing envelope `{ success, message, data }`. **No route accepts `userId` in a body or path** — identity comes from the access token.

**Status legend:** ✅ exists · 🔧 exists, needs changes · 🔨 to build · ⏭ deferred beyond MVP.

### 6.1 Auth & account

| Method | Path                                                                   | Status | Notes                              |
| ------ | ---------------------------------------------------------------------- | ------ | ---------------------------------- |
| POST   | `/auth/otp/request` · `/auth/sign-up` · `/auth/login` · `/auth/google` | ✅     | Throttled; creates `Profile`       |
| POST   | `/auth/refresh` · `/auth/logout`                                       | ✅     | Rotating; add reuse detection (m1) |
| GET    | `/auth/me` · POST `/auth/logout-all`                                   | ✅     | Guarded                            |
| POST   | `/auth/reset-password/verify` · `/auth/reset-password/confirm`         | ✅     |                                    |
| PATCH  | `/auth/password`                                                       | 🔨     | Requires the current password      |
| DELETE | `/auth/account`                                                        | 🔨     | Soft delete + erase job            |

### 6.2 Profile & onboarding

| Method | Path                      | Status | Notes                                                                                           |
| ------ | ------------------------- | ------ | ----------------------------------------------------------------------------------------------- |
| GET    | `/profile`                | ✅     | Safe projection                                                                                 |
| PATCH  | `/profile`                | 🔨     | `name, avatarUrl, language, grade, targetExam, studyGoal, learnerLevel, weeklyGoalMinutes`      |
| POST   | `/onboarding`             | 🔨     | Atomic: grade + language + preferred subject ids + exam target + daily goal; sets `onboardedAt` |
| GET    | `/progress/summary`       | 🔨     | XP, streak, weekly minutes, mastery headline                                                    |
| GET    | `/progress/daily?from&to` | ⏭      | v1.1 (Phase 7)                                                                                  |

### 6.3 Curriculum

| Method | Path                                  | Status | Notes                                                                                                             |
| ------ | ------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------- |
| GET    | `/subject`                            | 🔧     | Add a `grade` filter, pagination and a 5-minute cache; keep the existing path                                     |
| GET    | `/subject/:id/chapter`                | ✅     | Ordered, soft-delete aware                                                                                        |
| GET    | `/chapter/:id`                        | ✅     | Lessons are metadata only                                                                                         |
| GET    | `/chapter/:id/lesson` · `/lesson/:id` | 🔧     | Detail adds `contentFormat`, `assets[]`, `pageStart/pageEnd`, breadcrumbs; content only when `publishedAt` is set |
| POST   | `/lesson/:id/complete`                | 🔨     | Idempotent upsert into `LessonCompletion`                                                                         |
| GET    | `/subject/:id/coverage`               | 🔨     | Published vs total per chapter — lets the UI say "coming soon" honestly                                           |

There is deliberately **no full-tree endpoint**; the removed `GET /curriculum` stays removed unless a real offline-first requirement appears.

### 6.4 Tutor & Teach Me

| Method         | Path                           | Status | Notes                                                                                                    |
| -------------- | ------------------------------ | ------ | -------------------------------------------------------------------------------------------------------- |
| POST           | `/conversations`               | 🔨     | `{ title?, subjectId?, chapterId?, lessonId?, language?, mode }`; language defaults from `User.language` |
| GET            | `/conversations?cursor&limit`  | 🔨     | Cursor pagination, newest first                                                                          |
| GET            | `/conversations/:id`           | 🔨     | Last 50 messages; `?before=` for paging                                                                  |
| PATCH · DELETE | `/conversations/:id`           | 🔨     | Title/language; soft delete                                                                              |
| POST           | `/conversations/:id/messages`  | 🔨     | **SSE**, body `{ content, clientId }`; emits `meta`, `delta`, `done`, `error`                            |
| POST           | `/messages/:id/feedback`       | 🔨     | `{ rating: UP\|DOWN, reason? }`                                                                          |
| POST           | `/messages/:id/report`         | 🔨     | Creates a `ContentReport`                                                                                |
| POST           | `/conversations/:id/simplify`  | 🔨     | Re-answer the last turn at a lower level                                                                 |
| POST           | `/conversations/:id/translate` | ⏭      | v1.1 (cut from MVP)                                                                                      |
| POST           | `/teach-me`                    | 🔨     | `{ lessonId, language }` → `{ conversationId, teachSessionId, firstMessage }`                            |
| GET            | `/teach-me/:id`                | 🔨     | State-machine snapshot (step, attempts, hints)                                                           |
| POST           | `/teach-me/:id/answer`         | 🔨     | `{ answer }` → next step, hint, or correction                                                            |
| POST           | `/teach-me/:id/abandon`        | 🔨     |                                                                                                          |

### 6.5 Uploads & homework

| Method | Path                               | Status | Notes                                                                                                                                                |
| ------ | ---------------------------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| POST   | `/uploads/presign`                 | 🔨     | `{ filename, mimeType, size, type }` → `{ uploadId, url, key, expiresIn }`; validates type/size (replaces the global multer limit — see `D-STORAGE`) |
| POST   | `/uploads/:id/complete`            | 🔨     | Client confirms; enqueues OCR                                                                                                                        |
| GET    | `/uploads/:id`                     | 🔨     | Status + `extractedText` when ready                                                                                                                  |
| POST   | `/uploads/:id/retry`               | 🔨     | Max 3 attempts                                                                                                                                       |
| DELETE | `/uploads/:id`                     | 🔨     | Soft delete + storage cleanup job                                                                                                                    |
| POST   | `/homework`                        | 🔨     | `{ uploadId \| text, language }` → conversation + first hint-first message                                                                           |
| POST   | `/homework/:conversationId/action` | 🔨     | `{ action: HINT\|EXPLAIN\|TEACH_ME\|QUIZ\|SUMMARY }`                                                                                                 |

### 6.6 Quizzes & attempts

| Method     | Path                          | Status | Notes                                                                                                  |
| ---------- | ----------------------------- | ------ | ------------------------------------------------------------------------------------------------------ |
| GET · POST | `/admin/quiz`                 | ✅     | Admin list/create                                                                                      |
| POST       | `/quizzes/generate`           | 🔨     | `{ source, types[], count, difficulty, language }` → sync under 6 questions, otherwise `202` + `jobId` |
| GET        | `/quizzes` · `/quizzes/:id`   | 🔨     | Own + system; questions **without** answers until submit                                               |
| POST       | `/quizzes/:id/attempts`       | 🔨     | Start attempt; returns attempt id + question set                                                       |
| PUT        | `/attempts/:id/answers`       | 🔨     | Single-answer autosave                                                                                 |
| POST       | `/attempts/:id/submit`        | 🔨     | Server grading; score, per-question correctness, explanations                                          |
| GET        | `/attempts` · `/attempts/:id` | 🔨     | History; answers only after submit                                                                     |
| POST       | `/attempts/:id/abandon`       | 🔨     |                                                                                                        |
| GET        | `/practice/daily`             | ⏭      | v1.1                                                                                                   |

### 6.7 Mastery & study plans

| Method           | Path                                | Status | Notes                                    |
| ---------------- | ----------------------------------- | ------ | ---------------------------------------- |
| GET              | `/mastery`                          | 🔨     | Tree: subject → chapter → lesson         |
| GET              | `/mastery/weaknesses?threshold=0.6` | 🔨     | Ranked, with attempt counts              |
| GET              | `/mastery/subjects/:id`             | 🔨     | Per-chapter breakdown                    |
| POST             | `/mastery/recompute`                | 🔨     | Idempotent rebuild from `Answer` history |
| `/study-plans/*` | —                                   | ⏭      | v1.1; models and DTOs already exist      |

### 6.8 Health & meta

`GET /health` (outside `/v1`) and `GET /v1` return `{ status, service, version, uptime, database, timestamp }`; Swagger at `/api`.

### 6.9 Admin

Existing: `/admin/subject`, `/admin/chapter`, `/admin/lesson` (CRUD, reorder, restore), `/admin/quiz` (list/create), `/admin/kyc` (queue, detail, status). To build: `/admin/reports` (triage), `/admin/coverage` (publish gaps), `/admin/users` (status, deletion requests), `/admin/usage` (cost and quota), `/admin/audit`. All require `@Roles("ADMIN")`; destructive actions write an audit row.

---

## 7. AI layer design

### 7.1 Module layout

```
src/ai/
  ai.module.ts
  llm/        llm.types.ts, llm.service.ts, providers/{openai-compatible,anthropic}.provider.ts
  prompts/    registry.ts, tutor.system.ts, teach-me.system.ts,
              homework.system.ts, quiz.generate.ts, quiz.grade.ts, summary.ts
  context/    context-builder.service.ts, curriculum-context.service.ts,
              mastery-context.service.ts, source-citation.service.ts
  content/    content-grounding.service.ts, math-normalizer.ts
  safety/     moderation.service.ts, redaction.service.ts
  quota/      quota.service.ts
```

### 7.2 Provider interface

```ts
export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface LlmOptions {
  model?: string;
  temperature?: number;
  maxOutputTokens?: number;
  jsonSchema?: object; // structured output for quiz generation
  signal?: AbortSignal;
}

export interface LlmDelta {
  type: "text";
  text: string;
}

export interface LlmResult {
  text: string;
  model: string;
  promptTokens: number;
  completionTokens: number;
  finishReason: "stop" | "length" | "error";
}

export interface LlmProvider {
  readonly name: string;
  stream(messages: ChatMessage[], opts: LlmOptions): AsyncIterable<LlmDelta>;
  complete(messages: ChatMessage[], opts: LlmOptions): Promise<LlmResult>;
}
```

`LlmService` owns: model routing (small model for titles, classification and summaries; tutor model for teaching), one retry on 429/5xx with jitter, hard timeouts (30 s idle, 90 s total), a `UsageLog` write for **every** call including failures, and never logging prompt bodies at `info`.

### 7.3 Prompt policy

| Concern          | Rule                                                                                                                                                               |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Language         | `MY` → Burmese explanation with English technical terms in parentheses. `EN` → English only. `BILINGUAL` → Burmese explanation plus an English term glossary.      |
| Curriculum scope | With a `lessonId`, inject the lesson body and instruct: teach only within this lesson; if the question is outside it, say so and name the nearest relevant lesson. |
| Level            | Inject grade and `learnerLevel`; adapt vocabulary and sentence length.                                                                                             |
| Socratic         | In Teach Me, never state the final answer before two attempts; one question per turn; hard cap of 40 words in a check step.                                        |
| Homework         | Hint ladder: conceptual nudge → method → worked step → answer only on explicit "show answer".                                                                      |
| Safety           | Refuse self-harm, sexual content, violence instructions; redirect distress to a trusted adult; no medical/legal advice; never request personal data.               |
| Grounding        | Cite the lesson (and page range) when content exists; state plainly when an answer is general rather than textbook-based. Never invent a citation.                 |
| Persona          | Warm, concise, never condescending. No emoji in Teach Me.                                                                                                          |

Prompts live in code and are versioned (`tutor.system.v3`); every assistant `Message` stores `promptVersion` so a regression is traceable.

### 7.4 Context budget

| Component                     | Budget            |
| ----------------------------- | ----------------- |
| System prompt                 | ~800 tokens       |
| Curriculum excerpt            | ~2,500 tokens     |
| Mastery summary               | ~300 tokens       |
| Last 8 turns                  | ~1,500 tokens     |
| Current message + upload text | ~1,500 tokens     |
| **Input cap**                 | **~6,600 tokens** |

Over budget: drop oldest turns → truncate lesson content at paragraph boundaries → summarise older turns into `Conversation.summary` (cheap model, once per 20 messages).

### 7.5 Streaming contract

```
event: meta   data: {"messageId":"…","conversationId":"…","model":"…"}
event: delta  data: {"text":"Photosynthesis is"}
event: done   data: {"messageId":"…","usage":{"prompt":1234,"completion":210},"finishReason":"stop"}
event: error  data: {"code":"QUOTA_EXCEEDED","message":"…"}
```

Headers: `Content-Type: text/event-stream`, `Cache-Control: no-cache, no-transform`, `X-Accel-Buffering: no`, `Connection: keep-alive`. A `: ping` comment every 15 s. Client abort → provider call aborted, message persisted with `status = PARTIAL`. Idempotency: a retry carrying the same `clientId` returns the stored message instead of re-billing.

Mobile must use the Expo SDK 58 streaming fetch API — **check the versioned docs before coding** (per `AGENTS.md`) — with a non-streaming fallback (`?stream=false`) where `ReadableStream` is unavailable.

### 7.6 Quotas and cost control

| Tier               | Limit (MVP)      |
| ------------------ | ---------------- |
| Tutor messages     | 60/day, 400/week |
| Quiz generations   | 10/day           |
| OCR pages          | 15/day           |
| Max input / output | 8k / 1.2k tokens |

Redis counter `quota:{userId}:{action}:{yyyy-mm-dd}` with TTL to end of day (Asia/Yangon), reconciled nightly into `UsageLog`. On exceed: `429` with `{ code, resetAt }` and a human message in the app. Beta testers get higher limits via a flag.

Cost target to validate in Phase 2: with prompt caching, a 10-turn session on a mid-tier model costs ≈$0.004, so 20 sessions/month/student ≈ $0.08 — the ceiling for any pricing decision.

### 7.7 OCR design

| Option                  | Use                                  | Trade-off                                                    |
| ----------------------- | ------------------------------------ | ------------------------------------------------------------ |
| LLM vision              | Default for photos, especially maths | Best on mixed Burmese/English and diagrams; costlier, slower |
| Cloud Vision / Textract | Bulk printed text                    | Cheaper, weaker on handwriting and equations                 |
| On-device ML Kit        | v1.1 offline fallback                | No server cost; quality risk                                 |

Flow: presign → upload → `complete` → Redis/BullMQ job → download, resize, normalise → vision call with "transcribe faithfully, preserve equations, mark illegible spans" → store `extractedText` + confidence → `READY`/`FAILED`. One page per upload in MVP. Uncertain text is always returned to the student for confirmation before solving.

### 7.8 Quiz generation and grading

- Generation uses JSON-schema structured output, validated with Zod; one retry, then fail visibly rather than storing an invalid quiz.
- The server assigns `order` and `points` (EASY 1, MEDIUM 2, HARD 3). Explanations are generated at creation so submission stays fast and offline-tolerant.
- Grading: `MCQ`/`TRUE_FALSE` exact match on the normalised option id; `FILL_BLANK` trims, lowercases, strips punctuation and applies NFC normalisation (required for Burmese), accepting an array of allowed answers; `SHORT_ANSWER` (v1.1) uses LLM rubric grading and marks `needsReview` below 0.7 confidence without penalising mastery.
- Every generated question must carry a non-empty `answer` and `explanation`; ambiguous items are rejected at validation, not shown to students.

### 7.9 Mastery algorithm

```
On each graded answer:
  key   = (userId, LESSON, lessonId)
  α     = 0.35 for attempts 1–5, 0.20 afterwards
  score = α * correct(0|1) + (1 − α) * previousScore
  attempts += 1
  lastSeen = now
  lastCorrectAt = correct ? now : lastCorrectAt

chapter.score = Σ(lesson.score × lesson.attempts) / Σ(lesson.attempts)
subject.score = Σ(chapter.score × chapter.attempts) / Σ(chapter.attempts)
```

- Under three attempts is shown as **"not enough data"**, never as 0%.
- Weakness = `score < 0.6 AND attempts >= 3`.
- Labels map to the spec's vocabulary: **Learning** (< 0.4), **Developing** (0.4–0.7), **Confident** (> 0.7), always with a "this is an indicator, not a grade" note.
- Recency decay and difficulty adaptation are v1.1. **The LLM never computes mastery** — it explains; code scores.

### 7.10 Study plan generation (v1.1)

Gather weaknesses (max 3), exam date, minutes/day and subject preferences → allocate minutes by weakness severity in code → ask the model only for **ordering and rationale** over a candidate lesson list supplied by code → drop any `lessonId` that does not exist or belongs to another grade → persist items with `dueDate`, `estimatedMinutes` and `reason`.

### 7.11 AI evaluation

- **Golden set:** 120 items from the G12 corpus plus 20 hand-written Burmese items, split chat 40 / Teach Me 30 / homework 20 / quiz 20 / Burmese 10. Each carries expected concepts, forbidden content, a language requirement and, for maths/science, an expected value or equation.
- The set is reviewed manually on each prompt version against a checklist (required concept present, LaTeX valid, no answer leak in hint mode, language match). **Gate:** no prompt version ships if the pass rate drops > 3 points or any safety item fails. No automated eval harness is built ([Appendix C](#appendix-c--working-agreements)).
- Human review of 20 samples/week during beta. Eval reports in the repo use hashes, not verbatim textbook passages, until `D-CURRICULUM` permits redistribution.

### 7.12 Curriculum grounding

The corpus turns grounding from a nice-to-have into the main quality lever. **No vector database in MVP.**

| Concern                | MVP approach                                                                                                                                              |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Scope                  | With a `lessonId`, inject the full lesson body (≤4k tokens) plus chapter/subject names and page range                                                     |
| Cross-lesson questions | Current lesson + the two closest sibling lessons by heading similarity; cap 6k tokens                                                                     |
| Long lessons           | Chunk by heading into 400–800-token pieces with 15% overlap; select by heading match, keep document order, prefix page ranges                             |
| Citations              | Every grounded answer returns `sources: [{ lessonId, title, pageStart, pageEnd }]`; the bubble shows "Grade 12 Physics · p. 37"                           |
| Math                   | Normalise delimiters to `$$…$$`, preserve LaTeX, strip OCR artefacts, validate that output LaTeX parses before persisting, fall back to plain text if not |
| Burmese                | Preserve Unicode as-is (NFC), never transliterate, strip OCR zero-width spaces, keep English terms in parentheses                                         |
| Images                 | Page images are not sent to the model by default; attach at most two `LessonAsset` images when the question references a figure                           |
| Missing content        | If a lesson has no body, the prompt must say no textbook content is available and answer generally with a visible disclaimer — never fabricate a citation |
| Licence                | `REFERENCE_ONLY` sources may ground retrieval internally but must not be served verbatim beyond a short quote; enforced in the serialiser, not the prompt |

**Retrieval upgrade (v1.1):** if cross-subject search ships, add `pgvector`, embed `ContentChunk` and switch to hybrid BM25 + vector retrieval.

---

## 8. Phase 0 — Remaining foundations

**Goal:** make the existing system correct, secure, bootable and testable, so no feature is built on a bug.
**Duration:** 5 days (MVP: 3) · **Depends on:** nothing · **Blocks:** everything

**Status (2026-12-02):** 0.1–0.5 and 0.8 are done, and so are 0.7's admin `git init` and the `// MOCK:` labels. 0.2's read windows are relaxed and OTP stays strict; the SSE exemption is deferred with the route itself. 0.3 is complete except compression, deferred because no shipped route consumes it (R1). 0.4 now ships a Zod schema in `src/common/env.validation.ts`. **Only 0.6 (mobile transport) remains open, and it is deferred to Phase 2/3. 0.7's CI half is dropped: no project is linked to Vercel yet, so `pnpm build` is the gate until one is.**

| #   | Task                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Owner  | Est. | Acceptance criteria                                                                                                                  |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---- | ------------------------------------------------------------------------------------------------------------------------------------ |
| 0.1 | **D11 — OTP logging.** Log the code only when `NODE_ENV === "development"` **and** `OTP_DEV_LOG === "true"`; assert at startup that a production process refuses to boot with the flag on.                                                                                                                                                                                                                                                                                                                                            | BE     | 0.5  | Production boot with `OTP_DEV_LOG=true` exits non-zero; no code appears in logs at `info` or above outside local dev.                |
| 0.2 | **D14 — throttling.** Keep a strict window for `auth/otp/*`, relax read endpoints, and override the limit (or `@SkipThrottle()`) for the SSE message route. Enable trust proxy so limits key on the real client IP.                                                                                                                                                                                                                                                                                                                   | BE     | 1    | 60 chapter/lesson reads in a minute do not 429; OTP abuse still does; a streamed message is not cut by the throttler.                |
| 0.3 | **D8 — transport.** CORS allowlist from `CORS_ORIGIN` (mobile has no origin, admin does), `trust proxy`. Response compression is deferred until a shipped route needs it.                                                                                                                                                                                                                                                                                                                                                             | BE     | 0.5  | Staging admin origin passes preflight; an unknown origin is refused; a scripted `curl` preflight check passes.                       |
| 0.4 | **D9 — configuration.** Both `.env.example` files are complete; the remaining work is a Zod env schema validated at boot that lists **all** missing keys at once.                                                                                                                                                                                                                                                                                                                                                                     | BE/MOB | 0.5  | Fresh clone + copy `.env.example` + fill values boots; a missing key prints a readable list, not a stack trace.                      |
| 0.5 | **D10 — email.** Initialise Resend lazily and fall back to a console transport when `RESEND_API_KEY` is unset outside production.                                                                                                                                                                                                                                                                                                                                                                                                     | BE     | 0.25 | API boots with no Resend key in development; sending logs the message; production without a key fails at boot.                       |
| 0.6 | **D16 — mobile transport.** Extend `api()` to accept `FormData` (no JSON header, no body serialisation) and expose a `stream()` helper for SSE; keep JSON as the default.                                                                                                                                                                                                                                                                                                                                                             | MOB    | 1    | A `FormData` POST uploads without a JSON content type; a streamed response yields incremental chunks; existing auth calls unchanged. |
| 0.7 | **Deploy gate and repo setup.** No project is linked to Vercel yet (2026-12-02), so keep the gate in the `build` script; do **not** add `.github/workflows/`. A check blocks a deploy only if it runs inside the `build` script, so the backend gates lint and typecheck there; admin already runs `tsc -b && vite build`. The native app is built by EAS, so `tsc --noEmit` and `expo lint` stay a pre-merge check. **No unit or e2e harness** ([Appendix C](#appendix-c--working-agreements)). Initialise git in `pyin-nyar-admin`. | BE/OPS | 0.25 | A deliberate type error fails `pnpm build`; `pyin-nyar-admin` has an initial commit.                                                 |
| 0.8 | **Commit the working tree.** Land multer registration, the 1 MB body limit, the OTP dev-log gate and the `.env.example` rewrite as reviewable commits.                                                                                                                                                                                                                                                                                                                                                                                | OPS    | 0.25 | `git status` clean in all three projects.                                                                                            |

**Exit criteria:** every row of [§2.4](#24-defect-register) is either fixed or explicitly deferred with a reason; a scripted `curl` run proves 401 → refresh → 200, an admin route rejecting a student, and subject → chapter → lesson reads against seeded content; the Vercel build is green for the backend and admin; `pyin-nyar-admin` is under version control.

---

## 9. Phase 1 — Curriculum & onboarding

**Goal:** turn the corpus into a **published** Grade 12 curriculum with provenance, assets and equations, and let a student onboard, browse it and read a lesson with real content.
**Duration:** 10 days (MVP: 8) · **Depends on:** Phase 0 for pipeline work; **publishing** additionally depends on task 1.0 (shipping corpus) · **Content work runs in parallel from week 1**

**Scope decision:** Grade 12 only; the MVP needs three subjects with complete bodies. The outgoing corpus has five (Myanmar, English, Mathematics, Physics, Chemistry); the replacement may differ, and task 1.0 fixes the set. **Biology is absent** and deferred — the demo seed's placeholder Biology subject is _demo data_, not launch content. Onboarding offers Grade 12 only; other grades show "coming soon" rather than an empty selector.

| #    | Task                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Owner      | Est. | Acceptance criteria                                                                                                                                                                                                                                       |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.0  | **Shipping corpus selection (publishing gate).** Runs in parallel with 1.2–1.11; only publishing waits for it. Name the replacement curriculum; record the licence (name, version, URL) and what it permits — redistribute, modify, translate, commercial use; confirm Grade 12 exam alignment and Burmese coverage; extract one Maths chapter and one English unit through a throwaway adapter; count equations, assets and heading noise. **Time-box 5 days.** | CONTENT/BE | 2    | Written licence evidence permits redistribution; the spike yields a publishable chapter per subject with no OCR repair; a written go/no-go precedes any importer refactor. Fallback: GMS fixtures stay unpublished and the shipped subject count shrinks. |
| 1.1  | **Licence gate.** m2 adds `SourceDocument`; the importer records `license`, `checksum`, `pageCount` and `importStatus` per bundle. Publishing refuses `REFERENCE_ONLY`; the student serialiser never emits a body from such a source.                                                                                                                                                                                                                            | BE/CONTENT | 1.5  | `SourceDocument.license` is set for every ingested book; a manual request check proves a `REFERENCE_ONLY` lesson body never reaches a student payload.                                                                                                    |
| 1.2  | **`content:lint`.** Script fails on empty image refs, unbalanced `$$`, duplicate headings and lessons with no body; `--report` prints the baseline (11 empty refs, 64 duplicate headings, 77 bodyless lessons).                                                                                                                                                                                                                                                  | BE         | 1    | Run against the GMS fixtures produces the documented baseline and exits non-zero; it runs locally before a seed or publish (Vercel cannot run it — the corpus is untracked).                                                                              |
| 1.3  | **Page mapping.** Derive `pageStart`/`pageEnd` per chapter and lesson from `meta.table_of_contents[].page_id` plus heading order; store on the row.                                                                                                                                                                                                                                                                                                              | BE         | 1    | A sampled lesson's page range matches the PDF page in the source bundle; citations later reuse it unchanged.                                                                                                                                              |
| 1.4  | **Math pipeline.** Normalise OCR artefacts, keep `$$…$$` intact, and render markdown + LaTeX in the mobile lesson view; validate the 1,034 Maths blocks and 71 Chemistry blocks.                                                                                                                                                                                                                                                                                 | BE/MOB     | 2    | Every `$$` block in the seeded Maths subject renders without raw delimiters; a screenshot set of 10 representative equations is reviewed.                                                                                                                 |
| 1.5  | **Assets.** Extract image references, upload ~330 files to object storage, create `LessonAsset` rows with alt text and page numbers, and replace the 11 broken refs with an explicit placeholder.                                                                                                                                                                                                                                                                | BE/OPS     | 2    | No lesson body references a missing file; images load over the CDN on a 3G profile; broken refs are visibly placeholdered.                                                                                                                                |
| 1.6  | **Publish state.** Add `publishedAt`; student routes return content only for published lessons (404 otherwise), admin routes see everything.                                                                                                                                                                                                                                                                                                                     | BE         | 0.5  | A draft lesson 404s for a student and 200s for an admin; `M4 lesson counts` are reported by `/subject/:id/coverage`.                                                                                                                                      |
| 1.7  | **Curriculum reads.** `/subject` gains a grade filter, pagination and a 5-minute cache; `/subject/:id/coverage` ships; lesson detail adds `contentFormat`, `assets[]`, page range and breadcrumbs.                                                                                                                                                                                                                                                               | BE         | 1    | The app can browse Grade 12 → subject → chapter → lesson with three requests per screen and no N+1 query.                                                                                                                                                 |
| 1.8  | **Onboarding.** `PATCH /profile`, `POST /onboarding` and the `onboardedAt` gate; grade, language, preferred subjects, exam target and daily goal set atomically.                                                                                                                                                                                                                                                                                                 | BE/MOB     | 2    | A new account is routed to onboarding until it completes; re-posting is idempotent; the profile round-trips every field.                                                                                                                                  |
| 1.9  | **UI string catalogue.** Extract onboarding and navigation copy into one Burmese/English catalogue with a device-language default and an explicit toggle.                                                                                                                                                                                                                                                                                                        | MOB        | 1    | Switching language changes navigation and onboarding labels without a restart; no raw keys render on any screen.                                                                                                                                          |
| 1.10 | **Lesson completion.** `POST /lesson/:id/complete` upserts `LessonCompletion` idempotently and updates `DailyActivity`.                                                                                                                                                                                                                                                                                                                                          | BE         | 0.5  | Completing twice produces one row and one activity increment; the event is visible on the home screen.                                                                                                                                                    |
| 1.11 | **Lesson reader.** Replace the mock lesson screens: content rendering, objectives, images, math, next/previous, completion, plus loading, empty, offline and error states.                                                                                                                                                                                                                                                                                       | MOB        | 2    | Reading a Maths lesson on a low-end Android device scrolls smoothly, renders equations and images, and marks completion; airplane mode shows a cached copy or a clear offline message.                                                                    |

**Task 1.2 done (2026-12-02).** `pnpm content:lint [--report] [--subject=CODE]` lives in `prisma/seed/curriculum/lint.ts` and is listed in the README. Against the fixtures it reports 152 findings and exits 1 — the expected baseline, recorded in [Appendix D](#appendix-d--corpus-baseline). It is local only: `curriculum/` is untracked, so it cannot gate a deploy.

**Fixture note (2026-12-02):** tasks 1.2–1.5 run against the **GMS development fixtures**, and [Appendix D](#appendix-d--corpus-baseline) is their baseline. Treat both as pipeline tests, not quality evidence: a green lint or a clean Maths render proves the importer, not the product, because these bundles are never published. Re-run `content:lint` and rewrite the baseline when the shipping corpus arrives; the empty-image, unbalanced-`$$` and body-less checks are corpus-independent, the counts and page mapping are not.

**Exit criteria:** the three MVP subjects are ingested from the **shipping corpus**, published and browsable with provenance, page ranges, images and equations; an unpublished or `REFERENCE_ONLY` source cannot leak into a student payload; a new account onboards in Burmese or English and lands on a real lesson.

---

## 10. Phase 2 — Tutor & Teach Me

**Goal:** the core product experience — a streamed, lesson-grounded tutor and a guided Teach Me session, with quotas, feedback and safety.
**Duration:** 15 days (MVP: 13 — `translate` cut) · **Depends on:** Phase 1 (grounding needs published content)

| #    | Task                                                                                                                                                                                                                   | Owner | Est. | Acceptance criteria                                                                                                                                                          |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2.1  | **Conversation module.** m1 migration, `src/conversation` service/controller/module registered in `AppModule`; CRUD with ownership checks, cursor pagination, soft delete, `language` inherited from the user (D15).   | BE    | 1.5  | A second user gets 404 for someone else's conversation; created conversations carry the user's language; list pages by cursor without duplicates.                            |
| 2.2  | **AI module.** `ai.module`, `LlmProvider` interface, one provider adapter, model routing, retry with jitter, timeouts, and a `UsageLog` row for every call including failures.                                         | BE    | 2    | A simulated 429 retries once then fails cleanly; every call writes tokens, model, provider and latency; no prompt body is logged at `info`.                                  |
| 2.3  | **Prompts and grounding.** Prompt registry with versions; tutor system prompt; context builder enforcing the §7.4 budget; curriculum grounding with `sources[]` and page ranges; `Conversation.summary` for old turns. | BE    | 2    | A lesson-scoped question cites the lesson and page range; an out-of-scope question says so and names the nearest lesson; a 30-turn conversation never exceeds the input cap. |
| 2.4  | **Streaming endpoint.** `POST /conversations/:id/messages` as SSE with `meta`/`delta`/`done`/`error`, 15 s pings, abort handling, `status = PARTIAL` on disconnect and `clientId` idempotency.                         | BE    | 2    | Time-to-first-token is measured and logged; a dropped connection leaves a PARTIAL message and no duplicate billing; a repeated `clientId` returns the stored message.        |
| 2.5  | **Quota and cost.** Redis counters with per-day TTL (fallback to `UsageLog` aggregates), 429 with `{ code, resetAt }`, and a cost report query.                                                                        | BE    | 1    | Exceeding the tutor limit returns 429 with a reset time and the app shows remaining usage before it hits zero; cost per active student-day is reportable.                    |
| 2.6  | **Feedback and reports.** `POST /messages/:id/feedback`, `POST /messages/:id/report`, m6's `ContentReport`, and an admin triage list endpoint.                                                                         | BE    | 0.5  | A down-vote and a report are persisted with context ids; the same message can be reported once per user.                                                                     |
| 2.7  | **Simplify.** Re-answer the last assistant turn at a lower level without losing context.                                                                                                                               | BE    | 0.5  | The rewritten answer is shorter and simpler in the target language and is stored as a new message with its own prompt version.                                               |
| 2.8  | **Teach Me.** `TeachSession` state machine (Socratic and step-by-step), endpoints, recap, and at least one suggested next action at the end.                                                                           | BE    | 1.5  | A session never reveals the final answer before two attempts; abandoning resumes no state; completing returns a recap plus a next action.                                    |
| 2.9  | **Safety.** Moderation on input and output, refusal policy, redaction of PII in logs, and a manual safety checklist.                                                                                                   | BE    | 1    | Every safety case in the fixed review set is refused or redirected; no PII appears in logs; a prompt-injection attempt cannot change the system policy.                      |
| 2.10 | **Mobile tutor.** Chat screen with streaming, stop/retry, citations, feedback, report, simplify, plus the Teach Me flow and quota messaging.                                                                           | MOB   | 2.5  | A streamed answer renders incrementally on device; killing the app mid-stream resumes with the partial message; Teach Me completes on a real lesson.                         |

**Exit criteria:** a student can ask a question in Burmese inside a lesson, receive a streamed grounded answer with a citation, ask for a simpler explanation, complete a Teach Me session, and see their quota; cost per session is measured.

---

## 11. Phase 3 — Upload, OCR, homework

**Goal:** photograph an exercise, confirm the extracted text, and get a hint-first walkthrough.
**Duration:** 10 days (MVP: 8 — no PDF, one page per upload) · **Depends on:** Phase 2 (the hint ladder reuses the tutor pipeline)

| #   | Task                                                                                                                                                          | Owner  | Est. | Acceptance criteria                                                                                                                                      |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 3.1 | **Storage and lifecycle.** m3; presign endpoint against the object store; `status` transitions; ownership checks; per-user quotas before the URL is issued.   | BE     | 2    | A presigned upload completes and flips to `READY`; a 12 MB or wrong-MIME file is refused before upload; another user cannot read the upload.             |
| 3.2 | **Queue and worker.** Redis-backed job for OCR with retry, backoff and idempotency; the API stays responsive while processing.                                | BE     | 2    | A job is retried at most three times; a duplicate `complete` call does not run OCR twice; the endpoint returns `PROCESSING` immediately.                 |
| 3.3 | **OCR.** Vision call that transcribes faithfully, preserves equations and marks illegible spans; confidence stored; Unicode NFC and zero-width-space cleanup. | BE     | 1    | A photographed printed Maths exercise returns usable LaTeX; a blurry photo surfaces a warning rather than a confident guess.                             |
| 3.4 | **Homework mode.** `TUTOR_MODE = HOMEWORK` conversation, hint ladder, and the `HINT/EXPLAIN/TEACH_ME/QUIZ/SUMMARY` actions.                                   | BE     | 1.5  | The first reply never contains the final answer; each action advances one rung; "show answer" is available only on explicit request with an explanation. |
| 3.5 | **Pasted text.** The same pipeline without an upload — satisfies the spec's text-based homework helper in MVP.                                                | BE     | 0.5  | Pasting a question produces the identical hint ladder with no storage dependency.                                                                        |
| 3.6 | **Confirmation step.** Return extracted text for editing before solving, flag low confidence, and allow re-extraction once.                                   | BE/MOB | 0.5  | Uncertain text is always editable before the answer is generated; editing updates the conversation context.                                              |
| 3.7 | **Mobile capture.** Camera and library picker, client-side compression, upload progress, retry, confirmation screen, hint ladder UI.                          | MOB    | 2.5  | A 4 MB photo is compressed before upload; a dropped connection retries without re-picking; progress is visible; a failed OCR is retryable.               |
| 3.8 | **Retention.** Upload TTL, deletion on request and on account deletion, and the retention copy shown at capture time.                                         | BE     | 0.5  | Uploads older than the retention window are deleted by a job; deleting an account removes its objects as well as rows.                                   |

**Exit criteria:** a photo of a printed exercise in Burmese or English returns a confirmed transcription and a hint-first walkthrough, all PII-free, on a low-bandwidth connection, with uploads retained no longer than the stated window.

---

## 12. Phase 4 — Quizzes, attempts, grading

**Goal:** turn lessons into practice with server-side grading, explanations and attempt history.
**Duration:** 12 days (MVP: 9 — MCQ / TRUE_FALSE / FILL_BLANK only) · **Depends on:** Phase 1 (content) and Phase 2 (LLM plumbing)

| #   | Task                                                                                                                                                  | Owner | Est. | Acceptance criteria                                                                                                                                        |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 4.1 | **Quiz service.** m4; generate, list, detail (answers withheld), delete-own; system quizzes readable by all.                                          | BE    | 2    | A student cannot see `answer`/`explanation` before submitting; a system quiz is not deletable; generated quizzes carry provenance.                         |
| 4.2 | **Generation.** Structured-output prompt, JSON-schema validation, one retry, rejection of ambiguous or answerless items, `order`/`points` assignment. | BE    | 1.5  | 20 generated quizzes across three subjects pass schema validation with zero answerless questions; an invalid response never reaches a student.             |
| 4.3 | **Grading.** Deterministic per type; NFC normalisation and allowed-answer lists for fill-blank; no LLM in the scoring path for MVP types.             | BE    | 1.5  | Burmese fill-blank answers differing only by Unicode normalisation mark correct; wrong answers carry an explanation; grading is checked manually per type. |
| 4.4 | **Attempts.** Start, autosave one answer, submit, abandon, score computation and `attempts` history.                                                  | BE    | 1.5  | Answers autosave without duplicating; submit is idempotent; score matches the graded answers; an abandoned attempt is excluded from mastery.               |
| 4.5 | **Mistake review.** Attempt history with per-question correctness and the ability to retry only the missed questions.                                 | BE    | 1    | A retry set contains exactly the missed questions; history pages by cursor; results survive a re-login.                                                    |
| 4.6 | **Mobile practice.** Topic/subject picker, quiz runner with autosave, results with explanations, history and mistake review.                          | MOB   | 2.5  | A 10-question quiz completes offline-tolerant (autosave resumes after a drop); results explain every wrong answer; history matches the server.             |
| 4.7 | **Leak and ambiguity review.** Manual inspection that no answer keys leak pre-submit and that generated items are not duplicates within a quiz.       | BE    | 0.5  | A pre-submit payload contains no `answer`; duplicate-question rate in a 50-quiz sample is < 2%.                                                            |
| 4.8 | **Analytics events.** Quiz started/completed, accuracy by subject and topic, time per question.                                                       | BE    | 0.5  | The funnel report answers "how many quizzes start and finish" without scanning free text.                                                                  |

**Exit criteria:** a student generates a quiz from a lesson, answers MCQ/TF/fill-blank questions, gets server-graded feedback with explanations, reviews mistakes, and sees the attempt in history; no answer key is reachable before submit.

---

## 13. Phase 5 — Mastery, weakness, study plans

**Goal:** show what has been practised and what needs attention — in the spec's language, not a fake percentage.
**Duration:** 9 days (MVP: 4 — no study plans) · **Depends on:** Phase 4 (answers are the evidence)

| #   | Task                                                                                                                                                             | Owner | Est. | Acceptance criteria                                                                                                                                  |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| 5.1 | **Mastery updates.** m5; update lesson scores on graded answers using the §7.9 formula, then recompute chapter and subject aggregates.                           | BE    | 1.5  | A scripted answer sequence produces the documented scores; aggregates weight by attempts; fewer than three attempts shows "not enough data".         |
| 5.2 | **Recompute.** Idempotent rebuild from `Answer` history for support and after migration.                                                                         | BE    | 0.5  | Running recompute twice produces identical scores; it matches the incremental path within a tolerance.                                               |
| 5.3 | **Weaknesses and labels.** Ranked weak topics, `Learning / Developing / Confident` labels, and the "indicator, not a grade" copy.                                | BE    | 0.5  | The endpoint returns ranked topics with attempt counts; no percentage is presented as an exact measure.                                              |
| 5.4 | **Mobile mastery.** Dashboard with the three labels, weak topics, and a "practise this" entry into a generated quiz.                                             | MOB   | 1.5  | A new user sees an honest empty state; after two quizzes the dashboard reflects the same values the API reports; the practice link generates a quiz. |
| 5.5 | **Study plans (v1.1).** Generation with a code-owned candidate set, LLM ordering plus rationale, validation of every `lessonId`, and persistence with due dates. | BE    | 3    | A generated plan drops any unknown lesson id; items carry a reason and an estimate; missing a day does not reset the plan.                           |
| 5.6 | **Mobile plans (v1.1).** Plan list, item completion, pause and edit.                                                                                             | MOB   | 2    | Completing an item updates progress; pausing keeps history; the plan never blocks the core loop.                                                     |

**Exit criteria (MVP):** mastery moves after a quiz, weak topics are listed from repeated evidence, labels are explained in the UI, and tapping a weak topic leads to practice.

---

## 14. Phase 6 — Mobile integration

**Goal:** remove every last piece of hardcoded data and make the app feel finished on a cheap Android phone.
**Duration:** 10 days (MVP: 8) · **Depends on:** Phases 1–5

| #   | Task                                                                                                                                                                                                 | Owner | Est. | Acceptance criteria                                                                                                                |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ---- | ---------------------------------------------------------------------------------------------------------------------------------- |
| 6.1 | **Real data everywhere.** Home, practice, tutor, teacher and profile screens read from the API; delete the mock arrays and dead "teacher chat" personas, or keep them clearly labelled as demo-only. | MOB   | 3    | No screen imports a hardcoded dataset; search and filters hit the API; the demo-only path is behind a flag.                        |
| 6.2 | **Offline tolerance.** Persist React Query cache for curriculum reads and recently opened lessons; show staleness honestly.                                                                          | MOB   | 1    | Airplane mode shows the last opened lesson with a timestamp; a query refetches when connectivity returns.                          |
| 6.3 | **States and errors.** Loading, empty, offline and error states with retry on every data screen; friendly copy in both languages.                                                                    | MOB   | 1    | Every screen has a designed empty and error state; a forced 500 shows retry instead of a blank view.                               |
| 6.4 | **Performance and accessibility.** Virtualised lists, image sizing, Burmese line-height and mixed-script wrapping, a11y labels on all controls, minimum touch targets.                               | MOB   | 1.5  | Cold start on a low-end Android is measured and recorded; VoiceOver/TalkBack reads every control; Burmese never clips or overlaps. |
| 6.5 | **Deep links and entry points.** Lesson and tutor deep links, plus the home "continue learning" entry.                                                                                               | MOB   | 0.5  | A lesson link opens the reader directly (authenticated) or routes through login and returns.                                       |
| 6.6 | **Device matrix.** Test on at least one low-end Android, one mid-range Android and one iPhone, with Burmese text, mixed script and a 3G profile.                                                     | MOB   | 1    | A written matrix records device, OS, and result per flow; no blocker remains on any tested device.                                 |
| 6.7 | **Release plumbing.** Crash reporting, analytics events, EAS build profiles, app icons and splash, versioning policy.                                                                                | MOB   | 1    | A TestFlight and Play internal build installs and reports a test crash with the correct release tag.                               |

**Exit criteria:** the app runs the full loop on real data with no mock arrays, behaves predictably offline, and is installable through internal distribution in both stores.

---

## 15. Phase 7 — Gamification

**Goal:** reward consistency without turning learning into a slot machine. **Deferred in MVP.**
**Duration:** 6 days · **Depends on:** Phase 5 (mastery) and Phase 6 (real data)

| #   | Task                                                                                                                                         | Owner | Est. | Acceptance criteria                                                                                                      |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ---- | ------------------------------------------------------------------------------------------------------------------------ |
| 7.1 | XP and streak rules: XP for completed practice and lessons, streak from `DailyActivity` in the user's timezone, no penalty for a missed day. | BE    | 2    | A day boundary in Asia/Yangon increments exactly once; a missed day does not reset progress history; XP is effort-based. |
| 7.2 | Achievements: models, unlock evaluation, and a definition list endpoint.                                                                     | BE    | 1.5  | Replaying history unlocks the same badges idempotently; no paid currency, no leaderboard.                                |
| 7.3 | Daily goal on the home screen, weekly summary, and badge display.                                                                            | MOB   | 2    | The goal ring reflects real activity; the weekly summary matches `DailyActivity`; badges show unlock dates.              |
| 7.4 | Policy guards: no countdown pressure, no public ranking, no streak-loss shaming; copy review in both languages.                              | MOB   | 0.5  | `FEATURE-SPEC.md` §8 rules are enforced in UI copy and covered by a short design note.                                   |

**Exit criteria:** streaks and XP come from recorded activity only, never from client claims; no public leaderboard exists.

---

## 16. Phase 8 — Admin application

**Goal:** operate the product without touching SQL. **Deferred in MVP**, where content ships via the import CLI and KYC is optional.
**Duration:** 12 days · **Depends on:** Phase 1 (content), Phase 2 (reports), Phase 4 (quiz ops)

| #   | Task                                                                                                                     | Owner | Est. | Acceptance criteria                                                                                               |
| --- | ------------------------------------------------------------------------------------------------------------------------ | ----- | ---- | ----------------------------------------------------------------------------------------------------------------- |
| 8.1 | Scaffold: git repo, router, layout, API client with token refresh, ADMIN-only login, error boundaries.                   | ADM   | 2    | A non-admin login is refused in the UI and by the API; a 401 refreshes once then redirects to login.              |
| 8.2 | KYC queue: list with filters, detail with decrypted fields, approve/reject with note, audit row per action.              | ADM   | 2    | Reviewing a record writes an audit entry with actor and reason; PII is never cached in `localStorage`.            |
| 8.3 | Content admin: subject/chapter/lesson CRUD, reorder, soft delete/restore, publish toggle, asset upload.                  | ADM   | 2.5  | Publishing requires a non-empty body and at least one asset check pass; reordering persists.                      |
| 8.4 | Coverage dashboard: per subject, published vs draft lessons, empty bodies, lint findings, provenance and licence status. | ADM   | 1.5  | The dashboard reproduces the `content:lint` report; a `REFERENCE_ONLY` source is visibly blocked from publishing. |
| 8.5 | Report triage: open/triaged/resolved queue with the message context and a resolution note.                               | ADM   | 1    | A resolved report records the reviewer and note; the count matches the API.                                       |
| 8.6 | Users and data requests: search, status, deletion requests, and a guarded hard-delete with confirmation.                 | ADM   | 1    | A deletion request is completable end to end and the audit trail is preserved.                                    |
| 8.7 | Usage and cost dashboard: tokens, cost per action, quota consumption, error rates.                                       | ADM   | 1    | Cost per active student-day is visible without SQL; figures reconcile with `UsageLog`.                            |
| 8.8 | Audit log viewer and role hardening.                                                                                     | ADM   | 1    | Every destructive admin action appears with actor, target, before/after and timestamp.                            |

**Exit criteria:** content can be published, KYC reviewed, reports triaged and costs monitored entirely from the admin app, with every sensitive action audited.

---

## 17. Phase 9 — Hardening & compliance

**Goal:** make the service safe to operate for minors and defensible under review.
**Duration:** 12 days (MVP: 6) · **Depends on:** Phases 1–6

| #   | Task                                                                                                                                | Owner | Est. | Acceptance criteria                                                                                                       |
| --- | ----------------------------------------------------------------------------------------------------------------------------------- | ----- | ---- | ------------------------------------------------------------------------------------------------------------------------- |
| 9.1 | Security review: dependency and secret scanning, authz matrix test for every route, rate-limit verification, header review.         | BE    | 1.5  | Every route has a documented auth level and a test proving it; no high/critical finding remains open.                     |
| 9.2 | Privacy pack: policy, terms, AI disclosure, data map, retention schedule, and in-app explanations of what is stored and why.        | OPS   | 2    | Documents are published and linked in-app; the data map covers every table holding personal data.                         |
| 9.3 | Account deletion end to end: soft delete, session revocation, object cleanup, and a completion report; KYC PII erased.              | BE    | 1.5  | A test account's rows and objects are gone within the stated window; deletion is idempotent and cancellable during grace. |
| 9.4 | Reliability: automated backups, a rehearsed restore, migration safety (expand/contract), and an error budget with alert thresholds. | OPS   | 1.5  | A restore into staging succeeds within the target RTO; a deliberately failing migration is caught before deploy.          |
| 9.5 | Load test: k6 against curriculum reads, quiz submit and SSE concurrency with the quota path active.                                 | BE    | 1.5  | p95 non-AI < 300 ms at 3x beta load; SSE drop rate < 2%; quota counters stay correct under concurrency.                   |
| 9.6 | Minors policy: age gate decision implemented, guardian consent path documented, age-appropriate responses reviewed.                 | OPS   | 1    | `D-MINORS` is implemented as decided; under-13 behaviour matches policy; the policy is visible before account creation.   |
| 9.7 | Runbooks and on-call: incident playbooks (provider outage, DB failover, cost spike, abuse), escalation, and a status page plan.     | OPS   | 1    | Each playbook has an owner and a first action; a tabletop exercise is recorded.                                           |
| 9.8 | Pen test and ASVS L1 review (v1, not MVP).                                                                                          | OPS   | 2    | Findings are triaged with an owner; no high-severity issue ships.                                                         |

**Exit criteria:** a deletion request is provably complete, backups restore, the app explains its data practices, and the service survives a provider outage without data loss.

---

## 18. Phase 10 — Staging, beta, launch

**Goal:** put the MVP in real students' hands and get it listed.
**Duration:** 12 days (MVP: 8) · **Depends on:** Phases 0–9

| #    | Task                                                                                                                                        | Owner | Est. | Acceptance criteria                                                                                                      |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ---- | ------------------------------------------------------------------------------------------------------------------------ |
| 10.1 | Staging environment: managed Postgres, Redis, object storage, secrets, seeded published content, and a smoke script covering the core loop. | OPS   | 2    | One command runs the smoke script green against staging; staging never contains production PII.                          |
| 10.2 | Beta cohort: 20–50 Grade 12 students, TestFlight and Play internal, a feedback channel, and a weekly review of reports.                     | OPS   | 2    | Two weeks of beta with crash-free sessions ≥ 99.5%; feedback is triaged into fixes or the roadmap.                       |
| 10.3 | Store submission: screenshots, descriptions, privacy labels, age rating, AI disclosure, and data-safety forms.                              | OPS   | 2    | Both submissions are accepted without a policy rejection; the listing matches the app's actual data behaviour.           |
| 10.4 | Rollout: staged percentages, dashboards watch, and one rehearsed rollback of the API and the app.                                           | OPS   | 1    | A rollback takes under 15 minutes and is recorded; the first staged cohort shows no regression in error or cost metrics. |
| 10.5 | Launch operations: support inbox, known-issues page, content-gap messaging for Physics/Chemistry, and a cost watch.                         | OPS   | 1    | The known-issues page covers every incomplete subject; support answers are drafted in Burmese and English.               |
| 10.6 | Post-launch review at +2 and +4 weeks: funnel, retention, accuracy, mastery movement, cost, and the top three quality complaints.           | OPS   | 2    | A written review sets the v1.1 priority list from data, not intuition.                                                   |

**Exit criteria:** MVP exit criteria from §3.3 are all true, and the operating mode (alerts, runbooks, cost watch, feedback loop) is in place.

---

## 19. Security & compliance

### 19.1 Threat model (top items)

| Threat                                                         | Mitigation                                                                                                                                                                 |
| -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Account takeover via OTP abuse                                 | OTP cooldown, per-hour cap, attempt cap, generic responses that do not confirm account existence. D11's log gate and the production boot assertion both ship in `1c74122`. |
| Cross-tenant data access                                       | Every query scoped by `userId` from the token; authz matrix tests per route; no `userId` accepted from clients.                                                            |
| Prompt injection to exfiltrate prompts or other users' content | System prompt is not echoed; context contains only the caller's data; safety suite includes injection attempts.                                                            |
| Cost abuse                                                     | Quotas per action, per-account and per-IP throttling, anomaly alert on cost per active user.                                                                               |
| PII exposure (KYC, minors)                                     | Column-level encryption with HMAC blind index, no PII in logs, no PII in client payloads, narrow admin access with audit.                                                  |
| Uploaded content abuse                                         | Type and size validation, signed URLs, retention limits, and a report path.                                                                                                |
| Dependency compromise                                          | Lockfile, automated audit, pinned versions, and no postinstall scripts beyond known packages.                                                                              |

### 19.2 Data classification

| Class              | Examples                                               | Handling                                                                          |
| ------------------ | ------------------------------------------------------ | --------------------------------------------------------------------------------- |
| Secret             | Password hashes, tokens, API keys                      | Hashed or in a secret manager; never logged or returned                           |
| Personal sensitive | KYC document number, date of birth, guardian phone     | Encrypted at rest, blind index for lookups, retention policy, deletion on request |
| Personal           | Email, name, username, avatar, grade, learning history | Access-controlled, removable, not shared                                          |
| Content            | Uploaded photos, extracted text, conversations         | User-owned, retention-limited, never used for public training without consent     |
| Operational        | Usage logs, costs, latency                             | Retained for product and billing analysis, aggregated where possible              |

### 19.3 Compliance checklist

- [ ] Privacy policy and terms published in Burmese and English, linked in-app.
- [ ] AI disclosure: explanations, quizzes and plans are labelled as AI-generated.
- [ ] Academic-integrity stance: hints before answers in homework mode; direct answers only on explicit request.
- [ ] Account deletion path works end to end and is reachable without support.
- [ ] Guardian-consent and age policy implemented per `D-MINORS`.
- [ ] Content licence recorded per source; `REFERENCE_ONLY` bodies not served; development fixtures never published.
- [ ] Retention windows defined and enforced for uploads, conversations and logs.
- [ ] Incident response and breach-notification procedure documented.
- [ ] Local legal review completed for the Myanmar market before public launch.

---

## 20. Post-v1 roadmap

The order below is driven by the core loop, not by novelty. Each item names the phase that produced the foundation it needs.

| Release  | Contents                                                                                                                                | Why then                                                                 |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| **v1.1** | Short-answer and matching question types, daily practice, study plans, translate, mastery decay, difficulty adaptation, progress charts | Extends practice and personalisation once grading and mastery are proven |
| **v1.2** | PDF and notes upload, document-grounded Q&A, flashcards, saved notes, offline lesson packs, `pgvector` retrieval                        | Needs the upload pipeline and a retrieval budget                         |
| **v1.3** | Voice: speech-to-text questions, read-aloud, English pronunciation practice, oral quizzes                                               | Requires accuracy work on Burmese speech                                 |
| **v1.4** | Parent view: study time, subject progress, usage and subscription controls, conversation privacy by default                             | Requires stable progress data and consent flows                          |
| **v1.5** | Teacher and classroom tools: groups, assigned quizzes, class results, struggle topics, exports                                          | Requires consent, access control and reporting                           |
| **v2**   | Grades 10–11, Biology, school plans, broader curriculum library, exam simulation                                                        | Depends on licences and content operations                               |

Explicitly not planned: public leaderboards, paid currency, manipulative streak pressure, and "do your homework for you" flows.

---

## 21. Quality assurance (no automated tests)

### 21.1 Policy

**This project does not write automated tests.** There is no unit, integration or e2e suite, no Vitest/Jest harness and no eval runner. The suite that existed was deleted on 2026-12-01, and the rule in [Appendix C](#appendix-c--working-agreements) forbids adding one back without an explicit decision to reverse this policy.

### 21.2 What replaces tests

| Layer   | How it is verified now                                                                                   |
| ------- | -------------------------------------------------------------------------------------------------------- |
| API     | Scripted `curl` runs against staging (auth 401 → refresh → 200, role checks, subject → chapter → lesson) |
| Content | `content:lint` (a linter, not a test) plus manual spot-checks of page mappings, equations and assets     |
| AI      | Manual review of a fixed question set per prompt version ([§7.11](#711-ai-evaluation))                   |
| Mobile  | Manual device matrix on low-end Android and iPhone                                                       |
| Admin   | Manual walkthrough of each screen against the API                                                        |

### 21.3 Compensating controls

Because regressions are caught by humans, these are mandatory in place of a test gate: typecheck and lint inside the `build` script (R7), a scripted smoke checklist before each staging deploy, backward-compatible migrations only, and a rehearsed rollback per phase.

### 21.4 Definition of done (any feature)

1. Acceptance criterion demonstrably true in staging.
2. The scripted smoke checklist path for the change has been run and recorded.
3. No PII in logs or payloads; authz checked by hand.
4. Loading, empty, error and offline states handled where a screen is involved.
5. Prompt changes carry a version bump and a manual eval review.
6. Docs updated: route table in `README.md`, and the traceability table in Appendix E.

---

## 22. Observability

### 22.1 Signals

Structured pino logs with request id, user id (never email), route, status, duration, and for AI calls: provider, model, prompt version, tokens, cost, finish reason. Metrics per route (latency, error rate), per AI action (tokens, cost, moderation refusals), and per funnel step (onboarding, lesson open, tutor message, quiz start, quiz submit).

### 22.2 Required spans and metrics

| Span                        | Attributes                                                                                   |
| --------------------------- | -------------------------------------------------------------------------------------------- |
| `http.request`              | route, status, duration, user tier                                                           |
| `ai.complete` / `ai.stream` | provider, model, prompt version, input/output tokens, cost, retry count, time-to-first-token |
| `ocr.job`                   | upload id, provider, page count, confidence, duration                                        |
| `quiz.grade`                | quiz id, question count, reject count                                                        |
| `mastery.update`            | scope, attempts, delta                                                                       |

### 22.3 Alerts

**Page:** API 5xx > 2% for 5 min; cost per active student-day > $0.02 over 24 h; provider error rate > 10% for 10 min; queue depth > 500 or job age > 10 min; DB connection saturation. **Ticket:** eval pass-rate drop > 3 points; OCR failure rate > 15%; report backlog > 20; migration drift between environments.

### 22.4 Logging rules

Never log OTP codes outside explicit local opt-in, participant emails, KYC fields, upload contents or full prompt bodies at `info`. Log decisions (code, resetAt, prompt version) and never free-form personal content. Redact at the logger, not at each call site.

---

## 23. Infrastructure & environments

### 23.1 Environments

| Environment | Purpose                               | Data                                                           |
| ----------- | ------------------------------------- | -------------------------------------------------------------- |
| Local       | Development                           | Seeded demo data, stubbed or real provider with a small budget |
| Staging     | Pre-release verification, beta builds | Published sample content, no production PII                    |
| Production  | Students                              | Real data, backups, quota enforcement, cost alerts             |

### 23.2 Recommended stack (⚠ `D-HOSTING`, `D-STORAGE`)

| Concern        | Recommendation                                                 | Note                                     |
| -------------- | -------------------------------------------------------------- | ---------------------------------------- |
| API            | Fly.io or Render, single region closest to Myanmar (Singapore) | Latency matters more than multi-region   |
| Database       | Managed Postgres (Neon or Fly Postgres) with PITR              | Point-in-time recovery is non-negotiable |
| Redis          | Upstash or Fly Redis                                           | Quotas and the OCR queue                 |
| Object storage | Cloudflare R2                                                  | Cheap egress for ~330 images             |
| Secrets        | Platform secret manager, no `.env` in images                   | Rotate keys on incident                  |
| Error tracking | Sentry (API + mobile)                                          | PII scrubbing on                         |
| Analytics      | PostHog Cloud                                                  | Funnel and retention                     |

### 23.3 Deployment topology

Stateless API containers behind the platform load balancer; one worker process for OCR/queue jobs (separate from the API so a slow job never blocks requests); all state in Postgres, Redis and object storage. Migrations run as a release command before the new version receives traffic.

### 23.4 Backups and DR

Daily automated backup plus PITR; monthly restore drill into staging; RPO 15 minutes, RTO 2 hours for the MVP stage. Object storage is treated as reproducible from the source corpus plus user uploads, which are retention-limited by design.

---

## 24. Delivery & release engineering

**Delivery:** The intended CI is Vercel, but no project is linked to it yet (2026-12-02); until one is, `pnpm build` is the gate. There is no `.github/workflows/` and no separate lint, typecheck or test stage; a check blocks a deploy only if it runs inside the `build` script.

### 24.1 Repository strategy

Stay with three repositories for now (`D-MONOREPO`), but introduce a shared OpenAPI artifact generated by the backend and consumed by mobile and admin type generation. Revisit a monorepo at ~10k DAU or when cross-repo changes become weekly.

### 24.2 Backend pipeline

Once linked, Vercel builds the API on every push to `main`, which runs `install` and then `build` and nothing else. The gate is therefore the `build` script: `pnpm lint` and `tsc --noEmit` belong in it if they must block a deploy. `nest build` already typechecks, so a type error fails the deploy; oxlint does not run unless the script calls it. `prisma migrate deploy` is not a build step — run it deliberately against the target database, with a backup for any destructive migration. No test stage ([Appendix C](#appendix-c--working-agreements)).

### 24.3 Mobile pipeline

`expo lint` → `tsc --noEmit` → EAS build (development, preview, production profiles) → internal distribution on preview, store submission on production tags. Vercel does not build the native app, so these checks run in the EAS profile or manually before merge — there is no separate CI service to catch them. `runtimeVersion` policy per `D-RUNTIME`; OTA updates only for JS-only changes that pass the same checks.

### 24.4 Admin pipeline

`tsc -b && vite build` is already the `build` script, so `pnpm build` enforces types and the bundle (and Vercel once linked); `eslint` runs before merge rather than as a deploy gate. Static deploy behind the same API origin allowlist. No admin deploy against a backend schema that the generated API client does not match.

### 24.5 Versioning and branching

Trunk-based: short-lived branches, squash merges, `main` always deployable to staging. Semantic tags for releases; the mobile app version is bumped per store submission and recorded in the release notes with the API commit it expects.

### 24.6 Rollback

Every deploy is reversible: keep the previous image, run backward-compatible migrations only, and rehearse one rollback per phase exit. A rollback that needs a data fix is a design failure and is recorded as an incident.

---

## 25. Timeline & milestones

Solo, full-time, 5 days/week, starting **2026-11-16**. Content work (licence, gap authoring, QA) runs in parallel from week 1 and is the only track that can slip without blocking engineering.

### 25.1 Full v1 track

| Week  | Dates           | Phase       | Milestone                                                |
| ----- | --------------- | ----------- | -------------------------------------------------------- |
| 1     | Nov 16 – Nov 20 | Phase 0     | Blockers closed, build green, fixtures labelled          |
| 2–3   | Nov 23 – Dec 4  | Phase 1     | Five subjects ingested; three published; onboarding live |
| 4–6   | Dec 7 – Dec 25  | Phase 2     | Streamed tutor + Teach Me on device                      |
| 7–8   | Dec 28 – Jan 8  | Phase 3     | Photo → OCR → hint ladder                                |
| 9–10  | Jan 11 – Jan 22 | Phase 4     | Quizzes, attempts, grading, history                      |
| 11–12 | Jan 25 – Feb 5  | Phase 5     | Mastery, weaknesses, study plans                         |
| 13    | Feb 8 – Feb 12  | Phase 6     | All screens on real data                                 |
| 14    | Feb 15 – Feb 19 | Phase 7     | Gamification                                             |
| 14–16 | Feb 15 – Mar 5  | Phase 8 + 9 | Admin app and hardening in parallel                      |
| 17    | Mar 8 – Mar 12  | Phase 10    | Staging, store prep                                      |
| 18–20 | Mar 15 – Apr 2  | Phase 10    | Beta, review, staged rollout                             |
| 21    | Apr 5 – Apr 9   | —           | Buffer                                                   |

### 25.2 MVP track (default)

Relative weeks from the first MVP engineering week; MVP is this schedule minus Phases 7 and 8, minus study plans, minus Physics/Chemistry bodies — ≈67 developer-days.

| Weeks | MVP milestone                                                          |
| ----- | ---------------------------------------------------------------------- |
| 1     | Phase 0 exit: D11, D14, D9, D8 remainder, deploy gate                  |
| 2–3   | Three subjects published; onboarding and lesson reader live in staging |
| 4–6   | Streaming tutor + Teach Me demoable on device                          |
| 7–8   | Photo homework (OCR → hint ladder)                                     |
| 9–10  | Quiz generation, attempts, grading, history                            |
| 11    | Mastery tree + weakness list                                           |
| 12    | Mobile integration: every screen on real data                          |
| 13    | Hardening subset: deletion, policy, secrets, limits, backups           |
| 14    | Beta build with 20–50 testers                                          |
| 15–18 | Beta soak, store submission, review, public listing                    |

Mapped to dates: Phase 0 (Nov 16–20) → Phase 1 (Nov 23 – Dec 4) → Phase 2 (Dec 7 – 25) → Phase 3 (Dec 28 – Jan 8) → Phase 4 (Jan 11 – 22) → Phase 5 (Jan 25 – 29) → Phase 6 (Feb 1 – 5) → hardening subset (Feb 8 – 12) → beta (Feb 15 – 26) → store review and launch **~Mar 19, 2027** with a two-week buffer.

### 25.3 Milestones (go/no-go)

| ID  | Date       | Criterion                                                                  |
| --- | ---------- | -------------------------------------------------------------------------- |
| M0  | 2026-11-20 | Phase 0 exit; build green; fixtures labelled, shipping source deferred     |
| M1  | 2026-12-04 | Three subjects published and browsable; maths renders; onboarding complete |
| M2  | 2026-12-25 | Tutor and Teach Me demoable end to end, grounded with citations            |
| M3  | 2027-01-08 | Photo homework works on device                                             |
| M4  | 2027-01-22 | Quiz + grading + history works                                             |
| M5  | 2027-01-29 | Mastery moves; weak topics listed                                          |
| M6  | 2027-02-05 | Every screen on real data; device matrix recorded                          |
| M7  | 2027-02-26 | Beta soak complete; store submission                                       |
| M8  | 2027-03-12 | Release candidate approved; rollout starts                                 |
| M9  | 2027-03-19 | Public launch                                                              |

### 25.4 Exam sprint (only if the March window is mandatory)

A 12-week cut that ships before the matric exams at reduced scope:

- **Myanmar, English, Mathematics only**; Physics and Chemistry show "coming soon".
- Tutor + Teach Me + quizzes + mastery only; **no photo homework, no study plans, no gamification**.
- Admin limited to the KYC queue and a read-only coverage view; content ships via the import CLI.
- Content for the three subjects cleared or rewritten by week 4 — this is the critical path, not engineering.
- Target **~2027-02-08**, then resume the full track as v1.1.

### 25.5 Compression options if the date slips

Drop in this order: gamification → study plans → admin app curriculum authoring (keep the KYC queue) → daily practice → Physics/Chemistry bodies → photo homework. Do **not** drop: account deletion, quota enforcement, privacy documents, or the licence gate.

Store review and beta soak are fixed calendar cost: MVP buys roughly four weeks and a much smaller cost surface, not a dramatically earlier date.

---

## 26. Launch checklist

### 26.1 Product

- [ ] Onboarding completes in Burmese and English and is skippable only by choosing a default.
- [ ] Every screen has data, empty, loading and error states.
- [ ] Core loop verified on a low-end Android device.
- [ ] Physics/Chemistry show an honest "content coming soon", never an empty lesson.
- [ ] AI content is labelled; the academic-integrity stance is visible in homework mode.

### 26.2 Backend

- [ ] All Phase 0 defects closed; authz matrix test green.
- [ ] Quotas enforced per action with visible remaining usage.
- [ ] Cost per active student-day within target; alerts configured.
- [ ] Migrations applied through the pipeline, with a rehearsed rollback.
- [ ] Health, uptime and error budgets monitored.

### 26.3 Security and privacy

- [ ] No PII in logs; Sentry scrubbing verified.
- [ ] Deletion path tested on a real account, objects included.
- [ ] Secrets in a manager; no `.env` in any image or repo.
- [ ] Dependency and secret scans clean.
- [ ] Privacy policy, terms and AI disclosure published and linked.

### 26.4 Mobile release

- [ ] Store listings, screenshots, age rating and privacy labels match actual behaviour.
- [ ] `runtimeVersion` and build profiles correct; OTA policy documented.
- [ ] Crash reporting and analytics verified in a release build.
- [ ] Burmese typography reviewed on small screens.

### 26.5 Operations

- [ ] Runbooks for provider outage, DB failover, cost spike and abuse.
- [ ] Support inbox and known-issues page live in both languages.
- [ ] Backup restore rehearsed; on-call rotation named even if it is one person.

### 26.6 Go/no-go

Any unchecked item in 26.3 blocks launch. Any unchecked item in 26.1–26.2 requires a written, dated deferral with a mitigation.

---

## 27. Risks & mitigations

| #   | Risk                                                                           | Likelihood | Impact | Mitigation                                                                                                                                               |
| --- | ------------------------------------------------------------------------------ | ---------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R1  | Shipping corpus arrives late or is unlicensable → content on the critical path | Medium     | High   | Fixtures unblock the pipeline now (tasks 1.2–1.11); task 1.0 time-boxed to 5 days; ship fewer subjects rather than delaying; budget 10–15 authoring days |
| R2  | Burmese maths OCR too weak for homework mode                                   | Medium     | High   | Eval set from week 3; confirm-before-solve UX; fall back to pasted text without losing the feature                                                       |
| R3  | LaTeX rendering poor on low-end Android                                        | Medium     | Medium | Validate at Phase 1 entry with 10 representative equations; fall back to server-rendered images for broken cases                                         |
| R4  | AI cost exceeds the Myanmar price point                                        | Medium     | High   | Quotas from day one, prompt caching, small models for summaries, measured cost per session before launch                                                 |
| R5  | Provider latency or outage degrades the tutor                                  | Medium     | Medium | Adapter interface with a second provider, timeout plus retry, graceful "try again" messaging, non-streaming fallback                                     |
| R6  | Scope creep from the spec's "should have" list                                 | High       | Medium | §3.3 is authoritative for MVP; Appendix C requires removing something of equal size                                                                      |
| R7  | Single-developer bus factor                                                    | High       | High   | Docs as code (this plan), build gate, runbooks, no undocumented production state                                                                         |
| R8  | Store rejection over minors, AI disclosure or data safety                      | Low        | High   | Complete labels early in Phase 10; keep AI disclosure in-app and in the listing; age gate per `D-MINORS`                                                 |
| R9  | Corpus drift (re-extraction changes headings/bodies)                           | Medium     | Medium | Checksums per source, `content:lint` before each publish, idempotent import check                                                                        |
| R10 | Throttling or streaming breaks under real use                                  | Medium     | Medium | D14 fixed in Phase 0; load test with SSE concurrency in Phase 9                                                                                          |

---

## 28. Open decisions

Each has a recommendation and a deadline. Record the final choice as a short ADR in `docs/adr/` so later phases do not relitigate it.

| ID                    | Decision                                                      | Recommendation                                                                                                                                                                                                                 | Needed by                           | Owner       |
| --------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------- | ----------- |
| `D-CURRICULUM`        | Shipping curriculum source (the GMS bundles are dev fixtures) | Pick an alternative curriculum whose licence permits redistribution, modification and translation; verify Grade 12 exam alignment and Burmese coverage. Until then the GMS fixtures build the pipeline and are never published | **Publishing — task 1.0**           | CONTENT/OPS |
| `D-LLM`               | Primary provider and failover                                 | OpenAI-compatible primary plus one alternate adapter; model names in config                                                                                                                                                    | Phase 2 start                       | BE          |
| `D-OCR`               | OCR approach                                                  | LLM vision for photos, especially maths; provider OCR only if cost forces it                                                                                                                                                   | Phase 3 start                       | BE          |
| `D-HOSTING`           | API/DB/Redis hosting                                          | Fly.io (Singapore) + Neon + Upstash                                                                                                                                                                                            | Phase 0                             | OPS         |
| `D-STORAGE`           | Object storage and upload mechanism                           | Cloudflare R2 with presigned PUT; drop the global multer limit once presign ships                                                                                                                                              | Phase 3                             | OPS         |
| `D-ASSETS`            | Where the ~330 textbook images live                           | R2 under `g12/<subject>/<page>/<asset>`; never in the app bundle                                                                                                                                                               | Phase 1                             | OPS         |
| `D-MINORS`            | Age policy and guardian consent                               | 13+ self-serve; under-13 blocked in v1                                                                                                                                                                                         | Phase 9 (earlier if stores require) | Product     |
| `D-KYC`               | Is KYC mandatory?                                             | Optional for learning; required only for verified-student features                                                                                                                                                             | Phase 1                             | Product     |
| `D-MONETIZATION`      | Pricing and free allowance                                    | Free closed beta; decide tiers after beta retention data                                                                                                                                                                       | Post-beta                           | Product     |
| `D-MONOREPO`          | Merge the three repos                                         | Keep separate; add generated API types; revisit at ~10k DAU                                                                                                                                                                    | Phase 0                             | OPS         |
| `D-RUNTIME`           | `runtimeVersion` policy                                       | Fingerprint while native deps churn, then `appVersion`                                                                                                                                                                         | Phase 6                             | MOB         |
| `D-ANALYTICS`         | Analytics vendor                                              | PostHog Cloud (EU or self-host option)                                                                                                                                                                                         | Phase 6                             | Product     |
| `D-VOICE`, `D-PARENT` | Voice and family features                                     | Defer to v1.3 / v1.4–v1.5                                                                                                                                                                                                      | Now                                 | Product     |

---

## Appendix A — Phase dependency graph

```
Phase 0 ──► Phase 1 ──► Phase 2 ──► Phase 3 ──► Phase 4 ──► Phase 5
                │                                  │           │
                │                                  └──► Phase 7 ┘
                └──────────────────► Phase 8 (admin)
                                        │
Phase 2..8 ─────────────────────────► Phase 9 (hardening)
                                        │
                                        ▼
                                   Phase 10 (launch)

Phase 6 consumes the newest slice at all times; it is not a single gate at the end.
```

---

## Appendix B — Immediate next actions

1. **Treat the GMS bundles as fixtures, not a blocker (2026-12-02).** They are development examples and never ship, so start the pipeline against them now. Select the shipping curriculum later via task 1.0: written licence evidence, exam alignment, Burmese coverage, a one-chapter spike. Publishing waits; engineering does not.
2. ~~Fix D19, then finish D11.~~ **Done 2026-12-01.** `EmailService` boots with no key in development and fails in production; a production boot with `OTP_DEV_LOG=true` aborts.
3. ~~Tune D14.~~ **Done 2026-12-02.** OTP request and chapter move are 5/min; curriculum reads use `READ_THROTTLE` (20/s, 120/10 s, 600/min).
4. ~~Finish the env schema (D9 residual).~~ **Done 2026-12-02.** `src/common/env.validation.ts` validates required keys, formats and the production guards at boot.
5. **Wire the deploy gate, do not build CI.** Put lint and typecheck in the `build` script instead of adding `.github/workflows/`. No test stage ([Appendix C](#appendix-c--working-agreements)). **No project is linked to Vercel yet (2026-12-02)**, so link one or treat `pnpm build` as the gate until then. `content:lint` cannot gate a deploy because `curriculum/` is untracked — run it locally before a seed or publish.
6. ~~Commit the working tree.~~ **Done 2026-12-02** — backend `1c74122`, mobile `a016197`, both pushed; `pyin-nyar-admin` has an initial commit (`c6a0917`) but **no remote**.
7. **Create the ADRs** for `D-CURRICULUM`, `D-HOSTING` and `D-LLM`.
8. **Write `content/QUALITY.md`** from [§2.5](#25-curriculum-corpus) for the **GMS development fixtures**: per-book gaps, 11 empty refs, heading noise, page map. Replace it with the shipping corpus baseline once task 1.0 lands.
9. **Close the remaining register items:** D15 is fixed (conversation `language` defaults to the account language); D16 (mobile `FormData`/SSE transport) stays deferred to Phase 2/3. The mobile placeholder arrays are labelled `// MOCK:` and the corpus fixture in `prisma/seed/curriculum/catalog.ts` is marked dev-only (R4, [ADR 0001](adr/0001-curriculum-source.md)).

---

## Appendix C — Working agreements

- **No automated tests.** Do not add unit, integration or e2e specs, a test-runner config, or test-only dependencies. Verify manually against staging and record the smoke path. Adopted 2026-12-01; reversing it needs an explicit decision.
- **No `userId` from the body.** Identity comes from the token. Ever.
- **No prompt change without a version bump** and an eval run.
- **No destructive migration** without a backup and a documented forward-fix.
- **No new dependency** before checking whether Nest, Expo or React already does it.
- **No scope addition** without moving something of equal size to post-v1.
- **No content publish** without a licence, a non-empty body and a passing lint.
- **Vercel is the intended CI, not yet a linked one.** No project is linked to Vercel as of 2026-12-02, so `pnpm build` / `npx tsc --noEmit` is the local gate until one is. No `.github/workflows/`, no GitHub Actions, no separate lint or test stage; gates live in the `build` script so a deploy enforces them.
- **Example content never ships.** The `curriculum/` bundles are development fixtures. Seeding them into production, or letting their structure justify a schema or API choice, is a defect.
- **Deterministic code owns truth.** The model never computes grades, mastery or quotas.
- **Ship weekly to staging**; production only through the pipeline.

---

## Appendix D — Corpus baseline

Measured import result against the **GMS development fixtures** (`pnpm content:lint --report` and `pnpm db:seed:curriculum --dry-run`, 2026-12-02) — a pipeline test, not launch content. Re-run the lint and rewrite this table when task 1.0 selects the shipping corpus ([§2.5](#25-curriculum-corpus) holds the detailed inventory).

| Expectation            | Measured value                                                                                                     |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Chapters               | 55 total — Myanmar 9, English 20 (12 units + 4 reviews + 4 poems), Maths 11, Physics 13, Chemistry 2               |
| Lessons                | 192 before filtering; **115 with a body** (Myanmar 15/30, English 53/55, Maths 43/43, Physics 0/60, Chemistry 4/4) |
| Empty image refs       | 11 — English 1, Maths 1, Chemistry 9                                                                               |
| `$$` delimiters        | Maths 2,068 (1,034 blocks, balanced); Chemistry 142 (71 blocks, balanced); Myanmar/English/Physics 0               |
| Duplicate headings     | 64 — Myanmar 9, English 29, Maths 24, Chemistry 2                                                                  |
| Lessons with no body   | 77 — Physics 60, Myanmar 15, English 2                                                                             |
| Publishable on day one | **None** — fixtures are never published; the shipping corpus decides this                                          |
| Structure only         | Physics (TOC, no bodies) and Chemistry (pp. 20–40)                                                                 |

Per-subject notes: **Myanmar** (Surya OCR, 155 pages, Burmese section structure, 16 image refs, watch line-height and zero-width spaces; the importer recovers 30 lessons but only 15 have a body); **English** (mixed extraction, 434 headings, 102 image refs of which 1 is empty, reviews and poems are separate lesson kinds); **Mathematics** (Surya OCR, 2,068 `$$` delimiters = 1,034 display blocks, `#### Example`/`#### Solution` heading noise, one unreferenced `G-12 Math Figures.ai` design source to skip); **Physics** (front matter only — the TOC yields 13 named chapters and 60 lessons with no bodies); **Chemistry** (starts §1.5, 9 empty image refs, exercise groups promoted to headings).

---

## Appendix E — Feature traceability (spec → plan)

[`FEATURE-SPEC.md`](./FEATURE-SPEC.md) owns the product definition. This appendix maps every spec feature to the phase that delivers it and records what exists today. Update it when a phase ships or a spec section changes.

### E.1 Core features (§4 of the spec)

| Spec | Feature                      | Delivered by                                              | Status today                                                        |
| ---- | ---------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------- |
| §4.1 | AI Tutor chat                | Phase 2                                                   | Not started — `src/conversation` is DTOs only                       |
| §4.2 | Guided teaching (Teach Me)   | Phase 2                                                   | Not started — no `TeachSession`                                     |
| §4.3 | Homework and question helper | Phase 3                                                   | Not started — `Upload` model only                                   |
| §4.4 | Materials and document tutor | v1.2 (post-v1)                                            | Out of MVP; pasted text rides Phase 3                               |
| §4.5 | Quiz and practice generator  | Phase 4                                                   | Not started — admin list/create only                                |
| §4.6 | Progress and topic mastery   | Phase 5 (+7)                                              | Not started — `MasteryScore` model only                             |
| §4.7 | Personalised study plan      | Phase 5 (v1.1)                                            | Not started — models and DTOs only                                  |
| §4.8 | Burmese and English support  | Phase 1 (catalogue, typography) + Phase 2 (prompt policy) | Partial — `Language` enum on `User`/`Conversation`; no UI catalogue |

### E.2 Cross-cutting requirements (§5 of the spec)

| Spec | Requirement                                         | Delivered by                         | Status today                                             |
| ---- | --------------------------------------------------- | ------------------------------------ | -------------------------------------------------------- |
| §5.1 | Burmese-first onboarding, Unicode typography        | Phase 1                              | Partial — Burmese strings hardcoded per screen           |
| §5.2 | Mobile-first, low bandwidth, offline tolerance      | Phase 1 (cache) + Phase 6            | Partial — typed client and refresh exist; no persistence |
| §5.3 | Affordable access, limits shown before they are hit | Phase 2 quotas                       | Not started                                              |
| §5.4 | Curriculum localisation and provenance              | Phase 1 (importer, `SourceDocument`) | Partial — imported, no provenance or licence fields      |

### E.3 Later-phase and operational areas (§6–§10 of the spec)

| Spec | Area                         | Plan decision                                                          |
| ---- | ---------------------------- | ---------------------------------------------------------------------- |
| §6   | Voice features               | v1.3; non-goal for v1                                                  |
| §7   | Parent and teacher tools     | v1.4 / v1.5; non-goal for v1                                           |
| §8   | Gamification                 | Phase 7; no leaderboards, no pressure tactics                          |
| §9   | Admin and content management | Phase 8 for the UI; admin APIs for KYC, content and quiz already exist |
| §10  | Safety, privacy, trust       | Phase 9; only encrypted KYC PII exists today                           |

### E.4 MVP checklist mapping (§11 of the spec)

| Bucket | Item                                                                   | Plan location                | Status                                                          |
| ------ | ---------------------------------------------------------------------- | ---------------------------- | --------------------------------------------------------------- |
| Must   | Burmese and English interface                                          | Phase 1 (1.9)                | Not started                                                     |
| Must   | Student account and learner profile                                    | Shipped + Phase 1 onboarding | **Done / partial** — auth and profile read exist, no write path |
| Must   | AI tutor chat                                                          | Phase 2                      | Not started                                                     |
| Must   | Guided Teach Me                                                        | Phase 2                      | Not started                                                     |
| Must   | Text-based homework helper                                             | Phase 3 (3.5)                | Not started                                                     |
| Must   | Image upload + OCR with confirmation                                   | Phase 3                      | Not started                                                     |
| Must   | Basic PDF/text support                                                 | Phase 3 (text) / v1.2 (PDF)  | Not started                                                     |
| Must   | Quiz generation from topic or lesson                                   | Phase 4                      | Not started                                                     |
| Must   | Explanations and mistake review                                        | Phase 4                      | Not started                                                     |
| Must   | Basic learning history                                                 | Phase 4                      | Not started                                                     |
| Must   | Basic topic-level progress                                             | Phase 5                      | Not started                                                     |
| Must   | AI usage limits and cost monitoring                                    | Phase 2                      | Not started                                                     |
| Must   | Answer reporting and feedback                                          | Phase 2 (2.6)                | Not started                                                     |
| Must   | Privacy policy, terms, account deletion                                | Phase 9                      | Not started                                                     |
| Should | Study recommendations                                                  | Phase 5 (v1.1)               | Not started                                                     |
| Should | Flashcards, saved notes                                                | v1.2 — see E.5 gap 2         | Not started                                                     |
| Should | Daily practice                                                         | v1.1                         | Not started                                                     |
| Should | Offline cached materials                                               | Phase 6                      | Not started                                                     |
| Should | Streak and daily goal                                                  | Phase 7                      | Not started                                                     |
| Later  | Voice, exam simulation, parents, teachers, org plans, wider curriculum | §20 roadmap                  | Deferred by design                                              |

### E.5 Known spec ↔ plan gaps

1. **PDF/text support** — §11 lists it as must-have; the plan ships text in MVP and PDF in v1.2.
2. **Flashcards and saved notes** — §11 should-have but absent from v1.3's non-goals; now explicitly v1.2.
3. **Burmese-first UI** — §5.1 has no owner in the spec; task 1.9 covers onboarding and navigation only.
4. **Question types** — §4.5 lists matching and step-by-step; MVP supports MCQ, TRUE_FALSE, FILL_BLANK; the spec is annotated to match.
5. **Learning metrics** — §13 asks for assessment-to-assessment improvement; MVP instruments the funnel, attempts, accuracy and mastery movement; the comparative metric arrives with mastery baselines in v1.1.

### E.6 MVP cut decisions

| Gap                        | Resolution                                                                                            |
| -------------------------- | ----------------------------------------------------------------------------------------------------- |
| 1. PDF/text support        | MVP ships pasted text; PDF is v1.2. The spec's must-have is satisfied by text.                        |
| 2. Flashcards, saved notes | v1.2; explicitly not MVP.                                                                             |
| 3. Burmese-first UI        | Task 1.9 adds a Burmese/English string catalogue for onboarding and navigation only.                  |
| 4. Question types          | MVP = MCQ, TRUE_FALSE, FILL_BLANK; `FEATURE-SPEC.md` §4.5 annotated accordingly.                      |
| 5. Learning metrics        | Funnel, attempts, accuracy and mastery movement in MVP; assessment-to-assessment improvement is v1.1. |

MVP excludes, by decision: Physics and Chemistry bodies, study plans, gamification, the admin application, PDF ingestion, short-answer and matching questions, translate, daily practice, staged rollout and a pen test. Each is scheduled in [§20](#20-post-v1-roadmap) or its phase, and must not be pulled into MVP without removing something of equal size ([Appendix C](#appendix-c--working-agreements)).
