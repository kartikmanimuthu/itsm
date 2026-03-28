## Why

The Asset Management module (TASK-013 through TASK-015) was scaffolded in the ITSM Overview Obsidian vault with tasks marked `completed`, but the acceptance criteria remain unimplemented. The asset list rows are not clickable, there is no new-asset form, no CSV import, no depreciation logic, no warranty alerts, the license compliance dashboard lacks over/under-allocation indicators, and the CMDB CI relationship map is a stub without a real D3 visualisation. This change delivers the full P0 user stories for asset registry, software license management, and CMDB/CI relationship mapping, and tracks progress via the Obsidian kanban board.

## What Changes

- Make asset list rows clickable links to the asset detail page
- Implement `/assets/new` form covering all four asset types with type-specific custom fields
- Add warranty expiry notification via lazy check on asset fetch
- Add CSV bulk import with field-mapping wizard
- Implement depreciation calculation library (straight-line and declining-balance)
- Improve license compliance dashboard with over-allocation and under-utilisation badges
- Implement interactive D3.js CI relationship map on the CMDB page
- Add unit tests for depreciation calculation and license compliance logic
- Add E2E tests for asset creation flow and license dashboard
- Update Obsidian vault task notes (TASK-013 to TASK-015) via CLI

## Capabilities

### New Capabilities

- `asset-registry`: Full asset lifecycle management — Hardware, Software licenses, VMs, Cloud Resources — with custom fields per type, lifecycle state machine, assignment to users/locations/departments, depreciation tracking, warranty/contract alerts, and CSV bulk import
- `license-management`: Per-seat, Per-device, Volume, Subscription, and OEM license tracking with compliance dashboard showing available vs used seats, over-allocation and under-utilisation badges, and vendor/contract management
- `cmdb-ci-map`: Interactive D3.js CI relationship map with configurable CI classes, relationship types, impact analysis, CI history audit trail, and webhook API for discovery tool integration

### Modified Capabilities

- `asset-registry` (existing stub): asset list rows made clickable; new-asset form added; warranty expiry lazy check added to asset fetch handler

## Impact

- `app/(dashboard)/assets/page.tsx` — add `<Link>` wrapper to list rows
- `app/(dashboard)/assets/new/page.tsx` — new file: asset creation form
- `app/(dashboard)/assets/[id]/page.tsx` — add warranty expiry alert banner
- `app/(dashboard)/assets/import/page.tsx` — new file: CSV import wizard
- `app/(dashboard)/assets/licenses/page.tsx` — add compliance badges
- `app/(dashboard)/cmdb/page.tsx` — replace stub with D3 CI map
- `app/api/assets/route.ts` — extend with warranty check, depreciation fields
- `app/api/assets/import/route.ts` — new file: CSV import endpoint
- `app/api/ci-relationships/route.ts` — extend with impact analysis query
- `lib/depreciation.ts` — new file: straight-line and declining-balance calculations
- `lib/license-compliance.ts` — new file: seat allocation logic
- `prisma/schema.prisma` — any missing fields for depreciation, warranty, CI audit trail
- Obsidian vault `ITSM/Tasks/TASK-013.md` through `TASK-015.md` — acceptance criteria checkboxes updated via CLI
