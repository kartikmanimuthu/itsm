## ADDED Requirements

### Requirement: Self-service portal landing page
The system SHALL provide a self-service portal at `/portal` with featured services, category browse, and a search bar.

#### Scenario: Featured services displayed
- **WHEN** a user visits `/portal`
- **THEN** the page SHALL display catalog items marked `featured: true` in a prominent section

#### Scenario: Category browse
- **WHEN** a user selects a category on the portal
- **THEN** the catalog grid SHALL filter to show only items in that category

#### Scenario: Search from portal
- **WHEN** a user types in the portal search bar
- **THEN** catalog items SHALL be filtered by title and description in real time

### Requirement: Request status tracking timeline
The system SHALL show a status timeline on the request detail page visible to the requester.

#### Scenario: Requester views their request
- **WHEN** a requester navigates to their request detail page
- **THEN** they SHALL see a chronological timeline of status transitions with timestamps and actor names

#### Scenario: Multi-stage fulfilment progress
- **WHEN** a request has multi-stage fulfilment tasks
- **THEN** the timeline SHALL show each task's completion state in order

### Requirement: Requester comments and attachments
The system SHALL allow requesters to add comments and attach files to their existing requests.

#### Scenario: Requester adds a comment
- **WHEN** a requester submits a comment on their request
- **THEN** the comment SHALL be saved via `POST /api/requests/[id]/comments`
- **AND** the comment SHALL appear in the activity feed immediately

#### Scenario: Requester attaches a file
- **WHEN** a requester uploads an attachment on their request
- **THEN** the file SHALL be uploaded via `/api/upload` and linked to the request
- **AND** the attachment SHALL appear in the request detail with a download link

### Requirement: Announcement banners
The system SHALL display configurable announcement banners on the self-service portal, manageable by admins.

#### Scenario: Active banner shown to users
- **WHEN** an admin creates an announcement with `active: true`
- **THEN** the banner SHALL appear at the top of the portal for all users

#### Scenario: Expired banner hidden
- **WHEN** an announcement's `expiresAt` is in the past
- **THEN** the banner SHALL not be shown even if `active: true`

#### Scenario: Admin dismisses a banner
- **WHEN** an admin sets `active: false` on an announcement
- **THEN** the banner SHALL disappear from the portal immediately

### Requirement: Mobile-responsive portal
The system SHALL render the self-service portal correctly on phone-sized viewports (≥ 320 px wide).

#### Scenario: Catalog grid on mobile
- **WHEN** the portal is viewed on a viewport narrower than 640 px
- **THEN** the catalog grid SHALL collapse to a single-column layout
- **AND** all interactive elements SHALL have a minimum tap target of 44 × 44 px
