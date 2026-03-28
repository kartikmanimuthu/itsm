# problem-management-tests Specification

## Purpose
TBD - created by archiving change problem-management-user-stories. Update Purpose after archive.
## Requirements
### Requirement: Unit tests for RCA parsing logic
The system SHALL have unit tests covering all three RCA modes (5-Whys, Fishbone, Fault Tree) — parsing from JSON, saving, and round-tripping.

#### Scenario: RCA unit tests pass
- **WHEN** `npm run test:unit` is executed
- **THEN** all RCA parsing tests SHALL pass with no failures

### Requirement: Unit tests for KEDB expiry logic
The system SHALL have unit tests for the KEDB expiry notification logic — expired vs non-expired, idempotency check.

#### Scenario: KEDB expiry unit tests pass
- **WHEN** `npm run test:unit` is executed
- **THEN** all KEDB expiry tests SHALL pass

### Requirement: E2E tests for problem management flows
The system SHALL have authenticated E2E tests covering: problem creation, status transition, RCA save, KB publish, and KEDB search in ticket form.

#### Scenario: E2E problem creation test passes
- **WHEN** `npm run test:e2e` is executed against a running app with seeded data
- **THEN** the problem creation flow test SHALL navigate to `/problems/new`, fill the form, submit, and assert redirect to the detail page

#### Scenario: E2E KEDB search test passes
- **WHEN** the E2E test navigates to `/tickets/new` and types a title matching a known error
- **THEN** the KEDB suggestions panel SHALL appear with the matching entry

