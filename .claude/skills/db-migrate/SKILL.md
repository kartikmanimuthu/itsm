---
name: db-migrate
description: Create and apply a Prisma migration for the ITSM database
---

Run database migrations using the local prisma binary (not npx, which is intercepted by rtk).

Steps:
1. Use `node_modules/.bin/prisma migrate dev --name <migration-name>` to create a new migration
2. Use `node_modules/.bin/prisma db push` to sync schema without a migration file (dev only)
3. Use `node_modules/.bin/prisma migrate deploy` for production-style deployment

Always confirm the DATABASE_URL points to the right database (port 5433 for local itsm_db) before running.
