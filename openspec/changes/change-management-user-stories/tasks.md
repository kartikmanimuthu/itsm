# Tasks: Change Management User Stories

## 1 — Make change list rows clickable links

- [ ] In `app/(dashboard)/changes/page.tsx`, replace the `<div key={c.id} className="flex items-center gap-4 px-4 py-3">` wrapper with `<Link key={c.id} href={`/changes/${c.id}`} className="flex items-center gap-4 px-4 py-3 hover:bg-muted/50 transition-colors">`.
- [ ] Verify the `Link` import from `next/link` is already present (it is).
- [ ] Smoke-test: navigate to `/changes`, click a row, confirm it lands on `/changes/[id]`.

## 2 — Create /changes/new form page

- [ ] Create `app/(dashboard)/changes/new/page.tsx` as a `"use client"` component.
- [ ] Include fields: Title (required), Type (STANDARD/NORMAL/EMERGENCY radio or select), Description, Risk Assessment, Impact Analysis, Rollback Plan, Implementation Plan, Scheduled Start (datetime-local), Scheduled End (datetime-local).
- [ ] Validate: title non-empty; if both scheduled dates provided, end must be after start.
- [ ] On submit POST to `/api/changes`; on 201 call `router.push(`/changes/${data.id}`)`.
- [ ] Show inline error on non-201 response; disable submit button and show "Creating..." during request.
- [ ] Confirm the "New Change" link in `changes/page.tsx` already points to `/changes/new` (it does — no change needed).

## 3 — Add approval delegation UI

- [ ] In `app/(dashboard)/changes/[id]/page.tsx`, read `session` server-side and pass `currentUserId` as a prop to `ChangeDetailClient`.
- [ ] Update the `ChangeData` type in `components/change-detail-client.tsx` to include `currentUserId: string` and `delegatedToId: string | null` on each `ApprovalData` entry.
- [ ] Add a `DelegateSection` sub-component inside `ApprovalActions` that renders only when the current user has a PENDING approval on this change.
- [ ] `DelegateSection` contains: a text input that calls `GET /api/users?search=` on change (debounced 300 ms), a results dropdown, and a "Delegate" button.
- [ ] On delegate button click: `PATCH /api/changes/[id]` with `{ delegateToId: selectedUserId }`. On success: `toast.success("Vote delegated")` and `window.location.reload()`.
- [ ] Confirm `GET /api/users` route exists; if not, note it as a prerequisite (check `app/api/users/route.ts`).

## 4 — Add PIR reminder notification (lazy check on change fetch)

- [ ] In `app/api/changes/[id]/route.ts` GET handler, after the Prisma query, compute `pirReminderDue`:
  - `scheduledEnd` is not null
  - `scheduledEnd < new Date(Date.now() - 24 * 60 * 60 * 1000)`
  - `change.pir === null`
  - `change.status` is one of `COMPLETED`, `IN_PROGRESS`, `APPROVED`
- [ ] Append `pirReminderDue` boolean to the JSON response object.
- [ ] Update `ChangeData` type in `components/change-detail-client.tsx` to add `pirReminderDue?: boolean`.
- [ ] In `ChangeDetailClient`, render a yellow `Alert` banner at the top of the layout when `change.pirReminderDue === true` with text: "PIR reminder: the scheduled end time was more than 24 hours ago. Please complete the Post-Implementation Review below."
- [ ] Also add `escalationDue` lazy check in the same GET handler: if any approval has `status === "PENDING"` and `createdAt < now - 48h`, set `escalationDue: true` in the response.
- [ ] Render an amber banner in `ChangeDetailClient` when `escalationDue` is true: "One or more approvers have not responded. Consider reassigning or escalating."

## 5 — Extract conflict detection and quorum logic for unit testing

- [ ] Create `lib/change-utils.ts`.
- [ ] Move `rangesOverlap(aStart, aEnd, bStart, bEnd)` from `calendar/page.tsx` to `lib/change-utils.ts` and export it.
- [ ] Add and export `detectConflicts(changes: ConflictableChange[]): Set<string>` in `lib/change-utils.ts`.
- [ ] Update `calendar/page.tsx` to import from `lib/change-utils.ts` instead of defining inline.
- [ ] Add and export `meetsQuorum(approvedCount: number, requiredQuorum: number): boolean` in `lib/change-utils.ts`.
- [ ] Add and export `isPirReminderDue(scheduledEnd: Date | null, pirExists: boolean, status: string, now: Date): boolean` in `lib/change-utils.ts`.
- [ ] Update `app/api/changes/[id]/route.ts` to use `meetsQuorum` and `isPirReminderDue` from `lib/change-utils.ts`.

## 6 — Unit tests for conflict detection and approval quorum logic

- [ ] Create `__tests__/unit/conflict-detection.test.ts`.
- [ ] Test `rangesOverlap`: fully overlapping, partial overlap, adjacent (touching), no overlap (A before B), no overlap (B before A).
- [ ] Test `detectConflicts`: two NORMAL changes overlapping → both IDs in set; STANDARD + NORMAL overlapping → empty set (STANDARD excluded); three changes two overlap → correct pair; no overlaps → empty set; change with null scheduledEnd → excluded.
- [ ] Create `__tests__/unit/approval-quorum.test.ts`.
- [ ] Test `meetsQuorum`: approvedCount >= requiredQuorum → true; approvedCount < requiredQuorum → false; edge case approvedCount === 0 → false.
- [ ] Test `isPirReminderDue`: 48h past + no PIR + COMPLETED → true; 48h past + PIR exists → false; 12h past → false; null scheduledEnd → false; DRAFT status → false; CANCELLED status → false.

## 7 — E2E tests for change creation, approval flow, PIR recording

- [ ] Create `e2e/change-management.spec.ts` using Playwright.
- [ ] Test 1 — STANDARD change creation:
  - Navigate to `/changes/new`.
  - Fill Title = "Deploy config update", Type = STANDARD.
  - Submit and assert redirect to `/changes/[id]`.
  - Assert status badge shows "APPROVED" (auto-approved).
- [ ] Test 2 — NORMAL change approval flow:
  - Create a NORMAL change via the form.
  - Assert status is "DRAFT".
  - Submit for approval (PATCH status to PENDING_APPROVAL).
  - Log in as a CAB member (or use API to cast approval vote).
  - Assert status transitions to "APPROVED" after quorum is met.
- [ ] Test 3 — PIR recording:
  - Use a change in COMPLETED status (create via API or seed).
  - Navigate to `/changes/[id]`.
  - Select outcome "SUCCESSFUL", enter notes "All good".
  - Click "Save PIR".
  - Assert toast "PIR saved" appears.
  - Reload page and assert PIR section shows "SUCCESSFUL" outcome.
- [ ] Test 4 — Clickable list rows:
  - Navigate to `/changes`.
  - Click the first row.
  - Assert URL changes to `/changes/[id]`.

## 8 — Obsidian vault updates for TASK-010, TASK-011, TASK-012

- [ ] Open TASK-010 note in the Obsidian vault.
- [ ] Update status to `In Progress` (or `Done` if all tasks above are complete).
- [ ] Add a `## Implementation Notes` section referencing the spec at `openspec/changes/change-management-user-stories/specs/change-request-management/spec.md`.
- [ ] Open TASK-011 note.
- [ ] Update status and add implementation notes referencing `specs/change-calendar-conflicts/spec.md`.
- [ ] Open TASK-012 note.
- [ ] Update status and add implementation notes referencing `specs/pir-management/spec.md`.
