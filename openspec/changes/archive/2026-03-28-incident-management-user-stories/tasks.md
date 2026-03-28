## 1. Schema & Migration

- [x] 1.1 Add `parentId String?` self-relation to Ticket model in `prisma/schema.prisma`
- [x] 1.2 Add `onHoldUntil DateTime?` field to Ticket model
- [x] 1.3 Add `lastAssignedAt DateTime?` to User model for round-robin tracking
- [x] 1.4 Run `prisma migrate dev --name incident-management-fields`

## 2. Ticket Intake — API

- [x] 2.1 Implement trigram duplicate detection in `GET /api/tickets/duplicates` using `pg_trgm` similarity query (threshold 0.4)
- [x] 2.2 Implement email threading in `POST /api/inbound-email` — parse `Re: [Ticket #N]` subject pattern and append as comment instead of creating new ticket
- [x] 2.3 Fix `POST /api/v1/tickets` to correctly handle `status as any` and `priority as any` casts using proper Prisma enum imports

## 3. Ticket Intake — UI

- [x] 3.1 Install and configure TipTap editor (`@tiptap/react`, `@tiptap/starter-kit`) in `app/(dashboard)/tickets/new/page.tsx`
- [x] 3.2 Add dynamic field visibility to new ticket form based on selected category
- [x] 3.3 Add file attachment input with 50MB client-side size validation wired to `POST /api/upload`
- [x] 3.4 Add duplicate detection UI — show warning panel with matching tickets before form submission

## 4. Ticket Lifecycle — API

- [x] 4.1 Update `PUT /api/tickets/[id]` to support `parentId` field for parent/child linking
- [x] 4.2 Update `PUT /api/tickets/[id]` to handle `onHoldUntil` — set when status transitions to Pending
- [x] 4.3 Add lazy on-hold auto-resume logic in `GET /api/tickets/[id]` — if `onHoldUntil` is past and status is Pending, transition to Open and log activity
- [x] 4.4 Update `autoAssignTicket` in `lib/auto-assign.ts` to use round-robin via `lastAssignedAt` ordering
- [x] 4.5 Verify ticket merge in `POST /api/tickets/[id]/merge` copies comments from source to target ticket

## 5. Ticket Lifecycle — UI

- [x] 5.1 Add parent ticket selector to ticket detail page (`app/(dashboard)/tickets/[id]/page.tsx`)
- [x] 5.2 Add children list section to ticket detail page showing linked child tickets
- [x] 5.3 Add on-hold reason code input and `onHoldUntil` datetime picker to status transition UI
- [x] 5.4 Show "Resume pending" badge on ticket cards/detail when `onHoldUntil` is past

## 6. Ticket Collaboration — API

- [x] 6.1 Add `isInternal Boolean @default(false)` to Comment model and update `POST /api/tickets/[id]/comments` to accept and store the flag
- [x] 6.2 Filter internal comments from responses when the requesting user is an end-user (role check)
- [x] 6.3 Implement @mention parsing in comment creation — extract `@username` tokens, look up users, create MENTION notifications
- [x] 6.4 Verify CSAT survey creation on ticket closure in `PUT /api/tickets/[id]` status transition to Closed

## 7. Ticket Collaboration — UI

- [x] 7.1 Add "Internal Note" toggle to the comment composer on ticket detail page
- [x] 7.2 Style internal notes with a distinct visual treatment (e.g., yellow background, lock icon)
- [x] 7.3 Add @mention autocomplete in comment composer (show user list on `@` keypress)

## 8. SLA Engine — Core

- [x] 8.1 Verify `calculateSlaDueAt` in `lib/sla.ts` correctly skips weekends and non-business hours when `businessHoursOnly` is true
- [x] 8.2 Add holiday calendar exclusion to `calculateSlaDueAt` — fetch tenant holidays and skip those dates
- [x] 8.3 Implement SLA pause/resume logic in `PUT /api/tickets/[id]` — record `slaPausedAt` on Pending transition, extend `slaDueAt` on resume

## 9. SLA Engine — UI

- [x] 9.1 Add SLA countdown timer component to ticket detail page — shows HH:MM remaining, turns red at <10% remaining
- [x] 9.2 Show "SLA Breached" badge in red when `slaDueAt` is in the past
- [x] 9.3 Add SLA status indicator (green/amber/red) to ticket list rows

## 10. Obsidian Kanban Updates

- [x] 10.1 Reset TASK-003 through TASK-006 status to `in-progress` via Obsidian CLI at start of implementation
- [x] 10.2 Check off TASK-003 acceptance criteria checkboxes via Obsidian CLI after ticket intake is verified
- [x] 10.3 Check off TASK-004 acceptance criteria checkboxes via Obsidian CLI after ticket lifecycle is verified
- [x] 10.4 Check off TASK-005 acceptance criteria checkboxes via Obsidian CLI after collaboration is verified
- [x] 10.5 Check off TASK-006 acceptance criteria checkboxes via Obsidian CLI after SLA engine is verified
- [x] 10.6 Set TASK-003 through TASK-006 status to `completed` via Obsidian CLI after all criteria pass
