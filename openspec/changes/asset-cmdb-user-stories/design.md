## Context

The ITSM codebase has scaffolded API routes and pages for assets, licenses, and CI relationships. The asset list page exists but rows are not clickable links. There is no new-asset form, no CSV import, no depreciation logic, and no warranty alert mechanism. The license compliance page exists but lacks over/under-allocation indicators. The CMDB page exists but the D3 CI map is a stub. The stack is Next.js 16 App Router, Prisma + PostgreSQL, NextAuth JWT sessions, and Shadcn UI. Progress is tracked in the Obsidian vault via the CLI.

## Goals / Non-Goals

**Goals:**
- Implement every acceptance criterion in TASK-013, TASK-014, TASK-015
- Keep changes within existing file/route structure — no new top-level directories
- Use the Obsidian CLI to check off criteria and update kanban status as each is verified

**Non-Goals:**
- Real-time asset discovery agent (webhook receiver is sufficient for v1)
- AI-powered asset classification or anomaly detection (v2)
- Full ITAM financial reporting beyond depreciation tracking (v2)
- SNMP/agent-based auto-discovery (v2)

## Decisions

### Decision 1: Warranty expiry check via lazy evaluation on asset fetch

When `GET /api/assets/[id]` is called, the handler checks whether `warrantyExpiresAt` is within 30 days of today. If so, it sets a `warrantyExpiringSoon: true` flag in the response. The detail page renders an alert banner when this flag is true.

**Why**: Avoids a background cron job for v1. The check is O(1) per fetch and has no performance impact. Matches the same pattern used for on-hold auto-resume in the incident management change.

### Decision 2: Depreciation stored as computed-on-read, not persisted

`lib/depreciation.ts` exports `straightLine(cost, salvage, usefulLifeYears, ageYears)` and `decliningBalance(cost, rate, ageYears)`. The asset detail page calls these at render time using fields already on the Asset model (`purchaseCost`, `salvageValue`, `usefulLifeYears`, `purchaseDate`). No separate depreciation table is needed for v1.

**Why**: Depreciation values are deterministic given the input fields. Persisting them would create a sync problem. Computed-on-read is simpler and always accurate.

### Decision 3: CSV import via streaming parse with field-mapping wizard

The import wizard (`/assets/import`) is a two-step form: (1) upload CSV and preview first 5 rows with auto-detected column headers, (2) map CSV columns to Asset model fields via dropdowns. On submit, `POST /api/assets/import` streams the CSV with `papaparse`, validates each row, and bulk-inserts via `prisma.asset.createMany`. Errors are returned per-row.

**Why**: Field mapping is required because tenant CSV exports vary. `papaparse` is already a common dependency in Next.js projects and handles encoding edge cases. `createMany` is efficient for bulk inserts.

### Decision 4: D3.js CI map rendered in a client component

The CMDB page (`app/(dashboard)/cmdb/page.tsx`) fetches CI nodes and relationships server-side and passes them as props to a `<CIRelationshipMap>` client component that renders a D3 force-directed graph. Nodes are coloured by CI class. Clicking a node shows an impact analysis panel fetched from `GET /api/ci-relationships?ciId=X&mode=impact`.

**Why**: D3 requires DOM access and must run client-side. Keeping data fetching server-side avoids a client-side loading flash and keeps the component focused on rendering.

### Decision 5: License compliance logic in a shared lib

`lib/license-compliance.ts` exports `getComplianceStatus(license)` returning `{ status: 'compliant' | 'over-allocated' | 'under-utilised', delta: number }`. The threshold for under-utilisation is <70% seat usage. The license list page calls this per license and renders a badge.

**Why**: Centralising the logic makes it unit-testable without rendering the page. The 70% threshold is configurable via a tenant setting in v2.

### Decision 6: Custom asset fields stored as JSON

Each Asset record has a `customFields Json?` column. The tenant admin configures field definitions (name, type, required) per asset type stored in a separate `AssetFieldDefinition` table. The new-asset form reads definitions and renders dynamic inputs; values are serialised to `customFields` on save.

**Why**: Avoids schema migrations every time a tenant adds a custom field. JSON storage is flexible and Prisma supports typed JSON access.

## Risks / Trade-offs

- **Lazy warranty check** → only surfaces when the asset is viewed. Mitigation: add a dashboard widget in v2 that queries all assets with `warrantyExpiresAt < now() + 30 days`.
- **CSV bulk insert with `createMany`** → no partial rollback on row errors. Mitigation: return per-row errors and let the user fix and re-import; do not use a transaction for the full file.
- **D3 force layout on large graphs** → performance degrades beyond ~500 nodes. Mitigation: paginate CI fetch to 200 nodes by default; add a "load more" control.
- **Custom fields as JSON** → no DB-level validation. Mitigation: validate against `AssetFieldDefinition` in the API handler before saving.

## Migration Plan

1. Add `purchaseCost Decimal?`, `salvageValue Decimal?`, `usefulLifeYears Int?`, `warrantyExpiresAt DateTime?`, `serviceContractExpiresAt DateTime?`, `customFields Json?` to Asset model if missing
2. Add `AssetFieldDefinition` model for per-type custom field configuration
3. Add `CIAuditLog` model for CI history trail
4. Run `prisma migrate dev --name asset-cmdb-fields`
5. Deploy API and UI changes (backwards-compatible additions only)
6. Update Obsidian vault via CLI after each task's criteria are verified
