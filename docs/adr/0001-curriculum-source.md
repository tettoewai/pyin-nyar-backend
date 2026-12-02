# ADR 0001 — The curriculum corpus is a development fixture

- **Status:** accepted
- **Date:** 2026-12-02
- **Deciders:** product + backend
- **Supersedes:** the earlier decision to negotiate redistribution permission for the five GMS bundles

## Context

`prisma/seed/curriculum/` reads five Grade 12 bundles from the workspace-root
`curriculum/` folder: markdown transcripts, `_meta.json` (table of contents with
`page_id` polygons, per-page block statistics) and page images, produced by a GMS
extraction pipeline.

Page 0 of the Myanmar bundle and the Maths cover state that copyright belongs to
the Basic Education Curriculum and Textbook Committee. The notice is in Burmese,
so a `grep` for "copyright" finds nothing. There is no written permission to
redistribute, and the bundles are also incomplete (Physics is a table of contents
with no lesson bodies; Chemistry covers only pp. 20–40).

The importer is nonetheless the only thing that has ever exercised content
end to end, and it is the part that has to survive a corpus change.

## Decision

1. The five bundles are **development fixtures**. They exercise the import
   pipeline and are never published, shipped, or served to a client.
2. No schema, API contract, or screen shape may be justified by a fixture quirk
   (`_meta.json`, page-image naming, heading conventions stay inside
   `prisma/seed/curriculum/`).
3. The **shipping corpus is chosen later** and must have redistribution rights,
   Grade 12 exam alignment, Burmese coverage and a structured source. That is
   Phase 1 task 1.0, time-boxed to five days, run in parallel with pipeline work.
4. Provenance (`SourceDocument`, licence, page range) is modelled only when the
   first publish path consumes it.
5. `content:lint` runs locally before a seed or publish. It cannot gate a deploy:
   `curriculum/` is untracked, so Vercel never sees it (R7).

## Consequences

- **Pipeline engineering is unblocked; publishing is not.** Tasks 1.2–1.11 can
  proceed against the fixture today.
- A replacement corpus needs new strategies in `extract.ts` (they are keyed on
  `subject.code`); `markdown.ts`, the catalog and the upsert path should survive.
- Physics and Chemistry have no complete bodies in the fixture, so those subjects
  cannot be published from it even if licensing were resolved.
- Risk shifts to content: if task 1.0 fails, 10–15 authoring days land on the
  critical path.

## Alternatives considered

- **Negotiate permission for the GMS bundles.** Rejected: no evidence it is
  available, and a Ministry permission is unlikely to cover app redistribution.
  Revisit only with written terms in hand.
- **Author the corpus ourselves.** Rejected for now: 10–15 days on the critical
  path, and it does not unblock engineering any faster than a fixture does.
- **Ship only the complete subjects (Myanmar, English, Maths).** Rejected: still
  copyrighted, so it removes scope without removing the legal blocker.
