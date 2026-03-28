# Spec: Change Request Management

## Scope

Covers TASK-010. Defines the behaviour of change request creation, field validation, approval workflows, delegation, and the missing UI gaps.

## Data Model (existing, no migration needed)

```
ChangeRequest {
  id                String
  tenantId          String
  title             String
  type              STANDARD | NORMAL | EMERGENCY
  status            DRAFT | PENDING_APPROVAL | APPROVED | IN_PROGRESS | COMPLETED | FAILED | CANCELLED
  description       String
  riskAssessment    String?
  impactAnalysis    String?
  rollbackPlan      String?
  implementationPlan String?
  scheduledStart    DateTime?
  scheduledEnd      DateTime?
  requestedById     String
  createdAt         DateTime
}

Approval {
  id              String
  changeRequestId String
  approverId      String
  delegatedToId   String?
  status          PENDING | APPROVED | REJECTED
  comment         String?
  decidedAt       DateTime?
  createdAt       DateTime
}

Team {
  id      String
  isCAB   Boolean
  quorum  Int
}
```

## Change Type Behaviour

| Type | Auto-approve | Approval flow |
|---|---|---|
| STANDARD | Yes — status set to APPROVED on create | No approvals created |
| NORMAL | No — status starts as DRAFT | CAB team members get Approval records |
| EMERGENCY | No — status starts as DRAFT | CAB team members get Approval records (fast-track: quorum = 1) |

Emergency fast-track is achieved by the existing quorum logic: if the CAB team quorum is 1, a single approval suffices.

## Change List — Clickable Rows

**Current state:** rows are `<div>` elements with no navigation.

**Required behaviour:** each row must be a `<Link href="/changes/[id]">` so clicking anywhere on the row navigates to the detail page.

**Implementation:** in `app/(dashboard)/changes/page.tsx`, replace the `<div key={c.id} className="flex items-center ...">` with `<Link key={c.id} href={/changes/${c.id}} className="flex items-center ...">`.

## New Change Form — /changes/new

**Route:** `app/(dashboard)/changes/new/page.tsx`

**Fields and validation:**

| Field | Validation |
|---|---|
| Title | Required, non-empty string |
| Type | Required, one of STANDARD / NORMAL / EMERGENCY |
| Description | Optional |
| Risk Assessment | Optional |
| Impact Analysis | Optional |
| Rollback Plan | Optional |
| Implementation Plan | Optional |
| Scheduled Start | Optional datetime |
| Scheduled End | Optional datetime; must be after Scheduled Start if both provided |

**Submit behaviour:**
1. POST to `/api/changes` with all field values.
2. On 201 response: `router.push(/changes/${data.id})`.
3. On error: display error message inline (no full-page redirect).

**Loading state:** submit button shows "Creating..." and is disabled during the request.

## Approval Workflow

### Sequential vs Parallel

The current implementation creates all CAB approvals simultaneously (parallel). The quorum check fires after each individual approval. This satisfies both sequential and parallel semantics: quorum is met when enough approvals accumulate regardless of order.

### Quorum Configuration

Quorum is read from `Team.quorum` on CAB teams. The maximum quorum across all CAB teams is used. Default is 1 if no CAB teams exist.

### Rejection

Any single REJECTED vote moves the change back to DRAFT status. The requester must re-submit for approval.

### Delegation

**Current state:** backend supports `PATCH /api/changes/[id]` with `{ delegateToId }` but there is no UI.

**Required UI in `ChangeDetailClient`:**
- Shown only when `change.status === "PENDING_APPROVAL"` and the current user has a PENDING approval.
- A "Delegate my vote" expandable section below the Approve/Reject buttons.
- A text input to search users by name/email (`GET /api/users?search=`).
- A "Delegate" button that calls `PATCH /api/changes/[id]` with `{ delegateToId: selectedUserId }`.
- On success: toast "Vote delegated" and reload.

**Server page change:** `app/(dashboard)/changes/[id]/page.tsx` must pass `currentUserId` (from session) as a prop to `ChangeDetailClient`.

### Auto-Escalation (lazy check)

Full background job escalation is out of scope. The lazy approach:
- When `GET /api/changes/[id]` is called, if any approval has `status === "PENDING"` and `createdAt` is more than 48 h ago, the response includes `escalationDue: true`.
- `ChangeDetailClient` renders an amber banner: "One or more approvers have not responded. Consider reassigning or escalating."
- No automatic reassignment is performed.

## API Contract

### POST /api/changes

Request body:
```json
{
  "title": "string (required)",
  "type": "STANDARD | NORMAL | EMERGENCY",
  "description": "string",
  "riskAssessment": "string",
  "impactAnalysis": "string",
  "rollbackPlan": "string",
  "implementationPlan": "string",
  "scheduledStart": "ISO 8601 datetime",
  "scheduledEnd": "ISO 8601 datetime"
}
```

Response 201: full `ChangeRequest` object.
Response 400: `{ "error": "Title required" }`.

### PATCH /api/changes/[id] — delegation

Request body:
```json
{ "delegateToId": "userId" }
```

Response 200: `{ "success": true }`.
Response 403: caller is not an approver.

## Acceptance Criteria Mapping

| AC | Implementation |
|---|---|
| Change types: Standard (auto-approve), Normal (CAB review), Emergency (fast-track) | Existing POST handler + quorum logic |
| Change record fields: Title, Type, Description, Risk Assessment, Impact Analysis, Rollback Plan, Implementation Plan | New /changes/new form |
| Multi-stage approval workflows (sequential or parallel) | Existing parallel approval + quorum |
| CAB group with voting quorum configuration | Team.isCAB + Team.quorum |
| Approval via web portal | Existing ApprovalActions UI |
| Auto-escalation when approver is unresponsive | Lazy escalationDue flag on GET |
| Approval delegation support | Existing backend + new delegation UI |
