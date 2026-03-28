# Spec: PIR Management

## Scope

Covers TASK-012. Defines the behaviour of Post-Implementation Review creation, outcome recording, and the 24-hour reminder notification.

## Existing Implementation

- `app/api/changes/[id]/pir/route.ts` — GET and POST (upsert) PIR records.
- `components/change-detail-client.tsx` — `PirSection` component renders outcome selector and notes textarea, shown when `change.status` is `COMPLETED` or `FAILED`.

The PIR model is already in the Prisma schema:

```
PIR {
  id              String
  tenantId        String
  changeRequestId String   @unique
  outcome         SUCCESSFUL | PARTIAL | FAILED
  notes           String?
  completedAt     DateTime?
  createdAt       DateTime
}
```

## PIR Lifecycle

```
Change reaches COMPLETED or FAILED status
  → PIR section becomes visible in the detail UI
  → User selects outcome and optionally adds notes
  → POST /api/changes/[id]/pir
    → upsert PIR record
    → set completedAt = now()
```

A PIR is linked 1:1 to a change request (`changeRequestId` is unique). Submitting again updates the existing record (upsert behaviour).

## Outcome Values

| Value | Meaning |
|---|---|
| SUCCESSFUL | Change implemented as planned with no issues |
| PARTIAL | Change partially implemented or with minor issues |
| FAILED | Change failed; rollback executed or change abandoned |

When outcome is FAILED or PARTIAL, notes are strongly encouraged but not enforced at the API level.

## PIR Reminder — 24-Hour Lazy Check

**Trigger condition:** all of the following must be true:
1. `change.scheduledEnd` is not null.
2. `change.scheduledEnd` is more than 24 hours in the past (`scheduledEnd < now - 86400s`).
3. No PIR record exists for the change (`change.pir === null`).
4. Change status is one of: `COMPLETED`, `IN_PROGRESS`, `APPROVED`.

**Where the check runs:** in `GET /api/changes/[id]/route.ts`, after the Prisma query. The flag is computed server-side and appended to the response JSON:

```json
{
  ...changeFields,
  "pirReminderDue": true
}
```

**UI rendering:** `ChangeDetailClient` receives `pirReminderDue` as part of the change data type. When true, an `Alert` component is rendered at the top of the page:

> "PIR reminder: the scheduled end time was more than 24 hours ago. Please complete the Post-Implementation Review below."

The banner uses a yellow/warning variant. It is dismissed automatically once a PIR is saved (the flag will be false on next fetch because `change.pir` will be non-null).

**No background job is required.** The check is purely lazy — it fires on every detail page load.

## API Contract

### POST /api/changes/[id]/pir

Request body:
```json
{
  "outcome": "SUCCESSFUL | PARTIAL | FAILED",
  "notes": "string (optional)"
}
```

Response 201 (new PIR): full PIR object.
Response 200 (updated PIR): full PIR object.
Response 400: `{ "error": "outcome must be SUCCESSFUL, PARTIAL, or FAILED" }`.
Response 404: change not found.

### GET /api/changes/[id] — extended response

```json
{
  "id": "...",
  "status": "COMPLETED",
  "scheduledEnd": "2026-03-27T10:00:00Z",
  "pir": null,
  "pirReminderDue": true,
  ...
}
```

## ChangeData Type Update

`components/change-detail-client.tsx` — the `ChangeData` type gains:

```ts
pirReminderDue?: boolean
```

The `ChangeDetailClient` component renders the reminder banner when `change.pirReminderDue === true`.

## Unit Test Specification

No pure logic to extract for PIR (the upsert is Prisma-bound). The reminder flag computation is simple enough to be covered by the E2E test. If a pure helper is extracted:

```ts
// lib/change-utils.ts
export function isPirReminderDue(
  scheduledEnd: Date | null,
  pirExists: boolean,
  status: string,
  now: Date
): boolean
```

This function can be unit tested with the following cases:

| scheduledEnd | pirExists | status | now | Expected |
|---|---|---|---|---|
| 48h ago | false | COMPLETED | now | true |
| 48h ago | true | COMPLETED | now | false (PIR exists) |
| 12h ago | false | COMPLETED | now | false (< 24h) |
| null | false | COMPLETED | now | false (no scheduled end) |
| 48h ago | false | DRAFT | now | false (wrong status) |
| 48h ago | false | CANCELLED | now | false (wrong status) |

## Acceptance Criteria Mapping

| AC | Implementation |
|---|---|
| PIR record linked to change request on closure | PIR.changeRequestId unique FK; section shown on COMPLETED/FAILED |
| Outcome recording: Successful / Partial / Failed with reason | Outcome selector + notes textarea in PirSection |
| Automated PIR reminder 24 hours after scheduled change end time | pirReminderDue flag on GET /api/changes/[id] + banner in ChangeDetailClient |
