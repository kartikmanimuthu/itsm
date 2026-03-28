## Context

Problem Management has scaffolded API routes and a detail client component, but the list page has no navigation links, there's no new-problem form, the RCA section only has 5-Whys and Fishbone (missing Fault Tree), there's no incident timeline, and KEDB expiry notifications are unimplemented. Tests are stubs. The stack is Next.js 16, Prisma, Shadcn UI, Vitest (unit), Playwright (E2E).

## Goals / Non-Goals

**Goals:**
- Complete all missing UI and API gaps for TASK-007, TASK-008, TASK-009
- Add Fault Tree RCA template (text-based structured input)
- Add incident timeline (chronological linked tickets with trend view)
- Trigger KEDB expiry notification on problem fetch when `expiryDate` is past
- Write unit tests covering RCA parsing, KEDB search, lifecycle logic
- Write authenticated E2E tests for the full problem management flow
- Update Obsidian vault via CLI

**Non-Goals:**
- Automated background cron for expiry (lazy check on fetch is sufficient for v1)
- AI-assisted RCA suggestions
- Attachment file preview (link only)

## Decisions

### Decision 1: Fault Tree as structured text

Fault Tree stored as JSON `{ faultTree: { top: string, causes: string[] } }` in `rootCause`. Rendered as a simple top-event + contributing causes list. No graphical tree for v1.

**Why**: Keeps it consistent with existing 5-Whys/Fishbone JSON storage pattern. Visual tree requires a separate library.

### Decision 2: Incident timeline from linked tickets

Timeline is derived from `problem.tickets` sorted by `createdAt` ascending — no new data model needed. Displayed as a vertical timeline component on the detail page.

**Why**: Data already exists via the `tickets` relation. Zero schema changes.

### Decision 3: KEDB expiry notification on fetch

When `GET /api/problems/[id]` is called and `isKnownError && expiryDate && expiryDate < now`, create a KEDB_EXPIRY notification for the problem owner (if not already sent today). Check `reminderSentAt` equivalent via a `meta` field on the notification.

**Why**: Lazy check avoids needing a cron job. Idempotent — only fires once per day.

### Decision 4: E2E tests use seeded demo credentials

E2E tests authenticate as `admin@demo.com / password123` on workspace `demo` — matching the seed data. The existing auth helper uses wrong credentials (`admin@acme.com / acme`) and needs updating.

**Why**: The seed creates `demo` tenant, not `acme`. Tests must match.

## Risks / Trade-offs

- **Expiry notification idempotency** → check for existing KEDB_EXPIRY notification for same ticketId within last 24h before creating. Mitigation: query before insert.
- **E2E flakiness on problem creation** → use `waitForURL` after form submit. Mitigation: explicit navigation assertions.
