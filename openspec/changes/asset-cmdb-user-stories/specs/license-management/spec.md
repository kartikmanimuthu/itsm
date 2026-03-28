## ADDED Requirements

### Requirement: License types — Per-seat, Per-device, Volume, Subscription, OEM
The system SHALL support five license types: `PerSeat`, `PerDevice`, `Volume`, `Subscription`, `OEM`. Each type SHALL be selectable when creating or editing a software license asset.

#### Scenario: Creating a per-seat license
- **WHEN** a user creates a license with type `PerSeat` and `totalSeats = 50`
- **THEN** the license SHALL be saved with `licenseType = PerSeat` and `totalSeats = 50`
- **AND** the compliance dashboard SHALL show "0 / 50 seats used"

#### Scenario: Creating a subscription license
- **WHEN** a user creates a license with type `Subscription` and a `subscriptionExpiresAt` date
- **THEN** the license detail SHALL display the subscription expiry date
- **AND** an expiry alert SHALL follow the same 30-day warning rule as warranty expiry

---

### Requirement: License compliance dashboard — available vs used seats
The system SHALL display a compliance dashboard on `/assets/licenses` showing, for each license, the total seats, used seats, available seats, and a compliance status badge.

#### Scenario: Compliant license
- **WHEN** a license has `usedSeats < totalSeats` and usage is ≥70%
- **THEN** the dashboard SHALL show a green "Compliant" badge

#### Scenario: Over-allocated license
- **WHEN** `usedSeats > totalSeats`
- **THEN** the dashboard SHALL show a red "Over-allocated" badge with the delta (e.g., "+3 over limit")
- **AND** the row SHALL be visually highlighted to draw attention

#### Scenario: Under-utilised license
- **WHEN** `usedSeats / totalSeats < 0.70`
- **THEN** the dashboard SHALL show an amber "Under-utilised" badge with the unused seat count (e.g., "18 seats unused")

#### Scenario: Zero-seat license (OEM / site license)
- **WHEN** a license has `totalSeats = 0` (unlimited / OEM)
- **THEN** the dashboard SHALL show a grey "Unlimited" badge and omit seat counts

---

### Requirement: Over-allocation alerts
The system SHALL surface over-allocation immediately when a license assignment would exceed `totalSeats`.

#### Scenario: Assignment causes over-allocation
- **WHEN** a user assigns a software license to a user and `usedSeats` would exceed `totalSeats`
- **THEN** the API SHALL return HTTP 422 with `{ "error": "License over-allocated", "available": 0 }`
- **AND** the assignment SHALL NOT be saved

#### Scenario: Bulk assignment causes partial over-allocation
- **WHEN** a bulk assignment would over-allocate some but not all seats
- **THEN** the API SHALL assign up to the available seats and return a warning listing unassigned users

---

### Requirement: Under-utilisation alerts
The system SHALL flag licenses where seat usage falls below 70% of total seats.

#### Scenario: Under-utilisation badge on dashboard
- **WHEN** the compliance dashboard loads and a license has <70% seat usage
- **THEN** the row SHALL display an amber "Under-utilised" badge
- **AND** the badge tooltip SHALL show "Consider reducing seat count to save cost"

---

### Requirement: Software vendor and contract management
The system SHALL store vendor name, vendor contact, contract start date, contract end date, and contract reference number on each software license.

#### Scenario: Vendor details displayed
- **WHEN** a license has vendor and contract fields populated
- **THEN** the license detail page SHALL show a "Vendor & Contract" section with all fields

#### Scenario: Contract expiry warning
- **WHEN** `contractEndDate` is within 30 days
- **THEN** the license detail page SHALL show an amber alert: "Contract expires on [date]"
- **AND** the compliance dashboard row SHALL show a contract expiry warning icon
