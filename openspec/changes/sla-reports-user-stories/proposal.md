# Proposal: SLA Reports & User Stories

## Summary

Close the remaining gaps for TASK-020 (SLA Policies & Notification Engine) and TASK-021 (Reports & Analytics Dashboards) by adding role-based dashboard views, an SLA reporting section, notification preferences UI, and an MSP cross-tenant summary view. All work is confined to the Next.js app layer — no schema migrations are required.

## Problem

The reports page exists but renders a single undifferentiated view regardless of the user's role. IT Managers, Technicians, and Executives each need a tailored dashboard. The SLA reporting section (breach rate chart, near-breach rate, avg resolution time) is missing. Users have no way to opt in or out of individual notification event types. MSP super-admins have no cross-tenant health view. There are no unit or E2E tests for SLA calculations or the reports page.

## Goals

- Add role-based tab switching (IT Manager / Technician / Executive) to the reports page, each showing the correct metrics per the acceptance criteria.
- Add an SLA reporting section with a breach rate chart, near-breach rate, and average resolution time (MTTR).
- Add a notification preferences UI in user settings that lets each user opt in or out per event type, stored in `User.meta` JSON.
- Add an MSP cross-tenant summary view visible only to `MSP_SUPER_ADMIN` showing health across 50+ tenants.
- Add unit tests for SLA breach rate calculation and MTTR calculation.
- Add E2E tests for the reports page and notification preferences flow.
- Update Obsidian vault task notes for TASK-020 and TASK-021.

## Non-Goals

- OLA (Operational Level Agreements) model and schema changes — deferred to v2.
- Background cron-based SLA escalation — the existing lazy-check approach is sufficient.
- Email delivery infrastructure changes — the existing notification API and webhook outbound are already in place.
- New WebSocket infrastructure — SSE via the existing notifications API is sufficient for real-time SLA dashboard updates.

## Approach

All changes are confined to the Next.js app layer. The reports page gains a client-side tab component (`ReportsDashboardTabs`) that switches between role-specific views; the server component passes role and all pre-fetched data as props. The SLA reporting section queries `ticket.slaBreached`, `ticket.slaDueAt`, and `ticket.resolvedAt` to compute breach rate, near-breach rate, and MTTR — no new API routes needed. Notification preferences are stored in the existing `User.meta` JSON field (no migration) and exposed via a new `PATCH /api/users/me/notification-preferences` endpoint. The MSP cross-tenant view queries `Tenant` + aggregated ticket counts in a single `Promise.all`, gated by role check. Unit tests use Vitest with pure functions extracted from the reports page data layer. E2E tests use Playwright.

## Affected Files

- `app/(dashboard)/reports/page.tsx` — add role-based tab switching, SLA reporting section, MSP view
- `components/reports-dashboard-tabs.tsx` — new client component for tab UI
- `components/reports-charts.tsx` — extend with SLA breach chart and MTTR trend
- `app/(dashboard)/settings/notifications/page.tsx` — new notification preferences page
- `app/api/users/me/notification-preferences/route.ts` — new PATCH endpoint
- `lib/sla-utils.ts` — extract breach rate and MTTR calculation as pure functions
- `__tests__/unit/sla-breach-rate.test.ts` — new unit test file
- `__tests__/unit/mttr-calculation.test.ts` — new unit test file
- `e2e/reports-page.spec.ts` — new E2E test file
- `e2e/notification-preferences.spec.ts` — new E2E test file
- Obsidian vault: TASK-020.md, TASK-021.md
