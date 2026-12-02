# Pyin Nyar — Implementation Plan

> **Source of truth:** [`FEATURE-SPEC.md`](./FEATURE-SPEC.md) defines *what* to
> build and *why*. This document defines *how and in what order* to build it
> from scratch. Where the two disagree, the spec wins and this plan is corrected.
>
> **Status:** Draft v1.0 · 2026-12-02
> **Audience:** engineering, product, content
> **Scope:** planning only — this document contains no implementation code.

---

## How to use this document

- Every task has an ID (`P<phase>-<n>`) and cites the spec section it satisfies.
- MVP is the cut line: everything marked **MVP** ships first; everything else is
  explicitly deferred.
- Each phase ends with **acceptance criteria** taken from the spec's own
  acceptance language, plus a manual smoke path.
- If a requirement is not in the spec, it does not enter the plan without a
  logged decision in [Appendix C](#appendix-c--decision-log).
- Estimates are gross engineering effort for **one developer, full-time**. They
  are not calendar dates; see [§17](#17-timeline--milestones).

---

## 1. Starting point and assumptions

| Assumption | Value | Why |
| --- | --- | --- |
| Build model | Rebuild beside the current tree | The rebuild lands in `apps/api`, `apps/mobile`, `apps/admin`. Working auth and curriculum CRUD are ported in; grandfathered out-of-scope modules stay behind. Logged as `D-BUILD-TARGET` (§4). |
| Stack | NestJS + Prisma + PostgreSQL (backend), Expo/React Native (mobile), React + Vite (admin) | Continuity lowers delivery risk. Logged as `D-STACK` (§4). |
| Primary audience | Grade 12 / matriculation students | Spec §2 "Initial audience recommendation"; logged as `D-AUDIENCE` (§4). |
| Initial content | Grade 12 Maths, English and Physics | Spec §2 and §5.4; logged as `D-SUBJECTS`. Original bilingual lessons are primary, licensed sources secondary (`D-RIGHTS`). |
| Team size | 1 developer + part-time content reviewer | Estimates scale linearly; see §17. |
| Testing | Manual smoke paths + AI eval sets | Reflects the workspace working agreement; see §16. |
| MVP definition | All of spec §11 "Must have" | §3 below. |

**Deliberately excluded** because the spec does not require them: student
KYC/document verification, human-teacher chat or a teacher directory, payments,
and a public content marketplace. Any of these is new spec work first, plan work
second.

---

## 2. Product summary

Pyin Nyar is a bilingual AI learning companion for Myanmar students (spec §16).
It should behave like a patient tutor — diagnose the learner's level, explain one
idea at a time, ask questions, correct misunderstandings, and recommend the next
useful activity — not like a chatbot that dumps answers.

**Core loop (spec §16):**

```
Learn → Practise → Check understanding → Identify gaps → Review → Learn again
```

**Principles → build implications (spec §1):**

| Principle (spec §1) | What it forces in the build |
| --- | --- |
| Teach, don't just answer | Hint ladder and Teach Me state machine are core, not add-ons (§7.2, §7.4). |
| Accessible in Myanmar | Bilingual UI, Unicode Myanmar, low-bandwidth behaviour (§9.3). |
| Grounded in learning materials | Lesson/document grounding with citations and "not found" behaviour (§7.3). |
| Personalized, but transparent | Mastery labels, explainable recommendations (§7.6). |
| Safe for students | Age-appropriate responses, reporting, deletion, data minimization (§7.12, §11). |
| Affordable to operate | Small/large model routing, quotas, cost telemetry (§7.10). |

**Primary navigation (spec §3):** Home, AI Tutor, My Learning, Practice,
Profile. Secondary actions live inside subject and lesson screens.

---

## 3. MVP definition

**MVP in one sentence:** a student can onboard in Burmese or English, read a
lesson, ask the AI tutor questions grounded in that lesson, complete a guided
"Teach Me" session, photograph or paste a homework question and get hint-first
help, take a generated quiz, see topic-level progress, report a bad answer, and
delete their account.

### 3.1 In MVP (spec §11 "Must have")

| # | Must-have (spec §11) | Delivered by |
| --- | --- | --- |
| 1 | Burmese and English interface | P0-3, P1-7 |
| 2 | Student account and basic learner profile | P0-2, P0-6 |
| 3 | AI tutor chat | P1-3, P1-4 |
| 4 | Guided "Teach Me" mode | P1-5 |
| 5 | Text-based homework helper | P2-4 |
| 6 | Image question upload with OCR and confirmation | P2-5 |
| 7 | Basic PDF/text learning support | P3-1 |
| 8 | Quiz generation from a topic or lesson | P2-1 |
| 9 | Answer explanations and mistake review | P2-2, P2-3 |
| 10 | Basic learning history | P1-6 |
| 11 | Basic topic-level progress | P4-1 |
| 12 | AI usage limits and cost monitoring | P1-3, P1-8 |
| 13 | Answer reporting and feedback | P1-4, P1-9 |
| 14 | Privacy policy, terms, and account deletion | P0-7, R-1, R-2 |

### 3.2 Out of MVP

| Deferred item | Spec source | Target |
| --- | --- | --- |
| Personalized study plans | §4.7, §11 Should | v1.1 |
| Flashcards and saved notes | §11 Should | v1.1 |
| Daily practice, streaks, daily goal | §8, §11 Should | v1.1 |
| Offline caching of lessons | §11 Should | v1.1 |
| Adaptive question difficulty | §14 Phase 4 | v1.1 |
| XP, badges, leaderboards | §8 | Later |
| Voice tutor, speaking coach | §6, §11 Later | Later |
| Full exam simulation | §11 Later | Later |
| Parent / teacher dashboards, school plans | §7, §11 Later | Later |
| Expanded curriculum library | §11 Later | Later |

### 3.3 MVP exit criteria

1. Journeys A, B and C (spec §12) pass end to end on a real device with real
   ingested content.
2. Language switch (Burmese ↔ English) preserves progress and conversation
   history.
3. The tutor never presents an unverified claim as a textbook fact and never
   invents a reference (spec §4.1 acceptance).
4. Guided mode withholds the full answer until the learner asks for it (spec
   §4.2 acceptance).
5. Uncertain OCR text is flagged and confirmed before solving (spec §4.3).
6. Every generated quiz question has an expected answer and an explanation
   (spec §4.5 acceptance).
7. Usage remaining is visible before the learner hits the limit (spec §5.3, §11).
8. Account deletion removes database rows *and* stored objects (spec §10).
9. Report-answer reaches an admin queue with enough context to act (spec §9).
10. Build gate (install → lint → typecheck → compile) is green.

---

## 4. Decisions from spec §15

These gate sequencing. Every decision below is logged as of 2026-12-02; the
"Decided" column records the outcome, and [`DECISIONS.md`](./DECISIONS.md) holds
the rationale and the options considered. `D-BUYER` and `D-OCR` stay deferred by
design.

| ID | Decision (spec §15) | Decided | Blocks | Deadline |
| --- | --- | --- | --- | --- |
| D-AUDIENCE | Which student group first? | Grade 12 / matriculation | Content, onboarding | Before Phase 1 |
| D-SUBJECTS | Which grades/subjects/curricula? | Grade 12 Maths, English, Physics | Content pipeline | Before Phase 1 |
| D-LANGUAGE | Burmese-first, English-first, or selectable? | Selectable, Burmese-first (Unicode default) | i18n, onboarding | Before P0-3 |
| D-RIGHTS | Which textbooks can be used legally? | Mixed: original bilingual in-house + licensed sources with digital and Burmese adaptation rights | Publishing | Before first publish |
| D-DEVICES | Target devices / network profiles | Android 10+, 3 GB RAM; 3G-class networks | Mobile perf budget | Before P1-2 |
| D-FREE | What free daily AI allowance? | 25 AI turns/day per learner, reset 00:00 MMT, failures refunded | Quotas | Before P1-8 |
| D-BUYER | Parents, students, schools, or mix? | Deferred; free students first, no payments in MVP | Pricing | Post-MVP |
| D-OCR | Are Burmese OCR capabilities good enough? | Deferred to the P2-5 eval gate | Homework, voice | Before P2-5 ships |
| D-STACK | Confirm the stack above | NestJS + Prisma + Postgres; Expo; Vite | Everything | Before P0-1 |
| D-LLM | Which model provider(s)? | Dual-tier routing behind an `AiProvider` adapter | AI layer | Before P1-3 |
| D-HOST | Hosting and object storage | Supabase Postgres + Cloudflare R2 + Railway/VPS + Resend, `ap-southeast-1` | Infra | Before P0-1 |
| D-BUILD-TARGET | Where does the rebuild happen? (not spec §15) | New directories beside the old (`apps/*`), porting auth and content CRUD | P0-1 | Before P0-1 |

---

## 5. Architecture

### 5.1 System shape

```mermaid
flowchart TD
  Mobile[Mobile app] --> API[API service]
  Admin[Admin app] --> API
  API --> DB[(PostgreSQL)]
  API --> Storage[(Object storage)]
  API --> LLM[LLM provider]
  API --> OCR[OCR provider]
  API --> Mail[Email provider]
  API --> Queue[(Job queue)]
  Queue --> Worker[Job worker]
  Worker --> OCR
  Worker --> Storage
```

- **One API service** owns auth, curriculum, conversations, uploads, quizzes,
  mastery, plans, usage and admin endpoints.
- **A small worker** handles long-running work: OCR, PDF extraction, quiz
  generation, document chunking. The API never blocks a request on these.
- **Object storage** holds images and PDFs; the database holds extracted text,
  confidence and page references, never the binary.
- **Streaming** for tutor responses uses server-sent events (SSE), so the mobile
  client renders tokens progressively on slow links (spec §5.2).

### 5.2 Backend module layout

```
src/
  auth/            OTP, password, Google, refresh, reset, account deletion
  profile/         learner profile, preferences, onboarding state
  curriculum/      subjects, chapters, lessons, published-only reads
  content/         provenance, licensing, review/publish workflow
  ai/              provider adapter, prompt policy, routing, token accounting
  conversation/    tutor chat + Teach Me session state
  upload/          image/PDF/text intake, storage, retention
  homework/        OCR confirmation, hint ladder, similar-question
  document/        document chunks, grounding, document actions
  quiz/            generation, attempts, grading, mistake review
  mastery/         estimates, labels, weakness detection
  studyplan/       plans and items (v1.1)
  usage/           quotas, allowance, cost telemetry
  feedback/        ratings and answer reports
  admin/           content, reports, eval, model config, users, audit
  common/          guards, validation, throttling, logging, errors
```

Rule: a module ships only when a mobile or admin screen consumes it.

### 5.3 Environments

| Environment | Purpose | Data |
| --- | --- | --- |
| Local | Development | Seeded fixture content; fake providers |
| Staging | Weekly smoke, device builds | Real API, small real corpus, beta testers |
| Production | Public release | Licensed corpus only |

No test content, no fixture corpus and no mock AI responses in production.

---

## 6. Domain model

Grouped by the spec feature that justifies each entity. Fields listed are the
minimum needed for the MVP; add fields only when a screen consumes them.

### 6.1 Identity and account (spec §2, §10)

| Entity | Purpose | Key fields |
| --- | --- | --- |
| `User` | Account | id, email, passwordHash?, googleId?, role, locale, grade?, createdAt, deletedAt? |
| `Session` | Revocable refresh sessions | userId, tokenHash, userAgent, ip, expiresAt, revokedAt |
| `OtpChallenge` | Email OTP | email, purpose, codeHash, attempts, expiresAt, consumedAt |
| `Profile` | Learner profile | userId, studyGoal, targetExam, dailyTarget, streakDays, lastActiveAt |
| `Consent` | Guardian/age consent (spec §10) | userId, policyVersion, acceptedAt, guardianEmail? |
| `AuditLog` | Sensitive admin actions (spec §9) | actorId, action, targetType, targetId, metadata, createdAt |

### 6.2 Curriculum and provenance (spec §5.4, §9)

| Entity | Purpose | Key fields |
| --- | --- | --- |
| `Subject` | Top-level subject | name, code, grade, status |
| `Chapter` | Ordered chapter | subjectId, name, order |
| `Lesson` | Ordered lesson with body | chapterId, name, order, content (markdown), status |
| `SourceDocument` | Provenance | title, edition, language, publisher, licence, licenceEvidence, reviewStatus |
| `ContentReview` | Educator review record | sourceDocumentId, reviewerId, decision, notes, reviewedAt |

All curriculum reads are **published-only**; drafts are visible to admins only.

### 6.3 Tutor and Teach Me (spec §4.1, §4.2)

| Entity | Purpose | Key fields |
| --- | --- | --- |
| `Conversation` | Chat or guided session | userId, title, mode (`TUTOR`/`TEACH_ME`/`HOMEWORK`), language, subjectId?, chapterId?, lessonId?, documentId? |
| `Message` | One turn | conversationId, role, content, model, promptTokens, completionTokens, confidence, citations |
| `TeachMeSession` | State machine | conversationId, topic, style (`SOCRATIC`/`STEP_BY_STEP`/`EXAMPLE_FIRST`/`REVISION`), step, recap, nextAction |
| `MessageFeedback` | Rating/report | messageId, userId, rating?, reportReason?, note?, status |

### 6.4 Uploads, homework and documents (spec §4.3, §4.4, §5.2)

| Entity | Purpose | Key fields |
| --- | --- | --- |
| `Upload` | Raw image/PDF/text | userId, kind, storageKey, mimeType, size, extractedText, ocrConfidence, confirmedByUser, retentionUntil |
| `Document` | Grounding source | userId, title, sourceUploadId?, extractedText, pageMap |
| `DocumentChunk` | Retrievable unit | documentId, page?, text, embedding (optional) |

### 6.5 Quizzes (spec §4.5)

| Entity | Purpose | Key fields |
| --- | --- | --- |
| `Quiz` | Generated or curated set | userId?, subjectId?, chapterId?, lessonId?, documentId?, difficulty, mode, source |
| `Question` | One item | quizId, type, prompt, options, answer, answerSpec, explanation, difficulty, topic, order, points |
| `QuizAttempt` | A run | userId, quizId, status, score, startedAt, completedAt |
| `Answer` | One response | attemptId, questionId, userAnswer, isCorrect, timeSpentSec |

`answerSpec` exists because fill-in-the-blank and short answers need
normalisation rules a bare string cannot express.

### 6.6 Mastery and plans (spec §4.6, §4.7)

| Entity | Purpose | Key fields |
| --- | --- | --- |
| `MasteryScore` | Evidence-based estimate | userId, scopeType, scopeId, score, evidenceCount, lastSeenAt |
| `StudyPlan` | Goal plan (v1.1) | userId, title, goal, status, startDate, targetDate |
| `StudyPlanItem` | One task (v1.1) | planId, subjectId?, lessonId?, dueDate, completed, notes |

Mastery stores evidence, not just a number: score, count, recency and difficulty
mix are retained so the label can be recomputed and explained.

### 6.7 Usage and cost (spec §5.3, §11)

| Entity | Purpose | Key fields |
| --- | --- | --- |
| `UsageLog` | Per-call accounting | userId, action, model, promptTokens, completionTokens, costMicros, latencyMs, success, createdAt |
| `Quota` | Allowance policy | scope (global/user), dailyLimit, window, active |

### 6.8 Evaluation (spec §9 "AI quality management")

| Entity | Purpose | Key fields |
| --- | --- | --- |
| `EvalQuestion` | Golden test prompt | subjectId?, topic, prompt, rubric, expectedTraits |
| `EvalRun` | Result of a prompt/model change | model, promptVersion, score, regressions, runAt |

### 6.9 Data retention

| Data | Retention | Spec ref |
| --- | --- | --- |
| Raw uploads | 30 days unless attached to a saved document | §10 |
| Extracted text | Life of the document or account | §10 |
| Conversations | Until user deletes or account deletion | §10 |
| Usage logs | 12 months, then aggregate only | §9, §10 |
| Audit logs | 24 months | §9 |

Retention is enforced by a scheduled job, not by convention.

---

## 7. AI layer

### 7.1 Provider abstraction and routing

- One `AiProvider` interface: `complete`, `stream`, `vision`, `embed`.
- A router picks a **small model for simple tasks** (short explanations,
  classification, formatting) and a **larger model for hard reasoning**
  (multi-step maths, ambiguous questions) — spec §5.3.
- Prompts are versioned; no prompt change ships without an eval run (spec §9).
- Deterministic code owns grading, mastery and quotas; the model never computes
  them (spec §16, §4.6).

### 7.2 Tutor policy (spec §4.1, §4.2)

System policy must:

1. Respond in the learner's chosen language unless asked otherwise.
2. Separate **verified** (grounded in a lesson/document) from **general**
   knowledge; never invent textbook references.
3. Ask a short clarification when the question is ambiguous.
4. Keep the current lesson context across follow-ups.
5. In guided mode, withhold the full answer; hints and steps first.
6. Offer the supported controls: explain more simply, give an example, show the
   steps, ask me a question, give a hint, summarize, switch language.

Teach Me is a **state machine**, not a prompt: ask goal → optional prior-knowledge
check → explain one concept → example → ask learner to apply → hint if stuck →
correct misunderstanding → check-for-understanding → recap + next action
(spec §4.2).

### 7.3 Grounding (spec §4.4, §5.4)

- Lesson/document scope is passed explicitly into the prompt.
- Retrieval over `DocumentChunk` and lesson body; cite page or section when
  reliably known.
- If the answer is not in the material, say so and label any general knowledge.
- No passage may be served verbatim unless its licence permits it; the publish
  step records that permission.

### 7.4 Homework hint ladder (spec §4.3, §10 academic integrity)

Ordered levels: restate the question → identify required knowledge → hint →
step-by-step → full worked solution. The learner must explicitly request a
higher level. Similar-question generation is offered at the end.

### 7.5 Quiz generation and grading (spec §4.5)

- Generate only from a selected lesson, a document, or a declared topic.
- Every question carries `answer` + `explanation`; reject generations that do
  not.
- Avoid questions with multiple defensible answers; validate before showing.
- Grading is deterministic (normalisation rules per type), never model-judged,
  except short answers, which are deferred to v1.1.

### 7.6 Mastery estimation (spec §4.6)

- Inputs: attempts, correctness, question difficulty, recency, consistency.
- Output: a label — **Learning**, **Developing**, **Confident** — plus the
  evidence behind it.
- Never show a precise percentage as if it were a formal grade; explain that
  estimates are indicators.

### 7.7 Study plan generation (spec §4.7) — v1.1

Generate from available lessons and current mastery, break goals into small
dated tasks, and re-plan when sessions are missed. Deterministic scheduling; the
model only drafts prose rationale.

### 7.8 OCR (spec §4.3, §5.2)

- Image intake compresses before upload, shows progress, and supports retry.
- OCR returns text **and confidence**; low confidence triggers a confirmation
  screen before any solving.
- Burmese and English are both attempted where the provider supports it; quality
  is validated against an eval set before release (D-OCR).
- Calculation answers show working and, where possible, verify the result.

### 7.9 Streaming contract (spec §5.2)

- SSE frames: `token`, `citation`, `usage`, `done`, `error`.
- Client cancels cleanly; a cancelled stream still logs usage up to cancellation.
- Failures retry once, then surface as a recoverable error; failed calls are not
  charged to the learner (spec §5.3).

### 7.10 Quotas and cost control (spec §5.3)

- Per-learner daily allowance, visible before it is exhausted.
- Small-model routing for cheap tasks; larger model reserved.
- Cached/common answers where safe.
- Cost per active student-day is tracked with an explicit ceiling.

### 7.11 Evaluation harness (spec §9)

- Golden question sets per subject: explanation quality, grounding, language
  correctness, refusal/safety behaviour.
- Prompt or model changes produce an `EvalRun`; regressions block release.
- User-reported answers are sampled into the eval backlog.

### 7.12 Safety policy (spec §10)

- Age-appropriate language; no pretending to be a human teacher; no claims of
  infallibility.
- Refuse requests for passwords, financial data or unnecessary personal data.
- Label AI-generated explanations, quizzes and plans.
- Prompt-injection and document-content instructions are never treated as
  system instructions.

---

## 8. API surface

All routes under `/v1`. Identity comes from the token, never the body. Responses
use one envelope: `{ success, message?, data }`.

### 8.1 Auth and account (spec §2, §10)

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/auth/otp/request` | Request signup/reset OTP |
| POST | `/auth/sign-up` | Create account with OTP |
| POST | `/auth/login` | Email + password |
| POST | `/auth/google` | Google sign-in |
| POST | `/auth/refresh` | Rotate refresh token |
| POST | `/auth/logout` | Revoke one session |
| POST | `/auth/logout-all` | Revoke all sessions |
| POST | `/auth/password/reset/request` | Start reset |
| POST | `/auth/password/reset/confirm` | Finish reset |
| GET | `/auth/me` | Current user |
| DELETE | `/account` | Delete account, rows and objects |

### 8.2 Profile and onboarding (spec §3, §4.7)

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/profile` | Read profile |
| PATCH | `/profile` | Update goal, target exam, daily target |
| PATCH | `/profile/preferences` | Language, grade |
| POST | `/onboarding/complete` | Mark onboarding done |

### 8.3 Curriculum (spec §5.4, §9)

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/subjects` | Published subjects |
| GET | `/subjects/:id/chapters` | Published chapters |
| GET | `/chapters/:id/lessons` | Published lessons |
| GET | `/lessons/:id` | Lesson body + source metadata |

### 8.4 Tutor and Teach Me (spec §4.1, §4.2)

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/conversations` | History |
| POST | `/conversations` | Start chat/guided session |
| GET | `/conversations/:id` | Messages |
| PATCH | `/conversations/:id` | Title, language, scope |
| DELETE | `/conversations/:id` | Delete |
| POST | `/conversations/:id/messages` | Send message (SSE) |
| POST | `/messages/:id/feedback` | Rate or report |
| POST | `/teach-me/sessions` | Start guided session |
| GET | `/teach-me/sessions/:id` | Session state |
| POST | `/teach-me/sessions/:id/turn` | Answer or continue |
| POST | `/teach-me/sessions/:id/end` | Recap + next action |

### 8.5 Uploads and homework (spec §4.3, §5.2)

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/uploads` | Upload image/PDF/text (compressed, resumable-friendly) |
| GET | `/uploads/:id` | Status, extracted text, confidence |
| PATCH | `/uploads/:id/extracted-text` | Confirm/correct OCR text |
| POST | `/homework/:uploadId/hint` | Hint level 1–3 |
| POST | `/homework/:uploadId/solution` | Step-by-step or full solution |
| POST | `/homework/:uploadId/similar` | Similar practice question |

### 8.6 Documents (spec §4.4)

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/documents` | Create from upload or pasted text |
| GET | `/documents` | List |
| GET | `/documents/:id` | Detail + chunks/pages |
| DELETE | `/documents/:id` | Delete |
| POST | `/documents/:id/actions` | explain / summarize / define / flashcards / quiz / ask |

### 8.7 Quizzes and attempts (spec §4.5)

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/quizzes/generate` | From lesson, document or topic |
| GET | `/quizzes/:id` | Quiz metadata |
| POST | `/quizzes/:id/attempts` | Start attempt |
| PATCH | `/attempts/:id/answers` | Submit one answer |
| POST | `/attempts/:id/complete` | Finish, score, explanations |
| GET | `/attempts/:id` | Results |
| GET | `/attempts` | History |
| GET | `/practice/mistakes` | Review mistakes |

### 8.8 Progress, plans and usage (spec §4.6, §4.7, §5.3)

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/progress/summary` | Study time, lessons, attempts, accuracy, streak |
| GET | `/progress/mastery` | Mastery tree with labels |
| GET | `/progress/weaknesses` | Topics recommended for review |
| GET/POST | `/study-plans` | List / create (v1.1) |
| PATCH | `/study-plans/:id` | Edit or pause (v1.1) |
| PATCH | `/study-plans/:id/items/:itemId` | Complete a task (v1.1) |
| GET | `/usage/today` | Remaining allowance |
| GET | `/usage/history` | Recent usage |

### 8.9 Admin (spec §9)

| Method | Path | Purpose |
| --- | --- | --- |
| CRUD + publish | `/admin/subjects`, `/admin/chapters`, `/admin/lessons` | Content management and status workflow |
| CRUD | `/admin/content/sources` | Provenance, licence, review status |
| GET/PATCH | `/admin/reports` | Answer-report queue and resolution |
| CRUD | `/admin/eval/questions`, `/admin/eval/runs` | AI quality management |
| GET/PATCH | `/admin/models` | Routing and limits |
| GET | `/admin/usage` | Tokens, latency, errors, cost |
| GET/PATCH | `/admin/users` | Status, deletion requests |
| GET | `/admin/audit-logs` | Sensitive-action history |

---

## 9. Mobile application

### 9.1 Screens (spec §3, §12)

| Area | Screens | Notes |
| --- | --- | --- |
| Onboarding | Welcome, language, grade/goal, permissions | Burmese-first, skip-safe |
| Auth | Login, signup + OTP, reset | Google optional |
| Home | Continue learning, daily goal, recommended activities | Spec §3 |
| AI Tutor | Conversation list, chat, Teach Me | Streaming, response controls |
| My Learning | Subjects → chapters → lessons, lesson reader | Markdown, images, LaTeX |
| Practice | Quiz config, quiz runner, results, mistakes | Spec §4.5 |
| Homework | Camera/pick, crop, OCR confirm, hint ladder | Spec §4.3 |
| Documents | List, document actions, ask-about-doc | Spec §4.4 |
| Progress | Summary, mastery tree, weaknesses | Labels, not percentages |
| Profile | Preferences, language, usage, privacy, delete | Spec §10 |

### 9.2 Screen states (spec §5.2)

Every data screen implements **loading**, **empty**, **error**, **offline** and
**retry**. A plausible fake is worse than an honest empty state, so mock data
must be labelled and removed before a screen is considered done.

### 9.3 Language and typography (spec §5.1)

- Onboarding and navigation are Burmese-first; language is switchable without
  losing progress.
- All strings come from a Burmese/English catalogue; no literals in screens.
- Unicode Myanmar only. Legacy Zawgyi content is detected and converted at
  ingest, never stored.
- Test font rendering, line wrapping, punctuation and mixed-language text on
  common Android devices before release.

### 9.4 Low bandwidth (spec §5.2)

- Compress images before upload; show progress; allow retry.
- SSE for tutor responses; no polling loops.
- Cache the last-opened lesson and non-sensitive material.
- Audio and video are never required for core learning.

### 9.5 Journey walkthroughs (spec §12)

- **Journey A (tutor):** Home → subject → tutor → explanation → check question →
  saved to history.
- **Journey B (photo):** Homework → camera → OCR → confirm text → hint or
  explain → similar question.
- **Journey C (exam):** Subject + target date → generated plan (v1.1) → lessons
  and quizzes → topic performance → prioritised review.

---

## 10. Admin application

The admin app exists to operate the product responsibly (spec §9):

| Area | Screens |
| --- | --- |
| Content | Subjects, chapters, lessons; draft/review/published/archived |
| Provenance | Source documents, edition, licence evidence, review records |
| AI quality | Answer reports queue, eval questions, eval runs, prompt/model config |
| Cost | Token usage, latency, error rate, cost per action/model |
| Users | Account status, deletion requests, role assignment |
| Audit | Sensitive-action log |

Admin endpoints ship only alongside the screen that consumes them.

---

## 11. Cross-cutting requirements matrix

| Spec requirement | Implementation | Verification |
| --- | --- | --- |
| §5.1 Unicode Myanmar, fonts, wrapping | String catalogue, Unicode-only storage, Android device matrix | Manual device pass |
| §5.1 Language switch preserves progress | Language in profile, not conversation history | Switch mid-session test |
| §5.2 Mobile-first, lightweight | No heavy animation; compressed images; cached lessons | Low-end device + throttled network |
| §5.2 Upload progress and retry | Upload UI states, resumable retry | Kill network mid-upload |
| §5.2 Clear loading/empty/offline/error | Five-state requirement per screen | Screen-by-screen checklist |
| §5.3 Free allowance visible before limit | `/usage/today` call on Home | Exhaust quota test |
| §5.3 Don't charge for failures | Usage log records `success`; quota refund on failure | Forced provider error |
| §5.4 Content organised by level/subject/chapter/topic | Curriculum hierarchy + ordering | Browse test |
| §5.4 Source/edition/language/publication recorded | `SourceDocument` + `ContentReview` | Publish blocks without licence |
| §5.4 Reviewed by educators | Review workflow before publish | Publish attempt without review |
| §10 Data minimisation and retention job | Consent, retention config, purge job | Inspect rows after purge |
| §10 Account deletion (rows + objects) | `DELETE /account` orchestrates DB + storage | Delete and verify both |
| §10 Report-answer function | `MessageFeedback` + admin queue | Report → admin sees it |
| §10 AI labelling | UI badge on generated content | Visual check |
| §10 Academic integrity | Hint ladder, no instant full answer in guided mode | Guided-mode walkthrough |
| §9 Audit logs for sensitive actions | `AuditLog` on admin mutations | Admin action appears in log |

---

## 12. Work plan

Estimates are developer-days (dev-d) for one developer. **MVP** marks what is
in the MVP cut.

### Phase 0 — Foundations (prerequisite, not in spec §14) · 9 dev-d

| ID | Task | Spec ref | Est |
| --- | --- | --- | --- |
| P0-1 | Project scaffolding: `apps/api`, `apps/mobile`, `apps/admin`, env config, migrations baseline | — | 2 |
| P0-2 | Auth: OTP, password, Google, refresh rotation, logout, reset — ported from the existing backend | §2, §10 | 3 |
| P0-3 | i18n catalogue + Myanmar typography rules + language switch | §5.1 | 2 |
| P0-4 | Design system and navigation shell (Home/Tutor/My Learning/Practice/Profile) | §3 | 1 |
| P0-5 | Observability, rate limiting, security headers, error envelope | §10, §9 | 1 |
| P0-6 | Onboarding: language, grade, goal, profile creation | §3, §4.7 | 1 |
| P0-7 | Account deletion (rows + objects) and consent capture | §10 | 1 |
| P0-8 | Build gate: install → lint → typecheck → compile | — | 0.5 |

**Acceptance:** signup/login/reset work on device; language switch works;
onboarding creates a profile; deletion removes all traces; gate is green.

### Phase 1 — Learning foundation (spec §14 Phase 1) · 22 dev-d · **MVP**

| ID | Task | Spec ref | Est |
| --- | --- | --- | --- |
| P1-1 | Curriculum import: hierarchy, ordering, published-only reads | §5.4 | 4 |
| P1-2 | Lesson reader: markdown, images, LaTeX, source metadata | §5.4, §5.2 | 3 |
| P1-3 | AI provider adapter, routing, prompts v1, token accounting | §5.3, §9 | 4 |
| P1-4 | Tutor chat: streaming, lesson context, response controls, language, feedback/report | §4.1 | 5 |
| P1-5 | Teach Me state machine: styles, hinting, recap, next action | §4.2 | 4 |
| P1-6 | Conversation history: list, resume, delete | §4.1, §11 | 1 |
| P1-7 | Bilingual tutor behaviour and vocabulary support | §4.8, §5.1 | 2 |
| P1-8 | Usage quota + student-visible allowance | §5.3, §11 | 2 |
| P1-9 | Admin: answer-report queue (minimal) | §9 | 2 |

**Acceptance (spec §4.1, §4.2):** tutor answers in the selected language;
distinguishes verified from uncertain; keeps lesson context across follow-ups;
asks a clarification instead of guessing; guided mode withholds the full answer
until requested; every session ends with a recap and one next action; usage is
visible; reports reach the admin queue.

### Phase 2 — Active practice (spec §14 Phase 2) · 19 dev-d · **MVP**

| ID | Task | Spec ref | Est |
| --- | --- | --- | --- |
| P2-1 | Quiz generation: MCQ, TRUE_FALSE, FILL_BLANK; config; validation | §4.5 | 5 |
| P2-2 | Attempts, deterministic grading, explanations, history | §4.5 | 4 |
| P2-3 | Mistake review and retry of weak questions | §4.5 | 2 |
| P2-4 | Text homework helper with hint ladder | §4.3, §10 | 3 |
| P2-5 | Upload + OCR + confidence + confirm-text | §4.3, §5.2 | 4 |
| P2-6 | Basic progress dashboard: study time, lessons, attempts, accuracy | §4.6, §11 | 3 |

**Acceptance (spec §4.3, §4.5):** each question has an answer and explanation;
questions are relevant to the selected topic and level; ambiguous questions are
rejected; the hint ladder never reveals the full solution before it is
requested; uncertain OCR is flagged and confirmed; calculations show working;
the dashboard reports real activity.

### Phase 3 — Learning materials (spec §14 Phase 3) · 14 dev-d · **MVP**

| ID | Task | Spec ref | Est |
| --- | --- | --- | --- |
| P3-1 | Document intake: pasted text, selectable-text PDF, image notes | §4.4 | 4 |
| P3-2 | Chunking, page mapping, retrieval and citations | §4.4, §5.4 | 4 |
| P3-3 | Document actions: explain, summarize, define, revision notes | §4.4 | 3 |
| P3-4 | Generate quiz and flashcards from a document | §4.4, §4.5 | 2 |
| P3-5 | Content provenance and publish workflow in admin | §5.4, §9 | 3 |

**Acceptance (spec §4.4):** answers use the document as primary source; page
references appear when reliable; document content is distinguished from general
background; the tutor says when the answer is not in the material; content
rights are recorded before publish.

### Phase 4 — Personalization (spec §14 Phase 4) · 13 dev-d (MVP subset: 6)

| ID | Task | Spec ref | Est | MVP |
| --- | --- | --- | --- | --- |
| P4-1 | Mastery estimation and Learning/Developing/Confident labels | §4.6 | 4 | Yes |
| P4-2 | Weakness detection and recommended review topics | §4.6, §11 | 2 | Yes |
| P4-3 | Study plan generation, edit, pause, re-plan | §4.7 | 4 | No (v1.1) |
| P4-4 | Daily practice recommendations | §4.7, §11 Should | 2 | No (v1.1) |
| P4-5 | Adaptive difficulty | §14 | 1 | No (v1.1) |

**Acceptance (spec §4.6):** mastery uses repeated evidence, not one quiz;
labels replace unreliable percentages; the UI explains that estimates are
indicators; recommendations state why a topic is suggested.

### Phase 5 — Expansion (spec §14 Phase 5) · post-MVP

| ID | Task | Spec ref |
| --- | --- | --- |
| P5-1 | Weekly progress summary and streak/daily goal | §8, §11 Should |
| P5-2 | Feedback/report maturity: sampling into eval backlog | §9 |
| P5-3 | Privacy policy, terms, AI disclosure, deletion verification | §10 |
| P5-4 | Voice tutor and speaking coach | §6, §11 Later |
| P5-5 | Parent and teacher dashboards, school plans | §7, §11 Later |
| P5-6 | Full exam simulation | §11 Later |
| P5-7 | Expanded curriculum coverage | §5.4, §11 Later |

### 12.1 Release readiness (inside MVP)

| ID | Task | Est |
| --- | --- | --- |
| R-1 | Privacy policy, terms, AI disclosure in app | 1 |
| R-2 | Deletion end-to-end verification (rows + objects) | 1 |
| R-3 | Quota and cost ceiling verified against real traffic sample | 1 |
| R-4 | Low-end Android + throttled network pass | 1 |
| R-5 | Beta build (internal), smoke Journeys A/B/C | 2 |
| R-6 | Rollback rehearsal and staging-to-prod checklist | 1 |

**MVP engineering total:** ≈ 9 (P0) + 22 (P1) + 19 (P2) + 14 (P3) + 6 (P4)
+ 7 (R) ≈ **77 dev-days**, before calendar slack.

---

## 13. Feature traceability (spec → phase)

| Spec section | Feature | Phase |
| --- | --- | --- |
| §4.1 | AI Tutor Chat | 1 |
| §4.2 | Guided Teach Me | 1 |
| §4.3 | Homework and question helper | 2 |
| §4.4 | Learning materials and document tutor | 3 |
| §4.5 | Quiz and practice generator | 2 |
| §4.6 | Learning progress and topic mastery | 2 (basic), 4 (full) |
| §4.7 | Personalized study plan | 4 (v1.1) |
| §4.8 | Burmese and English support | 1 |
| §5.1 | Language and typography | 0, 1 |
| §5.2 | Mobile-first and low bandwidth | 0–3 (continuous) |
| §5.3 | Affordable access | 1, release |
| §5.4 | Curriculum and content localization | 1, 3 |
| §6 | Voice | 5 (later) |
| §7 | Parent and teacher features | 5 (later) |
| §8 | Gamification | 5 (later) |
| §9 | Admin and content management | 1 (reports), 3 (content), continuous |
| §10 | Safety, privacy, trust | 0, release |
| §11 | MVP scope | 0–4 + release |
| §12 | User journeys | 1–3 (smoke paths) |
| §13 | Success metrics | continuous |

---

## 14. Metrics and instrumentation (spec §13)

| Metric group | Events to emit | Surface |
| --- | --- | --- |
| Learning | lesson opened/completed, guided session completed, quiz completed, accuracy, repeat-on-weak-topic, follow-up correct after explanation | Product dashboard |
| Product | weekly active learners, retention, tutor success rate, median response time, upload/OCR success rate, cost per active learner | Product dashboard |
| Trust | reported incorrect answers, OCR correction rate, safety incidents, deletion completion time | Trust dashboard |

Every event carries `userId` (pseudonymous), `locale`, `subjectId` and
`model`/`promptVersion` where relevant. Raw message volume is not a success
metric (spec §13).

---

## 15. Risks and mitigations

| Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- |
| Shipping content cannot be licensed | Medium | High | D-RIGHTS before any publish; content track can run ahead of code on fixtures; do not ship fixtures |
| Burmese OCR too weak | Medium | High | D-OCR eval set early in Phase 2; confirmation screen; degrade to pasted text |
| Burmese tutor quality | Medium | High | Native-speaker review; eval sets from week 3; terminology review per §4.8 |
| LaTeX/math rendering | Medium | Medium | Render on device and web; golden set of real lesson equations |
| AI cost per student too high | Medium | High | Small/large routing, quotas, caching, cost telemetry from Phase 1 |
| Latency on 3G | High | Medium | SSE, compressed assets, cached lessons, no blocking OCR |
| Minor-safety incident | Low | High | Safety policy, reporting, age-appropriate prompts, deletion |
| Scope creep from §11 "Should have" | High | Medium | Explicit MVP cut (§3.2); any addition must remove equal scope |
| Content review bottleneck | Medium | Medium | Review workflow + part-time reviewer from Phase 1 |

---

## 16. Verification strategy

Per the workspace working agreement there is no automated test suite. Verification
is therefore:

1. **Journey smoke paths** — A, B and C on a real device against staging, run
   before each weekly ship and before release.
2. **Screen-state checklist** — loading, empty, error, offline and retry for
   every data screen (spec §5.2).
3. **AI evaluation sets** — golden questions per subject covering grounding,
   language, hints and refusal; run on every prompt or model change (spec §9).
4. **Cost and quota checks** — a scripted sample of real traffic confirms the
   per-student-day ceiling and that failures are not charged (spec §5.3).
5. **Deletion check** — delete an account, then confirm both database rows and
   stored objects are gone (spec §10).
6. **Build gate** — install → lint → typecheck → compile must pass; this is the
   local deploy gate until deployment is wired.

If the team later adopts automated tests, add contract tests at the API boundary
first, then the mastery and grading calculations.

---

## 17. Timeline and milestones

Relative weeks from the first engineering week. MVP estimate ≈ 77 dev-days;
with ~5 productive days/week and normal slack this is **≈ 17–19 weeks**, then
**≈ 4 weeks** of beta and store review.

| Week | Milestone |
| --- | --- |
| 1–2 | Phase 0: auth, onboarding, i18n, shell, deletion |
| 3–6 | Phase 1: curriculum, tutor streaming, Teach Me, quotas, reports |
| 7–9 | Phase 2: quizzes, attempts, mistakes, homework text + OCR |
| 10–12 | Phase 3: documents, grounding, doc actions, publish workflow |
| 13 | Phase 4 subset: mastery labels, weakness list |
| 14 | Release readiness: policy, deletion, cost, device pass |
| 15 | Internal beta build; Journeys A/B/C smoke |
| 16–19 | Beta soak, store submission and review |

MVP ends mid-2027 under this schedule; adjust once D-AUDIENCE, D-SUBJECTS and
D-RIGHTS are settled, because content work is the long pole.

---

## 18. Definition of done (any feature)

A feature is done only when:

1. Its API route exists, is authenticated and authorized, and validates input.
2. Its mobile and/or admin screen consumes it with loading/empty/error/offline
   states.
3. It satisfies the acceptance criteria of the spec section it cites.
4. It emits the metrics listed in §14.
5. It has no mock data; any interim mock is labelled and removed.
6. It respects the spec's safety, privacy and academic-integrity rules.
7. It is included in a weekly staging smoke path.

---

## Appendix A — Spec coverage checklist

### §11 Must have (MVP)

- [ ] Burmese and English interface — P0-3, P1-7
- [ ] Student account and basic learner profile — P0-2, P0-6
- [ ] AI tutor chat — P1-3, P1-4
- [ ] Guided "Teach Me" mode — P1-5
- [ ] Text-based homework helper — P2-4
- [ ] Image question upload with OCR and confirmation — P2-5
- [ ] Basic PDF/text learning support — P3-1
- [ ] Quiz generation from a topic or lesson — P2-1
- [ ] Answer explanations and mistake review — P2-2, P2-3
- [ ] Basic learning history — P1-6
- [ ] Basic topic-level progress — P4-1
- [ ] AI usage limits and cost monitoring — P1-3, P1-8
- [ ] Answer reporting and feedback — P1-4, P1-9
- [ ] Privacy policy, terms, account deletion — P0-7, R-1, R-2

### §11 Should have (v1.1)

- [ ] Personalized study recommendations — P4-4
- [ ] Flashcards — P3-4
- [ ] Daily practice — P4-4
- [ ] Saved notes — v1.1
- [ ] Offline access to selected cached materials — v1.1
- [ ] Simple learning streak and daily goal — P5-1

### §11 Later

- [ ] Voice tutor — P5-4
- [ ] English speaking coach — P5-4
- [ ] Full exam simulation — P5-6
- [ ] Parent dashboard — P5-5
- [ ] Teacher and classroom dashboard — P5-5
- [ ] School or organization plans — P5-5
- [ ] Expanded curated curriculum library — P5-7

---

## Appendix B — Glossary

| Term | Meaning |
| --- | --- |
| Grounding | Answering from supplied lesson/document content, with citations |
| Hint ladder | Ordered help levels from restate → hint → steps → solution |
| Teach Me | Guided, stateful teaching session (spec §4.2) |
| Mastery label | Learning / Developing / Confident, backed by evidence |
| SSE | Server-sent events, used for streaming tutor responses |
| Published-only | Students see only content with status `published` |
| Provenance | Source, edition, language, publisher and licence of content |

---

## Appendix C — Decision log

Record decisions here as they are made; do not leave defaults implicit.
Answer the open questions in [`DECISIONS.md`](./DECISIONS.md) first, then
transcribe the result into this table.

| ID | Decision | Chosen | By | Date | Effect |
| --- | --- | --- | --- | --- | --- |
| D-AUDIENCE | First student group | Grade 12 / matriculation | Founder / Lead | 2026-12-02 | Scopes onboarding and corpus to Grade 12 |
| D-SUBJECTS | First subjects | Maths, English, Physics | Founder / Lead | 2026-12-02 | Sets the three-subject import and eval baseline |
| D-LANGUAGE | Onboarding language order | Selectable, Burmese-first (Unicode) | Founder / Lead | 2026-12-02 | Sets Burmese default locale and typography rules |
| D-RIGHTS | Content licence | Mixed: original bilingual in-house + OER/licensed with digital and Burmese adaptation rights | Founder / Lead | 2026-12-02 | Gates publishing on provenance and translation rights |
| D-DEVICES | Device baseline | Android 10+, 3 GB RAM, < 35 MB APK, 3G-class | Founder / Lead | 2026-12-02 | Sets mobile payload and compression budgets |
| D-FREE | Daily free allowance | 25 AI turns/credits per day (reset 00:00 MMT) | Founder / Lead | 2026-12-02 | Defines the quota model and UI meter |
| D-BUYER | Paying customer | Deferred; free students first | Founder / Lead | 2026-12-02 | Excludes payments from the MVP |
| D-OCR | OCR provider/viability | Deferred to the P2-5 eval gate | Founder / Lead | 2026-12-02 | Gates the photo-homework path on eval accuracy |
| D-STACK | Stack | NestJS + Prisma + Postgres; Expo; Vite | Founder / Lead | 2026-12-02 | Baseline confirmed |
| D-LLM | Model provider | Dual-tier routing behind `AiProvider` adapter | Founder / Lead | 2026-12-02 | Enables small/large model cost routing |
| D-HOST | Hosting/storage | Supabase Postgres + Cloudflare R2 + Railway/VPS + Resend, `ap-southeast-1` | Founder / Lead | 2026-12-02 | Sets Singapore infra and the S3 deletion target |
| D-BUILD-TARGET | Rebuild location | New directories beside the old (`apps/api`, `apps/mobile`, `apps/admin`) | Founder / Lead | 2026-12-02 | Preserves auth and CRUD while isolating the rebuild |
