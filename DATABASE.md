# CARES — Database Architecture & Production MySQL Compatibility Plan (`DATABASE.md`)

**Project**: CARES (Legislative & Ordinances Management System + Public Citizen Portal)  
**Version**: 2.0 (Non-Destructive Production MySQL Modernization)  
**Phase**: Phase 2 — Database Architecture & Planning  
**Companion Documents**: [`REQUIREMENTS.md`](./REQUIREMENTS.md), [`FEATURE_MATRIX.md`](./FEATURE_MATRIX.md), [`USER_ROLES.md`](./USER_ROLES.md), [`database_reference.txt`](./database_reference.txt)  
**Target Engine**: MySQL 8.0+ / MariaDB 10.6+ (InnoDB, `utf8mb4`) via Prisma 7 (`@prisma/adapter-mariadb`)

> **Production Safety Mandate**: The existing production MySQL database contains **11 tables** — **6 in-scope tables** managed by CARES v2.0 and **5 untouched legacy tables** (`budget_allocation`, `coverage_scope`, `impact_assessment`, `monitoring_compliance`, `objectives_implementation`). CARES v2.0 connects drop-in to the existing schema with **zero destructive DDL**, **zero column renames**, and **zero table drops**.

---

## 1. Exact 6-Model Production MySQL Prisma Schema Specification

### 1.1 Entity-Relationship Architecture

```mermaid
erDiagram
    ordinances ||--o{ documentation_reports : "documentation_reports_ibfk_1 (Cascade / NoAction)"
    ordinances ||--o{ records_logs : "records_logs_ibfk_2 (NoAction / NoAction)"
    users ||--o{ records_logs : "records_logs_ibfk_1 (NoAction / NoAction)"
    ordinances }o..o| sponsor : "loose string link (ordinances.sponsor -> sponsor.sponsor_name)"

    ordinances {
        int id PK "AI"
        text title "nullable"
        varchar_50 number "nullable"
        varchar_255 date_issued "nullable string date"
        text details "nullable"
        varchar_255 date_effectivity "nullable string date"
        varchar_50 status "nullable"
        text related_ordinances "nullable"
        varchar_255 file_path "nullable"
        varchar_50 document_type "nullable"
        boolean is_deleted "NOT NULL default false"
        varchar_255 sponsor "nullable denormalized name"
        int download_count "nullable"
    }

    documentation_reports {
        int id PK "AI"
        int ordinance_id FK "nullable, idx ordinance_id"
        text related_documents "nullable"
        text filepath "nullable (no underscore)"
    }

    records_logs {
        int id PK "AI"
        int user_id FK "nullable, idx user_id"
        int ordinance_id FK "nullable, idx records_logs_ibfk_2"
        text action "nullable"
        datetime_0 timestamp "nullable, app sets UTC now"
        datetime_0 deleted_at "nullable soft-archive"
    }

    sponsor {
        int sponsor_id PK "AI"
        varchar_255 sponsor_name "NOT NULL"
        boolean is_active "nullable default true"
        varchar_255 title "nullable"
    }

    users {
        int id PK "AI"
        varchar_50 username UK "NOT NULL, unique username"
        varchar_255 password "NOT NULL bcrypt $2y/$2a/$2b"
        varchar_50 role "nullable legacy casing"
        varchar_250 user_firstname "NOT NULL"
        varchar_250 user_middlename "NOT NULL default empty"
        varchar_250 user_lastname "NOT NULL"
        varchar_250 user_office "NOT NULL"
        varchar_250 user_email "NOT NULL"
        varchar_250 user_image "nullable"
    }

    viewers {
        int id PK "AI"
        varchar_45 ip_address "nullable IPv4/IPv6"
        text user_agent "nullable"
        datetime_0 timestamp "nullable default now()"
    }
```

### 1.2 Target `server/prisma/schema.prisma` (1:1 Match with `database_reference.txt`)

The schema below mirrors [`database_reference.txt`](./database_reference.txt) verbatim for all 6 in-scope tables, preserving exact table names, column names, native MySQL types (`@db.Text`, `@db.VarChar(n)`, `@db.DateTime(0)`), nullability, defaults, unique constraint map names, secondary index map names, and foreign-key constraint map names.

The **5 excluded legacy back-relation fields** on `ordinances` (`budget_allocation`, `coverage_scope`, `impact_assessment`, `monitoring_compliance`, `objectives_implementation`) are cleanly omitted. Because those 5 relations are virtual Prisma fields (the FK columns live exclusively on the 5 child tables, never on `ordinances`), omitting them allows `prisma validate` and `prisma generate` to pass with zero errors while leaving all 5 production tables completely untouched in MySQL.

```prisma
generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
}

datasource db {
  provider = "mysql"
}

model documentation_reports {
  id                Int         @id @default(autoincrement())
  ordinance_id      Int?
  related_documents String?     @db.Text
  filepath          String?     @db.Text
  ordinances        ordinances? @relation(fields: [ordinance_id], references: [id], onDelete: Cascade, onUpdate: NoAction, map: "documentation_reports_ibfk_1")

  @@index([ordinance_id], map: "ordinance_id")
}

model ordinances {
  id                    Int                     @id @default(autoincrement())
  title                 String?                 @db.Text
  number                String?                 @db.VarChar(50)
  date_issued           String?                 @db.VarChar(255)
  details               String?                 @db.Text
  date_effectivity      String?                 @db.VarChar(255)
  status                String?                 @db.VarChar(50)
  related_ordinances    String?                 @db.Text
  file_path             String?                 @db.VarChar(255)
  document_type         String?                 @db.VarChar(50)
  is_deleted            Boolean                 @default(false)
  sponsor               String?                 @db.VarChar(255)
  download_count        Int?
  documentation_reports documentation_reports[]
  records_logs          records_logs[]
}

model records_logs {
  id           Int         @id @default(autoincrement())
  user_id      Int?
  ordinance_id Int?
  action       String?     @db.Text
  timestamp    DateTime?   @db.DateTime(0)
  deleted_at   DateTime?   @db.DateTime(0)
  users        users?      @relation(fields: [user_id], references: [id], onDelete: NoAction, onUpdate: NoAction, map: "records_logs_ibfk_1")
  ordinances   ordinances? @relation(fields: [ordinance_id], references: [id], onDelete: NoAction, onUpdate: NoAction, map: "records_logs_ibfk_2")

  @@index([ordinance_id], map: "records_logs_ibfk_2")
  @@index([user_id], map: "user_id")
}

model sponsor {
  sponsor_id   Int      @id @default(autoincrement())
  sponsor_name String   @db.VarChar(255)
  is_active    Boolean? @default(true)
  title        String?  @db.VarChar(255)
}

model users {
  id              Int            @id @default(autoincrement())
  username        String         @unique(map: "username") @db.VarChar(50)
  password        String         @db.VarChar(255)
  role            String?        @db.VarChar(50)
  user_firstname  String         @db.VarChar(250)
  user_middlename String         @db.VarChar(250)
  user_lastname   String         @db.VarChar(250)
  user_office     String         @db.VarChar(250)
  user_email      String         @db.VarChar(250)
  user_image      String?        @db.VarChar(250)
  records_logs    records_logs[]
}

model viewers {
  id         Int       @id @default(autoincrement())
  ip_address String?   @db.VarChar(45)
  user_agent String?   @db.Text
  timestamp  DateTime? @default(now()) @db.DateTime(0)
}
```

### 1.3 Relation & Referential Integrity Matrix

| Child Table | FK Column | Constraint Name (`map`) | Parent Table | `onDelete` | `onUpdate` | Index (`map`) | Application Enforcement |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `documentation_reports` | `ordinance_id` | `documentation_reports_ibfk_1` | `ordinances(id)` | `Cascade` | `NoAction` | `ordinance_id` | Public reads require parent `ordinances.is_deleted = false`. Ordinances are never hard-deleted so cascade is never triggered unintentionally. |
| `records_logs` | `user_id` | `records_logs_ibfk_1` | `users(id)` | `NoAction` | `NoAction` | `user_id` | User deletion MUST detach logs (`user_id = NULL`) inside `$transaction` prior to deleting `users` row (`PCR-06`). |
| `records_logs` | `ordinance_id` | `records_logs_ibfk_2` | `ordinances(id)` | `NoAction` | `NoAction` | `records_logs_ibfk_2` | Ordinances are soft-deleted only (`is_deleted = true`); hard deletion is prohibited (`PCR-06`). |
| *(5 Legacy Tables)* | `ordinance_id` | *(Existing in MySQL)* | `ordinances(id)` | *(Preserved)* | *(Preserved)* | *(Preserved)* | Never dropped, altered, or queried in v2.0; soft-delete-only policy on `ordinances` guarantees zero FK violations on untouched tables (`PCR-02`). |

### 1.4 Prisma 7 MySQL Runtime & Driver Adapter Configuration

The starter repository currently targets PostgreSQL (`@prisma/adapter-pg`, `pg`, `@types/pg`). Phase 3 database setup MUST swap to the official Prisma 7 MySQL/MariaDB driver adapter (`@prisma/adapter-mariadb` + `mariadb`).

#### Package Dependency Delta (`server/package.json`)
- **Remove**: `@prisma/adapter-pg`, `pg`, `@types/pg`
- **Add**: `@prisma/adapter-mariadb` (`^7.0.0`, aligned with `prisma` / `@prisma/client` version) and `mariadb` (`^3.4.0`)
- **Scripts** (`server/package.json`):
  - `"db:generate": "prisma generate"`
  - `"db:validate": "prisma validate"`
  - `"db:migrate:deploy": "prisma migrate deploy"` (fresh dev/staging only — see §2)
  - `"db:seed": "tsx prisma/seed.ts"` (guarded against `NODE_ENV=production`)
  - `"db:studio": "prisma studio"`
  - **Do NOT add** `"db:push"` or `"db:reset"` convenience scripts that could be invoked accidentally against production.

#### `server/prisma.config.ts` Specification
Prisma 7 reads the datasource URL and migration/seed paths from `server/prisma.config.ts` instead of `schema.prisma`:

```ts
import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts"
  },
  datasource: {
    url: env("DATABASE_URL")
  }
});
```

#### Environment Validation (`server/src/config/env.ts` & `server/.env.example`)
- `DATABASE_URL`: Required string validated to begin with `mysql://` or `mariadb://` (example: `mysql://cares_user:strong_password@127.0.0.1:3306/cares_db`).
- Optional pool tuning variables with safe defaults:
  - `DB_POOL_LIMIT`: coerced positive int, default `10` (prod range `10–25` depending on MySQL `max_connections` and replica count).
  - `DB_CONNECT_TIMEOUT_MS`: coerced positive int, default `10000` (10s).
  - `DB_ACQUIRE_TIMEOUT_MS`: coerced positive int, default `10000` (10s).
  - `DB_IDLE_TIMEOUT_SEC`: coerced positive int, default `600` (10m).
  - `DB_SSL`: boolean string (`"true"` / `"false"`), default `"false"` (enable TLS in production if MySQL server enforces SSL).

#### Prisma Client Singleton, Connection Pooling, Health Probe & Graceful Shutdown (`server/src/core/database/prisma.ts`)

```ts
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../../generated/prisma/client.js";
import { env } from "../../config/env.js";

function buildMariaDbPoolConfig(databaseUrl: string) {
  const parsed = new URL(databaseUrl);
  if (parsed.protocol !== "mysql:" && parsed.protocol !== "mariadb:") {
    throw new Error("DATABASE_URL must use the mysql:// or mariadb:// protocol.");
  }

  const database = parsed.pathname.replace(/^\//, "");
  if (!database) {
    throw new Error("DATABASE_URL must include a target database name.");
  }

  return {
    host: parsed.hostname,
    port: parsed.port ? Number(parsed.port) : 3306,
    user: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password),
    database,
    connectionLimit: env.DB_POOL_LIMIT,
    connectTimeout: env.DB_CONNECT_TIMEOUT_MS,
    acquireTimeout: env.DB_ACQUIRE_TIMEOUT_MS,
    idleTimeout: env.DB_IDLE_TIMEOUT_SEC,
    // Allow MySQL 8 caching_sha2_password over non-SSL local/private networks when SSL is disabled
    allowPublicKeyRetrieval: !env.DB_SSL,
    ...(env.DB_SSL ? { ssl: { rejectUnauthorized: true } } : {})
  };
}

const adapter = new PrismaMariaDb(buildMariaDbPoolConfig(env.DATABASE_URL));

export const prisma = new PrismaClient({
  adapter,
  log: env.NODE_ENV === "development" ? ["warn", "error"] : ["error"]
});

export async function checkDatabaseHealth(): Promise<boolean> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}

export async function disconnectDatabase(): Promise<void> {
  await prisma.$disconnect();
}
```

#### Graceful Shutdown & Health Check Integration
1. **Graceful Shutdown (`server/src/server.ts`)**: On `SIGINT` or `SIGTERM`, close the HTTP server first (`server.close(...)`), then `await disconnectDatabase()` (which drains and closes the underlying `mariadb` connection pool cleanly inside `PrismaMariaDb`) with a forced-exit failsafe timer (e.g., 10s) so zero active transactions are severed mid-flight.
2. **Readiness / Health Endpoint (`GET /api/v1/health`)**: Calls `checkDatabaseHealth()` (`SELECT 1`). Returns `200 OK` (`{ success: true, data: { status: "ok", database: "connected", timestamp } }`) when healthy, and `503 Service Unavailable` (`{ success: false, message: "Database unavailable" }`) when MySQL is unreachable — never leaking connection strings or raw driver credentials.
3. **Client Generation Coordination**: Whenever `server/prisma/schema.prisma` is updated, `database-engineer` runs `npx prisma validate && npx prisma generate` and coordinates with `backend-engineer` before concurrent service edits so `server/src/generated/prisma` types remain synchronized.

---

## 2. Non-Destructive Production Baseline & Migration Policy

### 2.1 Strict Production Prohibitions (Zero-Tolerance Rules)

| Prohibited Command / Operation | Why It Is Dangerous in CARES Production | Enforcement |
| --- | --- | --- |
| `prisma db push` (with or without `--accept-data-loss`) | Inspects the live database against the 6-model schema and attempts to **`DROP` the 5 untouched legacy tables** (`budget_allocation`, `coverage_scope`, `impact_assessment`, `monitoring_compliance`, `objectives_implementation`). | Strictly prohibited in all scripts, CI/CD pipelines, and runbooks. |
| `prisma migrate reset` / `prisma migrate dev` on prod | Drops and recreates the entire database or runs interactive shadow-DB drift resets. | Prohibited outside disposable local dev/test databases. |
| `DROP TABLE`, `DROP COLUMN`, `ALTER TABLE ... RENAME COLUMN` | Breaks legacy v1 compatibility, rollback capability, or live production data. | Zero destructive DDL permitted in any v2.0 migration. |
| `MODIFY COLUMN` narrowing types or adding `NOT NULL` to nullable legacy columns | Fails on existing rows containing `NULL` or legacy strings (e.g., `ordinances.date_issued`, `download_count`, `records_logs.timestamp`, `users.role`). | All schema changes must be strictly additive and backward-compatible. |

### 2.2 Baseline Migration Artifact (`0000_baseline_production`)

For fresh development, staging, and CI MySQL databases, establish a single non-destructive baseline migration using `CREATE TABLE IF NOT EXISTS` matching the exact production MySQL DDL.

#### `server/prisma/migrations/migration_lock.toml`
```toml
# Please do not edit this file manually
# It should be added in your version-control system (e.g., Git)
provider = "mysql"
```

#### `server/prisma/migrations/0000_baseline_production/migration.sql`
```sql
-- CARES v2.0 Production-Compatible Baseline Migration
-- Mirrors the exact 6 in-scope production MySQL tables from database_reference.txt.
-- Uses CREATE TABLE IF NOT EXISTS for safety. Never alters or drops legacy tables.

CREATE TABLE IF NOT EXISTS `ordinances` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `title` TEXT NULL,
  `number` VARCHAR(50) NULL,
  `date_issued` VARCHAR(255) NULL,
  `details` TEXT NULL,
  `date_effectivity` VARCHAR(255) NULL,
  `status` VARCHAR(50) NULL,
  `related_ordinances` TEXT NULL,
  `file_path` VARCHAR(255) NULL,
  `document_type` VARCHAR(50) NULL,
  `is_deleted` BOOLEAN NOT NULL DEFAULT false,
  `sponsor` VARCHAR(255) NULL,
  `download_count` INT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `documentation_reports` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `ordinance_id` INT NULL,
  `related_documents` TEXT NULL,
  `filepath` TEXT NULL,
  PRIMARY KEY (`id`),
  INDEX `ordinance_id` (`ordinance_id`),
  CONSTRAINT `documentation_reports_ibfk_1`
    FOREIGN KEY (`ordinance_id`) REFERENCES `ordinances` (`id`)
    ON DELETE CASCADE
    ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `users` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `username` VARCHAR(50) NOT NULL,
  `password` VARCHAR(255) NOT NULL,
  `role` VARCHAR(50) NULL,
  `user_firstname` VARCHAR(250) NOT NULL,
  `user_middlename` VARCHAR(250) NOT NULL,
  `user_lastname` VARCHAR(250) NOT NULL,
  `user_office` VARCHAR(250) NOT NULL,
  `user_email` VARCHAR(250) NOT NULL,
  `user_image` VARCHAR(250) NULL,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `records_logs` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `user_id` INT NULL,
  `ordinance_id` INT NULL,
  `action` TEXT NULL,
  `timestamp` DATETIME(0) NULL,
  `deleted_at` DATETIME(0) NULL,
  PRIMARY KEY (`id`),
  INDEX `records_logs_ibfk_2` (`ordinance_id`),
  INDEX `user_id` (`user_id`),
  CONSTRAINT `records_logs_ibfk_1`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE NO ACTION
    ON UPDATE NO ACTION,
  CONSTRAINT `records_logs_ibfk_2`
    FOREIGN KEY (`ordinance_id`) REFERENCES `ordinances` (`id`)
    ON DELETE NO ACTION
    ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `sponsor` (
  `sponsor_id` INT NOT NULL AUTO_INCREMENT,
  `sponsor_name` VARCHAR(255) NOT NULL,
  `is_active` BOOLEAN NULL DEFAULT true,
  `title` VARCHAR(255) NULL,
  PRIMARY KEY (`sponsor_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `viewers` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `ip_address` VARCHAR(45) NULL,
  `user_agent` TEXT NULL,
  `timestamp` DATETIME(0) NULL DEFAULT CURRENT_TIMESTAMP(0),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 2.3 Environment-Specific Onboarding Workflows

#### A. Fresh Development, Staging, or Automated CI MySQL Database
1. Ensure an empty MySQL database exists (`CREATE DATABASE IF NOT EXISTS cares_dev CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`).
2. Apply baseline migration:
   ```bash
   pnpm --filter server exec prisma migrate deploy
   ```
3. Generate Prisma Client:
   ```bash
   pnpm --filter server exec prisma generate
   ```
4. Seed development/test fixtures (non-production only):
   ```bash
   pnpm --filter server run db:seed
   ```

#### B. Existing Production MySQL Database (Zero-Disruption Drop-In)
1. **Mandatory Pre-Flight Backup**: Execute full consistent dump (see §5.1) before running any command.
2. **Read-Only Schema Compatibility Verification**: Execute the read-only verification query below to confirm all 6 in-scope tables, columns, indexes, and foreign keys match `schema.prisma`, and confirm the 5 untouched legacy tables exist:
   ```sql
   -- 1. Verify all 6 in-scope tables exist
   SELECT TABLE_NAME, ENGINE, TABLE_COLLATION
   FROM INFORMATION_SCHEMA.TABLES
   WHERE TABLE_SCHEMA = DATABASE()
     AND TABLE_NAME IN (
       'ordinances', 'documentation_reports', 'records_logs',
       'sponsor', 'users', 'viewers'
     );

   -- 2. Verify expected FK constraint names and referential actions
   SELECT
     rc.CONSTRAINT_NAME, rc.TABLE_NAME, kcu.COLUMN_NAME,
     rc.REFERENCED_TABLE_NAME, rc.DELETE_RULE, rc.UPDATE_RULE
   FROM INFORMATION_SCHEMA.REFERENTIAL_CONSTRAINTS rc
   JOIN INFORMATION_SCHEMA.KEY_COLUMN_USAGE kcu
     ON rc.CONSTRAINT_SCHEMA = kcu.CONSTRAINT_SCHEMA
    AND rc.CONSTRAINT_NAME = kcu.CONSTRAINT_NAME
    AND rc.TABLE_NAME = kcu.TABLE_NAME
   WHERE rc.CONSTRAINT_SCHEMA = DATABASE()
     AND rc.TABLE_NAME IN ('documentation_reports', 'records_logs');

   -- 3. Confirm untouched legacy tables remain present
   SELECT TABLE_NAME, TABLE_ROWS
   FROM INFORMATION_SCHEMA.TABLES
   WHERE TABLE_SCHEMA = DATABASE()
     AND TABLE_NAME IN (
       'budget_allocation', 'coverage_scope', 'impact_assessment',
       'monitoring_compliance', 'objectives_implementation'
     );
   ```
3. **Baseline Registration (Two DBA-Approved Modes)**:
   - **Mode 1 (Recommended — Prisma Migration Tracking Enabled)**: Mark `0000_baseline_production` as already applied without executing its SQL against production tables:
     ```bash
     pnpm --filter server exec prisma migrate resolve --applied "0000_baseline_production"
     ```
     *Effect*: Creates only Prisma's `_prisma_migrations` bookkeeping table and records `0000_baseline_production` as applied. Zero DDL is executed against any of the 11 production tables. Subsequent `prisma migrate status` reports the schema as up to date.
   - **Mode 2 (Strict Zero-Table-Creation DBA Policy)**: If production DB user permissions prohibit even creating `_prisma_migrations`, deploy exclusively with `prisma generate` during the build step and skip `prisma migrate deploy` / `prisma migrate resolve` entirely at runtime.
4. **Future Post-v2.0 Schema Changes**: Any future schema evolution MUST use the **expand-and-contract** pattern (additive nullable columns or online indexes first, code deploy second, backfill third, never destructive drops without formal deprecation and explicit approval).

### 2.4 Optional Additive Performance Indexes (DBA-Approved Post-v2.0 Only)

> **Important**: None of the indexes below are required for CARES v2.0 boot or schema compatibility. They are **strictly optional, non-breaking additive recommendations** for high-volume production deployments (>10,000 ordinances or >100,000 `viewers`/`records_logs` rows), to be applied ONLY via an explicit DBA-approved maintenance migration using MySQL online DDL (`ALGORITHM=INPLACE, LOCK=NONE`).

| Recommended Index | Target Table & Columns | Query Pattern Accelerated | Online DDL (`ALGORITHM=INPLACE, LOCK=NONE`) |
| --- | --- | --- | --- |
| `idx_ordinances_active_id` | `ordinances (is_deleted, id)` | Public directory default sort (`WHERE is_deleted = 0 ORDER BY id DESC`) & Backoffice Active/Trash tabs | `CREATE INDEX idx_ordinances_active_id ON ordinances (is_deleted, id) ALGORITHM=INPLACE, LOCK=NONE;` |
| `idx_ordinances_active_status_type` | `ordinances (is_deleted, status, document_type)` | Public & backoffice multi-facet filtering and Dashboard status/type aggregations | `CREATE INDEX idx_ordinances_active_status_type ON ordinances (is_deleted, status, document_type) ALGORITHM=INPLACE, LOCK=NONE;` |
| `idx_ordinances_active_downloads` | `ordinances (is_deleted, download_count)` | Top 5 Most Downloaded widget & public sort by `download_count DESC` | `CREATE INDEX idx_ordinances_active_downloads ON ordinances (is_deleted, download_count) ALGORITHM=INPLACE, LOCK=NONE;` |
| `idx_ordinances_active_sponsor` | `ordinances (is_deleted, sponsor(100))` | Sponsor filter queries (100-char prefix stays well under InnoDB `utf8mb4` key limit) | `CREATE INDEX idx_ordinances_active_sponsor ON ordinances (is_deleted, sponsor(100)) ALGORITHM=INPLACE, LOCK=NONE;` |
| `idx_records_logs_active_ts` | `records_logs (deleted_at, timestamp)` | Default audit trail view (`WHERE deleted_at IS NULL ORDER BY timestamp DESC`) & Dashboard Recent Activity | `CREATE INDEX idx_records_logs_active_ts ON records_logs (deleted_at, timestamp) ALGORITHM=INPLACE, LOCK=NONE;` |
| `idx_viewers_timestamp` | `viewers (timestamp)` | Dashboard visitor trend series (`7d`, `30d`, `90d`, `12m`) | `CREATE INDEX idx_viewers_timestamp ON viewers (timestamp) ALGORITHM=INPLACE, LOCK=NONE;` |
| `idx_viewers_ip_timestamp` | `viewers (ip_address, timestamp)` | 30-minute visit deduplication lookup on `POST /api/v1/public/visits` | `CREATE INDEX idx_viewers_ip_timestamp ON viewers (ip_address, timestamp) ALGORITHM=INPLACE, LOCK=NONE;` |
| `idx_sponsor_active_name` | `sponsor (is_active, sponsor_name(100))` | Active sponsor combobox and case-insensitive duplicate checks | `CREATE INDEX idx_sponsor_active_name ON sponsor (is_active, sponsor_name(100)) ALGORITHM=INPLACE, LOCK=NONE;` |

**Rollback SQL for Optional Indexes** (if ever applied and reverted):
```sql
DROP INDEX idx_ordinances_active_id ON ordinances ALGORITHM=INPLACE, LOCK=NONE;
DROP INDEX idx_ordinances_active_status_type ON ordinances ALGORITHM=INPLACE, LOCK=NONE;
DROP INDEX idx_ordinances_active_downloads ON ordinances ALGORITHM=INPLACE, LOCK=NONE;
DROP INDEX idx_ordinances_active_sponsor ON ordinances ALGORITHM=INPLACE, LOCK=NONE;
DROP INDEX idx_records_logs_active_ts ON records_logs ALGORITHM=INPLACE, LOCK=NONE;
DROP INDEX idx_viewers_timestamp ON viewers ALGORITHM=INPLACE, LOCK=NONE;
DROP INDEX idx_viewers_ip_timestamp ON viewers ALGORITHM=INPLACE, LOCK=NONE;
DROP INDEX idx_sponsor_active_name ON sponsor ALGORITHM=INPLACE, LOCK=NONE;
```

---

## 3. Production Data Quirks & Query Patterns (`PCR-01` – `PCR-12`)

### 3.1 Master Traceability Matrix

| Risk ID | Production Quirk | Authoritative Database / Query Solution |
| --- | --- | --- |
| `PCR-01` | Starter uses PostgreSQL (`@prisma/adapter-pg`), prod is MySQL | Switch `provider = "mysql"`, install `@prisma/adapter-mariadb` + `mariadb`, update `prisma.ts` & `env.ts` (§1.4). |
| `PCR-02` | 5 out-of-scope legacy tables reference `ordinances.id` | Omit 5 virtual relations from `schema.prisma`; forbid `db push`/drops; soft-delete `ordinances` only (§1.2, §2.1). |
| `PCR-03` | `date_issued` & `date_effectivity` are `VARCHAR(255)?` | Keep `String?`; extract 4-digit year via regex `/\b(19\|20)\d{2}\b/`; write ISO `YYYY-MM-DD` for new entries (§3.5). |
| `PCR-04` | `ordinances.download_count` is `Int?` (`NULL + 1 = NULL`) | Atomic parameterized `$executeRaw` `COALESCE(download_count, 0) + 1`; `COALESCE` in analytics sums (§3.2). |
| `PCR-05` | `ordinances.sponsor` is a loose `VARCHAR(255)?` string | No FK join; combobox pulls active `sponsor` rows (`is_active !== false`), preserves legacy values, facets from active ordinances (§3.4). |
| `PCR-06` | `records_logs` FKs use `onDelete: NoAction` | Soft-delete `ordinances` only; delete `users` inside `$transaction` setting `records_logs.user_id = null` first (§3.3). |
| `PCR-07` | `records_logs.timestamp` nullable without DB default | Centralized audit helper ALWAYS supplies `timestamp: new Date()` and `deleted_at: null`; handle legacy `NULL` timestamps cleanly (§3.6). |
| `PCR-08` | Legacy PHP `$2y$` bcrypt password hashes | Keep `users.password` `VARCHAR(255)` untouched; normalize leading `$2y$` -> `$2b$` in memory during password verification; hash new passwords with bcrypt cost 12 (`$2b$12$...`). |
| `PCR-09` | `users.role` nullable `VARCHAR(50)` with mixed casing | Normalize via `normalizeUserRole` on read/auth/last-admin checks; persist canonical lowercase `"admin"` / `"staff"` on write. |
| `PCR-10` | `users` has 5 non-null profile string columns + secret `password` | Default `user_middlename` to `""`, strictly require non-empty `firstname`/`lastname`/`office`/`email`, and enforce centralized `USER_PUBLIC_SELECT` omitting `password` (§3.7). |
| `PCR-11` | Varied legacy prefixes in `file_path`, `filepath`, `user_image` | Store clean relative paths (`ordinances/<uuid>.ext`, etc.) for new uploads; read resolver strips legacy prefixes & asserts containment inside `UPLOADS_DIR`. |
| `PCR-12` | Asymmetric column names (`filepath` vs `file_path`, `sponsor_id` vs `id`) | Isolate exact Prisma column names inside backend repository/mapper functions; expose consistent DTO fields in `shared/`. |

### 3.2 NULL-Safe Atomic `download_count` Increment (`PCR-04`)

In MySQL, Prisma's `{ download_count: { increment: 1 } }` emits `SET download_count = download_count + 1`, which evaluates to `NULL` whenever the existing row has `download_count IS NULL`.

**Mandatory Pattern**: Execute a single atomic, strictly parameterized `prisma.$executeRaw` tagged-template update (zero string concatenation) that also enforces `is_deleted = 0`:

```ts
/**
 * Atomically increments download_count for an active ordinance,
 * treating legacy NULL values as 0 -> 1.
 * Returns true if an active row was updated, false if missing or soft-deleted.
 */
export async function incrementOrdinanceDownloadCount(ordinanceId: number): Promise<boolean> {
  const affectedRows = await prisma.$executeRaw`
    UPDATE ordinances
    SET download_count = COALESCE(download_count, 0) + 1
    WHERE id = ${ordinanceId} AND is_deleted = 0
  `;
  return affectedRows > 0;
}
```

Additional `download_count` rules:
- **Creation**: Always initialize `download_count: 0` when inserting a new ordinance in `POST /api/v1/ordinances`.
- **Analytics Summation**: Use `prisma.ordinances.aggregate({ where: { is_deleted: false }, _sum: { download_count: true } })` with `result._sum.download_count ?? 0`, or parameterized SQL `SELECT COALESCE(SUM(COALESCE(download_count, 0)), 0) AS totalDownloads FROM ordinances WHERE is_deleted = 0`.
- **Sorting by Downloads**: In MySQL, `ORDER BY download_count DESC, id DESC` natively places `NULL` values last; `COALESCE(download_count, 0)` is rendered as `0` in API DTOs.
- **Preview vs. Download**: Inline preview (`?inline=1`) and backoffice file views (`GET /api/v1/ordinances/:id/file`) do **not** call `incrementOrdinanceDownloadCount`.

### 3.3 Safe User Deletion & Last-Admin Guard Transaction (`PCR-06`, `PCR-09`)

Because `users` has no soft-delete column and `records_logs_ibfk_1` enforces `ON DELETE NO ACTION`, directly calling `prisma.users.delete` for any user referenced in `records_logs` triggers MySQL error `1451 (23000): Cannot delete or update a parent row`.

**Mandatory `$transaction` Pattern**:

```ts
export async function deleteUserSafely(params: {
  targetUserId: number;
  actorUserId: number;
}): Promise<{ deletedUsername: string }> {
  const { targetUserId, actorUserId } = params;

  if (targetUserId === actorUserId) {
    throw new AppError(400, "You cannot delete your own account.");
  }

  return prisma.$transaction(
    async (tx) => {
      const targetUser = await tx.users.findUnique({
        where: { id: targetUserId },
        select: { id: true, username: true, role: true }
      });

      if (!targetUser) {
        throw new AppError(404, "User not found.");
      }

      // Guard against deleting the last remaining admin (handles legacy role casing)
      if (normalizeUserRole(targetUser.role) === "admin") {
        const allUsersWithRoles = await tx.users.findMany({
          select: { id: true, role: true }
        });
        const remainingAdmins = allUsersWithRoles.filter(
          (u) => u.id !== targetUserId && normalizeUserRole(u.role) === "admin"
        );
        if (remainingAdmins.length === 0) {
          throw new AppError(409, "Cannot delete the last remaining administrator account.");
        }
      }

      // 1. Detach historical audit logs (preserves full audit trail)
      await tx.records_logs.updateMany({
        where: { user_id: targetUserId },
        data: { user_id: null }
      });

      // 2. Delete the user row (safe — zero referencing records_logs remain)
      await tx.users.delete({
        where: { id: targetUserId }
      });

      // 3. Record administrative deletion audit log
      await tx.records_logs.create({
        data: {
          user_id: actorUserId,
          ordinance_id: null,
          action: `Deleted user account "${targetUser.username}" (detached prior log references)`,
          timestamp: new Date(),
          deleted_at: null
        }
      });

      return { deletedUsername: targetUser.username };
    },
    { maxWait: 5000, timeout: 10000 }
  );
}
```

> **Role Demotion Parity**: The same last-admin check MUST also run inside `prisma.$transaction` in `PATCH /api/v1/users/:id` whenever an admin attempts to change a user's `role` from `"admin"` to `"staff"` (or demote themselves).

### 3.4 Loose `sponsor` String Link Pattern (`PCR-05`)

`ordinances.sponsor` (`VARCHAR(255)?`) stores the sponsor's display name rather than a foreign key to `sponsor.sponsor_id`.

1. **Active Sponsor Picker (Backoffice Ordinance Create/Edit)**:
   - Query `sponsor` using `where: { NOT: { is_active: false } }` (which includes `is_active = true` AND legacy `is_active IS NULL`, consistent with `FR-09` normalization) ordered by `sponsor_name: "asc"`.
   - When editing an existing ordinance whose `ordinances.sponsor` value is inactive, deleted from `sponsor`, or custom legacy text, the combobox preserves and displays that existing string without forcing reassignment.
2. **Public Filter Facets (`GET /api/v1/public/ordinances/filters`)**:
   - Compute distinct `sponsor` options from active `ordinances` (`where: { is_deleted: false, sponsor: { not: null } }`, filtering out blank/whitespace strings) so every published ordinance remains discoverable by its stored sponsor text even if the sponsor record was later deactivated or removed.
3. **Safe Sponsor Updates & Deletions**:
   - Updating `sponsor.sponsor_name`, toggling `sponsor.is_active`, or deleting a `sponsor` row (Admin-only) does **not** cascade-rewrite historical `ordinances.sponsor` strings, preserving official historical legislative records.
   - Creating or renaming a sponsor checks for trimmed case-insensitive duplicates against `sponsor.sponsor_name` and returns `409 Conflict` on collision.

### 3.5 Legacy String Date Handling (`PCR-03`)

`ordinances.date_issued` and `ordinances.date_effectivity` are `VARCHAR(255)?` and may hold ISO dates (`"2024-03-15"`), prose dates (`"May 12, 2022"`), slash dates (`"05/12/2022"`), year-only values (`"2021"`), empty strings (`""`), or `NULL`.

1. **Year Extraction Utility**: Extract the first 4-digit year matching `/\b(19|20)\d{2}\b/` in application code when computing distinct year facets from `SELECT DISTINCT date_issued FROM ordinances WHERE is_deleted = 0 AND date_issued IS NOT NULL AND date_issued <> ''`. Deduplicate and sort years descending (`[2025, 2024, 2023, ...]`).
2. **Year Filtering (`?year=2023`)**:
   - Validate `year` via Zod (`z.coerce.number().int().min(1900).max(2100)`).
   - Filter in MySQL with `date_issued: { contains: String(year) }` (safe parameterized `LIKE '%2023%'`). Because a 4-digit year substring like `2023` rarely collides with non-year tokens inside `date_issued`, this is fast and works uniformly across ISO (`2023-05-12`), prose (`May 12, 2023`), and slash (`05/12/2023`) formats; for exact word-boundary precision on edge cases, parameterized `REGEXP` (`CONCAT('(^|[^0-9])', ${String(year)}, '([^0-9]|$)')`) may be used where needed.
3. **Sorting Strategy**:
   - Default directory sort is `id DESC` (newest database record) rather than `date_issued DESC`, because lexicographical sorting on mixed string formats (`"May 12, 2022"` vs `"2024-01-10"`) produces incorrect chronological order.
   - Supported deterministic sorts: `newest` (`id: "desc"`), `oldest` (`id: "asc"`), `number` (`number: "asc", id: "desc"`), and `downloads` (`download_count: "desc", id: "desc"`).
4. **Write-Side Normalization**: Backoffice date pickers write canonical `YYYY-MM-DD` strings for new/updated entries while allowing existing legacy strings to remain editable without crashing form validation.

### 3.6 Soft-Delete Policy & Audit Logging (`PCR-07`, `SR-11`)

#### Ordinances Soft Delete (`ordinances.is_deleted`)
- Centralize a non-negotiable filter constant in the ordinances data-access module:
  ```ts
  export const ACTIVE_ORDINANCE_WHERE = { is_deleted: false } as const;
  ```
- **Every** public query (`list`, `facets`, `detail`, `download`, `public documentation report download`) MUST merge `ACTIVE_ORDINANCE_WHERE`. Client query params can NEVER override `is_deleted` on `/api/v1/public/*`.
- Public documentation report download (`GET /api/v1/public/documentation-reports/:id/download`) fetches the report joined with `ordinances: { select: { id: true, is_deleted: true } }` and returns `404 Not Found` if `ordinance_id === null` or `!report.ordinances || report.ordinances.is_deleted`.
- Hard deletion of `ordinances` is never implemented or exposed.

#### Audit Trail Soft Archive (`records_logs.deleted_at` & Explicit `timestamp`)
- **Centralized Write Helper**: All audit writes pass through a single helper accepting a Prisma transaction client (`Prisma.TransactionClient`):
  ```ts
  export async function writeAuditLog(
    tx: Prisma.TransactionClient,
    input: { userId: number | null; ordinanceId: number | null; action: string }
  ) {
    return tx.records_logs.create({
      data: {
        user_id: input.userId,
        ordinance_id: input.ordinanceId,
        action: input.action,
        timestamp: new Date(),
        deleted_at: null
      }
    });
  }
  ```
- **Soft-Archive Read Isolation**:
  - Staff requests to `GET /api/v1/audit-logs` and `/export` MUST force `deleted_at: null`. Passing `includeArchived=true` as Staff returns `403 Forbidden`.
  - Admin requests default to `deleted_at: null` and optionally include archived rows when `includeArchived=true`.
  - Archive sets `deleted_at: new Date()`; Restore sets `deleted_at: null`. Hard deletion is prohibited.
- **Legacy `NULL` Timestamps**: MySQL `ORDER BY timestamp DESC, id DESC` naturally orders `NULL` timestamps last; API serializes `timestamp: null` cleanly so the UI renders `"Unknown timestamp"`.

### 3.7 `users` Non-Null Columns & Password-Safe Projections (`PCR-10`)

#### Non-Null Column Write Rules
All 5 non-null profile string columns in `users` MUST be guaranteed strings before Prisma `create`/`update`:
- `user_firstname`: required, trimmed, 1–250 chars
- `user_middlename`: optional in API input, **defaulted to `""`** (0–250 chars)
- `user_lastname`: required, trimmed, 1–250 chars
- `user_office`: required, trimmed, 1–250 chars
- `user_email`: required, valid email format, trimmed, 1–250 chars
- `user_image`: nullable (`null` or managed relative path `<= 250` chars)

#### Centralized Safe Projection (Zero Password Leaks)
Define a single authoritative `select` constant reused across every user query, profile query, and `records_logs` relation join:

```ts
export const USER_PUBLIC_SELECT = {
  id: true,
  username: true,
  role: true,
  user_firstname: true,
  user_middlename: true,
  user_lastname: true,
  user_office: true,
  user_email: true,
  user_image: true
} as const;
```

Only two tightly scoped auth repository methods (`findUserCredentialsByUsername` for login and `findUserPasswordHashById` for self password change) are permitted to select `password`, and neither returns the raw record outside `auth.service.ts`.

### 3.8 Transactional Integrity & N+1 Query Prevention

#### Mandatory `prisma.$transaction` Operations
Every multi-step mutation MUST run inside an atomic `prisma.$transaction`:

| Operation | Steps Inside Single `$transaction` |
| --- | --- |
| Create Ordinance (`FR-07`) | `ordinances.create` (`is_deleted: false`, `download_count: 0`) -> `writeAuditLog` |
| Update Ordinance (`FR-07`) | `ordinances.findUnique` -> `ordinances.update` -> `writeAuditLog` |
| Soft-Delete / Restore Ordinance (`FR-07`) | `ordinances.findUnique` -> `ordinances.update({ is_deleted })` -> `writeAuditLog` |
| Upload / Update / Delete Documentation Report (`FR-08`) | Verify parent ordinance -> mutate `documentation_reports` -> `writeAuditLog` *(physical file unlink on delete/replace happens AFTER transaction commits so rollback never loses a file)* |
| Admin Create / Update / Reset Password (`FR-11`) | Uniqueness & last-admin checks (on role change) -> mutate `users` -> `writeAuditLog` |
| Admin Delete User (`FR-11`) | Target + last-admin check -> `records_logs.updateMany(user_id: null)` -> `users.delete` -> `writeAuditLog` |

#### N+1 Query Prevention Patterns
- **Ordinances List (Public & Backoffice)**: Fetch paginated `ordinances` + total count via `Promise.all([prisma.ordinances.findMany({ select: { ..., _count: { select: { documentation_reports: true } } } }), prisma.ordinances.count({ where })])` — zero per-row queries.
- **Ordinance Detail**: Single query with `include: { documentation_reports: { orderBy: { id: "asc" } } }`.
- **Audit Trail List & CSV Export**: Single query with `include: { users: { select: USER_PUBLIC_SELECT }, ordinances: { select: { id: true, number: true, title: true, is_deleted: true } } }`.
- **Dashboard Analytics (`FR-06`)**: Batch independent aggregations in `Promise.all` (active/deleted ordinance counts, `download_count` sum, documentation reports count, active sponsors count, total & period `viewers` count, `groupBy` on `status` and `document_type`, top 5 ordinances by `download_count`, latest 10 active `records_logs`, and a single parameterized SQL `DATE(timestamp)` `GROUP BY` query for visitor traffic trend).
- **Visitor Telemetry Deduplication (`FR-04`)**: Truncate `ip_address` to max 45 chars and `user_agent` to max 1000 chars; run a single `viewers.findFirst({ where: { ip_address, user_agent, timestamp: { gte: thirtyMinutesAgo } }, select: { id: true } })` before `viewers.create` so rapid refreshes do not flood `viewers`.

---

## 4. Seed Strategy for Development & Testing (`server/prisma/seed.ts`)

### 4.1 Production Execution Guard (Fail-Fast Safety)

The seed script is **strictly for local development and automated testing** and MUST refuse to run against production:

```ts
if (process.env.NODE_ENV === "production") {
  console.error("FATAL: Refusing to execute prisma/seed.ts when NODE_ENV=production.");
  process.exit(1);
}
```

### 4.2 Idempotency Strategy

Because `sponsor`, `ordinances`, `documentation_reports`, `records_logs`, and `viewers` do not have natural unique keys in production MySQL (only `users.username` has a `UNIQUE` index), `seed.ts` MUST be fully idempotent when run repeatedly:
- **`users`**: Use `prisma.users.upsert({ where: { username }, update: {}, create: { ... } })`.
- **`sponsor`**: Look up by exact `sponsor_name` (`findFirst`); create only if absent.
- **`ordinances`**: Look up by exact `number` (`findFirst`); create only if absent.
- **`documentation_reports`**: Look up by `(ordinance_id, filepath)` (`findFirst`); create only if absent.
- **`records_logs`**: Look up by `(ordinance_id, action)` (`findFirst`); create only if absent.
- **`viewers`**: Check if seeded telemetry rows already exist (`count() >= 15`); insert the deterministic time-series batch only if empty so repeated runs do not multiply dashboard traffic counts.

### 4.3 Comprehensive Fixture Dataset (Covering All `PCR-*` & `FR-*` Scenarios)

| Table | Seeded Records | Specific Edge Cases Covered |
| --- | --- | --- |
| `users` | 4 accounts:<br>1. `admin` (`role: "admin"`, `$2b$12$...`)<br>2. `superadmin` (`role: "Admin"`, `$2b$12$...`)<br>3. `staff` (`role: "staff"`, `$2b$12$...`)<br>4. `legacy_staff` (`role: "Staff"`, **PHP `$2y$10$...` hash**, `user_middlename: ""`) | Tests `$2b$` and legacy PHP `$2y$` login (`PCR-08`), legacy mixed-case role normalization (`PCR-09`), empty `user_middlename` (`PCR-10`), RBAC (`admin` vs `staff`), and safe admin deletion without tripping last-admin guard on first test. Dev passwords documented clearly in `seed.ts` / `README.md` (never used in production). |
| `sponsor` | 6 records:<br>- 4 active (`is_active: true`)<br>- 1 inactive (`is_active: false`)<br>- 1 legacy (`is_active: null`) | Tests active sponsor combobox, inactive exclusion, and nullable `is_active` normalization (`FR-09`). |
| `ordinances` | 10 records:<br>- 8 active (`is_deleted: false`) across varied `status` (`Approved`, `Implemented`, `Amended`, `Under Review`) and `document_type` (`Ordinance`, `Resolution`)<br>- 2 soft-deleted (`is_deleted: true`) | Includes:<br>• ISO `date_issued` (`"2024-06-15"`) AND legacy prose `date_issued` (`"May 12, 2022"`) (`PCR-03`)<br>• At least 1 active ordinance with `download_count: null` (`PCR-04` `NULL -> 1` test)<br>• At least 1 active ordinance with custom legacy `sponsor` string not in `sponsor` table (`PCR-05`)<br>• At least 1 ordinance with `related_ordinances` referencing another seeded ordinance `number` (`FR-02`)<br>• 2 soft-deleted ordinances testing Trash tab, Restore, and Public 404 isolation (`FR-01`, `FR-07`). |
| `documentation_reports` | 5 records:<br>- 4 attached to active ordinances<br>- 1 attached to a soft-deleted ordinance | Tests multi-report listings, public download of active reports, and HTTP `404` isolation on reports attached to soft-deleted ordinances (`FR-03`, `FR-08`). |
| `viewers` | 18 records across `-1d`, `-3d`, `-10d`, `-25d`, `-60d` with varied IPv4 & IPv6 (`<= 45` chars) and user agents | Populates Dashboard traffic charts across `7d`, `30d`, `90d`, and `12m` date presets (`FR-06`). |
| `records_logs` | 10 records:<br>- 7 active (`deleted_at: null`, explicit `timestamp`)<br>- 1 soft-archived (`deleted_at: <date>`)<br>- 1 detached actor (`user_id: null`)<br>- 1 legacy timestamp (`timestamp: null`) | Tests Staff active-only log view, Admin archived toggle/restore, `"System / Deleted User"` rendering (`PCR-06`), and `"Unknown timestamp"` sorting/rendering (`PCR-07`). |

---

## 5. Backup, Rollback & Recovery Procedures

### 5.1 Pre-Deployment Backup Procedure (Mandatory Before Production Cutover)

Always capture a synchronized database dump and filesystem upload snapshot before deploying CARES v2.0 or running any migration resolution command.

```bash
# 1. Logical MySQL backup (consistent InnoDB snapshot, zero table locks)
TIMESTAMP=$(date -u +"%Y%m%dT%H%M%SZ")
BACKUP_DIR="/var/backups/cares/${TIMESTAMP}"
mkdir -p "${BACKUP_DIR}"

mysqldump \
  --host="${DB_HOST}" \
  --port="${DB_PORT:-3306}" \
  --user="${DB_BACKUP_USER}" \
  --password \
  --single-transaction \
  --quick \
  --routines \
  --triggers \
  --events \
  --hex-blob \
  --set-gtid-purged=OFF \
  "${DB_NAME}" | gzip -9 > "${BACKUP_DIR}/cares_db_${TIMESTAMP}.sql.gz"

sha256sum "${BACKUP_DIR}/cares_db_${TIMESTAMP}.sql.gz" > "${BACKUP_DIR}/cares_db_${TIMESTAMP}.sha256"

# 2. Synchronized filesystem uploads backup
tar -czf "${BACKUP_DIR}/cares_uploads_${TIMESTAMP}.tar.gz" -C "${UPLOADS_DIR}" .
sha256sum "${BACKUP_DIR}/cares_uploads_${TIMESTAMP}.tar.gz" > "${BACKUP_DIR}/cares_uploads_${TIMESTAMP}.sha256"
```

### 5.2 Ongoing Production Backup & Retention Policy

- **Automated Daily Dumps**: Run the consistent `mysqldump` script nightly during off-peak hours; ship encrypted archives off-host.
- **Point-in-Time Recovery (PITR)**: Enable MySQL binary logging (`log_bin = ON`, `binlog_format = ROW`, `binlog_expire_logs_seconds = 604800` for 7-day binlog retention) to recover up to the exact second prior to an operational incident.
- **Retention Schedule**: 7 daily backups, 4 weekly backups, 6 monthly backups.
- **Restore Drill**: Test restoring the latest backup onto an isolated staging MySQL instance at least quarterly to verify archive integrity and checksum validity.

### 5.3 Rollback Procedures

| Rollback Scenario | Steps | Data Impact |
| --- | --- | --- |
| **1. Application Rollback (v2.0 -> v1 / Previous Release)** | Stop v2.0 Node process/container and start previous application version pointing to the same MySQL database and `UPLOADS_DIR`. | **Zero data loss & 100% compatible** — v2.0 preserves all 11 tables, exact column types, bcrypt hashes, and relative upload storage. |
| **2. Prisma Migration Metadata Rollback** | If `prisma migrate resolve --applied "0000_baseline_production"` was executed and DBA wants `_prisma_migrations` removed:<br>`DROP TABLE IF EXISTS _prisma_migrations;` | Removes only Prisma's internal bookkeeping table; zero effect on application or legacy tables. |
| **3. Optional Performance Index Rollback** | Run the `DROP INDEX ... ALGORITHM=INPLACE, LOCK=NONE` statements from §2.4. | Online metadata-only drop; zero table data impact. |
| **4. Full Emergency Database Restore** | 1. Place application in maintenance mode / stop API servers.<br>2. Verify backup checksum (`sha256sum -c`).<br>3. Restore into a clean target database or overwrite after explicit incident-commander approval:<br>`gunzip < cares_db_<ts>.sql.gz \| mysql -h "$DB_HOST" -u "$DB_ADMIN_USER" -p "$DB_NAME"`<br>4. Restore matching `UPLOADS_DIR` snapshot if filesystem divergence occurred.<br>5. Run post-restore verification (§5.4) before re-enabling traffic. | Restores database to exact backup timestamp (or PITR target via `mysqlbinlog`). |

### 5.4 Post-Deployment & Post-Restore Verification Checklist

1. **Row-Count & Integrity Verification**:
   ```sql
   SELECT 'ordinances' AS tbl, COUNT(*) AS cnt FROM ordinances
   UNION ALL SELECT 'documentation_reports', COUNT(*) FROM documentation_reports
   UNION ALL SELECT 'records_logs', COUNT(*) FROM records_logs
   UNION ALL SELECT 'sponsor', COUNT(*) FROM sponsor
   UNION ALL SELECT 'users', COUNT(*) FROM users
   UNION ALL SELECT 'viewers', COUNT(*) FROM viewers;
   ```
2. **Legacy Table Preservation Verification**: Confirm `budget_allocation`, `coverage_scope`, `impact_assessment`, `monitoring_compliance`, and `objectives_implementation` still exist with unchanged row counts.
3. **Runtime Health Probe**: Confirm `GET /api/v1/health` returns HTTP `200` with `database: "connected"`.
4. **Smoke Verification**: Verify public directory returns only `is_deleted = 0` ordinances, legacy `$2y$` user login succeeds, and a test download increments a `NULL` or numeric `download_count` cleanly.

---

## 6. Dual-Database Workflow: PostgreSQL Development Mirror vs. Production MySQL

CARES v2.0 preserves **Production MySQL (`server/prisma/schema.prisma`)** as the single authoritative production schema while providing a first-class **PostgreSQL development mirror (`server/prisma/schema.dev.prisma`)** for local workstations that run PostgreSQL instead of MySQL.

### 6.1 Architecture & Automatic Runtime Adapter Selection

| Environment | Schema File | Prisma Config | Generated Client | Driver Adapter | `DATABASE_URL` Protocol |
| --- | --- | --- | --- | --- | --- |
| **Production / Staging (Authoritative)** | `server/prisma/schema.prisma` (`provider = "mysql"`) | `server/prisma.config.ts` | `server/src/generated/prisma` | `@prisma/adapter-mariadb` (`mariadb`) | `mysql://` or `mariadb://` |
| **Local Development Mirror** | `server/prisma/schema.dev.prisma` (`provider = "postgresql"`) | `server/prisma.dev.config.ts` | `server/src/generated/prisma-pg` | `@prisma/adapter-pg` (`pg.Pool`) | `postgresql://` or `postgres://` |

- `server/src/core/database/prisma.ts` inspects the `DATABASE_URL` protocol via `getDatabaseDialect()` and instantiates the matching Prisma 7 client + driver adapter automatically, exposing a single unified `DbClient` interface (`server/src/core/database/db-client.ts`) verified at compile time against both generated clients.
- `schema.dev.prisma` is a strict 1:1 structural mirror of the 6 in-scope tables (`ordinances`, `documentation_reports`, `records_logs`, `sponsor`, `users`, `viewers`), mapping MySQL `@db.DateTime(0)` to PostgreSQL `@db.Timestamp(0)` and using `records_logs_ordinance_id_idx` for the `records_logs.ordinance_id` secondary index to satisfy PostgreSQL's per-model constraint/index naming namespace.
- All raw SQL helpers use cross-dialect standard SQL (for example, `incrementOrdinanceDownloadCount` executes `UPDATE ordinances SET download_count = COALESCE(download_count, 0) + 1 WHERE id = ${ordinanceId} AND is_deleted = false`, which runs identically on both PostgreSQL and MySQL).
- `disconnectDatabase()` and `client.$disconnect()` cleanly drain both the Prisma client and the underlying `pg.Pool` when PostgreSQL is active (or the MariaDB pool when MySQL is active).

### 6.2 Local PostgreSQL Development Commands

```bash
# 1. Point server/.env at your local PostgreSQL database
DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:5432/cares_dev?schema=public"

# 2. Validate and generate BOTH Prisma 7 clients (MySQL + PostgreSQL)
pnpm --filter server db:validate
pnpm --filter server db:generate

# 3. Push the 6-model development schema to local PostgreSQL ONLY (never used on production MySQL)
pnpm --filter server db:dev:push

# 4. Seed idempotent development fixtures (refuses to run when NODE_ENV=production)
pnpm --filter server db:dev:seed
```

### 6.3 Production Safety Boundary
- Production deployments **MUST** use a `mysql://` or `mariadb://` `DATABASE_URL` and `server/prisma/schema.prisma`.
- `db:dev:push` targets `prisma.dev.config.ts` (which ignores non-PostgreSQL `DATABASE_URL` values) and is strictly for disposable local PostgreSQL development databases.
- Production MySQL remains non-destructive (`prisma generate` + optional `prisma migrate resolve --applied "0000_baseline_production"` per §2.3), leaving all 5 untouched legacy tables intact.
