# ticket-lifecycle Specification

## Purpose
TBD - created by archiving change incident-management-user-stories. Update Purpose after archive.
## Requirements
### Requirement: Configurable ticket statuses per tenant
The system SHALL support the following ticket statuses: Open, In Progress, Pending, Resolved, Closed. Tenants SHALL be able to configure which statuses are active.

#### Scenario: Technician transitions ticket status
- **WHEN** a technician changes a ticket's status via the detail page
- **THEN** the status SHALL be updated and an activity log entry SHALL be created
- **AND** the new status SHALL be reflected immediately in the ticket list

### Requirement: Impact × Urgency priority matrix
The system SHALL automatically calculate ticket priority from Impact (Low/Medium/High/Critical) × Urgency (Low/Medium/High/Critical) using a defined matrix.

#### Scenario: Priority auto-calculated on creation
- **WHEN** a ticket is created with Impact=HIGH and Urgency=HIGH
- **THEN** the system SHALL set priority to CRITICAL
- **AND** the priority SHALL be stored on the ticket record

### Requirement: Auto-assignment rules by category
The system SHALL automatically assign tickets to technicians or teams based on category, using round-robin load balancing within the matching group.

#### Scenario: Ticket auto-assigned on creation
- **WHEN** a ticket is created with a category that has an assignment rule
- **THEN** the ticket SHALL be assigned to the next technician in round-robin order for that category
- **AND** a TICKET_ASSIGNED notification SHALL be sent to the assigned technician

#### Scenario: No assignment rule exists
- **WHEN** a ticket is created with a category that has no assignment rule
- **THEN** the ticket SHALL be created unassigned
- **AND** no notification SHALL be sent

### Requirement: Ticket merging with preserved audit trail
The system SHALL allow technicians to merge a duplicate ticket into a target ticket, preserving all comments and activity in the audit trail.

#### Scenario: Technician merges two tickets
- **WHEN** a technician merges ticket A into ticket B
- **THEN** ticket A SHALL be marked as MERGED with a reference to ticket B
- **AND** all comments from ticket A SHALL be copied to ticket B
- **AND** an activity log entry SHALL record the merge action

#### Scenario: Attempt to merge ticket into itself
- **WHEN** a technician attempts to merge a ticket into itself
- **THEN** the system SHALL return HTTP 400 with `{ "error": "Cannot merge ticket into itself" }`

### Requirement: Parent/child ticket relationships for major incidents
The system SHALL allow a ticket to be designated as a child of a parent ticket, enabling major incident grouping.

#### Scenario: Child ticket linked to parent
- **WHEN** a technician sets a `parentId` on a ticket
- **THEN** the ticket SHALL appear in the parent ticket's children list
- **AND** the child ticket detail SHALL display a link to the parent

### Requirement: On-hold with reason code and auto-resume timer
The system SHALL allow tickets to be placed on hold with a reason code and an optional `onHoldUntil` datetime. When the timer expires, the ticket SHALL automatically resume to Open status on next fetch.

#### Scenario: Ticket placed on hold with timer
- **WHEN** a technician sets a ticket status to Pending with an `onHoldUntil` datetime
- **THEN** the ticket SHALL display a "Resume pending" badge if `onHoldUntil` is in the past on next load
- **AND** the ticket status SHALL be automatically set to Open on next fetch if `onHoldUntil` has elapsed

