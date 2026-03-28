# Design: SLA Reports & User Stories

## Architecture Overview

The change touches three areas: (1) the reports page and its data layer, (2) notification preferences storage and API, and (3) MSP cross-tenant aggregation. All are confined to the Next.js app layer. No Prisma migrations are required.

## Role-Based Dashboard Views

### Tab Component

`ReportsDashboardTabs` is a client component that receives all pre-fetched data as props and renders one of three tab panels based on the active tab. The server component (`reports/page.tsx`) determines the default tab from the user's role and passes it as `defaultTab`. Users can switch tabs freely — the tab state is local to the client component (no URL param needed for v1).

Tab panels:

| Tab | Visible to | Key metrics |
|-----|-----------|-------------|
| IT Manager | `IT_ADMIN`, `MSP_SUPER_ADMIN` | Open tickets by priority, SLA compliance rate, MTTR trend (Recharts LineChart), agent performance table |
| Technician | `IT_TECHNICIAN` | My tickets queue (assigned to me, open), upcoming SLA deadlines (tickets where `slaDueAt` < now + 4h), recent activity feed |
| Executive | `END_USER`, `PROBLEM_MANAGER`, others | Ticket volume trend (30-day bar chart), top categories (pie chart), cost-per-ticket estimate, NPS/CSAT score |

The server component fetches all data needed for all tabs in a single `Promise.all` to avoid waterfall. Role-gated data (e.g., agent performance) is only fetched when the role warrants it.

### SLA Reporting Section

Added as a dedicated section within the IT Manager tab. Data sources:

- `breachRate` = `breachedTickets / totalTickets * 100` (already computed)
- `nearBreachRate` = tickets where `slaDueAt` is between now and now+4h, not yet breached, divided by open tickets
- `mttr` = average of `(resolvedAt - createdAt)` in minutes for resolved tickets in the last 30 days

These calculations are extracted into `lib/sla-utils.ts` as pure functions so they can be unit-tested without a database.

The SLA breach rate chart is a Recharts `AreaChart` showing breach rate over the last 30 days, bucketed by day. The data is derived from `recentTickets` (already fetched) by grouping on `createdAt` day and computing the breach ratio per day.

## Notification Preferences

### Storage

Notification preferences are stored in `User.meta` JSON under the key `notificationPreferences`. This is a map of event type to boolean:

```json
{
  "notificationPreferences": {
    "ticket.assigned": true,
    "ticket.commented": true,
    "sla.warning": true,
    "sla.breached": true,
    "change.approval_requested": false,
    "change.approved": true,
    "problem.linked": false
  }
}
```

Default is opt-in for all event types (absence of a key = true).

### API

`PATCH /api/users/me/notification-preferences` accepts `{ preferences: Record<string, boolean> }` and merges into `User.meta.notificationPreferences` using Prisma's JSON update. Returns the updated preferences object.

### UI

`app/(dashboard)/settings/notifications/page.tsx` renders a list of event types grouped by category (Tickets, SLA, Changes, Problems) with a toggle switch per event type. It fetches current preferences from `GET /api/users/me` and PATCHes on toggle change. Uses Shadcn `Switch` component.

## MSP Cross-Tenant View

Visible only when `role === "MSP_SUPER_ADMIN"`. Rendered as an additional tab ("MSP Overview") in `ReportsDashboardTabs`.

Data fetched server-side:

```ts
const tenants = await prisma.tenant.findMany({
  select: {
    id: true, name: true,
    _count: { select: { tickets: true } },
  },
  orderBy: { name: "asc" },
  take: 100,
});
```

For each tenant, breach rate is computed from a single `groupBy` query on `slaBreached`. The view renders a sortable table (Shadcn `Table`) with columns: Tenant, Open Tickets, Breach Rate, Last Activity. Breach rate > 15% is highlighted in red.

## Real-Time SLA Updates

The existing `GET /api/notifications` SSE stream already pushes events to connected clients. The SLA dashboard section subscribes to this stream (via the existing `useNotifications` hook) and re-fetches SLA stats when a `sla.breached` or `sla.warning` event arrives. This satisfies the PRD Goal #5 requirement of breach rate visible in < 1 minute without new infrastructure.

## Non-Goals (v1)

- OLA (Operational Level Agreements): No `Ola` model will be added to the Prisma schema in this change. OLA support is deferred to v2 and noted in the sla-notification-engine spec as a future requirement.
- Background job escalation: The lazy-check approach (check on ticket fetch) is sufficient.
- Cost-per-ticket calculation: The Executive dashboard shows a static estimate based on `totalTickets * configurable_cost_per_ticket` from tenant settings; no new cost model is introduced.

## Data Flow Diagram

```
reports/page.tsx (Server Component)
  └─ Promise.all([...prisma queries...])
       └─ ReportsDashboardTabs (Client Component)
            ├─ ITManagerTab
            │    ├─ SLA Reporting Section (breach chart, near-breach, MTTR)
            │    └─ Agent Performance Table
            ├─ TechnicianTab
            │    ├─ My Tickets Queue
            │    └─ Upcoming SLA Deadlines
            ├─ ExecutiveTab
            │    ├─ Volume Trend Chart
            │    ├─ Top Categories Pie
            │    └─ CSAT / NPS Score
            └─ MSPOverviewTab (MSP_SUPER_ADMIN only)
                 └─ Cross-Tenant Health Table
```

## Testing Strategy

Unit tests (Vitest) cover the pure functions in `lib/sla-utils.ts`:
- `calculateBreachRate(total, breached)` — boundary cases (0 tickets, all breached, none breached)
- `calculateMTTR(tickets)` — empty array, single ticket, mixed resolved/unresolved

E2E tests (Playwright) cover:
- Reports page renders correct default tab per role
- SLA breach rate card shows correct value
- Notification preferences toggle persists after page reload
