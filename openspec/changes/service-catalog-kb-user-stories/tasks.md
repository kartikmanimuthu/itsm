## 1. Catalog Item Request Form

- [ ] 1.1 Create `app/(dashboard)/catalog/[id]/request/page.tsx` — server component that fetches the catalog item and passes `formSchema` to a client form component
- [ ] 1.2 Create `components/catalog-request-form.tsx` — client component that iterates `formSchema` and renders the appropriate Shadcn UI control per field type (`text`, `dropdown`, `date`, `file`, `user`, `approval_matrix`)
- [ ] 1.3 Implement `UserPickerField` component backed by `GET /api/users?search=` with debounced combobox
- [ ] 1.4 Implement `ApprovalMatrixField` component rendering a list of approval stages, each with a multi-user approver selector
- [ ] 1.5 Wire form submission to `POST /api/requests` and redirect to `/requests/[id]` on success
- [ ] 1.6 Add a "Request" button to the catalog item card in `app/(dashboard)/catalog/page.tsx` linking to `/catalog/[id]/request`

## 2. New KB Article Form with TipTap Editor

- [ ] 2.1 Create `app/(dashboard)/kb/new/page.tsx` — client component with TipTap editor and article metadata fields (title, category, tags, `nextReviewAt`, reviewer)
- [ ] 2.2 Configure TipTap with `StarterKit`, `CodeBlockLowlight` (highlight.js), `Table`, `TableRow`, `TableCell`, `TableHeader`, `Image`, and a custom `VideoEmbed` extension (iframe wrapper for YouTube/Vimeo)
- [ ] 2.3 Add editor toolbar with buttons for: bold, italic, code block, table insert, image upload, video embed
- [ ] 2.4 Wire image upload toolbar button to `POST /api/upload` and insert returned URL as TipTap Image node
- [ ] 2.5 Wire form submission to `POST /api/kb` with `{ title, body: editor.getHTML(), categoryId, tags, nextReviewAt, reviewerId, status: "DRAFT" }`
- [ ] 2.6 Reuse the same TipTap editor in `app/(dashboard)/kb/[id]/edit/page.tsx` (create if missing), pre-populating with existing article body
- [ ] 2.7 Sanitise article body with `DOMPurify` before `dangerouslySetInnerHTML` on the article detail page (verify existing page already does this; add if not)

## 3. KB Article Version Diff View

- [ ] 3.1 Create `app/(dashboard)/kb/[id]/versions/[versionId]/page.tsx` — fetches the target version snapshot and the previous version (or current body if comparing to latest)
- [ ] 3.2 Use `diffLines()` from the `diff` npm package to compute a line-by-line patch between the two bodies
- [ ] 3.3 Render the diff with added lines highlighted green (`bg-green-50 text-green-800`) and removed lines red (`bg-red-50 text-red-800`)
- [ ] 3.4 Add a size guard: if either body exceeds 50 KB, show a warning banner instead of the diff
- [ ] 3.5 Add a "Restore this version" button that calls `PATCH /api/kb/[id]` with the snapshot body and creates a new version entry
- [ ] 3.6 Link each version entry in the existing version history panel to `/kb/[id]/versions/[versionId]`

## 4. KB Review Reminder Notification (Lazy Check)

- [ ] 4.1 In `app/api/kb/[id]/route.ts` GET handler, after fetching the article, check if `nextReviewAt !== null && nextReviewAt < new Date()`
- [ ] 4.2 If overdue, query for an existing `REVIEW_DUE` notification for this article created within the last 24 h; if none exists, create one for `article.ownerId`
- [ ] 4.3 Attach `reviewReminderDue: boolean` to the GET response payload
- [ ] 4.4 In `app/(dashboard)/kb/[id]/page.tsx`, render a dismissible `Alert` banner when `reviewReminderDue` is true, prompting the owner to update the article

## 5. PostgreSQL tsvector Full-Text Search

- [ ] 5.1 Create a Prisma raw SQL migration: `CREATE INDEX CONCURRENTLY kb_article_fts_idx ON "KbArticle" USING GIN (to_tsvector('english', title || ' ' || COALESCE(body, '')))`
- [ ] 5.2 Update `app/api/kb/route.ts` GET handler: when `q` param is present, replace the current `contains` filter with a `$queryRaw` using `plainto_tsquery('english', $1)` and `ts_rank` ordering
- [ ] 5.3 Ensure archived articles (`status = 'ARCHIVED'`) are excluded from all search results
- [ ] 5.4 When `q` is absent or empty, return articles ordered by `updatedAt DESC` (existing behaviour — verify and keep)
- [ ] 5.5 When the search returns zero results, call `POST /api/kb/analytics/zero-results` with `{ query, userId }` from the client
- [ ] 5.6 Create `app/api/kb/analytics/zero-results/route.ts` — POST handler that upserts a `KbZeroResultQuery` record (increment count if query already exists today)

## 6. Unit Tests

- [ ] 6.1 Create `tests/unit/kb-quality-score.test.ts` with tests for the quality score formula:
  - article updated today → recencyScore = 40
  - article updated 90 days ago → recencyScore ≈ 20 (linear decay)
  - article updated 200 days ago → recencyScore = 0
  - 8 thumbsUp, 2 thumbsDown → ratingScore = 32
  - 0 votes → ratingScore = 0
  - 50 views → viewScore = 10
  - 100+ views → viewScore = 20
  - combined score clamped to 100
- [ ] 6.2 Create `tests/unit/kb-search-ranking.test.ts` with tests for search result ordering:
  - higher ts_rank score sorts first
  - archived articles excluded
  - empty query returns results sorted by `updatedAt DESC`
  - zero-result query triggers analytics record creation
- [ ] 6.3 Run `npm run test:unit` and confirm all new tests pass

## 7. E2E Tests

- [ ] 7.1 Create `tests/e2e/service-catalog.spec.ts`:
  - authenticated as `admin@demo.com` on `demo` workspace
  - browse catalog, click a catalog item, navigate to request form
  - fill all required fields and submit
  - assert redirect to request detail page with correct title
  - assert fulfilment tasks are listed on the request detail page
- [ ] 7.2 Create `tests/e2e/kb-article.spec.ts`:
  - create a new article via `/kb/new` with TipTap content including a code block
  - assert article appears in KB list with status "Draft"
  - transition article to "Under Review" and assert status badge updates
  - open version history, click a version, assert diff view renders
  - search for the article title and assert it appears in results
  - submit a thumbs-up rating and assert count increments
- [ ] 7.3 Run `npm run test:e2e -- --project=chromium service-catalog` and confirm tests pass
- [ ] 7.4 Run `npm run test:e2e -- --project=chromium kb-article` and confirm tests pass

## 8. Obsidian Vault Updates

- [ ] 8.1 Set TASK-016 status to `in-progress` via Obsidian CLI
- [ ] 8.2 Check off TASK-016 acceptance criteria via Obsidian CLI after catalog request form is verified
- [ ] 8.3 Set TASK-016 status to `completed` via Obsidian CLI
- [ ] 8.4 Set TASK-017 status to `in-progress` via Obsidian CLI
- [ ] 8.5 Check off TASK-017 acceptance criteria via Obsidian CLI after self-service portal is verified
- [ ] 8.6 Set TASK-017 status to `completed` via Obsidian CLI
- [ ] 8.7 Set TASK-018 status to `in-progress` via Obsidian CLI
- [ ] 8.8 Check off TASK-018 acceptance criteria via Obsidian CLI after KB article management is verified
- [ ] 8.9 Set TASK-018 status to `completed` via Obsidian CLI
- [ ] 8.10 Set TASK-019 status to `in-progress` via Obsidian CLI
- [ ] 8.11 Check off TASK-019 acceptance criteria via Obsidian CLI after KB search and feedback is verified
- [ ] 8.12 Set TASK-019 status to `completed` via Obsidian CLI
