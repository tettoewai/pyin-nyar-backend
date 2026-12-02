# Pyin Nyar — Decision Worksheet

Companion to [`PLAN.md`](./PLAN.md) §4 and Appendix C. This file exists so the
gating decisions can be answered in one pass instead of being rediscovered
during build. Spec references are to [`FEATURE-SPEC.md`](./FEATURE-SPEC.md).

**How to use:** pick an option, fill the *Decision* block, then copy the row
into PLAN.md Appendix C. An unanswered decision keeps its **Plan default** in
force. Do not leave a decision implicit (plan Appendix C).

**Status legend:** `OPEN` — unanswered, default applies · `DECIDED` — logged ·
`DEFERRED` — intentionally postponed, with a deadline.

---

## 1. Blocking now

Nothing below Phase 0 starts until the first four are answered; the content
track can begin in parallel but cannot publish.

### D-AUDIENCE — First student group

**Status:** OPEN · **Blocks:** Phase 1 content, onboarding · **Deadline:** before Phase 1
**Question:** Which student group do we serve first? (spec §2)

| | Option | Trade-off |
| --- | --- | --- |
| A | Grade 12 / matriculation | Highest-stakes demand; narrow, well-defined exam target; content is finite but high-stakes to get wrong |
| B | Grade 9–11 secondary | Broader funnel; content surface grows fast |
| C | University / self-learners | Fewer curriculum constraints; weaker "exam" motivation |

- [ ] A
- [ ] B
- [ ] C
- [ ] Other: ______________________

**Plan default:** A — Grade 12, matriculation.
**Why it matters:** sets the entire content corpus, the onboarding grade picker,
and what "exam-ready" means in success metrics (spec §13).

**Decision:** chosen __________ · by __________ · date __________
**Rationale:**

---

### D-SUBJECTS — First grades, subjects, curricula

**Status:** OPEN · **Blocks:** content pipeline · **Deadline:** before Phase 1
**Question:** Which grades, subjects, and curricula do we cover at launch? (spec §2, §5.4)

| | Option | Trade-off |
| --- | --- | --- |
| A | Maths, English, one science (3 subjects) | Fits an MVP content budget; covers the common exam mix |
| B | Maths + English only | Fastest to quality; thinnest coverage |
| C | Full subject set for one grade | Deep but expensive; risks shipping shallow content everywhere |

- [ ] A
- [ ] B
- [ ] C
- [ ] Other: ______________________

**Plan default:** A — Maths, English, one science (name the science: __________).
**Why it matters:** every subject spawns import work, a quality baseline, and an
eval set. This number, not the code, sets the launch date (plan L847).

**Decision:** chosen __________ · by __________ · date __________
**Rationale:**

---

### D-RIGHTS — Content we may legally use

**Status:** OPEN · **Blocks:** first publish · **Deadline:** before any publish
**Question:** Which textbooks and materials can be redistributed, and under what terms? (spec §10, §5.4)

This is the long pole. Start the check now, regardless of the answers above.

Per candidate source, record:

- [ ] Title, publisher, edition, year
- [ ] Licence or written permission on file (link/path): __________
- [ ] Redistribution explicitly allowed for digital use
- [ ] Translation / adaptation rights (Burmese editions)
- [ ] Attribution and notice text required
- [ ] Expiry or revocation terms
- [ ] Named owner of the licence record

**Options**

| | Option | Trade-off |
| --- | --- | --- |
| A | Only sources with documented redistribution rights | Safe; may be slow to clear |
| B | Public-domain / OER corpus only | Clearest rights; coverage gaps |
| C | Original in-house content only | No third-party risk; most authoring work |

- [ ] A
- [ ] B
- [ ] C
- [ ] Mixed (specify): ______________________

**Plan default:** A — only material with documented redistribution rights.
**Why it matters:** unlicensed content cannot ship. Fixtures may be used for
build-time testing but must never reach production (plan L795).

**Decision:** chosen __________ · by __________ · date __________
**Licence record location:** __________
**Rationale:**

---

### D-BUILD-TARGET — Where the rebuild happens

**Status:** OPEN · **Blocks:** P0-1 · **Deadline:** before P0-1
**Question:** The plan assumes greenfield. Do we wipe the existing repos in
place, or scaffold into new directories? *(Not a spec §15 item; added because the
plan's greenfield assumption conflicts with an existing tree.)*

| | Option | Trade-off |
| --- | --- | --- |
| A | Wipe in place | Keeps remotes, CI-less build gate, and env docs; destroys working auth/KYC/content code |
| B | New directories beside the old | Nothing is lost; two trees to maintain until the old one is retired |
| C | Fresh repos | Cleanest history; loses remotes, must re-create tooling |

- [ ] A
- [ ] B
- [ ] C

**Considered input:** existing backend already has a working auth surface
(OTP, password, Google, refresh, reset), subject/chapter/lesson CRUD, and
content tooling. `AGENTS.md` R3 grandfathers several stub modules, so a wipe
must be an explicit decision, not a side effect.

**Decision:** chosen __________ · by __________ · date __________
**If B or C:** new paths are __________
**Rationale:**

---

## 2. Needed during Phase 0

### D-LANGUAGE — Onboarding language order

**Status:** OPEN · **Blocks:** P0-3 · **Deadline:** before P0-3
**Question:** Burmese-first, English-first, or user-selectable? (spec §4.8, §5.1)

- [ ] Selectable, Burmese-first onboarding
- [ ] Burmese-first, no English UI at launch
- [ ] English-first, Burmese added later

**Plan default:** selectable, Burmese-first onboarding.
**Why it matters:** sets the i18n catalogue shape, the default locale, and the
Myanmar typography rules in P0-3. Burmese text needs line-height and
word-breaking treatment that cannot be retrofitted cheaply.

**Decision:** chosen __________ · by __________ · date __________
**Rationale:**

---

### D-STACK — Confirm the stack

**Status:** DECIDED (baseline) · **Blocks:** everything · **Deadline:** passed
**Chosen:** NestJS + Prisma + PostgreSQL (backend) · Expo / React Native (mobile)
· React + Vite (admin). Logged 2026-12-02 as a continuity choice, not a
technical bet (plan §4).

- [ ] Confirm baseline as-is
- [ ] Reconsider: ______________________

**Decision:** confirmed __________ · by __________ · date __________

---

### D-HOST — Hosting and object storage

**Status:** OPEN · **Blocks:** P0-1 (infra config) · **Deadline:** before P0-1
**Question:** Where do the database, API, and learning-material objects live?

| Piece | Chosen |
| --- | --- |
| Postgres host | __________ |
| API/runtime host | __________ |
| Object storage (S3-compatible) | __________ |
| Email/SMS provider (OTP) | __________ |
| Region (latency to Myanmar) | __________ |

**Plan default:** managed Postgres + S3-compatible storage.
**Why it matters:** account deletion must remove both rows and objects (spec
§10, P0-7), which needs a real storage backend from day one. Region choice
drives the low-bandwidth budget (spec §5.2).

**Decision:** chosen __________ · by __________ · date __________
**Rationale:**

---

## 3. Needed during Phase 1

### D-LLM — Model provider(s)

**Status:** OPEN · **Blocks:** P1-3 (AI adapter) · **Deadline:** before P1-3
**Question:** Which provider(s) back the tutor, Teach Me, quiz generation, and
grading? (spec §4.1–4.5)

| | Option | Trade-off |
| --- | --- | --- |
| A | One primary provider behind a provider-agnostic adapter | Simple; keeps an exit path |
| B | Two providers, routed by task | Better cost/quality fit; more surface |
| C | Self-hosted open model | Cost control at volume; ops burden, weaker Burmese |

- [ ] A
- [ ] B
- [ ] C

**Also record:** Burmese quality on the eval set __________ · streaming support
(SSE) __________ · cost per active learner __________ · data-retention terms
__________.

**Plan default:** A — one primary, provider-agnostic adapter.
**Why it matters:** the adapter interface is built in P1-3 and every later AI
feature depends on its shape. Burmese competence must be proven on an eval set,
not assumed.

**Decision:** chosen __________ · by __________ · date __________
**Rationale:**

---

### D-DEVICES — Device and network baseline

**Status:** OPEN · **Blocks:** P1-2 (mobile perf budget) · **Deadline:** before P1-2
**Question:** Which devices and network profiles set the performance floor? (spec §5.2)

- [ ] Android mid-range, 3G-class connections
- [ ] Android low-end, 2G-class
- [ ] Mixed Android + iOS

**Record:** min Android version __________ · min RAM __________ · target APK
size __________ · offline behaviour __________.

**Plan default:** Android mid-range, 3G-class connections.
**Why it matters:** defines the image, payload, and streaming budgets that every
content screen must meet.

**Decision:** chosen __________ · by __________ · date __________
**Rationale:**

---

### D-FREE — Free daily AI allowance

**Status:** OPEN · **Blocks:** P1-8 (quotas) · **Deadline:** before P1-8
**Question:** How much AI use does a learner get free per day, and what happens
at the limit? (spec §5.3, §11)

- [ ] Self-serve daily quota per learner — amount: __________
- [ ] Quota per feature (tutor vs. quiz vs. OCR): __________
- [ ] No cap, cost controlled elsewhere

**At-limit behaviour** (spec §5.3 requires remaining usage be visible *before*
the limit; spec §11): __________

**Plan default:** self-serve daily quota per learner.
**Why it matters:** quota shape is baked into the usage-log module and surfaced
in the UI. Retrofitting per-feature quotas later means a migration.

**Decision:** chosen __________ · by __________ · date __________
**Rationale:**

---

## 4. Deferred

### D-BUYER — Paying customer

**Status:** DEFERRED · **Deadline:** post-MVP · **Plan default:** students first,
no payments in MVP. *(Payments are deliberately out of plan scope.)*

**Decision:** __________ · by __________ · date __________

### D-OCR — Burmese OCR viability

**Status:** DEFERRED · **Blocks:** P2-5 · **Deadline:** before P2-5 ships
**Question:** Is Burmese OCR good enough for the homework-photo journey (spec §4.3)?

**Must be answered by:** an eval set, not an opinion.
**Plan default:** validate with an eval set in P2-5; drop the photo path if it fails.

**Decision:** __________ · by __________ · date __________

---

## 5. Sign-off

Transcribe final answers into PLAN.md Appendix C. A decision is not real until it
is in that table.

| ID | Decision | Chosen | By | Date |
| --- | --- | --- | --- | --- |
| D-AUDIENCE | First student group | | | |
| D-SUBJECTS | First subjects | | | |
| D-RIGHTS | Content licence | | | |
| D-BUILD-TARGET | Rebuild location | | | |
| D-LANGUAGE | Onboarding language order | | | |
| D-STACK | Stack | NestJS + Prisma + Postgres; Expo; Vite | | 2026-12-02 |
| D-HOST | Hosting/storage | | | |
| D-LLM | Model provider | | | |
| D-DEVICES | Device baseline | | | |
| D-FREE | Daily free allowance | | | |
| D-BUYER | Paying customer | | | |
| D-OCR | OCR viability | | | |
