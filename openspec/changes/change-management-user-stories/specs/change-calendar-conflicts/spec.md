# Spec: Change Calendar & Conflict Detection

## Scope

Covers TASK-011. Defines the behaviour of the change calendar, conflict detection, freeze windows, and the utility functions extracted for testability.

## Existing Implementation

`app/(dashboard)/changes/calendar/page.tsx` already provides:
- Monthly calendar view with day cells.
- Conflict detection: overlapping NORMAL/EMERGENCY changes are highlighted in red with a `!!` prefix.
- Freeze window display: frozen days are tinted blue; active freeze windows are listed above the calendar.
- Calendar entries are clickable links to `/changes/[id]`.

No new pages are required. The work for this spec is:
1. Extract `rangesOverlap` and `detectConflicts` to `lib/change-utils.ts` for testability.
2. Write unit tests against those extracted functions.

## Utility Extraction

### lib/change-utils.ts

```ts
export function rangesOverlap(
  aStart: Date, aEnd: Date,
  bStart: Date, bEnd: Date
): boolean

export type ConflictableChange = {
  id: string
  type: string
  scheduledStart: Date | null
  scheduledEnd: Date | null
}

export function detectConflicts(changes: ConflictableChange[]): Set<string>
```

`detectConflicts` filters to changes where `type !== "STANDARD"` and both `scheduledStart` and `scheduledEnd` are non-null, then runs the O(n²) overlap check. Returns a `Set` of IDs involved in at least one conflict.

The calendar page imports these functions instead of defining them inline.

## Conflict Detection Rules

| Rule | Behaviour |
|---|---|
| Only NORMAL and EMERGENCY changes are considered high-risk | STANDARD changes are excluded from conflict detection |
| Two changes conflict if their scheduled time ranges overlap | Uses `aStart <= bEnd && bStart <= aEnd` |
| A change with no scheduledStart or scheduledEnd is excluded | Null dates cannot conflict |
| Conflicting changes are highlighted red in the calendar | CSS class `bg-red-100 text-red-700` |
| Conflicting changes show `!!` prefix in the calendar cell | Prepended to the title string |

## Freeze Window Rules

| Rule | Behaviour |
|---|---|
| Freeze windows are tenant-scoped | Queried with `where: { tenantId }` |
| A day is frozen if it falls within any freeze window's date range | Inclusive on both ends |
| Frozen days are tinted blue | CSS class `bg-blue-50/50` |
| Frozen days show a `FREEZE` label in the day cell | Rendered as a small badge |
| Active freeze windows are listed above the calendar | Name, date range, and optional reason shown |
| Freeze windows are visible to all authenticated users in the tenant | No role restriction on the calendar page |

## Calendar Display Rules

- Monthly view only (weekly view is out of scope).
- Current month is derived from `new Date()` on the server at render time.
- The current day is highlighted with a filled circle on the date number.
- Changes are grouped by their `scheduledStart` day.
- Each change in a day cell is a `<Link>` to `/changes/[id]`.
- Day cells have a minimum height of 80px to accommodate multiple entries.

## Unit Test Specification

File: `__tests__/unit/conflict-detection.test.ts`

### rangesOverlap

| Test case | aStart | aEnd | bStart | bEnd | Expected |
|---|---|---|---|---|---|
| Fully overlapping | 10:00 | 12:00 | 10:00 | 12:00 | true |
| Partial overlap (B starts during A) | 10:00 | 12:00 | 11:00 | 13:00 | true |
| Adjacent (A ends when B starts) | 10:00 | 12:00 | 12:00 | 14:00 | true |
| No overlap (A before B) | 10:00 | 11:00 | 12:00 | 13:00 | false |
| No overlap (B before A) | 12:00 | 13:00 | 10:00 | 11:00 | false |

### detectConflicts

| Test case | Input | Expected conflicting IDs |
|---|---|---|
| Two NORMAL changes with overlapping times | A(NORMAL, 10-12), B(NORMAL, 11-13) | {A, B} |
| STANDARD change overlapping NORMAL | A(STANDARD, 10-12), B(NORMAL, 11-13) | {B} — wait, STANDARD is excluded so only B is in riskChanges; no pair → {} |
| Three changes, two overlap | A(NORMAL,10-12), B(NORMAL,11-13), C(NORMAL,14-16) | {A, B} |
| No overlaps | A(NORMAL,10-11), B(NORMAL,12-13) | {} |
| Change with null scheduledEnd | A(NORMAL, 10, null), B(NORMAL, 11-13) | {} |

## Acceptance Criteria Mapping

| AC | Implementation |
|---|---|
| Visual change calendar (monthly view) | Existing calendar page |
| Conflict detection: warn when high-risk changes overlap | Existing detection + extracted to lib for tests |
| Freeze window configuration to block changes during critical periods | Existing FreezeWindow model + calendar rendering |
| Change blackout periods visible to all stakeholders | Freeze windows shown to all authenticated users |
