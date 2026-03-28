# analytics-dashboards Specification (Delta)

> Delta spec for change `sla-reports-user-stories`. New spec — no existing main spec to extend.

## Purpose

Define the requirements for role-based analytics dashboards in the ITSM platform. Each role sees a tailored view of the data most relevant to their responsibilities.

## Requirements

### Requirement: IT Manager Dashboard
The system SHALL provide an IT Manager dashboard showing operational health metrics.

#### Scenario: Open tickets by priority displayed
- **WHEN** an IT Manager or IT Admin views the reports page
- **THEN** a chart SHALL display open ticket counts grouped by priority (CRITICAL, HIGH, MEDIUM, LOW)

#### Scenario: SLA compliance rate displayed
- **WHEN** an IT Manager views the reports page
- **THEN** the SLA compliance rate SHALL be displayed as `(1 - breachRate) * 100`%
- **AND** it SHALL be shown alongside the raw breach count

#### Scenario: MTTR trend chart displayed
- **WHEN** an IT Manager views the reports page
- **THEN** a line chart SHALL display MTTR trend over the last 30 days, bucketed by day

#### Scenario: Agent performance table displayed
- **WHEN** an IT Manager views the reports page
- **THEN** a table SHALL display the top 5 agents by resolved ticket count in the last 30 days
- **AND** each row SHALL show: agent name, resolved count, avg resolution time

### Requirement: Technician Dashboard
The system SHALL provide a Technician dashboard focused on personal workload and upcoming deadlines.

#### Scenario: My tickets queue displayed
- **WHEN** a Technician views the reports page
- **THEN** a list SHALL display all open tickets assigned to the current user
- **AND** tickets SHALL be sorted by SLA due date ascending (most urgent first)

#### Scenario: Upcoming SLA deadlines highlighted
- **WHEN** a Technician views the reports page
- **THEN** tickets with `slaDueAt` within the next 4 hours SHALL be highlighted with a warning indicator
- **AND** already-breached tickets SHALL be highlighted with a critical indicator

#### Scenario: Recent activity feed displayed
- **WHEN** a Technician views the reports page
- **THEN** the last 10 activity log entries for tickets assigned to the current user SHALL be shown

### Requirement: Executive Dashboard
The system SHALL provide an Executive dashboard showing high-level business metrics.

#### Scenario: Ticket volume trend displayed
- **WHEN** an Executive views the reports page
- **THEN** a bar chart SHALL display ticket volume by day for the last 30 days

#### Scenario: Top categories displayed
- **WHEN** an Executive views the reports page
- **THEN** a pie chart SHALL display the top 5 ticket categories by volume

#### Scenario: Cost-per-ticket estimate displayed
- **WHEN** an Executive views the reports page
- **THEN** a cost-per-ticket estimate SHALL be displayed
- **AND** it SHALL be calculated as `totalTickets * costPerTicket` where `costPerTicket` defaults to $15 if not configured in tenant settings

#### Scenario: NPS/CSAT score displayed
- **WHEN** an Executive views the reports page
- **THEN** the average CSAT rating and response count SHALL be displayed
- **AND** if fewer than 5 responses exist, a "Insufficient data" message SHALL be shown instead of a score

### Requirement: Role-based default tab
The system SHALL default to the appropriate dashboard tab based on the user's role.

#### Scenario: IT Admin sees IT Manager tab by default
- **WHEN** a user with role `IT_ADMIN` or `MSP_SUPER_ADMIN` navigates to the reports page
- **THEN** the IT Manager tab SHALL be active by default

#### Scenario: Technician sees Technician tab by default
- **WHEN** a user with role `IT_TECHNICIAN` navigates to the reports page
- **THEN** the Technician tab SHALL be active by default

#### Scenario: Other roles see Executive tab by default
- **WHEN** a user with any other role navigates to the reports page
- **THEN** the Executive tab SHALL be active by default

#### Scenario: Users can switch tabs freely
- **WHEN** any authenticated user views the reports page
- **THEN** they SHALL be able to switch to any tab regardless of their role

### Requirement: MSP Cross-Tenant Health View
The system SHALL provide an MSP cross-tenant summary view visible only to `MSP_SUPER_ADMIN` users.

#### Scenario: Cross-tenant table displayed
- **WHEN** an `MSP_SUPER_ADMIN` views the reports page
- **THEN** an "MSP Overview" tab SHALL be visible
- **AND** it SHALL display a table of all tenants with columns: Tenant Name, Open Tickets, Breach Rate, Last Activity

#### Scenario: High breach rate highlighted
- **WHEN** a tenant's breach rate exceeds 15%
- **THEN** the breach rate cell SHALL be highlighted in red

#### Scenario: MSP tab hidden for non-MSP roles
- **WHEN** a user without the `MSP_SUPER_ADMIN` role views the reports page
- **THEN** the MSP Overview tab SHALL NOT be rendered or accessible

#### Scenario: Tenant count scalability
- **WHEN** the MSP has 50 or more tenants
- **THEN** the cross-tenant table SHALL render all tenants without pagination errors
- **AND** the query SHALL complete within 2 seconds

### Requirement: Real-time SLA dashboard updates
The SLA metrics on the IT Manager dashboard SHALL update in near-real-time without a full page reload.

#### Scenario: Breach event triggers metric refresh
- **WHEN** a ticket's SLA is breached
- **THEN** the SSE notification stream SHALL deliver a `sla.breached` event to connected clients
- **AND** the reports page SHALL re-fetch SLA stats within 1 minute of receiving the event

## Non-Goals (v1)

- Saved/custom dashboard layouts: Users cannot rearrange or save custom dashboard configurations.
- Dashboard export to PDF/CSV: Export functionality is deferred to v2.
- Drill-down from chart to ticket list: Charts are read-only in v1; clicking a bar does not navigate to a filtered ticket list.
- OLA metrics: No OLA-specific metrics are shown (OLA model deferred to v2).
