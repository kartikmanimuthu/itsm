# problem-record-management Specification

## Purpose
TBD - created by archiving change problem-management-user-stories. Update Purpose after archive.
## Requirements
### Requirement: Problem list with clickable navigation
The system SHALL render each problem record in the list as a clickable link navigating to the problem detail page.

#### Scenario: User clicks a problem in the list
- **WHEN** a user clicks on a problem row in `/problems`
- **THEN** the browser SHALL navigate to `/problems/:id`

### Requirement: New problem creation form
The system SHALL provide a form at `/problems/new` for creating a problem record with fields: Title, Description, Impact, Category, Known Error flag, Expiry Date, Owner.

#### Scenario: Valid problem creation
- **WHEN** a user submits the new problem form with a title
- **THEN** a problem record SHALL be created via `POST /api/problems`
- **AND** the user SHALL be redirected to the new problem's detail page

#### Scenario: Missing title
- **WHEN** a user submits the form without a title
- **THEN** the system SHALL show a validation error and not submit

### Requirement: Problem lifecycle status transitions
The system SHALL support transitions through: OPEN → INVESTIGATION → KNOWN_ERROR → RESOLVED → CLOSED.

#### Scenario: Status updated on detail page
- **WHEN** a Problem Manager changes the status via the sidebar select
- **THEN** the problem record SHALL be updated via `PATCH /api/problems/:id`
- **AND** the new status SHALL be reflected in the UI immediately

### Requirement: Problem Manager role ownership
The system SHALL allow assigning a Problem Manager (IT_ADMIN or PROBLEM_MANAGER role) as the owner of a problem record.

#### Scenario: Owner assigned to problem
- **WHEN** a user sets an `ownerId` on a problem
- **THEN** the owner's name SHALL appear in the problem detail sidebar

