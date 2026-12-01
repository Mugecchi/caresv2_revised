# CARES — Database Migration & Dual-Provider Guide (`DATABASE_MIGRATION_GUIDE.md`)

## 1. Dual-Provider Architecture
CARES maintains two synchronized 6-model Prisma 7 schemas:
- **Production MySQL (Authoritative)**: `server/prisma/schema.prisma` + `server/prisma.config.ts` -> generates `server/src/generated/prisma`, executed via `@prisma/adapter-mariadb`.
- **Development PostgreSQL Mirror**: `server/prisma/schema.dev.prisma` + `server/prisma.dev.config.ts` -> generates `server/src/generated/prisma-pg`, executed via `@prisma/adapter-pg`.

Runtime selection in `server/src/core/database/prisma.ts` is automatic based on `DATABASE_URL` protocol (`mysql://`/`mariadb://` vs `postgresql://`/`postgres://`).

## 2. Production MySQL Deployment (Strictly Non-Destructive)
Because the target MySQL database is already in production (and includes 5 additional legacy tables outside v2.0 scope):
1. **Take a consistent backup before cutover**:
   ```bash
   mysqldump --single-transaction --routines --triggers -u <user> -p <prod_db> > cares_prod_pre_v2_$(date +%F).sql
   ```
2. **Never run** `prisma db push`, `prisma migrate dev`, `prisma migrate reset`, or `db:seed` against production.
3. **Zero-DDL Rollout (Recommended)**: Simply run `pnpm --filter server db:generate` at build time and boot with `DATABASE_URL=mysql://...`. No DDL statements are required.
4. **Optional Prisma Baseline Registration**: If you wish to adopt Prisma migration history on production without modifying tables:
   ```bash
   pnpm --filter server exec prisma migrate resolve --applied "0000_baseline_production"
   ```

## 3. Fresh MySQL Staging Setup
To initialize a blank staging MySQL database matching production tables 1:1:
```bash
DATABASE_URL="mysql://user:pass@host:3306/cares_staging" pnpm --filter server db:deploy
```

## 4. Local PostgreSQL Development Setup
```bash
createdb cares_dev
pnpm --filter server db:dev:push
pnpm --filter server db:dev:seed
```
