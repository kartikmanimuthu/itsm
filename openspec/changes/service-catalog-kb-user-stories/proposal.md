# Proposal: Service Catalog & Knowledge Base User Stories

## Summary

Close the implementation gaps for the Service Catalog (TASK-016, TASK-017) and Knowledge Base (TASK-018, TASK-019) modules. The core data models, list pages, and several API routes already exist — this change delivers the missing request form, TipTap-powered article editor, version diff view, full-text search, review reminders, and comprehensive test coverage.

## Problem

The catalog grid renders items but has no request form — users cannot actually submit a service request. The KB list and article detail pages exist but article creation requires a rich-text editor (TipTap) that is not yet wired up. Version history is stored but there is no diff view. PostgreSQL full-text search is not indexed (tsvector). Review reminder notifications are absent. There are no unit or E2E tests for either module.

## Goals

- Provide a `/catalog/[id]/request` form that renders the catalog item's dynamic field schema and submits a service request.
- Add a `/kb/new` page with a TipTap editor supporting code blocks, tables, images, and video embeds.
- Add a version diff view at `/kb/[id]/versions/[versionId]` comparing any two article versions.
- Implement a lazy review reminder: when an article is fetched and `nextReviewAt` is past, create a REVIEW_DUE notification for the article owner (idempotent, once per day).
- Add a PostgreSQL tsvector GIN index on `KbArticle(title, body)` and update the search query to use `to_tsquery` with relevance ranking.
- Add unit tests for KB quality score calculation and search ranking logic.
- Add E2E tests for catalog request submission, KB article creation, and KB search.
- Update Obsidian vault task notes for TASK-016 through TASK-019.

## Non-Goals

- Email delivery of review reminders (in-app notification is sufficient for v1).
- Background cron for review reminders (lazy check on article fetch is sufficient).
- AI-generated article suggestions.
- Catalog item builder UI (admin creates items via seed/API for now).

## Approach

All changes are confined to the Next.js app layer and one Prisma migration (tsvector index). The request form reads the catalog item's `formSchema` JSON and renders fields dynamically. TipTap is already a dependency — the new article form wires it to the existing `POST /api/kb` endpoint. The diff view fetches two version snapshots and renders a line-by-line diff using the `diff` npm package (already available). The tsvector index is added via a raw SQL migration; the search API route is updated to use `plainto_tsquery`. The review reminder follows the same lazy-check pattern used by KEDB expiry notifications.

## Affected Files

- `app/(dashboard)/catalog/[id]/request/page.tsx` — new file
- `app/(dashboard)/kb/new/page.tsx` — new file
- `app/(dashboard)/kb/[id]/versions/[versionId]/page.tsx` — new file
- `app/api/kb/[id]/route.ts` — add review reminder trigger on GET
- `app/api/kb/route.ts` — update search to use tsvector `plainto_tsquery`
- `prisma/migrations/` — add tsvector GIN index migration
- `tests/unit/kb-quality-score.test.ts` — new file
- `tests/unit/kb-search-ranking.test.ts` — new file
- `tests/e2e/service-catalog.spec.ts` — new file
- `tests/e2e/kb-article.spec.ts` — new file
- Obsidian vault: TASK-016.md, TASK-017.md, TASK-018.md, TASK-019.md
