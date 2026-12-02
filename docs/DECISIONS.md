# Pyin Nyar — Decision Worksheet

Companion to [`PLAN.md`](./PLAN.md) §4 and Appendix C. This file records the
gating decisions in full; the plan's Appendix C carries the one-line log. Spec
references are to [`FEATURE-SPEC.md`](./FEATURE-SPEC.md).

**Status:** all blocking and Phase 0/1 decisions logged 2026-12-02. `D-BUYER` and
`D-OCR` are deferred by design.

**Status legend:** `OPEN` — unanswered, default applies · `DECIDED` — logged ·
`DEFERRED` — intentionally postponed, with a deadline.

| ID             | Decision                  | Status   |
| -------------- | ------------------------- | -------- |
| D-AUDIENCE     | First student group       | DECIDED  |
| D-SUBJECTS     | First subjects            | DECIDED  |
| D-RIGHTS       | Content licence           | DECIDED  |
| D-BUILD-TARGET | Rebuild location          | DECIDED  |
| D-LANGUAGE     | Onboarding language order | DECIDED  |
| D-STACK        | Stack                     | DECIDED  |
| D-HOST         | Hosting and storage       | DECIDED  |
| D-LLM          | Model provider            | DECIDED  |
| D-DEVICES      | Device baseline           | DECIDED  |
| D-FREE         | Daily free allowance      | DECIDED  |
| D-BUYER        | Paying customer           | DEFERRED |
| D-OCR          | OCR viability             | DEFERRED |

---

## 1. Product scope

### D-AUDIENCE — First student group

**Status:** DECIDED · **Blocks:** Phase 1 content, onboarding · **Deadline:** before Phase 1
**Question:** Which student group do we serve first? (spec §2)

- [x] **A** — Grade 12 / matriculation
- [ ] B — Grade 9–11 secondary
- [ ] C — University / self-learners

|     | Option                     | Trade-off                                                                                               |
| --- | -------------------------- | ------------------------------------------------------------------------------------------------------- |
| A   | Grade 12 / matriculation   | Highest-stakes demand; narrow, well-defined exam target; content is finite but high-stakes to get wrong |
| B   | Grade 9–11 secondary       | Broader funnel; content surface grows fast                                                              |
| C   | University / self-learners | Fewer curriculum constraints; weaker "exam" motivation                                                  |

**Decision:** A — Grade 12 / matriculation · by Founder / Lead · 2026-12-02
**Rationale:** Highest exam urgency and the clearest syllabus boundary for the
MVP. Narrows onboarding grade selection and defines what "exam-ready" means in
the success metrics (spec §13).

---

### D-SUBJECTS — First grades, subjects, curricula

**Status:** DECIDED · **Blocks:** content pipeline · **Deadline:** before Phase 1
**Question:** Which grades, subjects, and curricula do we cover at launch? (spec §2, §5.4)

- [x] **A** — Maths, English, Physics
- [ ] B — Maths + English only
- [ ] C — Full subject set for one grade

|     | Option                         | Trade-off                                                     |
| --- | ------------------------------ | ------------------------------------------------------------- |
| A   | Maths, English, Physics        | Fits an MVP content budget; covers the common exam mix        |
| B   | Maths + English only           | Fastest to quality; thinnest coverage                         |
| C   | Full subject set for one grade | Deep but expensive; risks shipping shallow content everywhere |

**Decision:** A — Grade 12 Maths, English and Physics · by Founder / Lead · 2026-12-02
**Rationale:** Maths and English are universal across all matriculation streams.
Physics validates both conceptual Burmese tutoring and step-by-step LaTeX
problem-solving early, within a three-subject MVP budget.

---

### D-RIGHTS — Content we may legally use

**Status:** DECIDED · **Blocks:** first publish · **Deadline:** before any publish
**Question:** Which textbooks and materials can be redistributed, and under what terms? (spec §10, §5.4)

**Chosen model: mixed.**

- **Primary — original in-house content (option C).** Bilingual Burmese/English
  lessons authored to the Grade 12 syllabus: Burmese explanation with inline
  English technical terms.
- **Secondary — third-party OER or licensed sources (options A/B).** Admitted
  only when the source carries **both** documented digital redistribution rights
  **and** Burmese translation/adaptation rights.
- **Student uploads are never published.** Pages a learner photographs or uploads
  under the homework/document tutor (`P2-4`, `P3-1`) stay private to that user.

Per candidate third-party source, record:

- [ ] Title, publisher, edition, year
- [ ] Licence or written permission on file (link/path)
- [x] Redistribution explicitly allowed for digital use — **required**
- [x] Translation / adaptation rights (Burmese editions) — **required**
- [ ] Attribution and notice text required
- [ ] Expiry or revocation terms
- [ ] Named owner of the licence record

**Decision:** mixed — C primary (original bilingual in-house lessons) + A/B
secondary (explicit digital redistribution **and** Burmese translation/adaptation
rights) · by Founder / Lead · 2026-12-02
**Licence record location:** `SourceDocument` table in PostgreSQL + `docs/licences/`
**Rationale:** Myanmar Grade 12 textbooks are printed in English while classroom
teaching is in Burmese. Authoring original Burmese explanations with inline
English technical terms avoids copyright infringement, and private uploads of
learner-owned textbooks cover the gap without publishing anything unlicensed.

---

### D-BUILD-TARGET — Where the rebuild happens

**Status:** DECIDED · **Blocks:** P0-1 · **Deadline:** before P0-1
**Question:** The plan assumes greenfield. Do we wipe the existing repos in
place, or scaffold into new directories? _(Not a spec §15 item; added because the
plan's greenfield assumption conflicts with an existing tree.)_

- [ ] A — Wipe in place
- [x] **B** — New directories beside the old, selective port of working modules
- [ ] C — Fresh repos

|     | Option                         | Trade-off                                                           |
| --- | ------------------------------ | ------------------------------------------------------------------- |
| A   | Wipe in place                  | Keeps remotes and env docs; destroys working auth/KYC/content code  |
| B   | New directories beside the old | Nothing is lost; two trees to maintain until the old one is retired |
| C   | Fresh repos                    | Cleanest history; loses remotes, must re-create tooling             |

**Decision:** B — new directories beside the old
(`apps/api`, `apps/mobile`, `apps/admin`), porting the working auth and
curriculum CRUD surface · by Founder / Lead · 2026-12-02
**Rationale:** Preserves working OTP, password, Google, refresh, reset and
subject/chapter/lesson CRUD while isolating the rebuild from grandfathered
out-of-scope modules (for example KYC), without losing git history.
**Consequence:** the plan's "greenfield, existing projects are reference only"
assumption no longer holds — see §6.

---

## 2. Phase 0 decisions

### D-LANGUAGE — Onboarding language order

**Status:** DECIDED · **Blocks:** P0-3 · **Deadline:** before P0-3
**Question:** Burmese-first, English-first, or user-selectable? (spec §4.8, §5.1)

- [x] **Selectable, Burmese-first onboarding**
- [ ] Burmese-first, no English UI at launch
- [ ] English-first, Burmese added later

**Decision:** selectable, Burmese-first onboarding — Unicode Myanmar default,
switchable to English or mixed Burmese/English · by Founder / Lead · 2026-12-02
**Rationale:** Matches learner preference in Myanmar while supporting bilingual
English exam terminology, and keeps learning progress intact across a language
switch.

---

### D-STACK — Confirm the stack

**Status:** DECIDED · **Blocks:** everything · **Deadline:** passed

- [x] Confirm baseline as-is
- [ ] Reconsider: —

**Decision:** confirmed NestJS + Prisma + PostgreSQL (backend) · Expo / React
Native (mobile) · React + Vite (admin) · by Founder / Lead · 2026-12-02
**Rationale:** Continuity. Baseline, not a technical bet (plan §4).

---

### D-HOST — Hosting and object storage

**Status:** DECIDED · **Blocks:** P0-1 (infra config) · **Deadline:** before P0-1

| Piece            | Chosen                                                                                                                  |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Postgres host    | Supabase Pro (`ap-southeast-1`, managed Postgres + PgBouncer + daily backups)                                           |
| API/runtime host | Railway (`ap-southeast-1`) — NestJS API + BullMQ worker + Redis **or** Ubuntu VPS (same region, Docker + Nginx + Redis) |
| Object storage   | Cloudflare R2 (APAC, S3 API compatible, zero egress)                                                                    |
| Email/SMS (OTP)  | Resend (email OTP; SMS deferred post-MVP)                                                                               |
| Region           | Singapore `ap-southeast-1`                                                                                              |

**Decision:** Supabase Postgres + Cloudflare R2 + Railway or VPS + Resend, all in
Singapore `ap-southeast-1` · by Founder / Lead · 2026-12-02
**Open sub-item:** final API host (Railway vs. VPS) to be fixed at P0-1; both are
in-region, so nothing else depends on it.
**Rationale:** Singapore gives roughly 35–55 ms RTT to Yangon, which matters for
3G SSE streaming (spec §5.2). R2 removes egress cost on repeated image and PDF
loads and supports deterministic S3 `DeleteObject` for `DELETE /account` (P0-7).
Email OTP sidesteps Myanmar SMS registration delays and per-message costs.

---

## 3. Phase 1 decisions

### D-LLM — Model provider(s)

**Status:** DECIDED · **Blocks:** P1-3 (AI adapter) · **Deadline:** before P1-3
**Question:** Which provider(s) back the tutor, Teach Me, quiz generation and grading? (spec §4.1–4.5)

- [ ] A — One primary provider behind a provider-agnostic adapter
- [x] **B** — Two tiers routed by task behind a single `AiProvider` adapter
- [ ] C — Self-hosted open model

|     | Option                                 | Trade-off                                          |
| --- | -------------------------------------- | -------------------------------------------------- |
| A   | One primary, provider-agnostic adapter | Simple; keeps an exit path                         |
| B   | Two providers, routed by task          | Better cost/quality fit; more surface              |
| C   | Self-hosted open model                 | Cost control at volume; ops burden, weaker Burmese |

**Also recorded:**

| Item                    | Answer                                                                   |
| ----------------------- | ------------------------------------------------------------------------ |
| Burmese quality         | Validated by a 30-question Grade 12 Burmese/English eval set in P1-3     |
| Streaming (SSE)         | Required — `token`, `citation`, `usage`, `done`, `error` frames          |
| Cost per active learner | Tracked as `UsageLog.costMicros`; daily ceiling enforced in P1-8         |
| Data retention          | Zero-retention / non-training API tier required (minor safety, spec §10) |

**Decision:** B — dual-tier routing: a fast/cheap model for classification and
formatting, a reasoning model for Teach Me and multi-step maths/physics, both
behind a provider-agnostic `AiProvider` adapter · by Founder / Lead · 2026-12-02
**Rationale:** Keeps AI unit economics viable for a free tier (spec §5.3) while
reserving strong Burmese and mathematical reasoning for core tutoring, without
locking into one vendor.

---

### D-DEVICES — Device and network baseline

**Status:** DECIDED · **Blocks:** P1-2 (mobile perf budget) · **Deadline:** before P1-2
**Question:** Which devices and network profiles set the performance floor? (spec §5.2)

- [x] **Android mid-range, 3G-class connections**
- [ ] Android low-end, 2G-class
- [ ] Mixed Android + iOS

**Recorded:**

| Item                | Answer                                                                                                                          |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Min Android version | Android 10 (API 29)                                                                                                             |
| Min RAM             | 3 GB                                                                                                                            |
| Target APK size     | < 35 MB (AAB, compressed APK)                                                                                                   |
| Offline behaviour   | Client-side compression (< 300 KB uploads), cache for the last opened lesson, explicit loading / empty / offline / retry states |

**Decision:** Android mid-range (Android 10+, 3 GB RAM), 3G-class networks · by
Founder / Lead · 2026-12-02
**Rationale:** Reflects the dominant student handset and data profile in
Myanmar, and enforces lightweight screens, compressed uploads and SSE streaming.

---

### D-FREE — Free daily AI allowance

**Status:** DECIDED · **Blocks:** P1-8 (quotas) · **Deadline:** before P1-8
**Question:** How much AI use does a learner get free per day, and what happens at the limit? (spec §5.3, §11)

- [x] **Self-serve daily quota** — 25 AI turns/credits per learner, covering Tutor
      chat, Teach Me turns, homework hints and quiz generations
- [ ] Quota per feature
- [ ] No cap

**Reset:** 00:00 MMT (UTC+6:30) — `Asia/Yangon`.

**At-limit behaviour:** remaining allowance is shown proactively on Home and in
the Tutor header _before_ exhaustion. At zero, AI input pauses cleanly with a
reset countdown, while read-only lessons, past conversations and mistake review
stay available. Failed AI or OCR calls never deduct quota.

**Decision:** self-serve daily quota of 25 AI turns/credits per learner, reset
00:00 MMT, failures refunded · by Founder / Lead · 2026-12-02
**Rationale:** One daily allowance avoids early migration complexity, caps
worst-case daily API spend per free user, and satisfies the transparency
requirement in spec §5.3.

---

## 4. Deferred

### D-BUYER — Paying customer

**Status:** DEFERRED · **Deadline:** post-MVP · **Blocks:** nothing in MVP
**Decision:** deferred; free students first, no payments in MVP (payments remain
out of plan scope) · by Founder / Lead · 2026-12-02

### D-OCR — Burmese OCR viability

**Status:** DEFERRED · **Blocks:** P2-5 · **Deadline:** before P2-5 ships
**Question:** Is Burmese OCR good enough for the homework-photo journey (spec §4.3)?
**Decision:** deferred to the P2-5 eval-set gate; the photo path is dropped if the
eval set fails · by Founder / Lead · 2026-12-02
**Note:** the P2-4/P3-1 upload path itself is not gated — student uploads stay
private either way (see D-RIGHTS).

---

## 5. Consequences for the build

What these decisions change in the plan. Verify each lands during P0.

| Decision                | Concrete effect                                                                                                                                                                             |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D-BUILD-TARGET          | P0-1 creates `apps/api`, `apps/mobile`, `apps/admin` and ports auth + curriculum CRUD; plan §1 "greenfield / reference only" no longer describes the build                                  |
| D-AUDIENCE + D-SUBJECTS | Curriculum import and eval sets target Grade 12 Maths, English, Physics only; onboarding grade picker can be single-value                                                                   |
| D-RIGHTS                | A `SourceDocument` provenance record (source, edition, language, publisher, licence) and `docs/licences/` become required before publish; publish must be blocked without both rights flags |
| D-LANGUAGE              | P0-3 ships Burmese default locale plus a switcher; language switch must preserve progress                                                                                                   |
| D-HOST                  | P0-1 env config needs Supabase connection (PgBouncer), R2 keys, Resend key; P0-7 deletion must remove R2 objects; Redis/BullMQ now part of runtime                                          |
| D-LLM                   | P1-3's adapter must expose tier routing and the five SSE frame types; usage logging records cost per turn                                                                                   |
| D-DEVICES               | P1-2 budget: < 35 MB artifact, < 300 KB uploads, offline states on every content screen                                                                                                     |
| D-FREE                  | P1-8 `Quota` model keyed by learner + `Asia/Yangon` day boundary, with refunds on failure and a visible meter                                                                               |

---

## 6. Sign-off

Transcribe final answers into [`PLAN.md`](./PLAN.md) Appendix C. A decision is not
real until it is in that table.

| ID             | Decision                  | Chosen                                                                                     | By             | Date       |
| -------------- | ------------------------- | ------------------------------------------------------------------------------------------ | -------------- | ---------- |
| D-AUDIENCE     | First student group       | Grade 12 / matriculation                                                                   | Founder / Lead | 2026-12-02 |
| D-SUBJECTS     | First subjects            | Maths, English, Physics                                                                    | Founder / Lead | 2026-12-02 |
| D-RIGHTS       | Content licence           | Mixed: original bilingual in-house + OER/licensed with digital & Burmese adaptation rights | Founder / Lead | 2026-12-02 |
| D-BUILD-TARGET | Rebuild location          | New directories beside old (`apps/api`, `apps/mobile`, `apps/admin`)                       | Founder / Lead | 2026-12-02 |
| D-LANGUAGE     | Onboarding language order | Selectable, Burmese-first (Unicode)                                                        | Founder / Lead | 2026-12-02 |
| D-STACK        | Stack                     | NestJS + Prisma + Postgres; Expo; Vite                                                     | Founder / Lead | 2026-12-02 |
| D-HOST         | Hosting/storage           | Supabase Postgres + Cloudflare R2 + Railway/VPS + Resend (`ap-southeast-1`)                | Founder / Lead | 2026-12-02 |
| D-LLM          | Model provider            | Dual-tier routing behind `AiProvider` adapter                                              | Founder / Lead | 2026-12-02 |
| D-DEVICES      | Device baseline           | Android 10+, 3 GB RAM, < 35 MB APK, 3G-class                                               | Founder / Lead | 2026-12-02 |
| D-FREE         | Daily free allowance      | 25 AI turns/credits per day (reset 00:00 MMT)                                              | Founder / Lead | 2026-12-02 |
| D-BUYER        | Paying customer           | Deferred (post-MVP; free students first)                                                   | Founder / Lead | 2026-12-02 |
| D-OCR          | OCR viability             | Deferred to P2-5 eval gate                                                                 | Founder / Lead | 2026-12-02 |
