# kedb-expiry-notifications Specification

## Purpose
TBD - created by archiving change problem-management-user-stories. Update Purpose after archive.
## Requirements
### Requirement: KEDB expiry notification on fetch
The system SHALL create a KEDB_EXPIRY notification for the problem owner when a Known Error's `expiryDate` has elapsed, checked lazily on `GET /api/problems/:id`.

#### Scenario: Expired Known Error fetched
- **WHEN** a problem with `isKnownError: true` and a past `expiryDate` is fetched
- **THEN** the system SHALL create a KEDB_EXPIRY notification for the problem owner (if not already sent in the last 24 hours)
- **AND** the problem detail page SHALL display an "Expiry Review Required" badge

#### Scenario: Non-expired Known Error fetched
- **WHEN** a problem with `isKnownError: true` and a future `expiryDate` is fetched
- **THEN** no notification SHALL be created

#### Scenario: Notification idempotency
- **WHEN** a KEDB_EXPIRY notification was already created for this problem within the last 24 hours
- **THEN** the system SHALL NOT create a duplicate notification

