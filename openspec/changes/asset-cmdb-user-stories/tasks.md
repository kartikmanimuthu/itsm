## 1. Schema & Migration

- [ ] 1.1 Add `purchaseCost Decimal?`, `salvageValue Decimal?`, `usefulLifeYears Int?`, `depreciationMethod String?` to Asset model in `prisma/schema.prisma`
- [ ] 1.2 Add `warrantyExpiresAt DateTime?`, `serviceContractExpiresAt DateTime?`, `serviceContractVendor String?` to Asset model
- [ ] 1.3 Add `customFields Json?` to Asset model
- [ ] 1.4 Add `AssetFieldDefinition` model with fields: `id`, `tenantId`, `assetType`, `fieldName`, `fieldType`, `required`, `createdAt`
- [ ] 1.5 Add `licenseType String?`, `totalSeats Int?`, `usedSeats Int?`, `vendorName String?`, `vendorContact String?`, `contractStartDate DateTime?`, `contractEndDate DateTime?`, `contractRef String?`, `subscriptionExpiresAt DateTime?` to Asset model (for SoftwareLicense type)
- [ ] 1.6 Add `CIAuditLog` model with fields: `id`, `ciId`, `tenantId`, `action`, `actorId`, `changedFields Json?`, `createdAt`
- [ ] 1.7 Run `prisma migrate dev --name asset-cmdb-fields`

## 2. Asset Registry — API

- [ ] 2.1 Add warranty expiry lazy check to `GET /api/assets/[id]` — set `warrantyExpiringSoon: true` in response when `warrantyExpiresAt` is within 30 days; set `warrantyExpired: true` when past
- [ ] 2.2 Add lifecycle transition validation to `PUT /api/assets/[id]` — reject invalid state transitions with HTTP 422
- [ ] 2.3 Create `POST /api/assets/import` endpoint — parse CSV with `papaparse`, validate rows against required fields, bulk-insert via `prisma.asset.createMany`, return `{ created, errors }`
- [ ] 2.4 Add `GET /api/asset-field-definitions` and `POST /api/asset-field-definitions` routes for tenant admin custom field management

## 3. Asset Registry — UI

- [ ] 3.1 Wrap each row in `app/(dashboard)/assets/page.tsx` with a `<Link href="/assets/[id]">` so rows are clickable
- [ ] 3.2 Create `app/(dashboard)/assets/new/page.tsx` — form with asset type selector, common fields, and dynamic custom fields rendered from `AssetFieldDefinition`; POST to `/api/assets`
- [ ] 3.3 Add warranty expiry alert banner to `app/(dashboard)/assets/[id]/page.tsx` — amber banner when `warrantyExpiringSoon`, red banner when `warrantyExpired`
- [ ] 3.4 Add depreciation section to asset detail page — display current book value using `lib/depreciation.ts`; show "Depreciation data unavailable" when fields are missing
- [ ] 3.5 Create `app/(dashboard)/assets/import/page.tsx` — two-step CSV import wizard: (1) upload + preview first 5 rows, (2) column-to-field mapping dropdowns; submit to `/api/assets/import` and display per-row errors

## 4. Depreciation Library

- [ ] 4.1 Create `lib/depreciation.ts` exporting `straightLine(cost, salvage, usefulLifeYears, ageYears): number`
- [ ] 4.2 Add `decliningBalance(cost, rate, ageYears): number` to `lib/depreciation.ts`
- [ ] 4.3 Add `currentBookValue(asset): number | null` helper that selects the correct method based on `asset.depreciationMethod` and returns `null` when required fields are missing

## 5. License Management — API & Lib

- [ ] 5.1 Create `lib/license-compliance.ts` exporting `getComplianceStatus(license): { status: 'compliant' | 'over-allocated' | 'under-utilised' | 'unlimited', delta: number }`
- [ ] 5.2 Add over-allocation guard to license assignment endpoint — return HTTP 422 when `usedSeats + 1 > totalSeats`
- [ ] 5.3 Add contract expiry lazy check to `GET /api/assets/[id]` for `SoftwareLicense` type — set `contractExpiringSoon: true` when `contractEndDate` is within 30 days

## 6. License Management — UI

- [ ] 6.1 Add compliance status badge column to `app/(dashboard)/assets/licenses/page.tsx` — green "Compliant", red "Over-allocated" with delta, amber "Under-utilised" with unused count, grey "Unlimited"
- [ ] 6.2 Highlight over-allocated rows with a red left border or background tint
- [ ] 6.3 Add contract expiry warning icon to license rows where `contractExpiringSoon` is true

## 7. CMDB CI Map — API

- [ ] 7.1 Add `?mode=impact&ciId=X` query support to `GET /api/ci-relationships` — traverse `DependsOn` and `HostedOn` edges upstream and return all transitively affected CI IDs
- [ ] 7.2 Create `POST /api/ci-relationships/webhook` — validate `X-API-Key` header against tenant API key, upsert CI by `externalId`, return `{ upserted: 1 }`
- [ ] 7.3 Add `CIAuditLog` write to all CI create/update/delete operations in `app/api/ci-relationships/route.ts`

## 8. CMDB CI Map — UI

- [ ] 8.1 Create `components/CIRelationshipMap.tsx` client component — D3 force-directed graph with pan/zoom/drag, nodes coloured by CI class, edges labelled by relationship type
- [ ] 8.2 Replace stub in `app/(dashboard)/cmdb/page.tsx` with server-side CI fetch (max 200 nodes) passed as props to `<CIRelationshipMap>`
- [ ] 8.3 Add node click handler — open side panel showing CI attributes and impact analysis (fetch `?mode=impact&ciId=X`); highlight affected nodes in red
- [ ] 8.4 Add "Load more" control that appends the next 200 nodes to the graph

## 9. Unit Tests

- [ ] 9.1 Write unit tests for `lib/depreciation.ts` — cover straight-line, declining-balance, missing fields (null return), zero useful life edge case
- [ ] 9.2 Write unit tests for `lib/license-compliance.ts` — cover compliant, over-allocated, under-utilised, unlimited (totalSeats=0), boundary at exactly 70% usage

## 10. E2E Tests

- [ ] 10.1 Write E2E test for asset creation flow — navigate to `/assets/new`, fill form, submit, assert redirect to detail page and asset appears in list
- [ ] 10.2 Write E2E test for asset list row navigation — assert clicking a row navigates to `/assets/[id]`
- [ ] 10.3 Write E2E test for license compliance dashboard — assert over-allocated badge renders when `usedSeats > totalSeats`, under-utilised badge renders when usage <70%

## 11. Obsidian Vault Updates

- [ ] 11.1 Reset TASK-013, TASK-014, TASK-015 status to `in-progress` via Obsidian CLI at start of implementation
- [ ] 11.2 Check off TASK-013 acceptance criteria checkboxes via Obsidian CLI after asset registry is verified
- [ ] 11.3 Check off TASK-014 acceptance criteria checkboxes via Obsidian CLI after license management is verified
- [ ] 11.4 Check off TASK-015 acceptance criteria checkboxes via Obsidian CLI after CMDB CI map is verified
- [ ] 11.5 Set TASK-013, TASK-014, TASK-015 status to `completed` via Obsidian CLI after all criteria pass
