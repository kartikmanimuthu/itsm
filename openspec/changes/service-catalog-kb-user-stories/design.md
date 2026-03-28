## Context

Service Catalog and Knowledge Base modules have scaffolded list pages and API routes, but the request submission flow, rich-text article authoring, version diffing, full-text search, and review reminders are all missing. The stack is Next.js 16, Prisma (PostgreSQL), Shadcn UI, TipTap (rich-text), Vitest (unit), Playwright (E2E).

## Goals / Non-Goals

**Goals:**
- Dynamic catalog request form driven by `formSchema` JSON on each catalog item
- TipTap editor for KB article creation and editing
- Version diff view comparing any two article snapshots
- PostgreSQL tsvector GIN index + `plainto_tsquery` search with relevance ranking
- Lazy review reminder notification when `nextReviewAt` is past
- Unit tests for KB quality score and search ranking
- E2E tests for catalog request, article creation, and search
- Obsidian vault updates for TASK-016 through TASK-019

**Non-Goals:**
- Email delivery of notifications
- Background cron jobs
- Catalog item builder admin UI
- AI-assisted article drafting

## Decisions

### Decision 1: Dynamic form driven by `formSchema` JSON

Catalog items store a `formSchema: FieldDef[]` JSON column where each `FieldDef` has `{ id, label, type, required, options?, validation? }`. The request form iterates this array and renders the appropriate Shadcn UI control per `type` (text → Input, dropdown → Select, date → DatePicker, file → FileUpload, user → UserPicker, approval_matrix → ApprovalMatrixField).

**Why**: Keeps the form renderer generic — adding a new field type only requires a new renderer component, not a new page. Consistent with how the catalog item template already stores multi-stage fulfilment tasks.

### Decision 2: TipTap with StarterKit + extensions

Use `@tiptap/react` with `StarterKit`, `CodeBlockLowlight`, `Table`, `Image`, and a custom `VideoEmbed` node (iframe wrapper). Editor state serialised as HTML stored in `KbArticle.body`.

**Why**: TipTap is already listed as a dependency in `package.json`. HTML storage is compatible with the existing article detail renderer which uses `dangerouslySetInnerHTML`. No migration needed for the body column type.

### Decision 3: Version diff using `diff` npm package

`GET /api/kb/[id]/versions/[versionId]` returns the snapshot body. The diff page fetches the target version and the immediately preceding version (or current article body if comparing to latest), then calls `diffLines()` from the `diff` package to produce a line-by-line patch rendered with green/red highlighting.

**Why**: `diff` is a zero-dependency utility already present in the dependency tree (pulled in by other tooling). No additional install required. Line-level diff is sufficient for prose articles.

### Decision 4: tsvector via raw SQL migration + Prisma `$queryRaw`

Add a GIN index with `CREATE INDEX kb_article_fts_idx ON "KbArticle" USING GIN (to_tsvector('english', title || ' ' || body))`. Search query uses `$queryRaw` with `plainto_tsquery` and `ts_rank` for relevance ordering.

**Why**: Prisma does not natively support tsvector index definitions in `schema.prisma`. A raw SQL migration is the standard approach. `$queryRaw` keeps the search logic in one place and avoids an ORM abstraction mismatch.

### Decision 5: Review reminder as lazy check on article fetch

When `GET /api/kb/[id]` is called and `nextReviewAt !== null && nextReviewAt < now`, check for an existing `REVIEW_DUE` notification for this article created within the last 24 h. If none exists, create one for `article.ownerId`. Return a `reviewReminderDue: true` flag in the response so the client can render a banner.

**Why**: Mirrors the KEDB expiry notification pattern already established in the problem management module. Avoids a cron dependency. Idempotent — fires at most once per day per article.

### Decision 6: KB quality score formula

`qualityScore = clamp(recencyScore + ratingScore + viewScore, 0, 100)`

- `recencyScore`: 40 points if updated within 30 days, decaying linearly to 0 at 180 days
- `ratingScore`: `(thumbsUp / (thumbsUp + thumbsDown)) * 40` (0 if no votes)
- `viewScore`: `min(views / 100, 1) * 20`

Computed on read, not stored, to stay current without background jobs.

**Why**: Simple, deterministic, testable. The three dimensions (freshness, helpfulness, popularity) map directly to the acceptance criteria for TASK-019.

## Risks / Trade-offs

- **tsvector index on large body column** → index build is fast for current data volume; `CONCURRENTLY` flag used in migration to avoid table lock.
- **TipTap HTML XSS** → sanitise with `DOMPurify` on read before `dangerouslySetInnerHTML`. Already done in existing article detail page; new editor output goes through the same path.
- **Diff view on very large articles** → `diffLines` is O(n²) in worst case; acceptable for KB articles (typically < 10 KB). Add a size guard (warn if body > 50 KB).
- **Approval matrix field complexity** → render as a simple list of `{ stage, approvers[] }` inputs for v1; full drag-and-drop reordering is out of scope.
