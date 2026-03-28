# sla-notification-engine Specification (Delta)

> Delta spec for change `sla-reports-user-stories`. Extends `openspec/specs/sla-engine/spec.md`.

## New Requirements

### Requirement: SLA breach rate and near-breach rate reporting
The system SHALL expose SLA breach rate and near-breach rate as computed metrics on the reports page, updated in near-real-time (< 1 minute lag per PRD Goal #5).

#### Scenario: Breach rate displayed on IT Manager dashboard
- **GIVEN** a tenant has tickets with `slaBreached = true`
- **WHEN** an IT Manager views the reports page
- **THEN** the SLA breach rate SHALL be displayed as a percentage of total tickets
- **AND** the breach rate SHALL be rendered in red when it exceeds 10%

#### Scenario: Near-breach rate displayed
- **GIVEN** open tickets exist where `slaDueAt` is within the next 4 hours and `slaBreached` is false
- **WHEN** an IT Manager views the reports page
- **THEN** the near-breach rate SHALL be displayed as a percentage of open tickets

#### Scenario: Real-time breach rate update
- **WHEN** a ticket's SLA is breached while the reports page is open
- **THEN** the breach rate metric SHALL update within 1 minute without a full page reload
- **AND** the update SHALL be triggered by the existing SSE notification stream

### Requirement: Average resolution time (MTTR) metric
The system SHALL calculate and display Mean Time To Resolve (MTTR) for tickets resolved in the last 30 days.

#### Scenario: MTTR calculated correctly
- **GIVEN** resolved tickets with `resolvedAt` and `createdAt` timestamps
- **WHEN** MTTR is computed
- **THEN** it SHALL equal the average of `(resolvedAt - createdAt)` in minutes across all resolved tickets in the last 30 days
- **AND** tickets without `resolvedAt` SHALL be excluded from the calculation

#### Scenario: No resolved tickets
- **WHEN** no tickets were resolved in the last 30 days
- **THEN** MTTR SHALL display as "—" (not a number or zero)

### Requirement: Configurable notification preferences per user
Each user SHALL be able to opt in or out of individual notification event types. Preferences SHALL persist across sessions.

#### Scenario: User opts out of an event type
- **GIVEN** a user has notification preferences stored in `User.meta.notificationPreferences`
- **WHEN** the user toggles off `sla.warning` in the notification preferences UI
- **THEN** the system SHALL update `User.meta.notificationPreferences.sla.warning` to `false`
- **AND** subsequent SLA warning notifications SHALL not be delivered to that user

#### Scenario: Default opt-in behavior
- **WHEN** a user has no stored notification preferences
- **THEN** all event types SHALL default to opted-in (absence of key = true)

#### Scenario: Preferences persist after page reload
- **GIVEN** a user has toggled off a notification event type
- **WHEN** the user navigates away and returns to the notification preferences page
- **THEN** the toggle SHALL reflect the saved preference

### Requirement: Notification preferences grouped by category
The notification preferences UI SHALL group event types into logical categories for usability.

#### Scenario: Categories displayed
- **WHEN** a user views the notification preferences page
- **THEN** event types SHALL be grouped under: Tickets, SLA, Changes, Problems
- **AND** each group SHALL have a section header

### Requirement: Webhook outbound to Slack, Teams, PagerDuty (existing — verified in scope)
The existing `POST /api/webhooks` endpoint supports outbound webhooks. This requirement is satisfied by the existing implementation and requires no changes in this delta.

## Out of Scope (v1)

- OLA (Operational Level Agreements): No `Ola` Prisma model will be introduced. OLA targets for internal teams are deferred to v2.
- Email template editor UI: Configurable HTML email templates are deferred to v2. The existing hardcoded templates remain.
- Push notifications (mobile): Out of scope for this change.

## Event Type Registry

The following event types are supported for notification preferences:

| Event Type | Category | Description |
|-----------|----------|-------------|
| `ticket.assigned` | Tickets | Ticket assigned to me |
| `ticket.commented` | Tickets | New comment on my ticket |
| `ticket.status_changed` | Tickets | Status changed on my ticket |
| `sla.warning` | SLA | SLA approaching breach (< 4h remaining) |
| `sla.breached` | SLA | SLA breached |
| `change.approval_requested` | Changes | My approval is requested |
| `change.approved` | Changes | Change I submitted was approved |
| `change.rejected` | Changes | Change I submitted was rejected |
| `problem.linked` | Problems | Problem linked to my ticket |
