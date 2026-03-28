## ADDED Requirements

### Requirement: CI classes and attributes configurable per tenant
The system SHALL allow tenant admins to define CI classes (e.g., Server, Application, Database, Network Device) with per-class attribute schemas stored in a `CIClass` table.

#### Scenario: Tenant admin creates a CI class
- **WHEN** a tenant admin creates a `CIClass` with name "Server" and attributes `["hostname", "ip_address", "os"]`
- **THEN** new CIs of class "Server" SHALL render those attribute fields in the CI form
- **AND** the CI map SHALL colour Server nodes distinctly from other classes

#### Scenario: CI created with class attributes
- **WHEN** a user creates a CI and fills in class-specific attributes
- **THEN** the attributes SHALL be persisted in `ci.attributes` as JSON
- **AND** the CI detail panel in the map SHALL display all attribute key-value pairs

---

### Requirement: Relationship types
The system SHALL support the following relationship types between CIs: `RunsOn`, `ConnectsTo`, `HostedOn`, `DependsOn`, `BackedUpBy`, `MonitoredBy`. Additional types SHALL be configurable per tenant.

#### Scenario: Creating a relationship between two CIs
- **WHEN** a user selects a source CI, a target CI, and a relationship type
- **THEN** a directed edge SHALL be created in the `CIRelationship` table
- **AND** the edge SHALL appear on the CI map with a label showing the relationship type

#### Scenario: Duplicate relationship prevented
- **WHEN** a user attempts to create a relationship that already exists between the same source, target, and type
- **THEN** the API SHALL return HTTP 409 with `{ "error": "Relationship already exists" }`

---

### Requirement: Interactive D3.js visual CI relationship map
The system SHALL render a force-directed graph at `/cmdb` using D3.js. Nodes represent CIs coloured by class. Edges represent relationships labelled by type. The graph SHALL support pan, zoom, and node drag.

#### Scenario: Map renders on page load
- **WHEN** a user navigates to `/cmdb`
- **THEN** the page SHALL fetch up to 200 CI nodes and their relationships server-side
- **AND** the D3 force-directed graph SHALL render within 2 seconds on a modern browser

#### Scenario: User clicks a CI node
- **WHEN** a user clicks a node in the CI map
- **THEN** a side panel SHALL open showing the CI's class, attributes, and a list of its relationships
- **AND** the impact analysis for that CI SHALL be loaded (see impact analysis requirement below)

#### Scenario: User pans and zooms the map
- **WHEN** a user scrolls or drags the map background
- **THEN** the graph SHALL pan and zoom smoothly without re-fetching data

#### Scenario: Graph exceeds 200 nodes
- **WHEN** the tenant has more than 200 CIs
- **THEN** the map SHALL render the first 200 nodes and show a "Load more" control
- **AND** clicking "Load more" SHALL append the next 200 nodes to the graph

---

### Requirement: Impact analysis — affected CIs for a given CI
The system SHALL compute and display all CIs that would be affected if a given CI experiences an incident or change, by traversing `DependsOn` and `HostedOn` relationships upstream.

#### Scenario: Impact analysis for a CI
- **WHEN** a user selects a CI node and opens the impact panel
- **THEN** `GET /api/ci-relationships?ciId=X&mode=impact` SHALL return all transitively dependent CIs
- **AND** the map SHALL highlight affected nodes in red

#### Scenario: CI with no dependents
- **WHEN** a CI has no upstream dependents
- **THEN** the impact panel SHALL show "No dependent CIs found"

---

### Requirement: CI history audit trail
The system SHALL log every create, update, and delete operation on a CI to a `CIAuditLog` table, recording the actor, timestamp, changed fields, and old/new values.

#### Scenario: CI attribute updated
- **WHEN** a user updates a CI's attributes
- **THEN** a `CIAuditLog` entry SHALL be created with `action = "updated"`, the actor's user ID, and a JSON diff of changed fields

#### Scenario: CI deleted
- **WHEN** a user deletes a CI
- **THEN** a `CIAuditLog` entry SHALL be created with `action = "deleted"` before the record is removed
- **AND** the CI detail panel SHALL show the full audit history when viewed via the archive

---

### Requirement: Webhook API to receive CI data from discovery tools
The system SHALL expose `POST /api/ci-relationships/webhook` to accept CI upsert payloads from external discovery tools. The endpoint SHALL be secured with a tenant-scoped API key.

#### Scenario: Valid discovery webhook payload
- **WHEN** a POST request arrives at `/api/ci-relationships/webhook` with a valid `X-API-Key` header and a CI payload
- **THEN** the system SHALL upsert the CI (create if not exists, update if exists by `externalId`)
- **AND** return HTTP 200 with `{ "upserted": 1 }`

#### Scenario: Invalid API key
- **WHEN** a POST request arrives with a missing or invalid `X-API-Key`
- **THEN** the system SHALL return HTTP 401 with `{ "error": "Unauthorized" }`

#### Scenario: Malformed payload
- **WHEN** the webhook payload is missing required fields (`externalId`, `name`, `ciClass`)
- **THEN** the system SHALL return HTTP 400 with a field-level validation error
