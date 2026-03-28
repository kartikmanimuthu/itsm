# ticket-collaboration Specification

## Purpose
TBD - created by archiving change incident-management-user-stories. Update Purpose after archive.
## Requirements
### Requirement: Internal notes vs public replies
The system SHALL distinguish between internal notes (visible only to technicians) and public replies (visible to the requester).

#### Scenario: Technician posts an internal note
- **WHEN** a technician submits a comment with `isInternal: true`
- **THEN** the comment SHALL be stored with the internal flag
- **AND** the comment SHALL NOT be visible to end-user requesters

#### Scenario: Technician posts a public reply
- **WHEN** a technician submits a comment with `isInternal: false`
- **THEN** the comment SHALL be visible to both technicians and the requester

### Requirement: Email threading — replies append to correct ticket
The system SHALL parse inbound email replies and append them as comments to the originating ticket using a thread identifier.

#### Scenario: Requester replies to ticket email
- **WHEN** an inbound email arrives with a subject matching an existing ticket number (e.g., `Re: [Ticket #42]`)
- **THEN** the email body SHALL be appended as a public comment on that ticket
- **AND** no new ticket SHALL be created

### Requirement: @mention technicians in notes with notification trigger
The system SHALL support @mention syntax in comments. Mentioning a technician SHALL trigger a notification to that user.

#### Scenario: Technician @mentions a colleague
- **WHEN** a comment body contains `@<username>` matching a valid technician in the same tenant
- **THEN** a MENTION notification SHALL be created for the mentioned user
- **AND** the notification SHALL link to the ticket

### Requirement: CSAT survey auto-sent on ticket closure
The system SHALL automatically trigger a CSAT survey when a ticket is moved to Closed status.

#### Scenario: Ticket closed triggers CSAT
- **WHEN** a ticket status is set to Closed
- **THEN** a CSAT survey record SHALL be created linked to the ticket and requester
- **AND** the survey link SHALL be accessible at `/api/tickets/:id/csat`

#### Scenario: CSAT response submitted
- **WHEN** a requester submits a rating (1–5) via the CSAT endpoint
- **THEN** the rating SHALL be stored on the CsatSurvey record
- **AND** the survey SHALL be marked as responded

### Requirement: CC/BCC additional stakeholders on communications
The system SHALL allow tickets to have CC'd email addresses that receive copies of public replies.

#### Scenario: Ticket created with CC addresses
- **WHEN** a ticket is created with a `cc` array of email addresses
- **THEN** the CC addresses SHALL be stored on the ticket
- **AND** public replies SHALL be sent to all CC addresses

