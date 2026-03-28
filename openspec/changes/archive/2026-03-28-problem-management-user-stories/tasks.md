## 1. Problem List & Navigation

- [x] 1.1 Make problem rows in `app/(dashboard)/problems/page.tsx` clickable links to `/problems/:id`
- [x] 1.2 Add owner and linked ticket count columns to the problem list

## 2. New Problem Form

- [x] 2.1 Create `app/(dashboard)/problems/new/page.tsx` with form fields: Title, Description, Impact, Category, Known Error flag, Expiry Date, Owner
- [x] 2.2 Wire form submission to `POST /api/problems` and redirect to new problem detail page on success

## 3. RCA — Fault Tree Template

- [x] 3.1 Add "Fault Tree" tab to `RcaSection` in `components/problem-detail-client.tsx`
- [x] 3.2 Render Fault Tree as top-event input + dynamic list of contributing cause inputs
- [x] 3.3 Persist Fault Tree as `{ faultTree: { top, causes[] } }` JSON in `rootCause` via existing save function

## 4. Incident Timeline

- [x] 4.1 Add `IncidentTimeline` section to `ProblemDetailClient` showing linked tickets sorted by `createdAt` ascending
- [x] 4.2 Each timeline entry links to `/tickets/:id` and shows number, title, status badge, and date

## 5. KEDB Expiry Notifications

- [x] 5.1 In `GET /api/problems/[id]/route.ts`, after fetching the problem, check if `isKnownError && expiryDate < now`
- [x] 5.2 If expired, check for existing KEDB_EXPIRY notification for this problem within last 24h; if none, create one for the owner
- [x] 5.3 Add "Expiry Review Required" badge to `ProblemDetailClient` when `isKnownError && expiryDate` is past

## 6. Unit Tests

- [x] 6.1 Create `tests/unit/problem-management.test.ts` with RCA parsing tests (5-Whys, Fishbone, Fault Tree round-trip)
- [x] 6.2 Add KEDB expiry logic unit tests (expired vs non-expired, idempotency guard)
- [x] 6.3 Add problem lifecycle transition validation tests (valid and invalid transitions)
- [x] 6.4 Run `npm run test:unit` and confirm all new tests pass

## 7. E2E Tests

- [x] 7.1 Fix E2E auth helper credentials in `tests/e2e/helpers/auth.ts` to use `admin@demo.com / demo` workspace
- [x] 7.2 Replace stub `tests/e2e/problem-management.spec.ts` with authenticated tests: problem creation, status transition, RCA save, KB publish
- [x] 7.3 Add KEDB search E2E test in ticket creation flow
- [x] 7.4 Run `npm run test:e2e -- --project=chromium problem-management` and confirm tests pass

## 8. Obsidian Kanban Updates

- [x] 8.1 Reset TASK-007 through TASK-009 status to `in-progress` via Obsidian CLI
- [x] 8.2 Check off TASK-007 acceptance criteria via Obsidian CLI after problem record management is verified
- [x] 8.3 Check off TASK-008 acceptance criteria via Obsidian CLI after RCA tools are verified
- [x] 8.4 Check off TASK-009 acceptance criteria via Obsidian CLI after KEDB is verified
- [x] 8.5 Set TASK-007 through TASK-009 status to `completed` via Obsidian CLI
