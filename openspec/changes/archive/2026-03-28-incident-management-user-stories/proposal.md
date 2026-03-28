## Why

The Incident Management module (TASK-003 through TASK-006) was scaffolded in the ITSM Overview Obsidian vault with all tasks marked `completed`, but none of the acceptance criteria have been implemented — every checkbox remains unchecked. This change delivers the full P0 user stories for ticket intake, lifecycle, collaboration, and SLA enforcement, and tracks progress via the Obsidian kanban board using the CLI.

## What Changes

- Implement all acceptance criteria for TASK-003: Ticket Creation & Intake (smart form, TipTap editor, S3 attachments, duplicate detection, email-to-ticket, REST API)
- Implement all acceptance criteria for TASK-004: Ticket Lifecycle & Workflow Engine (configurable statuses, priority matrix, auto-assignment, ticket merging, parent/child relationships, on-hold timer)
- Implement all acceptance criteria for TASK-005: Communication & Collaboration (internal notes, email threading, @mentions, CSAT surveys, CC/BCC)
- Implement all acceptance criteria for TASK-006: SLA Engine (business-hours timers, holiday calendars, visual countdown, escalation, SLA pause)
- Update Obsidian task notes (TASK-003 to TASK-006) via CLI to check off acceptance criteria as each is implemented and move kanban status from `completed` (incorrectly set) → `in-progress` → `completed` (verified)

## Capabilities

### New Capabilities

- `ticket-intake`: Multi-channel ticket creation — web form with TipTap editor, S3 attachments, duplicate detection, email-to-ticket, REST API endpoint
- `ticket-lifecycle`: Configurable statuses, Impact×Urgency priority matrix, auto-assignment rules, round-robin load balancing, ticket merging, parent/child relationships, on-hold with auto-resume
- `ticket-collaboration`: Internal notes vs public replies, email threading, @mention notifications, CSAT surveys on closure, CC/BCC stakeholders
- `sla-engine`: Business-hours-aware SLA timers, holiday calendar integration, visual countdown on ticket detail, multi-level escalation, SLA pause on Pending

### Modified Capabilities

<!-- No existing specs to modify — these are net-new implementations -->

## Impact

- `app/api/tickets/` — ticket CRUD, merge, comments, CSAT routes
- `app/api/sla-policies/` — SLA policy management
- `app/(dashboard)/tickets/` — ticket list, detail, new ticket pages
- `lib/sla.ts`, `lib/auto-assign.ts`, `lib/priority-matrix.ts` — core business logic
- `prisma/schema.prisma` — any missing fields for on-hold timer, parent/child, CC
- Obsidian vault `ITSM/Tasks/TASK-003.md` through `TASK-006.md` — acceptance criteria checkboxes updated via CLI
