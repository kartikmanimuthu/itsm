**ITSM ServiceDesk Pro**

Product Requirements Document (PRD)

v1.0 — March 2026

[table]

# **Document Information**

[table]

# **Executive Summary**

ITSM ServiceDesk Pro is a full-featured, multi-tenant IT Service Management platform built to compete directly with ManageEngine ServiceDesk Plus. It provides enterprise IT teams with end-to-end tools for Incident Management, Problem Management, Change Management, Asset & CMDB Management, a rich Service Catalog, and an integrated Knowledge Base — all delivered as a modern SaaS application.

The platform is built on Next.js 14 (App Router) with Prisma ORM, PostgreSQL, and Shadcn UI components, following multi-tenant SaaS best practices derived from the Nextacular and ixartz SaaS-Boilerplate starter kits. Each customer organisation runs as an isolated tenant with dedicated data partitioning, subdomain routing, and role-based access control.

[table]

# **Problem Statement**

## **The Problem**

IT teams at mid-market companies (50–5,000 employees) are stuck between two bad options: expensive, complex legacy ITSM tools (ServiceNow, BMC Remedy) that require dedicated administrators, and lightweight helpdesk tools (Zendesk, Freshdesk) that lack the ITIL-compliant workflows enterprises need. ManageEngine ServiceDesk Plus occupies the middle ground but suffers from an outdated UI, complex on-premise deployments, and opaque licensing.

## **Who Is Affected**

- IT Managers who need ITIL-compliant workflows without a six-figure implementation cost
- IT Technicians who waste time in clunky UIs with poor mobile support
- End Users who cannot easily self-serve via a modern service portal
- MSPs managing multiple client environments who need true multi-tenancy

## **Cost of Not Solving**

- IT teams lose 30–40% of productive time to manual ticket routing, status chasing, and spreadsheet-based asset tracking
- Lack of proper SLA tracking causes SLA breaches that damage internal credibility and customer relationships
- Poor knowledge management forces technicians to solve the same problems repeatedly, costing $350+ per recurring incident (Gartner estimate)
- No multi-tenancy support means MSPs must maintain separate tool instances per client, dramatically increasing operational overhead

# **Goals & Non-Goals**

## **Goals**

| **#** | **Goal** | **Success Criterion** | **Priority** |
| --- | --- | --- | --- |
| 1 | Full ITIL 4-aligned workflow coverage | Incident, Problem, Change, Asset, CMDB, Service Catalog, KB all shipped in v1 | P0 |
| 2 | True multi-tenant SaaS delivery | Each tenant has isolated data, custom subdomain, and independent RBAC | P0 |
| 3 | Modern, intuitive UI that beats competitors | SUS (System Usability Scale) score &gt;= 80 in usability testing | P0 |
| 4 | Self-service adoption by end users | 70% of tickets created via self-service portal within 60 days of launch | P0 |
| 5 | SLA compliance visibility | Real-time SLA dashboards with automated escalation, breach rate visible in &lt; 1 minute | P1 |
| 6 | MSP-ready multi-tenant management | MSP admins can manage 50+ tenants from a single pane of glass | P1 |
| 7 | Performance at scale | P95 API response &lt; 500ms with 10,000 concurrent users per tenant | P1 |

## **Non-Goals (v1)**

- **AI/ML Ticket Classification:** Automated ML-based categorisation is deferred to v2. Rules-based auto-categorisation ships in v1.
- **Mobile Native Apps:** iOS/Android apps are out of scope. A mobile-responsive web app ships in v1.
- **Legacy System Migration Tools:** Automated data migration from ServiceDesk Plus or ServiceNow is deferred to v2.
- **Advanced IT Financial Management:** Budget tracking and IT cost allocation reporting are P2 features.
- **Custom Scripting Engine:** A visual scripting/automation builder (like n8n embedded) is deferred. Basic automation rules ship in v1.

# **Target Users & Personas**

## **User Personas**

| **Persona** | **Role** | **Key Goals** | **Pain Points** |
| --- | --- | --- | --- |
| IT Admin | ITSM Platform Administrator | Configure workflows, manage SLAs, onboard users, run reports | Complex admin UIs, rigid configurations, no clear audit trail |
| IT Technician | Level 1/2/3 Support Engineer | Quickly resolve tickets, find KB articles, track assets | Manual ticket routing, poor search, no mobile access |
| End User / Requester | Employee raising service requests | Submit requests, track status, find self-help articles | Confusing portals, lack of visibility on ticket status |
| Change Manager | Controls change pipeline | Review, approve, implement changes with CAB support | Manual change calendars, no impact analysis tooling |
| Problem Manager | Root cause analysis owner | Link incidents to problems, track RCA, prevent recurrence | Siloed incident data, no trend analysis |
| MSP Super Admin | Manages multiple tenant orgs | Provision tenants, manage billing, view cross-tenant health | No true multi-tenant view, separate logins per client |

# **Core Modules & Functional Requirements**

## **Module 1: Incident Management**

[table]

### **1.1 Ticket Creation & Intake**

- Multi-channel ticket creation: Web portal, Email (mailbox integration), REST API, and auto-discovery alerts
- Smart form with dynamic fields based on category selection
- File attachments (up to 50MB per ticket, S3-backed storage)
- Rich text editor (TipTap-based) for description with inline images
- Duplicate detection: warn when a similar open ticket already exists (fuzzy title match)
- Template-based ticket creation for recurring request types

### **1.2 Ticket Lifecycle & Workflow**

- Configurable ticket statuses: Open, In Progress, Pending, Resolved, Closed (customisable per tenant)
- Priority matrix: Impact x Urgency auto-calculates priority (Critical, High, Medium, Low)
- Auto-assignment rules: route tickets to queues/agents based on category, keywords, location, or VIP flag
- Assignment groups and round-robin load balancing within groups
- Ticket merging: merge duplicate tickets, preserve audit trail from both
- Child/parent ticket relationships for major incidents
- On-hold with reason code and auto-resume timer

### **1.3 Communication & Collaboration**

- Internal notes (not visible to requester) vs. public replies
- Email threading: replies received via email append to correct ticket
- @mention technicians in notes to trigger notifications
- Requester satisfaction survey auto-sent on ticket closure (CSAT)
- CC/BCC additional stakeholders on ticket communications

### **1.4 SLA Engine**

- Multiple SLA policies per tenant with priority-based response/resolution targets
- Business-hours-aware SLA timers (configure work calendars per tenant)
- Holiday calendar integration pauses SLA timers
- Visual SLA countdown timer on ticket detail page
- Multi-level escalation: auto-assign/notify when SLA breach is imminent (configurable % of SLA elapsed)
- SLA pause on status transitions (e.g., Pending awaiting user response)

## **Module 2: Problem Management**

[table]

### **2.1 Problem Record Management**

- Create problem records manually or by linking multiple related incidents
- Problem record fields: Title, Description, Category, Impact, Root Cause, Workaround, Known Error flag
- Link incidents to problems — incidents inherit Known Error status automatically
- Problem lifecycle: Open, Investigation, Known Error, Resolved, Closed
- Problem ownership with dedicated Problem Manager role

### **2.2 Root Cause Analysis (RCA)**

- Built-in RCA templates: 5-Whys, Fishbone/Ishikawa diagram (text-based), Fault Tree
- RCA evidence attachment (screenshots, logs, change records)
- Timeline of related incidents for trend visibility
- Publish workaround to Knowledge Base with one click from Problem record

### **2.3 Known Error Database (KEDB)**

- Known Error records with workaround description surfaced on related incident forms
- KEDB search integrated into ticket creation flow for technicians
- Known Error expiry date with auto-review notification

## **Module 3: Change Management**

[table]

### **3.1 Change Request Types**

- Standard Changes: Pre-approved, low risk — auto-approve based on templates
- Normal Changes: Require CAB review and approval workflow
- Emergency Changes: Fast-track approval path with post-implementation review
- Change record fields: Title, Type, Description, Risk Assessment, Impact Analysis, Rollback Plan, Implementation Plan

### **3.2 Approval Workflows**

- Multi-stage approval workflows: configurable approval stages (sequential or parallel)
- CAB (Change Advisory Board) group with voting quorum configuration
- Approval via email response or web portal
- Automatic escalation when approver is unresponsive after configurable time
- Approval delegation support

### **3.3 Change Calendar**

- Visual change calendar (monthly/weekly view) showing all scheduled changes
- Conflict detection: warn when two high-risk changes overlap in time/CI scope
- Freeze window configuration: block changes during critical business periods
- Change blackout periods visible to all stakeholders

### **3.4 Post-Implementation Review (PIR)**

- PIR record linked to change request post-closure
- Outcome recording: Successful, Partial, Failed with reason
- Automated PIR reminder 24 hours after scheduled change end time

## **Module 4: Asset Management & CMDB**

[table]

### **4.1 Asset Registry**

- Asset types: Hardware (laptops, servers, network gear), Software (licenses), Virtual Machines, Cloud Resources
- Custom asset fields per asset type (configurable by tenant admin)
- Asset lifecycle stages: Ordered, In Stock, Deployed, In Repair, Retired, Disposed
- Asset assignment to users, locations, and departments
- Depreciation tracking with configurable schedules (straight-line, declining balance)
- Warranty expiry alerts and service contract tracking
- Bulk import via CSV with field mapping wizard

### **4.2 Software License Management**

- License types: Per-seat, Per-device, Volume, Subscription, OEM
- License compliance dashboard: available vs. used seats
- Over-allocation and under-utilisation alerts
- Software vendor and contract management

### **4.3 CMDB (Configuration Management Database)**

- Configuration Items (CIs) with configurable CI classes and attributes
- Relationship types between CIs: Runs on, Connects to, Hosted on, Depends on, etc.
- Visual CI relationship map (interactive D3.js graph)
- Impact analysis: show affected CIs when a given CI has an incident or change
- CI history audit trail: all changes to CI attributes logged
- Auto-discovery integration hooks: Webhook API to receive CI data from discovery tools (Lansweeper, Nmap exports)

## **Module 5: Service Catalog**

[table]

### **5.1 Catalog Items**

- Catalog items with icon, category, description, estimated fulfilment time, and approval requirement flag
- Dynamic forms per catalog item with field types: text, dropdown, date, file upload, user picker, approval matrix
- Multi-stage fulfilment tasks automatically created from catalog item template
- Catalog item visibility control: All users, specific departments, or specific AD groups
- Item availability scheduling (e.g., available only during onboarding window)

### **5.2 Self-Service Portal**

- Consumer-grade portal UI: featured services, category browse, search
- Request status tracking timeline visible to requesters
- Requester can add comments and attachments on existing requests
- Announcement banners configurable by admin (e.g., scheduled maintenance notices)
- Mobile-responsive design optimised for phone browsers

## **Module 6: Knowledge Base**

[table]

### **6.1 Article Management**

- Rich-text article editor with code blocks, tables, images, and video embeds
- Article categories and tags with hierarchical category tree
- Article lifecycle: Draft, Under Review, Published, Archived
- Version history with diff view and rollback
- Article ownership and review assignment
- Scheduled review reminders (configurable per article)

### **6.2 Search & Discovery**

- Full-text search with PostgreSQL tsvector index and relevance ranking
- Suggested articles during ticket creation (fuzzy match on title + description)
- Article recommendation on self-service portal (most-viewed + recently-updated)
- Search analytics: track which searches return no results (content gap analysis)

### **6.3 Feedback & Quality**

- Article helpfulness rating (thumbs up / down)
- Article view count and unique viewer count
- Comment threads on articles for clarification questions
- KB quality score per article based on recency, rating, and views

## **Module 7: SLA Management & Notifications**

### **7.1 SLA Policies**

- Create multiple SLA policies with different response and resolution targets per priority
- OLA (Operational Level Agreements) for internal team agreements
- SLA reporting: breach rate, near-breach rate, average resolution time by priority and category

### **7.2 Notification Engine**

- Configurable email notification templates (HTML) per event type (assigned, updated, escalated, SLA breach)
- In-app real-time notifications (WebSocket/SSE push)
- Notification preferences per user (opt-in/out per event type)
- Webhook outbound notifications to external systems (Slack, Teams, PagerDuty)

## **Module 8: Reports & Analytics**

### **8.1 Built-in Dashboards**

- IT Manager Dashboard: Open tickets by priority, SLA compliance rate, MTTR trend, agent performance
- Technician Dashboard: My tickets queue, upcoming SLA deadlines, recent activity
- Executive Dashboard: Ticket volume trend, top categories, cost-per-ticket estimate, NPS/CSAT score