## Context

The ITSM codebase already has scaffolded API routes and pages for tickets, SLA, and comments. However the acceptance criteria in the Obsidian vault (TASK-003 to TASK-006) are all unchecked — the implementations are incomplete or missing. The stack is Next.js 14 App Router, Prisma + PostgreSQL, NextAuth JWT sessions, and Shadcn UI. Progress is tracked in the Obsidian vault via the CLI.

## Goals / Non-Goals

**Goals:**
- Implement every acceptance criterion in TASK-003, TASK-004, TASK-005, TASK-006
- Use the Obsidian CLI to check off criteria and update kanban status as each is verified
- Keep changes within existing file/route structure — no new top-level directories

**Non-Goals:**
- AI/ML ticket classification (v2)
- Real-time WebSocket push (polling/SSE is acceptable for v1)
- S3 integration for attachments (stub with local path is acceptable if S3 env vars absent)

## Decisions

### Decision 1: Obsidian kanban tracking via CLI

Each acceptance criterion checkbox will be checked off using `obsidian property:set` + `obsidian append` after the corresponding code is implemented and verified. Task status will be updated from `completed` (incorrectly set) back to `in-progress` at the start, then to `completed` once all criteria pass.

**Why**: The vault is the source of truth for project status. Updating it programmatically keeps it in sync without manual edits.

### Decision 2: On-hold timer via `onHoldUntil` field

The "on-hold with auto-resume timer" (TASK-004) requires a datetime field. We add `onHoldUntil DateTime?` to the Ticket model and a background check (or middleware check on ticket fetch) that auto-transitions status back to `Open` when the timer expires.

**Why**: Simplest approach that avoids a separate cron service. The status transition happens lazily on next fetch.

### Decision 3: Parent/child ticket relationships via self-relation

Prisma self-relation `parentId String?` on Ticket with `parent` and `children` relations. No separate join table needed for v1.

**Why**: Keeps schema simple; parent/child is a tree not a graph for incidents.

### Decision 4: TipTap rich text stored as JSON

Ticket `description` stored as Tiptap JSON string. Rendered client-side with `@tiptap/react`. Inline images stored as base64 data URLs for v1 (S3 upload deferred).

**Why**: Avoids S3 dependency for the core feature; can migrate to S3 URLs later without schema change.

### Decision 5: Duplicate detection via trigram similarity

Use PostgreSQL `pg_trgm` extension with `similarity()` on ticket title. Threshold 0.4. Exposed via existing `/api/tickets/duplicates` route.

**Why**: Already scaffolded; just needs the similarity query implemented.

## Risks / Trade-offs

- **On-hold lazy resume** → tickets only auto-resume when fetched. Mitigation: add a status badge that shows "Resume pending" if `onHoldUntil` is past.
- **TipTap base64 images** → large descriptions bloat the DB. Mitigation: cap image size at 500KB client-side before insertion.
- **Round-robin auto-assignment** → requires consistent ordering. Mitigation: order by `lastAssignedAt` ascending, update on assignment.

## Migration Plan

1. Run `prisma migrate dev` for any schema additions (`onHoldUntil`, `parentId`, `lastAssignedAt`)
2. Deploy API route changes (backwards-compatible additions only)
3. Update Obsidian vault via CLI after each task's criteria are verified
