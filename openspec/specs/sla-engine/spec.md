# sla-engine Specification

## Purpose
TBD - created by archiving change incident-management-user-stories. Update Purpose after archive.
## Requirements
### Requirement: Multiple SLA policies per tenant with priority-based targets
The system SHALL support multiple SLA policies per tenant, each targeting a specific ticket priority with configurable response and resolution time targets.

#### Scenario: SLA policy matched on ticket creation
- **WHEN** a ticket is created with a given priority
- **THEN** the system SHALL find the matching SLA policy for that tenant and priority
- **AND** set `slaDueAt` on the ticket based on the policy's `resolutionMinutes`

#### Scenario: No matching SLA policy
- **WHEN** a ticket is created and no SLA policy matches its priority
- **THEN** `slaDueAt` SHALL remain null and no SLA timer SHALL be shown

### Requirement: Business-hours-aware SLA timer
The system SHALL calculate SLA due dates counting only business hours as defined by the SLA policy's `businessHoursOnly` flag and the tenant's work calendar.

#### Scenario: SLA calculated with business hours only
- **WHEN** a ticket is created at 5pm Friday with a policy requiring 8 business hours
- **THEN** `slaDueAt` SHALL be set to 1pm the following Monday (skipping weekend)

#### Scenario: SLA calculated with calendar hours
- **WHEN** a ticket is created with a policy where `businessHoursOnly` is false
- **THEN** `slaDueAt` SHALL be calculated as creation time plus `resolutionMinutes` in wall-clock time

### Requirement: Holiday calendar integration that pauses SLA timers
The system SHALL pause SLA timer calculation on dates defined in the tenant's holiday calendar.

#### Scenario: SLA spans a holiday
- **WHEN** a ticket's SLA window includes a date in the tenant's holiday calendar
- **THEN** that day SHALL be excluded from the business-hours calculation
- **AND** `slaDueAt` SHALL be extended accordingly

### Requirement: Visual SLA countdown timer on ticket detail page
The system SHALL display a live countdown timer on the ticket detail page showing time remaining until SLA breach.

#### Scenario: SLA countdown displayed
- **WHEN** a user views a ticket with a non-null `slaDueAt`
- **THEN** a countdown timer SHALL be visible showing hours and minutes remaining
- **AND** the timer SHALL turn red when less than 10% of SLA time remains

#### Scenario: SLA already breached
- **WHEN** a user views a ticket where `slaDueAt` is in the past
- **THEN** the timer SHALL display "SLA Breached" in red

### Requirement: Multi-level escalation at configurable percentage of SLA elapsed
The system SHALL trigger escalation notifications when a configurable percentage of SLA time has elapsed without resolution.

#### Scenario: Escalation threshold reached
- **WHEN** the elapsed time on a ticket reaches the configured escalation threshold (e.g., 75% of SLA)
- **THEN** an escalation notification SHALL be sent to the assigned technician's manager
- **AND** an activity log entry SHALL record the escalation event

### Requirement: SLA pause on Pending status transitions
The system SHALL pause the SLA timer when a ticket is moved to Pending status and resume it when the ticket returns to an active status.

#### Scenario: Ticket moved to Pending pauses SLA
- **WHEN** a ticket status is changed to Pending
- **THEN** the SLA timer SHALL be paused and the pause start time recorded

#### Scenario: Ticket resumed from Pending resumes SLA
- **WHEN** a ticket status is changed from Pending to Open or In Progress
- **THEN** the SLA timer SHALL resume and `slaDueAt` SHALL be extended by the paused duration

