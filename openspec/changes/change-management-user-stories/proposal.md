# Proposal: Change Management User Stories

## Summary

Complete the Change Management module (TASK-010, TASK-011, TASK-012) by closing the gaps between the existing implementation and the full acceptance criteria. The core data model, approval voting, calendar, and PIR sections are already in place — this change focuses on the missing UX flows, delegation, auto-escalation, PIR reminders, and test coverage.

## Problem

The change list is not navigable (rows are not clickable links). There is no form to create a new change request from the UI. Approval delegation has a backend implementation but no UI. Auto-escalation for unresponsive approvers is not implemented. PIR reminder notifications (24 h after scheduled end) are absent. There are no unit or E2E tests for the module.

## Goals

- Make every change list row a clickable link to its detail page.
- Provide a `/changes/new` form covering all required fields (Title, Type, Description, Risk Assessment, Impact Analysis, Rollback Plan, Implementation Plan, Scheduled Start/End).
- Surface the delegation UI on the change detail page so an approver can delegate their vote to another user.
- Implement a lazy PIR reminder: when a change detail is fetched and `scheduledEnd` is more than 24 h in the past with no PIR recorded, surface a reminder banner.
- Add unit tests for conflict detection and approval quorum logic.
- Add E2E tests for change creation, approval flow, and PIR recording.
- Update Obsidian vault task notes for TASK-010, TASK-011, TASK-012.

## Non-Goals

- Email-based approval response (backend email integration is out of scope for this change).
- Background job / cron-based auto-escalation (the lazy-check approach is sufficient for now).
- Weekly calendar view (monthly view already satisfies TASK-011).

## Approach

All changes are confined to the Next.js app layer. No schema migrations are required — `delegatedToId` already exists on the `Approval` model and the PIR model is in place. The new `/changes/new` page is a client component form that POSTs to the existing `POST /api/changes` endpoint. The delegation UI is added to `ChangeDetailClient`. The PIR reminder is a server-side check in the `GET /api/changes/[id]` handler that attaches a `pirReminderDue` flag to the response, rendered as a banner in `ChangeDetailClient`.

## Affected Files

- `app/(dashboard)/changes/page.tsx` — wrap rows in `<Link>`
- `app/(dashboard)/changes/new/page.tsx` — new file
- `app/api/changes/[id]/route.ts` — add `pirReminderDue` flag to GET response
- `components/change-detail-client.tsx` — add delegation UI, PIR reminder banner
- `__tests__/unit/conflict-detection.test.ts` — new file
- `__tests__/unit/approval-quorum.test.ts` — new file
- `e2e/change-management.spec.ts` — new file
- Obsidian vault: TASK-010.md, TASK-011.md, TASK-012.md
