# Design: Change Management User Stories

## Architecture Overview

The Change Management module is a Next.js 16 server/client hybrid. Server components handle data fetching; client components handle interactive UI. The Prisma schema already contains all required models (`ChangeRequest`, `Approval`, `PIR`, `FreezeWindow`, `Team`). No new API routes or schema migrations are needed for this change.

## Component Map

```
app/(dashboard)/changes/
  page.tsx                  — server component, list view
  new/
    page.tsx                — client component, creation form
  [id]/
    page.tsx                — server component, fetches change + pirReminderDue flag
  calendar/
    page.tsx                — server component, monthly calendar

components/
  change-detail-client.tsx  — client component, approval/PIR/delegation UI

app/api/changes/
  route.ts                  — GET list, POST create
  [id]/
    route.ts                — GET detail (+ pirReminderDue), PATCH update/vote/delegate
    pir/
      route.ts              — GET/POST PIR
```

## Change List — Clickable Rows

The `<div>` wrapper around each row in `changes/page.tsx` is replaced with a `<Link href={/changes/${c.id}}>`. The existing badge layout is preserved inside the link. This is a one-line structural change.

## New Change Form — /changes/new

A client component page. Fields:

| Field | Input type | Required |
|---|---|---|
| Title | text | yes |
| Type | radio/select (STANDARD / NORMAL / EMERGENCY) | yes |
| Description | textarea | no |
| Risk Assessment | textarea | no |
| Impact Analysis | textarea | no |
| Rollback Plan | textarea | no |
| Implementation Plan | textarea | no |
| Scheduled Start | datetime-local | no |
| Scheduled End | datetime-local | no |

On submit, POSTs to `POST /api/changes`. On success, redirects to `/changes/${id}` using `router.push`. Validation: title required, scheduledEnd must be after scheduledStart if both provided.

## Approval Delegation UI

Added to `ChangeDetailClient` inside the `ApprovalActions` component. A collapsible "Delegate" section renders below the Approve/Reject buttons. It contains a user search/select input (fetches `GET /api/users?search=`) and a "Delegate" button that calls `PATCH /api/changes/[id]` with `{ delegateToId }`. The existing backend handler already processes this field.

The delegation section is only shown when `change.status === "PENDING_APPROVAL"` and the current user has a PENDING approval record. Since `ChangeDetailClient` is a client component without direct session access, the server page passes a `currentUserId` prop derived from the session.

## PIR Reminder — Lazy Check

In `GET /api/changes/[id]/route.ts`, after fetching the change, the following check is added:

```
pirReminderDue = change.scheduledEnd !== null
  && change.pir === null
  && new Date(change.scheduledEnd) < new Date(Date.now() - 24 * 60 * 60 * 1000)
  && ["COMPLETED", "IN_PROGRESS", "APPROVED"].includes(change.status)
```

The flag is appended to the JSON response. `ChangeDetailClient` renders a yellow `Alert` banner at the top when `pirReminderDue` is true, prompting the user to complete the PIR.

## Conflict Detection Logic (unit-testable)

The `rangesOverlap` function in `calendar/page.tsx` is extracted to `lib/change-utils.ts` and exported. The conflict detection loop is also extracted as `detectConflicts(changes)` returning a `Set<string>` of conflicting IDs. Both functions are pure and have no Prisma dependency, making them straightforward to unit test.

## Approval Quorum Logic (unit-testable)

The `checkQuorumAndAutoApprove` function in `app/api/changes/[id]/route.ts` depends on Prisma. For unit testing, the quorum calculation logic is extracted to a pure function in `lib/change-utils.ts`:

```ts
function meetsQuorum(approvedCount: number, requiredQuorum: number): boolean
```

The Prisma-dependent parts remain in the route handler but delegate to this function.

## E2E Tests

Playwright tests cover three flows:
1. Create a STANDARD change → verify auto-approved status.
2. Create a NORMAL change → approve as CAB member → verify APPROVED status.
3. Complete a change → record PIR outcome → verify PIR saved.

Tests use the existing test user/tenant seeded in the dev database.

## Data Flow Diagram

```
User → /changes/new form
  → POST /api/changes
    → prisma.changeRequest.create
    → if NORMAL/EMERGENCY: create Approval records for CAB members
  → redirect /changes/[id]

CAB member → /changes/[id]
  → PATCH /api/changes/[id] { approvalAction: "approve" }
    → prisma.approval.update
    → checkQuorumAndAutoApprove → meetsQuorum()
      → if met: prisma.changeRequest.update { status: APPROVED }

CAB member → delegate
  → PATCH /api/changes/[id] { delegateToId }
    → prisma.approval.update { delegatedToId }
    → prisma.approval.create for delegate

GET /changes/[id] (server)
  → GET /api/changes/[id]
    → attach pirReminderDue flag
  → pass to ChangeDetailClient
    → render reminder banner if pirReminderDue
```
