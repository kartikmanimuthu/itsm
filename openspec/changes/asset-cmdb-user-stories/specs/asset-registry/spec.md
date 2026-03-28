## ADDED Requirements

### Requirement: Clickable asset list rows
The system SHALL render each row in the asset list as a navigable link to the asset detail page.

#### Scenario: User clicks an asset row
- **WHEN** a user clicks any row in the asset list at `/assets`
- **THEN** the browser SHALL navigate to `/assets/[id]` for that asset
- **AND** no full page reload SHALL occur (Next.js client navigation)

---

### Requirement: Asset types — Hardware, Software licenses, VMs, Cloud Resources
The system SHALL support four asset types: `Hardware`, `SoftwareLicense`, `VirtualMachine`, `CloudResource`.

#### Scenario: Creating an asset of each type
- **WHEN** a user selects an asset type in the new-asset form
- **THEN** the form SHALL show fields specific to that type in addition to common fields
- **AND** the asset SHALL be saved with the correct `assetType` enum value

---

### Requirement: Custom asset fields per type configurable by tenant admin
The system SHALL allow tenant admins to define custom fields (name, data type, required flag) per asset type, stored in `AssetFieldDefinition`. The new-asset and edit-asset forms SHALL render these fields dynamically.

#### Scenario: Tenant admin adds a custom field
- **WHEN** a tenant admin creates an `AssetFieldDefinition` for type `Hardware` with name "Serial Number" and type `text`
- **THEN** the new-asset form for Hardware SHALL include a "Serial Number" input
- **AND** the value SHALL be persisted in `asset.customFields` as `{ "Serial Number": "..." }`

#### Scenario: Required custom field left blank
- **WHEN** a user submits the new-asset form without filling a required custom field
- **THEN** the form SHALL display a validation error for that field
- **AND** the asset SHALL NOT be created

---

### Requirement: Asset lifecycle state machine
The system SHALL enforce the lifecycle: `Ordered → In Stock → Deployed → In Repair → Retired → Disposed`. Only valid transitions SHALL be accepted by the API.

#### Scenario: Valid lifecycle transition
- **WHEN** a user transitions an asset from `InStock` to `Deployed`
- **THEN** the asset status SHALL be updated and an activity log entry SHALL be created
- **AND** the new status SHALL be reflected immediately in the detail page

#### Scenario: Invalid lifecycle transition
- **WHEN** a user attempts to transition an asset from `Ordered` directly to `Deployed`
- **THEN** the API SHALL return HTTP 422 with `{ "error": "Invalid lifecycle transition" }`
- **AND** the asset status SHALL remain unchanged

---

### Requirement: Asset assignment to users, locations, departments
The system SHALL allow an asset to be assigned to a user, a location, and a department simultaneously.

#### Scenario: Assigning an asset
- **WHEN** a user sets `assignedUserId`, `locationId`, and `departmentId` on an asset
- **THEN** all three assignments SHALL be persisted and displayed on the asset detail page

#### Scenario: Unassigning an asset
- **WHEN** a user clears the assigned user on an asset
- **THEN** `assignedUserId` SHALL be set to null and the detail page SHALL show "Unassigned"

---

### Requirement: Depreciation tracking (straight-line and declining-balance)
The system SHALL compute current book value using either straight-line or declining-balance depreciation, based on `purchaseCost`, `salvageValue`, `usefulLifeYears`, `purchaseDate`, and `depreciationMethod` fields on the Asset.

#### Scenario: Straight-line depreciation display
- **WHEN** an asset has `depreciationMethod = StraightLine` and all required fields set
- **THEN** the detail page SHALL display the current book value computed as `cost - ((cost - salvage) / usefulLife) * ageYears`

#### Scenario: Declining-balance depreciation display
- **WHEN** an asset has `depreciationMethod = DecliningBalance` and all required fields set
- **THEN** the detail page SHALL display the current book value computed as `cost * (1 - rate) ^ ageYears`

#### Scenario: Missing depreciation fields
- **WHEN** an asset is missing `purchaseCost` or `usefulLifeYears`
- **THEN** the detail page SHALL show "Depreciation data unavailable" instead of a book value

---

### Requirement: Warranty expiry alerts
The system SHALL surface a warning when an asset's `warrantyExpiresAt` is within 30 days of today or already past.

#### Scenario: Warranty expiring soon
- **WHEN** `GET /api/assets/[id]` is called and `warrantyExpiresAt` is within 30 days
- **THEN** the response SHALL include `"warrantyExpiringSoon": true`
- **AND** the asset detail page SHALL render an amber alert banner: "Warranty expires on [date]"

#### Scenario: Warranty already expired
- **WHEN** `warrantyExpiresAt` is in the past
- **THEN** the detail page SHALL render a red alert banner: "Warranty expired on [date]"

#### Scenario: Warranty not expiring soon
- **WHEN** `warrantyExpiresAt` is more than 30 days away
- **THEN** no alert banner SHALL be shown

---

### Requirement: Service contract tracking
The system SHALL store `serviceContractExpiresAt` and `serviceContractVendor` on each asset and display them on the detail page.

#### Scenario: Service contract displayed
- **WHEN** an asset has `serviceContractExpiresAt` set
- **THEN** the detail page SHALL show the contract vendor and expiry date in a "Service Contract" section

---

### Requirement: Bulk import via CSV with field-mapping wizard
The system SHALL provide a two-step CSV import wizard at `/assets/import`: (1) upload and preview, (2) map columns to asset fields. On submit, assets SHALL be bulk-created via `POST /api/assets/import`.

#### Scenario: Successful CSV import
- **WHEN** a user uploads a valid CSV, maps all required columns, and submits
- **THEN** the API SHALL create one asset per valid row and return `{ "created": N, "errors": [] }`
- **AND** the imported assets SHALL appear in the asset list

#### Scenario: CSV import with row errors
- **WHEN** some rows have invalid or missing required values
- **THEN** the API SHALL return `{ "created": N, "errors": [{ "row": R, "message": "..." }] }`
- **AND** valid rows SHALL still be created
- **AND** the wizard SHALL display the per-row errors to the user

#### Scenario: CSV with unrecognised columns
- **WHEN** the uploaded CSV has column headers that do not match any asset field
- **THEN** the mapping step SHALL show those columns as "Unmapped" and allow the user to ignore them
