# ITSM ServiceDesk Pro

Full-featured, multi-tenant IT Service Management platform built with Next.js 16, Prisma, and PostgreSQL.

## Stack

| Layer     | Technology                          |
|-----------|-------------------------------------|
| Frontend  | Next.js 16 (App Router), Shadcn UI  |
| ORM       | Prisma 7 (pg adapter)               |
| Database  | PostgreSQL 16                       |
| Cache     | Redis 7                             |
| Auth      | NextAuth v5 (JWT, Credentials)      |
| Rich Text | TipTap                              |

## Prerequisites

- Node.js 20+
- Docker & Docker Compose

## Local Setup

### 1. Clone and install dependencies

```bash
git clone <repo-url>
cd itsm
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

The default `.env` values work out of the box with the Docker Compose setup below. The only required change for auth is `AUTH_SECRET`:

```bash
# Generate a secure secret
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Paste the output as `AUTH_SECRET` in `.env`.

Key variables:

```env
DATABASE_URL="postgresql://itsm:itsm_secret@localhost:5433/itsm_db?schema=public"
AUTH_SECRET="<your-generated-secret>"
AUTH_URL="http://localhost:3000"
NEXTAUTH_URL="http://localhost:3000"
```

### 3. Start the database

```bash
docker compose up -d
```

This starts:
- PostgreSQL 16 on port **5433**
- Redis 7 on port **6379**

### 4. Run migrations

```bash
npx prisma migrate dev
```

### 5. Enable pg_trgm (fuzzy duplicate detection)

```bash
echo "CREATE EXTENSION IF NOT EXISTS pg_trgm;" | npx prisma db execute --stdin
```

### 6. Seed the database

```bash
npm run db:seed
```

Demo credentials:

| Role      | Email              | Password    | Workspace |
|-----------|--------------------|-------------|-----------|
| Admin     | admin@demo.com     | password123 | demo      |
| Technician| tech@demo.com      | password123 | demo      |
| End User  | user@demo.com      | password123 | demo      |

### 7. Start the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and log in with workspace `demo`.

---

## Database Commands

```bash
npm run db:migrate    # Run pending migrations
npm run db:seed       # Seed demo data
npm run db:studio     # Open Prisma Studio (GUI)
```

## Testing

```bash
npm run test:unit     # Vitest unit tests (single run)
npm run test:e2e      # Playwright end-to-end tests
```

## Project Structure

```
app/
  (dashboard)/        # Authenticated pages (tickets, problems, changes, etc.)
  api/                # API routes
  generated/prisma/   # Generated Prisma client (do not edit)
components/           # Shared React components
lib/                  # Business logic (sla, auto-assign, priority-matrix, auth)
prisma/
  schema.prisma       # Database schema
  seed.ts             # Demo data seeder
  migrations/         # Migration history
openspec/             # OpenSpec change artifacts and specs
```

## Modules

| Module              | Routes                          |
|---------------------|---------------------------------|
| Incident Management | `/tickets`                      |
| Problem Management  | `/problems`                     |
| Change Management   | `/changes`                      |
| Asset / CMDB        | `/assets`                       |
| Service Catalog     | `/catalog`                      |
| Knowledge Base      | `/kb`                           |
| Reports             | `/reports`                      |
| Settings            | `/settings`                     |

## Multi-tenant

Each tenant is identified by a `slug` (e.g. `demo`). The login form accepts a **Workspace** field which maps to the tenant slug. All data is isolated by `tenantId` at the database level.

## API

A public REST API is available at `/api/v1/` authenticated via `X-API-Key` header. API keys are managed in Settings → API Keys.

```bash
# List tickets
curl http://localhost:3000/api/v1/tickets \
  -H "X-API-Key: <your-key>"

# Create a ticket
curl -X POST http://localhost:3000/api/v1/tickets \
  -H "X-API-Key: <your-key>" \
  -H "Content-Type: application/json" \
  -d '{"title": "Printer not working", "priority": "MEDIUM"}'
```
