---
name: database-design
description: >-
  Designs PostgreSQL schemas using Prisma ORM, defining explicit relations, referential integrity,
  indexes, unique constraints, soft deletion, transaction patterns, and safe migration plans. Use
  this skill whenever creating or modifying database models, relations, queries, or migrations.
---

# Database Design Skill (`database-design`)

## 1. Purpose
Translate domain entities and architecture specifications into a production-grade **Prisma Schema** (`prisma/schema.prisma`), **Migration Plan** (`docs/database-migrations.md`), and transactional data-access helpers that comply with `.agents/rules/database.md`.

## 2. When It Should Be Activated
- When introducing new persistent domain models or altering existing database tables/columns.
- When optimizing slow queries, eliminating N+1 query patterns, or adding missing indexes.
- When planning safe, reversible database migrations for staging or production.

## 3. Required Inputs
- **Architecture & Data Requirements**: Entity specifications from `docs/requirements.md` and `docs/architecture.md`.
- **Existing Schema**: Current `prisma/schema.prisma` and `prisma/migrations/` (if present).
- **Database Rules**: `.agents/rules/database.md`.

## 4. Step-by-Step Execution Instructions

### Step 1: Audit Existing Schema & Access Patterns
1. Read `prisma/schema.prisma` and existing migration history in `prisma/migrations/`.
2. List every read and write query pattern required by the feature (filters, sorts, joins, pagination, uniqueness invariants).

### Step 2: Model Entities, Relations & Referential Integrity
1. Define Prisma models with strict scalar types, primary keys (`@id @default(cuid())` or `@default(uuid())`), and audit timestamps (`createdAt DateTime @default(now())`, `updatedAt DateTime @updatedAt`).
2. Add `deletedAt DateTime?` on entities that require soft deletion and auditability.
3. Explicitly define both sides of every relation along with `onDelete` (`Cascade`, `Restrict`, `SetNull`) and `onUpdate` actions.

### Step 3: Define Indexes & Unique Constraints
1. Add `@@unique` constraints for all natural/business keys.
2. Add `@@index` on all foreign key columns, soft-delete filter columns (`deletedAt`), and frequent filter/sort combinations (e.g., `@@index([organizationId, createdAt(sort: Desc)])`).

### Step 4: Author Safe Migration Plan & Transaction Helpers
1. Document the migration strategy in `docs/database-migrations.md`, including:
   - Forward migration steps (expand-and-contract pattern for breaking changes)
   - Rollback / down-migration SQL script
   - Data backfill requirements (if adding non-nullable columns to populated tables)
2. Never execute destructive commands (`prisma migrate reset`, `DROP TABLE`, `DROP COLUMN`) against production databases without explicit user approval.
3. Implement or update multi-step write helpers using `prisma.$transaction(...)` and batched `include`/`select` queries that prevent N+1 lookups.

### Step 5: Format, Validate & Generate Prisma Client
1. Run `npx prisma format` and `npx prisma validate` via `run_command` to verify schema syntax and relation integrity.
2. Run `npx prisma generate` (and `npx prisma migrate dev --name <descriptive_name>` in local development when a dev database is configured) and notify `backend-engineer` of any updated client types.

## 5. Required Outputs
- **Prisma Schema**: Validated `prisma/schema.prisma` with explicit relations, referential actions, indexes, unique constraints, and soft-delete fields where appropriate.
- **Migration Plan Document**: `docs/database-migrations.md` detailing forward SQL changes, rollback SQL, and safety checks.
- **Transactional Query Helpers**: Data-access utilities using `prisma.$transaction` and N+1-safe `select`/`include` projections.

## 6. Verification Criteria
- [ ] `npx prisma validate` exits with code `0`.
- [ ] Every foreign key column has a corresponding index (`@@index`).
- [ ] Every relation specifies an explicit `onDelete` policy matching domain rules.
- [ ] Multi-step mutations are wrapped in `prisma.$transaction`.
- [ ] Rollback SQL and migration safety steps are documented in `docs/database-migrations.md`.

## 7. Common Failure Scenarios
- **Missing Foreign Key Indexes**: PostgreSQL does not automatically index foreign key columns, leading to full-table scans on joins and cascades. *Fix*: Always add `@@index([foreignKeyId])`.
- **N+1 Query Loops**: Running `await prisma.child.findMany(...)` inside a `.map()` or `for` loop. *Fix*: Use `include`, `in: [...]` batched queries, or `prisma.$transaction`.
- **Unplanned Non-Nullable Column Additions**: Adding a required column without a default to an existing table with rows. *Fix*: Use a 3-step expand-contract migration (nullable column → backfill → set `NOT NULL`).
- **Forgotten Soft-Delete Filters**: Querying soft-deleted records because `where: { deletedAt: null }` was omitted. *Fix*: Centralize active-record query filters in the data access layer.
