## ADDED Requirements

### Requirement: Catalog item request form
The system SHALL provide a form at `/catalog/[id]/request` that renders the catalog item's dynamic `formSchema` fields and submits a service request.

#### Scenario: User submits a valid request
- **WHEN** a user fills all required fields and submits the request form
- **THEN** a service request SHALL be created via `POST /api/requests`
- **AND** the user SHALL be redirected to the new request's detail page
- **AND** multi-stage fulfilment tasks SHALL be auto-created from the catalog item's task template

#### Scenario: Required field missing
- **WHEN** a user submits the form with a required field empty
- **THEN** the system SHALL show a per-field validation error and not submit

#### Scenario: File upload field
- **WHEN** a form schema includes a field of type `file`
- **THEN** the form SHALL render a file input that uploads to `/api/upload` and stores the returned URL in the request payload

#### Scenario: User picker field
- **WHEN** a form schema includes a field of type `user`
- **THEN** the form SHALL render a searchable user picker backed by `GET /api/users?search=`

#### Scenario: Approval matrix field
- **WHEN** a form schema includes a field of type `approval_matrix`
- **THEN** the form SHALL render a list of approval stages, each with a multi-user approver selector

### Requirement: Dynamic field type rendering
The system SHALL support the following field types in `formSchema`: `text`, `dropdown`, `date`, `file`, `user`, `approval_matrix`.

#### Scenario: Dropdown field renders options
- **WHEN** a field has `type: "dropdown"` and an `options` array
- **THEN** the form SHALL render a Shadcn Select with those options

#### Scenario: Date field renders date picker
- **WHEN** a field has `type: "date"`
- **THEN** the form SHALL render a Shadcn DatePicker

### Requirement: Catalog item visibility control
The system SHALL filter catalog items shown to a user based on the item's `visibility` setting (`ALL`, `DEPARTMENT`, `AD_GROUP`).

#### Scenario: Item visible to all
- **WHEN** a catalog item has `visibility: "ALL"`
- **THEN** it SHALL appear in the catalog grid for every authenticated user

#### Scenario: Item restricted to department
- **WHEN** a catalog item has `visibility: "DEPARTMENT"` and `visibilityDepartments` set
- **THEN** it SHALL only appear for users whose `departmentId` is in that list

#### Scenario: Item restricted to AD group
- **WHEN** a catalog item has `visibility: "AD_GROUP"` and `visibilityGroups` set
- **THEN** it SHALL only appear for users whose AD group membership intersects that list

### Requirement: Item availability scheduling
The system SHALL hide catalog items outside their `availableFrom` / `availableUntil` window.

#### Scenario: Item outside availability window
- **WHEN** the current date is before `availableFrom` or after `availableUntil`
- **THEN** the item SHALL not appear in the catalog grid
