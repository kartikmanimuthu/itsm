# ticket-intake Specification

## Purpose
TBD - created by archiving change incident-management-user-stories. Update Purpose after archive.
## Requirements
### Requirement: Smart form with dynamic fields
The system SHALL render a ticket creation form that dynamically shows/hides fields based on the selected category.

#### Scenario: Category selection changes visible fields
- **WHEN** a user selects a category in the new ticket form
- **THEN** the form SHALL show only fields relevant to that category
- **AND** previously filled irrelevant fields SHALL be cleared

### Requirement: TipTap rich text description
The system SHALL provide a TipTap rich text editor for the ticket description field supporting bold, italic, lists, code blocks, and inline images.

#### Scenario: User formats description text
- **WHEN** a user types in the description field
- **THEN** the TipTap toolbar SHALL be visible with formatting options
- **AND** the formatted content SHALL be saved as TipTap JSON

#### Scenario: User inserts inline image
- **WHEN** a user pastes or uploads an image into the description editor
- **THEN** the image SHALL be embedded as a base64 data URL
- **AND** images exceeding 500KB SHALL be rejected with an error message

### Requirement: File attachments up to 50MB
The system SHALL allow users to attach files up to 50MB per file to a ticket, stored via S3-backed storage.

#### Scenario: User attaches a valid file
- **WHEN** a user uploads a file under 50MB via the attachment input
- **THEN** the file SHALL be uploaded to S3 and a reference stored on the ticket
- **AND** the attachment SHALL appear in the ticket detail view

#### Scenario: User attaches an oversized file
- **WHEN** a user attempts to upload a file exceeding 50MB
- **THEN** the system SHALL reject the upload with a clear error message
- **AND** no partial upload SHALL be stored

### Requirement: Duplicate detection via fuzzy title match
The system SHALL detect potential duplicate tickets by comparing the new ticket title against open tickets using trigram similarity (threshold 0.4).

#### Scenario: Duplicate detected on ticket creation
- **WHEN** a user submits a ticket title that is ≥40% similar to an existing open ticket
- **THEN** the system SHALL surface a list of potential duplicates before submission
- **AND** the user SHALL be able to proceed or link to the existing ticket

#### Scenario: No duplicates found
- **WHEN** a user submits a ticket title with no similar open tickets
- **THEN** the ticket SHALL be created without any duplicate warning

### Requirement: Email-to-ticket mailbox integration
The system SHALL convert inbound emails to tickets via the `/api/inbound-email` endpoint, associating them with the correct tenant by slug.

#### Scenario: Valid inbound email creates ticket
- **WHEN** a POST request arrives at `/api/inbound-email` with valid `tenantSlug`, `subject`, and `body`
- **THEN** a new ticket SHALL be created with the email subject as title and body as description
- **AND** the ticket SHALL be assigned to the tenant's default admin user

#### Scenario: Unknown tenant slug
- **WHEN** a POST request arrives with an unrecognised `tenantSlug`
- **THEN** the system SHALL return HTTP 404 with `{ "error": "Tenant not found" }`

### Requirement: REST API endpoint for programmatic ticket creation
The system SHALL expose a public REST API at `POST /api/v1/tickets` authenticated via API key for programmatic ticket creation.

#### Scenario: Valid API key creates ticket
- **WHEN** a POST request is made to `/api/v1/tickets` with a valid `X-API-Key` header and a `title` field
- **THEN** a ticket SHALL be created and the response SHALL include the ticket object with HTTP 201

#### Scenario: Invalid or missing API key
- **WHEN** a POST request is made to `/api/v1/tickets` without a valid API key
- **THEN** the system SHALL return HTTP 401 with `{ "error": "Invalid API key" }`

