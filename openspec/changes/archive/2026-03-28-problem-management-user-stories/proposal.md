## Why

The Problem Management module (TASK-007 through TASK-009) was scaffolded with all tasks marked `completed` but every acceptance criteria checkbox remains unchecked. The existing code has partial implementations — the problem list page has no clickable links, the problems page has no "New Problem" form, the RCA section exists but lacks Fault Tree template, incident timeline is missing, KEDB expiry notifications are not implemented, and there are no meaningful unit or E2E tests covering the business logic. This change delivers all P0/P1 user stories and comprehensive test coverage.

## What Changes

- Implement all acceptance criteria for TASK-007: Problem Record Management (clickable list, new problem form, incident linking, lifecycle transitions, Problem Manager ownership)
- Implement all acceptance criteria for TASK-008: RCA Tools (add Fault Tree template, incident timeline, evidence attachment wired to upload API, one-click KB publish)
- Implement all acceptance criteria for TASK-009: KEDB (expiry date auto-review notification, KEDB search in ticket creation already exists via `KedbSuggestions`, verify and harden)
- Write unit tests for: RCA parsing logic, KEDB search, problem lifecycle transitions, expiry notification logic
- Write E2E tests for: problem creation flow, RCA save, KB publish, KEDB search in ticket form, known error flag toggle
- Update Obsidian vault TASK-007 through TASK-009 via CLI — check off criteria and set status to `completed`

## Capabilities

### New Capabilities

- `problem-record-management`: Full CRUD for problem records — clickable list with links, new problem creation form, lifecycle status transitions, Problem Manager role assignment, incident linking UI
- `rca-tools`: Extended RCA with Fault Tree template, incident timeline view (chronological list of linked tickets), evidence attachment via upload API
- `kedb-expiry-notifications`: Auto-review notification when a Known Error's `expiryDate` is reached — checked on problem fetch and on a scheduled basis
- `problem-management-tests`: Unit tests for RCA parsing, KEDB search logic, lifecycle validation; E2E tests for full problem management flows

### Modified Capabilities

<!-- No existing specs to modify -->

## Impact

- `app/(dashboard)/problems/page.tsx` — add clickable links to problem rows
- `app/(dashboard)/problems/new/page.tsx` — new problem creation form (missing page)
- `components/problem-detail-client.tsx` — add Fault Tree RCA template, incident timeline, expiry notification badge
- `app/api/problems/[id]/route.ts` — add expiry notification trigger on fetch
- `tests/unit/problem-management.test.ts` — new unit test file
- `tests/e2e/problem-management.spec.ts` — replace stub with full authenticated E2E tests
- Obsidian vault `ITSM/Tasks/TASK-007.md` through `TASK-009.md` — acceptance criteria checked off via CLI
