# rca-tools Specification

## Purpose
TBD - created by archiving change problem-management-user-stories. Update Purpose after archive.
## Requirements
### Requirement: Fault Tree RCA template
The system SHALL provide a Fault Tree RCA template in addition to 5-Whys and Fishbone, stored as `{ faultTree: { top: string, causes: string[] } }` in the `rootCause` JSON field.

#### Scenario: User selects Fault Tree template
- **WHEN** a user clicks the "Fault Tree" tab in the RCA section
- **THEN** the system SHALL render a top-event input and a list of contributing cause inputs
- **AND** saving SHALL persist the data as JSON in `rootCause`

### Requirement: Incident timeline
The system SHALL display a chronological timeline of all linked incidents on the problem detail page, showing ticket number, title, status, and creation date.

#### Scenario: Timeline rendered with linked tickets
- **WHEN** a problem has linked tickets
- **THEN** the detail page SHALL show a timeline section with tickets sorted by `createdAt` ascending
- **AND** each entry SHALL link to the corresponding ticket detail page

#### Scenario: Empty timeline
- **WHEN** a problem has no linked tickets
- **THEN** the timeline section SHALL display "No linked incidents yet"

### Requirement: Evidence attachment via upload API
The system SHALL allow attaching files to a problem record via the existing `POST /api/upload` endpoint, storing references in the `Attachment` model.

#### Scenario: File attached to problem
- **WHEN** a user uploads a file on the problem detail page
- **THEN** the file SHALL be uploaded and an `Attachment` record created with `problemId`
- **AND** the attachment SHALL appear in the attachments list

### Requirement: One-click KB publish from problem
The system SHALL allow publishing a problem's workaround to the Knowledge Base via `POST /api/problems/:id/publish-kb`, creating a PUBLISHED KB article.

#### Scenario: Workaround published to KB
- **WHEN** a user clicks "Publish to KB" on a problem with a workaround
- **THEN** a KB article SHALL be created with the workaround content
- **AND** a success toast SHALL be shown

