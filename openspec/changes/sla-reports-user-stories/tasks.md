# Tasks: SLA Reports & User Stories

## 1. Role-Based Dashboard Tab Switching

- [ ] Extract SLA breach rate and MTTR calculation into `lib/sla-utils.ts` as pure functions (`calculateBreachRate`, `calculateMTTR`)
- [ ] Create `components/reports-dashboard-tabs.tsx` client component with IT Manager / Technician / Executive tabs (Shadcn `Tabs`)
- [ ] Add MSP Overview tab to `ReportsDashboardTabs`, rendered only when `role === "MSP_SUPER_ADMIN"`
- [ ] Update `app/(dashboard)/reports/page.tsx` to pass `role` and all pre-fetched data as props to `ReportsDashboardTabs`; set `defaultTab` from role
- [ ] Fetch agent performance data (top 5 by resolved count + avg resolution time) in the server component when role is `IT_ADMIN` or `MSP_SUPER_ADMIN`
- [ ] Fetch technician-specific data (my open tickets sorted by `slaDueAt`, last 10 activity entries) when role is `IT_TECHNICIAN`
- [ ] Fetch cross-tenant aggregates (open ticket count + breach rate per tenant) when role is `MSP_SUPER_ADMIN`

## 2. SLA Reporting Section

- [ ] Add near-breach rate computation to `reports/page.tsx`: count tickets where `slaDueAt` is between now and now+4h and `slaBreached = false`
- [ ] Add MTTR computation using `calculateMTTR` from `lib/sla-utils.ts` over resolved tickets in the last 30 days
- [ ] Extend `components/reports-charts.tsx` with a `SLABreachAreaChart` (Recharts `AreaChart`) showing daily breach rate over 30 days
- [ ] Add MTTR trend `LineChart` to the IT Manager tab in `ReportsDashboardTabs`
- [ ] Add near-breach rate stat card to the IT Manager tab (warning color when > 20%)
- [ ] Wire SSE `sla.breached` / `sla.warning` events from `useNotifications` hook to trigger SLA stats re-fetch on the reports page

## 3. Notification Preferences UI

- [ ] Create `app/api/users/me/notification-preferences/route.ts` with `PATCH` handler that merges `preferences` into `User.meta.notificationPreferences`
- [ ] Create `app/(dashboard)/settings/notifications/page.tsx` with grouped event type toggles (Tickets / SLA / Changes / Problems) using Shadcn `Switch`
- [ ] Fetch current preferences from `GET /api/users/me` on page load; default all to `true` when key is absent
- [ ] On toggle change, call `PATCH /api/users/me/notification-preferences` and show a toast on success/error
- [ ] Add "Notifications" link to the settings navigation sidebar

## 4. MSP Cross-Tenant Summary View

- [ ] Add MSP Overview tab panel to `ReportsDashboardTabs` with a sortable Shadcn `Table` (columns: Tenant, Open Tickets, Breach Rate, Last Activity)
- [ ] Highlight breach rate cell in red (`text-destructive`) when breach rate > 15%
- [ ] Gate the MSP tab rendering with `role === "MSP_SUPER_ADMIN"` check — tab must not appear in DOM for other roles
- [ ] Verify query performance with 50+ tenants (check query plan; add index on `Ticket.tenantId` if missing)

## 5. Unit Tests — SLA Calculations

- [ ] Create `__tests__/unit/sla-breach-rate.test.ts` with Vitest tests for `calculateBreachRate`:
  - zero total tickets returns 0
  - all tickets breached returns 100
  - partial breach returns correct percentage
  - rounds to nearest integer
- [ ] Create `__tests__/unit/mttr-calculation.test.ts` with Vitest tests for `calculateMTTR`:
  - empty array returns null
  - single resolved ticket returns correct minutes
  - excludes tickets without `resolvedAt`
  - averages correctly across multiple tickets

## 6. E2E Tests

- [ ] Create `e2e/reports-page.spec.ts` with Playwright tests:
  - IT Admin sees IT Manager tab by default
  - Technician sees Technician tab by default
  - SLA breach rate card renders with a numeric value
  - Tab switching works for all three tabs
  - MSP Overview tab is not visible for non-MSP roles
- [ ] Create `e2e/notification-preferences.spec.ts` with Playwright tests:
  - Notification preferences page loads and shows all event type groups
  - Toggling off an event type persists after page reload
  - Toggling back on restores the preference

## 7. Obsidian Vault Updates

- [ ] Update Obsidian vault note for TASK-020: mark SLA reporting, notification preferences, and webhook outbound as complete; note OLA deferred to v2
- [ ] Update Obsidian vault note for TASK-021: mark role-based dashboards, SLA dashboard, and MSP cross-tenant view as complete; note export and drill-down deferred to v2
